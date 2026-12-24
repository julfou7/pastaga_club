// Web push without a paid service: the message is encrypted for one browser (RFC 8291) and
// signed by the game (RFC 8292). Runs on the Worker and in the tests, with Web Crypto only.
const { subtle } = crypto;
const curve = { name: "ECDH", namedCurve: "P-256" };
const signing = { name: "ECDSA", namedCurve: "P-256" };
const utf8 = (text) => new TextEncoder().encode(text);
const join = (...parts) => {
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
};
export const encode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
export const decode = (text) =>
  Uint8Array.from(
    atob(text.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
const raw = async (key) => new Uint8Array(await subtle.exportKey("raw", key));

// The services behind Chrome, Firefox, Safari and Edge. The game calls no other address,
// because the address comes from the player's browser.
const services = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];
export function subscriptionOf(sub) {
  try {
    const { endpoint, keys } = sub;
    const url = new URL(endpoint);
    const known = services.some(
      (s) => url.hostname === s || url.hostname.endsWith("." + s),
    );
    if (!known || url.protocol !== "https:" || url.port || url.username || url.password)
      return null;
    if (endpoint.length > 1000) return null;
    if (decode(keys.p256dh).length !== 65 || decode(keys.auth).length !== 16)
      return null;
    return { endpoint: url.href, keys: { p256dh: keys.p256dh, auth: keys.auth } };
  } catch {
    return null;
  }
}

// The key pair that proves that a notification comes from the game.
export async function makeKeys() {
  const pair = await subtle.generateKey(signing, true, ["sign", "verify"]);
  return {
    open: encode(await raw(pair.publicKey)),
    secret: await subtle.exportKey("jwk", pair.privateKey),
  };
}

// Apple refuses a signature renewed more than once an hour, so each service keeps its own.
const passes = new Map();
async function passFor(keys, aud, contact, now) {
  const id = keys.open + aud + contact;
  const old = passes.get(id);
  if (old && old.until > now) return old.pass;
  const part = (value) => encode(utf8(JSON.stringify(value)));
  const body =
    part({ typ: "JWT", alg: "ES256" }) +
    "." +
    part({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact });
  const key = await subtle.importKey("jwk", keys.secret, signing, false, ["sign"]);
  const mark = await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, utf8(body));
  const pass = `vapid t=${body}.${encode(new Uint8Array(mark))}, k=${keys.open}`;
  passes.set(id, { pass, until: now + 6 * 3600000 });
  return pass;
}

async function stretch(secret, salt, info, length) {
  const key = await subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(
    await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8),
  );
}
// `pair` and `salt` are only given by the tests, to compare with the example of the standard.
export async function encrypt(
  text,
  { p256dh, auth },
  { pair, salt = crypto.getRandomValues(new Uint8Array(16)) } = {},
) {
  pair ??= await subtle.generateKey(curve, true, ["deriveBits"]);
  const theirs = decode(p256dh),
    ours = await raw(pair.publicKey);
  const their = await subtle.importKey("raw", theirs, curve, false, []);
  const shared = new Uint8Array(
    await subtle.deriveBits({ name: "ECDH", public: their }, pair.privateKey, 256),
  );
  const seed = await stretch(
    shared,
    decode(auth),
    join(utf8("WebPush: info\0"), theirs, ours),
    32,
  );
  const key = await subtle.importKey(
    "raw",
    await stretch(seed, salt, utf8("Content-Encoding: aes128gcm\0"), 16),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const iv = await stretch(seed, salt, utf8("Content-Encoding: nonce\0"), 12);
  // The 2 marks the last, and here the only, piece of the message.
  const sealed = await subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    join(utf8(text), new Uint8Array([2])),
  );
  return join(
    salt,
    new Uint8Array([0, 0, 16, 0, ours.length]), // pieces of 4096 bytes
    ours,
    new Uint8Array(sealed),
  );
}

// Answers "sent", "gone" when this browser no longer wants anything, or "failed".
export async function push(
  subscription,
  message,
  { keys, contact, topic, life, now = Date.now(), send = fetch },
) {
  try {
    const { origin } = new URL(subscription.endpoint);
    const res = await send(subscription.endpoint, {
      method: "POST",
      redirect: "manual",
      headers: {
        Authorization: await passFor(keys, origin, contact, now),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(life),
        Urgency: "high",
        Topic: topic,
      },
      body: await encrypt(JSON.stringify(message), subscription.keys),
    });
    if (res.ok) return "sent";
    if (res.status === 404 || res.status === 410) return "gone";
    console.error("Notification refusée", res.status, (await res.text()).slice(0, 200));
  } catch (e) {
    console.error("Notification impossible", e?.message);
  }
  return "failed";
}

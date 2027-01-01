// Google sign-in, without a secret: Google signs a pass, the browser brings it back and the
// server checks it. The game asks for `openid` alone: a number that names the account, with
// neither the e-mail address, nor the name, nor the photo.

// Public identifier of the game at Google (CONTRIBUTING.md). Empty: the game hides the sign-in.
export const clientId =
  "947142650590-q762332te0cj1u129r6j6umig40mkb23.apps.googleusercontent.com";
const issuers = ["https://accounts.google.com", "accounts.google.com"];
const certs = "https://www.googleapis.com/oauth2/v3/certs";
const slack = 60; // seconds between two clocks
const utf8 = (text) => new TextEncoder().encode(text);
const bytes = (text) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
const read = (part) => JSON.parse(new TextDecoder().decode(bytes(part)));

export async function digest(text) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(text)));
  return Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
}

// The browser keeps `proof` and shows Google only its hash: a stolen pass is worth nothing
// without it, and a link made by someone else cannot sign a player in to a foreign account.
export async function signInURL(origin, proof, id = clientId) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: origin + "/",
    response_type: "id_token",
    scope: "openid",
    nonce: await digest(proof),
    prompt: "select_account",
  });
  return url.href;
}
// What Google left behind the # when it sent the player back, or null.
export function answerOf(hash) {
  const fields = new URLSearchParams(hash.slice(1));
  if (fields.has("id_token")) return { credential: fields.get("id_token") };
  return fields.has("error") ? { error: fields.get("error") } : null;
}
// Google refuses to sign anyone in inside the browser of a messaging app.
export const isInsideApp = (userAgent, installed) =>
  !installed &&
  (/FBAN|FBAV|IABMV|Instagram|Snapchat|TikTok|musical_ly|LinkedInApp|; wv\)/.test(userAgent) ||
    (/iPhone|iPad|iPod/.test(userAgent) && !/Safari\//.test(userAgent)));

// Google changes its keys every few days. Kept while the server is awake.
let known = { keys: [], until: 0 };
async function keyFor(kid, now, get) {
  const find = () => known.keys.find((k) => k.kid === kid);
  if (now >= known.until || !find()) {
    const res = await get(certs);
    if (!res.ok) throw new Error("Clés de Google indisponibles : " + res.status);
    known = { keys: (await res.json()).keys, until: now + 3600000 };
  }
  return find();
}
// The number of the Google account, or null when the pass is not a good one.
export async function accountOf(credential, proof, { now = Date.now(), id = clientId, get = fetch } = {}) {
  if (!id || typeof credential !== "string" || typeof proof !== "string") return null;
  let head, claims, mark;
  const parts = credential.split(".");
  try {
    if (parts.length !== 3) return null;
    [head, claims] = parts.slice(0, 2).map(read);
    mark = bytes(parts[2]);
  } catch {
    return null;
  }
  const time = now / 1000;
  if (
    head?.alg !== "RS256" ||
    !issuers.includes(claims?.iss) ||
    claims.aud !== id ||
    !(claims.exp > time - slack) ||
    !(claims.iat < time + slack) ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    claims.nonce !== (await digest(proof))
  )
    return null;
  const jwk = await keyFor(head.kid, now, get);
  if (!jwk) return null;
  const rsa = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, rsa, false, ["verify"]);
  const good = await crypto.subtle.verify(rsa, key, mark, utf8(parts[0] + "." + parts[1]));
  return good ? claims.sub : null;
}

import test from "node:test";
import assert from "node:assert/strict";
import { era } from "../lib/stats.mjs";
import { serveFriends } from "../lib/friends.mjs";
import { accountOf, answerOf, digest, isInsideApp, signInURL } from "../lib/google.mjs";
import { encode } from "../lib/push.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";
import { withStar } from "../lib/cent.mjs";

const id = "jeu.apps.googleusercontent.com", proof = "f".repeat(64);
const phone = "a".repeat(64), computer = "b".repeat(64), tablet = "c".repeat(64), ben = "d".repeat(64);
const rsa = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
const make = () =>
  crypto.subtle.generateKey({ ...rsa, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["sign", "verify"]);
const real = await make(), fake = await make();
const jwk = { ...(await crypto.subtle.exportKey("jwk", real.publicKey)), kid: "k1" };
const get = async () => Response.json({ keys: [jwk] });
const text = (v) => encode(new TextEncoder().encode(JSON.stringify(v)));
// A pass as Google writes it.
async function pass(claims, { head, key = real } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = text({ alg: "RS256", kid: "k1", ...head }) + "." + text({
    iss: "https://accounts.google.com", aud: id, sub: "111", iat: now, exp: now + 3600, nonce: await digest(proof), ...claims,
  });
  return body + "." + encode(new Uint8Array(await crypto.subtle.sign(rsa, key.privateKey, new TextEncoder().encode(body))));
}
function club() {
  const db = database(), rung = [];
  const send = async (url) => { rung.push(url); return new Response(null, { status: 201 }); };
  const call = async (token, action, op) => {
    const req = new Request("http://localhost/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, action, ...op }),
    });
    const res = await serveFriends(req, db, { contact: "https://club.test", send, google: { id, get } });
    return { status: res.status, ...(await res.json()) };
  };
  const google = async (token, op, claims) => call(token, "google", { credential: await pass(claims), proof, ...op });
  const befriend = async (a, nameA, b, nameB) => {
    await call(a, "add", { name: nameB });
    await call(b, "accept", { name: nameA });
  };
  return { db, call, google, befriend, rung };
}

test("Seul un laissez-passer signé par Google, pour ce jeu et ce navigateur, est accepté", async () => {
  const check = (credential, p = proof) => accountOf(credential, p, { id, get });
  assert.equal(await check(await pass()), "111");
  const past = Date.now() / 1000 - 7200;
  for (const [why, credential] of [
    ["autre signature", await pass({}, { key: fake })],
    ["autre jeu", await pass({ aud: "autre" })],
    ["autre émetteur", await pass({ iss: "https://exemple.fr" })],
    ["périmé", await pass({ iat: past, exp: past + 3600 })],
    ["autre navigateur", await pass({ nonce: await digest("x") })],
    ["sans signature", await pass({}, { head: { alg: "none" } })],
    ["clé inconnue", await pass({}, { head: { kid: "k2" } })],
    ["sans compte", await pass({ sub: undefined })],
    ["illisible", "a.b.c"],
  ])
    assert.equal(await check(credential), null, why);
  const good = (await pass()).split(".");
  assert.equal(await check([good[0], text({ sub: "222" }), good[2]].join(".")), null);
  assert.equal(await check(await pass(), "autre preuve"), null);
  assert.equal(await accountOf(await pass(), proof, { id: "", get }), null, "connexion pas configurée");
});

test("Le jeu ne demande à Google ni e-mail ni nom", async () => {
  const url = new URL(await signInURL("https://club.test", proof, id));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("scope"), "openid");
  assert.equal(url.searchParams.get("redirect_uri"), "https://club.test/");
  assert.ok(!url.href.includes(proof));
  assert.deepEqual(answerOf("#id_token=abc&authuser=0"), { credential: "abc" });
  assert.deepEqual(answerOf("#error=access_denied"), { error: "access_denied" });
  assert.equal(answerOf(""), null);
});

test("Le navigateur d’une messagerie est reconnu, pas le jeu installé", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  assert.equal(isInsideApp(iphone + " Mobile/15E148 Instagram 300", false), true);
  assert.equal(isInsideApp(iphone + " Mobile/15E148", false), true);
  assert.equal(isInsideApp(iphone + " Mobile/15E148", true), false);
  assert.equal(isInsideApp(iphone + " Version/18.5 Mobile/15E148 Safari/604.1", false), false);
  const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9";
  assert.equal(isInsideApp(android + "; wv) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36", false), true);
  assert.equal(isInsideApp(android + ") AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36", false), false);
});

test("Un pseudo d’appareil suit le compte, et se retrouve sur un autre appareil", async () => {
  const { call, google, befriend } = club();
  await call(phone, "create", { name: "Ana" });
  await call(ben, "create", { name: "Ben" });
  await befriend(phone, "Ana", ben, "Ben");
  const linked = await google(phone, { tir: 42 });
  assert.deepEqual([linked.name, linked.google, linked.tir], ["Ana", true, 42]);
  const other = await google(computer, { tir: 10 });
  assert.deepEqual([other.name, other.tir, other.friends.length], ["Ana", 42, 1]);
  assert.equal((await call(phone, "list")).status, 200, "le premier appareil reste connecté");
});

test("Un nouveau compte choisit son pseudo, un pseudo pris est refusé", async () => {
  const { call, google } = club();
  await call(ben, "create", { name: "Ben" });
  assert.equal((await google(phone)).ask, "name");
  assert.equal((await google(phone, { name: "Ben" })).status, 409);
  assert.equal((await google(phone, { name: "Ana" })).name, "Ana");
  assert.equal((await google(computer)).name, "Ana");
  assert.equal((await google(tablet, {}, { sub: "222" })).ask, "name", "autre compte, autre joueur");
});

test("Deux pseudos du même joueur se rejoignent, seulement avec son accord", async () => {
  const { db, call, google, befriend } = club();
  for (const [token, name] of [[phone, "Ana"], [computer, "Ana PC"], [ben, "Ben"], [tablet, "Zoé"]])
    await call(token, "create", { name });
  await google(phone, { tir: 20 });
  await befriend(computer, "Ana PC", ben, "Ben");
  await befriend(computer, "Ana PC", tablet, "Zoé");
  await befriend(computer, "Ana PC", phone, "Ana");
  await call(phone, "add", { name: "Ben" }); // still waiting on one side, accepted on the other
  const asked = await google(computer);
  assert.deepEqual([asked.ask, asked.name, asked.lost], ["merge", "Ana", "Ana PC"]);
  assert.equal((await call(computer, "list")).name, "Ana PC", "rien ne change avant l’accord");
  const done = await google(computer, { merge: true, tir: 55 });
  assert.deepEqual([done.name, done.tir], ["Ana", 55]);
  assert.deepEqual(done.friends.map((f) => f.name), ["Ben", "Zoé"]);
  assert.deepEqual((await call(ben, "list")).friends.map((f) => f.name), ["Ana"]);
  assert.equal((await call(phone, "list")).friends.length, 2);
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM friends WHERE asker=asked OR 0=?").bind(1).first();
  assert.equal(n, 0);
  assert.equal((await call("e".repeat(64), "create", { name: "Ana PC" })).status, 200, "pseudo libéré");
});

test("Déconnecter un appareil laisse les autres, supprimer le compte les ferme tous", async () => {
  const { db, call, google } = club();
  await call(ben, "create", { name: "Ben" });
  assert.equal((await call(ben, "leave")).status, 400, "sans compte, le pseudo serait perdu");
  await google(phone, { name: "Ana" });
  await google(computer);
  assert.equal((await google(phone, {}, { sub: "222" })).status, 409, "un autre compte sur le même appareil");
  assert.equal((await call(phone, "leave")).left, true);
  assert.equal((await call(phone, "list")).status, 404);
  assert.equal((await google(phone)).name, "Ana");
  await call(computer, "delete");
  assert.equal((await call(phone, "list")).status, 404);
  const rows = await db.prepare("SELECT COUNT(*) AS n FROM devices WHERE player<>?").bind(1).first();
  assert.equal(rows.n, 0);
});

test("Un compte garde ses dix derniers appareils", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const { call, google } = club();
  await google(phone, { name: "Ana" });
  for (let i = 0; i < 10; i++) {
    t.mock.timers.tick(1000);
    await google(String(i).repeat(64));
  }
  assert.equal((await call(phone, "list")).status, 404);
  assert.equal((await call("0".repeat(64), "list")).status, 200);
});

test("Un record invraisemblable ou plus bas est ignoré", async () => {
  const { call, google } = club();
  await google(phone, { name: "Ana", tir: 30 });
  for (const tir of [12, 101, 40.5, "90", null])
    assert.equal((await call(phone, "record", { tir })).tir, 30, String(tir));
  assert.equal((await call(phone, "record", { tir: 31 })).tir, 31);
  // The levels of the campaign follow the same way, and never go down.
  assert.equal((await call(phone, "record", { campagne: 7 })).campagne, 7);
  for (const campagne of [3, "9", 8.5, null])
    assert.equal((await call(phone, "record", { campagne })).campagne, 7, String(campagne));
  assert.equal((await call(phone, "record", { campagne: 99 })).campagne, 24);
});

test("Les 100 défis suivent le compte, et les étoiles de deux appareils s’ajoutent", async () => {
  const { call, google } = club(),
    stars = (...list) => list.reduce(withStar, "");
  assert.equal((await google(phone, { name: "Ana", cent: 6, etoiles: stars(1, 4) })).cent, 6);
  const both = await google(computer, { cent: 4, etoiles: stars(3) });
  assert.equal(both.cent, 6);
  assert.equal(both.etoiles, stars(1, 3, 4));
  for (const [cent, etoiles] of [[3, "f"], ["9", null], [8.5, 12], [null, "z".repeat(25)]]) {
    const me = await call(phone, "record", { cent, etoiles });
    assert.equal(me.cent, 6, String(cent));
    assert.equal(me.etoiles, both.etoiles);
  }
  assert.equal((await call(phone, "record", { cent: 999 })).cent, 100);
  // The nickname of a device that joins the account brings what it has.
  await call(ben, "create", { name: "Ben" });
  const joined = await google(ben, { merge: true, etoiles: stars(30) });
  assert.equal(joined.etoiles, stars(1, 3, 4, 30));
});

test("Les défis du jour joués suivent le compte, et deux appareils s’ajoutent", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 27, 12) }); // challenge number 5
  const { call, google } = club();
  assert.equal((await google(phone, { name: "Ana", jours: "102" })).jours, "102");
  assert.equal((await google(computer, { jours: "2001" })).jours, "2021");
  for (const jours of ["", "9", 12, null, "000000002"])
    assert.equal((await call(phone, "record", { jours })).jours, "2021", String(jours));
  await call(ben, "create", { name: "Ben" });
  assert.equal((await call(ben, "record", { jours: "2" })).jours, "");
  assert.equal((await google(ben, { merge: true, jours: "00002" })).jours, "20212");
});

test("L’expérience suit le compte et ne redescend jamais", async () => {
  const { call, google } = club();
  assert.equal((await google(phone, { name: "Ana", xp: 300 })).xp, 300);
  assert.equal((await google(computer, { xp: 120 })).xp, 300);
  for (const xp of [10, -5, 500.5, "900", null])
    assert.equal((await call(computer, "record", { xp })).xp, 300, String(xp));
  assert.equal((await call(computer, "record", { xp: 340 })).xp, 340);
  assert.equal((await call(phone, "list")).xp, 340);
  // Without an account, it stays on the device.
  await call(ben, "create", { name: "Ben" });
  assert.equal((await call(ben, "record", { xp: 50 })).xp, 0);
});

test("Une invitation sonne sur tous les appareils du compte", async () => {
  const { db, call, google, befriend, rung } = club();
  await call(ben, "create", { name: "Ben" });
  await google(phone, { name: "Ana" });
  await google(computer);
  await befriend(ben, "Ben", phone, "Ana");
  for (const [token, name] of [[phone, "tel"], [computer, "pc"]]) {
    const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const p256dh = encode(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
    const subscription = { endpoint: "https://fcm.googleapis.com/fcm/send/" + name, keys: { p256dh, auth: encode(new Uint8Array(16)) } };
    await call(token, "bell", { subscription });
  }
  const seat = "1".repeat(32);
  const room = await serve(
    new Request("http://localhost/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: seat, action: "create", size: 1, name: "Ben" }) }),
    db,
  );
  const { code } = await room.json();
  assert.match((await call(ben, "invite", { name: "Ana", code, seat })).notice, /envoyée/);
  assert.equal(rung.length, 2);
  await call(phone, "bell");
  assert.equal((await call(computer, "list")).bell, true, "couper un appareil ne coupe pas l’autre");
});

test("Les stats suivent le compte, celles qui comptent le plus de boules restent", async () => {
  const { call, google } = club();
  const of = (boules) => ({ era, games: 1, boules, form: "V", since: 5 });
  await google(phone, { name: "Ana", stats: of(20) });
  assert.equal((await google(computer, { stats: of(5) })).stats.boules, 20);
  assert.equal((await call(computer, "record", { stats: of(30) })).stats.boules, 30);
  assert.equal((await call(phone, "record", { stats: of(25) })).stats.boules, 30);
  assert.equal((await call(phone, "list")).stats.form, "V");
  // Without an account, they stay on the device.
  await call(ben, "create", { name: "Ben" });
  assert.equal((await call(ben, "record", { stats: of(9) })).stats.boules, 0);
});
test("Un compte garde ses stats quand un pseudo de l’appareil le rejoint", async () => {
  const { call, google } = club();
  await google(phone, { name: "Ana", stats: { era, games: 2, boules: 40 } });
  await call(computer, "create", { name: "Autre" });
  const merged = await google(computer, { merge: true });
  assert.deepEqual([merged.name, merged.stats.boules], ["Ana", 40]);
});

test("Les bilans du pseudo d'un appareil rejoignent le compte Google", async () => {
  const { db, call, google } = club();
  await google(phone, { name: "Ana" });
  await call(ben, "create", { name: "Ben" });
  await call(computer, "create", { name: "Anita" });
  const number = async (slug) => (await db.prepare("SELECT id FROM players WHERE slug=?").bind(slug).first()).id;
  for (const [game, slug] of [["1", "ana"], ["2", "anita"]])
    for (const [player, side] of [[await number(slug), 0], [await number("ben"), 1]])
      await db.prepare("INSERT INTO results (game,player,side,won,duel,at) VALUES (?,?,?,?,1,1)").bind(game, player, side, 1 - side).run();
  await google(computer, { merge: true });
  await call(phone, "add", { name: "Ben" });
  const { friends } = await call(ben, "accept", { name: "Ana" });
  assert.deepEqual(friends[0].rival.duel, [0, 2]);
});
test("Les objets gagnés suivent le compte et se réunissent", async () => {
  const { call, google } = club();
  assert.deepEqual((await google(phone, { name: "Ana", kept: ["noire"] })).kept, ["noire"]);
  assert.deepEqual((await google(computer, { kept: ["jaune"] })).kept, ["noire", "jaune"]);
  for (const kept of [[], null, "or", [3]]) assert.deepEqual((await call(phone, "record", { kept })).kept, ["noire", "jaune"]);
  // Without an account, they stay on the device.
  await call(ben, "create", { name: "Ben" });
  assert.deepEqual((await call(ben, "record", { kept: ["noire"] })).kept, []);
});
test("Les parties de chaque triplette suivent le compte, le plus grand nombre gagne", async () => {
  const { call, google } = club();
  assert.deepEqual((await google(phone, { name: "Ana", triplettes: { "mat-1": [12, 5] } })).triplettes, { "mat-1": [12, 5] });
  assert.deepEqual((await google(computer, { triplettes: { "mat-1": [9, 9], "or-0": [3, 0] } })).triplettes, { "mat-1": [12, 9], "or-0": [3, 0] });
  for (const triplettes of [{}, null, "or", { "mat-1": [2, 0] }]) assert.deepEqual((await call(phone, "record", { triplettes })).triplettes, { "mat-1": [12, 9], "or-0": [3, 0] });
  await call(ben, "create", { name: "Ben" });
  assert.deepEqual((await call(ben, "record", { triplettes: { "mat-1": [2, 0] } })).triplettes, {});
});

test("Un appareil remis à zéro retrouve le perso et les boules du compte en se reconnectant", async () => {
  const { google } = club(),
    perso = { base: "femme", coupe: "tresse" }, affaires = { boules: "inox", sac: "sac-cuir" },
    fresh = { perso: { base: "homme", coupe: "afro" }, affaires: { boules: "pape" } };
  const first = await google(phone, { name: "Ana", perso, affaires });
  assert.deepEqual([first.perso, first.affaires, first.joined], [perso, affaires, undefined]);
  // `joined` dit à l'appareil d'oublier ce qu'il a changé avant.
  const again = await google(computer, fresh);
  assert.deepEqual([again.perso, again.affaires, again.joined], [perso, affaires, true]);
  // Déjà connecté : ses choix restent à envoyer.
  assert.equal((await google(computer, fresh)).joined, undefined);
});

test("Un pseudo de l’appareil qui rejoint le compte prend le perso et les boules du compte", async () => {
  const { call, google } = club(),
    affaires = { boules: "inox" };
  await google(phone, { name: "Ana", perso: { base: "femme" }, affaires });
  await call(tablet, "create", { name: "Ana 2", perso: { base: "homme" }, affaires: { boules: "pape" } });
  const both = await google(tablet, { merge: true });
  assert.deepEqual([both.perso, both.affaires, both.joined], [{ base: "femme" }, affaires, true]);
});

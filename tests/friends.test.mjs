import { bodyOf } from "../lib/people.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { era } from "../lib/stats.mjs";
import { digest } from "../lib/google.mjs";
import { Salon } from "../lib/salon.mjs";
import { arrivalText, arrived } from "../lib/arrivals.mjs";
import { inviteLife, nameOf, serveFriends, slugOf } from "../lib/friends.mjs";
import { mostOf, numberOf } from "../lib/defi.mjs";
import { load, serve } from "../lib/service.mjs";
import { decode, encode } from "../lib/push.mjs";
import { database } from "./helpers.mjs";

const ana = "a".repeat(64), ben = "b".repeat(64), eve = "e".repeat(64);
const seat = "1".repeat(32), other = "2".repeat(32);
const post = (token, op) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...op }),
  });
async function browser(id = "ben") {
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const p256dh = encode(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
  return { endpoint: "https://fcm.googleapis.com/fcm/send/" + id, keys: { p256dh, auth: encode(new Uint8Array(16)) } };
}
// Two friends who have not finished an online game yet.
const never = { duel: [0, 0], against: [0, 0], together: [0, 0] };
// Ana and Ben have a nickname. The push services are replaced by a list.
async function club(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(), rung = [];
  let status = 201;
  const send = async (url, init) => {
    rung.push({ url, ...init });
    return new Response(null, { status });
  };
  const call = async (token, action, op) => {
    const res = await serveFriends(post(token, { action, ...op }), db, { contact: "https://club.test", send });
    return { status: res.status, ...(await res.json()) };
  };
  const room = async (token, op) => (await serve(post(token, op), db)).json();
  await call(ana, "create", { name: "Ana" });
  await call(ben, "create", { name: "Ben" });
  const befriend = async () => {
    await call(ana, "add", { name: "Ben" });
    await call(ben, "accept", { name: "Ana" });
  };
  return { db, call, room, rung, befriend, answer: (s) => { status = s; } };
}

test("Un pseudo ne se prend pas deux fois, même écrit autrement", async (t) => {
  const { call } = await club(t);
  for (const name of ["Ana", "ana", "ÁNA", "A-n a", " Ana. "]) {
    const res = await call(eve, "create", { name });
    assert.equal(res.status, 409, name);
  }
  assert.equal(slugOf("Théo"), slugOf("T-H-E-O"));
  for (const bad of ["", "A", "!!", "a".repeat(17), "Аna", "An\u200bna", null, 12])
    assert.equal(nameOf(bad), null, JSON.stringify(bad));
  assert.equal(nameOf("  L’Éric   2 "), "L’Éric 2");
});

test("Le secret d’un appareil n’est pas gardé en clair", async (t) => {
  const { db, call } = await club(t);
  const row = await db.prepare("SELECT * FROM players WHERE slug=?").bind("ana").first();
  assert.ok(!JSON.stringify(row).includes(ana));
  assert.equal((await call(eve, "list")).status, 404);
  assert.equal((await call("court", "list")).status, 400);
});

test("Un pseudo abandonné depuis un an redevient libre", async (t) => {
  const { call, befriend } = await club(t);
  await befriend();
  t.mock.timers.tick(200 * 24 * 3600000);
  assert.equal((await call(eve, "create", { name: "Ben" })).status, 409);
  await call(ana, "list");
  t.mock.timers.tick(200 * 24 * 3600000);
  assert.equal((await call(eve, "create", { name: "Ana" })).status, 409);
  assert.equal((await call(eve, "create", { name: "Ben" })).status, 200);
  assert.deepEqual((await call(ana, "list")).friends, []);
});

test("Une amitié demande l’accord des deux", async (t) => {
  const { call } = await club(t);
  assert.deepEqual((await call(ana, "add", { name: "ben" })).waiting, ["Ben"]);
  const asked = await call(ben, "list");
  assert.deepEqual([asked.requests, asked.friends], [["Ana"], []]);
  // Accepting one's own request does nothing.
  assert.deepEqual((await call(ana, "accept", { name: "Ben" })).friends, []);
  assert.deepEqual((await call(ben, "accept", { name: "Ana" })).friends, [{ name: "Ana", bell: false, done: false, points: null, rival: never }]);
  assert.deepEqual((await call(ana, "list")).friends, [{ name: "Ben", bell: false, done: false, points: null, rival: never }]);
  await call(ben, "remove", { name: "Ana" });
  assert.deepEqual((await call(ana, "list")).friends, []);
});

test("Un refus tient, sans être annoncé, et celui qui a refusé peut changer d’avis", async (t) => {
  const { call } = await club(t);
  await call(ana, "add", { name: "Ben" });
  await call(ben, "refuse", { name: "Ana" });
  assert.deepEqual((await call(ana, "list")).waiting, ["Ben"]);
  await call(ana, "remove", { name: "Ben" });
  await call(ana, "add", { name: "Ben" });
  assert.deepEqual((await call(ben, "list")).requests, []);
  assert.deepEqual((await call(ben, "add", { name: "Ana" })).friends, [{ name: "Ana", bell: false, done: false, points: null, rival: never }]);
});

test("Se demander l’un l’autre suffit pour être amis", async (t) => {
  const { call } = await club(t);
  await call(ana, "add", { name: "Ben" });
  assert.equal((await call(ben, "add", { name: "Ana" })).friends.length, 1);
});

test("Seul un ami installé dans un salon ouvert peut sonner", async (t) => {
  const { call, room, rung } = await club(t);
  await call(ben, "bell", { subscription: await browser() });
  const { code } = await room(seat, { action: "create", size: 1, name: "Ana" });
  const ask = (op) => call(ana, "invite", { name: "Ben", code, seat, ...op });
  assert.equal((await ask()).status, 403);
  await call(ana, "add", { name: "Ben" });
  assert.equal((await ask()).status, 403, "demande pas encore acceptée");
  await call(ben, "accept", { name: "Ana" });
  assert.equal((await ask({ seat: other })).status, 403);
  assert.equal((await ask({ code: "ZZZZZZ" })).status, 403);
  assert.equal(rung.length, 0);
  assert.equal((await ask()).status, 200);
  assert.equal(rung.length, 1);
  assert.equal((await ask()).status, 429, "une par minute");
  t.mock.timers.tick(61000);
  assert.equal((await ask()).status, 200);
  t.mock.timers.tick(61000);
  await room(other, { action: "join", code, name: "Ben" });
  assert.equal((await ask()).status, 400, "salon complet");
  assert.equal(rung.length, 2);
});

test("La notification est signée, chiffrée et limitée dans le temps", async (t) => {
  const { call, room, rung, befriend } = await club(t);
  await befriend();
  await call(ben, "bell", { subscription: await browser() });
  const { code } = await room(seat, { action: "create", size: 2, name: "Ana" });
  const sent = await call(ana, "invite", { name: "Ben", code, seat });
  assert.match(sent.notice, /Notification envoyée à Ben/);
  const [{ url, headers, body }] = rung;
  assert.equal(url, "https://fcm.googleapis.com/fcm/send/ben");
  assert.equal(headers.TTL, String(inviteLife / 1000));
  assert.ok(!Buffer.from(body).includes(code));
  const [, head, claims, mark, key] = headers.Authorization.match(/^vapid t=(.+)\.(.+)\.(.+), k=(.+)$/);
  assert.equal(key, sent.key);
  const said = JSON.parse(Buffer.from(claims, "base64url"));
  assert.equal(said.aud, "https://fcm.googleapis.com");
  assert.equal(said.sub, "https://club.test");
  assert.ok(said.exp - Date.now() / 1000 <= 24 * 3600);
  const open = await crypto.subtle.importKey("raw", decode(key), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, open, decode(mark), new TextEncoder().encode(head + "." + claims)));
});

// A room on a fake Durable Object, with what each player shows on screen.
async function hosted(t, op) {
  const { db, call } = await club(t);
  globalThis.WebSocketRequestResponsePair ??= class {};
  const sockets = [], rung = [], work = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    rung.push(url.split("/").at(-1));
    return new Response(null, { status: 201 });
  });
  const salon = new Salon(
    {
      setWebSocketAutoResponse() {},
      getWebSockets: () => sockets,
      getWebSocketAutoResponseTimestamp: () => null,
      waitUntil: (w) => work.push(w),
      storage: { setAlarm: async () => {}, deleteAlarm: async () => {} },
    },
    { DB: db },
  );
  await call(ana, "bell", { subscription: await browser("ana") });
  await call(ben, "bell", { subscription: await browser("ben") });
  const { code } = await (await serve(post(seat, { action: "create", size: 3, name: "Ana", friend: ana, ...op }), db)).json();
  const act = async (token, op) => {
    const res = await (await salon.fetch(post(token, { code, ...op }))).json();
    await Promise.all(work);
    return res;
  };
  const show = async (token, hidden) => {
    let note = { code };
    const ws = {
      serializeAttachment: (v) => { note = v; },
      deserializeAttachment: () => note,
      send() {},
      close() {},
    };
    sockets.push(ws);
    const hello = (hidden) => salon.webSocketMessage(ws, JSON.stringify({ token, hidden }));
    await hello(hidden);
    return { hello, close: () => { sockets.splice(sockets.indexOf(ws), 1); return salon.webSocketClose(ws); } };
  };
  return { db, act, show, rung, code };
}

test("Celui qui a fermé le jeu est prévenu quand quelqu’un arrive, pas celui qui regarde", async (t) => {
  const { act, show, rung } = await hosted(t);
  const screen = await show(seat, false);
  await act(other, { action: "join", name: "Ben", friend: ben });
  assert.deepEqual(rung, [], "Ana regarde le salon");
  await act(other, { action: "leave" });
  await screen.hello(true);
  await act(other, { action: "join", name: "Ben", friend: ben });
  assert.deepEqual(rung, ["ana"], "une autre appli est devant");
  await act(other, { action: "leave" });
  await act("3".repeat(32), { action: "join", name: "Ben", friend: ben });
  assert.deepEqual(rung, ["ana"], "la même personne revient");
  await screen.close();
  await act("4".repeat(32), { action: "join", name: "Zoé" });
  assert.deepEqual(rung.toSorted(), ["ana", "ana", "ben"], "une autre arrive, tous les absents le savent");
  t.mock.timers.tick(11 * 60000);
  await act("3".repeat(32), { action: "leave" });
  await act("5".repeat(32), { action: "join", name: "Ben", friend: ben });
  assert.equal(rung.length, 4, "bien plus tard, on le redit");
});

test("Au tournoi à deux, l’équipier qui arrive fait sonner celui qui attend", async (t) => {
  const { db, act, rung, code } = await hosted(t, { cup: true });
  t.mock.timers.tick(9 * 3600000);
  const joined = await act(other, { action: "join", name: "Ben", friend: ben });
  assert.equal(joined.error, undefined);
  assert.deepEqual(rung, ["ana"]);
  const { room } = await load(db, code, Date.now());
  assert.ok(room.tokens.includes(seat), "la place est gardée");
  assert.equal(joined.told, undefined);
});

test("Arrivé de son autre appareil, on ne se prévient pas soi-même", async (t) => {
  const { db, act, rung } = await hosted(t);
  await db.batch([db.prepare("INSERT INTO devices (secret,player,seen) SELECT ?, player, seen FROM devices LIMIT 1").bind(await digest(eve))]);
  await act(other, { action: "join", name: "Ana", friend: eve });
  assert.deepEqual(rung, []);
});

test("La notification dit qui est là et s’il reste une place", () => {
  const people = (...names) => ({ players: names.map((name) => name && { name }) });
  assert.deepEqual(arrivalText(people("Ana", "Ben", null, null), 1), { title: "Ben est là !", body: "Il reste 2 places." });
  assert.equal(arrivalText(people("Ana", "Ben", "Zoé", null), 2).body, "Il reste une place.");
  assert.equal(arrivalText(people("Ana", "Ben"), 1).body, "Le salon est au complet.");
  const cup = people("Ana", "x", "Ben", "y");
  cup.cup = { teams: [] };
  assert.equal(arrivalText(cup, 2).body, "Ton équipe de tournoi est au complet.");
});

test("Sans notifs, l’invitation attend dans le jeu", async (t) => {
  const { call, room, rung, befriend } = await club(t);
  await befriend();
  const { code } = await room(seat, { action: "create", size: 2, map: "finale", name: "Ana" });
  assert.match((await call(ana, "invite", { name: "Ben", code, seat })).notice, /ouverture du jeu/);
  assert.equal(rung.length, 0);
  const expected = [{ name: "Ana", code, game: "Doublette · La Ciotat" }];
  assert.deepEqual((await call(ben, "list")).invites, expected);
  assert.deepEqual((await call(ben, "seen", { code })).invites, []);
  t.mock.timers.tick(61000);
  await call(ana, "invite", { name: "Ben", code, seat });
  assert.deepEqual((await call(ben, "list")).invites, expected);
  const { version } = await room(seat, { action: "poll", code });
  await room(seat, { action: "start", fill: true, code, version });
  assert.deepEqual((await call(ben, "list")).invites, [], "partie commencée");
});

test("Une invitation oubliée disparaît", async (t) => {
  const { call, room, befriend } = await club(t);
  await befriend();
  const { code } = await room(seat, { action: "create", size: 2, name: "Ana" });
  await call(ana, "invite", { name: "Ben", code, seat });
  t.mock.timers.tick(inviteLife);
  assert.deepEqual((await call(ben, "list")).invites, []);
});

test("Un navigateur désabonné ne sonne plus, une panne ne le désabonne pas", async (t) => {
  const { call, room, befriend, answer } = await club(t);
  await befriend();
  await call(ben, "bell", { subscription: await browser() });
  const { code } = await room(seat, { action: "create", size: 2, name: "Ana" });
  answer(500);
  assert.match((await call(ana, "invite", { name: "Ben", code, seat })).notice, /pas partie/);
  assert.equal((await call(ben, "list")).bell, true);
  t.mock.timers.tick(61000);
  answer(410);
  await call(ana, "invite", { name: "Ben", code, seat });
  assert.equal((await call(ben, "list")).bell, false);
});

test("Un navigateur ne sonne que pour un pseudo", async (t) => {
  const { call } = await club(t);
  const subscription = await browser();
  await call(ana, "bell", { subscription });
  await call(ben, "bell", { subscription });
  assert.equal((await call(ana, "list")).bell, false);
  assert.equal((await call(ben, "list")).bell, true);
  assert.equal((await call(ben, "bell")).bell, false);
});

test("Le jeu n’appelle que les vrais services de notification", async (t) => {
  const { call } = await club(t);
  const good = await browser();
  for (const endpoint of [
    "https://exemple.fr/push",
    "http://fcm.googleapis.com/a",
    "https://fcm.googleapis.com.exemple.fr/a",
    "https://exemple.fr#.push.apple.com/a",
    "https://exemple.fr\\.push.apple.com/a",
    "https://fcm.googleapis.com@exemple.fr/a",
    "https://fcm.googleapis.com:8443/a",
    "https://fauxpush.apple.com.fr/a",
    "https://127.0.0.1/a",
  ])
    assert.equal((await call(ben, "bell", { subscription: { ...good, endpoint } })).status, 400, endpoint);
  for (const endpoint of [
    "https://web.push.apple.com/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://db5p.notify.windows.com/w/?token=abc",
  ])
    assert.equal((await call(ben, "bell", { subscription: { ...good, endpoint } })).status, 200, endpoint);
  assert.equal((await call(ben, "bell", { subscription: { ...good, keys: { p256dh: "a", auth: "b" } } })).status, 400);
});

test("Supprimer son pseudo efface tout et le libère", async (t) => {
  const { call, befriend } = await club(t);
  await befriend();
  assert.equal((await call(ben, "delete")).left, true);
  assert.deepEqual((await call(ana, "list")).friends, []);
  assert.equal((await call(ben, "list")).status, 404);
  const fresh = await call(eve, "create", { name: "Ben" });
  assert.deepEqual([fresh.status, fresh.friends], [200, []]);
});

test("Les amis voient qui a fait le défi du jour, et les points seulement après le leur", async (t) => {
  const { call, befriend } = await club(t);
  const n = numberOf();
  const seen = async (token) => (await call(token, "list")).friends.map((f) => [f.name, f.done, f.points]);
  await call(eve, "create", { name: "Eve" });
  assert.equal((await call(ana, "defi", { n, points: 2 })).defi, 2);
  await befriend();
  assert.deepEqual(await seen(ben), [["Ana", true, null]]);
  await call(ana, "defi", { n, points: 3 });
  assert.equal((await call(ana, "list")).defi, 2, "le premier résultat reste");
  for (const bad of [{ n: n - 1, points: 1 }, { n: n + 1, points: 1 }, { n, points: mostOf(n) + 1 }, { n, points: -1 }, { n, points: "2" }, {}])
    assert.equal((await call(ben, "defi", bad)).defi, null, JSON.stringify(bad));
  assert.deepEqual((await call(ben, "defi", { n, points: 0 })).friends[0], { name: "Ana", bell: false, done: true, points: 2, rival: never });
  assert.deepEqual(await seen(ana), [["Ben", true, 0]]);
  assert.deepEqual(await seen(eve), [], "seulement entre amis");
  t.mock.timers.tick(24 * 3600000);
  assert.deepEqual(await seen(ana), [["Ben", false, null]], "nouveau défi, tout repart");
});
test("Changer de pseudo garde les amis et libère l’ancien", async (t) => {
  const { call, befriend } = await club(t);
  await befriend();
  assert.equal((await call(ana, "rename", { name: "b.e.n" })).status, 409);
  assert.equal((await call(ana, "rename", { name: "!" })).status, 400);
  // Its own nickname, written differently.
  assert.equal((await call(ana, "rename", { name: "ANA" })).name, "ANA");
  assert.equal((await call(ana, "rename", { name: "Anita" })).name, "Anita");
  assert.deepEqual((await call(ben, "list")).friends.map((f) => f.name), ["Anita"]);
  assert.equal((await call(eve, "create", { name: "Ana" })).status, 200);
});

test("Un compte repart de zéro, et un appareil resté sur l’ancienne version ne ramène rien", async (t) => {
  const { db, call } = await club(t);
  await call(ana, "create", { name: "Ana" });
  const old = { games: 40, wins: 30, boules: 900 };
  await db.prepare("UPDATE players SET google=?, xp=?, stats=? WHERE slug=?").bind("9", 700, JSON.stringify(old), "ana").run();
  const mine = await call(ana, "list");
  assert.deepEqual([mine.stats.games, mine.xp], [0, 700]);
  assert.equal((await call(ana, "record", { stats: { ...old, boules: 990 } })).stats.games, 0);
  // Fewer boules than the old figures, and yet they take their place.
  await call(ana, "record", { stats: { era, games: 1, wins: 1, boules: 12 } });
  assert.deepEqual([(await call(ana, "list")).stats.games, (await call(ana, "list")).stats.boules], [1, 12]);
});

test("Le niveau et les stats d’un ami se voient seulement s’il a un compte", async (t) => {
  const { db, call, befriend } = await club(t);
  await befriend();
  assert.equal("stats" in (await call(ana, "list")).friends[0], false);
  await db
    .prepare("UPDATE players SET google=?, xp=?, stats=? WHERE slug=?")
    .bind("123", 700, JSON.stringify({ era, games: 9, boules: 80 }), "ben")
    .run();
  const [ben] = (await call(ana, "list")).friends;
  assert.deepEqual([ben.xp, ben.stats.games, "google" in ben], [700, 9, false]);
  // Someone who only asked sees nothing.
  await call(eve, "create", { name: "Eve" });
  assert.deepEqual((await call(eve, "add", { name: "Ben" })).waiting, ["Ben"]);
});

test("Un perso est tiré à la création du compte, puis gardé sur tous les appareils", async (t) => {
  const { db, call } = await club(t),
    { perso } = await call(ana, "list");
  assert.ok(["homme", "femme"].includes(perso.base));
  for (let n = 0; n < 5; n++) assert.deepEqual((await call(ana, "list")).perso, perso);
  // Un appareil resté sur un autre perso ne remplace pas celui du compte.
  assert.deepEqual((await call(ana, "list", { perso: { base: "homme", coupe: "mulet" } })).perso, perso);
  // Un choix du joueur, oui. Rien d'inconnu ne passe.
  const chosen = { base: "femme", coupe: "tresse" };
  assert.deepEqual((await call(ana, "list", { perso: { ...chosen, nez: "faux", truc: 1 }, changed: true })).perso, chosen);
  assert.deepEqual((await call(ana, "list", { perso: null, changed: true })).perso, chosen);
  // « Mon perso » n'écrit pas « homme », qui est le départ : le choix compte quand même.
  assert.deepEqual((await call(ana, "list", { perso: { coupe: "afro" }, changed: true })).perso, { base: "homme", coupe: "afro" });
  assert.deepEqual((await call(ana, "list", { perso: {}, changed: true })).perso, { base: "homme" });
  await db.prepare("UPDATE players SET perso=NULL WHERE name=?").bind("Ana").run();
  assert.deepEqual((await call(ana, "list", { perso: { coupe: "afro" } })).perso, { base: "homme", coupe: "afro" });
  // Le perso que l'appareil montrait déjà devient celui du compte.
  const cleo = "c".repeat(64);
  assert.deepEqual((await call(cleo, "create", { name: "Cléo", perso: chosen })).perso, chosen);
  // Un compte d'avant en reçoit un, une seule fois.
  await db.prepare("UPDATE players SET perso=NULL WHERE name=?").bind("Ben").run();
  const first = (await call(ben, "list")).perso;
  assert.deepEqual((await call(ben, "list")).perso, first);
});

test("Deux amis ne reçoivent pas le même corps", async (t) => {
  const { db, call, befriend } = await club(t);
  await befriend();
  for (let n = 0; n < 60; n++) {
    await db.prepare("UPDATE players SET perso=NULL WHERE name=?").bind("Ben").run();
    assert.notEqual(bodyOf((await call(ben, "list")).perso), bodyOf((await call(ana, "list")).perso));
  }
});

test("Dans un salon, chacun a le perso de son compte, même depuis un appareil qui ne l’a pas encore", async (t) => {
  const { call, room } = await club(t),
    persos = [(await call(ana, "list")).perso, (await call(ben, "list")).perso],
    made = await room("a".repeat(32), { action: "create", cup: true, name: "Ana", kit: 0, friend: ana }),
    { game } = await room("b".repeat(32), { action: "join", code: made.code, name: "Ben", kit: 2, friend: ben });
  assert.deepEqual([game.players[0].perso, game.players[2].perso], persos);
});

test("Sur le résultat, celui qui part garde son perso", async (t) => {
  const { db, call, room } = await club(t),
    { perso } = await call(ben, "list"),
    [a, b] = ["a".repeat(32), "b".repeat(32)],
    made = await room(a, { action: "create", size: 1, name: "Ana", kit: 0, friend: ana }),
    { code } = made;
  await room(b, { action: "join", code, name: "Ben", kit: 0, friend: ben });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(),
    data = JSON.parse(row.data);
  Object.assign(data.game, { phase: "won", score: [13, 4], lead: 0 });
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(data), code).run();
  await room(b, { action: "leave", code });
  const { game } = await room(a, { action: "poll", code });
  assert.equal(game.players[1].gone, "adult");
  assert.deepEqual(game.players[1].perso, perso);
});

test("Le jeu ouvert annonce une arrivée, et rien d’autre", () => {
  const g = (phase, ...names) => ({ phase, players: names.map((name) => name && { name, bot: name === "Ordi" }) });
  const was = g("lobby", "Ana", null, null, null);
  assert.equal(arrived(was, g("lobby", "Ana", "Ben", null, null), 0), 1);
  assert.equal(arrived(was, g("lobby", null, "Ben", null, "Ana"), 3), 1, "les équipes sont tirées au sort");
  assert.equal(arrived(was, g("lobby", "Ana", "Ana", null, null), 0), 1, "même prénom");
  assert.equal(arrived(g("lobby", "Ana", "Ben", null, null), g("lobby", "Ana", "Ana", null, "Ben"), 0), 1, "même prénom, et Ben attendait déjà");
  assert.equal(arrived(was, g("lobby", "Nana", null, null, null), 0), -1, "un pseudo changé");
  assert.equal(arrived(g("lobby", "Ana", "Ben"), g("lobby", "Ana", null), 0), -1, "un départ");
  assert.equal(arrived(was, g("jack", "Ana", "Ordi", "Ordi", "Ordi"), 0), -1, "la partie commence");
  assert.equal(arrived(undefined, g("lobby", "Ana", "Ben"), 0), -1, "on revient dans le salon");
});

test("Les boules, le rond et les gestes choisis suivent le pseudo, sans rien d’inconnu", async (t) => {
  const { call } = await club(t),
    chosen = { boules: "inox", rond: "corail", atelier: { stries: "double", surnom: "ANA" }, geste: "+gauche" };
  // Rien tant que rien n'est choisi, et un appareil neuf n'écrit rien.
  assert.equal((await call(ana, "list", { affaires: {} })).affaires, null);
  // Les choix d'un appareil d'avant sont repris une fois.
  assert.deepEqual((await call(ana, "list", { affaires: { ...chosen, sac: "rien", but: "corail", truc: 1, pointage: "faux" } })).affaires, chosen);
  assert.deepEqual((await call(ana, "list", { affaires: { boules: "pape" } })).affaires, chosen);
  assert.deepEqual((await call(ana, "list")).affaires, chosen);
  // Un choix du joueur les remplace, même pour revenir au départ.
  assert.deepEqual((await call(ana, "list", { affaires: { boules: "pape" }, moved: true })).affaires, { boules: "pape" });
  assert.deepEqual((await call(ana, "list", { affaires: {}, moved: true })).affaires, {});
  for (const bad of [null, [], "x"]) assert.deepEqual((await call(ana, "list", { affaires: bad, moved: true })).affaires, {});
});

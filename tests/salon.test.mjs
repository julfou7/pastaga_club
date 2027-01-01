import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../lib/service.mjs";
import { Salon } from "../lib/salon.mjs";
import { cleanPing, gather, hasGame, helping, nearby, pingPause } from "../lib/pings.mjs";
import { worthAsking } from "../lib/game.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const ana = "a".repeat(32), ben = "b".repeat(32);

// A room on a fake Durable Object: sockets, alarm and clock are driven by the test.
async function table(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const sockets = new Set();
  let alarm = null, wakes = 0, written = 0;
  const { prepare } = db;
  db.prepare = (text) => {
    if (!/^\s*SELECT/.test(text)) written++;
    return prepare(text);
  };
  const salon = new Salon(
    {
      setWebSocketAutoResponse() {},
      getWebSockets: () => [...sockets],
      waitUntil: (work) => { work.catch(assert.fail); },
      getWebSocketAutoResponseTimestamp: (ws) => ws.ping,
      storage: {
        setAlarm: async (at) => { alarm = at; },
        deleteAlarm: async () => { alarm = null; },
      },
    },
    { DB: db },
  );
  const post = (token, op) =>
    new Request("http://localhost/api/club", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...op }),
    });
  const { code } = await (await serve(post(ana, { action: "create", size: 2, name: "Ana" }), db)).json();
  const call = async (token, op) => {
    const res = await salon.fetch(post(token, { code, ...op }));
    return { status: res.status, ...(await res.json()) };
  };
  const connect = async (token, chat = true, spots = chat, typists = chat) => {
    let note = { code };
    const ws = {
      ping: null, got: [], state: {}, alive: true,
      serializeAttachment: (v) => { note = structuredClone(v); },
      deserializeAttachment: () => structuredClone(note),
      send: (text) => {
        const m = JSON.parse(text);
        ws.got.push(m);
        ws.state = { ...ws.state, ...m };
      },
      close: () => sockets.delete(ws),
      hello: () => salon.webSocketMessage(ws, JSON.stringify({ token, version: ws.state.version, ...(chat && { chat }), ...(spots && { spots }), ...(typists && { typists }) })),
      cut: async () => { sockets.delete(ws); await salon.webSocketClose(ws); },
    };
    sockets.add(ws);
    await ws.hello();
    return ws;
  };
  // Seconds go by. Players only send their free ping, and the alarm rings when it is due.
  let ticks = 0; // across calls: ten waits of 1 s hold a ping too
  const wait = async (seconds) => {
    for (let i = 0; i < seconds * 10; i++) {
      t.mock.timers.tick(100);
      if (++ticks % 100 === 0) for (const ws of sockets) if (ws.alive) ws.ping = new Date();
      if (alarm && Date.now() >= alarm) {
        alarm = null;
        wakes++;
        await salon.alarm();
      }
    }
  };
  const react = (ws, id) => salon.webSocketMessage(ws, JSON.stringify({ react: id }));
  const say = (ws, text) => salon.webSocketMessage(ws, JSON.stringify({ say: text }));
  const type = (ws, typing) => salon.webSocketMessage(ws, JSON.stringify({ typing }));
  const point = (ws, spot) => salon.webSocketMessage(ws, JSON.stringify({ spot }));
  await call(ben, { action: "join", name: "Ben" });
  const a = await connect(ana), b = await connect(ben);
  // `seen`: everyone sees the terrain at once.
  const start = async (seen = true) => {
    await call(ana, { action: "start", fill: true, version: a.state.version });
    if (seen) for (const token of [ana, ben]) await call(token, { action: "here" });
  };
  const aim = { x: 0, z: 8, style: 0, error: 0 };
  // Reach a turn that belongs to `ws`, everyone playing at once.
  const turnOf = async (ws) => {
    for (let i = 0; i < 600; i++) {
      const s = a.state;
      if (s.game.phase === "end") await call(ana, { action: "next", version: s.version });
      else if (["jack", "play"].includes(s.game.phase)) {
        if (s.game.turn === ws.state.me) return;
        const who = [a, b].find((x) => x.state.me === s.game.turn);
        if (who) await call(who === a ? ana : ben, { action: "throw", version: s.version, aim });
      }
      await wait(1);
    }
    assert.fail("Le tour attendu n’arrive jamais.");
  };
  return { salon, sent: () => written, a, b, call, react, say, type, point, connect, wait, start, turnOf, aim, code, sockets, alarm: () => alarm, wakes: () => wakes };
}

test("Un coup arrive aussitôt chez les autres, sans qu’ils demandent", async (t) => {
  const { a, b, call, start, turnOf, wait, aim } = await table(t);
  await start();
  assert.equal(b.state.game.phase, "jack");
  await turnOf(b);
  await wait(6);
  const played = await call(ben, { action: "throw", version: b.state.version, aim });
  assert.equal(played.status, 200);
  assert.equal(a.state.version, played.version);
  assert.deepEqual(a.state.game, played.game);
  assert.notEqual(a.state.me, b.state.me);
});

test("Rien ne circule quand personne ne joue", async (t) => {
  const { a, b, start, turnOf, wait, wakes } = await table(t);
  const quiet = [a.got.length, b.got.length];
  await wait(600);
  // In the lobby, one look a minute for a player who went silent.
  assert.ok(wakes() <= 10);
  assert.deepEqual([a.got.length, b.got.length], quiet);
  await start();
  await turnOf(b);
  await wait(6);
  const before = [a.got.length, b.got.length, wakes()];
  await wait(20);
  assert.deepEqual([a.got.length, b.got.length], before.slice(0, 2));
  assert.ok(wakes() - before[2] <= 4);
});

test("L’ordi joue son tour sans qu’aucun joueur demande", async (t) => {
  const { a, start, turnOf, wait } = await table(t);
  await start();
  await turnOf(a);
  const seq = a.state.game.seq;
  // Ana never plays: her time ends, then the game goes on.
  await wait(75);
  assert.ok(a.state.game.seq > seq);
});

test("Un joueur connecté mais immobile garde tout son temps", async (t) => {
  const { b, start, turnOf, wait } = await table(t);
  await start();
  await turnOf(b);
  const { version, timeLeft } = b.state;
  await wait(Math.floor(timeLeft / 1000) - 1);
  assert.equal(b.state.version, version);
  await wait(3);
  assert.ok(b.state.version > version);
});

for (const [name, vanish] of [
  ["qui ferme son onglet", (ws) => ws.cut()],
  ["dont le téléphone s’endort", (ws) => { ws.alive = false; }],
])
  test(`Un joueur ${name} est absent, puis reprend sa place`, async (t) => {
    const { a, b, start, turnOf, wait, connect } = await table(t);
    await start();
    await turnOf(b);
    await wait(6);
    const { version } = b.state;
    await vanish(b);
    await wait(14);
    assert.equal(a.state.version, version, "pas encore absent");
    await wait(14);
    assert.ok(a.state.version > version, "l’ordi a joué");
    assert.equal(a.state.away[1], true);
    const back = await connect(ben);
    assert.equal(back.state.me, 1);
    assert.equal(back.state.away[1], false);
    assert.equal(a.state.away[1], false);
  });

for (const [name, vanish, delay] of [
  ["qui ferme son onglet", (ws) => ws.cut(), 26],
  ["dont le téléphone s’endort", (ws) => { ws.alive = false; }, 90],
])
  test(`Dans le salon, on voit partir et revenir un joueur ${name}`, async (t) => {
    const { a, b, wait, connect } = await table(t);
    await wait(30);
    assert.deepEqual(a.state.away, [false, false, false, false]);
    await vanish(b);
    await wait(delay);
    assert.equal(a.state.away[1], true);
    await connect(ben);
    assert.equal(a.state.away[1], false);
  });

test("Une absence se voit pendant le tour d’un autre joueur", async (t) => {
  const { a, b, start, turnOf, wait } = await table(t);
  await start();
  await turnOf(a);
  const { version } = a.state;
  b.alive = false;
  await wait(27);
  assert.equal(a.state.version, version, "toujours le tour d’Ana");
  assert.equal(a.state.away[1], true);
});

test("Un joueur seul dans son salon ne réveille pas le serveur", async (t) => {
  const { b, call, wait, wakes } = await table(t);
  await call(ben, { action: "leave" });
  const before = wakes();
  await wait(300);
  assert.equal(wakes(), before);
  assert.ok(b);
});

test("Une partie que personne ne regarde s’arrête, puis reprend", async (t) => {
  const { a, b, start, wait, connect, alarm } = await table(t);
  await start();
  await a.cut();
  await b.cut();
  await wait(120);
  assert.equal(alarm(), null);
  const back = await connect(ana);
  const { version } = back.state;
  await wait(90);
  assert.ok(back.state.version > version);
});

test("Un joueur retiré par le capitaine est prévenu et déconnecté", async (t) => {
  const { a, b, call, sockets } = await table(t);
  await call(ana, { action: "remove", index: 1, version: a.state.version });
  assert.equal(b.got.at(-1).status, 403);
  assert.ok(!sockets.has(b));
  assert.equal(a.state.game.players[1], null);
});

test("Une réaction arrive chez les autres sans toucher à la partie", async (t) => {
  const { a, b, start, react } = await table(t);
  await start();
  const { version } = a.state, seen = a.got.length;
  await react(a, "chatte");
  assert.deepEqual(b.got.at(-1), { react: "chatte", by: a.state.me });
  assert.equal(a.got.length, seen);
  await b.hello();
  assert.equal(b.state.version, version);
});

test("Une réaction par joueur toutes les trois secondes, même après une reconnexion ou dans deux onglets", async (t) => {
  const { a, b, connect, react, wait } = await table(t);
  const twin = await connect(ana);
  const got = () => b.got.filter((m) => m.react).map((m) => m.react);
  await react(a, "rire");
  await react(a, "pouce");
  await a.hello();
  await react(a, "pouce");
  await react(twin, "pouce");
  assert.deepEqual(got(), ["rire"]);
  await react(b, "doigt");
  assert.equal(a.got.at(-1).react, "doigt");
  await wait(3);
  await react(a, "sante");
  assert.deepEqual(got(), ["rire", "sante"]);
});

test("Une réaction inconnue ou envoyée par un inconnu ne part pas", async (t) => {
  const { a, b, connect, react } = await table(t);
  const stranger = await connect("c".repeat(32));
  const seen = [a.got.length, b.got.length];
  await react(a, "toString");
  await react(a, "<b>");
  await react(stranger, "rire");
  assert.deepEqual([a.got.length, b.got.length], seen);
});

test("Un message passe aux autres sans rien enregistrer, une fois nettoyé et raccourci", async (t) => {
  const { a, b, say, connect, start, wait } = await table(t);
  await start();
  const said = (ws) => ws.got.filter((m) => m.say).map((m) => [m.by, m.say]);
  const { version } = b.state;
  await say(a, "  Bien\n joué \u202e<b>toi</b> !  ");
  assert.deepEqual(said(b), [[a.state.me, "Bien joué <b>toi</b> !"]]);
  assert.deepEqual(said(a), []);
  // Too soon, then empty.
  await say(a, "Et encore");
  await wait(1);
  await say(a, " \n ");
  assert.equal(said(b).length, 1);
  await say(a, "é".repeat(500));
  assert.equal(said(b)[1][1], "é".repeat(120));
  assert.equal(b.state.version, version);
  // A game opened before the chat existed would take a message for the state of the room.
  const old = await connect(ben, false);
  await wait(1);
  await say(a, "Tu me lis ?");
  assert.equal(said(b).length, 3);
  assert.deepEqual(said(old), []);
});

test("Les autres savent qui écrit, jamais quoi, et rien n’est enregistré", async (t) => {
  const { a, b, say, type, connect, start, wait } = await table(t);
  await start();
  const typed = (ws) => ws.got.filter((m) => "typing" in m),
    { me } = a.state,
    { version } = b.state;
  await type(a, false);
  assert.deepEqual(typed(b), [], "Rien à arrêter");
  await type(a, true);
  await type(a, true);
  assert.deepEqual(typed(b), [{ typing: true, by: me }], "Trop tôt pour le redire");
  await wait(3);
  await type(a, true);
  await type(a, false);
  assert.deepEqual(typed(b).slice(1), [{ typing: true, by: me }, { typing: false, by: me }]);
  // After a message, the next one may be told at once.
  await type(a, true);
  await say(a, "Salut");
  await type(a, true);
  assert.equal(typed(b).length, 5);
  // Another tab of the same player learns nothing, nor does a game opened before this existed.
  const twin = await connect(ana),
    old = await connect(ben, true, true, false);
  await wait(3);
  await type(a, true);
  assert.equal(typed(b).length, 6);
  assert.deepEqual([typed(a), typed(twin), typed(old)], [[], [], []]);
  assert.equal(b.state.version, version);
});

test("Un endroit montré n’arrive qu’aux coéquipiers, sans rien enregistrer", async (t) => {
  const { a, b, call, point, connect, start, wait } = await table(t),
    cam = "c".repeat(32);
  await call(cam, { action: "join", name: "Cam" });
  const c = await connect(cam);
  await start();
  const all = [a, b, c],
    mate = all.find((x) => x !== a && x.state.me % 2 === a.state.me % 2),
    rival = all.find((x) => x.state.me % 2 !== a.state.me % 2),
    shown = (ws) => ws.got.filter((m) => m.spot).map((m) => [m.by, m.spot]);
  const { version } = mate.state;
  await point(a, { x: 0.12345, z: 8, shoot: true, extra: "non" });
  assert.deepEqual(shown(mate), [[a.state.me, { x: 0.123, z: 8, shoot: true }]]);
  assert.deepEqual([shown(a), shown(rival)], [[], []]);
  // Too soon.
  await point(a, { x: 1, z: 7 });
  assert.equal(shown(mate).length, 1);
  await wait(pingPause / 1000);
  await point(a, { x: 1, z: 7 });
  assert.deepEqual(shown(mate)[1][1], { x: 1, z: 7, shoot: false });
  assert.equal(mate.state.version, version);
  // A game opened before this existed would take it for the state of the room.
  const old = await connect(mate === c ? cam : ben, true, false);
  await wait(2);
  await point(a, { x: 1, z: 7 });
  assert.equal(shown(mate).length, 3);
  assert.deepEqual(shown(old), []);
});

test("On aide un coéquipier qui prépare sa boule, pas un ordi, un adversaire ni soi-même", () => {
  const person = { name: "Ana", bot: false },
    g = { phase: "play", turn: 2, players: [person, person, person, person, { name: "Dédé", bot: true }, null] };
  assert.deepEqual([-1, 0, 1, 2, 3, 4].map((me) => helping(g, me)), [false, true, false, false, false, true]);
  assert.equal(helping({ ...g, turn: 4 }, 0), false);
  assert.equal(helping({ ...g, phase: "jack" }, 0), false);
  assert.equal(helping({ ...g, phase: "end" }, 0), false);
});

test("Un endroit sans vraies coordonnées est ignoré", () => {
  for (const bad of [null, {}, { x: "1", z: 2 }, { x: NaN, z: 2 }, { x: 0, z: 1e9 }, { x: 0 }]) assert.equal(cleanPing(bad), null);
});

test("Le chat reste ouvert à un joueur après un nouvel état du salon", async (t) => {
  const { a, b, say, start, wait } = await table(t);
  await start();
  await wait(30);
  await say(b, "Toujours là");
  assert.equal(a.got.filter((m) => m.say).length, 1);
});

test("Rien ne se joue devant un terrain qui charge encore", async (t) => {
  const { a, b, call, start, wait, alarm } = await table(t);
  await start(false);
  const { game, version } = a.state,
    bot = game.players[game.turn].bot,
    now = Date.now();
  await call(ana, { action: "here" });
  await wait(10);
  assert.equal(b.state.version, version, "On attend le deuxième joueur");
  await call(ben, { action: "here" });
  assert.equal(b.state.version, version, "La partie n’a pas changé : un lancer en route reste bon");
  if (bot) {
    assert.ok(alarm() - Date.now() <= 1600, "L’ordi joue dès que tout le monde voit le terrain");
  } else {
    // Told without a new version, to everyone. The time of a player starts when they see the terrain: Ana did 10 s ago.
    for (const ws of [a, b]) assert.equal(ws.state.timeLeft, game.turn === a.state.me ? 50000 : 60000);
  }
  assert.ok(Date.now() - now < 20000);
});

test("Un joueur dont le terrain n’arrive jamais ne bloque pas les autres", async (t) => {
  const { a, start, wait } = await table(t);
  await start(false);
  const { version } = a.state;
  // Twenty seconds, then a whole turn.
  await wait(19);
  assert.equal(a.state.version, version);
  await wait(63);
  assert.ok(a.state.version > version);
});

test("La vue du dessus s'ouvre d'office seulement s'il y a une boule à juger près du but", () => {
  const but = { k: 3, x: 0.2, z: 7 },
    boule = (away, out = false) => ({ k: 0, x: 0.2, z: 7 - away, out });
  assert.equal(hasGame({ balls: [] }), false);
  assert.equal(hasGame({ balls: [but] }), false);
  assert.equal(hasGame({ balls: [but, boule(3)] }), false);
  assert.equal(hasGame({ balls: [but, boule(1, true)] }), false);
  assert.equal(hasGame({ balls: [but, boule(3), boule(1)] }), true);
  // Whenever the team votes, there is a boule to look at.
  assert.ok(worthAsking < nearby);
});

test("Deux coéquipiers qui montrent la même boule font une seule marque, avec leurs prénoms", () => {
  const nameOf = (i) => ["Ana", "Rival", "Ben", "Rival", "Cam"][i],
    see = (me, ...all) => gather(all, { turn: 0, me, nameOf }).map((p) => [p.text, p.x]),
    mine = { seat: 0, x: 1, z: 8, shoot: true, at: 5 },
    ben = { ...mine, seat: 2, at: 2 },
    cam = { ...mine, seat: 4, at: 3 };
  // Alone, the thrower needs no text. A teammate reads who it is.
  assert.deepEqual(see(0, mine), [["", 1]]);
  assert.deepEqual(see(2, mine), [["Ana · Je tire là", 1]]);
  assert.deepEqual(see(2, ben), [["Tire là", 1]]);
  assert.deepEqual(see(0, ben), [["Ben · Tire là", 1]]);
  for (const me of [0, 2]) assert.deepEqual(see(me, ben, mine), [["Ana + Ben · On tire là", 1]]);
  assert.deepEqual(see(0, ben, cam), [["Ben + Cam · Tire là", 1]]);
  assert.deepEqual(see(0, mine, ben, cam), [["Ana + Ben + Cam · On tire là", 1]]);
  assert.equal(gather([mine, ben, cam], { turn: 0, me: 0, nameOf: () => "Marie-Hélène" })[0].text, "Marie-Hélène + 2 · On tire là");
  // On the ground, close to each other: where the thrower put theirs. Further apart, or a boule and the ground: two marks.
  const soil = { ...mine, shoot: false };
  assert.deepEqual(see(0, { ...soil, seat: 2, x: 1.2, at: 1 }, soil), [["Ana + Ben · On joue ici", 1]]);
  assert.equal(see(0, { ...soil, seat: 2, x: 1.4 }, soil).length, 2);
  assert.equal(see(0, ben, soil).length, 2);
  // The jack has its own words, for the thrower too.
  const goal = { x: 1, z: 8 };
  assert.equal(gather([mine], { turn: 0, me: 0, nameOf, goal })[0].text, "Tir au but !");
  assert.equal(gather([mine, ben], { turn: 0, me: 2, nameOf, goal })[0].text, "Ana + Ben · Tir au but !");
  assert.equal(gather([{ ...mine, x: 1.047 }], { turn: 0, me: 0, nameOf, goal })[0].goal, false);
  // The jack and a boule against it are two targets.
  assert.equal(see(0, mine, { ...ben, x: 1.047 }).length, 2);
});

test("Celui qui joue peut enlever sa marque", () => {
  assert.deepEqual(cleanPing({ x: 1, z: 8, shoot: true, off: true }), { x: 1, z: 8, shoot: true, off: true });
  assert.equal("off" in cleanPing({ x: 1, z: 8, off: "oui" }), false);
});

// On a boule of Ben, whose 30 s have just begun.
async function aiming(t) {
  const room = await table(t);
  await room.start();
  await room.turnOf(room.b);
  while (room.b.state.game.phase === "jack") {
    await room.call(ben, { action: "throw", version: room.b.state.version, aim: room.aim });
    await room.wait(6);
    await room.turnOf(room.b);
  }
  // The boules of the last throw have stopped.
  await room.wait(Math.ceil(room.b.state.readyIn / 1000));
  await room.b.hello();
  const hold = (ws, seq = ws.state.game.seq) => room.salon.webSocketMessage(ws, JSON.stringify({ aiming: seq }));
  return { ...room, hold, left: room.b.state.timeLeft };
}
test("Le temps s’arrête pendant que le joueur vise, et tout le monde le voit", async (t) => {
  const { a, b, hold, wait, left, call, aim, sent } = await aiming(t);
  const { version } = b.state, before = sent();
  await hold(b);
  for (const ws of [a, b]) assert.deepEqual([ws.state.held, ws.state.version], [30000, version]);
  await wait(20);
  await hold(b, false);
  for (const ws of [a, b]) assert.deepEqual([ws.state.held, ws.state.timeLeft], [0, left], "Les 20 s de visée ne comptent pas");
  assert.equal(sent(), before, "Rien n’est écrit dans la base");
  await wait(Math.floor(left / 1000) - 1);
  assert.equal(b.state.version, version);
  // The version is still the one of the throw being prepared.
  assert.equal((await call(ben, { action: "throw", version, aim })).status, 200);
  assert.equal(a.state.held, 0);
});
test("Viser n’arrête le temps que 30 s par boule : personne ne bloque la partie", async (t) => {
  const { b, hold, wait, left } = await aiming(t);
  const { version } = b.state;
  await hold(b);
  await wait(15);
  await hold(b, false);
  await hold(b);
  assert.equal(b.state.held, 15000);
  await wait(15 + Math.floor(left / 1000) - 1);
  assert.equal(b.state.version, version);
  await wait(3);
  assert.ok(b.state.version > version, "l’ordi a joué");
  assert.equal(b.state.game.last.standIn, "time");
});
test("Seul celui qui joue arrête le temps, et seulement pour sa boule", async (t) => {
  const { a, b, hold, left } = await aiming(t);
  await hold(a);
  await hold(b, b.state.game.seq - 1);
  await hold(b, "7");
  await b.hello();
  assert.deepEqual([b.state.held, b.state.timeLeft], [0, left]);
});
test("Une connexion coupée en visant garde le temps déjà rendu, et un absent n’en a pas", async (t) => {
  const { a, b, hold, wait, left, connect } = await aiming(t);
  const { version } = b.state;
  await hold(b);
  await wait(10);
  await b.cut();
  const back = await connect(ben);
  assert.deepEqual([back.state.held, back.state.timeLeft], [20000, left]);
  await back.cut();
  await wait(27);
  assert.ok(a.state.version > version, "l’ordi joue à la place de l’absent");
  assert.equal(a.state.game.last.standIn, "away");
});

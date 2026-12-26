import test from "node:test";
import assert from "node:assert/strict";
import {
  adjudicate, automatic, boulesOf, canGather, crewText, drawTeams, formatName, hasRole, lineup, lobby,
  goalKey, goalOf, goals, perform, remaining, start, throwBall, usualGoal,
} from "../lib/game.mjs";
import { anyMap, drawMap, mapName, maps, nightOf, placeOf, places, reel } from "../lib/maps.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const person = (name, kit = 0) => ({ name, kit, bot: false });
// A room where `seats` holds the names, or null for a free seat.
const room = (size, ...seats) => {
  const g = lobby(size, "port");
  g.players = seats.map((name) => name && person(name));
  return g;
};
const names = (g) => g.players.map((p) => p?.name ?? null);
const team = (g, t) => names(g).filter((n, i) => n && i % 2 === t).sort();

test("À cinq sans ordis : 3 contre 2, avec 6 boules par équipe", () => {
  const g = room(3, "A", "B", "C", "D", "E", null);
  assert.equal(crewText(g), "3 contre 2 · 2 et 3 boules chacun");
  perform(g, { action: "start", gaps: true }, 0);
  assert.deepEqual(names(g), ["A", "B", "C", "D", "E", null]);
  assert.deepEqual(g.left, [2, 3, 2, 3, 2, 0]);
  assert.deepEqual([remaining(g, 0), remaining(g, 1)], [6, 6]);
  assert.equal(formatName(g), "3 contre 2");
  assert.deepEqual(lineup(g, 0).map((i) => g.players[i].kit), [0, 1, 2]);
  assert.deepEqual(lineup(g, 1).map((i) => g.players[i].kit), [0, 2]);
});

test("À trois sans ordis : 2 contre 1, la personne seule a 6 boules et pas de rôle", () => {
  // In a triplette too, and whichever team is short.
  for (const g of [room(2, "A", "B", null, "C"), room(3, "A", "B", null, null, null, "C")]) {
    perform(g, { action: "start", gaps: true }, 0);
    assert.equal(g.size, 2);
    assert.deepEqual(names(g), ["A", "B", null, "C"]);
    assert.deepEqual(g.left, [6, 3, 0, 3]);
    assert.equal(boulesOf(g), 6);
    assert.equal(g.players[0].kit, 1);
    assert.equal(hasRole(g, 0), false);
    assert.equal(hasRole(g, 1), true);
  }
});

test("À quatre dans une triplette, on joue une doublette, et à deux un tête-à-tête", () => {
  const four = room(3, "A", null, null, "B", "C", "D");
  perform(four, { action: "start", gaps: true }, 0);
  assert.deepEqual(names(four), ["A", "B", "C", "D"]);
  assert.deepEqual(four.left, [3, 3, 3, 3]);
  assert.equal(formatName(four), "Doublette");
  const two = room(2, null, "B", "A", null);
  two.host = 2;
  perform(two, { action: "start", gaps: true }, 2);
  assert.deepEqual([names(two), two.size, two.host], [["A", "B"], 1, 0]);
});

test("Deux joueurs d’écart ou une équipe vide : la partie ne part pas sans ordis", () => {
  for (const g of [room(3, "A", "B", "C", null, "D", null), room(2, "A", null, "B", null)]) {
    assert.equal(canGather(g), false);
    assert.throws(() => perform(g, { action: "start", gaps: true }, 0), /Équilibre/);
    assert.equal(g.phase, "lobby");
  }
  assert.throws(() => perform(room(2, "A", "B", "C", null), { action: "start" }, 0), /places à remplir/);
});

test("Une partie à 3 contre 2 ou 2 contre 1 va au bout, revanche comprise", () => {
  for (const g of [room(3, "A", "B", "C", "D", null, "E"), room(2, "A", "B", "C", null)]) {
    g.goal = 7;
    perform(g, { action: "start", gaps: true }, 0);
    for (let n = 0; g.phase !== "won" && n < 2000; n++) {
      if (g.phase === "end") perform(g, { action: "next" }, 0);
      assert.ok(g.players[g.turn], "Le tour tombe sur une place vide.");
      throwBall(g, automatic(g));
      assert.ok(g.left.every((x) => x >= 0));
    }
    assert.equal(g.phase, "won");
    assert.ok(g.history.every(({ n }) => n <= 6));
    const left = g.players.map((p) => !p);
    perform(g, { action: "again" }, g.host);
    assert.deepEqual(g.players.map((p) => !p), left);
    assert.deepEqual([remaining(g, 0), remaining(g, 1)], [6, 6]);
    assert.equal(g.past.length, 1);
  }
});

test("But nul : la personne seule marque toutes ses boules restantes", () => {
  const g = room(2, "A", "B", null, "C");
  perform(g, { action: "start", gaps: true }, 0);
  g.phase = "play";
  g.balls = [];
  g.left = [5, 0, 0, 0];
  adjudicate(g, 1);
  assert.deepEqual([g.result.team, g.result.n], [0, 5]);
});

test("Le tirage des équipes garde tout le monde, au plus un joueur d’écart, et suit le capitaine", () => {
  const duos = new Set(),
    captains = new Set();
  for (let n = 0; n < 300; n++) {
    const g = room(3, "A", "B", "C", "D", "E", null);
    drawTeams(g);
    assert.deepEqual(names(g).filter(Boolean).sort(), ["A", "B", "C", "D", "E"]);
    assert.ok(canGather(g));
    assert.equal(g.players[g.host].name, "A");
    duos.add([team(g, 0), team(g, 1)].find((x) => x.length === 2).join(""));
    captains.add(g.host % 2);
  }
  assert.equal(duos.size, 10, "Les dix paires possibles sortent toutes.");
  assert.equal(captains.size, 2);
});

test("Au tirage, chacun retrouve le rôle demandé dès qu’il est libre", () => {
  const g = room(2, "A", "B", null, null);
  g.players[0] = { ...person("A", 2), wish: 0 };
  g.players[1] = { ...person("B", 2), wish: 2 };
  drawTeams(g);
  assert.deepEqual(g.players.filter(Boolean).map((p) => [p.name, p.kit]).sort(), [["A", 0], ["B", 2]]);
});

test("Le menu montre un seul Vieux-Port, et lui seul a une nuit", () => {
  assert.deepEqual(places.filter((id) => maps[id].name.startsWith("Le Vieux-Port")), ["port"]);
  assert.deepEqual(places.filter(nightOf), ["port"]);
  // Games and choices already saved at night go on.
  assert.equal(drawMap("nuit"), "nuit");
  assert.equal(lobby(1, "nuit").map, "nuit");
  assert.equal(placeOf("nuit"), "port");
  assert.equal(placeOf(anyMap), anyMap);
});

test("« Au hasard » tire parmi tous les terrains au lancement", () => {
  const all = Object.keys(maps);
  assert.ok(!all.includes(anyMap));
  // Each place has one chance, whether or not it has a night; every map can come out.
  const drawn = Array.from({ length: 2 * places.length }, (_, i) => drawMap(anyMap, () => (i + 0.5) / (2 * places.length)));
  assert.deepEqual(new Set(drawn), new Set(all));
  for (const id of places) assert.equal(drawn.filter((d) => placeOf(d) === id).length, 2);
  assert.equal(drawMap("finale"), "finale");
  assert.equal(mapName(anyMap), "Terrain au hasard");
  for (const last of all) {
    const next = Array.from({ length: 40 }, (_, i) => placeOf(drawMap(anyMap, () => (i + 0.5) / 40, last)));
    assert.deepEqual(new Set(next), new Set(places.filter((id) => id !== placeOf(last))));
  }
  const g = lobby(1, anyMap);
  assert.equal(g.map, anyMap);
  g.players = [person("A"), person("B")];
  start(g);
  const { map } = g;
  assert.ok(all.includes(map));
});

const token = (n) => "abcdef"[n].repeat(32);
async function online(size, people, options = {}) {
  const db = database();
  const call = async (who, op) => {
    const res = await serve(
      new Request("http://localhost/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token(who), ...op }),
      }),
      db,
    );
    return { status: res.status, ...(await res.json()) };
  };
  const { code } = await call(0, { action: "create", size, name: "J0", draw: true, ...options });
  for (let i = 1; i < people; i++) await call(i, { action: "join", code, name: "J" + i });
  const poll = (who) => call(who, { action: "poll", code });
  const act = async (who, op) => call(who, { code, version: (await poll(who)).version, ...op });
  // Everyone sees the same game, and themselves at their own seat.
  const check = async (who = Array.from({ length: people }, (_, i) => i)) => {
    const all = await Promise.all(who.map(poll));
    all.forEach((s, i) => {
      assert.equal(s.game.players[s.me].name, "J" + who[i]);
      assert.deepEqual(s.game.players, all[0].game.players);
    });
    return all[0].game;
  };
  return { call, act, poll, check, code };
}

test("En ligne, les équipes vues dans le salon sont celles de la partie, à cinq sans ordis", async () => {
  for (let n = 0; n < 12; n++) {
    const { act, check } = await online(3, 5, { map: anyMap });
    const before = await check();
    assert.equal(before.draw, true);
    assert.equal(before.map, anyMap);
    assert.equal((await act(1, { action: "start", gaps: true })).status, 400);
    assert.equal((await act(0, { action: "start", gaps: true })).status, 200);
    const g = await check();
    assert.deepEqual([team(g, 0), team(g, 1)], [team(before, 0), team(before, 1)]);
    assert.equal(g.players[g.host].name, "J0");
    assert.ok(Object.hasOwn(maps, g.map));
    assert.deepEqual([remaining(g, 0), remaining(g, 1)], [6, 6]);
  }
});

test("Un départ du salon refait le tirage, et chacun garde sa place", async () => {
  const { call, act, check, code } = await online(3, 5);
  await call(0, { action: "leave", code });
  let g = await check([1, 2, 3, 4]);
  assert.deepEqual([team(g, 0).length, team(g, 1).length], [2, 2]);
  const host = +g.players[g.host].name[1],
    other = host === 1 ? 2 : 1;
  await act(host, { action: "remove", index: g.players.findIndex((p) => p?.name === "J" + other) });
  g = await check([1, 2, 3, 4].filter((i) => i !== other));
  assert.ok(canGather(g));
});

test("À la main, le capitaine échange deux joueurs, même quand le salon est plein", async () => {
  const { act, check, poll } = await online(2, 4);
  assert.equal((await act(1, { action: "teams", draw: false })).status, 400);
  assert.equal((await act(0, { action: "swap", from: 0, to: 1 })).status, 400);
  await act(0, { action: "teams", draw: false });
  const before = await check();
  assert.equal(before.draw, false);
  assert.equal((await act(1, { action: "swap", from: 0, to: 1 })).status, 400);
  for (const [from, to] of [[0, 0], [0, 9], [-1, 1], ["0", 1]])
    assert.equal((await act(0, { action: "swap", from, to })).status, 400);
  assert.equal((await act(0, { action: "swap", from: 0, to: 1 })).status, 200);
  const g = await check(),
    [a, b, c, d] = names(before);
  assert.deepEqual(names(g), [b, a, c, d]);
  assert.equal((await poll(0)).me, g.host);
  for (const t of [0, 1]) assert.deepEqual(lineup(g, t).map((i) => g.players[i].kit), [0, 2]);
});

test("Les places ne se prennent pas pendant un tirage, et un ancien jeu garde le choix des places", async () => {
  const drawn = await online(2, 2);
  const free = (await drawn.check()).players.indexOf(null);
  assert.equal((await drawn.act(1, { action: "seat", index: free })).status, 400);
  const old = await online(2, 2, { draw: undefined });
  assert.deepEqual(names(await old.check()), ["J0", "J1", null, null]);
  assert.equal((await old.act(1, { action: "seat", index: 2 })).status, 200);
});

test("En tête-à-tête, il n’y a pas d’équipes à tirer", async () => {
  const { act, check } = await online(1, 2);
  assert.ok(!(await check()).draw);
  assert.equal((await act(0, { action: "teams", draw: true })).status, 400);
});

test("À trois, un joueur qui part est remplacé par l’ordi, avec ses boules restantes", async () => {
  const { call, act, check, code } = await online(2, 3);
  await act(0, { action: "start", gaps: true });
  const before = await check();
  await call(1, { action: "leave", code });
  const g = await check([0, 2]);
  assert.deepEqual(g.left, before.left);
  assert.equal(g.players.filter((p) => p?.bot).length, 1);
  assert.equal(g.players.filter((p) => !p).length, 1);
});
test("La roulette s'arrête sur le terrain tiré, sans montrer deux fois de suite le même lieu", () => {
  for (const map of Object.keys(maps)) {
    const strip = reel(map);
    assert.equal(strip.at(-1), map);
    for (const id of places) assert.ok(strip.some((shown) => placeOf(shown) === id));
    strip.slice(1).forEach((id, i) => assert.notEqual(placeOf(id), placeOf(strip[i])));
  }
});
test("Le menu propose 13 points en équipe et 7 en tête-à-tête, et une partie d'avant ce choix continue en 13", () => {
  assert.deepEqual([1, 2, 3].map(usualGoal), [7, 13, 13]);
  assert.ok([1, 2, 3].every((size) => goals.includes(usualGoal(size))));
  // The two team formats share the goal picked by hand, one against one has its own.
  assert.equal(goalKey(2), goalKey(3));
  assert.notEqual(goalKey(1), goalKey(2));
  assert.equal(goalOf(undefined), 13);
});

test("À la revanche, « Au hasard » change de lieu, et un terrain choisi reste", () => {
  for (const [choice, moves] of [[anyMap, true], ["candou", false]]) {
    const g = lobby(1, choice);
    g.players = [{ name: "A", bot: false, kit: 0 }, { name: "B", bot: false, kit: 0 }];
    perform(g, { action: "start" }, g.host);
    for (let i = 0; i < 12; i++) {
      const last = placeOf(g.map);
      g.phase = "won";
      perform(g, { action: "again" }, g.host);
      assert.equal(placeOf(g.map) !== last, moves);
    }
  }
});

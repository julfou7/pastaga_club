import assert from "node:assert/strict";
import test from "node:test";
import { createCommentator, lines } from "../lib/commentary.mjs";
import { chances } from "../lib/odds.mjs";
import { airTiming, createAir, isAwaited, statsNow } from "../lib/onair.mjs";
import { era } from "../lib/stats.mjs";

const deeds = (more) => ({ boules: 0, calls: {}, ...more }),
  past = { era, games: 9, wins: 5, boules: 80, shots: 20, hits: 14, points: 40, gap: 14000, form: "DVVV" },
  busy = deeds({ boules: 8, points: 4, gap: 1200, shots: 4, hits: 3, calls: { carreau: 1 } }),
  game = (more = {}) => ({
    id: "a", phase: "play", map: "candou", round: 3, size: 1, goal: 13, score: [2, 3], turn: 1, left: [2, 2], balls: [], soil: { seed: 1 },
    history: [{ team: 0, n: 2 }, { team: 1, n: 3 }], last: { id: 9, k: 1, actor: 0, aim: { style: 0 }, before: [] },
    players: [{ name: "Julian", kit: 0 }, { name: "Fanette", kit: 2, stats: past }], deeds: [deeds(), busy], botDeeds: [], ...more,
  }),
  rivals = [null, { duel: [5, 3], against: [0, 0], together: [0, 0] }],
  kinds = (g, more = { me: 0, rivals }) => statsNow(g, more).map(({ kind }) => kind);

test("une stat ne s'affiche qu'au tour d'une autre vraie personne, hors de la salle", () => {
  assert.equal(isAwaited(game(), 0, []), true);
  assert.equal(isAwaited(game(), 1, []), false);
  assert.equal(isAwaited(game(), -1, []), false);
  assert.equal(isAwaited(game(), 0, [false, true]), false);
  for (const more of [{ map: "masters" }, { phase: "jack" }, { phase: "end" }, { kid: true }, { tir: {} }, { turn: 0 }]) assert.equal(isAwaited(game(more), 0, []), false);
  for (const more of [{ bot: true }, { kid: true }]) assert.equal(isAwaited(game({ players: [{ name: "Julian" }, { name: "Léo", ...more }] }), 0, []), false);
  // Un adversaire comme un coéquipier, jamais son propre tour ni celui d'un ordi.
  const four = ["Ana", "Zoé", "Ludo", "Théo"].map((name) => ({ name, kit: 0 }));
  assert.equal(isAwaited(game({ size: 2, players: four, turn: 2 }), 0, []), true);
  assert.equal(isAwaited(game({ size: 2, players: four, turn: 0 }), 0, []), false);
  const allies = four.map((p, i) => ({ ...p, bot: i % 2 === 1 }));
  assert.equal(isAwaited(game({ size: 2, players: allies, turn: 2 }), 0, []), true);
  assert.equal(isAwaited(game({ size: 2, players: allies, turn: 3 }), 0, []), false);
  assert.equal(isAwaited(game({ size: 2, players: four, turn: 3 }), 0, []), true);
});

test("rien quand il y a trop peu de boules ou de parties pour que le chiffre ait un sens", () => {
  assert.deepEqual(kinds(game()), ["gap", "shots", "carreaux", "best", "chances", "usualShots", "usualGap", "form", "duel"]);
  const fresh = game({ history: [], score: [0, 0], deeds: [deeds(), deeds({ boules: 4, points: 2, gap: 500, shots: 2, hits: 2 })], players: [{ name: "Julian", kit: 0 }, { name: "Fanette", kit: 2 }] });
  assert.deepEqual(kinds(fresh, { me: 0, rivals: null }), []);
});

test("les chances partent de 0 à 0 et finissent sur le chiffre du moment", () => {
  const { path } = statsNow(game(), { me: 0 }).find(({ kind }) => kind === "chances");
  assert.equal(path.length, 3);
  assert.equal(path.at(-1), chances(game())[0]);
});

test("les stats varient, sans répétition, avec au moins trois lancers entre deux", () => {
  for (let n = 0; n < 30; n++) {
    const pick = createAir(),
      shown = [];
    for (let id = 2; id < 60; id++) {
      const one = pick(game({ last: { ...game().last, id } }), { me: 0, rivals });
      if (one) shown.push([id, one]);
    }
    assert.equal(shown.length, 9);
    assert.equal(new Set(shown.map(([, { once }]) => once)).size, 9);
    // Tir, distance, chances, passé, exploit et face-à-face passent d'abord une fois chacun.
    const group = { usualShots: "past", usualGap: "past", form: "past", carreaux: "great", best: "great" };
    assert.equal(new Set(shown.slice(0, 6).map(([, { kind }]) => group[kind] ?? kind)).size, 6);
    shown.slice(1).forEach(([id], i) => assert.ok(id - shown[i][0] >= airTiming.every));
  }
});

test("la phrase de Dédé dit le chiffre montré, ou annonce ses comptes", () => {
  const g = game(),
    said = (stat) => createCommentator({ me: 0 }).figure(g, stat)?.[0];
  assert.equal(said({ kind: "shots", hits: 3, shots: 4 }), "tir-3-4-1");
  assert.equal(said({ kind: "gap", gap: 0.31 }), "moyenne-30-1");
  assert.match(said({ kind: "usualShots", rate: 0.7 }), /^profil-tir-haut-/);
  assert.match(said({ kind: "usualShots", rate: 0.2 }), /^profil-tir-bas-/);
  assert.match(said({ kind: "form", form: "DVVV" }), /^profil-victoires-/);
  assert.match(said({ kind: "form", form: "VDDD" }), /^profil-defaites-/);
  // D'un coéquipier, il ne dit pas de se méfier.
  assert.equal(said({ kind: "usualShots", rate: 0.7, seat: 2, me: 0 }), "profil-tir-haut-2");
  assert.equal(said({ kind: "form", form: "DVVV", seat: 2, me: 0 }), "profil-victoires-2");
  assert.equal(said({ kind: "chances", path: [0.5, 0.52] }), "prono-moitie-1");
  assert.match(said({ kind: "chances", path: [0.5, 0.97] }), /^prono-bas-[34]$/);
  // Rien n'est écrit par terre hors de la salle.
  assert.match(said({ kind: "chances", path: [0.5, 0.7] }), /^prono-sol-[234]$/);
  for (const stat of [{ kind: "duel" }, { kind: "best", n: 4 }, { kind: "form", form: "VDV" }, { kind: "gap", gap: 1.4 }, { kind: "usualShots", rate: 0.45 }])
    assert.match(said(stat), /^carnet-/);
});

test("Dédé ne se répète pas pendant l'attente et se tait dans une fin serrée", () => {
  const say = createCommentator({ me: 0 }),
    heard = Array.from({ length: 6 }, () => say.figure(game(), { kind: "duel" })?.[0]).filter(Boolean);
  assert.equal(heard.length, 3);
  assert.equal(new Set(heard).size, 3);
  assert.ok(heard.every((id) => lines[id]));
  assert.equal(createCommentator().figure(game({ score: [11, 12] }), { kind: "shots", hits: 3, shots: 4 }), null);
});

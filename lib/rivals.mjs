// The record between two players, from their online games. Three separate counts: one against one,
// on opposite teams, and on the same team. Documented in docs/GAMEPLAY.md.
import { digest } from "./google.mjs";
import { isQuit } from "./stats.mjs";

export const friendToken = /^[a-f0-9]{64}$/;
// [won, lost], as seen by the player who looks.
const blank = () => ({ duel: [0, 0], against: [0, 0], together: [0, 0] });
const marks = (list) => list.map(() => "?").join(",");
const count = (record, { duel, together, won, n }) => {
  record[together ? "together" : duel ? "duel" : "against"] = [won, n - won];
  return record;
};

// Remembers who sits behind a seat, if they have a nickname. Only the hash of the secret is kept, and
// never sent to the players. The nickname is looked up when it is needed: it may join an account.
export async function introduce(room, token, friend) {
  if (typeof friend !== "string" || !friendToken.test(friend)) return;
  room.people = { ...room.people, [token]: await digest(friend) };
}
// Who holds a device, by the secret it sends, or null without a nickname.
export async function playerOf(db, friend) {
  if (typeof friend !== "string" || !friendToken.test(friend)) return null;
  const row = await db.prepare("SELECT player FROM devices WHERE secret = ?").bind(await digest(friend)).first();
  return row?.player ?? null;
}
// The character of whoever holds a device, for one that does not know it yet. Empty without a nickname.
export async function persoOf(db, friend) {
  const id = await playerOf(db, friend),
    row = id && (await db.prepare("SELECT perso FROM players WHERE id = ?").bind(id).first());
  return row?.perso ? { perso: JSON.parse(row.perso) } : {};
}
// Who holds a seat of a room, from its token.
export async function holderOf(db, room, token) {
  const secret = room.people?.[token];
  return (secret && (await db.prepare("SELECT player FROM devices WHERE secret = ?").bind(secret).first())?.player) || null;
}
// The player of each seat, or null. Someone who holds two seats has no record against themselves.
async function playersOf(db, room) {
  const secrets = room.tokens.map((t) => (t && room.people?.[t]) || null),
    known = [...new Set(secrets.filter(Boolean))];
  if (known.length < 2) return secrets.map(() => null);
  const { results } = await db
    .prepare(`SELECT secret, player FROM devices WHERE secret IN (${marks(known)})`)
    .bind(...known)
    .all();
  const ids = secrets.map((s) => results.find((r) => r.secret === s)?.player ?? null);
  return ids.map((id) => (ids.filter((other) => other === id).length > 1 ? null : id));
}
// Seats of the people who threw at least one boule themselves.
const throwers = (g, ids) => ids.flatMap((id, i) => (id && g.deeds?.[i]?.boules ? [i] : []));
// Writing the same game again changes nothing, so a move that is retried is only counted once.
const keep = (db, game, seats, { ids, g, lead, now }) =>
  seats.map((i) =>
    db
      .prepare(
        `INSERT INTO results (game,player,side,won,duel,at) VALUES (?1,?2,?3,?4,?5,?6)
         ON CONFLICT (game,player) DO UPDATE SET side=?3, won=?4`,
      )
      .bind(game, ids[i], i % 2, +(i % 2 === lead), +(g.size === 1), now),
  );
export async function keepResult(db, code, room, now) {
  const { game: g } = room;
  // A child had help: nobody won nor lost against the others.
  if (g.helped) return;
  const ids = await playersOf(db, room),
    seats = throwers(g, ids);
  if (seats.length > 1)
    await db.batch(keep(db, `${code}:${g.id}`, seats, { ids, g, lead: g.lead, now }));
}
// The seat `me` leaves for good: a defeat against each opponent, who may still play on. Nothing with
// the teammates, whose game is not over. Called before the seat is freed. Tells if it counted.
export async function keepQuit(db, code, room, me, away, now) {
  const { game: g } = room;
  if (!isQuit(g, me, away)) return false;
  const ids = await playersOf(db, room),
    seats = throwers(g, ids);
  if (!seats.includes(me)) return false;
  const rows = seats
    .filter((i) => i % 2 !== me % 2)
    .flatMap((i) => keep(db, `${code}:${g.id}:${me}-${i}`, [me, i], { ids, g, lead: i % 2, now }));
  if (rows.length) await db.batch(rows);
  return rows.length > 0;
}
// For each seat, its record with each other seat. Null when one of the two has no nickname.
export async function rivalsOf(db, room) {
  const ids = await playersOf(db, room),
    known = ids.filter(Boolean);
  if (known.length < 2) return null;
  const { results } = await db
    .prepare(
      `SELECT m.player AS me, o.player AS other, m.duel, m.side = o.side AS together, SUM(m.won) AS won, COUNT(*) AS n
       FROM results m JOIN results o ON o.game = m.game AND o.player > m.player
       WHERE m.player IN (${marks(known)}) AND o.player IN (${marks(known)})
       GROUP BY m.player, o.player, m.duel, together`,
    )
    .bind(...known, ...known)
    .all();
  const between = (a, b) =>
    results.reduce((record, r) => {
      if (r.me === a && r.other === b) return count(record, r);
      if (r.me === b && r.other === a) return count(record, { ...r, won: r.together ? r.won : r.n - r.won });
      return record;
    }, blank());
  return ids.map((a) => ids.map((b) => (a && b && a !== b ? between(a, b) : null)));
}
// Everyone a player has met: a map from their number to the record.
export function readRivals(rows) {
  const all = new Map();
  for (const r of rows) all.set(r.other, count(all.get(r.other) ?? blank(), r));
  return (id) => all.get(id) ?? blank();
}
export const metBy = (db, id) =>
  db
    .prepare(
      `SELECT o.player AS other, m.duel, m.side = o.side AS together, SUM(m.won) AS won, COUNT(*) AS n
       FROM results m JOIN results o ON o.game = m.game AND o.player <> m.player
       WHERE m.player = ? GROUP BY o.player, m.duel, together`,
    )
    .bind(id);

// Games against computers kept on the Google account of the player, to be resumed on another device. Documented in
// docs/GAMEPLAY.md. The device plays and keeps its own game as before; the server only holds the latest state.
import { formats } from "./game.mjs";
import { mapName } from "./maps.mjs";
import { isLaidOut } from "./solo.mjs";

export const soloLife = 7 * 24 * 3600000;
const most = { games: 10, size: 14000 };
const isId = (id) => typeof id === "string" && /^[a-z0-9]{1,20}$/.test(id);

// Neither a series, a challenge nor training, and never the game of a child.
export const isKept = (g) => !!g && !g.kid && !g.tir && !isLaidOut(g) && ["jack", "play", "end"].includes(g.phase);
// When to save: the player has just thrown, has to play, or a mène begins or is over. Null the rest of the time. The same text
// means that it is already done: at most one save for each boule thrown, by them or by a computer.
export const momentOf = (g) => {
  const mine = !g.players[g.turn]?.bot || g.phase === "end" || !g.last;
  return mine || g.last?.actor === 0 ? [g.id, g.round, g.seq, g.phase].join(":") : null;
};
export const gameText = (size, map, score) =>
  [formats[size]?.name ?? "Partie", mapName(map), ...(score ? [score.join("\u00a0à\u00a0")] : [])].join(" · ");

// `data` is null once the game is over or left: another device that still has it then knows, for as long as a game lives.
export const solosOf = (db, player, now) =>
  db
    .prepare(
      `SELECT game AS id, version, at, data IS NULL AS over, json_extract(data,'$.size') AS size,
         json_extract(data,'$.map') AS map, json_extract(data,'$.score') AS score
       FROM solos WHERE player = ? AND at > ? ORDER BY at DESC`,
    )
    .bind(player, now - soloLife);
export const readSolos = (rows) => ({
  solos: rows
    .filter((r) => !r.over)
    .map(({ id, version, at, size, map, score }) => ({ id, version, at, game: "Solo · " + gameText(size, map, JSON.parse(score ?? "null")) })),
  ended: rows.filter((r) => r.over).map((r) => r.id),
});
const rowOf = (db, player, id) =>
  db.prepare("SELECT version, data FROM solos WHERE player = ? AND game = ?").bind(player, id).first();
const stateOf = (row) => (row.data === null ? { over: true } : { version: row.version });

// Keeps a state further than the one known, or ends the game when there is none. Otherwise says what is known:
// { version } or { over }. Null when it makes no sense.
export async function keepSolo(db, player, { id, version, game }, now) {
  if (!isId(id)) return null;
  const old = await rowOf(db, player, id);
  if (game === null) {
    if (old?.data) await db.prepare("UPDATE solos SET data=NULL, at=? WHERE player=? AND game=?").bind(now, player, id).run();
    return { over: true };
  }
  const data = JSON.stringify(game);
  if (!Number.isSafeInteger(version) || version < 1 || !isKept(game) || game.id !== id || data.length > most.size) return null;
  if (old) {
    const { meta } = await db
      .prepare("UPDATE solos SET version=?, data=?, at=? WHERE player=? AND game=? AND data IS NOT NULL AND version < ?")
      .bind(version, data, now, player, id, version)
      .run();
    return meta.changes ? { saved: true } : stateOf(await rowOf(db, player, id));
  }
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO solos (player,game,version,data,at) VALUES (?,?,?,?,?)").bind(player, id, version, data, now),
    // Once per game: what has expired, for everyone, and the oldest beyond the limit.
    db.prepare("DELETE FROM solos WHERE at < ?").bind(now - soloLife),
    db
      .prepare(
        `DELETE FROM solos WHERE player=?1 AND data IS NOT NULL AND game NOT IN
         (SELECT game FROM solos WHERE player=?1 AND data IS NOT NULL ORDER BY at DESC LIMIT ?2)`,
      )
      .bind(player, most.games),
  ]);
  return { saved: true };
}
export async function openSolo(db, player, id) {
  const row = isId(id) ? await rowOf(db, player, id) : null;
  return !row ? { over: true } : row.data === null ? stateOf(row) : { version: row.version, game: JSON.parse(row.data) };
}

// What another device left, for this one to offer: the online game first, since others are waiting, then the tournaments
// and the games against computers, the latest first. `hidden`: ids and codes not to offer.
export const offersOf = (me, hidden) =>
  me
    ? [me.partie, ...(me.tournois ?? []), ...(me.solos ?? [])].filter((one) => one && !hidden.includes(one.code ?? one.id))
    : [];
// A game is already on screen when the page opens, last played here at `played`. Another one is worth a question if
// people wait in it, or if it was played since. A minute more: two clocks never agree. A tournament lasts for days and
// waits at home.
export const worthAsking = (offers, { local, played }) =>
  offers.some((one) => one.cup === undefined && (one.code ? local : one.at > played + 60000));

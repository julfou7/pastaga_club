// The tournaments of a player that are not over (lib/tournoi.mjs), read from the rooms: nothing more is kept about anyone.
import { cupLife, mostCups, rounds } from "./tournoi.mjs";

// `player`: their number. `seat` opens the place, as in `pending` of lib/friends.mjs.
export const cupsOf = (db, player, now) =>
  db
    .prepare(
      `SELECT r.code, t.value AS seat, t.key AS i, json_extract(r.data,'$.game.phase') AS phase,
         json_extract(r.data,'$.game.cup.round') AS round, json_extract(r.data,'$.game.score') AS score,
         json_extract(r.data,'$.game.players[0].name') AS first, json_extract(r.data,'$.game.players[2].name') AS second
       FROM rooms r CROSS JOIN json_each(r.data,'$.people') p CROSS JOIN devices d CROSS JOIN json_each(r.data,'$.tokens') t
       WHERE r.updated > ?2 AND json_extract(r.data,'$.game.cup') IS NOT NULL AND json_extract(r.data,'$.game.cup.over') IS NULL
         AND d.secret = p.value AND d.player = ?1 AND t.value = p.key
       ORDER BY r.updated DESC LIMIT ?3`,
    )
    .bind(player, now - cupLife, mostCups);
// What the home screen says of one: { code, seat, cup, game }. `cup`: the round to come or under way.
export function readCup({ code, seat, i, phase, round, score, first, second }) {
  const mate = i ? first : second,
    waiting = phase === "lobby",
    next = phase === "won" ? round + 1 : round,
    [us, them] = JSON.parse(score);
  return {
    code,
    seat,
    waiting,
    cup: next,
    game: !mate ? "En attente de ton équipier" : waiting ? `Avec ${mate}` : `Avec ${mate} · ${phase === "won" ? `Premier à ${rounds[next].goal}` : `${us}\u00a0à\u00a0${them}`}`,
  };
}

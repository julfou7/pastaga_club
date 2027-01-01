import { isJacket } from "./jacks.mjs";
import { isShirt } from "./shirts.mjs";
import { isRing, rings } from "./rings.mjs";
import {
  lobby,
  perform,
  bot,
  assignRoles,
  drawTeams,
  reseat,
  isLive,
  autoplay,
  durationFor,
  handOver,
  holding,
  isVoting,
  mayVote,
  hasChoice,
  closeVote,
  answerTime,
  turnTime,
  sizeOf,
  kidLobby,
  kidPlayer,
  pickRole,
  start,
} from "./game.mjs";
import { anyMap, entranceOf } from "./maps.mjs";
import { isRedrawn, longest } from "./intro.mjs";
import { cheerOf } from "./stakes.mjs";
import { askTime, replayTime, waitOf } from "./replay.mjs";
import { statsOf } from "./stats.mjs";
import { workFrom } from "./atelier.mjs";
import { answer, isAgreed, waitedFor } from "./rematch.mjs";
import { isKeen, lateFor, leastPause, patience, ready } from "./pause.mjs";
import { agree, ask, askFor, awaited, cutFor, deciders, hasAsked, isAsked, isDeserted, isHalted, mayHalt, waitFor } from "./halt.mjs";
import { holderOf, introduce, keepQuit, keepResult, persoOf, playerOf, rivalsOf } from "./rivals.mjs";
import { cupLife, drawCup, isCup, isOpenCup, mostCups, seatRivals } from "./tournoi.mjs";
import { cupsOf } from "./cups.mjs";
import { drawSign, mostMisses, networkHeader } from "./home.mjs";
import { isSeries, levels, series } from "./collection.mjs";
import { isLook, sentLook } from "./perso.mjs";
import { sentGestures } from "./gesture-profiles.mjs";
import { isBag } from "./bags.mjs";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codeFor = () =>
  [...crypto.getRandomValues(new Uint8Array(6))]
    .map((x) => alphabet[x & 31])
    .join("");
export const isCode = (code) =>
  typeof code === "string" && /^[A-Z2-9]{6}$/.test(code);
// A room is forgotten this long after its last change.
export const ttl = 8 * 3600000;
// Longer for a tournament that is not over.
const lifeOf = ({ game }) => (isOpenCup(game) ? cupLife : ttl);
// Presence: a connected game gives a sign of life every 10 s, so a silent seat means a closed or suspended tab.
const seenEvery = 8000;
export const awayAfter = 25000;
const animationGap = 550,
  awayTurn = 6000,
  restCheck = 60000;
const isAway = (room, i, now) =>
  !!room.tokens[i] && !!room.seen?.[i] && now - room.seen[i] > awayAfter;
// Between two mènes, once someone is ready for the next one. `room.goBy`: when the others are no longer waited for.
const isPaused = ({ game, goBy }) => game.phase === "end" && !!game.keen?.length && !!goBy;
// The result has then been on screen long enough.
const pauseEnd = (room) => room.ready - animationGap + leastPause;
// While the one who plays moves the marker or runs a gauge, the time of the turn stops. `room.aim`, only known to the room
// that keeps the players connected (lib/salon.mjs): { seq, spent, since }, in ms.
const held = ({ aim }, now) => (aim ? Math.min(holding.most * 1000, aim.spent + (aim.since ? Math.max(0, now - aim.since) : 0)) : 0);
// An absent player keeps the seat, but only gets a short turn before the computer plays.
// In the child mode, the game waits: the other player is in the next room.
const turnEnd = (room, now) =>
  isPaused(room)
    ? Math.max(room.goBy, pauseEnd(room))
    : !room.game.kid && isAway(room, room.game.turn, now)
    ? Math.min(room.deadline, room.ready + awayTurn)
    : room.deadline + held(room, now);
const absent = (room, now) => room.tokens.map((_, i) => isAway(room, i, now));
// Everyone agrees to stop the game, or to go on with it (lib/halt.mjs). `room.haltBy`: when it is too late to answer the
// question, or when those who are ready may go on without the others.
const isAsking = (room, now) => isAsked(room.game) && now < room.haltBy;
function isTurning(room, now) {
  const { game } = room,
    away = absent(room, now);
  return (isHalted(game) || (isAsking(room, now) && deciders(game).some((i) => !away[i]))) && !awaited(game, away).length;
}
function stopHere(room) {
  const { game } = room;
  game.halt = { at: game.halt.at, by: game.halt.by, on: true, yes: [] };
  room.haltBy = null;
  delete room.curtain;
}
// The one who plays gets a whole turn, and so do the answers of a vote.
function goOn(room, now) {
  const { game } = room;
  delete game.halt;
  delete room.haltBy;
  if (room.goBy) room.goBy = now + patience;
  if (!isLive(game)) return;
  room.ready = Math.max(room.ready, now + (game.players[game.turn].bot ? 1550 : 0));
  room.deadline = room.ready + turnTime(game) * 1000;
  if (room.ballot) room.ballot.by = room.ready + answerTime * 1000;
}
const isDue = (room, now) =>
  isDeserted(room.game, absent(room, now))
    ? true
    : isHalted(room.game) || isTurning(room, now)
    ? isTurning(room, now)
    : isLive(room.game)
    ? now >= room.ready &&
      (room.game.players[room.game.turn].bot || now >= turnEnd(room, now))
    : isPaused(room)
      ? now >= pauseEnd(room) && (now >= room.goBy || !lateFor(room.game, absent(room, now)).length)
      : isAgreed(room.game, absent(room, now));
// A teammate has chosen to point or to shoot: `room.ballot` is when the others can no longer answer, for the boule `seq`.
const ballotOf = (room, now) =>
  room.ballot?.seq === room.game.seq && !isHalted(room.game) && isVoting(room.game, absent(room, now)) ? room.ballot.by : null;
const isClosing = (room, now) => (ballotOf(room, now) ?? Infinity) <= now;
// Changing the call leaves some time to whoever takes over, once per ball.
function handTo(room, now) {
  const { game } = room;
  if (room.called !== game.seq) room.deadline = Math.max(room.deadline, now + handOver * 1000);
  room.called = game.seq;
}
const cool = (room, now) => {
  // A computer lets the hall celebrate the shot, and people ask for a slow motion. A person may play at once.
  const { game } = room,
    cheer = isLive(game) && game.players[game.turn].bot ? Math.max(cheerOf(game), waitOf(game)) : 0;
  room.landed = now + durationFor(game);
  room.ready = now + durationFor(game) + Math.max(animationGap, cheer);
  room.deadline = room.ready + turnTime(room.game) * 1000;
  hold(room, now);
};
// Everybody sees the shot again: the game waits, then the one who plays gets a whole turn. A vote keeps the time it had left.
function review(room, now) {
  const vote = room.ballot && Math.max(0, room.ballot.by - Math.max(now, room.ready));
  room.ready = now + replayTime + animationGap;
  room.deadline = room.ready + turnTime(room.game) * 1000;
  if (room.ballot) room.ballot.by = room.ready + vote;
  if (room.goBy) room.goBy += replayTime;
}
// A little more than on the screens: the news of the throw took a moment to get there, and the answer too.
const mayAsk = ({ landed }, now) => now >= landed - animationGap && now <= landed + askTime + 1500;
// A game or a mène begins: the first player gets a whole turn.
const opened = (room, now) => {
  // A computer lets the entrance of the players finish.
  room.ready = now + (room.game.players[room.game.turn].bot ? Math.max(1550, entranceOf(room.game)) : 0);
  room.deadline = room.ready + turnTime(room.game) * 1000;
};
// The players are introduced while the terrain loads on each device (app/Intro.jsx). `room.curtain`: the seats that
// do not see the terrain yet, and when to stop waiting for them.
const cover = (room, now, wait = longest.server) => {
  room.curtain = { seats: room.tokens.flatMap((token, i) => (token ? [i] : [])), by: now + wait };
  hold(room, now);
};
const unseen = (room) => room.curtain?.seats.filter((i) => room.tokens[i]) ?? [];
// Nothing is played in front of a curtain: a computer waits for everyone, and the time of a player starts when
// they see the terrain.
function hold(room, now) {
  const { curtain, game } = room;
  if (!curtain) return;
  const late = unseen(room);
  if (!isLive(game) || !late.length || now >= curtain.by) {
    delete room.curtain;
    return;
  }
  curtain.ready = room.ready;
  if (game.players[game.turn].bot) room.ready = Math.max(room.ready, curtain.by);
  else if (!late.includes(game.turn)) return;
  room.deadline = Math.max(room.ready, curtain.by) + turnTime(game) * 1000;
}
// The terrain has just appeared for the player `i`. True if that changes the time of the turn.
function uncover(room, i, now) {
  const { curtain, game } = room;
  if (!curtain?.seats.includes(i) || !isLive(game)) return false;
  curtain.seats = curtain.seats.filter((seat) => seat !== i);
  const { bot } = game.players[game.turn],
    last = !unseen(room).length;
  if (now < curtain.by && (bot ? last : game.turn === i)) {
    // The entrance of the players only starts once the terrain is there.
    room.ready = Math.max(curtain.ready, bot && !game.last ? now + Math.max(1550, entranceOf(game)) : now);
    room.deadline = room.ready + turnTime(game) * 1000;
  }
  if (last) delete room.curtain;
  return true;
}
// What the server does by itself: the throw of a computer or of a late player, the next mène, or
// the return game that everyone wants. Returns true if the one who is about to throw still can.
function proceed(room, now) {
  const away = absent(room, now);
  if (isDeserted(room.game, away)) {
    room.game.halt = { at: now, by: deciders(room.game).find((i) => away[i]) };
    stopHere(room);
  } else if (isTurning(room, now)) {
    if (isHalted(room.game)) goOn(room, now);
    else stopHere(room);
  } else if (!isDue(room, now)) {
    const { turn } = room.game;
    closeVote(room.game, absent(room, now));
    if (turn === room.game.turn) return true;
    handTo(room, now);
  } else if (isLive(room.game)) {
    autoplay(room.game, { away: isAway(room, room.game.turn, now) });
    cool(room, now);
  } else if (isPaused(room)) {
    delete room.goBy;
    perform(room.game, { action: "next" }, room.game.host);
    opened(room, now);
  } else {
    const { map } = room.game;
    perform(room.game, { action: "again" }, room.game.host);
    opened(room, now);
    // Another terrain, to load again. On the same one, everybody only watches the draw.
    if (room.game.map !== map) cover(room, now);
    else if (isRedrawn(room.game)) cover(room, now, longest.again);
  }
}
// When a player still shown as present would become absent, or null if nobody else is there to see it.
function nextAbsence(room, now) {
  const seen = room.tokens.flatMap((token, i) =>
    token && room.seen?.[i] && !isAway(room, i, now) ? [room.seen[i]] : [],
  );
  return seen.length > 1 ? Math.min(...seen) + awayAfter + 1 : null;
}
// When the server next has something to do by itself, or null if only a player can act.
export function nextCheck(room, now) {
  const { game, ready } = room;
  const absence = nextAbsence(room, now);
  // Nothing moves until the players are back: only their presence is looked for, now and then.
  if (isHalted(game)) return absence && Math.max(absence, now + restCheck);
  if (isPaused(room))
    return lateFor(game, absent(room, now)).length
      ? Math.min(turnEnd(room, now), absence ?? Infinity)
      : pauseEnd(room);
  // Nobody is waiting for a turn, so a silent player is looked for less often.
  if (!isLive(game)) {
    // Someone may leave without a word while the others wait to play again.
    const away = absent(room, now),
      waiting = game.phase === "won" && game.answers?.includes(true) && waitedFor(game, away).length;
    return absence && Math.max(absence, now + (waiting ? 0 : restCheck));
  }
  if (game.players[game.turn].bot) return ready;
  const seen = !game.kid && room.seen?.[game.turn];
  return Math.min(
    room.deadline + (room.aim?.since ? holding.most * 1000 : held(room, now)),
    ballotOf(room, now) ?? Infinity,
    seen ? Math.max(ready + awayTurn, seen + awayAfter + 1) : Infinity,
    absence ?? Infinity,
  );
}
// What one player receives. The game itself is left out when they already have this version.
export function view(room, { version, code, token, now, known }) {
  const base = {
    code,
    version,
    me: room.tokens.indexOf(token),
    readyIn: Math.max(0, room.ready - now),
    timeLeft: isHalted(room.game) ? 0 : Math.max(0, turnEnd(room, now) - now),
    // How long the time left does not move, in ms: the player is aiming.
    held: room.aim?.since && !isHalted(room.game) ? holding.most * 1000 - held(room, now) : 0,
    // How long a question about a pause can be answered, or the others are waited for once someone is ready, in ms.
    haltIn: room.game.halt && room.haltBy ? Math.max(0, room.haltBy - now) : null,
    away: absent(room, now),
    // The record of this player with each other seat. Nobody gets the records of the others.
    rivals: room.rivals?.[room.tokens.indexOf(token)] ?? null,
    // Child mode: the drawing to touch on the other device.
    ...(room.sign && { sign: room.sign }),
  };
  // How long the teammates still have to answer, in ms.
  const mate = base.me >= 0 && base.me % 2 === room.game.turn % 2,
    ballot = mate ? ballotOf(room, now) : null;
  base.voteIn = ballot === null ? null : Math.max(0, ballot - now);
  if (known === version) return base;
  // What teammates say to each other before a boule, or about their roles, is not for the opponents.
  const { votes, ...game } = room.game;
  if (votes && mate) game.votes = votes;
  if (game.plans) game.plans = game.plans.map((plan, t) => (base.me >= 0 && base.me % 2 === t ? plan : null));
  return { ...base, game };
}
// `seenAt` gives the last sign of life of a connected player, when there is one, and `aimAt` how long they have aimed.
export async function load(db, code, now, seenAt, aimAt) {
  const row = await db
    .prepare("SELECT data,version,updated FROM rooms WHERE code = ?")
    .bind(code)
    .first();
  if (!row) return null;
  const room = JSON.parse(row.data);
  if (row.updated < now - lifeOf(room)) return null;
  room.seen ??= room.tokens.map(() => null);
  room.seen = room.seen.map(
    (at, i) =>
      Math.max(at ?? 0, (room.tokens[i] && seenAt?.(room.tokens[i])) || 0) ||
      null,
  );
  const aim = aimAt?.(room.tokens[room.game.turn], room.game.seq);
  if (aim) room.aim = aim;
  else delete room.aim;
  return { room, version: row.version };
}
// A simultaneous write cannot replay a move or claim a seat twice.
async function store(db, code, room, version, now) {
  const save = await db
    .prepare(
      "UPDATE rooms SET data=?, version=version+1, updated=? WHERE code=? AND version=?",
    )
    .bind(JSON.stringify(room), now, code, version)
    .run();
  return !!save.meta.changes;
}
// The same without a new version, when only the time of the turn moves.
async function storeTime(db, code, room, version) {
  const save = await db.prepare("UPDATE rooms SET data=? WHERE code=? AND version=?").bind(JSON.stringify(room), code, version).run();
  return !!save.meta.changes;
}
async function erase(db, code, version) {
  const gone = await db.prepare("DELETE FROM rooms WHERE code=? AND version=?").bind(code, version).run();
  return !!gone.meta.changes;
}
// Presence alone must not invalidate a move being prepared, so the version stays.
export const storeSeen = (db, code, room, version) =>
  db
    .prepare(
      "UPDATE rooms SET data=json_set(data,'$.seen',json(?)) WHERE code=? AND version=?",
    )
    .bind(JSON.stringify(room.seen), code, version)
    .run();
// To call just before storing a change. `was`: the phase before it. `quit`: someone just lost by leaving.
// The records follow the seats, which only move in the lobby, and the games that end.
async function settle(db, code, room, { was, quit, now }) {
  const over = room.game.phase === "won" && was !== "won";
  if (over) await keepResult(db, code, room, now);
  if (over || quit || was === "lobby") room.rivals = await rivalsOf(db, room);
}
// Plays for the computer or for a player whose time is up, if the moment has come.
export async function advance(db, code, now, seenAt, aimAt) {
  for (let tries = 0; tries < 4; tries++) {
    const found = await load(db, code, now, seenAt, aimAt);
    if (!found || !(isDue(found.room, now) || isClosing(found.room, now))) return found;
    const { room, version } = found,
      was = room.game.phase;
    if (proceed(room, now)) room.calm ??= version;
    else delete room.calm;
    await settle(db, code, room, { was, now });
    if (await store(db, code, room, version, now))
      return { room, version: version + 1 };
  }
  return load(db, code, now, seenAt, aimAt);
}
// The players have changed seats: what the room keeps for each one follows.
function follow(room, order) {
  room.tokens = order.map((i) => room.tokens[i] ?? null);
  room.seen = order.map((i) => room.seen[i] ?? null);
}
const error = (message, status = 400) =>
  Response.json({ error: message }, { status });
// Level, boules and figures come from the device: they are only for show, fine between friends.
function dressOf(p) {
  if (!levels[p?.level - 1]) return {};
  const { level, boules, rond, but, maillot, sac, stats, perso } = p,
    // What a level does not open (lib/skins.mjs) is taken at its word, like the level itself.
    wears = isSeries(boules) && !series[boules].soon && !(series[boules].level > level),
    stands = isRing(rond) && !rings[rond].soon && !(rings[rond].level > level);
  return {
    level,
    // A game opened before the profiles does not send its figures.
    ...(stats && typeof stats === "object" && { stats: statsOf(stats) }),
    ...(wears && { boules }),
    ...(stands && { rond }),
    ...(isJacket(but) && { but }),
    ...(isShirt(maillot) && { maillot }),
    ...(isBag(sac) && { sac }),
    // What is engraved on the boules (lib/atelier.mjs), or null: they may have been cleaned since the last game.
    ...("atelier" in p && { atelier: workFrom(p.atelier) }),
    // How they shoot and point. Always said: back to the usual gesture, a return game must forget the other one.
    ...(("geste" in p || "pointage" in p) && sentGestures(p)),
    // Only what differs from the usual character (lib/perso.mjs). Empty, it is nobody's: see `personFor` in lib/people.mjs.
    ...(isLook(perso) && Object.keys(sentLook(perso)).length && { perso: sentLook(perso) }),
    // Never played with yet. Nobody has to unlock what the first level gives.
    ...(wears && series[boules].level !== 1 && p.boulesNew === true && { boulesNew: true }),
    ...(stands && rings[rond].level !== 1 && p.rondNew === true && { rondNew: true }),
  };
}
// Who must be told that `token` has just come in: the people of the room who are not looking at it. Remembered in the
// room, so that someone who goes out and comes back does not ring again and again.
const sameArrival = 10 * 60000,
  mostArrivals = 6;
function missing(room, token, looking, now) {
  const who = room.people?.[token] ?? "~" + room.game.players[room.tokens.indexOf(token)].name;
  return room.tokens.filter((t) => {
    const secret = t && t !== token && room.people?.[t];
    if (!secret || secret === who || looking(t)) return false;
    const told = Object.fromEntries(Object.entries(room.told?.[t] ?? {}).filter(([, at]) => now - at < sameArrival));
    if (told[who] || Object.keys(told).length >= mostArrivals) return false;
    room.told = { ...room.told, [t]: { ...told, [who]: now } };
    return true;
  });
}
const needsName = "Pour un tournoi, il te faut un pseudo : connecte ton compte dans « Amis ».";
const asPlayer = (p) => ({
  name:
    (typeof p?.name === "string"
      ? p.name
          .trim()
          .replace(/[\p{C}]/gu, "")
          .slice(0, 16)
      : "") || "Bouliste",
  kit: [0, 1, 2].includes(p?.kit) ? p.kit : 1,
  // The role asked for, which the player may not get in every draw of the teams.
  wish: [0, 1, 2].includes(p?.kit) ? p.kit : 1,
  bot: false,
  ...dressOf(p),
});
// The same with their own character, even from a device that has just opened and does not know it yet.
const asSelf = async (db, op) => {
  const p = asPlayer(op);
  return p.perso ? p : { ...p, ...(await persoOf(db, op.friend)) };
};
// A child among the others, in a usual game: neither name, level nor figures, and the role that is left.
const asChild = () => ({ ...kidPlayer(0), wish: 1 });
// `saved` is told about every change, so that the other players can be sent the new state, `timed` when only the time
// of the turn has changed, and `closed` when the last player leaves. `looking` tells whether a player has the room on
// screen, and `arrived` gets those who do not when someone comes in.
export async function serve(req, db, { seenAt, aimAt, saved, timed, closed, looking, arrived } = {}) {
  if (!db) return error("Le boulodrome est indisponible.", 503);
  if (!req.headers.get("content-type")?.includes("application/json"))
    return error("Requête invalide.");
  if (Number(req.headers.get("content-length")) > 2500)
    return error("Requête trop longue.");
  const raw = await req.text();
  if (raw.length > 2500) return error("Requête trop longue.");
  let op;
  try {
    op = JSON.parse(raw);
  } catch {
    return error("Requête invalide.");
  }
  if (
    !op ||
    typeof op.token !== "string" ||
    !/^[-a-f0-9]{32,40}$/.test(op.token)
  )
    return error("Identifiant manquant.", 403);
  const { token, action } = op;
  const now = Date.now();
  // Fingerprint of the network the request comes from, written by the worker.
  const network = req.headers.get(networkHeader);
  const reply = (room, version, code) =>
    Response.json(
      view(room, {
        version,
        code,
        token,
        now,
        known: action === "poll" || action === "here" ? op.version : null,
      }),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  if (action === "create") {
    // Child mode: "kid" or "adult", the one who holds this device.
    const seat = op.kid === "adult" ? 1 : 0;
    if (op.kid && !network) return error("Impossible de vérifier le wifi de cet appareil.");
    const cup = op.cup === true && !op.kid;
    if (cup) {
      // Between two sittings, the way back goes through the nickname.
      const player = await playerOf(db, op.friend);
      if (!player) return error(needsName, 403);
      const { results } = await cupsOf(db, player, now).all();
      if (results.length >= mostCups) return error("Tu as déjà cinq tournois en cours. Finis-en un, ou abandonne-le.", 409);
    }
    const game = op.kid ? kidLobby(op.map) : cup ? lobby(2, anyMap) : lobby(sizeOf(op.size), op.map, op.goal);
    if (cup) {
      game.cup = drawCup();
      seatRivals(game);
    }
    // One against one, there is no team to draw. A game opened before the draw does not ask for it.
    if (op.draw === true && game.size > 1 && !cup) game.draw = true;
    game.players[seat] = op.kid ? kidPlayer(seat) : await asSelf(db, op);
    game.host = seat;
    assignRoles(game);
    const tokens = game.players.map(() => null);
    tokens[seat] = token;
    const seen = tokens.map((t) => (t ? now : null));
    const room = { game, tokens, seen, ready: 0, deadline: 0 };
    if (op.kid) Object.assign(room, { network, sign: drawSign() });
    else await introduce(room, token, op.friend);
    await db
      .prepare(
        `DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE updated < ?1 AND (updated < ?2
           OR json_extract(data,'$.game.cup') IS NULL OR json_extract(data,'$.game.cup.over') IS NOT NULL) LIMIT 60)`,
      )
      .bind(now - ttl, now - cupLife)
      .run();
    for (let i = 0; i < 4; i++) {
      const code = codeFor();
      const saved = await db
        .prepare(
          "INSERT OR IGNORE INTO rooms (code,version,data,updated) VALUES (?,1,?,?)",
        )
        .bind(code, JSON.stringify(room), now)
        .run();
      if (saved.meta.changes) return reply(room, 1, code);
    }
    return error("Réessaie dans un instant.", 503);
  }
  const code = op.code;
  if (!isCode(code))
    return error("Le code comporte six caractères.");
  for (let tries = 0; tries < 4; tries++) {
    const found = await load(db, code, now, seenAt, aimAt);
    if (!found) return error("Salon introuvable ou expiré.", 404);
    const { room, version } = found,
      { game: g, tokens } = room;
    const me = tokens.indexOf(token),
      host = me >= 0 && g.host === me,
      was = g.phase,
      lobby = was === "lobby";
    let quit = false,
      absentees = [],
      calm = action === "role";
    const stale = me >= 0 && now - (room.seen[me] ?? 0) > seenEvery;
    if (me >= 0) room.seen[me] = now;
    if (action === "join" && me >= 0) return reply(room, version, code);
    if (action !== "join" && me < 0)
      return error("Tu as quitté le salon.", 403);
    if (action === "here") {
      // The terrain is on screen. The version stays: someone may be about to throw.
      if (uncover(room, me, now)) {
        if (!(await storeTime(db, code, room, version))) continue;
        await timed?.(room, version);
      }
      return reply(room, version, code);
    }
    const due = isDue(room, now);
    if (action === "poll") {
      if (!due && !isClosing(room, now)) {
        if (stale) await storeSeen(db, code, room, version);
        return reply(room, version, code);
      }
      calm = proceed(room, now) === true;
    } else if (isHalted(g) && !["halt", "leave", "join"].includes(action)) {
      return error("La partie est en pause.", 409);
    } else if (action === "halt") {
      if (!mayHalt(g) || !deciders(g).includes(me)) return error("Pas de pause maintenant.");
      // The answer is to a question that is over, or the game has gone on meanwhile.
      if (op.at !== undefined && (op.at !== g.halt?.at || !(isHalted(g) || isAsking(room, now)))) return reply(room, version, code);
      if (isHalted(g)) {
        // Asked twice at once: the game has already stopped.
        if (op.at === undefined) return reply(room, version, code);
        if (op.force === true) {
          if (!g.halt.yes.includes(me) || !room.haltBy || now < room.haltBy) return error("On attend encore les autres.");
          goOn(room, now);
        } else if (!g.halt.yes.includes(me)) {
          agree(g, me);
          // Nobody plays a tournament without the other.
          room.haltBy = isCup(g) ? null : now + waitFor;
        }
      } else {
        // A player may be about to throw: a question does not get in their way.
        calm = true;
        if (isAsking(room, now)) {
          if (op.yes === false) g.halt.no = me;
          else agree(g, me);
        } else {
          if (hasAsked(g, me)) return error("Tu pourras redemander à la prochaine boule.");
          ask(g, me, now);
          room.haltBy = now + askFor;
        }
      }
      if (isTurning(room, now)) calm = proceed(room, now) === true;
    } else if (action === "join") {
      if (!lobby) return error("La partie a déjà commencé.");
      const slot = g.players.indexOf(null);
      if (slot < 0) return error("Le salon est complet.");
      if (g.kid) {
        if (!network || network !== room.network)
          return error("Les deux appareils ne sont pas sur le même wifi.", 403);
        if (op.sign !== room.sign) {
          // Someone who tries every drawing gets nowhere: it changes each time, then the game closes.
          room.misses = (room.misses ?? 0) + 1;
          room.sign = drawSign(room.sign);
          if (room.misses >= mostMisses) {
            if (!(await erase(db, code, version))) continue;
            await closed?.();
          } else {
            if (!(await store(db, code, room, version, now))) continue;
            await saved?.(room, version + 1);
          }
          return error("Ce n’est pas le bon dessin.");
        }
        tokens[slot] = token;
        room.seen[slot] = now;
        g.players[slot] = kidPlayer(slot);
        // Nobody else can come in: what guarded the door is forgotten.
        delete room.network;
        delete room.sign;
        delete room.misses;
        start(g);
        opened(room, now);
        cover(room, now);
        if (!(await store(db, code, room, version, now))) continue;
        await saved?.(room, version + 1);
        return reply(room, version + 1, code);
      }
      if (g.cup) {
        if (op.kid === true) return error("Un tournoi se joue entre adultes.");
        const player = await playerOf(db, op.friend);
        if (!player) return error(needsName, 403);
        const mate = tokens.find(Boolean);
        if (mate && (await holderOf(db, room, mate)) === player) return error("Il te faut un équipier : tu es déjà dans ce tournoi.");
      }
      tokens[slot] = token;
      room.seen[slot] = now;
      g.players[slot] = op.kid === true ? asChild() : await asSelf(db, op);
      if (op.kid !== true) await introduce(room, token, op.friend);
      assignRoles(g, slot);
      if (g.draw) follow(room, drawTeams(g));
      if (looking) absentees = missing(room, token, looking, now);
    } else if (action === "again" && g.phase === "won") {
      // Two players may say yes at once: the version they know does not matter.
      answer(g, me, true);
      // Put on when the game starts, not on the boules of the result. The figures already follow the games of the room.
      if (!g.kid && !g.players[me].kid) {
        const look = dressOf(op);
        delete look.stats;
        (g.looks ??= {})[me] = look;
      }
      if (isDue(room, now)) proceed(room, now);
    } else if (g.cup && g.phase === "won" && (action === "lot" || action === "kit")) {
      // The teammate may answer at the same time: the version they know does not matter.
      try {
        pickRole(g, me, action === "lot" ? null : op.kit);
      } catch (e) {
        return error(e.message);
      }
    } else if (action === "next" && !lobby && g.phase !== "won") {
      // Several players may be ready at once: the version they know does not matter. Too late, the mène has begun.
      if (g.phase !== "end" || isKeen(g, me)) {
        if (!due) return reply(room, version, code);
      } else {
        ready(g, me);
        room.goBy ??= now + patience;
      }
      if (isDue(room, now)) proceed(room, now);
    } else if (action === "replay" && !lobby) {
      // The number of the shot says enough: the version may have changed for a vote or a role.
      if (due || !mayAsk(room, now)) return error("Trop tard pour le ralenti.", 409);
      try {
        perform(g, op, me);
      } catch (e) {
        return error(e.message, 409);
      }
      review(room, now);
    } else if (action === "role") {
      // A teammate may be about to throw: this does not get in their way, whatever version they know (`room.calm`).
      try {
        perform(g, op, me);
      } catch (e) {
        return error(e.message);
      }
      // The return game was only waiting for this answer.
      if (g.phase === "won" && isDue(room, now)) proceed(room, now);
    } else if (action === "leave" && isOpenCup(g) && !lobby) {
      // One of the two gives up: it is over for both.
      if (!(await erase(db, code, version))) continue;
      await closed?.(`${g.players[me].name} a abandonné le tournoi.`, token);
      return Response.json({ left: true });
    } else if (action === "leave") {
      // Nobody answers for them any more, and the computer takes the role that is left.
      if (g.plans?.[me % 2]?.by === me) g.plans[me % 2] = null;
      // Once the game is over, leaving is a no, and the result keeps the name.
      const over = g.phase === "won",
        { name } = g.players[me];
      quit = await keepQuit(db, code, room, me, cutFor(g, absent(room, now)), now);
      g.players[me] = lobby
        ? null
        : // Same boules, so that those on the ground do not change.
          { ...(g.kid ? kidPlayer(me, true) : bot(me)), kit: g.players[me].kit, ...(g.players[me].role !== undefined && { role: g.players[me].role }), boules: g.players[me].boules, ...(g.players[me].atelier && { atelier: workFrom({ texte: g.players[me].name, ...g.players[me].atelier }) }), standIn: true, ...(over && { name, gone: g.players[me].kid ? "kid" : "adult", ...(g.players[me].perso && { perso: g.players[me].perso }), ...("geste" in g.players[me] && sentGestures(g.players[me])) }) };
      if (over) answer(g, me, false);
      if (g.keen) g.keen = g.keen.filter((i) => i !== me);
      if (!g.keen?.length) delete room.goBy;
      if (g.halt) {
        if (g.halt.on) g.halt.yes = g.halt.yes.filter((i) => i !== me);
        else if (g.halt.by === me) delete g.halt;
        if (g.halt?.on && !g.halt.yes.length) room.haltBy = null;
      }
      delete g.looks?.[me];
      tokens[me] = null;
      room.seen[me] = null;
      if (host) {
        const adult = tokens.findIndex((t, i) => t && !g.players[i].kid);
        g.host = adult < 0 ? tokens.findIndex(Boolean) : adult;
      }
      if (g.host < 0) {
        if (await erase(db, code, version)) {
          await closed?.();
          return Response.json({ left: true });
        }
        continue;
      }
      if (lobby && g.draw) follow(room, drawTeams(g));
      if ((over || g.halt || g.phase === "end") && isDue(room, now)) proceed(room, now);
    } else {
      // Teammates may answer at the same time: for the same boule, the version they know does not matter.
      const known = op.version === version || (op.version >= room.calm && op.version < version);
      if (action === "call" && op.seq !== undefined ? op.seq !== g.seq : !known)
        return error("La partie vient de changer. Réessaie.", 409);
      // The two of a tournament are together to the end, and nobody else ever plays with them.
      if (g.cup && ["teams", "swap", "seat"].includes(action)) return error("Les équipes d’un tournoi ne changent pas.");
      if (g.cup && op.kid === true) return error("Un tournoi se joue entre adultes.");
      if (g.cup && action === "start") {
        if (g.players.includes(null)) return error("Il te manque un équipier.");
        op = { action };
      }
      if (action === "lot" && (!g.cup || !lobby)) return error("Les rôles se tirent au sort avant un tournoi.");
      // It starts by itself when the second player comes.
      if (g.kid && lobby) return error("L’autre joueur n’est pas encore là.");
      if (action === "lot") g.lot = true;
      else if (action === "kit" && lobby) {
        if (g.players[me].kid) return error("Un enfant n’a rien à régler.");
        if (op.kid === true) {
          // The grown-up joined, then hands the device over.
          if (host) return error("Le capitaine ne peut pas être un enfant.");
          delete room.people?.[token];
          g.players[me] = asChild();
          assignRoles(g, me);
        } else {
          // A teammate who had this role takes the one that is left.
          const { kit, wish, stats, perso } = g.players[me];
          g.players[me] = await asSelf(db, { stats, perso, ...op });
          // The nickname may have been chosen in the room.
          await introduce(room, token, op.friend);
          // A change of boules or name says nothing about the role.
          if (op.kit === kit) g.players[me].wish = wish ?? kit;
          // Picked by hand, even the one they had: no more draw.
          if (op.kit !== kit || op.picked === true) delete g.lot;
          assignRoles(g, me, true);
        }
      } else if (action === "teams" && host && lobby) {
        if (g.size < 2) return error("En tête-à-tête, il n’y a pas d’équipes.");
        g.draw = op.draw === true;
        if (g.draw) follow(room, drawTeams(g));
      } else if (action === "swap" && host && lobby) {
        // The captain moves anyone to a free seat, or in exchange with the player who has it.
        const { from, to } = op,
          valid = (i) => Number.isInteger(i) && i >= 0 && i < tokens.length;
        if (g.draw) return error("Les équipes sont tirées au sort.");
        if (!valid(from) || !valid(to) || from === to || !g.players[from])
          return error("Place invalide.");
        const order = g.players.map((_, i) => (i === from ? to : i === to ? from : i));
        follow(room, reseat(g, order));
        g.players = g.players.map((p) => p && { ...p, kit: p.wish ?? p.kit });
        assignRoles(g);
      } else if (action === "seat" && lobby) {
        if (g.draw) return error("Les équipes sont tirées au sort.");
        const i = op.index;
        if (!Number.isInteger(i) || i < 0 || i >= tokens.length || g.players[i])
          return error("Cette place est prise.");
        g.players[i] = g.players[me];
        g.players[me] = null;
        assignRoles(g, i);
        tokens[i] = token;
        tokens[me] = null;
        room.seen[i] = now;
        room.seen[me] = null;
        if (host) g.host = i;
      } else if (action === "remove" && host && lobby) {
        const i = op.index;
        if (!Number.isInteger(i) || i < 0 || i >= tokens.length || i === me || (g.cup && !tokens[i]))
          return error("Place invalide.");
        tokens[i] = null;
        room.seen[i] = null;
        g.players[i] = null;
        if (g.draw) follow(room, drawTeams(g));
      } else {
        if (isLive(g) && now < room.ready - animationGap)
          return error("Attends la fin du lancer.");
        if (isLive(g) && due) return error("Le tour est terminé.", 409);
        const { turn } = g;
        // Too late: the vote is over, and an answer must not pass for a change of the call.
        if (action === "call" && op.vote === true && !mayVote(g, me, absent(room, now))) return reply(room, version, code);
        try {
          if (action === "start" && op.fill && g.players.includes(null) && !op.gaps && !g.cup && !g.kid && !g.players.some((p) => p?.kid))
            g.multiCast = true;
          const order = perform(g, op, me, absent(room, now));
          if (order) follow(room, order);
        } catch (e) {
          return error(e.message);
        }
        if (action === "call") {
          calm = turn === g.turn;
          if (!calm) handTo(room, now);
          else if (room.ballot?.seq !== g.seq && hasChoice(g))
            room.ballot = { seq: g.seq, by: Math.max(now, room.ready) + answerTime * 1000 };
        } else cool(room, now);
        if (action === "start") opened(room, now);
        if (action === "start") cover(room, now);
      }
    }
    // Oldest version that only differs from this one by the roles asked for and the votes of a team: the player who is
    // about to throw may not know them yet.
    if (calm) room.calm ??= version;
    else delete room.calm;
    await settle(db, code, room, { was, quit, now });
    if (await store(db, code, room, version, now)) {
      await saved?.(room, version + 1);
      if (absentees.length) arrived?.(room, code, token, absentees);
      return action === "leave"
        ? Response.json({ left: true })
        : reply(room, version + 1, code);
    }
  }
  return error("Salon en cours de mise à jour.", 409);
}

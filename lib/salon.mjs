import {
  advance,
  awayAfter,
  isCode,
  load,
  nextCheck,
  serve,
  storeSeen,
  view,
} from "./service.mjs";
import { holding } from "./game.mjs";
import { isHalted } from "./halt.mjs";
import { ringArrival } from "./friends.mjs";
import { announce, checkEvery, listing } from "./hall.mjs";
import { cleanPing, pingPause } from "./pings.mjs";
import { cleanLine, isReaction, linePause, pause, tolerance, typingEvery } from "./reactions.mjs";
// One Durable Object per online room. The room itself stays in D1. This object keeps the
// players connected and sends them the state when it changes, so that nobody has to ask.
// It keeps nothing important in memory: Cloudflare puts it to sleep between two events.
export class Salon {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.db = env.DB;
    // Answered by Cloudflare without waking the room. The timestamp serves as presence.
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }
  // One event at a time: D1 is remote, so two events could otherwise act on different versions.
  queue(work) {
    const run = (this.last ?? Promise.resolve()).then(work);
    this.last = run.catch(() => {});
    return run;
  }
  // Connected players: { ws, code, token, version, at, me }.
  players() {
    return this.ctx.getWebSockets().flatMap((ws) => {
      const p = ws.deserializeAttachment();
      if (!p?.token) return [];
      return [{ ...p, ws, at: this.lastSign(ws, p) }];
    });
  }
  lastSign(ws, p) {
    return Math.max(p.at, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0));
  }
  seenAt = (token) =>
    Math.max(
      0,
      ...this.players()
        .filter((p) => p.token === token)
        .map((p) => p.at),
    );
  // How long the player `token` has aimed for the boule `seq`: { seq, spent, since }, or nothing. It stays with the
  // connections, which survive when the room sleeps: the database is not written. `kept`: theirs, cut a moment ago.
  aimAt = (token, seq) => {
    const aim = (token && this.players().find((p) => p.token === token && p.aim)?.aim) ?? (token && this.kept?.token === token ? this.kept.aim : null);
    return aim?.seq === seq ? aim : null;
  };
  // The room is on the screen of this player. A phone that shows another app often stays connected: `hidden` tells.
  looking = (token) => {
    const now = Date.now();
    return this.players().some((p) => p.token === token && !p.hidden && now - p.at <= awayAfter);
  };
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket")
      return this.queue(() =>
        serve(req, this.db, {
          seenAt: this.seenAt,
          aimAt: this.aimAt,
          saved: (room, version) => this.share(room, version),
          timed: (room, version) => this.share(room, version, null, true),
          looking: this.looking,
          // Nobody waits for the notification services: the room goes on meanwhile.
          arrived: (room, code, token, absentees) =>
            this.ctx.waitUntil(
              ringArrival(this.db, room, code, token, absentees, { contact: new URL(req.url).origin }).catch((e) =>
                console.error("Arrivée non annoncée", e?.message),
              ),
            ),
          // `why`: what the others read. `by`: who already knows.
          closed: (why = "Salon introuvable ou expiré.", by) => {
            // Too many wrong drawings may close a game that a child still waits in, and one of two people a tournament.
            for (const { ws, token } of this.players()) if (token !== by) refuse(ws, 404, why);
            return this.publish(null);
          },
        }),
      );
    const code = new URL(req.url).searchParams.get("salon");
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ code });
    return new Response(null, { status: 101, webSocket: client });
  }
  // Six messages: { token, version, chat, spots, typists, hidden }, "here is who I am and what I know", { react },
  // { say }, { typing }, { spot } and { aiming }.
  webSocketMessage(ws, message) {
    return this.queue(() => this.hear(ws, message));
  }
  webSocketClose(ws) {
    return this.queue(() => this.gone(ws));
  }
  webSocketError(ws) {
    return this.queue(() => this.gone(ws));
  }
  alarm() {
    return this.queue(() => this.wake());
  }
  async hear(ws, message) {
    let op;
    try {
      op = JSON.parse(message);
    } catch {}
    if (typeof op?.react === "string") this.react(ws, op.react);
    else if (typeof op?.say === "string") this.say(ws, op.say);
    else if (typeof op?.typing === "boolean") this.typing(ws, op.typing);
    else if (op?.spot) this.point(ws, op.spot);
    else if (op && "aiming" in op) await this.aim(ws, op.aiming);
    else await this.hello(ws, op, message.length);
  }
  // Passed on to the others at once. Nothing is read or written in the database.
  react(ws, id) {
    const { token, me, quiet } = ws.deserializeAttachment() ?? {};
    if (quiet || !token || !(me >= 0) || !isReaction(id)) return;
    const now = Date.now(),
      all = this.players();
    // Two tabs are the same player.
    const own = all.filter((p) => p.token === token);
    if (own.some((p) => now - (p.reacted ?? 0) < pause - tolerance)) return;
    ws.serializeAttachment({ ...ws.deserializeAttachment(), reacted: now });
    for (const p of all)
      if (p.ws !== ws && !p.quiet)
        try {
          p.ws.send(JSON.stringify({ react: id, by: me }));
        } catch {}
  }
  // The same for a written message, which is kept nowhere. A game opened before the chat existed
  // does not say `chat`: it would not understand the message, so it gets none.
  say(ws, text) {
    const { token, me, quiet } = ws.deserializeAttachment() ?? {},
      say = cleanLine(text);
    if (quiet || !token || !(me >= 0) || !say) return;
    const now = Date.now(),
      all = this.players();
    if (all.some((p) => p.token === token && now - (p.said ?? 0) < linePause - tolerance)) return;
    ws.serializeAttachment({ ...ws.deserializeAttachment(), said: now, typed: 0 });
    for (const p of all)
      if (p.ws !== ws && p.chat && !p.quiet)
        try {
          p.ws.send(JSON.stringify({ say, by: me }));
        } catch {}
  }
  // Someone writes, or no longer does. What they write is never sent. A game opened before this
  // existed does not say `typists`.
  typing(ws, typing) {
    const { token, me, quiet, typed } = ws.deserializeAttachment() ?? {};
    if (quiet || !token || !(me >= 0)) return;
    const now = Date.now();
    // A message sent meanwhile starts the count again: the next one may follow at once. An end only
    // counts after a start.
    if (typing ? now - (typed ?? 0) < typingEvery - tolerance : !typed) return;
    ws.serializeAttachment({ ...ws.deserializeAttachment(), typed: typing ? now : 0 });
    for (const p of this.players())
      if (p.token !== token && p.typists && !p.quiet)
        try {
          p.ws.send(JSON.stringify({ typing, by: me }));
        } catch {}
  }
  // A spot shown to the teammates only. A game opened before this existed does not say `spots`.
  point(ws, at) {
    const { token, me, quiet } = ws.deserializeAttachment() ?? {},
      spot = cleanPing(at);
    if (quiet || !token || !(me >= 0) || !spot) return;
    const now = Date.now(),
      all = this.players();
    if (all.some((p) => p.token === token && now - (p.pointed ?? 0) < pingPause - tolerance)) return;
    ws.serializeAttachment({ ...ws.deserializeAttachment(), pointed: now });
    for (const p of all)
      if (p.ws !== ws && p.spots && !p.quiet && p.me % 2 === me % 2)
        try {
          p.ws.send(JSON.stringify({ spot, by: me }));
        } catch {}
  }
  // The one who plays starts to aim for the boule `seq`, or stops (false): the time of the turn stops, or runs again.
  // Everyone is told. Nothing is written in the database.
  async aim(ws, seq) {
    const { code, token, me } = ws.deserializeAttachment() ?? {};
    if (!token || !(me >= 0)) return;
    const now = Date.now(),
      found = await load(this.db, code, now, this.seenAt, this.aimAt);
    if (!found) return;
    const { room, version } = found,
      { game, aim } = room,
      starts = seq !== false;
    if (game.phase !== "play" || (starts && isHalted(game)) || token !== room.tokens[game.turn] || (starts && seq !== game.seq) || !!aim?.since === starts) return;
    const spent = (aim?.spent ?? 0) + (aim?.since ? Math.max(0, now - aim.since) : 0);
    if (starts && spent >= holding.most * 1000) return;
    room.aim = { seq: game.seq, spent, since: starts ? Math.max(now, room.ready) : 0 };
    // Two tabs are the same player.
    for (const p of this.players()) if (p.token === token) p.ws.serializeAttachment({ ...p.ws.deserializeAttachment(), aim: room.aim });
    await this.share(room, version, null, true);
  }
  async hello(ws, op, size) {
    const { code, reacted, said, typed, pointed } = ws.deserializeAttachment() ?? {};
    if (!code || typeof op?.token !== "string" || size > 200)
      return ws.close(1008);
    const now = Date.now();
    ws.serializeAttachment({
      code,
      token: op.token,
      version: op.version,
      at: now,
      reacted,
      said,
      typed,
      pointed,
      aim: this.players().find((p) => p.token === op.token && p.aim)?.aim ?? (this.kept?.token === op.token ? this.kept.aim : undefined),
      chat: op.chat === true,
      spots: op.spots === true,
      typists: op.typists === true,
      hidden: op.hidden === true,
    });
    const found = await advance(this.db, code, now, this.seenAt, this.aimAt);
    if (!found) return refuse(ws, 404, "Salon introuvable ou expiré.");
    await this.share(found.room, found.version, ws);
  }
  async gone(ws) {
    // The player may just be reloading: keep the time of their last sign of life.
    const p = ws.deserializeAttachment();
    if (!p?.token) return;
    if (p.aim) this.kept = { token: p.token, aim: p.aim };
    const at = this.lastSign(ws, p);
    const found = await load(this.db, p.code, Date.now(), this.seenAt, this.aimAt);
    const i = found ? found.room.tokens.indexOf(p.token) : -1;
    if (i < 0) return;
    found.room.seen[i] = Math.max(at, found.room.seen[i] ?? 0);
    await storeSeen(this.db, p.code, found.room, found.version);
    // If they do not come back, the others must be told on time.
    await this.arm(found.room, found.room.seen[i] + awayAfter + 1);
  }
  async wake() {
    const now = Date.now();
    const listed = await this.listed();
    // A game that nobody is watching stops here, and resumes with the next connection. The hall
    // must still be told that the captain has gone.
    if (!this.watched(now) && !listed) return;
    const code = listed?.code ?? this.players()[0].code;
    const found = await advance(this.db, code, now, this.seenAt, this.aimAt);
    if (found) await this.share(found.room, found.version);
    else await this.publish(null);
  }
  watched(now) {
    return this.players().some((p) => now - p.at <= awayAfter);
  }
  // `asking` is the player who wants an answer even if nothing has changed. `all`: everyone gets one.
  async share(room, version, asking, all) {
    const now = Date.now();
    for (const { ws, code, token, version: known, at } of this.players()) {
      if (!room.tokens.includes(token)) {
        refuse(ws, 403, "Tu as quitté le salon.");
        continue;
      }
      const state = view(room, { version, code, token, now, known });
      const away = String(state.away);
      const before = ws.deserializeAttachment();
      if (!all && ws !== asking && known === version && before.away === away) continue;
      try {
        ws.send(JSON.stringify(state));
        // Nobody writes to a child: `quiet` keeps the messages out.
        ws.serializeAttachment({ ...before, at, version, away, me: state.me, quiet: !!(room.game.kid || room.game.players[state.me]?.kid) });
      } catch {}
    }
    await this.publish(room);
    await this.arm(room);
  }
  // What the hall shows of this room: { code, text, at, network }, or nothing. `network`: the hall of a home.
  async listed() {
    return this.env.HALL && this.ctx.storage.get("listed");
  }
  // Tells the hall when what it shows is no longer true, and once a minute that it still is.
  async publish(room) {
    if (!this.env.HALL) return;
    const now = Date.now(),
      listed = await this.listed(),
      host = room?.tokens[room.game.host],
      own = this.players().find((p) => p.token === host);
    // A browser slows the pings of a hidden tab down to one a minute. The captain is still there
    // as long as the connection is.
    const game = room && listing(room, now, own ? 1.5 * checkEvery : awayAfter),
      code = listed?.code ?? own?.code,
      // The room forgets it once the game starts, and the hall must still be told.
      network = listed?.network ?? room?.network;
    if (!game) {
      if (listed && (await announce(this.env, code, null, network))) await this.ctx.storage.delete("listed");
      return;
    }
    const text = JSON.stringify(game);
    if (!code || (listed?.text === text && now - listed.at < checkEvery / 2)) return;
    // Not heard, it is said again a minute later.
    const heard = await announce(this.env, code, game, network);
    await this.ctx.storage.put("listed", { code, text: heard ? text : null, at: now, network });
  }
  // Wakes the room for the computer's turn, the end of a turn or an absence, and once a minute
  // while the hall shows it. Nothing else.
  async arm(room, by = Infinity) {
    const now = Date.now();
    const listed = !!(await this.listed());
    const due = Math.min(
      this.watched(now) ? (nextCheck(room, now) ?? Infinity) : Infinity,
      this.watched(now) || listed ? by : Infinity,
      listed ? now + checkEvery : Infinity,
    );
    const next = due < Infinity && due;
    if (next) await this.ctx.storage.setAlarm(Math.max(next, now + 100));
    else await this.ctx.storage.deleteAlarm();
  }
}
function refuse(ws, status, error) {
  try {
    ws.send(JSON.stringify({ status, error }));
    ws.close(1000);
  } catch {}
}
// Sends a request to its room. Without Durable Objects, the service answers alone.
export function route(req, env, code) {
  return env.SALON && isCode(code)
    ? env.SALON.get(env.SALON.idFromName(code)).fetch(req)
    : null;
}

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
// One Durable Object per online room. The room itself stays in D1. This object keeps the
// players connected and sends them the state when it changes, so that nobody has to ask.
// It keeps nothing important in memory: Cloudflare puts it to sleep between two events.
export class Salon {
  constructor(ctx, env) {
    this.ctx = ctx;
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
  // Connected players: { ws, code, token, version, at }.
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
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket")
      return this.queue(() =>
        serve(req, this.db, {
          seenAt: this.seenAt,
          saved: (room, version) => this.share(room, version),
        }),
      );
    const code = new URL(req.url).searchParams.get("salon");
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ code });
    return new Response(null, { status: 101, webSocket: client });
  }
  // The only message is { token, version }: "here is who I am and what I know".
  webSocketMessage(ws, message) {
    return this.queue(() => this.hello(ws, message));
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
  async hello(ws, message) {
    let op;
    try {
      op = JSON.parse(message);
    } catch {}
    const { code } = ws.deserializeAttachment() ?? {};
    if (!code || typeof op?.token !== "string" || message.length > 200)
      return ws.close(1008);
    const now = Date.now();
    ws.serializeAttachment({
      code,
      token: op.token,
      version: op.version,
      at: now,
    });
    const found = await advance(this.db, code, now, this.seenAt);
    if (!found) return refuse(ws, 404, "Salon introuvable ou expiré.");
    await this.share(found.room, found.version, ws);
  }
  async gone(ws) {
    // The player may just be reloading: keep the time of their last sign of life.
    const p = ws.deserializeAttachment();
    if (!p?.token) return;
    const at = this.lastSign(ws, p);
    const found = await load(this.db, p.code, Date.now(), this.seenAt);
    const i = found ? found.room.tokens.indexOf(p.token) : -1;
    if (i < 0) return;
    found.room.seen[i] = Math.max(at, found.room.seen[i] ?? 0);
    await storeSeen(this.db, p.code, found.room, found.version);
    // If they do not come back, the others must be told on time.
    await this.arm(found.room, found.room.seen[i] + awayAfter + 1);
  }
  async wake() {
    const now = Date.now();
    // A game that nobody is watching stops here, and resumes with the next connection.
    if (!this.watched(now)) return;
    const { code } = this.players()[0];
    const found = await advance(this.db, code, now, this.seenAt);
    if (found) await this.share(found.room, found.version);
  }
  watched(now) {
    return this.players().some((p) => now - p.at <= awayAfter);
  }
  // `asking` is the player who wants an answer even if nothing has changed.
  async share(room, version, asking) {
    const now = Date.now();
    for (const { ws, code, token, version: known, at } of this.players()) {
      if (!room.tokens.includes(token)) {
        refuse(ws, 403, "Tu as quitté le salon.");
        continue;
      }
      const state = view(room, { version, code, token, now, known });
      const away = String(state.away);
      const before = ws.deserializeAttachment();
      if (ws !== asking && known === version && before.away === away) continue;
      try {
        ws.send(JSON.stringify(state));
        ws.serializeAttachment({ code, token, at, version, away });
      } catch {}
    }
    await this.arm(room);
  }
  // Wakes the room for the computer's turn, the end of a turn or an absence. Nothing else.
  async arm(room, by = Infinity) {
    const now = Date.now();
    const due = this.watched(now) ? Math.min(nextCheck(room, now) ?? Infinity, by) : Infinity;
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

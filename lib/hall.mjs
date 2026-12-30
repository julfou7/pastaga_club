import { networkOf } from "./home.mjs";
// The hall: the online rooms that wait for players, shown to everyone on the home screen.
// Each room says when it opens, changes or closes. The hall passes it on to the visitors, who
// never have to ask. Like a room, it sleeps between two events.
export const checkEvery = 60000; // a listed room looks for its captain this often
export const forgetAfter = 3 * checkEvery; // a room that says nothing any more is not shown
const mostShown = 30;
const key = "games";

// What anyone may know about a room, or null if it does not wait for players. `silence` is how
// long the captain may stay quiet.
export function listing(room, now, silence) {
  const { game, seen } = room,
    host = game.players[game.host],
    free = game.players.filter((p) => !p).length;
  if (game.phase !== "lobby" || !host || !free) return null;
  // Nobody comes to join a child who was left alone in the room.
  if (host.kid && !game.kid) return null;
  if (now - (seen?.[game.host] ?? 0) > silence) return null;
  // A game of the child mode only says who is missing. It never goes to the hall of everyone (see `announce`).
  if (game.kid) return { kid: game.players[0] ? "adult" : "kid" };
  // `cup`: a tournament that waits for a teammate. Its terrain is only drawn at the start.
  return { host: host.name, size: game.size, map: game.map, free, ...(game.cup && { cup: true }) };
}

export class Hall {
  constructor(ctx) {
    this.ctx = ctx;
    // Answered by Cloudflare without waking the hall.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") === "websocket") {
      const { 0: client, 1: server } = new WebSocketPair();
      this.ctx.acceptWebSocket(server);
      server.send(await this.text());
      return new Response(null, { status: 101, webSocket: client });
    }
    // Only the rooms come here: the worker lets nothing but visitors in.
    const { code, game } = await req.json();
    await this.change((games) => {
      if (game) games[code] = { ...game, since: games[code]?.since ?? Date.now(), at: Date.now() };
      else delete games[code];
    });
    return new Response(null, { status: 204 });
  }
  alarm() {
    return this.change(() => {});
  }
  // Visitors have nothing to say.
  webSocketMessage() {}
  webSocketClose() {}
  webSocketError() {}
  async change(edit) {
    const games = (await this.ctx.storage.get(key)) ?? {},
      before = shown(games);
    edit(games);
    const now = Date.now();
    for (const code in games) if (now - games[code].at >= forgetAfter) delete games[code];
    await this.ctx.storage.put(key, games);
    const last = Math.min(...Object.values(games).map((g) => g.at));
    if (last < Infinity) await this.ctx.storage.setAlarm(last + forgetAfter);
    else await this.ctx.storage.deleteAlarm();
    const after = shown(games);
    if (after === before) return;
    for (const ws of this.ctx.getWebSockets())
      try {
        ws.send(after);
      } catch {}
  }
  async text() {
    return shown((await this.ctx.storage.get(key)) ?? {});
  }
}
// The latest room first. The code is what lets a visitor in.
const shown = (games) =>
  JSON.stringify({
    games: Object.entries(games)
      .sort(([, a], [, b]) => b.since - a.since)
      .slice(0, mostShown)
      .map(([code, { host, size, map, free, cup, kid }]) => ({ code, host, size, map, free, cup, kid })),
  });

// Each home has its own hall for the child mode. `network`: see lib/home.mjs.
const hallOf = (env, network) => env.HALL?.get(env.HALL.idFromName(network ? "enfant " + network : "hall"));
export const enterHall = (req, env) => hallOf(env)?.fetch(req) ?? null;
export async function enterHome(req, env) {
  const network = await networkOf(req.headers);
  return (network && hallOf(env, network)?.fetch(req)) || null;
}
// Tells the hall about a room, or the one of its home. Returns whether the hall heard it.
export async function announce(env, code, game, network) {
  if (game?.kid && !network) return false;
  try {
    const res = await hallOf(env, network)?.fetch("https://hall/", {
      method: "POST",
      body: JSON.stringify({ code, game }),
    });
    return !!res?.ok;
  } catch {
    return false;
  }
}

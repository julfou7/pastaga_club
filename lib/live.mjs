// Keeps an online game up to date. The server speaks only when something changes, so the
// game stays quiet the rest of the time. Without a connection, it falls back to asking.
import { isHalted } from "./halt.mjs";

export const timing = {
  ping: 10000, // free sign of life, answered without waking the room
  answer: 5000, // no answer after this: the connection is dead
  late: 3000, // margin after a turn should have ended before asking why
  poll: 2000,
  retryMax: 30000,
};
// Time left to the one who plays, in ms. It waits for `room.held` ms first, while they aim.
export const timeLeft = (room, now = Date.now()) => room.timeLeft - Math.max(0, now - room.stamp - (room.held ?? 0));
// Time until the server is expected to say something, or null if only a player can act.
export function expected(room) {
  const g = room?.game;
  if (!g || (g.phase !== "jack" && g.phase !== "play") || isHalted(g)) return null;
  // A vote of the teammates may end first.
  const left = Math.min(g.players[g.turn].bot ? room.readyIn : room.timeLeft + (room.held ?? 0), room.voteIn ?? Infinity);
  return left + timing.late;
}
// Returns `stop`, then `react`, `say`, `type`, `point` and `aim`, which send a reaction, a written message, whether
// this player is writing, a spot of the ground for the teammates or the boule being aimed (false: no longer), and
// tell whether it could leave.
export function follow({ current, poll, receive, reacted, told, typed, shown, gone, trouble }) {
  let active = true,
    ws = null,
    open = false,
    failures = 0,
    pollFailures = 0,
    pingTimer,
    answerTimer,
    lateTimer,
    retryTimer,
    pollTimer;
  const room = () => {
    const c = current();
    return active && c && !c.local ? c : null;
  };
  function drop() {
    clearInterval(pingTimer);
    clearTimeout(answerTimer);
    clearTimeout(lateTimer);
    answerTimer = 0;
    open = false;
    const old = ws;
    ws = null;
    if (!old) return;
    // A dead connection can take minutes to close, so stop listening to it now.
    old.onopen = old.onmessage = old.onclose = null;
    try {
      old.close();
    } catch {}
  }
  function stop() {
    active = false;
    drop();
    clearTimeout(retryTimer);
    clearTimeout(pollTimer);
    document.removeEventListener("visibilitychange", awake);
    removeEventListener("online", awake);
  }
  function leave(message) {
    stop();
    gone(message);
  }
  function lost() {
    drop();
    if (!active) return;
    failures++;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(
      connect,
      Math.min(500 * 2 ** failures, timing.retryMax) * (0.75 + Math.random() / 2),
    );
    // One cut is repaired by reconnecting. After that, ask until the connection is back.
    if (failures === 2) ask();
  }
  function waitAnswer() {
    answerTimer ||= setTimeout(lost, timing.answer);
  }
  function hello() {
    const c = room();
    if (!c || !open) return;
    ws.send(JSON.stringify({ token: c.token, version: c.version, chat: true, spots: true, typists: true, hidden: document.hidden }));
    waitAnswer();
  }
  function connect() {
    const c = room();
    if (!c) return;
    drop();
    clearTimeout(retryTimer);
    try {
      ws = new WebSocket(
        location.origin.replace(/^http/, "ws") + "/api/club?salon=" + c.code,
      );
    } catch {
      return lost();
    }
    waitAnswer();
    ws.onopen = () => {
      open = true;
      clearTimeout(answerTimer);
      answerTimer = 0;
      hello();
      pingTimer = setInterval(() => {
        ws.send("ping");
        waitAnswer();
      }, timing.ping);
    };
    ws.onclose = lost;
    ws.onmessage = ({ data }) => {
      clearTimeout(answerTimer);
      answerTimer = 0;
      if (data === "pong") return;
      const state = JSON.parse(data);
      if (state.error) return leave(state.error);
      if (state.react) return reacted?.(state.by, state.react);
      if (state.say) return told?.(state.by, state.say);
      if (typeof state.typing === "boolean") return typed?.(state.by, state.typing);
      if (state.spot) return shown?.(state.by, state.spot);
      const now = room();
      if (!now) return;
      failures = pollFailures = 0;
      clearTimeout(pollTimer);
      receive(state, now);
      clearTimeout(lateTimer);
      const wait = expected({ game: now.game, ...state });
      if (wait !== null) lateTimer = setTimeout(hello, wait);
    };
  }
  async function ask() {
    clearTimeout(pollTimer);
    const c = room();
    if (!c || failures < 2) return;
    try {
      const state = await poll(c);
      if (!active) return;
      pollFailures = 0;
      receive(state, c);
    } catch (e) {
      if (!active) return;
      if (e.status === 403 || e.status === 404) return leave(e.message);
      if (++pollFailures === 3) trouble();
    }
    if (failures >= 2)
      pollTimer = setTimeout(
        ask,
        Math.min(timing.poll * 2 ** pollFailures, timing.retryMax),
      );
  }
  // Goes through the open connection: no request, and nothing to store.
  function pass(message) {
    if (!open || !room()) return false;
    ws.send(JSON.stringify(message));
    return true;
  }
  const react = (id) => pass({ react: id }),
    say = (text) => pass({ say: text }),
    type = (typing) => pass({ typing }),
    point = (spot) => pass({ spot }),
    aim = (seq) => pass({ aiming: seq });
  // A phone that wakes up may hold a dead connection: check it at once.
  function awake() {
    // Left aside in the lobby: the room now has to call this player when someone comes (`missing` in lib/service.mjs).
    if (document.hidden) return room()?.game?.phase === "lobby" ? hello() : undefined;
    if (open) hello();
    else connect();
  }
  document.addEventListener("visibilitychange", awake);
  addEventListener("online", awake);
  connect();
  return { stop, react, say, type, point, aim };
}

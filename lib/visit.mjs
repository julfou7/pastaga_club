// Keeps the list of open rooms up to date on the home screen. The server speaks only when the
// list changes. A hidden game disconnects, and asks for the list again when it comes back.
export const timing = {
  ping: 30000, // free, answered without waking the hall
  answer: 5000, // no answer after this: the connection is dead
  retryMax: 60000,
};
// Calls `receive(games)` with each list. Returns what stops it. `path`: another list than the one of everyone.
export function visit(receive, path = "/api/salons") {
  let ws = null,
    failures = 0,
    pingTimer,
    answerTimer,
    retryTimer;
  function drop() {
    clearInterval(pingTimer);
    clearTimeout(answerTimer);
    clearTimeout(retryTimer);
    const old = ws;
    ws = null;
    if (!old) return;
    old.onopen = old.onmessage = old.onclose = null;
    try {
      old.close();
    } catch {}
  }
  function lost() {
    drop();
    // One cut is repaired by reconnecting. After that, the list may be wrong.
    if (++failures === 2) receive([]);
    retryTimer = setTimeout(
      connect,
      Math.min(1000 * 2 ** failures, timing.retryMax) * (0.75 + Math.random() / 2),
    );
  }
  function waitAnswer() {
    clearTimeout(answerTimer);
    answerTimer = setTimeout(lost, timing.answer);
  }
  function connect() {
    drop();
    try {
      ws = new WebSocket(location.origin.replace(/^http/, "ws") + path);
    } catch {
      return lost();
    }
    waitAnswer();
    ws.onopen = () => {
      pingTimer = setInterval(() => {
        ws.send("ping");
        waitAnswer();
      }, timing.ping);
    };
    ws.onclose = lost;
    ws.onmessage = ({ data }) => {
      clearTimeout(answerTimer);
      failures = 0;
      if (data !== "pong") receive(JSON.parse(data).games);
    };
  }
  function look() {
    if (document.hidden) drop();
    else if (!ws) connect();
  }
  document.addEventListener("visibilitychange", look);
  addEventListener("online", look);
  look();
  return () => {
    drop();
    document.removeEventListener("visibilitychange", look);
    removeEventListener("online", look);
  };
}

// Tells an open game that a newer version is online.
// /version.json is a static file: Cloudflare serves it for free, without waking the Worker.

const pause = 60000;

// Looks on arrival, then only when the player comes back to the game or changes screen. Never on a timer.
export function watchVersion({
  version,
  found,
  load = () => fetch("/version.json", { cache: "no-store" }).then((r) => r.json()),
  now = Date.now,
}) {
  let last = -Infinity,
    done = !version;
  return async function check() {
    if (done || now() - last < pause) return;
    last = now();
    try {
      const online = (await load())?.version;
      if (done || !online || online === version) return;
      done = true;
      found();
    } catch {
      // Offline: the next return to the game looks again.
    }
  };
}

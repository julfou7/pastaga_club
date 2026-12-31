// Has the boules of the workshop drawn out of the page (lib/boule-worker.js), one after the other. Where that is not
// possible they are drawn here, a moment later.
import { skin } from "./boules.js";
import { unpacked } from "./gravure.js";

export function createEngraver() {
  let worker = null,
    gone = false,
    last = 0;
  const waiting = new Map(),
    here = ({ look, width, done }) => setTimeout(() => done(gone ? null : skin(look, width))),
    send = ([id, { look, width }]) => worker.postMessage({ id, look, width }),
    fall = () => {
      worker?.terminate();
      worker = null;
      ready = false;
      for (const job of waiting.values()) here(job);
      waiting.clear();
    };
  // null: on its way, false: none. Not `new URL(…, import.meta.url)`: the framework gives that a path of its own.
  let ready = typeof OffscreenCanvas === "undefined" ? false : null;
  if (ready === null)
    import("./boule-worker.js?worker&url")
      .then(({ default: url }) => {
        if (gone) return;
        worker = new Worker(url, { type: "module" });
        worker.onerror = fall;
        worker.onmessage = ({ data: { id, maps } }) => {
          waiting.get(id)?.done(unpacked(maps));
          waiting.delete(id);
        };
        ready = true;
        [...waiting].forEach(send);
      })
      .catch(fall);
  return {
    // The pictures of a boule, for `bouleMaterial`. Null when they are no longer wanted.
    draw: (look, width) =>
      new Promise((done) => {
        const job = { look, width, done };
        if (gone) return done(null);
        if (ready === false) return here(job);
        waiting.set(++last, job);
        if (ready) send([last, job]);
      }),
    dispose() {
      gone = true;
      worker?.terminate();
      worker = null;
      for (const { done } of waiting.values()) done(null);
      waiting.clear();
    },
  };
}

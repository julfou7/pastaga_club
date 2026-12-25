// Chrome on Android gives a page at most 60 pictures a second, even on a 120 Hz screen, except under a
// moving finger (kThrottleMainFrameTo60Hz in Chromium, on since 2025). A canvas handed to a worker is not
// held back. So on these phones a worker keeps the pace of the screen and shows the pictures of the court,
// still drawn by the page. The rest of the page stays at 60. Elsewhere, nothing changes.

// The worker: 0 asks for the next picture of the screen, a bitmap is shown, a canvas is the one to show on.
const script = `let screen;
const next = () => requestAnimationFrame((time) => postMessage(performance.timeOrigin + time));
onmessage = ({ data }) => {
  if (data === 0) next();
  else if (data instanceof ImageBitmap) screen.transferFromImageBitmap(data);
  else screen = data.getContext("bitmaprenderer");
};
next();`;

// On trial: never tried on a real phone yet. The address with `?ecran=vite` turns it on for this device,
// `?ecran=normal` turns it off. Once it is good, it is for Chrome on Android only: the view built into
// another app, like a link opened in a chat, is not held back.
export const askedBy = (search) => new URLSearchParams(search).get("ecran");
const asked120 = typeof location === "undefined" ? null : askedBy(location.search);
export function onTrial() {
  try {
    if (asked120) localStorage.setItem("pc-ecran", asked120);
    return localStorage.getItem("pc-ecran") === "vite";
  } catch {
    return asked120 === "vite";
  }
}

let worker = null, // once it works
  asked = false,
  last = 0,
  starting;
const waiting = new Map(),
  handed = new WeakMap(); // page canvas → the one to draw on

// Resolves once the worker keeps the pace, or once it is clear that it will not. `wanted`: this device is
// worth it.
export function prepareScreen(wanted) {
  return (starting ??= new Promise((done) => {
    if (!wanted || !globalThis.OffscreenCanvas || !globalThis.HTMLCanvasElement?.prototype.transferControlToOffscreen) return done();
    let trial;
    try {
      const address = URL.createObjectURL(new Blob([script], { type: "text/javascript" }));
      trial = new Worker(address);
    } catch {
      return done();
    }
    const give = setTimeout(() => {
      trial.terminate();
      done();
    }, 800);
    trial.onerror = () => {
      clearTimeout(give);
      done();
    };
    trial.onmessage = ({ data }) => {
      if (!worker) {
        clearTimeout(give);
        worker = trial;
        return done();
      }
      asked = false;
      const calls = [...waiting.values()];
      waiting.clear();
      for (const call of calls) call(data - performance.timeOrigin);
    };
  }));
}

// Like requestAnimationFrame, at the real pace of the screen.
export function nextPicture(call) {
  if (!worker) return requestAnimationFrame(call);
  waiting.set(--last, call);
  if (!asked) worker.postMessage(0);
  asked = true;
  return last;
}
export function dropPicture(id) {
  if (id < 0) waiting.delete(id);
  else cancelAnimationFrame(id);
}

// What to draw on for a canvas of the page: the canvas itself, or one whose pictures `show` sends to the
// worker. `options`: those of the WebGL context, null without WebGL.
export function openScreen(canvas, options) {
  const plain = () => ({ canvas, gl: canvas.getContext("webgl2", options), show() {} });
  if (!worker) return plain();
  let own = handed.get(canvas);
  if (!own) {
    own = new OffscreenCanvas(1, 1);
    if (!own.getContext("webgl2", options)) return plain();
    const page = canvas.transferControlToOffscreen();
    worker.postMessage(page, [page]);
    handed.set(canvas, own);
  }
  return {
    canvas: own,
    gl: own.getContext("webgl2", options),
    show() {
      const picture = own.transferToImageBitmap();
      worker.postMessage(picture, [picture]);
    },
  };
}

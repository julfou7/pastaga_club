// Needle of the gauges. A gesture counts where the player saw the needle, on any device. Without
// this, a slow phone adds its own delay to every gesture and misses a green that the player hit.

// Needle position from 0 to 1, there and back.
export const needleAt = (charge, now) =>
  1 - Math.abs(1 - (((now - charge.start) / charge.sweep) % 2));
// Keep every drawn position with its time. Old ones no longer matter, except to a very late gesture.
// `time`: what the needle shows, when the picture began a little before `now`.
export function draw(charge, now, time = now) {
  const at = needleAt(charge, Math.max(charge.start, time));
  charge.drawn = [...(charge.drawn ?? []).slice(-7), { now, at, time }];
  return at;
}
// Slides the needle from end to end. The browser moves it by itself on each picture of the screen:
// moved from here, it came one picture late now and then, and jumped to catch up, even at 120
// pictures a second. The same clock as `needleAt`. `el` is as wide as the gauge. Returns what stops it.
export function slide(el, { start, sweep }) {
  // In pixels: some browsers do not move a percentage by themselves.
  const steps = () => [{ transform: "translateX(0px)" }, { transform: `translateX(${el.offsetWidth}px)` }],
    run = el.animate(steps(), { duration: sweep, iterations: Infinity, direction: "alternate", fill: "backwards" }),
    resized = () => run.effect.setKeyframes(steps());
  run.startTime = start;
  addEventListener("resize", resized);
  return () => {
    removeEventListener("resize", resized);
    run.cancel();
  };
}
// Position on screen at the time of the gesture (`time`, the timestamp of the event). A busy device
// handles the gesture later, sometimes after one more picture: that one was not visible yet.
// The needle slides on while the page is busy: what was seen is never older than one picture.
const picture = 1000 / 60;
export function seenAt(charge, time) {
  const last = charge.drawn?.findLast((d) => d.now <= time);
  if (!last) return 0;
  return time - last.time > picture ? needleAt(charge, Math.max(charge.start, time - picture)) : last.at;
}

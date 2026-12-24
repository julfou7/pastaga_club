// Needle of the gauges. A gesture counts where the player saw the needle, on any device. Without
// this, a slow phone adds its own delay to every gesture and misses a green that the player hit.

// Needle position from 0 to 1, there and back.
export const needleAt = (charge, now) =>
  1 - Math.abs(1 - (((now - charge.start) / charge.sweep) % 2));
// Keep every drawn position with its time. Old ones no longer matter, except to a very late gesture.
// `time`: what the needle shows, when the picture began a little before `now`.
export function draw(charge, now, time = now) {
  const at = needleAt(charge, Math.max(charge.start, time));
  charge.drawn = [...(charge.drawn ?? []).slice(-7), { now, at }];
  return at;
}
// Position on screen at the time of the gesture (`time`, the timestamp of the event). A busy device
// handles the gesture later, sometimes after one more picture: that one was not visible yet.
export function seenAt(charge, time) {
  return (charge.drawn?.findLast((d) => d.now <= time) ?? { at: 0 }).at;
}

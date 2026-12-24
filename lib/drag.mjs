// The aiming marker follows the finger or the mouse. A quick gesture moves it as far as the finger on
// screen, a slow one three times less: across the court in one go, then to the centimetre. The very
// first gesture (`first`), which puts the marker on the ground, keeps it under the finger.
const slow = 0.03, // speeds, in points per ms
  quick = 0.2,
  fine = 0.35; // share of the gesture kept when slow

export const gain = (speed) =>
  fine + (1 - fine) * Math.min(1, Math.max(0, (speed - slow) / (quick - slow)));

// Next place of the marker on screen. `drag` holds the last event (`x`, `y`, `t`), the smoothed speed
// and the marker (`at`). Screens send their events at different rates: only the speed counts.
export function follow(drag, { x, y, t }) {
  const dx = x - drag.x,
    dy = y - drag.y,
    ms = Math.max(1, t - drag.t),
    // About 40 ms to forget the speed before.
    speed = drag.speed + (Math.hypot(dx, dy) / ms - drag.speed) * (1 - Math.exp(-ms / 40)),
    share = drag.first ? 1 : gain(speed);
  return { ...drag, x, y, t, speed, at: { x: drag.at.x + dx * share, y: drag.at.y + dy * share } };
}

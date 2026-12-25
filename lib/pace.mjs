// Tells when a device can't keep up with the scenery, from the time between two pictures.

// Beyond this many ms, a picture is late: under 50 a second, even a 60 Hz screen misses some.
const late = 20;
// How long to watch before deciding (ms): a second, or a quarter while a gauge runs, which can't wait.
export const watch = { usual: 1000, gauge: 250 };
// A longer gap is a pause, like a hidden page.
const pause = 1000;

// Returns a function to call with each gap. It answers true when late pictures filled more than half of
// the time watched. A few long gaps on their own, like a file being read, never decide.
export function createPace() {
  let gaps = [],
    total = 0;
  return function behind(gap, span = watch.usual) {
    if (gap > pause) {
      gaps = [];
      total = 0;
      return false;
    }
    gaps.push(gap);
    total += gap;
    while (total - gaps[0] >= span) total -= gaps.shift();
    if (total < span) return false;
    const slow = gaps.filter((g) => g > late);
    return slow.length >= 4 && slow.reduce((sum, g) => sum + g, 0) > total / 2;
  };
}
// Whether a device may try the high picture (lib/tele.js). Nothing tells its real power: it tries, and
// what it shows then decides. Safari and Firefox do not give the memory, in GB.
export const powerful = ({ deviceMemory = 8, hardwareConcurrency = 4 }) => deviceMemory >= 8 && hardwareConcurrency >= 4;
// A device found too slow for it keeps the usual picture for a week, then tries again: it may have been
// hot or short of battery. `at`: when it was found slow, as kept on the device.
const rest = 7 * 24 * 3600 * 1000;
export const rested = (at, now) => !(now - at < rest);
// Pixels per point of screen for a slow device: `most`, or less on a large screen, whose picture must
// not hold more than `budget` pixels. Never under one pixel per point.
export const lighter = (w, h, most, budget) => Math.min(most, Math.max(1, Math.sqrt(budget / (w * h))));

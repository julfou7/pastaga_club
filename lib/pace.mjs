// Tells when a device can't keep up with the scenery, from the time between two pictures.

// Beyond this many ms, a picture is late: under 50 a second, even a 60 Hz screen misses some.
const late = 20;
// How long to watch before deciding (ms): a second, or a quarter while a gauge runs, which can't wait. Players on the sideline get three seconds.
export const watch = { usual: 1000, gauge: 250, guest: 3000 };
// A longer gap is a pause, like a hidden page.
const pause = 1000;

// How many late pictures it takes. At 2 a second, they do not fit in the time watched: they are kept all the same.
const enough = 4;

// The last gaps, over some time.
function createGaps() {
  let gaps = [],
    total = 0;
  return {
    // One more. Returns whether they now fill `span` ms.
    add(gap, span) {
      if (gap > pause) {
        gaps = [];
        total = 0;
        return false;
      }
      gaps.push(gap);
      total += gap;
      while (gaps.length > enough && total - gaps[0] >= span) total -= gaps.shift();
      return total >= span;
    },
    // Whether late pictures filled more than half of that time. A few long gaps on their own, like a file being read, never
    // decide.
    slow() {
      const long = gaps.filter((g) => g > late);
      return long.length >= enough && long.reduce((sum, g) => sum + g, 0) > total / 2;
    },
    mean: () => total / gaps.length,
  };
}
// Returns a function to call with each gap. It answers true when the device was too slow over the time watched.
export function createPace() {
  const last = createGaps();
  return (gap, span = watch.usual) => last.add(gap, span) && last.slow();
}

// Reduce the scene in steps, never the HUD or the thrower. Each step needs
// its own slow window. Wait until input and flight are over to resize.
export function createQuality() {
  let behind = createPace(), pending = false, level = 0;
  return {
    get level() { return level; },
    observe(gap) {
      if (level < 2 && !pending) pending = behind(gap);
    },
    lower(busy) {
      if (busy || !pending) return false;
      pending = false;
      behind = createPace();
      level++;
      return true;
    },
    ratio(w, h, initial) {
      if (!level) return initial;
      return Math.min(initial, level === 1 ? lighter(w, h, 1.75, 1.6e6) : lighter(w, h, 1.25, 850000));
    },
  };
}
const visit = { misses: [0, 3, 9, 27], forgets: 10 };
// Decide once per court. Use the physical screen in CSS pixels, not a
// resized desktop window. A phone turning sideways keeps the same choice.
export function showSideline({ userAgent = "", userAgentData }, screen, coarse) {
  if (userAgentData?.mobile || /iPhone|iPod|Android.*Mobile/i.test(userAgent)) return false;
  return !coarse || Math.min(screen.width, screen.height) > 705;
}

// The players on the edge of the terrain (lib/bystanders.js). They are the first to leave a device that is too slow: for the rest
// of the throw and the next one, to see whether it was because of them. If it was, they miss 3 throws, then 9, then 27. If
// not, they come back, and are not suspected again for 10 throws.
export function createParty() {
  let there = createGaps(),
    without = createGaps(),
    cost = 0,
    alone = 0,
    away = 0,
    times = 0,
    trust = 0;
  return {
    get here() {
      return !away;
    },
    // The time since the last picture, in ms, in a view that shows them or could.
    saw(gap) {
      if (away) {
        if (without.add(gap, watch.usual)) alone = without.mean();
      } else if (!trust && there.add(gap, watch.guest) && there.slow()) {
        cost = there.mean();
        alone = 0;
        away = 2;
        without = createGaps();
      }
    },
    // A throw is over.
    next() {
      if (trust) trust--;
      if (!away) return;
      away--;
      if (away || !cost) return;
      if (!alone) {
        // Nothing has been seen without them yet.
        away = 1;
        return;
      }
      if (cost > 1.15 * alone) away = visit.misses[Math.min(++times, visit.misses.length - 1)];
      else trust = visit.forgets;
      cost = 0;
      there = createGaps();
    },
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

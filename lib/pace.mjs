// Tells when a device can't keep up with the scenery, from the time between two pictures.

// Beyond this many ms, a picture is late: under 50 a second, even a 60 Hz screen misses some.
const late = 20;
// How long to watch before deciding (ms): a second, or a quarter while a gauge runs, which can't wait. The one in the ring
// gets three: see `createGuest`.
export const watch = { usual: 1000, gauge: 250, guest: 3000 };
// A longer gap is a pause, like a hidden page.
const pause = 1000;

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
      while (total - gaps[0] >= span) total -= gaps.shift();
      return total >= span;
    },
    // Whether late pictures filled more than half of that time. A few long gaps on their own, like a file being read, never
    // decide.
    slow() {
      const long = gaps.filter((g) => g > late);
      return long.length >= 4 && long.reduce((sum, g) => sum + g, 0) > total / 2;
    },
    mean: () => total / gaps.length,
  };
}
// Returns a function to call with each gap. It answers true when the device was too slow over the time watched.
export function createPace() {
  const last = createGaps();
  return (gap, span = watch.usual) => last.add(gap, span) && last.slow();
}

// The player in the ring (lib/lanceur.js), on a device that may be too slow for him. A slow moment often comes from elsewhere:
// another program, a hot phone, a browser that saves the battery. So he only leaves once it has been slow with him, faster
// without him, then slow with him again. And he always comes back. `misses`: how many throws he stays away each time it is
// slow because of him, whoever throws. `forgets`: after this many throws without trouble, it is the first time again.
// `share`: how much longer than without him a picture must take for him to be the reason.
export const visit = { misses: [0, 3, 9, 27], forgets: 10, share: 1.25 };
export function createGuest() {
  const gone = createGaps();
  // The slowest second without him, in ms between two pictures, or 0: during this throw and the one before. `seconds`: how
  // many have been seen.
  let now = 0,
    before = 0,
    seconds = 0;
  // `atOnce`: he leaves in the middle of a throw, not after it.
  function place(atOnce) {
    let there = createGaps(),
      cost = 0, // ms between two pictures, the last time it was slow with him
      told = 0, // `seconds` at that time
      times = 0, // how many times he was the reason
      well = 0,
      leaves = 0, // how many throws he will miss after this one
      away = 0; // how many he still misses, this one included
    const guilty = () => cost > visit.share * Math.max(now, before);
    return {
      get here() {
        return !away && !(atOnce && leaves);
      },
      // The time since the last picture, with him in both.
      saw(gap) {
        if (leaves || seconds === told || !there.add(gap, watch.guest) || !there.slow()) return;
        cost = there.mean();
        if (!guilty()) return;
        there = createGaps();
        told = seconds;
        well = -1;
        leaves = visit.misses[Math.min(times++, visit.misses.length - 1)];
      },
      next() {
        away = leaves || Math.max(0, away - 1);
        leaves = 0;
        // It has become just as slow without him: he was not the reason.
        if (away && !guilty()) away = times = 0;
        if (!away && ++well >= visit.forgets) times = 0;
      },
    };
  }
  // `watched`: seen from close by, or throwing. He stays until the end of the throw. `aimed`: in front of the one who aims,
  // which comes first: he leaves at once.
  const watched = place(false),
    aimed = place(true);
  return {
    watched,
    aimed,
    // The time since the last picture, without him in either.
    alone(gap) {
      if (!gone.add(gap, watch.usual)) return;
      now = Math.max(now, gone.mean());
      seconds++;
    },
    // A throw is over.
    next() {
      watched.next();
      aimed.next();
      if (now) before = now;
      now = 0;
    },
  };
}
// Pictures a second on a computer, when its screen shows more: a 240 Hz screen would keep the graphics card at full work while
// everyone thinks. `moving`: a throw, the camera, the marker. `calm`: only the public moves. Phones are left alone.
export const enough = { moving: 120, calm: 60 };
// Returns a function to call at each refresh of the screen: whether the court skips it. It waits as long as the next refresh
// still comes in time, so that no screen gets fewer pictures than `most`: 144 Hz gives 72 rather than 48.
export function createLimit() {
  let last = 0, // the last refresh, and the last picture drawn (ms)
    drawn = 0;
  return (now, most) => {
    const refresh = now - last;
    last = now;
    if (refresh > 0 && now - drawn + refresh <= 1000 / most + 0.5) return true;
    drawn = now;
    return false;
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

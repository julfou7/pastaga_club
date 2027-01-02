// Summary only, per Board and per existing beacon. Never retain the user agent.
const platforms = ["ios", "android", "ordinateur", "autre", "inconnu"];
export function platformOf({ userAgent = "", maxTouchPoints = 0 } = {}) {
  if (!userAgent) return "inconnu";
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  if (/Mobile|Tablet|Windows Phone/i.test(userAgent)) return "autre";
  return /Windows NT|Macintosh|X11|CrOS/.test(userAgent) ? "ordinateur" : "autre";
}

// Rows: phase (aim, windup, shot, point, replay), adaptive step, total ms,
// histogram of intervals ending at 10,17,25,34,50,100,250,1000 ms, then minimum whole updates/s over completed windows (0 if absent).
const limit = 100000, columns = 11;
export function createRenderMeter() {
  const cells = new Float64Array(15 * columns);
  let previous = -1, elapsed = 0, count = 0, seen = false, intros = 0, losses = 0;
  return {
    intro() {
      if (seen) intros = Math.min(255, intros + 1);
      seen = true;
    },
    lost() { losses = Math.min(255, losses + 1); },
    reset() { previous = -1; },
    sample(phase, level, gap) {
      const index = phase * 3 + level, start = index * columns;
      const same = previous === index;
      previous = index;
      if (!same || !(gap >= 1 && gap <= 1000) || cells[start] >= limit) {
        elapsed = count = 0;
        return;
      }
      elapsed += gap;
      count++;
      if (elapsed >= 1000) {
        cells[start + 10] = Math.min(cells[start + 10] || 1000, Math.round(count * 1000 / elapsed));
        elapsed = count = 0;
      }
      cells[start]++;
      cells[start + 1] += gap;
      cells[start + 2 + (gap <= 10 ? 0 : gap <= 17 ? 1 : gap <= 25 ? 2 : gap <= 34 ? 3 :
        gap <= 50 ? 4 : gap <= 100 ? 5 : gap <= 250 ? 6 : 7)]++;
    },
    take(platform) {
      const frames = [];
      for (let i = 0; i < 15; i++) {
        const j = i * columns;
        if (cells[j]) frames.push([Math.floor(i / 3), i % 3, Math.round(cells[j + 1]), ...cells.subarray(j + 2, j + columns)]);
      }
      const summary = { platform, intros, losses, frames };
      cells.fill(0);
      previous = -1;
      intros = losses = 0;
      return summary;
    },
  };
}

export function cleanRender({ platform, intros, losses, frames }) {
  const bounded = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (!platforms.includes(platform) || !bounded(intros, 255) || !bounded(losses, 255) ||
      !Array.isArray(frames) || frames.length > 15) return null;
  const seen = new Set();
  for (const row of frames) {
    if (!Array.isArray(row) || row.length !== columns + 1 || !row.every((v) => bounded(v, limit * 1000))) return null;
    const [phase, level, ms, ...bins] = row, key = phase * 3 + level;
    if (phase > 4 || level > 2 || seen.has(key)) return null;
    seen.add(key);
    const minimum = bins.pop();
    if (minimum > 1000 || (minimum && ms < 1000)) return null;
    const count = bins.reduce((a, b) => a + b, 0);
    if (!count || count > limit || ms < count || ms > count * 1000) return null;
  }
  return { platform, intros, losses, frames };
}

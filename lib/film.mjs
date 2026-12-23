// Film of a throw: the positions kept by `simulate(move, true)`, played back on screen.
// Screens refresh 60, 90, 120 times a second or more. The film never decides the result.

// Positions `share` (0 to 1) of the way through the frames, at any refresh rate or in slow motion.
export function between(frames, share) {
  const at = share * (frames.length - 1),
    i = Math.min(frames.length - 1, Math.floor(at)),
    next = frames[i + 1],
    u = at - i;
  if (!next || !u) return frames[i];
  return frames[i].map((p) => {
    const q = next.find((q) => q.id === p.id);
    return q
      ? { ...p, x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, z: p.z + (q.z - p.z) * u }
      : p;
  });
}

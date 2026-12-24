"use client";
import { CircleDashed } from "lucide-react";
import { inner, outer, ringOf, rings } from "../lib/rings.mjs";

// A ring seen from above, the far side at the top. Drawn thicker than it is, to read small.
function Ring({ colors }) {
  const r = 50 * (inner + outer),
    at = (i) => {
      const a = ((i - 0.5) * 2 * Math.PI) / colors.length;
      return `${r * Math.sin(a)} ${-r * Math.cos(a)}`;
    };
  return (
    <svg viewBox="-32 -32 64 64" aria-hidden="true">
      <circle r={r} className="edge" />
      {colors.length === 1 ? (
        <circle r={r} stroke={colors[0]} />
      ) : (
        colors.map((color, i) => (
          <path key={i} stroke={color} d={`M${at(i)}A${r} ${r} 0 0 1 ${at(i + 1)}`} />
        ))
      )}
    </svg>
  );
}
export function RingChoice({ value, map, change }) {
  const now = ringOf(value, map);
  return (
    <section className="prep-section">
      <h3>
        <CircleDashed />Rond de lancer
        <small aria-live="polite">{rings[now].name}</small>
      </h3>
      <div className="ringchoice" role="group" aria-label="Le rond de lancer">
        {Object.entries(rings).map(([id, ring]) => (
          <button
            type="button"
            key={id}
            title={ring.name}
            aria-label={ring.name}
            aria-pressed={now === id}
            onClick={() => change(id)}
          >
            <Ring colors={ring.colors} />
          </button>
        ))}
      </div>
    </section>
  );
}

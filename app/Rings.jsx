"use client";
import { useState } from "react";
import { CircleDashed } from "lucide-react";
import { inner, outer, rings } from "../lib/rings.mjs";
import { bends, boule, jack, mark as ms } from "../lib/ms-pastaga.mjs";
import { logo, oldLogo } from "../lib/obtus.mjs";
import { goalOf, numbersOf, skins } from "../lib/skins.mjs";

// The logo on a ring, at the places and in the ink of the real one (lib/gear.js).
function Mark({ ring: { colors, ink, logo: kind }, r, turn }) {
  if (kind === "ms")
    return (
      <g transform={`rotate(${turn}) translate(0 ${-r}) scale(${4.4 / ms.height}) translate(${-ms.x - ms.width / 2} ${-ms.y - ms.height / 2})`} stroke={ink} strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" fill="none">
        {bends.map((points) => <polyline key={points[0]} points={points.join(" ")} />)}
        {[jack, boule].map(([x, y, size]) => <circle key={x} cx={x} cy={y} r={size} fill={ink} stroke="none" />)}
      </g>
    );
  const old = kind === "old",
    { width, height, path } = old ? oldLogo : logo,
    tall = 4.4 / (old ? 2 * oldLogo.edge[1] : height);
  return (
    <g transform={`rotate(${turn}) translate(0 ${-r}) scale(${tall})`} stroke="none">
      {old && <ellipse rx={oldLogo.edge[0]} ry={oldLogo.edge[1]} fill={ink} />}
      {old && <ellipse rx={oldLogo.oval[0]} ry={oldLogo.oval[1]} fill={colors[0]} />}
      <path transform={`translate(${-width / 2} ${-height / 2})`} d={path} fill={ink} fillRule="evenodd" />
    </g>
  );
}
// A ring seen from above, the far side at the top. Drawn thicker than it is, to read small.
export function Ring({ id }) {
  const { colors, marks } = rings[id],
    r = 50 * (inner + outer),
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
      {marks.map((i) => (
        <Mark key={i} ring={rings[id]} r={r} turn={45 * i} />
      ))}
    </svg>
  );
}
// A ring still to unlock can be touched too, to see its name and its level.
export function RingChoice({ value, has, change }) {
  const [seen, setSeen] = useState(null),
    shown = rings[seen ?? value];
  return (
    <section className="prep-section">
      <h3>
        <CircleDashed />Mon rond
        <small aria-live="polite">
          {shown.name}
          {seen && ` : ${goalOf(skins[seen], numbersOf()).text}`}
        </small>
      </h3>
      <div className="ringchoice" role="group" aria-label="Le rond de lancer">
        {Object.entries(rings).filter(([, r]) => !r.soon).map(([id, ring]) => {
          const mine = has(id),
            goal = mine ? null : goalOf(skins[id], numbersOf());
          return (
            <button
              type="button"
              key={id}
              className={(mine ? "" : "shut ") + (seen === id ? "seen" : "")}
              title={ring.name}
              aria-label={mine ? ring.name : `${ring.name}, à débloquer : ${goal.text}`}
              aria-pressed={value === id}
              onClick={() => {
                setSeen(mine ? null : id);
                if (mine) change(id);
              }}
            >
              <Ring id={id} />
              {goal && <small>{goal.tag}</small>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

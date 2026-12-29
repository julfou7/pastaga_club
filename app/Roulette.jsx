"use client";
import { useEffect, useState } from "react";
import { fetchScenery } from "../lib/fetch-scenery.js";
import { mapName, reel, spin } from "../lib/maps.mjs";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
// The terrains go by like the reel of a slot machine, while the one that came out loads.
// `map`: that one. `from`: the places it was drawn from, for a child. `done`: the reel has stopped and the scenery is there, or it took too long.
export function Roulette({ map, from, note, done }) {
  const [landed, setLanded] = useState(false),
    [strip] = useState(() => reel(map, undefined, from));
  useEffect(() => {
    let gone = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
      turning = still ? 0 : spin.turn,
      land = setTimeout(() => setLanded(true), turning);
    Promise.all([
      wait(turning + spin.rest),
      Promise.race([fetchScenery(map, !!from), wait(spin.longest)]),
    ]).then(() => gone || done());
    return () => {
      gone = true;
      clearTimeout(land);
    };
  }, [map]);
  return (
    <main className={"roulette" + (landed ? " landed" : "")}>
      <h2>Où est-ce qu’on joue ?</h2>
      <div className="reel" aria-hidden="true">
        <div style={{ "--stops": strip.length, animationDuration: spin.turn + "ms" }}>
          {strip.map((id, i) => (
            <i key={i} style={{ backgroundImage: `url(/terrain-${id}.webp)` }} />
          ))}
        </div>
      </div>
      <p role="status">
        {landed && (
          <>
            <strong>{mapName(map)}</strong>
            <span>{note}</span>
          </>
        )}
      </p>
    </main>
  );
}

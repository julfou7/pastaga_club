"use client";
// The first time someone plays with the boules or the ring that a level unlocked: a card that everyone sees for a
// moment. When it shows: lib/news.mjs. Styles: news.css.
import { series } from "../lib/collection.mjs";
import { rings } from "../lib/rings.mjs";
import { Boule } from "./Collection";
import { Ring } from "./Rings";

// `mine`: the player of this device. `low`: the jack is being thrown, the far end of the terrain stays in sight.
export function News({ g, i, kind, mine, low }) {
  const p = g.players[i],
    boules = kind === "boules";
  return (
    <aside className={"tip news" + (low ? " low" : "")} role="status">
      <span className="prize">
        {boules ? <Boule set={p.boules} kit={p.kit} team={i % 2} /> : <Ring id={p.rond} />}
      </span>
      <div>
        <b>
          {boules ? (mine ? "Tes nouvelles boules !" : "Nouvelles boules !") : mine ? "Ton nouveau rond !" : "Nouveau rond !"}
        </b>
        <p>
          {!mine && p.name + " · "}
          {boules ? series[p.boules].name : rings[p.rond].name}
        </p>
      </div>
    </aside>
  );
}

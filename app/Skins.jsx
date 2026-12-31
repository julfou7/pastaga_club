"use client";
// The pictures of what a player wears besides the character: boules, engravings, ring, jack, bag, back of the shirt.
import { skins } from "../lib/skins.mjs";
import { facesOf } from "../lib/jacks.mjs";
import { Bag } from "./Bags";
import { Boule } from "./Collection";
import { Ring } from "./Rings";
import { ShirtBack } from "./Shirt";

// A jack: its own paint, or both colors of the terrains.
export function Jacket({ id }) {
  // Its own color, or both colors of the terrains when it has none.
  const faces = facesOf(id),
    own = faces.filter((face) => face.own);
  return (
    <span className="jacket">
      {(own.length ? own : faces).map(({ key }) => (
        <img key={key} src={`/boules/${key}.webp`} width="200" height="200" alt="" />
      ))}
    </span>
  );
}
// A boule: its picture, or its three tones as long as it is not drawn in the game.
export function FlatBoule({ id }) {
  const { soon, flat } = skins[id];
  return (
    <span className="flatboule">
      {soon ? (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id={"flat-" + id} cx="0.36" cy="0.28" r="0.8">
              {flat.map((color, i) => <stop key={i} offset={[0, 0.45, 1][i]} stopColor={color} />)}
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="49" fill={`url(#flat-${id})`} />
          <ellipse cx="36" cy="25" rx="13" ry="7" fill="#fff" opacity="0.55" transform="rotate(-28 36 25)" />
        </svg>
      ) : (
        <Boule set={id} />
      )}
    </span>
  );
}
// Something of the player seen large, beside them in « Mon joueur ». The boules have a bench of their own: app/Bench.jsx.
export function Large({ item }) {
  if (item.slot === "rond") return <span className="stagering"><Ring id={item.id} /></span>;
  if (item.slot === "but") return <Jacket id={item.id} />;
  if (item.slot === "sac") return <Bag id={item.id} />;
  return <FlatBoule id={item.id} />;
}
// What the workshop cuts into a boule: pictures drawn by scripts/vignettes.mjs.
const Engraved = ({ id }) => <span className="flatboule"><img src={`/atelier/${id}.webp`} width="200" height="200" alt="" /></span>;
// The same on a tile.
export const Small = ({ item, name }) =>
  item.slot === "rond" ? <Ring id={item.id} /> : item.slot === "but" ? <Jacket id={item.id} /> : item.slot === "maillot" ? <ShirtBack id={item.id} name={name} /> : item.slot === "sac" ? <Bag id={item.id} /> : item.slot === "boules" ? <FlatBoule id={item.id} /> : <Engraved id={item.id} />;

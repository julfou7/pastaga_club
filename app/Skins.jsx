"use client";
// The pictures of what a player wears besides the character: boules, engravings, ring, jack, bag, back of the shirt.
import { Anchor, Crown, Fish, Grape, Heart, Star, Sun, Target, Zap } from "lucide-react";
import { skins } from "../lib/skins.mjs";
import { facesOf } from "../lib/jacks.mjs";
import { Bag } from "./Bags";
import { Boule, Showcase } from "./Collection";
import { Ring } from "./Rings";
import { ShirtBack } from "./Shirt";

// Head, body and two long wings, folded back.
function Cicada({ color, strokeWidth, ...box }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth * 0.75} strokeLinejoin="round" strokeLinecap="round" {...box}>
      <path d="M12 7.5C9.5 7.5 8.6 9 8.8 12c.2 4 1.700 7.500 3.200 9.500 1.500-2 3-5.500 3.200-9.500.200-3-.700-4.500-3.200-4.500Z" fill={color} />
      <path d="M8.300 9.500C5 12.500 3 17.500 3.800 21.500 6.800 20.500 9 18 9.800 15.500M15.700 9.500C19 12.500 21 17.500 20.200 21.500 17.200 20.500 15 18 14.200 15.500" />
      <path d="M8 5.500C8 3.600 9.700 3 12 3s4 .600 4 2.500c0 1.300-1.600 2-4 2s-4-.700-4-2Z" fill={color} />
      <path d="M9.500 3 8 1M14.500 3 16 1" />
    </svg>
  );
}
// The boules of the game drawn flat, without the logo of the photo, to read what is engraved.
const plain = {
  plage: ["#8fd0ff", "#1a86ee", "#0a4a9c"], tonton: ["#ffffff", "#c3cad3", "#59626f"], pape: ["#b98a68", "#7d4b2f", "#3a2013"],
  inox: ["#f2f1ed", "#aeadaa", "#57565a"], noire: ["#6b6a6a", "#343333", "#0f0f10"], bronze: ["#f4d9b5", "#c4925e", "#664326"], or: ["#fff3b8", "#ffc74a", "#9a6410"],
};
export const bare = { motif: "motif-aucun", encre: "encre-creux", stries: "stries-lisse" };
const marks = {
  "motif-etoile": Star, "motif-soleil": Sun, "motif-cigale": Cicada, "motif-coeur": Heart, "motif-eclair": Zap,
  "motif-cible": Target, "motif-poisson": Fish, "motif-ancre": Anchor, "motif-raisin": Grape, "motif-couronne": Crown,
};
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
// One groove seen from the front, `y` from -1 to 1. The waves ride on it.
function groove(y, wave, flip = 1) {
  const half = Math.sqrt(1 - y * y) * 50,
    at = (t) => [50 + half * Math.sin(t), 50 - 50 * y + 7 * Math.cos(t) + (wave ? flip * 4 * Math.sin(9 * t) : 0)];
  return "M" + Array.from({ length: 49 }, (_, i) => at(((i - 24) / 24) * (Math.PI / 2)).map((n) => n.toFixed(1)).join(" ")).join("L");
}
// A boule drawn flat, with what is engraved on it. It stands for the real one where that one does not exist yet.
export function FlatBoule({ look, name }) {
  const { boules, motif, encre, stries } = look,
    { soon } = skins[boules],
    bareLook = motif === bare.motif && stries === bare.stries,
    flat = soon ? skins[boules].flat : bareLook ? null : plain[boules],
    { lines, wave, cross } = skins[stries],
    { ink } = skins[encre],
    Mark = marks[motif],
    paths = lines.flatMap((y) => [groove(y, wave), ...(cross ? [groove(y, wave, -1)] : [])]),
    id = "flat-" + boules;
  return (
    <span className="flatboule">
      {flat ? (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id={id} cx="0.36" cy="0.28" r="0.8">
              {flat.map((color, i) => <stop key={i} offset={[0, 0.45, 1][i]} stopColor={color} />)}
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="49" fill={`url(#${id})`} />
          <ellipse cx="36" cy="25" rx="13" ry="7" fill="#fff" opacity="0.55" transform="rotate(-28 36 25)" />
        </svg>
      ) : (
        <Boule set={boules} />
      )}
      <svg viewBox="0 0 100 100" aria-hidden="true" className="engraved">
        {paths.map((d) => (
          <g key={d}>
            <path d={d} stroke="#fff" opacity="0.5" transform="translate(0 1.2)" />
            <path d={d} stroke={ink} />
          </g>
        ))}
        {/* A light edge under what is cut, to read it on a dark boule too. */}
        {[["#ffffffa0", 1.3], [ink, 0]].map(([color, down]) => (
          <g key={down} transform={`translate(0 ${down})`}>
            {Mark && <Mark x="30" y="32" width="40" height="40" color={color} strokeWidth="2.6" />}
            {motif === "motif-nom" && (
              <text x="50" y="58" fill={color} textLength={name.length > 6 ? 76 : undefined} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
            )}
          </g>
        ))}
      </svg>
    </span>
  );
}
// Something of the player seen large, beside them in « Mon joueur ». `look`: what the boule wears, engravings included.
export function Large({ item, look, name }) {
  if (item.slot === "rond") return <span className="stagering"><Ring id={item.id} /></span>;
  if (item.slot === "but") return <Jacket id={item.id} />;
  if (item.slot === "sac") return <Bag id={item.id} />;
  const engraved = Object.entries(bare).some(([slot, id]) => look[slot] !== id);
  return item.slot === "boules" && !item.soon && !engraved ? <Showcase set={item.id} name={name} /> : <FlatBoule look={look} name={name} />;
}
// The same on a tile.
export const Small = ({ item, look, name }) =>
  item.slot === "rond" ? <Ring id={item.id} /> : item.slot === "but" ? <Jacket id={item.id} /> : item.slot === "maillot" ? <ShirtBack id={item.id} name={name} /> : item.slot === "sac" ? <Bag id={item.id} /> : <FlatBoule look={look} name={name} />;
// What a boule looks like with `item` on it. An engraving needs an ink that shows, a colour something to colour.
export function engravedWith(item, worn) {
  if (item.slot === "boules") return { ...worn, boules: item.id };
  const look = { ...worn, [item.slot]: item.id };
  if (item.slot === "encre" && look.motif === bare.motif && look.stries === bare.stries) look.motif = "motif-etoile";
  return look;
}

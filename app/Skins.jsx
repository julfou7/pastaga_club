"use client";
import { useState } from "react";
import { Anchor, Bug, Check, Crown, Fish, Grape, Heart, Lock, Star, Sun, Target, Zap } from "lucide-react";
import { gains, levels } from "../lib/collection.mjs";
import { goalOf, inSlot, isOwned, skins, slots } from "../lib/skins.mjs";
import { Boule, Showcase } from "./Collection";
import { Ring } from "./Rings";

const marks = {
  "motif-etoile": Star, "motif-soleil": Sun, "motif-cigale": Bug, "motif-coeur": Heart, "motif-eclair": Zap,
  "motif-cible": Target, "motif-poisson": Fish, "motif-ancre": Anchor, "motif-raisin": Grape, "motif-couronne": Crown,
};
// One groove seen from the front, `y` from -1 to 1. The waves ride on it.
function groove(y, wave, flip = 1) {
  const half = Math.sqrt(1 - y * y) * 50,
    at = (t) => [50 + half * Math.sin(t), 50 - 50 * y + 7 * Math.cos(t) + (wave ? flip * 4 * Math.sin(9 * t) : 0)];
  return "M" + Array.from({ length: 49 }, (_, i) => at(((i - 24) / 24) * (Math.PI / 2)).map((n) => n.toFixed(1)).join(" ")).join("L");
}
// A boule drawn flat, with what is engraved on it. It stands for the real one where that one does not exist yet.
export function FlatBoule({ look, name }) {
  const { boules, motif, encre, stries } = look,
    { flat } = skins[boules],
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
        {Mark && <Mark x="33" y="36" width="34" height="34" color={ink} strokeWidth="2.6" />}
        {motif === "motif-nom" && (
          <text x="50" y="60" fill={ink} textLength={name.length > 6 ? 72 : undefined} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
        )}
      </svg>
    </span>
  );
}
export function Progress({ goal }) {
  return (
    <div className="skingoal">
      <p><Lock size={15} />{goal.text}</p>
      <div>
        <span className="xpbar"><i style={{ width: 100 * goal.share + "%" }} /></span>
        <b>{goal.now.toLocaleString("fr-FR")}/{goal.n.toLocaleString("fr-FR")}</b>
      </div>
    </div>
  );
}
// The menu of what one wears: a tab for each part, what is touched on the stage, everything below. A closed one can
// be touched too, to see it and what it asks. `stage` draws the chosen one, `small` its picture in the grid.
export function Wardrobe({ tabs, list, worn, numbers, kept, choose, stage, small, children }) {
  const [tab, setTab] = useState(tabs[0][0]),
    [seen, setSeen] = useState(null);
  const items = list(tab),
    item = items.find((s) => s.id === (seen ?? worn[tab])) ?? items[0],
    mine = isOwned(item, numbers, kept),
    owned = items.filter((s) => isOwned(s, numbers, kept)).length;
  return (
    <div className="wardrobe">
      <div className="skinstage">
        {stage(item)}
        <div className="skincard" aria-live="polite">
          <h3>{item.name}</h3>
          {item.note && <p className="joke">{item.note}</p>}
          {!mine ? (
            <Progress goal={goalOf(item, numbers)} />
          ) : (
            <button className="btn gold compact" disabled={worn[tab] === item.id} onClick={() => choose(tab, item.id)}>
              {worn[tab] === item.id ? <><Check />C’est mis</> : "Mettre"}
            </button>
          )}
        </div>
      </div>
      {tabs.length > 1 && (
        <div className="skintabs" role="group" aria-label="Quoi changer">
          {tabs.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setSeen(null); }}>{name}</button>
          ))}
        </div>
      )}
      <p className="skincount">{owned} sur {items.length}</p>
      <div className="skingrid" role="group" aria-label={tabs.find(([id]) => id === tab)[1]}>
        {items.map((s) => {
          const open = isOwned(s, numbers, kept),
            goal = open ? null : goalOf(s, numbers);
          return (
            <button
              key={s.id}
              type="button"
              className={(item.id === s.id ? "on " : "") + (open ? "" : "shut")}
              aria-pressed={item.id === s.id}
              aria-label={open ? s.name : `${s.name}, à débloquer : ${goal.text}`}
              onClick={() => setSeen(s.id)}
            >
              {small(s)}
              {worn[tab] === s.id && <Check className="worn" />}
              {goal && <small>{goal.tag}</small>}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}

const bare = { motif: "motif-aucun", encre: "encre-creux", stries: "stries-lisse" };
export function BouleSkins({ collection, rond, chooseRing, name, apply, later }) {
  // Trial of what is not drawn in the game yet: localStorage "pc-bientot" to true.
  const [all] = useState(() => localStorage.getItem("pc-bientot") === "true"),
    [trial, setTrial] = useState(bare);
  const { numbers, kept } = collection.earned(),
    worn = { ...trial, boules: trial.boules ?? collection.set, rond },
    engraved = Object.entries(bare).some(([slot, id]) => worn[slot] !== id);
  const lookOf = (s) => ({ ...worn, ...(s.slot !== "rond" && { [s.slot]: s.id }) });
  // An engraving needs an ink that shows, a colour something to colour.
  const shown = (s) => {
    const look = lookOf(s);
    if (s.slot === "encre" && look.motif === bare.motif && look.stries === bare.stries) look.motif = "motif-etoile";
    return look;
  };
  return (
    <Wardrobe
      tabs={slots.filter(([slot]) => inSlot(slot, all).length)}
      list={(slot) => inSlot(slot, all)}
      worn={worn}
      numbers={numbers}
      kept={kept}
      choose={(slot, id) => {
        if (slot === "rond") return chooseRing(id);
        if (slot !== "boules" || skins[id].soon) return setTrial({ ...trial, [slot]: id });
        setTrial({ ...trial, boules: undefined });
        collection.choose(id);
        apply(id);
      }}
      stage={(s) =>
        s.slot === "rond" ? (
          <span className="stagering"><Ring id={s.id} /></span>
        ) : s.slot === "boules" && !s.soon && !engraved ? (
          <Showcase set={s.id} name={name} />
        ) : (
          <FlatBoule look={shown(s)} name={name || "Marcel"} />
        )
      }
      small={(s) =>
        s.slot === "rond" ? <Ring id={s.id} /> : <FlatBoule look={s.slot === "boules" ? { ...bare, boules: s.id } : shown(s)} name={name || "Marcel"} />
      }
    >
      {later && <p className="skinlater">En ligne, tu les auras à la prochaine partie.</p>}
      <details>
        <summary>Comment progresser ?</summary>
        <p>
          Chaque boule jouée rapporte {gains.boule} point d’expérience, une victoire {gains.win[13]} ({gains.win[7]} en
          partie courte), un carreau {gains.calls.carreau}, un biberon {gains.calls.biberon}, les autres beaux coups{" "}
          {gains.calls.palet}. Le défi du jour et les campagnes comptent aussi. Il faut finir la partie.
        </p>
        <ol>
          {levels.map((l) => (
            <li key={l.n} className={l.n === numbers.level ? "here" : ""}>
              <span>{l.name}</span>
              <small>{l.from.toLocaleString("fr-FR")}</small>
            </li>
          ))}
        </ol>
        <p>Tout change seulement d’aspect : rien ne fait mieux jouer.</p>
      </details>
    </Wardrobe>
  );
}

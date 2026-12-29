"use client";
import { useRef, useState } from "react";
import { Anchor, Check, Crown, Fish, Grape, Heart, Lock, Star, Sun, Target, Zap } from "lucide-react";
import { gestures } from "../lib/gesture-profiles.mjs";
import { goalOf, inSlot, isOwned, skins, slots } from "../lib/skins.mjs";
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
const bare = { motif: "motif-aucun", encre: "encre-creux", stries: "stries-lisse" };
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
export function Progress({ goal }) {
  return (
    <div className="skingoal">
      <p><Lock size={15} />{goal.text}</p>
      <div>
        <span className="xpbar"><i style={{ width: 100 * goal.share + "%", "--from": 0 }} /></span>
        <b>{goal.now.toLocaleString("fr-FR")}/{goal.n.toLocaleString("fr-FR")}</b>
      </div>
    </div>
  );
}
// The two gestures side by side, both moving: what is touched is chosen.
function GesturePick({ value, choose }) {
  return (
    <div className="gesturepick" role="group" aria-label="Style de tir">
      {gestures.map(({ id, name, note, film }) => (
        <button key={film} type="button" aria-pressed={value === id} onClick={() => choose(id)}>
          <Film name={film} />
          <b>{name}</b>
          <small>{note}</small>
          {value === id && <Check className="worn" />}
        </button>
      ))}
    </div>
  );
}
// Still for those who asked their device for less motion, or where the film cannot start.
function Film({ name }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    poster = `/gestes/${name}.webp`;
  return still ? (
    <img src={poster} width="480" height="600" alt="" />
  ) : (
    <video src={`/gestes/${name}.mp4`} poster={poster} width="480" height="600" autoPlay loop muted playsInline disablePictureInPicture aria-hidden="true" />
  );
}
// The menu of what one wears. A tab for each part, with what is worn there; then what is touched, large, and everything
// there is. Something owned is put on as soon as it is touched. A closed one shows what it asks, and nothing changes.
// `tabs`: [slot, name, page], where `page` stands for the stage and the grid. `stage` draws the chosen one, `small` its
// picture in the tabs and the grid.
export function Wardrobe({ tabs, start, list, worn, numbers, kept, choose, stage, small, children }) {
  const [tab, setTab] = useState(tabs.some(([id]) => id === start) ? start : tabs[0][0]),
    [seen, setSeen] = useState(null);
  const [, title, page] = tabs.find(([id]) => id === tab);
  return (
    <div className="wardrobe">
      <div className="skintabs" role="group" aria-label="Quoi changer">
        {tabs.map(([id, name, , picture]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setSeen(null); }}>
            <span className="skinpic">{picture ?? small(list(id).find((s) => s.id === worn[id]) ?? list(id)[0])}</span>
            {name}
          </button>
        ))}
      </div>
      {page ?? <Shelf {...{ items: list(tab), title, worn: worn[tab], seen, numbers, kept, stage, small }} touch={(item, mine) => {
        setSeen(mine ? null : item.id);
        if (mine && worn[tab] !== item.id) choose(tab, item.id);
      }} />}
      {children}
    </div>
  );
}
function Shelf({ items, title, worn, seen, numbers, kept, stage, small, touch }) {
  const item = items.find((s) => s.id === (seen ?? worn)) ?? items[0],
    isMine = (s) => isOwned(s, numbers, kept),
    rows = [["À toi", items.filter(isMine)], ["À gagner", items.filter((s) => !isMine(s))]];
  // What a closed one asks is told on the stage, which may have been scrolled away.
  const top = useRef(null);
  return (
    <>
      <div className="skinstage" ref={top}>
        {stage(item)}
        <div className="skincard" aria-live="polite">
          <h3>{item.name}</h3>
          {item.note && <p className="joke">{item.note}</p>}
          {!isMine(item) && <Progress goal={goalOf(item, numbers)} />}
        </div>
      </div>
      {rows.map(([name, some]) => some.length > 0 && (
        <section key={name} className="skinrow">
          <h3>{name}</h3>
          <div className="skingrid" role="group" aria-label={`${title}, ${name.toLowerCase()}`}>
            {some.map((s) => {
              const goal = isMine(s) ? null : goalOf(s, numbers);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={(item.id === s.id ? "on " : "") + (goal ? "shut" : "")}
                  aria-pressed={goal ? undefined : worn === s.id}
                  aria-label={goal ? `${s.name}, à débloquer : ${goal.text}` : s.name}
                  onClick={() => {
                    touch(s, !goal);
                    if (goal) top.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
                  }}
                >
                  {small(s)}
                  {worn === s.id && <Check className="worn" />}
                  {goal && <small>{goal.tag}</small>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

export function BouleSkins({ collection, rond, chooseRing, but, chooseJacket, maillot, chooseShirt, sac, chooseBag, gesture, chooseGesture, start, perso, name, later }) {
  // Trial of what is not drawn in the game yet: localStorage "pc-bientot" to true.
  const [all] = useState(() => localStorage.getItem("pc-bientot") === "true"),
    [trial, setTrial] = useState(bare);
  const { numbers, kept } = collection.earned(),
    worn = { ...trial, boules: trial.boules ?? collection.set, rond, but, maillot, sac },
    engraved = Object.entries(bare).some(([slot, id]) => worn[slot] !== id);
  const lookOf = (s) => ({ ...worn, ...(s.slot in bare || s.slot === "boules" ? { [s.slot]: s.id } : {}) });
  // An engraving needs an ink that shows, a colour something to colour.
  const shown = (s) => {
    const look = lookOf(s);
    if (s.slot === "encre" && look.motif === bare.motif && look.stries === bare.stries) look.motif = "motif-etoile";
    return look;
  };
  return (
    <Wardrobe
      tabs={[
        ["geste", "Tir", <GesturePick key="geste" value={gesture} choose={chooseGesture} />, <img key="film" src={`/gestes/${gestures.find((x) => x.id === gesture).film}.webp`} alt="" />],
        ...slots.filter(([slot]) => inSlot(slot, all).length),
      ]}
      start={start}
      list={(slot) => inSlot(slot, all)}
      worn={worn}
      numbers={numbers}
      kept={kept}
      choose={(slot, id) => {
        if (slot === "rond") return chooseRing(id);
        if (slot === "but") return chooseJacket(id);
        if (slot === "maillot") return chooseShirt(id);
        if (slot === "sac") return chooseBag(id);
        if (slot !== "boules" || skins[id].soon) return setTrial({ ...trial, [slot]: id });
        setTrial({ ...trial, boules: undefined });
        collection.choose(id);
      }}
      stage={(s) =>
        s.slot === "rond" ? (
          <span className="stagering"><Ring id={s.id} /></span>
        ) : s.slot === "but" ? (
          <Jacket id={s.id} />
        ) : s.slot === "maillot" ? (
          <ShirtBack id={s.id} name={name || "Marcel"} />
        ) : s.slot === "sac" ? (
          <Bag id={s.id} />
        ) : s.slot === "boules" && !s.soon && !engraved ? (
          <Showcase set={s.id} name={name} />
        ) : (
          <FlatBoule look={shown(s)} name={name || "Marcel"} />
        )
      }
      small={(s) =>
        s.slot === "rond" ? <Ring id={s.id} /> : s.slot === "but" ? <Jacket id={s.id} /> : s.slot === "maillot" ? <ShirtBack id={s.id} name={name || "Marcel"} /> : s.slot === "sac" ? <Bag id={s.id} /> : <FlatBoule look={s.slot === "boules" ? { ...bare, boules: s.id } : shown(s)} name={name || "Marcel"} />
      }
    >
      {later && <p className="skinlater">En ligne, tes objets changent à la prochaine partie.</p>}
      {perso && <button type="button" className="btn cream" onClick={perso}>Son corps et ses vêtements</button>}
    </Wardrobe>
  );
}

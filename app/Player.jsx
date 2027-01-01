"use client";
import { placements } from "../lib/sponsors.mjs";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, Check, Dices, Lock, LayoutGrid, Pencil, PersonStanding, Shirt, SlidersHorizontal, Smile, Sparkles, Store, Tags, Undo2, X } from "lucide-react";
import { ageOf, drawnFor, gaugeOf, lettersOf, noms, partiesOf, places, setsOf, workOf } from "../lib/atelier.mjs";
import { kits } from "../lib/physics.mjs";
import { gestures, handOf, libres, mains, manyOf, pointings, wordOf } from "../lib/gesture-profiles.mjs";
import { keyOf, portraitOf } from "../lib/portrait.mjs";
import { anyLook, dials, clearedFor, plainFor, dialsIn, eyesOf, goalFor, groups, groupsIn as allGroupsIn, has, hides, lookOf, offered, optionsIn as allOptionsIn, shortLook, tabs } from "../lib/perso.mjs";
import { wayShown, waysOf } from "../lib/garde-robe.mjs";
import { bottoms } from "../lib/garde-robe-bas.mjs";
import { shoes, socks, tinted } from "../lib/garde-robe-pieds.mjs";
import { glasses, hats, tintedHead, turns as turnsRound } from "../lib/garde-robe-tete.mjs";
import { aislesOf, sorted } from "../lib/rayons.mjs";
import { entrances, quipOf, steps } from "../lib/quips.mjs";
import { hasLip, ownLip } from "../lib/beards.mjs";
import { goalOf, inSlot, isOwned, skins, slots } from "../lib/skins.mjs";
import { tellSouvenir } from "../lib/souvenirs.mjs";
import { shirts } from "../lib/shirts.mjs";
import { fx } from "../lib/sound.mjs";
import { Bench } from "./Bench";
import { Head, OptionIcon } from "./PersoIcons";
import { Large, Small } from "./Skins";

// A boule and the jack, an arm that throws: no icon of the set says it.
const Balls = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="9.5" cy="12.5" r="7.500" />
    <path d="M3.600 9.500C7 11.500 12 11.500 15.400 9.500M3.600 15.500C7 13.500 12 13.500 15.400 15.500" />
    <circle cx="19.500" cy="18" r="2.500" fill="currentColor" stroke="none" />
  </svg>
);
const Throw = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="4.500" r="2.300" />
    <path d="M9 9.500V15L6 21.500M9 15L12.500 21.500M9 10L14.500 8.500M9 10L4 13" />
    <circle cx="19" cy="6" r="2.300" fill="currentColor" stroke="none" />
  </svg>
);
// A head of hair, seen from the side of the comb.
const Hair = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.500 13V14C5.500 18.500 8.500 21.500 12 21.500C15.500 21.500 18.500 18.500 18.500 14V13" />
    <path fill="currentColor" d="M4.500 13C2.500 6 7 2.500 12.500 2.500C18 2.500 21.500 6.500 19.500 13C18.500 11.500 18 10.500 17.500 9C14 10 9.500 9.500 7.500 8C6.500 10 5.500 11.500 4.500 13Z" />
  </svg>
);
const icons = { corps: PersonStanding, visage: Smile, tete: Hair, tenue: Shirt, sponsors: BadgeCheck, jeu: Balls, geste: Throw },
  team = "#1274d4",
  // Only what changes something in 3D.
  optionsIn = (group) => allOptionsIn(group, offered),
  slotNames = { ...Object.fromEntries(slots), boules: "Matière", maillot: "Maillot", geste: "Style de tir", pointage: "Style de pointage", main: "Main", libre: "Main libre" },
  // The rows where he shows a throw.
  throws = { geste: gestures, pointage: pointings, main: mains, libre: libres },
  // The hand he plays with is said in the name and the note of a style, and its picture is turned over.
  handed = { left: "gauche", right: "droite" },
  // The rows of the workshop (lib/atelier.mjs), and the side of the boule each one is about: see `facing` in lib/gravure.js.
  bench = { boules: null, stries: 5, poincon: 1, nom: 0, repere: 4 },
  isThing = (row) => Object.hasOwn(slotNames, row),
  nameOf = (row) => slotNames[row] ?? (Object.hasOwn(placements, row) ? `Sponsor ${placements[row].toLowerCase()}` : groups[row].name);
// The steps and their rows: the groups of the character (lib/perso.mjs), and the slots of what goes with them (lib/skins.mjs).
// `all`: what is not drawn in the game yet too.
function menuOf(all) {
  const rows = (id) => allGroupsIn(id, offered),
    [top, way, ...clothes] = rows("tenue");
  return [
    ["corps", rows("corps")],
    ["visage", rows("visage")],
    ["tete", rows("tete")],
    ["tenue", [top, way, ...clothes]],
    ["sponsors", ["maillot", ...rows("sponsors")]],
    ["jeu", slots.map(([slot]) => slot).filter((slot) => slot !== "maillot" && slot !== "creux" && inSlot(slot, all).length)],
    ["geste", ["geste", "pointage", "main", "libre", ...rows("geste")]],
  ];
}

// The player as in the game, dressed again with each choice. `look`: tried options included. `row`: what is being changed,
// to look closer at it. Their last portrait, or the outline, holds the place until they are there, or where 3D does not work. `children`: what is
// shown large beside them, or in their place when `alone`. `spin`: one more each time they turn round, to show off.
// `mine`, `worn`: who they are and what they hold once the screen is closed, for the portrait that holds the place next time.
function Stage({ mine, worn, look, off, row, gear, name, called, style, point = null, spin, alone, children }) {
  const canvas = useRef(null),
    mirror = useRef(null),
    [state, setState] = useState("wait"),
    // One more each time the device took its graphics chip back, in the background for instance.
    [life, setLife] = useState(0),
    // The side asked for, for this row only.
    [side, setSide] = useState({}),
    // A new haircut or another body is on its way.
    [changing, setChanging] = useState(false),
    // As they were left, from head to toe (lib/portrait.mjs).
    [portrait] = useState(() => (row === "base" ? portraitOf(keyOf(mine, called, worn)) : null)),
    pictured = portrait && !life && state !== "none";
  const view = side.row === row ? side.view : "auto",
    setView = (next) => setSide({ row, view: next }),
    shoe = row === "pieds" && look.pieds === "bouliste",
    { set, ring } = gear,
    behind = view === "back" || (view === "auto" && ["maillot", "nomdos", "numero", "role", "dossard"].includes(row)),
    turns = ["base", "carrure", "reglage", "taille", "bronzage", "haut", "porthaut", "maillot", "bas", "ceinture", "nomdos", "numero", "role", "ecusson", "poitrail", "dossard", "manches"].includes(row);
  useEffect(() => {
    let gone = false;
    import("../lib/mirror.js")
      .then(({ createMirror }) => {
        if (gone) return;
        mirror.current = createMirror(canvas.current, {
          set,
          ring,
          calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
          ready: () => setState("there"),
          changing: setChanging,
          failed(again) {
            setState(again && life < 3 ? "wait" : "none");
            if (again) setLife(life + 1);
          },
        });
        setState("loaded");
      })
      .catch(() => !gone && setState("none"));
    return () => {
      gone = true;
      mirror.current?.dispose();
      mirror.current = null;
    };
  }, [life]);
  useEffect(() => mirror.current?.keep(mine, called, { set: worn.set, ring: worn.ring }), [state, mine, called, worn.set, worn.ring]);
  useEffect(() => mirror.current?.show(look, row, view, { set, ring }, name, style, point, called), [state, look, row, view, set, ring, name, style, point, called]);
  useEffect(() => {
    if (spin) mirror.current?.spin();
  }, [spin]);
  return (
    <div className={"persostage " + state + (alone ? " alone" : "")}>
      {pictured ? <img src={portrait} alt="" /> : <svg viewBox="0 0 200 330" aria-hidden="true">
        <path
          className="shape"
          d="M100 12C119 12 127 27 125 44C124 57 117 66 113 71L114 80C133 84 146 90 150 108L159 170C160 180 147 182 145 173L135 124L133 184L128 292C128 302 107 302 107 292L101 200L99 200L93 292C93 302 72 302 72 292L67 184L65 124L55 173C53 182 40 180 41 170L50 108C54 90 67 84 86 80L87 71C83 66 76 57 75 44C73 27 81 12 100 12Z"
        />
      </svg>}
      {state !== "none" && <canvas key={life} ref={canvas} role="img" aria-label="Ton joueur" />}
      {changing && !alone && state === "there" && <p className="changing" role="status">En cabine…</p>}
      {!changing && !alone && off.length > 0 && state === "there" && <p className="cleared">Sans {off.join(" ni ")}</p>}
      {children && <div key={alone ? "bench" : row} className="persothing">{children}</div>}
      {state === "there" && !alone && (turns || shoe) && (
        <div className="angles">
          {turns && <button type="button" onClick={() => setView(behind ? "front" : "back")}>{behind ? "Voir de face" : "Voir de dos"}</button>}
          {shoe && <button type="button" onClick={() => setView(view === "left" ? "right" : "left")}>{view === "left" ? "Pied droit" : "Pied gauche"}</button>}
        </div>
      )}
    </div>
  );
}

const Dots = ({ to, value, look, pick }) => !groups[to].colours ? (
  <div className="persowords" role="group" aria-label="Endroit">
    {optionsIn(to).map(([id, o]) => (
      <button key={id} type="button" aria-pressed={value === id} onClick={() => pick(id)}>{o.name}</button>
    ))}
  </div>
) : (
  <div className="persodots" role="group" aria-label="Couleur">
    {optionsIn(to).map(([id, o]) => (
      <button key={id} type="button" aria-label={o.name} title={o.name} aria-pressed={value === id} style={{ "--dot": to === "regard" ? `linear-gradient(90deg, ${eyesOf(id)[1]} 50%, ${eyesOf(id)[0]} 0)` : o.color ?? groups.poils.options[look.poils].color }} onClick={() => pick(id)}>
        <i>{!o.color && "="}</i>
      </button>
    ))}
  </div>
);

// The hollow of the letters, under the rows where there are some.
const Hollows = ({ value, tried, facts, pick }) => (
  <div className="persowords" role="group" aria-label="Couleur des lettres">
    {inSlot("creux").map((item) => {
      const shut = !isOwned(item, facts.numbers, facts.kept);
      return (
        <button key={item.id} type="button" className={"hollow" + (tried === item.key ? " tried" : "")} aria-label={shut ? `${item.name}, à débloquer. ${goalOf(item, facts.numbers).text}` : item.name} aria-pressed={value === item.key} onClick={() => pick(item, shut)}>
          <i style={{ background: places.creux[item.key].ink ?? places.creux[item.key].dot }} />
          {item.name}
          {shut && <Lock />}
        </button>
      );
    })}
  </div>
);

// How far the set on the bench has come, and the cloth, once it was played with. The marks stay, only the shine comes back.
const Wear = ({ games, clean, gram, wipe }) => (
  <div className="wear">
    <p>
      <b>{ageOf(games)}</b>
      <small>{gram} g · {games.toLocaleString("fr-FR")} partie{games > 1 ? "s" : ""}</small>
      <span className="xpbar"><i style={{ width: 100 * gaugeOf(games) + "%" }} /></span>
    </p>
    <button type="button" disabled={clean} onClick={wipe}>
      <Sparkles />
      {clean ? "Elle brille" : "Passer au chiffon"}
    </button>
  </div>
);

// The finer settings of a row, in place of its tiles. The middle is what was chosen.
const Dials = ({ row, look, set }) => (
  <div className="persodials">
    {dialsIn(row).map((id) => {
      const { name, ends, least = -10 } = dials[id],
        value = look[id] ?? 0;
      return (
        <div key={id}>
          <small>{ends[0]}</small>
          <b>{name}</b>
          <small>{ends[1]}</small>
          <input
            type="range" aria-label={name} min={least} max="10" step="1" value={value}
            aria-valuetext={value ? `${value > 0 ? ends[1] : ends[0]}, ${Math.abs(value)} sur 10` : "Au milieu"}
            style={{ "--at": `${((value - least) / (10 - least)) * 100}%`, "--zero": `${(-least / (10 - least)) * 100}%` }}
            onChange={(e) => set(id, Number(e.target.value))}
          />
        </div>
      );
    })}
  </div>
);

// « Mon joueur »: everything that is seen of the player, on one screen, in seven steps that open in any order, then their
// entrance. One row of choices at a time, and the player above, changed at once. What is theirs is put on and kept as soon as it is touched. Something still to win is
// only tried on. `look`: as kept on the device. `facts`: what the player did and won, see `has` in lib/perso.mjs. `worn`:
// the id worn in each slot of lib/skins.mjs, `wear` changes it. `workshop`: the choices
// of the workshop, `engrave` changes them. `sets`: the games played with each triplette, `wipe` makes one shine again. `start`: the row it opens at.
export function Player({ look: kept, facts, souvenir, name, worn, wear, workshop, engrave, sets, wipe, gesture, chooseGesture, pointing, choosePointing, start, later, keep, close }) {
  // Trial of what is not drawn in the game yet: localStorage "pc-bientot" to true.
  const [all] = useState(() => localStorage.getItem("pc-bientot") === "true"),
    [menu] = useState(() => menuOf(all)),
    [trial, setTrial] = useState(null),
    [look, setLook] = useState(() => lookOf(kept, facts)),
    [row, setRow] = useState(() => (menu.some(([, rows]) => rows.includes(start)) ? start : menu[0][1][0])),
    // What is tried on and not won yet, in this row.
    [tried, setTried] = useState(null),
    [hollow, setHollow] = useState(null),
    // The weight on the bench, or null for the one most played with.
    [heavy, setHeavy] = useState(null),
    // Who they were before the dice.
    [before, setBefore] = useState(null),
    [seen, setSeen] = useState([]),
    // The finer settings of the row are open.
    [fine, setFine] = useState(false),
    // The aisle of a long row that is open (lib/rayons.mjs), and whether the aisles are shown in place of the tiles.
    [aisle, setAisle] = useState("tout"),
    [browsing, setBrowsing] = useState(false),
    [spin, setSpin] = useState(0),
    // The entrance: what is said of them, or null.
    [entrance, setEntrance] = useState(null),
    // Who goes by while the dice roll.
    [stranger, setStranger] = useState(null),
    rolling = useRef(0),
    // The character as last kept from here.
    told = useRef(kept);
  const list = useRef(null),
    chips = useRef(null),
    title = name || "Marcel";
  const at = menu.findIndex(([, some]) => some.includes(row)),
    // Which way a cap is worn is only asked of a cap, and a top that can only fall has no ways either.
    [tab, whole] = menu[at],
    rows = whole.filter((id) => id === row || !((id === "port" && !turnsRound(look.chapeau)) || (id === "meche" && look.coupe === "chauve") || (id === "porthaut" && waysOf(look.haut).length < 2))),
    next = menu[at + 1],
    thing = isThing(row),
    dialled = !thing && dialsIn(row).length > 0;
  useEffect(() => {
    function key(e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      close();
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [close]);
  useEffect(() => () => clearInterval(rolling.current), []);
  // The account answered while this screen is open: the next choice starts from its character, not from the one it replaces.
  useEffect(() => {
    if (kept === told.current) return;
    told.current = kept;
    setLook(lookOf(kept, facts));
  }, [kept]);
  useEffect(() => {
    chips.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [row, entrance]);
  // A long list opens on what is worn.
  useEffect(() => {
    const box = list.current,
      own = box?.querySelector("[aria-pressed=true]");
    if (!box) return;
    // Never `scrollTo` here: recent browsers answer with a promise, and React would take it for a function to clean up.
    if (!own) {
      box.scrollTop = 0;
      return;
    }
    const a = box.getBoundingClientRect(),
      b = own.getBoundingClientRect();
    box.scrollTop += b.top - a.top - (a.height - b.height) / 2;
  }, [row, entrance, fine, aisle, browsing]);

  // Every row gives the same tiles: { id, name, note, icon, goal }. `goal`: what it still asks, null once it is theirs.
  const owns = (item) => isOwned(item, facts.numbers, facts.kept),
    // What is engraved now, one key per place. What is no longer theirs is left out, as in a game.
    work = Object.fromEntries(Object.entries(places).map(([slot, list]) => {
      const key = workshop[slot];
      return [slot, Object.hasOwn(list, key ?? "") && owns(skins[`${slot}-${key}`]) ? key : Object.keys(list)[0]];
    })),
    cut = Object.hasOwn(places, row),
    drawn = stranger ?? look,
    hands = manyOf(gesture);
  let tiles, own;
  if (throws[row]) {
    own = row === "pointage" ? pointing : hands[row === "geste" ? "style" : row];
    tiles = throws[row].map(({ id, name, note, film }) => {
      // Those of the hands show the style he has.
      const word = row === "geste" ? id : hands.style,
        picture = film ?? (row === "libre" ? `libre${id && "-" + id}` : throws.geste.find((one) => one.id === hands.style).film),
        filmed = row === "geste" || row === "main" ? handOf(word) : "right",
        shows = row === "main" && id ? handOf(wordOf({ style: word, main: id })) : handOf(wordOf({ ...hands, style: word, ...(row === "main" && { main: "" }) }));
      return {
        id, goal: null,
        name: row === "geste" && id === "aerien" && shows === "right" ? "L’aérien" : name,
        note: row === "geste" ? note.replace(/main (droite|gauche)/, `main ${handed[shows]}`) : note,
        icon: <img src={`/gestes/${picture}.webp`} className={shows === filmed ? "" : "turned"} width="480" height="600" alt="" />,
      };
    });
  } else if (thing) {
    own = cut ? `${row}-${work[row]}` : row === "boules" ? (trial ?? worn.boules) : worn[row];
    tiles = inSlot(row, all).map((item) => ({
      id: item.id, name: item.name, note: quipOf(row, item.id) || item.note, item,
      goal: owns(item) ? null : goalOf(item, facts.numbers),
      icon: <Small item={item} name={title} />,
    }));
  } else {
    // Something without a model yet, from a draw or an older menu, looks like the first option.
    own = hides(row, drawn[row], offered) ? groups[row].first : drawn[row];
    const plain = plainFor(row, drawn);
    if (row === "porthaut") own = wayShown(drawn.haut, own);
    // A shaved lip only shows under a beard, and the cord of the glasses holds glasses.
    tiles = optionsIn(row).filter(([id]) => row !== "porthaut" || waysOf(drawn.haut).includes(id)).filter(([id]) => own === id || !((row === "moustache" && id === "aucune" && !hasLip(drawn.barbe)) || (id === "cordon" && drawn.lunettes === "aucune"))).map(([id, o]) => ({
      id, name: row === "moustache" && id === "avec" && !hasLip(drawn.barbe) ? "Sans moustache" : o.name, note: quipOf(row, id),
      goal: has(row, id, facts) && o.how?.kind !== "shop" ? null : goalFor(row, id, facts),
      icon: groups[row].colours ? <Head look={{ ...plain, [row]: id }} bare /> : <OptionIcon group={row} id={id} look={plain} team={team} />,
    }));
  }
  tiles = sorted(tiles);
  const some = aislesOf(row, tiles),
    open = some.find((one) => one.id === aisle) ?? some[0],
    listed = open?.tiles ?? tiles,
    shown = tiles.find((t) => t.id === (tried ?? own)) ?? tiles[0],
    // Where and how it was won, when the device knows.
    won = throws[row] ? null : tellSouvenir(souvenir?.(thing ? shown.id : `${row}:${shown.id}`)),
    // The boule on the bench: what is tried on, on top of what is theirs.
    benched = !entrance && Object.hasOwn(bench, row),
    ink = hollow ?? work.creux,
    on = cut ? { ...work, creux: ink, [row]: shown.item.key } : work,
    // The set on the bench: one of theirs wears the games it played.
    boules = row === "boules" ? shown.id : worn.boules,
    played = row === "boules" && shown.goal ? [0, 0, 0] : [0, 1, 2].map((k) => setsOf(sets)[`${boules}-${k}`]?.[0] ?? 0),
    kit = heavy !== null && played[heavy] ? heavy : played.some(Boolean) ? played.indexOf(Math.max(...played)) : 1,
    letters = row === "nom" && !entrance ? noms[on.nom].most : 0,
    field = on.nom === "initiales" ? "initiales" : "surnom",
    // A hollow still to win says what it asks, like a tile.
    weighed = row === "boules" && played.filter(Boolean).length > 1,
    asks = hollow ? skins[`creux-${hollow}`] : null,
    said = asks ? { name: asks.name, goal: goalOf(asks, facts.numbers) } : shown,
    tint = thing || (row === "moustache" && !ownLip(drawn)) || (["poignet", "boucle"].includes(row) && shown.id === groups[row].none) || (row === "pieds" && (shown.id === "bouliste" || (shoes[shown.id] && !tinted(shoes[shown.id])))) || (row === "chaussettes" && (shown.id === "basses" || (socks[shown.id] && !tinted(socks[shown.id])))) || (row === "bas" && bottoms[shown.id] && bottoms[shown.id].fond !== "choix") || (row === "chapeau" && hats[shown.id] && !tintedHead(hats[shown.id])) || (row === "lunettes" && glasses[shown.id] && !tintedHead(glasses[shown.id])) ? null : groups[row].tint,
    dressed = useMemo(() => (tried && !thing ? { ...look, [row]: tried } : look), [look, tried, row, thing]),
    // Without what would hide the choice, until the next row.
    cleared = useMemo(() => (entrance ? { look: dressed, off: [] } : clearedFor(row, dressed)), [dressed, row, entrance]),
    shirt = row === "maillot" ? shown.id : worn.maillot;

  function go(to) {
    if (!rows.includes(to)) setSeen([...new Set([...seen, tab])]);
    setEntrance(null);
    setRow(to);
    setTried(null);
    setHollow(null);
    setFine(false);
    setAisle("tout");
    setBrowsing(false);
  }
  function change(next) {
    setLook(next);
    keep((told.current = shortLook(next)));
  }
  function pick({ id, goal, item }) {
    clearInterval(rolling.current);
    setStranger(null);
    if (benched) fx("hit", { v: 1.2 });
    else fx("cloth", { near: 0.8 });
    setHollow(null);
    if (!throws[row] && !benched && (tried ?? own) !== id) setSpin(spin + 1);
    if (goal) return setTried(id);
    setTried(null);
    if (throws[row]) return row === "pointage" ? choosePointing(id) : chooseGesture(wordOf({ ...hands, [row === "geste" ? "style" : row]: id }));
    if (!thing) return change({ ...look, [row]: id });
    // Not in the game yet: only seen here.
    if (item.soon) return setTrial(id);
    if (row === "boules") setTrial(null);
    if (cut) return engrave({ [row]: item.key });
    if (own !== id) wear(row, id);
  }
  function pickHollow({ key }, shut) {
    fx("hit", { v: 1.2 });
    setHollow(shut ? key : null);
    if (!shut) engrave({ creux: key });
  }
  // The one who stays gets ready at once, while a few strangers go by on the tiles.
  function roll() {
    const same = Object.fromEntries(tabs.sponsors.groups.map((k) => [k, look[k]])),
      draw = () => ({ ...anyLook(facts, Math.random, offered), ...same });
    setTried(null);
    setBefore(before ?? look);
    setSpin(spin + 1);
    change(draw());
    clearInterval(rolling.current);
    let left = 5;
    rolling.current = setInterval(() => {
      fx("cloth", { near: 0.5 });
      if (--left) return setStranger(draw());
      clearInterval(rolling.current);
      setStranger(null);
    }, 150);
    setStranger(draw());
  }
  function present() {
    setSeen(menu.map(([id]) => id));
    setTried(null);
    setEntrance(entrances[Math.floor(Math.random() * entrances.length)]);
    fx("hit", { v: 6 });
  }
  return (
    <div className="perso" role="dialog" aria-modal="true" aria-label="Mon joueur">
      <header>
        <button className="round" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2 key={entrance ? "fin" : tab}>{entrance ? title : { pointage: "Et tu pointes comment ?", main: "Tu joues de quelle main ?", libre: "Et l’autre main ?", humeur: "Et tu fais quelle tête ?" }[row] ?? steps[tab].ask}</h2>
        {!entrance && (
          <button className="round dice" aria-label="Au hasard" title="Au hasard" onClick={roll}>
            <Dices key={spin} />
          </button>
        )}
        {before && !entrance && (
          <button className="round back" aria-label="Reprendre mon joueur d’avant" title="Reprendre mon joueur d’avant" onClick={() => { setTried(null); change(before); setBefore(null); }}>
            <Undo2 />
          </button>
        )}
      </header>
      <Stage
        mine={look}
        worn={{ set: worn.boules, ring: worn.rond }}
        look={cleared.look}
        off={cleared.off}
        row={entrance ? "fin" : fine && row === "carrure" ? "reglage" : row}
        spin={spin}
        gear={{ set: worn.boules, ring: row === "rond" ? shown.id : worn.rond }}
        name={shirts[shirt].named ? title : ""}
        called={title}
        style={entrance || throws[row] ? gesture : null}
        point={!entrance && row === "pointage" ? shown.id : null}
        alone={benched}
      >
        {benched ? (
          row === "boules" && shown.item.soon ? <Large item={shown.item} /> : (
            <>
              <Bench look={{ set: boules, kit, team: 0, no: 2, name: title, work: drawnFor({ ...workOf(on), ...(played[kit] && { parties: partiesOf(sets, boules) }) }, kit) }} face={bench[row]} />
              {row === "boules" && played[kit] > 0 && (
                <Wear games={played[kit]} clean={setsOf(sets)[`${boules}-${kit}`][1] === played[kit]} gram={kits[kit].gram} wipe={() => { fx("cloth", { near: 1 }); wipe(boules, kit); }} />
              )}
              {letters > 0 && (
                <input
                  key={field} type="text" className="letters" aria-label={field === "initiales" ? "Tes initiales" : "Ton nom gravé"} maxLength={letters} autoComplete="off" autoCapitalize="characters" spellCheck="false" enterKeyHint="done"
                  placeholder={title.slice(0, letters).trim()} defaultValue={workshop[field] ?? ""}
                  onChange={(e) => engrave({ [field]: lettersOf(e.target.value) })}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                />
              )}
            </>
          )
        ) : thing && !entrance && row !== "maillot" && !throws[row] && <Large item={shown.item} />}
      </Stage>
      {entrance ? (
        <section className="entrance">
          <div className="confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ "--x": `${(i * 61.8) % 100}%`, "--late": `${((i * 0.37) % 1) * 1.6}s` }} />)}</div>
          <p>{entrance}</p>
          <button type="button" className="btn gold" onClick={close}>
            <Check />
            En piste !
          </button>
          <button type="button" className="btn cream" onClick={() => go(menu[0][1][0])}>
            <Pencil />
            Retoucher
          </button>
        </section>
      ) : (
      <section className={(tint && !fine && !browsing) || row === "poincon" || row === "nom" || weighed ? "tinted" : ""}>
        <nav aria-label="Étapes">
          {menu.map(([id, [first]]) => {
            const Icon = icons[id];
            return (
              <button key={id} type="button" className={seen.includes(id) ? "seen" : ""} aria-pressed={tab === id} onClick={() => go(first)}>
                <i><Icon /></i>
                {steps[id].name}
              </button>
            );
          })}
        </nav>
        <div className="persochips" role="group" aria-label={steps[tab].name} ref={chips}>
          {rows.map((id) => (
            <button key={id} type="button" aria-pressed={row === id} onClick={() => go(id)}>
              {nameOf(id)}
            </button>
          ))}
        </div>
        <p className="personame" aria-live="polite">
          <b>{said.name}</b>
          {said.goal ? (
            <small>
              <Lock />
              {said.goal.text}
              {said.goal.n > 1 && ` · tu en es à ${said.goal.now.toLocaleString("fr-FR")}`}
            </small>
          ) : (
            !fine && shown.note && <small>{shown.note}</small>
          )}
          {!said.goal && won && <small className="memory">{won}</small>}
        </p>
        {some.length > 0 && (
          <button type="button" className={"persofine aisle" + (open.id === "tout" ? "" : " chosen")} aria-expanded={browsing} aria-label={browsing ? "Modèles" : `Rayons. ${open.name}`} onClick={() => { setTried(null); setFine(false); setBrowsing(!browsing); }}>
            {browsing ? <LayoutGrid /> : <Store />}
            {browsing ? "Modèles" : open.id === "tout" ? "Rayons" : open.name}
          </button>
        )}
        {dialled && (
          <button type="button" className="persofine" aria-pressed={fine} onClick={() => { setTried(null); setBrowsing(false); setFine(!fine); }}>
            {fine ? <LayoutGrid /> : <SlidersHorizontal />}
            {fine ? "Modèles" : "Régler"}
          </button>
        )}
        <div className="persolist" ref={list}>
          {browsing ? (
            <div className="persogrid aisles" role="group" aria-label="Rayons">
              {some.map((one) => (
                <button key={one.id} type="button" aria-label={`${one.name}, ${one.tiles.length}`} aria-pressed={open.id === one.id} onClick={() => { setAisle(one.id); setBrowsing(false); }}>
                  {one.id === "tout" ? <LayoutGrid /> : one.id === "moi" ? <Check /> : one.id === "marques" ? <Tags /> : tiles.find((t) => t.id === one.look)?.icon}
                  <span>{one.name} <i>{one.tiles.length}</i></span>
                </button>
              ))}
            </div>
          ) : fine && dialled ? <Dials row={row} look={drawn} set={(id, v) => change({ ...look, [id]: v })} /> : <div className={"persogrid " + (throws[row] ? "films" : listed.length < 4 ? "few" : listed.length === 5 && tint && !groups[tint].colours ? "five" : "")} role="group" aria-label={nameOf(row)}>
            {listed.map((t) => (
              <button
                key={t.id}
                type="button"
                className={(t.goal ? "shut " : "") + (tried === t.id ? "tried" : "")}
                aria-label={t.goal ? `${t.name}, à débloquer. ${t.goal.text}` : t.name}
                aria-pressed={own === t.id}
                onClick={() => pick(t)}
              >
                {t.icon}
                {t.goal && (
                  <small>
                    <Lock />
                    {t.goal.tag.replace("victoires", "vict.").replace("contrats", "contr.")}
                  </small>
                )}
              </button>
            ))}
          </div>}
        </div>
        {tint && !fine && !browsing && <Dots to={tint} value={drawn[tint]} look={drawn} pick={(id) => change({ ...look, [tint]: id })} />}
        {(row === "poincon" || row === "nom") && <Hollows value={work.creux} tried={hollow} facts={facts} pick={pickHollow} />}
        {weighed && (
          <div className="persowords weights" role="group" aria-label="Quelle triplette">
            {[2, 1, 0].filter((k) => played[k]).map((k) => (
              <button key={k} type="button" aria-pressed={kit === k} onClick={() => setHeavy(k)}>{kits[k].gram} g</button>
            ))}
          </div>
        )}
        {later && <p className="persolater">En ligne, ça change à la prochaine partie.</p>}
        <button type="button" className="btn gold" onClick={() => (next ? go(next[1][0]) : present())}>
          {next ? steps[next[0]].name : "Et voilà !"}
          <ArrowRight />
        </button>
      </section>
      )}
    </div>
  );
}

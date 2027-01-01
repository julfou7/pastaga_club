"use client";
import { formerly } from "../lib/formerly.mjs";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  earned,
  levelAt,
  progress,
  series,
  seriesOf,
  sum,
  xpOf,
} from "../lib/collection.mjs";
import { isAhead, isQuit, statsOf, withGame, withQuit } from "../lib/stats.mjs";
import { newsOf, unlocked } from "../lib/news.mjs";
import { isUsedMore, joinSets, partiesOf, places, setsOf, wiped, withSetGame, workOf } from "../lib/atelier.mjs";
import { usualBag } from "../lib/bags.mjs";
import { isOwned, isRicher, joinKept, keptOf, keptWith, nearest, numbersOf, skins, wornIn } from "../lib/skins.mjs";
import { wardrobe, wornLook } from "../lib/perso.mjs";
import { countStars, passedOf as centOf, starsOf } from "../lib/cent.mjs";
import { passedOf } from "../lib/campagne.mjs";
import { playedOf, situationsOf } from "../lib/defi.mjs";
import { contracts, isCounted, gain as contractGain, settle, slateOf, swap } from "../lib/contracts.mjs";
import { souvenirOf, souvenirsOf } from "../lib/souvenirs.mjs";
import { placements } from "../lib/sponsors.mjs";
import { Reached } from "./Slate";

const figure = (n) => n.toLocaleString("fr-FR");
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem("pc-" + key));
  } catch {
    return null;
  }
};
function write(key, value) {
  try {
    localStorage.setItem("pc-" + key, JSON.stringify(value));
  } catch {}
}
// Kept on the device: the experience, the figures, the games already counted, what the last one
// brought, and what the levels unlocked that was never played with (`fresh`).
const ledger = () => {
  const { xp, done, last, stats, fresh } = read("xp") ?? {};
  return {
    xp: xpOf(xp),
    stats: statsOf(stats),
    done: Array.isArray(done) ? done : [],
    last: last ?? null,
    fresh: Array.isArray(fresh) ? fresh : [],
  };
};
// Read from the device, where the campaigns write too. What was earned once is written down.
function merits() {
  const { xp, stats } = ledger(),
    numbers = numbersOf({
      xp,
      stats,
      campagne: passedOf(read("campagne")),
      cent: centOf(read("cent")),
      // Out of 200: one for each goal reached, one for each right choice.
      stars: centOf(read("cent")) + countStars(starsOf(read("cent-etoiles"))),
      defi: playedOf(read("defis")),
      situations: situationsOf(read("defis")),
      contrats: slateOf(read("contrats")).done,
    }),
    // Once: what was reached before the conditions of 30 December 2026 stays.
    old = read("rythme") ? keptOf(read("kept")) : formerly(numbers, keptOf(read("kept"))),
    kept = keptWith(old, numbers, [...Object.values(skins), ...Object.values(wardrobe)]);
  if (kept.length > keptOf(read("kept")).length) write("kept", kept);
  if (!read("rythme")) write("rythme", true);
  return { numbers, kept };
}
// Everything that can be won, from both lists.
const prizes = { ...skins, ...wardrobe };
// Ids already taken out of the bag, or won before there was one (`pc-vus`).
function unpacked(kept) {
  const list = read("vus");
  if (Array.isArray(list)) return keptOf(list);
  write("vus", kept);
  return kept;
}
// What waits in the bag. A gift has its own parcel (lib/gifts.mjs). A sponsor won for three places is one thing.
function haulOf({ kept }) {
  const seen = unpacked(kept),
    memories = souvenirsOf(read("souvenirs")),
    haul = [];
  for (const id of kept) {
    const item = prizes[id];
    if (!item || item.exclusive || item.soon || !item.how || seen.includes(id)) continue;
    const same = Object.hasOwn(placements, item.slot) && haul.find((one) => Object.hasOwn(placements, one.item.slot) && one.item.name === item.name);
    if (same) same.ids.push(id);
    else haul.push({ item, ids: [id], souvenir: memories[id] ?? null });
  }
  return haul;
}
const seriesWith = (id, facts, xp) => wornIn("boules", id, facts, seriesOf(null, xp));
const isWorkshop = (item) => !!item && (Object.hasOwn(places, item.slot) || (item.slot === "boules" && !item.exclusive && !!series[item.id]?.how));
// What the others see of their boules: what is engraved, out of what they won, and how much they played.
const boulesWith = (choice, facts, sets, set) => {
  const parties = partiesOf(sets, set),
    work = workWith(choice, facts);
  return parties ? { ...work, parties } : work;
};
const workWith = (choice, facts) => workOf(choice, (slot, key) => isOwned(skins[`${slot}-${key}`], facts.numbers, facts.kept));
export function useCollection() {
  const [book, setBook] = useState({ xp: 0, stats: statsOf(), done: [], last: null, fresh: [] }),
    [choice, setChoice] = useState(null),
    [workshop, setWorkshop] = useState({}),
    // The games played with each triplette: see `setsOf` in lib/atelier.mjs.
    [sets, setSets] = useState({}),
    [facts, setFacts] = useState({ numbers: numbersOf(), kept: [] });
  const known = useRef({ xp: 0, stats: statsOf(), kept: [], triplettes: {} });
  function show(next) {
    const now = merits();
    const worn = setsOf(read("triplettes"));
    known.current = { ...next, kept: now.kept, triplettes: worn };
    setSets(worn);
    setBook(next);
    setFacts(now);
  }
  function keep(next) {
    write("xp", next);
    show(next);
  }
  const level = levelAt(book.xp).n,
    set = seriesWith(choice, facts, book.xp);
  return {
    // What the player did, and the ids earned for good.
    earned: merits,
    has: (id) => isOwned(skins[id], facts.numbers, facts.kept),
    ring: (id) => wornIn("rond", id, facts, "corail"),
    jacket: (id) => wornIn("but", id, facts, "but-terrain"),
    shirt: (id) => wornIn("maillot", id, facts, "maillot-club"),
    bag: (id) => wornIn("sac", id, facts, usualBag),
    refresh: () => setFacts(merits()),
    known, // for the account, which reads it later
    total: book.xp,
    stats: book.stats,
    level,
    set,
    // The choices of the workshop, as kept on the device, and what they make of the boules.
    workshop,
    atelier: boulesWith(workshop, facts, sets, set),
    sets,
    // The shine comes back, the marks stay.
    wipe(id, kit) {
      write("triplettes", wiped(read("triplettes"), id, kit));
      show(ledger());
    },
    engrave(change) {
      const next = { ...workshop, ...change };
      setFacts(merits());
      setWorkshop(next);
      write("atelier", next);
      write("affaires-neuf", true);
    },
    // Called once the page is in the browser.
    load() {
      const { kept } = merits(),
        seen = unpacked(kept);
      // Once: what the workshop brought to those who had already done enough for it does not fill their bag for ten games.
      if (!read("etabli")) {
        write("vus", [...new Set([...seen, ...kept.filter((id) => isWorkshop(skins[id]))])]);
        write("etabli", true);
      }
      show(ledger());
      setChoice(read("boules"));
      setWorkshop(read("atelier") ?? {});
    },
    // What the other players see. Read from the device: an invitation is answered before `load`
    // shows on screen.
    dress() {
      const { xp, stats, fresh } = ledger(),
        now = merits(),
        look = { boules: seriesWith(read("boules"), now, xp), rond: wornIn("rond", read("rond"), now, "corail"), but: wornIn("but", read("but"), now, "but-terrain"), maillot: wornIn("maillot", read("maillot"), now, "maillot-club"), sac: wornIn("sac", read("sac"), now, usualBag) };
      return { stats, level: levelAt(xp).n, ...look, atelier: boulesWith(read("atelier"), now, read("triplettes"), look.boules), ...wornLook(read("perso"), now), geste: read("geste") ?? "", pointage: read("pointage") ?? "", ...newsOf(fresh, look) };
    },
    news: (look) => newsOf(book.fresh, look),
    // Everyone has seen them.
    shown(ids) {
      const now = ledger();
      if (now.fresh.some((id) => ids.includes(id))) keep({ ...now, fresh: now.fresh.filter((id) => !ids.includes(id)) });
    },
    choose(id) {
      setFacts(merits());
      setChoice(id);
      write("boules", id);
      write("affaires-neuf", true);
    },
    // The account knows what was chosen (lib/affaires.mjs): already written on the device.
    reread() {
      setChoice(read("boules"));
      setWorkshop(read("atelier") ?? {});
    },
    // The account knows better, from another device.
    found(account) {
      const mine = ledger(),
        stats = statsOf(account.stats),
        waiting = haulOf(merits()).flatMap(({ ids }) => ids);
      if (isRicher(account.kept, read("kept"))) write("kept", joinKept(read("kept"), account.kept));
      if (isUsedMore(account.triplettes, read("triplettes"))) write("triplettes", joinSets(read("triplettes"), account.triplettes));
      keep({
        ...mine,
        xp: Math.max(mine.xp, xpOf(account.xp)),
        stats: isAhead(stats, mine.stats) ? stats : mine.stats,
      });
      // Won on the other device, where the bag was opened.
      write("vus", merits().kept.filter((id) => !waiting.includes(id)));
    },
    // Counts a finished game once, even after a reload or in two tabs. True if it brought something.
    // A game on this device only (`local`) brings experience, never figures.
    count(g, i, local) {
      const now = ledger();
      if (!g.id || now.done.includes(g.id)) return false;
      unpacked(merits().kept);
      const { slate, met } = settle(slateOf(read("contrats")), g, i, local),
        list = [...earned(g, i), ...met.map((id) => [`Contrat « ${contracts[id].text} »`, contractGain])],
        next = xpOf(now.xp + sum(list));
      write("contrats", slate);
      const { boules, kit } = g.players[i];
      if (boules && isCounted(g, i)) write("triplettes", withSetGame(read("triplettes"), boules, kit));
      keep({
        xp: next,
        stats: local ? now.stats : withGame(now.stats, g, i),
        done: [...now.done, g.id].slice(-30),
        last: { id: g.id, list, from: now.xp, to: next, met },
        fresh: [...now.fresh, ...unlocked(now.xp, next)],
      });
      // The moment of what has just been won.
      const { kept } = merits(),
        memories = souvenirsOf(read("souvenirs")),
        old = unpacked(kept),
        won = kept.filter((id) => !old.includes(id) && !memories[id]);
      if (won.length) write("souvenirs", { ...memories, ...Object.fromEntries(won.map((id) => [id, souvenirOf(g, i)])) });
      return next > now.xp;
    },
    // Finished or left on another device, whose figures are in the account: it brings nothing more here.
    close(ids) {
      const now = ledger(),
        more = ids.filter((id) => !now.done.includes(id));
      if (more.length) keep({ ...now, done: [...now.done, ...more].slice(-30) });
    },
    isDone: (id) => ledger().done.includes(id),
    // A game left for good, once a point is scored. It brings no experience. True if it counted.
    quit(g, i, away) {
      const now = ledger();
      if (!isQuit(g, i, away) || !g.id || now.done.includes(g.id)) return false;
      keep({ ...now, stats: withQuit(now.stats, g, i), done: [...now.done, g.id].slice(-30) });
      return true;
    },
    // The bag of the end of a game, the slate of the bar, and what is almost won. Read from the device when asked for.
    // Two at most: when several models come at once, the others wait for the next ends.
    haul: () => haulOf(merits()).slice(0, 2),
    taken(ids) {
      write("vus", [...new Set([...unpacked(merits().kept), ...ids])]);
    },
    slate: () => slateOf(read("contrats")),
    swapContract(id) {
      write("contrats", swap(slateOf(read("contrats")), id));
      setFacts(merits());
    },
    near: (n) => nearest(merits(), ledger().xp, Object.values(prizes)).slice(0, n),
    souvenir: (id) => souvenirsOf(read("souvenirs"))[id] ?? null,
    gainOf: (g) => (g?.id && book.last?.id === g.id && book.last.list.length ? book.last : null),
  };
}

export function Boule({ set, kit = 1, team = 0 }) {
  return (
    <img
      className="boule"
      src={`/boules/${set}-${kit}${set === "plage" && team ? "-1" : ""}.webp`}
      width="200"
      height="200"
      alt=""
    />
  );
}
function Bar({ share, from = share }) {
  return (
    <span className="xpbar">
      <i style={{ width: 100 * share + "%", "--from": 100 * from + "%" }} />
    </span>
  );
}
// On the title screen: who you are, and the way to the profile.
export function PlayerChip({ collection, name, open }) {
  const { level, share } = progress(collection.total);
  return (
    <button className="playerchip" onClick={open} aria-label={`Mon profil. ${name ? name + ", n" : "N"}iveau ${level.n}, ${level.name}`}>
      <Boule set={collection.set} />
      <span>
        <b>{name || "Mon profil"}</b>
        <Bar share={share} />
        <small>
          Niveau {level.n}
          <i> · {level.name}</i>
        </small>
      </span>
    </button>
  );
}
export function Showcase({ set, name }) {
  const canvas = useRef(null),
    shelf = useRef(null),
    [flat, setFlat] = useState(false),
    [ready, setReady] = useState(false);
  useEffect(() => {
    let gone = false;
    import("../lib/boules.js")
      .then(({ createShowcase }) => {
        if (gone) return;
        shelf.current = createShowcase(canvas.current);
        setReady(true);
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      shelf.current?.dispose();
      shelf.current = null;
    };
  }, []);
  useEffect(() => {
    if (ready) shelf.current?.show({ set, kit: 1, team: 0, name });
  }, [ready, set, name]);
  return (
    <div className="showcase">
      {(flat || !ready) && <Boule set={set} />}
      {!flat && <canvas ref={canvas} aria-hidden="true" />}
    </div>
  );
}
export function Rank({ total }) {
  const { level, next, share } = progress(total);
  return (
    <div className="rank">
      <b>
        <em>{level.n}</em>
        {level.name}
      </b>
      <Bar share={share} />
      <small>
        {next
          ? `${figure(total)} points d’expérience, encore ${figure(next.from - total)} pour devenir ${next.name}`
          : `${figure(total)} points d’expérience. Plus haut, il n’y a que la Bonne Mère.`}
      </small>
    </div>
  );
}
// At the end of a game: what it brought, the new level when there is one, and a contract done or what is almost won
// (`near`). What was won comes in the bag: app/Haul.jsx. `brief`: one line, whose detail
// opens with a press.
export function Gain({ gain, near, open, brief }) {
  const [told, setTold] = useState(false);
  if (!gain) return null;
  const before = progress(gain.from),
    after = progress(gain.to),
    up = after.level.n > before.level.n,
    detail = <small>{gain.list.map(([text, n]) => `${text} +${n}`).join(" · ")}</small>;
  return (
    <div className={"gain " + (up ? "up" : "")}>
      {up && (
        <p className="newlevel">
          <Sparkles size={18} />
          Niveau {after.level.n} : <b>{after.level.name}</b>
        </p>
      )}
      {brief ? (
        <button className="gainbrief" aria-expanded={told} aria-label={`Niveau ${after.level.n}, plus ${gain.to - gain.from} points d’expérience. Voir le détail`} onClick={() => setTold(!told)}>
          <em>Niv. {after.level.n}</em>
          <Bar share={after.share} from={up ? 0 : before.share} />
          <b>+{gain.to - gain.from}</b>
          {told && detail}
        </button>
      ) : (
        <div className="gainline">
          <b>+{gain.to - gain.from}</b>
          <span>
            <Bar share={after.share} from={up ? 0 : before.share} />
            {detail}
          </span>
        </div>
      )}
      <Reached met={gain.met} near={near} open={open} />
    </div>
  );
}

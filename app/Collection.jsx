"use client";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  earned,
  levelAt,
  levels,
  progress,
  series,
  seriesOf,
  sum,
  unlockedAt,
  xpOf,
} from "../lib/collection.mjs";
import { isAhead, isQuit, statsOf, withGame, withQuit } from "../lib/stats.mjs";
import { newsOf, unlocked } from "../lib/news.mjs";
import { rings, ringsAt } from "../lib/rings.mjs";
import { usualBag } from "../lib/bags.mjs";
import { isOwned, isRicher, joinKept, keptOf, keptWith, numbersOf, skins, wornIn } from "../lib/skins.mjs";
import { lookOf, shortLook, wardrobe } from "../lib/perso.mjs";
import { countStars, passedOf as centOf, starsOf } from "../lib/cent.mjs";
import { passedOf } from "../lib/campagne.mjs";
import { playedOf, situationsOf } from "../lib/defi.mjs";
import { Ring } from "./Rings";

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
    }),
    old = keptOf(read("kept")),
    kept = keptWith(old, numbers, [...Object.values(skins), ...Object.values(wardrobe)]);
  if (kept.length > old.length) write("kept", kept);
  return { numbers, kept };
}
const seriesWith = (id, facts, xp) => wornIn("boules", id, facts, seriesOf(null, xp));
export function useCollection() {
  const [book, setBook] = useState({ xp: 0, stats: statsOf(), done: [], last: null, fresh: [] }),
    [choice, setChoice] = useState(null),
    [facts, setFacts] = useState({ numbers: numbersOf(), kept: [] });
  const known = useRef({ xp: 0, stats: statsOf(), kept: [] });
  function show(next) {
    const now = merits();
    known.current = { ...next, kept: now.kept };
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
    // Called once the page is in the browser.
    load() {
      show(ledger());
      setChoice(read("boules"));
    },
    // What the other players see. Read from the device: an invitation is answered before `load`
    // shows on screen.
    dress() {
      const { xp, stats, fresh } = ledger(),
        now = merits(),
        look = { boules: seriesWith(read("boules"), now, xp), rond: wornIn("rond", read("rond"), now, "corail"), but: wornIn("but", read("but"), now, "but-terrain"), maillot: wornIn("maillot", read("maillot"), now, "maillot-club"), sac: wornIn("sac", read("sac"), now, usualBag) };
      return { stats, level: levelAt(xp).n, ...look, perso: shortLook(lookOf(read("perso"), now)), ...newsOf(fresh, look) };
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
    },
    // The account knows better, from another device.
    found(account) {
      const mine = ledger(),
        stats = statsOf(account.stats);
      if (isRicher(account.kept, read("kept"))) write("kept", joinKept(read("kept"), account.kept));
      keep({
        ...mine,
        xp: Math.max(mine.xp, xpOf(account.xp)),
        stats: isAhead(stats, mine.stats) ? stats : mine.stats,
      });
    },
    // Counts a finished game once, even after a reload or in two tabs. True if it brought something.
    // A game on this device only (`local`) brings experience, never figures.
    count(g, i, local) {
      const now = ledger();
      if (!g.id || now.done.includes(g.id)) return false;
      const list = earned(g, i),
        next = xpOf(now.xp + sum(list));
      keep({
        xp: next,
        stats: local ? now.stats : withGame(now.stats, g, i),
        done: [...now.done, g.id].slice(-30),
        last: { id: g.id, list, from: now.xp, to: next },
        fresh: [...now.fresh, ...unlocked(now.xp, next)],
      });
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
// Boules already unlocked, to pick in one tap.
export function SeriesPick({ has, value, kit, team, onChange }) {
  const mine = Object.keys(series).filter((id) => !series[id].soon && has(id));
  if (mine.length < 2) return null;
  return (
    <div className="seriespick" role="group" aria-label="Tes boules">
      {mine.map((id) => (
        <button
          key={id}
          type="button"
          className={value === id ? "on" : ""}
          aria-pressed={value === id}
          aria-label={series[id].name}
          title={series[id].name}
          onClick={() => onChange(id)}
        >
          <Boule set={id} kit={kit} team={team} />
        </button>
      ))}
    </div>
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
// At the end of a game: what it brought, and the new level when there is one. `brief`: one line, whose detail
// opens with a press.
export function Gain({ gain, open, rings: openRings, brief }) {
  const [told, setTold] = useState(false);
  if (!gain) return null;
  const before = progress(gain.from),
    after = progress(gain.to),
    up = after.level.n > before.level.n,
    passed = levels.slice(before.level.n, after.level.n),
    shown = passed.flatMap((l) => unlockedAt(l.n)).at(-1),
    ring = passed.flatMap((l) => ringsAt(l.n)).at(-1),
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
      {shown && (
        <button className="unlocked" onClick={open}>
          <Boule set={shown} />
          <span>
            <small>Nouvelles boules</small>
            <b>{series[shown].name}</b>
          </span>
        </button>
      )}
      {ring && (
        <button className="unlocked" onClick={openRings}>
          <Ring id={ring} />
          <span>
            <small>{brief ? "Nouveau rond" : "Nouveau rond de lancer"}</small>
            <b>{rings[ring].name}</b>
          </span>
        </button>
      )}
    </div>
  );
}

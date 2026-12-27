"use client";
import { Check, ChevronDown, Crosshair, Lock, RotateCcw, Trophy, X } from "lucide-react";
import { useState } from "react";
import {
  distances, isPlayed, layout, levelIn, marksOf, perfect, placeOf, shots, standingOf, stations, top, total,
} from "../lib/tir.mjs";
import { campaign, isChampion, levelOf, missing, stages } from "../lib/campagne.mjs";
import { radius } from "../lib/physics.mjs";
import { calls } from "../lib/calls.mjs";

const plural = (n) => `${n} point${n > 1 ? "s" : ""}`;
// The target circle seen from above, the shooter at the bottom. Boules, and the space between them,
// are drawn larger than they are.
function Plan({ station }) {
  const { spot, things } = layout(station * distances.length),
    spread = things.length > 1 ? 200 : 104;
  return (
    <svg className="plan" viewBox="-56 -56 112 112" aria-hidden>
      <circle r="52" className="edge" />
      {things.map((p, i) => (
        <circle
          key={i}
          cx={(p.x - spot.x) * spread}
          cy={(spot.z - p.z) * spread}
          r={Math.max(5.5, radius(p.k) * 210)}
          className={"k" + p.k + (i ? "" : " target")}
        />
      ))}
    </svg>
  );
}
function Scale({ jack }) {
  if (jack)
    return (
      <ul className="scale">
        <li><b>5</b><span>Le but sort du cercle</span></li>
        <li><b>3</b><span>Le but est touché et reste</span></li>
        <li><b>0</b><span>Rien touché, ou impact hors du cercle</span></li>
      </ul>
    );
  return (
    <ul className="scale">
      <li><b>5</b><span>La cible sort du cercle et ta boule y reste</span></li>
      <li><b>3</b><span>Les deux sortent</span></li>
      <li><b>1</b><span>La cible est touchée mais reste, ou un obstacle est touché après elle</span></li>
      <li><b>0</b><span>Rien touché, obstacle touché avant, ou impact hors du cercle</span></li>
    </ul>
  );
}
const listed = (list) => (list.length > 1 ? list.slice(0, -1).join(", ") + " et " + list.at(-1) : list[0]);
// Boules and distances of a level, in words.
function termsOf({ shots: list }) {
  const metres = [...new Set(list.map((shot) => placeOf(shot).metres))];
  return `${list.length} boules, à ${listed(metres)} m`;
}
const stationOf = (level) => placeOf(level.shots[0]).station;
// The campaign: every level, the one to pass in full. A level already passed can be played again.
export function Campaign({ passed, record, play, official, gift }) {
  const next = Math.min(passed + 1, campaign.length),
    [picked, setPicked] = useState(next),
    level = levelOf(picked),
    mixed = new Set(level.shots.map((shot) => placeOf(shot).station)).size > 1;
  return (
    <div className="tirsetup campaign">
      <p>
        {isChampion(passed)
          ? "Champion de tir ! Tous les niveaux restent ouverts, pour le plaisir."
          : `Passe les ${campaign.length} niveaux un par un, jusqu’à la finale du championnat.`}
      </p>
      <ol className="stages">
        {stages.map(({ name }, s) => {
          const own = campaign.filter((l) => l.stage === s);
          return (
            <li key={name} className={own[0].n > next ? "shut" : ""}>
              <b>{name}</b>
              <span className="rungs">
                {own.map(({ n, goal }) => (
                  <button
                    type="button"
                    key={n}
                    className={n <= passed ? "won" : n === next ? "next" : ""}
                    disabled={n > next}
                    aria-pressed={n === picked}
                    aria-label={`Niveau ${n}, ${goal.text}${n <= passed ? ", réussi" : n > next ? ", fermé" : ""}`}
                    onClick={() => setPicked(n)}
                  >
                    {n > next ? <Lock /> : n}
                    {n <= passed && <Check className="tick" />}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ol>
      {gift}
      <section className="levelcard" aria-live="polite">
        {mixed ? <Trophy className="plan" /> : <Plan station={stationOf(level)} />}
        <div>
          <small>
            Niveau {level.n} · {level.name}
          </small>
          <b>{level.goal.text}</b>
          <span>{termsOf(level)}</span>
        </div>
        {level.rule && <p>{level.rule}</p>}
      </section>
      <div className="playbar">
        <button className="btn gold" onClick={() => play(level.n)}>
          <Crosshair />
          {level.n <= passed ? `Rejouer le niveau ${level.n}` : `Jouer le niveau ${level.n}`}
        </button>
      </div>
      <button className="link" onClick={official}>
        Épreuve officielle, 20 tirs{record > 0 && ` · record ${record}`}
      </button>
    </div>
  );
}
export function TirSetup({ record, play, children }) {
  return (
    <div className="tirsetup">
      <p>
        L’épreuve des championnats : 5 ateliers, tirés à 6, 7, 8 et 9 m.
        20 tirs, {perfect} points possibles.
      </p>
      <ol className="stations">
        {stations.map(({ name }, i) => (
          <li key={i}>
            <Plan station={i} />
            <small>{name}</small>
          </li>
        ))}
      </ol>
      <Scale />
      <p>Le but seul vaut 5 points s’il sort, 3 s’il est touché et reste.</p>
      {children}
      <button className="btn gold" onClick={play}>
        <Crosshair />
        {record ? `Battre mon record : ${record}` : "Au cercle !"}
      </button>
    </div>
  );
}
export function TirRules({ close, level }) {
  return (
    <div className="tirsetup">
      <p>
        Fais sortir la cible du cercle de 1 m sans toucher les obstacles.{" "}
        {level
          ? "Atteins l’objectif du niveau pour ouvrir le suivant. Tu as autant d’essais que tu veux."
          : "Chaque atelier se tire à 6, 7, 8 puis 9 m."}
      </p>
      <Scale />
      <p>
        Sur le but seul : 5 points s’il sort du cercle, 3 s’il est touché et y
        reste.
      </p>
      <p>
        Le geste est celui du tireur : cale la <b>direction</b>, puis la{" "}
        <b>longueur</b>. En visant la cible, un tir dans les deux verts marque.
      </p>
      <button className="btn gold" onClick={close}>
        Ça roule !
      </button>
    </div>
  );
}
// The points of the shot in progress wait for the boules to stop.
const shown = (g, anim) =>
  anim
    ? { ...g, tir: { ...g.tir, marks: g.tir.marks.slice(0, -1), rival: g.tir.rival?.slice(0, -1) } }
    : g;
// Marks of a level, one place per shot. A long one shows the station in progress.
function placesOf(g) {
  const { marks, shot } = g.tir,
    { length } = levelIn(g).shots;
  if (length > 10) return marksOf(g, placeOf(shot).station);
  return Array.from({ length: Math.max(length, marks.length) }, (_, i) => marks[i]);
}
function LevelScore({ g }) {
  const level = levelIn(g),
    { done, need } = standingOf(g),
    duel = level.goal.kind === "beat",
    places = placesOf(g);
  return (
    <div className="tirscore level">
      <strong aria-label={duel ? `Toi ${done}, ${level.goal.name} ${need}` : `${done} sur ${need}`}>
        {done}
        {duel ? <em>– {need}</em> : <small>/{need}</small>}
      </strong>
      <div>
        <span>{level.goal.text}</span>
        <Marks marks={places} small={places.length > 6} />
      </div>
    </div>
  );
}
export function TirScore({ g: now, anim }) {
  const g = shown(now, anim),
    { station } = placeOf(g.tir.shot);
  if (levelIn(g)) return <LevelScore g={g} />;
  return (
    <div className="tirscore">
      <strong>
        {total(g)}
        <small>/{perfect}</small>
      </strong>
      <div>
        <span>
          Tir {g.tir.shot + 1}/{shots}
        </span>
        <Marks marks={marksOf(g, station)} />
      </div>
      {g.tir.record > 0 && (
        <div className="best">
          <span>Record</span>
          <b>{g.tir.record}</b>
        </div>
      )}
    </div>
  );
}
function Marks({ marks, small }) {
  return (
    <span className={"marks" + (small ? " many" : "")}>
      {marks.map((n, i) => (
        <i key={i} className={n === undefined ? "" : "p" + n} aria-label={n === undefined ? "À tirer" : plural(n)}>
          {n}
        </i>
      ))}
    </span>
  );
}
export function TirBar({ g, disabled, open }) {
  const { station, metres } = placeOf(g.tir.shot);
  return (
    <div className="turnbar tirbar">
      <button className="player" aria-label={g.tir.level ? "Revoir l’objectif" : "Voir la feuille de marque"} disabled={disabled} onClick={open}>
        <b>{stations[station].name}</b>
        <ChevronDown size={17} />
      </button>
      <span className="activeinfo">à {metres} m</span>
    </div>
  );
}
// Presents a station before its first shot.
export function TirNote({ g }) {
  const { station } = placeOf(g.tir.shot),
    level = levelIn(g);
  // A level opens on its goal. Later on, only a change of station is worth a word.
  if (level && !g.tir.marks.length)
    return (
      <aside className="tip tirnote" aria-live="polite">
        <Plan station={station} />
        <div>
          <b>
            Niveau {level.n} · {level.goal.text}
          </b>
          <p>{level.rule ?? stations[station].note}</p>
        </div>
      </aside>
    );
  return (
    <aside className="tip tirnote" aria-live="polite">
      <Plan station={station} />
      <div>
        <b>
          {level ? stations[station].name : `Atelier ${station + 1}/${stations.length}`}
        </b>
        <p>{stations[station].note}</p>
      </div>
    </aside>
  );
}
// What a shot is worth, while the camera shows what is left in the circle.
export function TirShot({ g, next }) {
  const { points, why } = g.result,
    call = calls[g.last.call]?.[0],
    { goal } = levelIn(g) ?? {},
    theirs = g.tir.rival?.at(-1);
  return (
    <div className="tirshot" role="status">
      <strong className={"p" + points}>{points}</strong>
      <div>
        <b>{points === top && !call ? "Dehors !" : (call ?? plural(points))}</b>
        <span>{why}</span>
        {goal?.kind === "beat" && (
          <span className="theirs">
            {goal.name} tire : <b>{plural(theirs)}</b>
          </span>
        )}
      </div>
      <button className="btn gold compact" onClick={next}>
        {!isPlayed(g) ? "Tir suivant" : goal ? "Le résultat" : "Mon total"}
      </button>
    </div>
  );
}
function Sheet({ g }) {
  return (
    <table className="sheet">
      <thead>
        <tr>
          <th scope="col">Atelier</th>
          {distances.map((d) => (
            <th scope="col" key={d}>{d} m</th>
          ))}
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {stations.map(({ name }, s) => {
          const marks = marksOf(g, s);
          return (
            <tr key={s}>
              <th scope="row">{name}</th>
              {marks.map((n, i) => (
                <td key={i} className={n === undefined ? "" : "p" + n}>{n ?? "·"}</td>
              ))}
              <td className="sum">{marks[0] === undefined ? "" : marks.reduce((a, n) => a + (n ?? 0), 0)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
export function TirSheet({ g, close }) {
  const { station } = placeOf(g.tir.shot),
    level = levelIn(g);
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label={level ? "Objectif du niveau" : "Feuille de marque"} className="panel small">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        {level && <div className="eyebrow">Niveau {level.n}</div>}
        <h2>{level ? level.goal.text : "Feuille de marque"}</h2>
        <p>
          <b>{stations[station].name}.</b> {stations[station].note}
        </p>
        {level ? <Scale jack={station === stations.length - 1} /> : <Sheet g={g} />}
      </div>
    </div>
  );
}
const verdicts = [
  [100, "Cent sur cent. L’arbitre a demandé un autographe."],
  [80, "Oh fan ! On va graver ton nom au comptoir."],
  [60, "Du grand tir. En face, ils n’osent plus pointer près."],
  [40, "Beau tireur ! Ça commence à se savoir au bar."],
  [20, "Ça se réchauffe. Encore un pastis et ça rentre."],
  [0, "Les cibles te remercient, elles n’ont presque rien senti."],
];
// End of a level: on to the next one, or once more. `play(n)` starts a level, `map` goes back to the campaign.
export function LevelEnd({ g, again, play, map, children }) {
  const level = levelIn(g),
    now = standingOf(g),
    { passed } = now,
    next = levelOf(level.n + 1),
    duel = level.goal.kind === "beat";
  return (
    <div className="veil resultveil">
      <div className="panel small levelend">
        <div className="eyebrow">
          Niveau {level.n} · {level.name}
        </div>
        {passed && <Trophy className="cup" />}
        <h2>{!passed ? "Pas encore !" : next ? "Niveau réussi !" : "Champion de tir !"}</h2>
        <p className="tirtotal">
          {now.done}
          <small>{duel ? ` à ${now.need}` : `/${now.need}`}</small>
        </p>
        <p>
          {!passed
            ? missing(level, now)
            : !next
              ? "Tous les niveaux sont passés. Ton trophée t’attend dans « Mon profil »."
              : level.last
                ? `Étape terminée. La suite : ${next.stage === stages.length - 1 ? "le championnat" : next.name.toLowerCase()}.`
                : `La suite : ${next.goal.text.toLowerCase()}, ${termsOf(next)}.`}
        </p>
        <Marks marks={g.tir.marks} small={g.tir.marks.length > 6} />
        {passed && next && (
          <button className="btn gold" onClick={() => play(next.n)}>
            <Crosshair />
            Niveau suivant
          </button>
        )}
        {!passed && (
          <button className="btn gold" onClick={again}>
            <RotateCcw />
            Réessayer
          </button>
        )}
        {children}
        {passed && (
          <button className="link" onClick={again}>
            Rejouer ce niveau
          </button>
        )}
        <button className="link" onClick={map}>
          Voir la campagne
        </button>
      </div>
    </div>
  );
}
export function TirEnd({ g, again, exit, children }) {
  const score = total(g),
    // The record before this run: the state keeps it until the next one.
    { record } = g.tir,
    beaten = score > record;
  const [sheet, setSheet] = useState(false);
  return (
    <div className="veil resultveil">
      <div className="panel small">
        <div className="eyebrow">Tir de précision</div>
        {beaten && <Trophy className="cup" />}
        <h2>{beaten ? "Nouveau record !" : "Série terminée"}</h2>
        <p className="tirtotal">
          {score}
          <small>/{perfect}</small>
        </p>
        <p>{verdicts.find(([n]) => score >= n)[1]}</p>
        {record > 0 && <p>{beaten ? `Ancien record : ${record}` : `Record à battre : ${record}`}</p>}
        {sheet ? (
          <Sheet g={g} />
        ) : (
          <button className="link" onClick={() => setSheet(true)}>
            Voir la feuille de marque
          </button>
        )}
        <button className="btn gold" onClick={again}>
          Refaire une série
        </button>
        {children}
        <button className="link" onClick={exit}>
          Quitter l’épreuve
        </button>
      </div>
    </div>
  );
}

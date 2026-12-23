"use client";
import { ChevronDown, Crosshair, Trophy, X } from "lucide-react";
import { useState } from "react";
import { distances, layout, marksOf, perfect, placeOf, shots, stations, top, total } from "../lib/tir.mjs";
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
function Scale() {
  return (
    <ul className="scale">
      <li><b>5</b><span>La cible sort du cercle et ta boule y reste</span></li>
      <li><b>3</b><span>Les deux sortent</span></li>
      <li><b>1</b><span>La cible est touchée mais reste, ou un obstacle est touché après elle</span></li>
      <li><b>0</b><span>Rien touché, obstacle touché avant, ou impact hors du cercle</span></li>
    </ul>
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
export function TirRules({ close }) {
  return (
    <div className="tirsetup">
      <p>
        Fais sortir la cible du cercle de 1 m sans toucher les obstacles. Chaque
        atelier se tire à 6, 7, 8 puis 9 m.
      </p>
      <Scale />
      <p>
        Sur le but seul : 5 points s’il sort du cercle, 3 s’il est touché et y
        reste.
      </p>
      <p>
        Le geste est celui du tireur : cale la <b>ligne</b>, puis dose la{" "}
        <b>force</b>. En visant la cible, un tir dans les deux verts marque.
      </p>
      <button className="btn gold" onClick={close}>
        Ça roule !
      </button>
    </div>
  );
}
// The points of the shot in progress wait for the boules to stop.
const shown = (g, anim) =>
  anim ? { ...g, tir: { ...g.tir, marks: g.tir.marks.slice(0, -1) } } : g;
export function TirScore({ g: now, anim }) {
  const g = shown(now, anim),
    { station } = placeOf(g.tir.shot);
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
function Marks({ marks }) {
  return (
    <span className="marks">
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
      <button className="player" aria-label="Voir la feuille de marque" disabled={disabled} onClick={open}>
        <b>{stations[station].name}</b>
        <ChevronDown size={17} />
      </button>
      <span className="activeinfo">à {metres} m</span>
    </div>
  );
}
// Presents a station before its first shot.
export function TirNote({ shot }) {
  const { station } = placeOf(shot);
  return (
    <aside className="tip tirnote" aria-live="polite">
      <Plan station={station} />
      <div>
        <b>
          Atelier {station + 1}/{stations.length}
        </b>
        <p>{stations[station].note}</p>
      </div>
    </aside>
  );
}
// What a shot is worth, while the camera shows what is left in the circle.
export function TirShot({ g, next }) {
  const { points, why } = g.result,
    call = calls[g.last.call]?.[0];
  return (
    <div className="tirshot" role="status">
      <strong className={"p" + points}>{points}</strong>
      <div>
        <b>{points === top && !call ? "Dehors !" : (call ?? plural(points))}</b>
        <span>{why}</span>
      </div>
      <button className="btn gold compact" onClick={next}>
        {g.tir.shot + 1 < shots ? "Tir suivant" : "Mon total"}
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
  const { station } = placeOf(g.tir.shot);
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Feuille de marque" className="panel small">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Feuille de marque</h2>
        <p>
          <b>{stations[station].name}.</b> {stations[station].note}
        </p>
        <Sheet g={g} />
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

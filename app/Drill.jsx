"use client";
// Solo training: what to work on, the count of the throws, and the word on each one. Rules: lib/drill.mjs.
import { ChevronDown, Hand, X } from "lucide-react";
import { anyDistance, close as near, crowd, distances, keptOf, latest, marksOf, tallyOf } from "../lib/drill.mjs";
import { fmtGap } from "../lib/game.mjs";
import { kits } from "../lib/physics.mjs";

const cm = Math.round(near * 100);
function Options({ label, list, value, pick }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="match-options" role="group" aria-label={label}>
        {list.map(([id, text, name]) => (
          <button key={String(id)} type="button" aria-pressed={value === id} aria-label={name} onClick={() => value !== id && pick(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
export function DrillChoices({ shoot, metres, kit, change, children }) {
  return (
    <div className="match-settings drillset">
      {children}
      <Options label="Exercice" list={[[false, "Pointer"], [true, "Tirer"]]} value={shoot} pick={(shoot) => change({ shoot })} />
      <Options
        label={shoot ? "Distance de la boule" : "Distance du cochonnet"}
        list={[...distances.map((n) => [n, n + " m"]), [anyDistance, "Varier", "Une distance différente à chaque fois"]]}
        value={metres}
        pick={(metres) => change({ metres })}
      />
      <Options label="Boules" list={[0, 1, 2].map((i) => [i, kits[i].role])} value={kit} pick={(kit) => change({ kit })} />
    </div>
  );
}
export function DrillRules({ close }) {
  return (
    <div className="tirsetup">
      <ul className="defirules">
        <li>Autant de boules que tu veux, sans adversaire et sans limite de temps.</li>
        <li>
          <b>Au point</b>, une boule à moins de {cm} cm du cochonnet est réussie. Tes boules restent au sol, et on les ramasse après la {crowd}e.
        </li>
        <li>
          <b>Au tir</b>, il faut chasser la boule adverse. Elle revient à sa place après chaque tir.
        </li>
        <li>Touche l’exercice, sous le compte, pour changer de distance ou de boules.</li>
        <li>L’entraînement ne rapporte pas d’expérience et ne compte pas dans tes stats.</li>
      </ul>
      <button className="btn gold" onClick={close}>
        Ça roule !
      </button>
    </div>
  );
}
// The throw in progress waits for the boules to stop.
export function DrillScore({ g, anim }) {
  const marks = anim ? marksOf(g).slice(0, -1) : marksOf(g),
    { n, good, best } = tallyOf(marks),
    last = marks.at(-1);
  return (
    <div className="tirscore drillscore">
      <strong aria-label={`${good} sur ${n}`}>
        {good}
        <small>/{n}</small>
      </strong>
      <div>
        <span>{g.drill.shoot ? "Boules chassées" : `À moins de ${cm} cm`}</span>
        <span className="drilllast" aria-live="polite">
          {last ? last.text + (last.d == null ? "" : " · " + fmtGap(last.d)) : "Lance ta première boule"}
        </span>
      </div>
      {best !== null && (
        <div className="best">
          <span>Meilleure</span>
          <b>{fmtGap(best)}</b>
        </div>
      )}
    </div>
  );
}
export function DrillBar({ g, disabled, open, pick }) {
  const { shoot, metres, thrown } = g.drill;
  return (
    <div className="turnbar tirbar drillbar">
      <button className="player" aria-label="Changer de distance ou de boules" disabled={disabled} onClick={open}>
        <b>
          {shoot ? "Tir" : "Point"} · {metres === anyDistance ? "distance variée" : metres + " m"}
        </b>
        <ChevronDown size={17} />
      </button>
      {!shoot && thrown > 0 && (
        <button className="pickup" disabled={disabled} onClick={pick}>
          <Hand size={17} />
          Ramasser
        </button>
      )}
    </div>
  );
}
export function DrillPanel({ g, send, close }) {
  const now = keptOf(g);
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Régler l’entraînement" className="panel small">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Entraînement</h2>
        <DrillChoices {...now} change={(one) => send("shoot" in one ? { action: "call", ...one } : { action: "drill", ...one })} />
        <div className="playbar">
          <button className="btn gold" onClick={close}>
            Continuer
          </button>
        </div>
      </div>
    </div>
  );
}
// Between two set-ups, before everything goes back to its place.
export function DrillShot({ g, next }) {
  const { good, text, d } = latest(g);
  return (
    <div className="tirshot drillshot" role="status">
      <div>
        <b className={good ? "good" : ""}>{text}</b>
        <span>{g.drill.shoot ? "On remet la boule en place." : (d == null ? "" : fmtGap(d) + ". ") + "On ramasse les boules."}</span>
      </div>
      <button className="btn gold compact" onClick={next}>
        Continuer
      </button>
    </div>
  );
}

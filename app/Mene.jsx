"use client";
// The end of a mène, on every terrain: who plays, the score, the points just won, and who is ready to go on.
// It stays at the bottom, so that the boules remain in sight. Styles: mene.css.
import { Check, WifiOff } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { goalOf } from "../lib/game.mjs";
import { isKeen, lateFor, leastPause } from "../lib/pause.mjs";
import { isCut, Named } from "./Presence";

// True until the result has been on screen long enough.
export function usePause() {
  const [held, setHeld] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setHeld(false), leastPause);
    return () => clearTimeout(t);
  }, []);
  return held;
}
// What the points alone do not tell.
function noteOf(g) {
  const { team, reason } = g.result;
  if (reason === "But nul") return team < 0 ? "But nul, personne ne marque" : "But nul : 1 point par boule restante";
  return team < 0 ? "Égalité, personne ne marque" : `Premier à ${goalOf(g.goal)}`;
}
function Side({ g, t }) {
  const { team, n } = g.result,
    crew = g.players.filter((p, i) => p && i % 2 === t);
  return (
    <div className={`side${crew.length} t${t}${team === t ? " scores" : ""}`}>
      <b className="names">
        {crew.map((p, i) => (
          <Fragment key={i}>
            {i > 0 && <i aria-hidden> / </i>}
            <span><Named p={p} short /></span>
          </Fragment>
        ))}
      </b>
      {team === t && <em className="won" aria-label={`${n} point${n > 1 ? "s" : ""} dans cette mène`}>+{n}</em>}
      <strong aria-label={"Score " + g.score[t]}>{g.score[t]}</strong>
    </div>
  );
}
// `me`: seat of this player, online only. `secs`: time left to the others, once someone is ready.
export function MeneEnd({ g, me, away, secs, busy, next, roles, tip }) {
  const held = usePause(),
    ready = isKeen(g, me),
    // The people, this player's team first. Alone, there is nobody to wait for.
    people = g.players.flatMap((p, i) => (p && !p.bot ? [i] : [])).sort((a, b) => (a + me) % 2 - (b + me) % 2 || a - b),
    waits = me >= 0 && people.length > 1,
    timed = waits && g.keen?.length > 0 && lateFor(g, away).length > 0 && <span className="left">{secs} s</span>;
  return (
    <div className="meneend" role="dialog" aria-label={"Fin de la mène " + g.round}>
      <div className="headline">
        <b>Mène {g.round}</b>
        <span>{noteOf(g)}</span>
      </div>
      <div className="sides">
        <Side g={g} t={0} />
        <Side g={g} t={1} />
      </div>
      {roles}
      <div className="onward">
        <button className={"btn gold" + (held ? " filling" : "")} disabled={busy || held || ready} onClick={next}>
          {ready ? "On attend" : "Continuer"}
          {timed}
        </button>
        {waits && (
          <ul aria-label="Qui veut continuer">
            {people.map((i) => {
              const yes = isKeen(g, i),
                cut = !yes && isCut(g.players[i], away?.[i]);
              return (
                <li key={i} className={`t${i % 2}${yes ? " yes" : cut ? " cut" : ""}`}>
                  <i role="img" aria-label={yes ? "Prêt à continuer" : cut ? "Déconnecté" : "Pas encore"}>{yes ? <Check /> : cut ? <WifiOff /> : null}</i>
                  {i === me ? "Toi" : g.players[i].name}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {tip && <p className="tipline">{tip}</p>}
    </div>
  );
}

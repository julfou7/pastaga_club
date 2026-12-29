"use client";
// The end of a mène, on every terrain: who plays, the score, the points just won, and who is ready to go on.
// It stays at the bottom, so that the boules remain in sight. Styles: mene.css.
import { Check, WifiOff } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { goalOf } from "../lib/game.mjs";
import { isKeen, lateFor, leastPause, patience } from "../lib/pause.mjs";
import { isCut, Named } from "./Presence";

// « Continuer » answers at once, but the next mène waits until the result has been on screen long enough. Online, the
// server keeps the answer and holds the mène back. Offline, both happen here. `keen`: this player has answered online.
// The press shows before the server answers, and is taken back if it did not go through. `since`: when the result appeared.
export function useGoOn({ keen, online, next }) {
  const [held, setHeld] = useState(true),
    [early, setEarly] = useState(false),
    [since] = useState(() => performance.now());
  useEffect(() => {
    const t = setTimeout(() => setHeld(false), leastPause);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (early && !held && !online) next();
  }, [early, held]);
  const go = async () => {
    setEarly(true);
    if (online && !(await next())) setEarly(false);
  };
  return { ready: keen || early, go, since };
}
// What is left of the time the result stays, once nobody is awaited: full at that moment, it empties like « Ralenti ».
function Rest({ since }) {
  const [rest] = useState(() => leastPause - (performance.now() - since));
  return rest > 0 && <span className="drain" style={{ animationDuration: rest + "ms" }} />;
}
// What the points alone do not tell.
function noteOf(g) {
  const { team, reason } = g.result;
  if (reason === "But nul") return team < 0 ? "But nul, personne ne marque" : "But nul : 1 point par boule restante";
  return team < 0 ? "Égalité, personne ne marque" : `Premier à ${goalOf(g.goal)}`;
}
// Who wants to go on: a ring before the name, ticked once they have pressed « Continuer ».
function Ready({ g, i, away }) {
  const yes = isKeen(g, i),
    cut = !yes && isCut(g.players[i], away?.[i]);
  return (
    <i className={"ready" + (yes ? " yes" : cut ? " cut" : "")} role="img" aria-label={yes ? "Prêt à continuer" : cut ? "Déconnecté" : "Pas encore prêt"}>
      {yes ? <Check /> : cut ? <WifiOff /> : null}
    </i>
  );
}
// `you`: seat of the person holding the device, whose name has its own colour. `roles`: opens the roles of the team.
// `waits`: several people have to go on.
function Side({ g, t, you, roles, waits, away }) {
  const { team, n } = g.result,
    crew = g.players.flatMap((p, i) => (p && i % 2 === t ? [i] : []));
  return (
    <div className={`side${crew.length} t${t}${team === t ? " scores" : ""}`}>
      <b className={"names" + (waits ? " awaited" : "")}>
        {crew.map((i, k) => (
          <Fragment key={i}>
            {k > 0 && !waits && <i aria-hidden> / </i>}
            <span className={i === you ? "you" : undefined}>
              {waits && !g.players[i].bot && <Ready g={g} i={i} away={away} />}
              <Named p={g.players[i]} short />
            </span>
          </Fragment>
        ))}
      </b>
      {roles}
      {team === t && <em className="won" aria-label={`${n} point${n > 1 ? "s" : ""} dans cette mène`}>+{n}</em>}
      <strong aria-label={"Score " + g.score[t]}>{g.score[t]}</strong>
    </div>
  );
}
// `replay`: the button of the slow motion, for a few seconds after a shot. `me`: seat of this player, online only. `secs`: time left to the others, once someone is ready.
export function MeneEnd({ g, me, away, secs, busy, next, roles, tip, replay }) {
  const { ready, go, since } = useGoOn({ keen: isKeen(g, me), online: me >= 0, next }),
    // Alone, there is nobody to wait for.
    people = g.players.flatMap((p, i) => (p && !p.bot ? [i] : [])),
    // On one screen, the only person; nobody when people play on both sides of it.
    you = me >= 0 ? me : people.length === 1 ? people[0] : -1,
    waits = me >= 0 && people.length > 1,
    others = waits ? lateFor(g, away).filter((i) => i !== me) : [],
    off = ready && !others.length,
    // The last one awaited sees it too: the mène starts without them at the end.
    timed = waits && !off && g.keen?.length > 0 && <span className="left">{Math.min(secs, patience / 1000)} s</span>;
  return (
    <>
      {/* Where it always is. Whoever goes on does not ask any more: one gauge at a time. */}
      {replay && !ready && <div className="offer">{replay}</div>}
      <div className="meneend" role="dialog" aria-label={"Fin de la mène " + g.round}>
        <div className="headline">
          <b>Mène {g.round}</b>
          <span>{noteOf(g)}</span>
        </div>
        <div className="sides">
          {[0, 1].map((t) => (
            <Side key={t} g={g} t={t} you={you} roles={you % 2 === t && roles} waits={waits} away={away} />
          ))}
        </div>
        <div className="onward">
          <button className={"btn gold goon" + (ready ? " pressed" : "")} disabled={busy || ready} onClick={go}>
            {off && <Rest since={since} />}
            {ready && <Check />}
            <span className="what" role="status">{!ready ? "Continuer" : off ? "C’est parti !" : `On attend ${others.length > 1 ? "les autres" : g.players[others[0]].name}`}</span>
            {timed}
          </button>
        </div>
        {tip && <p className="tipline">{tip}</p>}
      </div>
    </>
  );
}

"use client";
// An online game in pause: the question to the others, then the screen that waits for everyone. The rules are in
// lib/halt.mjs. Styles: halt.css.
import { Check, LogOut, Pause, Play, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { awaited, deciders, hasAsked, isAsked, isHalted } from "../lib/halt.mjs";
import { listNames } from "../lib/reactions.mjs";
import { fx } from "../lib/sound.mjs";
import { isOpenCup } from "../lib/tournoi.mjs";

// Time left until `ends`, in ms, or null. It comes from the server: `room.stamp` is when this device heard of it.
function useLeft(ends) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (ends === null) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [ends]);
  return ends === null ? null : Math.max(0, ends - now);
}
const endsOf = (room) => (room.haltIn == null ? null : room.stamp + room.haltIn);
// Whether `ends` is still to come. Two pictures at most: a needle may be running.
function useBefore(ends) {
  const [past, setPast] = useState(null);
  useEffect(() => {
    if (ends === null) return;
    const t = setTimeout(() => setPast(ends), Math.max(0, ends - Date.now()));
    return () => clearTimeout(t);
  }, [ends]);
  return ends !== null && past !== ends;
}
// What this player knows of the question. `asked`: it waits for their answer. `sent`: they already said yes.
export function useHalt(room, me) {
  const g = room.game,
    open = useBefore(!room.local && isAsked(g) ? endsOf(room) : null),
    mine = open && deciders(g).includes(me),
    answered = mine && g.halt.yes.includes(me);
  return { asked: mine && !answered, sent: answered, spent: !open && hasAsked(g, me) };
}
// What has just changed, for the one who asked or answered: refused, no answer, or on again.
export function useHaltNews({ room, me, sent, pop }) {
  const g = room.game,
    last = useRef({});
  useEffect(() => {
    const was = last.current,
      halted = isHalted(g),
      by = g.halt?.by;
    last.current = { id: g.id, at: g.halt?.at, sent, halted, open: isAsked(g) };
    if (room.local || was.id !== g.id) return;
    if (was.halted && !halted) return pop("C’est reparti !");
    if (halted || !g.halt) return;
    const others = deciders(g).filter((i) => i !== me && !room.away?.[i] && !g.halt.yes.includes(i));
    if (g.halt.at !== was.at) {
      if (by === me) pop(`On demande une pause à ${listNames(others.map((i) => g.players[i].name))}.`);
      else fx("tap");
    } else if (was.open && g.halt.no !== undefined && g.halt.no !== me) pop(`${g.players[g.halt.no].name} préfère continuer.`);
    else if (was.sent && !sent && by === me && isAsked(g)) pop("Pas de réponse, la partie continue.");
  }, [g, sent]);
}
export function HaltCall({ g, busy, send }) {
  const answer = (yes) => send({ action: "halt", at: g.halt.at, yes });
  return (
    <aside className="haltcall" role="alert">
      <Pause aria-hidden />
      <span>
        <small>{g.players[g.halt.by].name} propose</small>
        <b>Une pause ?</b>
      </span>
      <button type="button" disabled={busy} onClick={() => answer(false)}>Non</button>
      <button type="button" className="yes" disabled={busy} onClick={() => answer(true)}>Oui</button>
    </aside>
  );
}
const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
// `child`: this screen is a child's, who has nothing to read. `call`: to ring the teammate of a tournament.
export function HaltScreen({ room, me, busy, child, send, leave, call }) {
  const { game: g, away } = room,
    seats = deciders(g),
    ready = g.halt.yes.includes(me),
    late = awaited(g, away).filter((i) => i !== me),
    left = useLeft(endsOf(room)),
    names = listNames(late.map((i) => g.players[i].name)),
    go = (more) => send({ action: "halt", at: g.halt.at, yes: true, ...more });
  if (child)
    return (
      <div className="haltscreen childish" role="dialog" aria-label="Partie en pause">
        <Pause className="sign" aria-hidden />
        {seats.includes(me) && (
          <button className="btn gold" aria-label="Reprendre la partie" disabled={busy || ready} onClick={() => go()}>
            <Play />
          </button>
        )}
      </div>
    );
  return (
    <div className="haltscreen" role="dialog" aria-label="Partie en pause">
      <h2>
        <Pause aria-hidden /> Pause
      </h2>
      <ul>
        {seats.map((i) => {
          const state = away?.[i] ? "cut" : g.halt.yes.includes(i) ? "yes" : "wait";
          return (
            <li key={i} className={`t${i % 2} ${state}${i === me ? " you" : ""}`} aria-label={`${g.players[i].name}, ${{ cut: "déconnecté", yes: "prêt", wait: "en pause" }[state]}`}>
              <i aria-hidden>{{ cut: <WifiOff />, yes: <Check />, wait: <Pause /> }[state]}</i>
              <span>{g.players[i].name}</span>
            </li>
          );
        })}
      </ul>
      {ready ? (
        <>
          <p role="status">On attend {names}…</p>
          {left !== null && (
            <button className="btn cream" disabled={busy || left > 0} onClick={() => go({ force: true })}>
              Reprendre sans attendre{left > 0 && <small>{clock(left)}</small>}
            </button>
          )}
        </>
      ) : (
        <>
          <p>{seats.length > 1 ? "On reprend quand tout le monde est prêt. " : ""}Tu peux fermer le jeu : {isOpenCup(g) ? "le tournoi vous attend 30 jours" : "ta place est gardée 8 h"}.</p>
          <button className="btn gold" disabled={busy} onClick={() => go()}>
            <Play /> Reprendre
          </button>
        </>
      )}
      {late.some((i) => away?.[i]) && call}
      <button type="button" className="link" onClick={leave}>
        <LogOut /> Quitter la partie
      </button>
    </div>
  );
}

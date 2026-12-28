"use client";
import { Check, LogOut, Play, RotateCcw, Share2, WifiOff, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { planFor } from "../lib/game.mjs";
import { answerOf, asked, isRefused, refusalFor, waitedFor } from "../lib/rematch.mjs";
import { fx } from "../lib/sound.mjs";
import { roundOf, isThrough } from "../lib/tournoi.mjs";
import { comingOf } from "./Cup";
import { Second } from "./Second";

const listed = (names) => new Intl.ListFormat("fr", { type: "conjunction" }).format(names);
// At the end of an online game: who wants to play again, live. `held`: a window is open over the result,
// the menu waits for it to close. In a tournament, the next round follows the same way, and nobody has to say no: `leave`
// keeps it for later. `call`: to ring the teammate.
export function Rematch({ g, me, away, busy, send, leave, held, see, share, call }) {
  const seats = asked(g),
    refused = isRefused(g),
    mine = answerOf(g, me),
    others = seats.filter((i) => i !== me),
    name = (i) => g.players[i].name,
    keen = others.filter((i) => answerOf(g, i)),
    gone = others.filter((i) => answerOf(g, i) === false),
    late = waitedFor(g, away).filter((i) => i !== me),
    next = isThrough(g) ? roundOf(comingOf(g)) : null,
    exit = useRef(leave);
  useEffect(() => {
    exit.current = leave;
  });
  useEffect(() => {
    if (!refused || held) return;
    const t = setTimeout(() => exit.current(), refusalFor);
    return () => clearTimeout(t);
  }, [refused, held]);
  // Someone else just said yes: heard, for a player who looks away.
  const heard = useRef(keen.length);
  useEffect(() => {
    if (keen.length > heard.current) fx("tap");
    heard.current = keen.length;
  }, [keen.length]);
  const title = refused
    ? `${listed(gone.map(name))} ${gone.length > 1 ? "ont" : "a"} dit non`
    : mine && planFor(g, me)
      ? "Et ton rôle ?"
    : mine
      ? late.length
        ? `On attend ${listed(late.map(name))}`
        : "On attend un joueur déconnecté"
      : keen.length
        ? `${listed(keen.map(name))} ${keen.length > 1 ? "veulent" : "veut"} ${next ? "continuer" : "rejouer"} !`
        : next ? "Vous êtes prêts ?" : g.cup ? "Un autre tournoi ?" : "On rejoue ?";
  return (
    <div className="rematch">
      <h3 role="status">{title}</h3>
      <ul>
        {seats.map((i) => {
          const said = answerOf(g, i),
            cut = said !== false && away?.[i],
            state = cut ? "cut" : said ? "yes" : said === false ? "no" : "wait",
            words = { yes: "Oui", no: "Non", cut: "Déconnecté", wait: refused ? "" : "Réfléchit" }[state];
          return (
            <li key={i} className={`t${i % 2} ${state}${i === me ? " you" : ""}`}>
              <button aria-label={`${name(i)}${words && ", " + words}. Voir le profil`} onClick={() => see(i)}>
                <i aria-hidden>
                  {{ yes: <Check />, no: <X />, cut: <WifiOff />, wait: refused ? null : <><s /><s /><s /></> }[state]}
                </i>
                <span>{name(i)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {refused ? (
        <button className="btn gold" onClick={leave}>
          Retour au menu
        </button>
      ) : (
        !mine && (
          <button className="btn gold" disabled={busy} onClick={() => send({ action: "again" })}>
            {next ? <Play fill="currentColor" /> : <RotateCcw />}
            {next ? next.play : g.cup ? "Nouveau tournoi" : "On rejoue !"}
          </button>
        )
      )}
      {mine && late.length > 0 && call}
      <div className="seconds">
        <Second icon={Share2} go={share}>Partager</Second>
        {!refused && <Second icon={LogOut} go={leave}>{next ? "Plus tard" : mine ? "En fait, non" : "Non merci"}</Second>}
      </div>
    </div>
  );
}

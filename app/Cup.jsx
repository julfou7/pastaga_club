"use client";
// The co-op tournament: how it goes, the team to form, the bracket, and what waits after each round. The rules are in
// lib/tournoi.mjs, the players in lib/joueurs.mjs. Styles: cup.css.
import { useState } from "react";
import { BellRing, Check, CircleDashed, Play, Shirt, Star, Trophy, X } from "lucide-react";
import { players } from "../lib/joueurs.mjs";
import { championOf, isOpenCup, isThrough, matchesOf, numberOf, rivalOf, roundOf, rounds, starsOf } from "../lib/tournoi.mjs";
import { kits } from "../lib/physics.mjs";
import { useBack } from "./useBack";

const order = Object.keys(players);
// Their faces, all in one picture made from the characters of the game (art/lanceur/portraits.mjs): ten by five.
export function Portrait({ name }) {
  const n = order.indexOf(name);
  return <i className="portrait" aria-hidden style={{ backgroundPosition: `${(100 * (n % 10)) / 9}% ${(100 * Math.floor(n / 10)) / 4}%` }} />;
}
export const Stars = ({ n }) => (
  <span className="stars" role="img" aria-label={`${n} étoile${n > 1 ? "s" : ""} sur 4`}>
    {[1, 2, 3, 4].map((i) => (
      <Star key={i} className={i <= n ? "on" : ""} aria-hidden />
    ))}
  </span>
);
const matesOf = (g) => [0, 2].map((i) => g.players[i]?.name ?? "Ton équipier");
const teamOf = (g, place) => (place === g.cup.us ? matesOf(g) : g.cup.teams[place]);
// A team of computers: who they are and how they play.
export function Team({ g, place, title }) {
  const team = g.cup.teams[place];
  return (
    <section className="cupteam" aria-label={title}>
      <header>
        <b>{title}</b>
        <span className="bib">{numberOf(place)}</span>
        {team && <Stars n={starsOf(team)} />}
      </header>
      {team ? (
        <ul>
          {team.map((name) => (
            <li key={name}>
              <Portrait name={name} />
              <span>
                <b>{name}</b>
                <small>{kits[players[name].role].role}</small>
                <em>{players[name].note}</em>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{matesOf(g).join(" et ")}. Vous portez ce numéro jusqu’au bout.</p>
      )}
    </section>
  );
}
// The round that waits, or the one under way.
export const comingOf = (g) => {
  if (!isThrough(g)) return g.cup;
  return { ...g.cup, round: g.cup.round + 1 };
};
const heads = [...rounds.slice(1).map((r) => r.short), ""];
// The whole draw on one sheet: a line for each team, then its number as far as it went. A touch on a line shows the team.
export function Bracket({ g }) {
  const { cup } = g,
    [seen, setSeen] = useState(null),
    coming = comingOf(g),
    champion = championOf(cup),
    shown = seen ?? champion ?? rivalOf(coming),
    title = seen === cup.us ? "Ton équipe" : shown === champion ? "Champions" : shown === rivalOf(cup.over ? cup : coming) ? (cup.over ? "Vos derniers adversaires" : "Prochain match") : "Équipe",
    out = (place) => cup.wins.some((wins, r) => !wins.includes(place) && matchesOf(cup, r).some((m) => m.includes(place)));
  return (
    <div className="bracket">
      <Team g={g} place={shown} title={title} />
      <div className="sheet">
        <div className="sheethead" aria-hidden>
          <b>{rounds[0].short}</b>
          {heads.map((name, i) => (
            <b key={i}>{name || <Trophy />}</b>
          ))}
        </div>
        <div className="draw">
          {cup.teams.map((_, place) => (
            <button
              key={place}
              type="button"
              className={`cupline${place === cup.us ? " us" : ""}${out(place) ? " out" : ""}`}
              style={{ gridRow: place + 1 }}
              aria-pressed={shown === place}
              aria-label={`Équipe ${numberOf(place)}, ${teamOf(g, place).join(" et ")}${out(place) ? ", éliminée" : ""}`}
              onClick={() => setSeen(place)}
            >
              <span className="bib">{numberOf(place)}</span>
              <span className="pair">
                {teamOf(g, place).map((name, i) => (
                  <b key={i}>{name}</b>
                ))}
              </span>
            </button>
          ))}
          {rounds.map((_, r) => {
            const span = 2 ** (r + 1);
            return Array.from({ length: 16 / span }, (_, m) => {
              const place = cup.wins[r]?.[m];
              return (
                <span key={r + "-" + m} className="slot" style={{ gridColumn: r + 2, gridRow: `${m * span + 1} / span ${span}` }}>
                  <i className={`bib${place === undefined ? " open" : ""}${place === cup.us ? " us" : ""}${place !== undefined && out(place) ? " out" : ""}`}>
                    {place === undefined ? "" : numberOf(place)}
                  </i>
                </span>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}
// The bracket over the game or the result.
export function BracketPanel({ g, close }) {
  useBack(close);
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Le tableau du tournoi" className="panel cuppanel">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Le tableau</h2>
        <Bracket g={g} />
      </div>
    </div>
  );
}
const Road = () => (
  <ol className="cuproad">
    {rounds.map(({ short, goal }, i) => (
      <li key={short} className={i === rounds.length - 1 ? "last" : ""}>
        <b>{short}</b>
        <small>{goal} points</small>
      </li>
    ))}
  </ol>
);
// Before the first one: how it goes, and what is to win.
export function CupIntro({ ready, busy, create, name, children }) {
  return (
    <div className="cupintro">
      {children}
      <p>Deux vrais joueurs, la même équipe du début à la fin, contre quinze équipes d’ordis. Une défaite, et c’est fini.</p>
      <Road />
      <p className="note">Le terrain change à chaque tour, et la finale se joue au Pastaga Masters. Pas besoin de tout finir d’une traite : le tournoi vous attend 30 jours.</p>
      <ul className="cupgifts">
        <li>
          <CircleDashed aria-hidden />
          <span>
            <b>En finale</b>
            <small>Le rond « Finaliste », pour tous les deux</small>
          </span>
        </li>
        <li>
          <Shirt aria-hidden />
          <span>
            <b>Champions</b>
            <small>Le maillot avec ton prénom dans le dos</small>
          </span>
        </li>
      </ul>
      {ready ? (
        <button className="btn gold" disabled={busy} onClick={create}>
          <Trophy />
          Former l’équipe
        </button>
      ) : (
        <>
          <button className="btn gold" onClick={name}>
            Choisir un pseudo
          </button>
          <p className="note">C’est lui qui te rend ton tournoi quand tu reviens, sur n’importe quel appareil.</p>
        </>
      )}
    </div>
  );
}
// Calls the teammate back, by notification, to a tournament that waits for them. `room`: what this device has of it.
export function CallMate({ friends, room, me }) {
  const [called, setCalled] = useState(false),
    { game: g } = room,
    mate = g.players[2 - me];
  // A nickname that is not a friend cannot be called: only a friend may ring.
  if (!isOpenCup(g) || !friends.me?.friends.some((f) => f.name === mate.name)) return null;
  return (
    <button
      type="button"
      className="btn cream callmate"
      disabled={friends.busy || called}
      onClick={async () => {
        if (await friends.act("invite", { name: mate.name, code: room.code, seat: room.token })) setCalled(true);
      }}
    >
      {called ? <Check /> : <BellRing />}
      {called ? "C’est envoyé" : `Prévenir ${mate.name}`}
    </button>
  );
}
// On the result: who comes next, or who won it all in the end.
export function CupNext({ g }) {
  if (isThrough(g)) return <Team g={g} place={rivalOf(comingOf(g))} title={roundOf(comingOf(g)).name} />;
  return g.cup.over === "out" ? <Team g={g} place={championOf(g.cup)} title="Champions" /> : null;
}
// The room before the first round. It never says who comes next: the poster of the players does, once the tournament starts.
export function CupLobby({ g, busy, host, start, children }) {
  const full = g.players[0] && g.players[2],
    captain = g.players[g.host]?.name;
  return (
    <div className="cuplobby">
      {children}
      {full && host && (
        <button className="btn gold" disabled={busy} onClick={start}>
          <Play fill="currentColor" />
          {roundOf(g.cup).play}
        </button>
      )}
      {full && !host && <div className="waiting">{captain} lance le tournoi.</div>}
      <section className="cupsecret">
        <Road />
        <p>Vos adversaires ? Surprise au lancement !</p>
      </section>
    </div>
  );
}

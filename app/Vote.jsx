"use client";
// Teammates choose together whether to point or to shoot, before a boule. The rule is in lib/game.mjs. Styles: vote.css.
import { useState } from "react";
import { answerTime, caller, forcerOf, isVoted, mayVote, votersOf, votesOf, wouldShoot } from "../lib/game.mjs";
import { listNames } from "../lib/reactions.mjs";

// What a player said, in words: one wants to play that throw, or suggests it to the teammate who would.
function wish(g, i, me, shoot) {
  const own = caller(g, shoot) === i,
    who = i === me ? "Tu" : g.players[i].name;
  if (shoot === null) return `${who} ${i === me ? "sais" : "sait"} pas`;
  if (own) return `${who} ${i === me ? "veux" : "veut"} ${shoot ? "tirer" : "pointer"}`;
  return `${who} ${i === me ? "suggères" : "suggère"} ${shoot ? "le tir" : "de pointer"}`;
}
// Where the vote stands, in a few words, for the player at seat `me`.
export function voteText(g, me, away, short = false) {
  const by = votesOf(g),
    mates = votersOf(g, away).filter((i) => i !== me),
    said = mates.filter((i) => i in by);
  if (!isVoted(g, away)) return g.call ? "On tire !" : "Finalement, on pointe";
  // Enough of them want to point: whatever the others say, they do. Those who do not know count for nothing.
  const all = me in by ? [me, ...said] : said,
    count = (answer) => all.filter((i) => by[i] === answer).length,
    settled = count(false) >= count(true) + mates.length + 1 - all.length;
  if (!(me in by)) return settled ? "On pointe" : said.length ? "Et toi ?" : "Tirer ou pointer ?";
  if (settled) {
    if (count(true)) return "Pas d’accord : on pointe";
    if (count(null) === all.length) return "Personne ne sait : on pointe";
    return count(false) > 1 && !count(null) ? "D’accord : on pointe" : "On pointe";
  }
  const awaited = `On attend ${listNames(mates.filter((i) => !(i in by)).map((i) => g.players[i].name))}`;
  // On a phone, the button that fills up already tells what wins without an answer.
  return short ? awaited : `${awaited}. Sans réponse, on ${wouldShoot(g, away) ? "tire" : "pointe"}`;
}
// What each one answered, until the boule leaves. `team`: whether the player sees the vote. The opponents only see who
// shoots all the same.
export function Choices({ g, me, away, team, short }) {
  const by = team ? votesOf(g) : {},
    forcer = forcerOf(g),
    said = Object.keys(by).map(Number).filter((i) => i !== forcer && g.players[i]);
  if (!team && forcer < 0) return null;
  return (
    <div className="wishes" role="status">
      {said.map((i) => (
        <span key={`${i} ${by[i]}`} className={"wish" + (by[i] ? " shoot" : by[i] === null ? " unsure" : "")}>{wish(g, i, me, by[i])}</span>
      ))}
      {forcer >= 0
        ? <span key="forced" className="wish forced">{forcer === me ? "Tu forces le tir !" : `${g.players[forcer].name} force le tir !`}</span>
        : <span className="wishend">{voteText(g, me, away, short)}</span>}
    </div>
  );
}
// Once someone has chosen, the button of the choice that wins without another answer fills up, for as long as the
// others can answer. The time left comes from the server.
export function Countdown({ room, shoot }) {
  if (room.voteIn === null || room.voteIn === undefined || wouldShoot(room.game, room.away) !== shoot) return null;
  return <Fill key={room.game.seq} ends={room.stamp + room.voteIn} />;
}
function Fill({ ends }) {
  // Where it starts from: this device may have heard of the vote late.
  const [spent] = useState(() => Math.max(0, answerTime * 1000 - (ends - Date.now())));
  return <span className="votefill" aria-hidden style={{ animationDuration: `${answerTime}s`, animationDelay: `${-spent}ms` }} />;
}
// The answer of who does not know, for the player in the ring: the two others are among the commands.
export function Unsure({ mine, busy, cast }) {
  return (
    <button type="button" className="btn compact unsure" disabled={busy} aria-pressed={mine === null} onClick={() => mine !== null && cast(null)}>
      Je sais pas
    </button>
  );
}
// For the teammates of the player in the ring, who has the same choice among the commands.
export function Vote({ g, me, room, busy, cast }) {
  const mine = votesOf(g)[me];
  if (!mayVote(g, me, room.away)) return null;
  return (
    <div className="vote" role="group" aria-label="Tirer ou pointer ?">
      {[false, true].map((shoot) => (
        <button
          key={String(shoot)}
          type="button"
          className="btn compact"
          disabled={busy}
          aria-pressed={mine === shoot}
          onClick={() => mine !== shoot && cast(shoot)}
        >
          <Countdown room={room} shoot={shoot} />
          {shoot ? "Tirer" : "Pointer"}
        </button>
      ))}
      <Unsure mine={mine} busy={busy} cast={cast} />
    </div>
  );
}

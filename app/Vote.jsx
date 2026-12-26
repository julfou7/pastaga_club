"use client";
// Teammates choose together whether to point or to shoot, before a boule. The rule is in lib/game.mjs. Styles: vote.css.
import { useState } from "react";
import { answerTime, forcerOf, votersOf, votesOf, wouldShoot } from "../lib/game.mjs";
import { listNames } from "../lib/reactions.mjs";

// Once the player at seat `me` has answered: who the team waits for, or what it will do whatever the others say.
export function waitText(g, me, away) {
  const by = votesOf(g),
    mates = votersOf(g, away).filter((i) => i !== me),
    awaited = mates.filter((i) => !(i in by)),
    all = [me, ...mates.filter((i) => i in by)],
    count = (answer) => all.filter((i) => by[i] === answer).length;
  // Those who do not know count for nothing.
  if (count(false) >= count(true) + awaited.length) return "On pointe";
  return `On attend ${listNames(awaited.map((i) => g.players[i].name))}…`;
}
// Everyone sees who shoots although a teammate wanted to point.
export function Forced({ g, me }) {
  const forcer = forcerOf(g);
  return (
    <div className="forced" role="status">
      {forcer === me ? "Tu forces le tir !" : `${g.players[forcer].name} force le tir !`}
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
// The first step of a boule: three buttons and nothing else, for the player in the ring and for the teammates. Under
// each one, the names of those who chose it. The next step comes with the answer.
export function Vote({ g, me, room, busy, cast }) {
  const by = votesOf(g);
  return (
    <div className="vote" role="group" aria-label="Tirer ou pointer ?">
      {[[false, "Pointer"], [true, "Tirer"], [null, "Je sais pas"]].map(([answer, text]) => {
        const names = Object.keys(by).map(Number).filter((i) => i !== me && by[i] === answer && g.players[i]);
        return (
          <button key={text} type="button" className="btn compact" disabled={busy} onClick={() => cast(answer)}>
            {answer !== null && <Countdown room={room} shoot={answer} />}
            {text}
            {names.length > 0 && <small>{listNames(names.map((i) => g.players[i].name))}</small>}
          </button>
        );
      })}
    </div>
  );
}

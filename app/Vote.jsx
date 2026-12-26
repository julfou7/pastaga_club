"use client";
// Teammates choose together whether to point or to shoot, before a boule. The rule is in lib/game.mjs. Styles: vote.css.
import { caller, forcerOf, isVoted, mayVote, votersOf, votesOf } from "../lib/game.mjs";
import { listNames } from "../lib/reactions.mjs";

// What a player said, in words: one wants to play that throw, or suggests it to the teammate who would.
function wish(g, i, me, shoot) {
  const own = caller(g, shoot) === i,
    who = i === me ? "Tu" : g.players[i].name;
  if (own) return `${who} ${i === me ? "veux" : "veut"} ${shoot ? "tirer" : "pointer"}`;
  return `${who} ${i === me ? "suggères" : "suggère"} ${shoot ? "le tir" : "de pointer"}`;
}
// Where the vote stands, in a few words, for the player at seat `me`.
export function voteText(g, me, away) {
  const by = votesOf(g),
    mates = votersOf(g, away).filter((i) => i !== me),
    said = mates.filter((i) => i in by);
  if (!isVoted(g, away)) return g.call ? "On tire !" : "Finalement, on pointe";
  // Enough of them want to point: whatever the others say, they do.
  const all = me in by ? [me, ...said] : said,
    settled = all.filter((i) => !by[i]).length * 2 >= mates.length + 1;
  if (!(me in by)) return settled ? "On pointe" : said.length ? "Et toi ?" : "Tirer ou pointer ?";
  if (settled) return said.some((i) => by[i] !== by[me]) ? "Pas d’accord : on pointe" : said.length ? "D’accord : on pointe" : "On pointe";
  return `On attend ${listNames(mates.filter((i) => !(i in by)).map((i) => g.players[i].name))}. Sans réponse, on pointe`;
}
// What each one answered, until the boule leaves. `team`: whether the player sees the vote. The opponents only see who
// shoots all the same.
export function Choices({ g, me, away, team }) {
  const by = team ? votesOf(g) : {},
    forcer = forcerOf(g),
    said = Object.keys(by).map(Number).filter((i) => i !== forcer && g.players[i]);
  if (!team && forcer < 0) return null;
  return (
    <div className="wishes" role="status">
      {said.map((i) => (
        <span key={`${i} ${by[i]}`} className={"wish" + (by[i] ? " shoot" : "")}>{wish(g, i, me, by[i])}</span>
      ))}
      {forcer >= 0
        ? <span key="forced" className="wish forced">{forcer === me ? "Tu forces le tir !" : `${g.players[forcer].name} force le tir !`}</span>
        : <span className="wishend">{voteText(g, me, away)}</span>}
    </div>
  );
}
// For the teammates of the player in the ring, who has the same choice among the commands.
export function Vote({ g, me, away, busy, cast }) {
  const mine = votesOf(g)[me];
  if (!mayVote(g, me, away)) return null;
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
          {shoot ? "Tirer" : "Pointer"}
        </button>
      ))}
    </div>
  );
}

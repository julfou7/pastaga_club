"use client";
// Teammates choose together whether to point or to shoot, before a boule. The rule is in lib/game.mjs. Styles: vote.css.
import { mayVote, votersOf, votesOf } from "../lib/game.mjs";
import { listNames } from "../lib/reactions.mjs";

// Where the vote stands, in one line, for the player at seat `me`.
export function voteText(g, me, away) {
  const by = votesOf(g),
    mates = votersOf(g, away).filter((i) => i !== me),
    said = mates.filter((i) => i in by),
    names = (list) => listNames(list.map((i) => g.players[i].name)),
    wants = (shoot) => {
      const who = said.filter((i) => by[i] === shoot);
      return who.length ? `${names(who)} ${who.length > 1 ? "veulent" : "veut"} ${shoot ? "tirer" : "pointer"}` : "";
    };
  // Enough of them want to point: whatever the others say, they do.
  const all = me in by ? [me, ...said] : said,
    settled = all.filter((i) => !by[i]).length * 2 >= mates.length + 1;
  if (!(me in by)) {
    if (!said.length) return "Tirer ou pointer ?";
    return [wants(true), wants(false)].filter(Boolean).join(", ") + (settled ? " : on pointe" : ". Et toi ?");
  }
  if (settled) return said.some((i) => by[i] !== by[me]) ? "Pas d’accord : on pointe" : said.length ? "D’accord : on pointe" : "On pointe";
  return `On attend ${names(mates.filter((i) => !(i in by)))}. Sans réponse, on pointe`;
}
// For the teammates of the player in the ring, who has the same choice among the commands.
export function Vote({ g, me, away, busy, cast }) {
  const mine = votesOf(g)[me];
  return (
    <div className="vote">
      <span role="status">{voteText(g, me, away)}</span>
      {mayVote(g, me, away) && <div role="group" aria-label="Tirer ou pointer ?">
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
      </div>}
    </div>
  );
}

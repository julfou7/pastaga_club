// An online game stops for as long as its players want: every person who is there has to agree, and to be back before it
// goes on (Julian, 2026-12-28). `g.halt`: { at, by, seq, yes } is a question asked by the seat `by`, `no` the seat that
// refused it. Once everyone agrees, `on` is true and `yes` holds the seats that are ready to go on.
import { isLive } from "./game.mjs";
import { isCup } from "./tournoi.mjs";

// How long the others have to answer the question, in ms. The game goes on meanwhile.
export const askFor = 30000;
// Once someone is ready to go on, how long before they may do so without the others, in ms.
export const waitFor = 5 * 60000;
// Not in the child mode on two devices, where nothing is timed.
export const mayHalt = (g) => !g.kid && (isLive(g) || g.phase === "end");
export const isHalted = (g) => !!g.halt?.on && mayHalt(g);
// Asked and still without a refusal. Only the server and `room.haltIn` know whether it is too late to answer.
export const isAsked = (g) => !!g.halt && !g.halt.on && g.halt.no === undefined && mayHalt(g);
// Who decides: the people. A child cannot read the question and follows the others, unless nobody else is left.
export function deciders(g) {
  const people = g.players.flatMap((p, i) => (p && !p.bot ? [i] : [])),
    grown = people.filter((i) => !g.players[i].kid);
  return grown.length ? grown : people;
}
// Seats still to answer. To stop, nobody waits for a player who is cut off. To go on, everyone has to be there.
export const awaited = (g, away) =>
  deciders(g).filter((i) => (g.halt.on ? away?.[i] || !g.halt.yes.includes(i) : !away?.[i] && !g.halt.yes.includes(i)));
// Nobody can ask again and again: once per boule.
export const hasAsked = (g, i) => g.halt?.by === i && !g.halt.on && g.halt.seq === g.seq;
export function ask(g, i, now) {
  g.halt = { at: now, by: i, seq: g.seq, yes: [i] };
}
export function agree(g, i) {
  if (deciders(g).includes(i) && !g.halt.yes.includes(i)) g.halt.yes.push(i);
}
// In a tournament, nobody plays for someone who is gone: the game stops by itself until both are back.
export const isDeserted = (g, away) => isCup(g) && mayHalt(g) && !isHalted(g) && deciders(g).some((i) => away?.[i]);
// Leaving during a pause counts, even if the others are cut off: they closed the game because everyone agreed to stop.
export const cutFor = (g, away) => (isHalted(g) ? null : away);

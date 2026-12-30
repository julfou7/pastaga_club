// Someone comes into an online room: what the others read, in the game or in a notification (lib/friends.mjs).
import { isCup } from "./tournoi.mjs";

export function arrivalText(game, i) {
  const { name, kid } = game.players[i],
    free = game.players.filter((p) => !p).length;
  return {
    title: kid ? "Un enfant est arrivé !" : `${name} est là !`,
    body: isCup(game) ? "Ton équipe de tournoi est au complet." : free > 1 ? `Il reste ${free} places.` : free ? "Il reste une place." : "Le salon est au complet.",
  };
}
// The seat of whoever came in between two states of a room, or -1. The draw of the teams moves everyone, and a player
// may change their name: only one more person counts.
export function arrived(before, after, me) {
  if (before?.phase !== "lobby" || after?.phase !== "lobby") return -1;
  const people = (g) => g.players.filter((p) => p && !p.bot).length,
    known = before.players.map((p) => p?.name);
  if (people(after) <= people(before)) return -1;
  const others = after.players.flatMap((p, i) => (p && !p.bot && i !== me ? [i] : []));
  // Two players may have the same name: the last one to have it is then as good as the other.
  return others.findLast((i) => !known.includes(after.players[i].name)) ?? others.at(-1) ?? -1;
}

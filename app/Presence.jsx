import { Bot } from "lucide-react";
import { statsOf } from "../lib/stats.mjs";
// The first names of the computers look like nicknames: this follows them wherever they are written.
// `short`: only the robot, where the word has no room.
export const BotTag = ({ short }) => (
  <em className={"bottag" + (short ? " short" : "")} aria-label="Ordi">
    <Bot size={13} aria-hidden />
    {!short && "Ordi"}
  </em>
);
// Name of a player, with the tag of the computers.
export const Named = ({ p, short }) => (
  <>
    {p.name}
    {p.bot && (
      <>
        {" "}
        <BotTag short={short} />
      </>
    )}
  </>
);
// Games won and lost by a person, beside their name. Nothing for a computer, nor for a game opened
// before the figures were shared.
export function Balance({ stats }) {
  if (!stats) return null;
  stats = statsOf(stats); // a room opened before a reset still has the old ones
  const lost = stats.games - stats.wins;
  return (
    <span className="balance" role="img" aria-label={`${stats.wins} victoire${stats.wins > 1 ? "s" : ""}, ${lost} défaite${lost > 1 ? "s" : ""}`}>
      <b>{stats.wins}</b> - <i>{lost}</i>
    </span>
  );
}
// Says who really plays a seat online: a connected person, an absent one, or the computer.
export const isCut = (p, away) => !p.bot && !!away;
export function Presence({ p, away, waiting }) {
  if (p.bot) return <BotTag />;
  const [state, label] = isCut(p, away)
    ? ["away", waiting ? "Déco, en attente de reco" : "Déco"]
    : ["here", "En ligne"];
  return (
    <em className={"presence " + state}>
      <i aria-hidden />
      <span>{label}</span>
    </em>
  );
}

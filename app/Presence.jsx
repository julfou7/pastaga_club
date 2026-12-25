import { Bot } from "lucide-react";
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

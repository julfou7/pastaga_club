import { Bot } from "lucide-react";
// Says who really plays a seat online: a connected person, an absent one, or the computer.
export const isCut = (p, away) => !p.bot && !!away;
export function Presence({ p, away, waiting }) {
  const [state, label] = p.bot
    ? ["bot", "Ordi"]
    : isCut(p, away)
      ? ["away", waiting ? "Déco, en attente de reco" : "Déco"]
      : ["here", "En ligne"];
  return (
    <em className={"presence " + state}>
      {p.bot ? <Bot size={14} aria-hidden /> : <i aria-hidden />}
      <span>{label}</span>
    </em>
  );
}

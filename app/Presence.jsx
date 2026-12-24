import { Bot } from "lucide-react";
// Says who really plays a seat online: a connected person, an absent one, or the computer.
export function Presence({ p, away }) {
  const [state, label] = p.bot
    ? ["bot", "Ordi"]
    : away
      ? ["away", "Déco"]
      : ["here", "En ligne"];
  return (
    <em className={"presence " + state}>
      {p.bot ? <Bot size={14} aria-hidden /> : <i aria-hidden />}
      <span>{label}</span>
    </em>
  );
}

"use client";
// The end of a mène: who scored, and the button that starts the next one. Styles: mene.css.
import { Check, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { fmtGap, isDuel, ranking, sideName } from "../lib/game.mjs";
import { isKeen, lateFor, leastPause, scorersOf } from "../lib/pause.mjs";
import { Named } from "./Presence";

const listed = (names) => new Intl.ListFormat("fr", { type: "conjunction" }).format(names);
const count = (n) => `${n}\u00a0point${n > 1 ? "s" : ""}`;
// True until the result has been on screen long enough.
export function usePause() {
  const [held, setHeld] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setHeld(false), leastPause);
    return () => clearTimeout(t);
  }, []);
  return held;
}
// What decided the mène, in one sentence.
export function reasonOf(g) {
  const { team, reason } = g.result;
  if (reason === "But nul") return team < 0 ? "Le bouchon est sorti." : "Le bouchon est sorti : chaque boule pas encore jouée vaut un point.";
  if (team < 0) return "Les deux meilleures boules sont à égalité.";
  const all = ranking(g),
    other = all.find((b) => b.team !== team);
  return `Le point à ${fmtGap(all[0].d)}, ${other ? `contre ${fmtGap(other.d)}` : "sans boule"} en face.`;
}
function Scorers({ g }) {
  const { team } = g.result,
    scorers = isDuel(g) ? [] : scorersOf(g);
  return (
    <div className="scorers">
      {scorers.length > 0 && (
        <ul aria-label="Points par joueur">
          {scorers.map(({ i, n }) => (
            <li key={i} className={"t" + team}>
              <Named p={g.players[i]} short />
              <b>+{n}</b>
            </li>
          ))}
        </ul>
      )}
      <p>{reasonOf(g)}</p>
    </div>
  );
}
// `me`: seat of this player, online only. `secs`: time left to the others, once someone is ready.
export function Onward({ g, me, away, secs, busy, next }) {
  const held = usePause(),
    ready = isKeen(g, me),
    late = lateFor(g, away).filter((i) => i !== me),
    names = (seats) => listed(seats.map((i) => g.players[i].name)),
    keen = (g.keen ?? []).filter((i) => i !== me);
  return (
    <div className="onward">
      <button className={"btn gold" + (held ? " filling" : "")} disabled={busy || held || ready} onClick={next}>
        {ready && <Check />}
        {ready ? "C’est bon" : "Mène suivante"}
      </button>
      {me >= 0 && (ready || keen.length + late.length > 0) && (
        <p role="status">
          {ready
            ? late.length ? `On attend ${names(late)}` : "C’est parti !"
            : keen.length ? `${names(keen)} t’${keen.length > 1 ? "attendent" : "attend"}` : "On attend tout le monde"}
          {g.keen?.length > 0 && (late.length > 0 || !ready) && <span aria-hidden> · {secs} s</span>}
        </p>
      )}
    </div>
  );
}
export function MeneEnd({ g, results, roles, tip, onward, menu }) {
  const { team, n } = g.result,
    duel = isDuel(g);
  return (
    <div className="veil resultveil">
      <div className="panel small meneend">
        <button className="round close" aria-label="Menu de la partie" onClick={menu}>
          <Menu />
        </button>
        <div className="eyebrow">Fin de la mène {g.round}</div>
        <h2 className={team < 0 ? "" : "t" + team}>
          {team < 0 ? "Personne ne marque" : <>{sideName(g, team)} {duel ? "marque" : "marquent"} <b>{count(n)}</b>&nbsp;!</>}
        </h2>
        <Scorers g={g} />
        {results}
        <p>{sideName(g, g.lead)} {duel ? "ouvre" : "ouvrent"} la prochaine mène.</p>
        {roles}
        {tip}
        {onward}
      </div>
    </div>
  );
}

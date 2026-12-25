import { ChevronRight, Ruler, X } from "lucide-react";
import { fmtGap, ranking, sideName } from "../lib/game.mjs";
import { liveOf } from "../lib/stats.mjs";
import { Balance, Named } from "./Presence";

const share = (n, of) => (of ? `${n}/${of}` : "–");
// `own`: seat and figures of the player of this device.
// Figures of the game in progress, side against side. The best one of each line stands out.
export function LiveStats({ g, score, close, measure, see, own }) {
  const sides = [liveOf(g, 0), liveOf(g, 1)];
  // Name of the line, what to show, and what makes it better.
  const lines = [
    ["Boules jouées", (s) => s.boules],
    ["Écart moyen au point", (s) => (s.gap == null ? "–" : fmtGap(s.gap)), (s) => (s.gap == null ? null : -s.gap)],
    ["Tirs réussis", (s) => share(s.hits, s.shots), (s) => (s.shots ? s.hits / s.shots : null)],
    ["Carreaux", (s) => s.carreaux, (s) => s.carreaux],
    ["Biberons", (s) => s.biberons, (s) => s.biberons],
    ["Meilleure mène", (s) => (s.best ? "+" + s.best : "–"), (s) => s.best],
  ];
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Stats de la partie" className="panel small livestats">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Stats en direct</h2>
        <table>
          <thead>
            <tr>
              <td />
              {[0, 1].map((t) => (
                <th key={t} scope="col" className={"t" + t}>
                  <span>{sideName(g, t)}</span>
                  <strong>{score[t]}</strong>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map(([name, show, worth]) => {
              const [a, b] = sides.map((s) => worth?.(s) ?? null),
                best = a == null || b == null || a === b ? -1 : a > b ? 0 : 1;
              return (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {sides.map((s, t) => (
                    <td key={t} className={"t" + t + (best === t ? " best" : "")}>
                      <span>{show(s)}</span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {/* Everyone in the game, each on their side: a tap opens their profile. */}
        <div className="whoplays" role="group" aria-label="Les joueurs">
          {[0, 1].map((t) => (
            <div key={t} className={"t" + t}>
              {g.players.map(
                (p, i) =>
                  p &&
                  i % 2 === t && (
                    <button key={i} onClick={() => see(i)} aria-label={`Voir le profil de ${p.name}${p.bot ? ", ordi" : ""}`}>
                      <span className="named">
                        <span>{p.name}</span>
                        {!p.bot && <Balance stats={own?.seat === i ? own.stats : p.stats} />}
                      </span>
                      {p.bot && <Named p={{ name: "", bot: true }} short />}
                      <ChevronRight size={16} aria-hidden />
                    </button>
                  ),
              )}
            </div>
          ))}
        </div>
        {!!ranking(g).length && (
          <button className="btn compact" onClick={measure}>
            <Ruler /> Mesurer les boules
          </button>
        )}
      </div>
    </div>
  );
}

"use client";
// The slate of the bar: three contracts, what they earn, and what is almost won. Rules: lib/contracts.mjs. Styles: slate.css.
import { Check, RefreshCw } from "lucide-react";
import { contracts, gain } from "../lib/contracts.mjs";
import { goalOf, leftText, skins } from "../lib/skins.mjs";
import { Thing } from "./Thing";

const Bar = ({ share }) => (
  <span className="xpbar">
    <i style={{ width: 100 * share + "%" }} />
  </span>
);
// Something still to win, in outline: what is left first, since that is what makes one play again.
export const Chase = ({ near, open }) => {
  const { item, share } = near,
    Box = open ? "button" : "div";
  return (
    <Box className="chase" onClick={open}>
      <Thing item={item} shade />
      <span>
        <b>{leftText(near)}</b>
        <small>{item.name}</small>
        <Bar share={share} />
      </span>
    </Box>
  );
};
// At the end of a game: the contract just done, or else what is the closest.
export const Reached = ({ met, near, open }) =>
  met?.length ? (
    <button className="chase met" onClick={open}>
      <i className="tick">
        <Check />
      </i>
      <span>
        <b>{met.length > 1 ? `${met.length} contrats remplis !` : "Contrat rempli !"}</b>
        <small>{met.length > 1 ? `+${met.length * gain} points d’expérience` : contracts[met[0]]?.text}</small>
      </span>
    </button>
  ) : (
    near && <Chase near={near} open={open} />
  );
export function Slate({ slate, change, near, facts }) {
  const next = Object.values(skins).filter((one) => one.how?.kind === "contrats" && !one.soon && !facts.kept.includes(one.id)).sort((a, b) => a.how.n - b.how.n)[0],
    goal = next && goalOf(next, facts.numbers);
  return (
    <div className="slate">
      <ul className="tickets">
        {slate.open.map((id) => (
          <li key={id}>
            <b>{contracts[id].text}</b>
            {slate.spare && (
              <button type="button" className="round" aria-label={`Changer ce contrat : ${contracts[id].text}`} title="Changer ce contrat" onClick={() => change(id)}>
                <RefreshCw />
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="note">
        En jouant une partie normale, gagnée ou perdue. {slate.spare ? "Tu peux en changer un." : "Tu pourras en changer un après ta prochaine partie."}
      </p>
      {next && (
        <div className="chase wide">
          <Thing item={next} />
          <span>
            <b>{next.name}</b>
            <small>
              {goal.now} contrat{goal.now > 1 ? "s" : ""} sur {goal.n}
            </small>
            <Bar share={goal.share} />
          </span>
        </div>
      )}
      {near.length > 0 && (
        <>
          <h3>Presque à toi</h3>
          <div className="chases">
            {near.map((one) => (
              <Chase key={one.item.id} near={one} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

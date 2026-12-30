"use client";
// The bag of the player at the end of a game: they unzip it and take out what they have just won, one thing at a time.
// Styles: slate.css.
import { useEffect, useRef, useState } from "react";
import { quipOf } from "../lib/quips.mjs";
import { fx } from "../lib/sound.mjs";
import { tellSouvenir } from "../lib/souvenirs.mjs";
import { Bag } from "./Bags";
import { Thing } from "./Thing";

const fresh = {
  boules: "Nouvelles boules", rond: "Nouveau rond", but: "Nouveau cochonnet", sac: "Nouvelle sacoche", maillot: "Nouveau maillot",
  haut: "Nouveau haut", bas: "Nouveau bas", pieds: "Nouvelles chaussures", chapeau: "Nouveau couvre-chef", lunettes: "Nouvelles lunettes",
  poitrail: "Nouveau sponsor", dossard: "Nouveau sponsor", manches: "Nouveau sponsor",
};
const puts = { boules: "Jouer avec", rond: "Jouer avec", but: "Jouer avec", sac: "La prendre", lunettes: "Les mettre", pieds: "Les mettre" };
const opening = 750; // ms, as long as the zip in slate.css
const Zip = () => (
  <svg className="zip" viewBox="0 0 260 44" aria-hidden="true">
    <path className="tape" d="M6 22H254" />
    <path className="teeth" d="M10 22H250" />
    <g className="tab">
      <rect x="4" y="9" width="24" height="26" rx="6" />
      <path d="M28 22H46" />
      <circle cx="51" cy="22" r="7" />
    </g>
  </svg>
);
// `haul`: { item, ids, souvenir } of each thing. `taken`: called with the ids of each thing as it comes out. `wear`: puts one on.
export function Haul({ haul, bag, name, taken, wear, close }) {
  const [at, setAt] = useState(-1),
    [pulling, setPulling] = useState(false),
    wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  const one = haul[at],
    note = one && (quipOf(one.item.slot, one.item.id.split(":").at(-1)) || one.item.note),
    many = haul.length > 1,
    last = at === haul.length - 1;
  // Noted one by one: what a return game leaves in the bag comes out at the next end.
  function take(n) {
    taken(haul[n].ids);
    setAt(n);
  }
  function unzip() {
    if (pulling) return;
    setPulling(true);
    fx("cloth", { near: 1 });
    wait.current = setTimeout(() => take(0), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : opening);
  }
  const next = () => (last ? close() : take(at + 1));
  return (
    <div className="veil giftveil" role="dialog" aria-modal="true" aria-label={one ? one.item.name : "Ta sacoche à ouvrir"}>
      <div className={"panel small gift haul" + (one ? " out" : "") + (pulling ? " pulling" : "")} key={at}>
        <div className="eyebrow">{one ? (fresh[one.item.slot] ?? "Nouveau") + (many ? ` · ${at + 1} sur ${haul.length}` : "") : "Dans ta sacoche"}</div>
        <h2>{one ? one.item.name : many ? `${haul.length} choses à déballer !` : "Il y a du nouveau !"}</h2>
        {one ? (
          <div className="giftstage">
            <i className="rays" />
            <span className="prize">
              <Thing item={one.item} name={name} />
            </span>
          </div>
        ) : (
          <button type="button" className="giftstage" aria-label="Ouvrir la sacoche" onClick={unzip}>
            <Bag id={bag} />
            <Zip />
          </button>
        )}
        {one ? (
          <>
            {one.souvenir && <span className="giftbadge">{tellSouvenir(one.souvenir)}</span>}
            {note && <p>{note}</p>}
            <button className="btn gold" autoFocus onClick={() => { wear(one.item); next(); }}>
              {puts[one.item.slot] ?? "Le mettre"}
            </button>
            <button className="link" onClick={next}>
              {last ? "Plus tard" : "Voir la suite"}
            </button>
          </>
        ) : (
          <button className="btn gold" autoFocus onClick={unzip}>
            Ouvrir
          </button>
        )}
      </div>
    </div>
  );
}

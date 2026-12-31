"use client";
// The bag of the player at the end of a game: they unzip it and take out what they have just won, one thing at a time.
// Styles: slate.css.
import { useEffect, useRef, useState } from "react";
import { quipOf } from "../lib/quips.mjs";
import { fx } from "../lib/sound.mjs";
import { goalOf } from "../lib/skins.mjs";
import { tellSouvenir } from "../lib/souvenirs.mjs";
import { Thing } from "./Thing";

const fresh = {
  boules: "Nouvelles boules", rond: "Nouveau rond", but: "Nouveau cochonnet", sac: "Nouvelle sacoche", maillot: "Nouveau maillot",
  haut: "Nouveau haut", bas: "Nouveau bas", pieds: "Nouvelles chaussures", chapeau: "Nouveau couvre-chef", lunettes: "Nouvelles lunettes",
  stries: "Nouvelles stries", poincon: "Nouveau poinçon", nom: "Nouvelle gravure", creux: "Nouvelles lettres", repere: "Nouveau repère",
  poitrail: "Nouveau sponsor", dossard: "Nouveau sponsor", manches: "Nouveau sponsor",
};
const puts = { boules: "Jouer avec", rond: "Jouer avec", but: "Jouer avec", sac: "La prendre", lunettes: "Les mettre", pieds: "Les mettre", stries: "Les graver", poincon: "Le frapper", nom: "Le graver", creux: "Le graver", repere: "Le graver" };
const opening = 1050; // ms, as long as the zip then the lid in slate.css
// The same bag for all: those a player leaves by the court do not all have a zip (a sock, a wooden box).
const Satchel = () => (
  <svg className="satchel" viewBox="0 0 240 214" aria-hidden="true">
    <path className="strap" d="M76 56C76 2 164 2 164 56" />
    <path className="strap in" d="M76 56C76 2 164 2 164 56" />
    <path className="inside" d="M32 90Q36 66 60 66H180Q204 66 208 90Z" />
    <path className="lid" d="M28 90Q32 48 72 46H168Q208 48 212 90Z" />
    <path className="hide" d="M28 88H212L221 184Q222 206 200 206H40Q18 206 19 184Z" />
    <path className="patch" d="M20 172Q50 174 52 205H40Q18 206 19 184ZM220 172Q190 174 188 205H200Q222 206 221 184Z" />
    <path className="seam" d="M38 108L33 164M202 108L207 164" />
    <rect className="label" x="62" y="122" width="116" height="52" rx="9" />
    <text x="120" y="145">PASTAGA</text>
    <text x="120" y="165">CLUB</text>
    <path className="tape" d="M32 90H208" />
    <path className="teeth" d="M34 90H206" />
    <g className="tab">
      <rect x="28" y="79" width="20" height="22" rx="5" />
      <path d="M38 98V108" />
      <rect x="31" y="107" width="14" height="24" rx="7" />
    </g>
  </svg>
);
// `haul`: { item, ids, souvenir } of each thing. `taken`: called with the ids of each thing as it comes out. `wear`: puts one on.
export function Haul({ haul, name, taken, wear, close }) {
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
        {one && <p className="why">{goalOf(one.item, {}).text}</p>}
        {one ? (
          <div className="giftstage">
            <i className="rays" />
            <span className="prize">
              <Thing item={one.item} name={name} />
            </span>
          </div>
        ) : (
          <button type="button" className="giftstage" aria-label="Ouvrir la sacoche" onClick={unzip}>
            <Satchel />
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

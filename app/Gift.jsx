"use client";
// A gift of the daily challenge, of a campaign or of the tournament: what the next one asks, then the parcel to open. Rules: lib/gifts.mjs.
// Styles: gift.css.
import { useState } from "react";
import { fromOf, nextGift, wonText } from "../lib/gifts.mjs";
import { FlatBoule, Jacket } from "./Skins";
import { Ring } from "./Rings";
import { ShirtBack } from "./Shirt";

const Parcel = () => (
  <svg className="parcel" viewBox="0 0 220 200" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    <g className="ink">
      <path d="M110 58C62 58 28 92 28 134S62 190 110 190S192 176 192 134S158 58 110 58Z" fill="#d9a566" />
      <path d="M110 62C92 50 74 30 66 10L88 22L104 6L118 22L140 8L150 14C142 34 128 50 110 62Z" fill="#e6b97d" />
    </g>
    <path d="M62 98C80 86 92 78 104 66M158 98C142 88 130 78 118 66M52 150C66 162 82 170 98 173M168 150C156 160 146 166 134 170" fill="none" stroke="#9b6a33" strokeWidth="4" />
    <path d="M106 72L94 100M114 72L128 98" stroke="#c22b20" strokeWidth="7" />
    <path className="ink" d="M110 66C88 46 66 60 82 74C92 80 104 74 110 66C132 46 154 60 138 74C128 80 116 74 110 66Z" fill="#e0342b" />
  </svg>
);
// In the menu of a mode: the parcel that waits, or the way to the next one. Nothing once they are all won.
export function GiftCard({ mode, state, waiting, open }) {
  if (waiting)
    return (
      <button type="button" className="giftcard ready" onClick={open}>
        <Parcel />
        <span>
          <b>{waiting > 1 ? `${waiting} paquets t’attendent !` : "Un paquet t’attend !"}</b>
          <small>Touche pour l’ouvrir</small>
        </span>
      </button>
    );
  const next = nextGift(mode, state);
  if (!next) return null;
  const { goal, left } = next;
  return (
    <div className="giftcard">
      <Parcel />
      <span>
        <span className="giftline">
          <b>Prochain cadeau</b>
          <small>
            {goal.now}/{goal.n}
          </small>
        </span>
        <span className="xpbar">
          <i style={{ width: 100 * goal.share + "%" }} />
        </span>
        <small>{left}</small>
      </span>
    </div>
  );
}
const scraps = [[2, 14, -20], [89, 10, 30], [-2, 71, 15], [92, 66, -35], [10, 86, 40], [82, 86, 10]];
const fresh = { rond: "Nouveau rond", but: "Nouveau cochonnet", maillot: "Nouveau maillot" };
const plain = { motif: "motif-aucun", encre: "encre-creux", stries: "stries-lisse" };
// `opened`: called when the parcel is torn, `wear`: to play with it, `close`: when done with this one. `name`: printed on a shirt.
export function GiftBox({ gift, name, mode, opened, wear, close }) {
  const [out, setOut] = useState(false),
    ring = gift.slot === "rond";
  const unwrap = () => {
    setOut(true);
    opened(gift.id);
  };
  return (
    <div className="veil giftveil" role="dialog" aria-modal="true" aria-label={out ? gift.name : "Un paquet à ouvrir"}>
      <div className={"panel small gift" + (out ? " out" : "")} key={String(out)}>
        <div className="eyebrow">{out ? (fresh[gift.slot] ?? "Nouvelles boules") : wonText(gift)}</div>
        <h2>{out ? gift.name : "Tu as un paquet !"}</h2>
        {out ? (
          <div className="giftstage">
            <i className="rays" />
            {scraps.map(([x, y, r], i) => (
              <i key={i} className="scrap" style={{ left: x + "%", top: y + "%", rotate: r + "deg", "--k": i }} />
            ))}
            <span className={"prize" + (ring ? " ring" : "")}>
              {ring ? <Ring id={gift.id} /> : gift.slot === "but" ? <Jacket id={gift.id} /> : gift.slot === "maillot" ? <ShirtBack id={gift.id} name={name || "Marcel"} /> : <FlatBoule look={{ ...plain, boules: gift.id }} name="" />}
            </span>
          </div>
        ) : (
          <button type="button" className="giftstage" aria-label="Ouvrir le paquet" onClick={unwrap}>
            <Parcel />
          </button>
        )}
        {out ? (
          <>
            <span className="giftbadge">Se gagne seulement {fromOf(mode)}</span>
            {gift.note && <p>{gift.note}</p>}
            <button className="btn gold" autoFocus onClick={() => wear(gift)}>
              {gift.slot === "maillot" ? "Le mettre" : "Jouer avec"}
            </button>
            <button className="link" onClick={close}>
              Plus tard
            </button>
          </>
        ) : (
          <button className="btn gold" autoFocus onClick={unwrap}>
            Ouvrir
          </button>
        )}
      </div>
    </div>
  );
}

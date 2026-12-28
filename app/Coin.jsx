"use client";
// The draw at the start of a game: the badge between the two sides turns into a coin that is tossed, and falls on the
// side that throws the jack first. The result is already in the game (`startTurn`): online, everyone sees the same.
// When it leaves: `coinAt` in lib/intro.mjs. Styles: coin.css.
import { useEffect, useRef } from "react";
import { coin, drawOf, jackOf } from "../lib/intro.mjs";
import { fx } from "../lib/sound.mjs";

// A cicada for Les Cigales, a crazy face for Les Fadas.
const Cicada = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <g stroke="#071c43" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M40 24 33 13M60 24 67 13" fill="none" />
      <path d="M50 38C63 44 65 70 50 90 35 70 37 44 50 38Z" fill="#ffca1c" />
      <path d="M41 60h18M43 71h14" fill="none" strokeWidth="3.500" />
      <path d="M44 38C26 42 14 62 20 84 36 78 46 60 47 42ZM56 38C74 42 86 62 80 84 64 78 54 60 53 42Z" fill="#fff6dd" />
      <path d="M33 34C33 20 67 20 67 34 67 44 33 44 33 34Z" fill="#ffca1c" />
      <circle cx="33" cy="31" r="6.500" fill="#fff" />
      <circle cx="67" cy="31" r="6.500" fill="#fff" />
    </g>
    <circle cx="33" cy="31" r="2.500" fill="#071c43" />
    <circle cx="67" cy="31" r="2.500" fill="#071c43" />
  </svg>
);
const Crazy = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <g stroke="#071c43" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M22 40 12 24 28 27 30 11 42 22 50 8 58 22 70 11 72 27 88 24 78 40Z" fill="#fff6dd" />
      <circle cx="50" cy="54" r="33" fill="#ffca1c" />
      <circle cx="37" cy="47" r="11" fill="#fff" />
      <circle cx="65" cy="49" r="7.500" fill="#fff" />
      <path d="M29 66C40 72 60 72 72 64 70 84 34 86 29 66Z" fill="#071c43" />
      <path d="M46 78C50 71 62 71 63 77 63 90 48 92 46 78Z" fill="#ff8fa3" strokeWidth="3" />
    </g>
    <path d="M37 47c2-2 5 0 4 3-1 4-8 4-9-1-1-6 8-9 12-4" fill="none" stroke="#071c43" strokeWidth="2.500" strokeLinecap="round" />
    <circle cx="66" cy="48" r="3" fill="#071c43" />
  </svg>
);
// `state`: from `coinAt`. Before the toss, it is the « VS » of the poster.
export function Coin({ g, state }) {
  const { team } = drawOf(g),
    before = useRef(state);
  useEffect(() => {
    if (before.current === state) return;
    before.current = state;
    if (state) fx(state === "spin" ? "coin" : "coindown");
  }, [state]);
  return (
    <strong className={"versus tossed " + state} style={{ "--spin": coin.spin + "ms", "--turns": team ? 5.5 : 5 }}>
      <span className="vs">VS</span>
      {state && (
        <span className="coin" aria-hidden="true">
          <i className="edge" />
          <i className="face c0">
            <Cicada />
          </i>
          <i className="face c1">
            <Crazy />
          </i>
        </span>
      )}
    </strong>
  );
}
// Who won, and the jack it brings. Its place is kept from the start, so that nothing moves when it comes, and the
// picture is already there. `me`: seat of the player of this device.
export function Drawn({ g, state, me }) {
  const { name } = drawOf(g),
    jack = jackOf(g, me);
  return (
    <p className={"drawn" + (state === "landed" ? " shown" : "")} role="status">
      <img src={`/boules/${jack.key}.webp`} width="200" height="200" alt="" />
      {state === "landed" && (
        <div>
          <strong>
            <b className={me === g.startTurn ? "me" : ""}>{name}</b> gagne le tirage
          </strong>
          <span>et lance {jack.whose}</span>
          <em>{jack.name}</em>
        </div>
      )}
    </p>
  );
}

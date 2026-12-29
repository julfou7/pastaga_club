"use client";
// The draw at the start of a game: the badge between the two sides turns into a coin that is tossed, and falls on the
// side that throws the jack first. Each face shows the jack of its team. The result is already in the game (`startTurn`): online, everyone sees the same.
// When it leaves: `coinAt` in lib/intro.mjs. Styles: coin.css.
import { useEffect, useRef } from "react";
import { coin, coinJacks, drawOf, jackOf } from "../lib/intro.mjs";
import { fx } from "../lib/sound.mjs";

// `state`: from `coinAt`. Before the toss, it is the « VS » of the poster.
export function Coin({ g, state }) {
  const { team } = drawOf(g),
    jacks = coinJacks(g),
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
          {jacks.map(({ key }, t) => (
            <i key={t} className={"face c" + t}>
              <img src={`/boules/${key}.webp`} width="200" height="200" alt="" />
            </i>
          ))}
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

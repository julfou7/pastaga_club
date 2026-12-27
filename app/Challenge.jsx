"use client";
// The challenge (lib/challenge.mjs): the button that asks to see a shot again, then what is written over the slow motion.
// Styles: challenge.css.
import { useMemo, useState } from "react";
import { FastForward, Video } from "lucide-react";
import { askTime, challengesLeft, detailOf, perTeam } from "../lib/challenge.mjs";
import { simulate } from "../lib/physics.mjs";
import { Named } from "./Presence";

function Marks({ left }) {
  return (
    <span className="marks" aria-hidden>
      {Array.from({ length: perTeam }, (_, i) => <span key={i} data-used={i >= left || undefined} />)}
    </span>
  );
}
// It empties until it is too late, like « Continuer » between two mènes. `since`: when the boules stopped.
export function Challenge({ left, since, busy, ask }) {
  const [style] = useState(() => ({ animationDuration: askTime + "ms", animationDelay: since - performance.now() + "ms" }));
  return (
    <button type="button" className="btn challenge" disabled={busy} onClick={ask} aria-label={`Challenge : revoir le tir au ralenti. Il en reste ${left}.`}>
      <span className="drain" style={style} />
      <Video />
      Challenge
      <Marks left={left} />
    </button>
  );
}
// `skip`: ends it, or null when everybody watches together.
export function Replay({ g, skip }) {
  const { by } = g.replay,
    text = useMemo(() => detailOf(g.last, simulate(g.last, "fine")).text, [g.last.id]),
    left = challengesLeft(g, by % 2);
  return (
    <div className="replay" role="status">
      <div className={"asked t" + (by % 2)}>
        <b><Video /> Challenge</b>
        <span><Named p={g.players[by]} short /></span>
        <Marks left={left} />
      </div>
      <div className="finding">
        <small>Tir de {g.players[g.last.actor].name}</small>
        <b>{text}</b>
      </div>
      {skip && (
        <button type="button" className="btn pass" onClick={skip}>
          Passer <FastForward />
        </button>
      )}
    </div>
  );
}

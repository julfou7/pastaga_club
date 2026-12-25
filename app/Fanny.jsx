import { useEffect, useMemo, useRef, useState } from "react";
import { clockOf, fannyOf, moves, scene, wordsOf } from "../lib/fanny.mjs";
import { fx } from "../lib/sound.mjs";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Played on each device once the boules have stopped, before the result. Nothing waits for it: online,
// the others may already be answering for the rematch.
export function Fanny({ g, mine, close }) {
  const [cast] = useState(() => fannyOf(g)),
    [still] = useState(calm),
    clock = clockOf(cast.lose.length),
    [words] = useState(() => wordsOf(g, mine, clock)),
    [at, setAt] = useState(still ? words.length - 1 : 0),
    drawing = useMemo(() => ({ __html: scene(cast) }), [cast]),
    stage = useRef(),
    end = useRef(close);
  useEffect(() => {
    end.current = close;
  });
  useEffect(() => {
    if (still) return;
    const { opens, first, each, slap } = clock,
      parts = moves(cast).flatMap(({ select, frames, total }) =>
        [...stage.current.querySelectorAll(select)].map((el) => el.animate(frames, { duration: total, fill: "both" }))),
      later = [
        ...words.map((_, i) => [words[i][0], () => setAt(i)]),
        [opens, () => fx("jack", { v: 5 })],
        [opens + 420, () => fx("jack", { v: 7 })],
        ...cast.lose.map((_, i) => [first + each * i, () => fx("tap")]),
        [slap, () => (fx("hit", { v: 6 }), fx("shake"))],
        [clock.ends, () => end.current()],
      ].map(([time, act]) => setTimeout(act, time));
    return () => {
      later.forEach(clearTimeout);
      parts.forEach((part) => part.cancel());
    };
  }, []);
  // Any key that would act on the game under the scene ends it instead.
  useEffect(() => {
    const key = (e) => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !["Escape", " ", "Enter"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) end.current();
    };
    addEventListener("keydown", key, true);
    return () => removeEventListener("keydown", key, true);
  }, []);
  const [zero, full] = [Math.min(...g.score), Math.max(...g.score)];
  return (
    <div className={"veil resultveil fanny" + (still ? " still" : "")} role="dialog" aria-label="La Fanny">
      <div className="fannytitle">
        <h2>Fanny !</h2>
        <b>{full} à {zero}</b>
      </div>
      <div ref={stage} className="fannystage" aria-hidden="true" dangerouslySetInnerHTML={drawing} />
      <div className="fannyfoot">
        <p key={at} role="status">{words[at][1]}</p>
        <button className="btn cream" onClick={close}>{at === words.length - 1 ? "Voir le résultat" : "Passer"}</button>
      </div>
    </div>
  );
}

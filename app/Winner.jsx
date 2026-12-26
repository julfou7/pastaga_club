import { useEffect, useRef } from "react";
import { timing } from "../lib/cameras.mjs";

// The winner in the ring, before the result: lib/court.js films him behind these words. Like the Fanny, it is played on
// each device and nothing waits for it. A touch anywhere or a key goes straight to the result.
export function Winner({ team, words, close }) {
  const end = useRef(close);
  useEffect(() => {
    end.current = close;
  });
  useEffect(() => {
    const later = setTimeout(() => end.current(), timing.victory),
      key = (e) => {
        if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !["Escape", " ", "Enter"].includes(e.key)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) end.current();
      };
    addEventListener("keydown", key, true);
    return () => {
      clearTimeout(later);
      removeEventListener("keydown", key, true);
    };
  }, []);
  return (
    <div className={"winner t" + team} role="dialog" aria-label="La victoire" onClick={close}>
      <h2 role="status">{words}</h2>
      <button className="btn cream compact">Voir le résultat</button>
    </div>
  );
}

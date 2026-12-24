import { useEffect, useRef, useState } from "react";
import { SmilePlus } from "lucide-react";
import { isReaction, pause, reactions, shownFor } from "../lib/reactions.mjs";

// Last reaction of each seat, for a few seconds, and the wait before this player's next one.
export function useReactions() {
  const [shown, setShown] = useState({}),
    [resting, setResting] = useState(false);
  const timers = useRef({});
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  function later(key, work, delay) {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(work, delay);
  }
  // A game opened before an update may not know a new reaction.
  function show(seat, id) {
    if (!isReaction(id)) return;
    setShown((s) => ({ ...s, [seat]: { id, key: (s[seat]?.key ?? 0) + 1 } }));
    later(seat, () => setShown((s) => ({ ...s, [seat]: { ...s[seat], id: null } })), shownFor);
  }
  function rest() {
    setResting(true);
    later("rest", () => setResting(false), pause);
  }
  return { shown, show, resting, rest };
}
export function Reaction({ of }) {
  if (!of?.id) return null;
  const { emoji, name, said } = reactions[of.id];
  return (
    <span key={of.key} className="reaction" role="img" aria-label={name}>
      <i>{emoji}</i>
      {said && name}
    </span>
  );
}
// A round button that opens the choice beside it. It closes as soon as one is sent.
export function ReactionPicker({ disabled, resting, react }) {
  const [open, setOpen] = useState(false),
    box = useRef();
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !box.current?.contains(e.target) && setOpen(false);
    // Before the board, where Escape opens the menu.
    const key = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key, true);
    };
  }, [open]);
  return (
    <div className="reacting" ref={box}>
      <button
        className="round"
        aria-label="Réagir"
        aria-expanded={open}
        disabled={disabled || resting}
        onClick={() => setOpen(!open)}
      >
        <SmilePlus />
      </button>
      {open && (
        <div className="reactions" role="group" aria-label="Choisis une réaction">
          {Object.entries(reactions).map(([id, { emoji, name, said }]) => (
            <button
              key={id}
              type="button"
              aria-label={name}
              title={name}
              onClick={() => {
                setOpen(false);
                react(id);
              }}
            >
              <i>{emoji}</i>
              {said && <small>{name}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

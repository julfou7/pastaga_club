import { useEffect, useRef, useState } from "react";
import { SmilePlus } from "lucide-react";
import { isReaction, kept, pause, reactions, shownFor } from "../lib/reactions.mjs";
import { fx } from "../lib/sound.mjs";

// Last reaction of each seat, for a few seconds, the latest ones of the game, and the wait before
// this player's next one.
export function useReactions() {
  const [shown, setShown] = useState({}),
    [log, setLog] = useState([]),
    [resting, setResting] = useState(false);
  const timers = useRef({}),
    count = useRef(0);
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  function later(key, work, delay) {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(work, delay);
  }
  // A game opened before an update may not know a new reaction.
  function show(seat, id) {
    if (!isReaction(id)) return;
    const one = { key: ++count.current, seat, id };
    setShown((s) => ({ ...s, [seat]: one }));
    setLog((l) => [...l, one].slice(-kept));
    later(seat, () => setShown((s) => ({ ...s, [seat]: null })), shownFor);
  }
  function rest() {
    setResting(true);
    later("rest", () => setResting(false), pause);
  }
  // Another room, other players.
  function clear() {
    setShown({});
    setLog([]);
  }
  return { shown, log, show, resting, rest, clear };
}
// Knocks when someone else reacts. One sound at most in this time, however many players react, and
// none while this player measures a throw.
const ringEvery = 1500;
export function useKnock(log, me, silent) {
  const last = log.at(-1),
    heard = useRef(last?.key),
    rung = useRef(-Infinity);
  useEffect(() => {
    if (!last || heard.current === last.key) return;
    heard.current = last.key;
    const now = performance.now();
    if (silent || last.seat === me || now - rung.current < ringEvery) return;
    rung.current = now;
    fx("talk");
  }, [last?.key]);
}
// Reactions of the moment, in large, away from the ground where one aims.
export function Bursts({ players, shown }) {
  return (
    <div className="bursts" aria-live="polite">
      {players.map((p, i) => {
        if (!shown[i]) return null;
        const { emoji, name, said } = reactions[shown[i].id];
        return (
          <div key={shown[i].key} className={"burst t" + (i % 2)}>
            <i role="img" aria-label={name}>{emoji}</i>
            <b>{p.name}</b>
            {said && <small>{name}</small>}
          </div>
        );
      })}
    </div>
  );
}
function Choice({ disabled, react }) {
  return (
    <div className="reactions" role="group" aria-label="Choisis une réaction">
      {Object.entries(reactions).map(([id, { emoji, name, said }]) => (
        <button
          key={id}
          type="button"
          aria-label={name}
          title={name}
          disabled={disabled}
          onClick={(e) => {
            // After a click, the space bar must throw, not send the same reaction again.
            if (e.detail) e.currentTarget.blur();
            react(id);
          }}
        >
          <i>{emoji}</i>
          {said && <small>{name}</small>}
        </button>
      ))}
    </div>
  );
}
// On a computer: the latest reactions and the choice, always in sight on the left.
export function Talk({ players, log, disabled, react }) {
  return (
    <section className="talk" aria-label="Réactions">
      {log.length ? (
        <ol>
          {log.map(({ key, seat, id }) => (
            <li key={key} className={"t" + (seat % 2)}>
              <b>{players[seat]?.name}</b>
              <i role="img" aria-label={reactions[id].name}>{reactions[id].emoji}</i>
              {reactions[id].said && reactions[id].name}
            </li>
          ))}
        </ol>
      ) : (
        <p>Fais réagir la partie !</p>
      )}
      <Choice disabled={disabled} react={react} />
    </section>
  );
}
// Elsewhere: a round button that opens the choice beside it. It closes as soon as one is sent.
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
        <Choice
          react={(id) => {
            setOpen(false);
            react(id);
          }}
        />
      )}
    </div>
  );
}

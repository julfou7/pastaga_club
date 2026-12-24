import { useEffect, useRef, useState } from "react";
import { ChevronDown, SendHorizontal, SmilePlus } from "lucide-react";
import { cleanLine, isReaction, kept, lineMax, linePause, pause, reactions, readFor, shownFor } from "../lib/reactions.mjs";
import { fx } from "../lib/sound.mjs";

// Chat of an online game: reactions and written messages. What each seat said last, for a few
// seconds, the latest lines, and the wait before this player's next one. Nothing is stored.
export function useReactions() {
  const [shown, setShown] = useState({}),
    [log, setLog] = useState([]),
    [resting, setResting] = useState(false),
    [waiting, setWaiting] = useState(false),
    // Last line seen in the chat of a phone, where the lines are folded.
    [read, setRead] = useState(0);
  const timers = useRef({}),
    count = useRef(0);
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  function later(key, work, delay) {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(work, delay);
  }
  function add(seat, what, time) {
    const one = { key: ++count.current, seat, ...what };
    setShown((s) => ({ ...s, [seat]: one }));
    setLog((l) => [...l, one].slice(-kept));
    later(seat, () => setShown((s) => ({ ...s, [seat]: null })), time);
  }
  // A game opened before an update may not know a new reaction.
  const show = (seat, id) => isReaction(id) && add(seat, { id }, shownFor);
  function tell(seat, text) {
    const line = cleanLine(text);
    if (line) add(seat, { text: line }, readFor);
  }
  function rest() {
    setResting(true);
    later("rest", () => setResting(false), pause);
  }
  function pauseLine() {
    setWaiting(true);
    later("line", () => setWaiting(false), linePause);
  }
  // Another room, other players.
  function clear() {
    setShown({});
    setLog([]);
  }
  return { shown, log, show, tell, resting, rest, waiting, pauseLine, read, setRead, clear };
}
// Knocks when someone else talks. One sound at most in this time, however many lines arrive, and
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
// What was just said, in large, away from the ground where one aims.
export function Bursts({ players, shown }) {
  return (
    <div className="bursts" aria-live="polite">
      {players.map((p, i) => {
        if (!shown[i]) return null;
        const { key, id, text } = shown[i],
          team = " t" + (i % 2);
        if (text)
          return (
            <p key={key} className={"line" + team}>
              <b>{p.name}</b> {text}
            </p>
          );
        const { emoji, name, said } = reactions[id];
        return (
          <div key={key} className={"burst" + team}>
            <i role="img" aria-label={name}>{emoji}</i>
            <b>{p.name}</b>
            {said && <small>{name}</small>}
          </div>
        );
      })}
    </div>
  );
}
// The latest lines, the reactions and the field to write. On a computer, always in sight on the
// left. `sent` is called once something has left, `more` is a button before the field.
export function Talk({ players, chat, busy, react, say, sent, locked, more, hint = "Écris ici…" }) {
  const { log, resting, waiting } = chat,
    [text, setText] = useState(""),
    lines = useRef(),
    form = useRef(),
    last = log.at(-1)?.key;
  useEffect(() => {
    if (lines.current) lines.current.scrollTop = lines.current.scrollHeight;
  }, [last]);
  function send() {
    if (waiting || !cleanLine(text) || !say(text)) return;
    setText("");
    // The keyboard goes back to the game.
    form.current.elements.line.blur();
    sent?.();
  }
  return (
    <section className="talk" aria-label="Chat">
      {log.length ? (
        <ol ref={lines}>
          {log.map(({ key, seat, id, text }) => (
            <li key={key} className={"t" + (seat % 2)}>
              <b>{players[seat]?.name}</b>{" "}
              {text ?? (
                <>
                  <i role="img" aria-label={reactions[id].name}>{reactions[id].emoji}</i>
                  {reactions[id].said && " " + reactions[id].name}
                </>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>Dis quelque chose !</p>
      )}
      <div className="reactions" role="group" aria-label="Choisis une réaction">
        {Object.entries(reactions).map(([id, { emoji, name, said }]) => (
          <button
            key={id}
            type="button"
            aria-label={name}
            title={name}
            disabled={busy || resting}
            onClick={(e) => {
              // After a click, the space bar must throw, not send the same reaction again.
              if (e.detail) e.currentTarget.blur();
              if (react(id)) sent?.();
            }}
          >
            <i>{emoji}</i>
            {said && <small>{name}</small>}
          </button>
        ))}
      </div>
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {more}
        {/* Not an input: over one, Chrome adds a bar of passwords and cards above the keyboard of a
            phone, which it does not report and which hid the field. */}
        <textarea
          name="line"
          rows={1}
          disabled={locked}
          aria-label="Ton message"
          placeholder={hint}
          value={text}
          maxLength={lineMax}
          autoComplete="off"
          enterKeyHint="send"
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          onChange={(e) => {
            // Some keyboards of phones only tell that a new line was typed.
            if (e.nativeEvent.inputType === "insertLineBreak") send();
            else setText(e.target.value.replace(/\s*\n\s*/g, " "));
          }}
        />
        <button type="submit" aria-label="Envoyer" disabled={waiting || !cleanLine(text)}>
          <SendHorizontal size={19} />
        </button>
      </form>
    </section>
  );
}
// Elsewhere, only the field stays in sight, always ready: at the very bottom of the screen, or at
// the top of a phone held sideways. The latest lines open over it and the reactions under it, so that
// whatever a phone adds above its keyboard covers the reactions, never what is being written.
export function TalkBar({ me, chat, busy, ...rest }) {
  const [open, setOpen] = useState(false),
    box = useRef(),
    last = chat.log.at(-1)?.key ?? 0,
    unread = chat.log.some(({ key, seat }) => key > chat.read && seat !== me),
    shown = open && !busy;
  function close() {
    setOpen(false);
    if (box.current?.contains(document.activeElement)) document.activeElement.blur();
  }
  // Starting a gesture closes the chat for good.
  if (busy && open) setOpen(false);
  useEffect(() => {
    if (shown) chat.setRead(last);
  }, [shown, last]);
  useEffect(() => {
    if (!shown) return;
    // Before the board, where Escape opens the menu.
    const key = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    // The keyboard of a phone covers the bottom of the page: the field goes above it.
    const view = window.visualViewport,
      lift = () =>
        box.current?.style.setProperty(
          "--lift",
          Math.max(0, Math.round(innerHeight - view.height * view.scale - view.offsetTop)) + "px",
        );
    lift();
    document.addEventListener("keydown", key, true);
    view.addEventListener("resize", lift);
    view.addEventListener("scroll", lift);
    return () => {
      document.removeEventListener("keydown", key, true);
      view.removeEventListener("resize", lift);
      view.removeEventListener("scroll", lift);
      box.current?.style.removeProperty("--lift");
      // An iPhone leaves the page where the keyboard pushed it.
      scrollTo(0, 0);
    };
  }, [shown]);
  return (
    <>
      {/* A tap elsewhere only closes the chat: it must not move the aim. */}
      {shown && (
        <div
          className="talkshade"
          onPointerDown={(e) => {
            e.preventDefault();
            close();
          }}
        />
      )}
      <div className={"talkbar" + (shown ? " open" : "")} ref={box} onFocus={(e) => e.target.name === "line" && setOpen(true)}>
        <Talk
          {...rest}
          chat={chat}
          busy={busy}
          locked={busy}
          sent={close}
          more={
            <button
              type="button"
              className={"more" + (unread && !shown ? " news" : "")}
              aria-label={"Réactions et messages" + (unread ? ", nouveau message" : "")}
              aria-expanded={shown}
              disabled={busy}
              onClick={() => (shown ? close() : setOpen(true))}
            >
              {shown ? <ChevronDown size={22} /> : <SmilePlus size={22} />}
            </button>
          }
        />
      </div>
    </>
  );
}

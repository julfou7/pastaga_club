import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, SendHorizontal, SmilePlus } from "lucide-react";
import {
  cleanLine,
  isReaction,
  kept,
  lineMax,
  linePause,
  listNames,
  pause,
  phrases,
  reactions,
  readFor,
  shownFor,
  typingEvery,
  typingFor,
} from "../lib/reactions.mjs";
import { fx } from "../lib/sound.mjs";

// Chat of an online game: reactions and written messages. What each seat said last, for a few
// seconds, the latest lines, and the wait before this player's next one. Nothing is stored.
// `nameOf(seat)`: the name at that seat right now. Each line keeps the one of its author: the seat may go
// to a computer, or to someone else in a return game.
export function useReactions(nameOf) {
  const [shown, setShown] = useState({}),
    [log, setLog] = useState([]),
    [resting, setResting] = useState(false),
    [waiting, setWaiting] = useState(false),
    // Seats of the others who are writing.
    [typing, setTyping] = useState([]),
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
    const one = { key: ++count.current, seat, name: nameOf(seat), ...what };
    setShown((s) => ({ ...s, [seat]: one }));
    setLog((l) => [...l, one].slice(-kept));
    later(seat, () => setShown((s) => ({ ...s, [seat]: null })), time);
  }
  // A game opened before an update may not know a new reaction.
  const show = (seat, id) => isReaction(id) && add(seat, { id }, shownFor);
  function tell(seat, text) {
    const line = cleanLine(text);
    if (!line) return;
    add(seat, { text: line }, readFor);
    type(seat, false);
  }
  // Someone who goes quiet without a word, or loses the connection, no longer writes either.
  function type(seat, on) {
    setTyping((all) => (all.includes(seat) === on ? all : on ? [...all, seat] : all.filter((s) => s !== seat)));
    if (on) later("typing" + seat, () => type(seat, false), typingFor);
    else clearTimeout(timers.current["typing" + seat]);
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
    setTyping([]);
  }
  return { shown, log, show, tell, typing, type, resting, rest, waiting, pauseLine, read, setRead, clear };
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
// What was just said, in large, away from the ground where one aims. A reaction goes in a bubble over the head of whoever sent it
// when the picture shows them. `headOf(seat)`: where that is, see lib/court.js.
export function Bursts({ players, shown, headOf }) {
  const box = useRef(null),
    any = players.some((_, i) => shown[i]?.id);
  useLayoutEffect(() => {
    if (!any) return;
    let raf;
    function follow() {
      const { width, left, top } = box.current.parentElement.getBoundingClientRect(),
        put = [];
      for (const el of box.current.querySelectorAll(".burst")) {
        const head = headOf?.(Number(el.dataset.seat));
        el.classList.toggle("over", !!head);
        if (!head) {
          el.style.cssText = "";
          continue;
        }
        const half = el.offsetWidth / 2,
          high = el.offsetHeight,
          within = (x) => Math.min(width - half - 6, Math.max(half + 6, x));
        let x = within(head.x),
          y = Math.max(high + 6, head.y - 10);
        // Two partners side by side: one bubble above the other, or beside it when the screen ends there.
        for (const one of put) {
          if (Math.abs(one.x - x) >= one.half + half + 4 || y <= one.y - one.high || one.y <= y - high) continue;
          if (one.y - one.high - 9 - high > 6) y = one.y - one.high - 9;
          else x = within(one.x + (one.x > width / 2 ? -1 : 1) * (one.half + half + 6));
        }
        put.push({ x, y, half, high });
        const at = box.current.getBoundingClientRect();
        el.style.cssText = `left:${x - half + left - at.left}px;top:${y - el.offsetHeight + top - at.top}px;--tail:${Math.min(half - 14, Math.max(14 - half, head.x - x))}px`;
      }
      raf = requestAnimationFrame(follow);
    }
    follow();
    return () => cancelAnimationFrame(raf);
  }, [any, headOf]);
  return (
    <div className="bursts" aria-live="polite" ref={box}>
      {players.map((_, i) => {
        if (!shown[i]) return null;
        const { key, id, text, name: author } = shown[i],
          team = " t" + (i % 2);
        if (text)
          return (
            <p key={key} className={"line" + team}>
              <b>{author}</b> {text}
            </p>
          );
        const { emoji, name, said } = reactions[id];
        return (
          <div key={key} className={"burst" + team} data-seat={i}>
            <i role="img" aria-label={name}>{emoji}</i>
            <b>{author}</b>
            {said && <small>{name}</small>}
          </div>
        );
      })}
    </div>
  );
}
// "Ana écrit", with three moving dots.
function Typing({ names, as: Tag = "li" }) {
  return (
    <Tag className="typing">
      <span>
        <b>{listNames(names)}</b> <em>{names.length > 1 ? "écrivent" : "écrit"}</em>
      </span>
      <span className="dots" aria-hidden>
        <i />
        <i />
        <i />
      </span>
    </Tag>
  );
}
// The latest lines, the reactions, the ready-made messages and the field to write. On a computer, always in sight on the
// left. `sent` is called once something has left, `more` is a button before the field. `closed`: only
// the field shows, and tells who is writing.
//
// With a mouse and a keyboard, the field stays ready for the next message. A touch screen puts its
// keyboard away instead, to show the game again.
const typist = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const queueMax = 3; // Messages written faster than they may leave, which go one after the other.
export function Talk({ players, me, chat, busy, react, say, type, sent, closed, locked, more, hint = "Écris ici…" }) {
  const { log, resting, waiting } = chat,
    [text, setText] = useState(""),
    [queue, setQueue] = useState([]),
    lines = useRef(),
    form = useRef(),
    told = useRef(-Infinity), // when the others last heard that this player is writing
    writers = busy ? [] : chat.typing.filter((seat) => seat !== me && players[seat] && !players[seat].bot).map((seat) => players[seat].name),
    covered = closed && !text && writers.length > 0,
    last = log.at(-1)?.key;
  const latest = () => lines.current && (lines.current.scrollTop = lines.current.scrollHeight);
  useEffect(() => void latest(), [last]);
  // Who is writing comes under the last line, unless one is reading further up.
  useEffect(() => {
    const list = lines.current;
    if (list && list.scrollHeight - list.scrollTop - list.clientHeight < 60) latest();
  }, [writers.length]);
  function tellTyping(line) {
    const now = performance.now();
    if (!cleanLine(line)) {
      if (told.current > -Infinity) type(false);
      told.current = -Infinity;
    } else if (now - told.current >= typingEvery && type(true)) told.current = now;
  }
  // The others take a message for the end of the writing: the next letter tells them again.
  function speak(line) {
    if (!say(line)) return false;
    told.current = -Infinity;
    return true;
  }
  // A tip or a smaller window shortens the list: the latest lines stay in sight.
  useEffect(() => {
    if (!lines.current) return;
    const seen = new ResizeObserver(latest);
    seen.observe(lines.current);
    return () => seen.disconnect();
  }, [!last && !writers.length]);
  const eager = () => !sent && typist();
  function send(line = text) {
    const field = form.current.elements.line,
      said = cleanLine(line),
      stays = eager();
    if (said && stays && (waiting || queue.length)) {
      if (queue.length >= queueMax) return;
      setQueue((all) => [...all, said]);
    } else if (said && (waiting || !speak(line))) return;
    // Nothing to send, or a touch screen: the keyboard goes back to the game. It leaves first: a phone may
    // still write the word it was suggesting.
    if (said && stays) field.focus();
    else field.blur();
    // Longer than a message only when several came back after a cut: the rest waits in the field.
    setText(line.length > lineMax ? line.slice(said.length).trimStart() : "");
    sent?.();
  }
  // A throw that starts takes the keyboard back: the space bar must stop the gauge, not write.
  useEffect(() => {
    if (busy && !sent) form.current.elements.line.blur();
  }, [busy]);
  useEffect(() => {
    if (waiting || !queue.length) return;
    const next = setTimeout(() => {
      if (speak(queue[0])) return setQueue((all) => all.slice(1));
      // The connection is lost: what was waiting comes back in the field.
      setText((now) => [...queue, now].join(" ").trim());
      setQueue([]);
    });
    return () => clearTimeout(next);
  }, [waiting, queue]);
  return (
    <section className="talk" aria-label="Chat">
      {log.length || writers.length ? (
        <ol ref={lines}>
          {log.map(({ key, seat, name, id, text }) => (
            <li key={key} className={"t" + (seat % 2)}>
              <b>{name}</b>{" "}
              {text ?? (
                <>
                  <i role="img" aria-label={reactions[id].name}>{reactions[id].emoji}</i>
                  {reactions[id].said && " " + reactions[id].name}
                </>
              )}
            </li>
          ))}
          {writers.length > 0 && <Typing names={writers} />}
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
      {/* One row on a small screen: the wheel of a mouse moves it sideways. */}
      <div
        className="phrases"
        role="group"
        aria-label="Choisis une phrase"
        onWheel={(e) => (e.currentTarget.scrollLeft += e.deltaY)}
      >
        {phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={busy || waiting || queue.length > 0}
            onClick={(e) => {
              if (e.detail) e.currentTarget.blur();
              if (speak(phrase)) sent?.();
            }}
          >
            {phrase}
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
          placeholder={covered ? "" : hint}
          value={text}
          maxLength={lineMax}
          autoComplete="off"
          enterKeyHint="send"
          onKeyDown={(e) => {
            // The field stays ready after a message: a space bar meant for the throw gives the keyboard back
            // to the game, and only the next one throws.
            if (e.code === "Space" && !text && eager()) {
              e.preventDefault();
              e.currentTarget.blur();
              return;
            }
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          onChange={(e) => {
            const line = e.target.value.replace(/\s*\n\s*/g, " "),
              { inputType } = e.nativeEvent;
            setText(line);
            // Some keyboards of phones only tell that a new line was typed, in one way or another.
            if (line !== e.target.value && !/Paste|Drop/.test(inputType)) send(line);
            else tellTyping(line);
          }}
        />
        {covered && <Typing as="p" names={writers} />}
        <button type="submit" aria-label="Envoyer" disabled={(waiting && !eager()) || !cleanLine(text)}>
          <SendHorizontal size={19} />
        </button>
      </form>
    </section>
  );
}
// Elsewhere, only the field stays in sight, always ready: at the very bottom of the screen, or at
// the top of a phone held sideways. The latest lines open over it and the reactions under it, so that
// whatever a phone adds above its keyboard covers the reactions, never what is being written.
const keyboardMin = 120; // Less than that is a bar of the browser, not a keyboard.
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
    // The keyboard of a phone covers the bottom of the page: the chat goes above it. Android may
    // announce a keyboard shorter than it is, without its bar of tools: `spare` makes up for it.
    const view = window.visualViewport,
      spare = /Android/.test(navigator.userAgent) ? 72 : 0;
    let full = innerHeight,
      width = innerWidth,
      typing = false;
    const lift = () => {
      full = innerWidth === width ? Math.max(full, innerHeight) : innerHeight;
      width = innerWidth;
      const height = view.height * view.scale,
        up = full - height > keyboardMin;
      // The back button of a phone first puts the keyboard away: the chat leaves with it.
      if (typing && !up) return close();
      typing = up;
      box.current?.style.setProperty(
        "--lift",
        Math.max(0, Math.round(innerHeight - height - view.offsetTop)) + (up ? spare : 0) + "px",
      );
    };
    lift();
    // Without a keyboard, the back button closes the chat instead of leaving the game.
    const back = window.CloseWatcher && new window.CloseWatcher();
    if (back) back.onclose = close;
    document.addEventListener("keydown", key, true);
    view.addEventListener("resize", lift);
    view.addEventListener("scroll", lift);
    return () => {
      document.removeEventListener("keydown", key, true);
      view.removeEventListener("resize", lift);
      view.removeEventListener("scroll", lift);
      back?.destroy();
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
          me={me}
          closed={!shown}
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

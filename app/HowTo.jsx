"use client";
import { useRef, useState } from "react";
import { chapters } from "../lib/howto.mjs";

// `**bold**` in the texts of lib/howto.mjs.
const rich = (text) =>
  text.split("**").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

const Ground = () => <path className="soil" d="M4 58H216" />;
// Side view of a throw: the thrown boule on the left, its path, then where it goes.
const paths = [
  "M14 34Q46 10 78 54Q88 48 96 54H164",
  "M14 34Q96 -34 156 54L166 55",
  "M14 34Q90 -6 160 46",
  "M14 40Q32 42 48 54H158",
  "M14 40Q28 42 42 54H170",
];
function Throw({ i }) {
  const shot = i === 2 || i === 3;
  return (
    <svg viewBox="0 0 220 64" aria-hidden>
      <Ground />
      <path className="path" d={paths[i]} />
      {i === 1 && <circle className="t1" cx="112" cy="51" r="7" />}
      {shot && <path className="push" d="M184 51H206M200 45L206 51L200 57" />}
      {shot ? <circle className="t1" cx="172" cy="51" r="7" /> : <circle className="but" cx="184" cy="54" r="4" />}
      <circle className="t0" cx="14" cy={i > 2 ? 40 : 34} r="7" />
    </svg>
  );
}
const drawings = {
  // From above: two blue boules are inside the circle set by the best orange one.
  points: (
    <svg viewBox="0 0 320 150" role="img" aria-label="Deux boules bleues sont plus près du cochonnet que la meilleure boule orange : 2 points pour les bleus.">
      <circle className="reach" cx="160" cy="75" r="60" />
      <path className="gap" d="M160 75L117 33" />
      <circle className="but" cx="160" cy="75" r="6" />
      <circle className="t0" cx="184" cy="60" r="13" />
      <circle className="t0" cx="146" cy="107" r="13" />
      <circle className="t1" cx="108" cy="24" r="13" />
      <circle className="t1" cx="262" cy="104" r="13" />
      <circle className="t0" cx="54" cy="116" r="13" />
      <text x="184" y="65">+1</text>
      <text x="146" y="112">+1</text>
    </svg>
  ),
  gauge: (
    <div className="demo" role="img" aria-label="La jauge : l’aiguille va et vient, il faut l’arrêter dans la zone verte.">
      {["1 - Direction", "2 - Longueur"].map((name, i) => (
        <div key={name}>
          <span>{name}</span>
          <div className={"track g" + i}>
            <i className="green" />
            <i className="pin" />
          </div>
        </div>
      ))}
    </div>
  ),
  ring: (
    <svg viewBox="0 0 320 110" role="img" aria-label="Le rond de la mène suivante se pose là où était le cochonnet, et on joue dans l’autre sens.">
      <path className="path" d="M62 40H222" />
      <circle className="ring" cx="36" cy="40" r="22" />
      <circle className="ring" cx="256" cy="40" r="22" />
      <circle className="but" cx="256" cy="40" r="6" />
      <path className="path" d="M230 56H92" />
      <text className="word" x="36" y="84">Le rond</text>
      <text className="word" x="256" y="84">Le rond d’après</text>
    </svg>
  ),
  turn: (
    <svg viewBox="0 0 320 110" role="img" aria-label="La boule bleue est la plus près du cochonnet : c’est à l’équipe orange de jouer.">
      <circle className="ring" cx="36" cy="58" r="24" />
      <circle className="t1" cx="36" cy="58" r="13" />
      <path className="path" d="M60 58H214" />
      <circle className="but" cx="262" cy="56" r="6" />
      <circle className="t0" cx="238" cy="42" r="13" />
      <circle className="t1" cx="288" cy="92" r="13" />
      <text className="word" x="238" y="20">Le point</text>
      <text className="word" x="56" y="102">À elle de jouer</text>
    </svg>
  ),
};
const drawn = (name) =>
  name.startsWith("throw") ? <Throw i={Number(name.at(-1))} /> : drawings[name];

function Terms({ list }) {
  return (
    <dl className="terms">
      {list.map(([word, text]) => (
        <div key={word}>
          <dt>{word}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
export default function HowTo({ close, children }) {
  const [open, setOpen] = useState(chapters[0].id),
    tabs = useRef(),
    body = useRef();
  const at = chapters.findIndex((c) => c.id === open),
    c = chapters[at],
    next = chapters[at + 1];
  function show(i) {
    setOpen(chapters[i].id);
    body.current.scrollTop = 0;
    body.current.closest(".panel").scrollTop = 0;
  }
  function key(e) {
    const n = chapters.length,
      to = { ArrowRight: (at + 1) % n, ArrowLeft: (at + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    show(to);
    tabs.current.children[to].focus();
  }
  return (
    <>
      <div className="chapters" role="tablist" aria-label="Chapitres" ref={tabs} onKeyDown={key}>
        {chapters.map(({ id, name }, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"howto-" + id}
            aria-selected={id === open}
            aria-controls="howto-body"
            tabIndex={id === open ? 0 : -1}
            onClick={() => show(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="chapter" role="tabpanel" id="howto-body" aria-labelledby={"howto-" + open} tabIndex={0} ref={body}>
        <p className="lead">{c.lead}</p>
        {c.draw && <div className="drawing">{drawn(c.draw)}</div>}
        {c.steps && (
          <ol className="steps">
            {c.steps.map((s) => (
              <li key={s}><span>{rich(s)}</span></li>
            ))}
          </ol>
        )}
        {c.note && <p className="aside">{rich(c.note)}</p>}
        {c.title && !c.more && <h3>{c.title}</h3>}
        {c.cards && (
          <div className={"cards n" + c.cards.length}>
            {c.cards.map(([name, text, draw]) => (
              <div key={name}>
                {draw && drawn(draw)}
                <b>{name}</b>
                <p>{text}</p>
              </div>
            ))}
          </div>
        )}
        {c.after && <p className="aside">{rich(c.after)}</p>}
        {c.terms && <Terms list={c.terms} />}
        {c.more && <h3>{c.title}</h3>}
        {c.more && <Terms list={c.more} />}
        {!next && children}
      </div>
      <button className="btn gold" onClick={() => (next ? show(at + 1) : close())}>
        {next ? "Suite : " + next.name.toLowerCase() : "Ça roule !"}
      </button>
    </>
  );
}

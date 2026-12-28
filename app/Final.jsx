"use client";
// The end of a game: won or lost, the two sides on a podium, and the way to play again. Each player is there
// with their own boule, which laughs or sees stars. The words: lib/final.mjs. Styles: final.css.
import { LogOut, RotateCcw, Ruler, Share2, Trophy } from "lucide-react";
import { cloneElement } from "react";
import { seriesFor } from "../lib/collection.mjs";
import { faces, glass } from "../lib/fanny.mjs";
import { finalOf } from "../lib/final.mjs";
import { Boule } from "./Collection";
import { Named } from "./Presence";
import { Second } from "./Second";

const html = (__html) => ({ dangerouslySetInnerHTML: { __html } });
// Each face is drawn off centre, for a head turned aside: the frame brings it back to the middle.
// The same strokes twice: a light edge under the ink, to read on a black boule as on a bright one.
const Head = ({ g, i, n, won }) => {
  const face = faces[won ? "laugh" : "dizzy"];
  return (
    <span className="head" style={{ "--n": n }}>
      <Boule set={seriesFor(g, i, g.players[i].kit)} kit={g.players[i].kit} team={i % 2} />
      <svg viewBox={won ? "-65 -48 106 106" : "-39 -53 106 106"} fill="none">
        <g className="edge" {...html(face)} />
        <g {...html(face)} />
        {won && !n && <g {...html(glass())} />}
      </svg>
      {!won && <span className="dizzy">{[0, 1, 2].map((k) => <i key={k} style={{ "--k": k }} />)}</span>}
    </span>
  );
};
const Cloud = () => (
  <svg className="cloud" viewBox="0 0 120 74" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M28 44C10 44 8 24 24 22C26 6 50 2 57 14C68 4 90 10 88 24C106 24 108 44 90 44Z" fill="#dfe7f2" stroke="var(--ink)" strokeWidth="4.5" />
    {[30, 50, 70, 90].map((x, k) => (
      <path key={x} className="drop" style={{ "--k": k }} d={`M${x} 52l-4 11`} stroke="#8fd6ff" strokeWidth="5" />
    ))}
  </svg>
);
const Confetti = () => (
  <div className="confetti">
    {Array.from({ length: 26 }, (_, k) => (
      <i key={k} style={{ "--k": k, "--x": ((k * 37) % 100) + "%", "--late": ((k * 53) % 90) / 60 + "s" }} />
    ))}
  </div>
);
const Kiss = () => (
  <svg viewBox="-19 -14 38 28" aria-hidden>
    <path d="M-15 0C-10 -9 -5 -11 0 -6C5 -11 10 -9 15 0C8 -2 -8 -2 -15 0ZM-14 3C-7 5 7 5 14 3C8 13 -8 13 -14 3Z" fill="#e8174b" />
  </svg>
);

// `you`: seat of the person holding the device, whose name has its own colour. `vote`: who plays again, online.
// `roles`: to change before playing again. `again`, `fanny`, `measure`, `bracket`, of a tournament: absent when they do not apply.
export function Final({ g, mine, you, gain, rivals, vote, roles, again, busy, fanny, measure, bracket, share, exit, children }) {
  const { mood, title, quip } = finalOf(g, mine),
    crews = [0, 1].map((t) => g.players.flatMap((p, i) => (p && i % 2 === t ? [i] : [])));
  return (
    <div className="veil resultveil">
      <div className={"panel final " + mood} role="dialog" aria-label="Partie terminée">
        <div className="scene">
          <div className="sky" aria-hidden />
          {mood !== "lost" && <Confetti />}
          {measure && (
            <button type="button" className="round spot tape" aria-label="Voir les mesures" title="Mesures" onClick={measure}>
              <Ruler />
            </button>
          )}
          {bracket && (
            <button type="button" className="round spot standings" aria-label="Voir le tableau" title="Le tableau" onClick={bracket}>
              <Trophy />
            </button>
          )}
          <h2>{title}</h2>
          <p className="quip">{quip}</p>
          <div className={"podium of" + Math.max(crews[0].length, crews[1].length)}>
            {[0, 1].map((t) => {
              const won = g.lead === t,
                seats = crews[t];
              return (
                <div key={t} className={`t${t}${won ? " first" : ""}`}>
                  <div className="heads" aria-hidden>
                    {seats.map((i, n) => <Head key={i} g={g} i={i} n={n} won={won} />)}
                    {!won && mood === "lost" && <Cloud />}
                  </div>
                  <div className="step">
                    <b>
                      {seats.map((i) => (
                        <span key={i} className={i === you ? "you" : undefined}><Named p={g.players[i]} short /></span>
                      ))}
                    </b>
                    <strong aria-label={"Score " + g.score[t]}>{g.score[t]}</strong>
                    {!won && fanny && (
                      <button type="button" className="round spot kiss" aria-label="Revoir la Fanny" title="La Fanny" onClick={fanny}>
                        <Kiss />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="after">
          {rivals}
          {roles}
          {vote || (
            <>
              {again ? (
                <button className="btn gold" disabled={busy} onClick={again}>
                  <RotateCcw />
                  {mood === "won" ? "On remet ça !" : "La revanche !"}
                </button>
              ) : (
                <p>Le capitaine peut lancer la revanche.</p>
              )}
              <div className="seconds">
                <Second icon={Share2} go={share}>Partager</Second>
                <Second icon={LogOut} go={exit}>Quitter</Second>
              </div>
            </>
          )}
          {children}
          {gain && cloneElement(gain, { brief: true })}
        </div>
      </div>
    </div>
  );
}

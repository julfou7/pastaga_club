"use client";
// A stat shown while another person gets ready online, in the place of « … prépare son coup ». What it says and when:
// lib/onair.mjs. Styles: onair.css.
import { seriesFor } from "../lib/collection.mjs";
import { teams } from "../lib/game.mjs";
import { faceOf } from "../lib/jacks.mjs";
import { Boule } from "./Collection";
import { Form } from "./Intro";

const percent = (n) => `${Math.round(n * 100)} %`,
  metres = (n) => (n < 1 ? `${Math.round(n * 100)} cm` : `${n.toFixed(2).replace(".", ",")} m`);
// First names, up to two. Three do not fit on a phone.
const crew = (g, t) => {
  const names = g.players.filter((p, i) => p && i % 2 === t).map((p) => p.name);
  return names.length > 2 ? teams[t] : names.join(" / ");
};
const Own = ({ g, seat }) => <Boule set={seriesFor(g, seat, g.players[seat].kit)} kit={g.players[seat].kit} team={seat % 2} />;
const most = 7; // boules drawn one by one: beyond, only the figure

function Tries({ g, seat, hits, shots }) {
  return shots <= most && (
    <span className="tries" aria-hidden>
      {Array.from({ length: shots }, (_, n) => (
        <i key={n} className={n < hits ? "" : "missed"}>
          <Own g={g} seat={seat} />
        </i>
      ))}
    </span>
  );
}
// The jack, and the boule as far from it as the mean says: the whole line is one metre.
const Reach = ({ g, seat, gap }) => (
  <span className="reach" style={{ "--gap": Math.min(1, gap) }} aria-hidden>
    <img src={`/boules/${faceOf(g).key}.webp`} width="200" height="200" alt="" />
    <i>
      <Own g={g} seat={seat} />
    </i>
  </span>
);
// The chances of the opponents from the first mène to now, from the bottom. What is above is ours, whoever plays.
function Curve({ list }) {
  const at = list.map((p, i) => `${((100 * i) / (list.length - 1)).toFixed(1)},${(40 * (1 - p)).toFixed(1)}`);
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
      <path className="theirs" d={`M0,40L${at.join("L")}L100,40Z`} />
      <path className="half" d="M0,20H100" />
      <path className="line" d={`M${at.join("L")}`} />
    </svg>
  );
}
function Chances({ g, stat }) {
  const t = 1 - (stat.me % 2),
    list = stat.path.map((p) => (t ? 1 - p : p)),
    theirs = Math.round(list.at(-1) * 100);
  return (
    <>
      <div className="cap">
        <b>Live win probability</b>
        <Curve list={list} />
      </div>
      <dl className="odds">
        {[[1 - t, 100 - theirs], [t, theirs]].map(([side, n]) => (
          <div key={side} className={"t" + side}>
            <dt>{crew(g, side)}</dt>
            <dd>{n} %</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
const views = {
  shots: (g, s) => [`${s.hits} sur ${s.shots} au tir`, <Tries key="v" g={g} {...s} />, percent(s.hits / s.shots)],
  gap: (g, s) => ["du but, en moyenne", <Reach key="v" g={g} {...s} />, metres(s.gap)],
  usualShots: (g, s) => ["au tir, d’habitude", <span key="v" className="dial" style={{ "--rate": s.rate }} aria-hidden />, percent(s.rate)],
  usualGap: (g, s) => ["du but, d’habitude", <Reach key="v" g={g} {...s} />, metres(s.gap)],
  form: (g, s) => [`${s.form.length} dernières parties`, <Form key="v" form={[...s.form]} />],
  carreaux: (g, s) => [`carreau${s.n > 1 ? "x" : ""} dans la partie`, <Own key="v" g={g} {...s} />, s.n],
  best: (g, s) => ["meilleure mène", null, `+${s.n}`],
};
export function OnAir({ g, stat }) {
  // The curve is always drawn from the side of whoever looks.
  const t = stat.kind === "chances" ? 1 - (stat.me % 2) : stat.seat % 2,
    name = g.players[stat.seat].name;
  let body;
  if (stat.kind === "chances") body = <Chances g={g} stat={stat} />;
  else if (stat.kind === "duel")
    body = (
      <div className="faced">
        <span>Face-à-face</span>
        <b>{g.players[stat.me].name}</b>
        <strong>
          {stat.won} - {stat.lost}
        </strong>
        <b>{name}</b>
      </div>
    );
  else {
    const [words, picture, big] = views[stat.kind](g, stat);
    body = (
      <>
        <div className="cap">
          <b>{stat.kind === "best" ? crew(g, t) : name}</b>
          <span>{words}</span>
        </div>
        {picture}
        {big != null && <strong>{big}</strong>}
      </>
    );
  }
  return (
    <div className={`onair t${t} ${stat.kind}`} role="status">
      {body}
    </div>
  );
}

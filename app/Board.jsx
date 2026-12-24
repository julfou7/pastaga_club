"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Minus,
  UsersRound,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  BookOpen,
  ZoomIn,
  ZoomOut,
  Ruler,
  LogOut,
  Menu,
  X,
  Target,
  Timer,
  MousePointer2,
  Trophy,
  Hand,
  Repeat2,
  ChevronDown,
  Check,
  RotateCcw,
  Maximize,
  Minimize,
  Lightbulb,
  MessageCircle,
  ChartNoAxesColumn,
  Drum,
} from "lucide-react";
import {
  teams,
  isDuel,
  sideName,
  formats,
  goalOf,
  levelName,
  boulesOf,
  remaining,
  lineup,
  caller,
  foe,
  points,
  scoreShown,
  jack,
  ranking,
  durationFor,
  fmtM,
  fmtGap,
  startAim,
  isLive,
  myTeam,
} from "../lib/game.mjs";
import {
  dist,
  legalAim,
  sweetSpot,
  shotWindow,
  contactOf,
  pointWindow,
  unease,
  tuning,
  clamp,
  kits,
  types,
  isShot,
  sweepOf,
} from "../lib/physics.mjs";
import { faults, headTo, placing, runAt, spotAt, throwing } from "../lib/jack.mjs";
import { draw, seenAt } from "../lib/gauge.mjs";
import { cancelPendingLine, fx, hush, quiet, setPlace, speak } from "../lib/sound.mjs";
import { stakes } from "../lib/stakes.mjs";
import { createCommentator } from "../lib/commentary.mjs";
import { diary, keepGame, keepLines } from "../lib/diary.mjs";
import { calls } from "../lib/calls.mjs";
import { levels as ranks } from "../lib/collection.mjs";
import { tipFor, resultTip } from "../lib/tips.mjs";
import { distances, tirWindow } from "../lib/tir.mjs";
import { isCut, Presence } from "./Presence";
import { Bursts, Talk, TalkBar, useKnock } from "./Reactions";
import { LiveStats } from "./LiveStats";
import { useMedia } from "../hooks/use-media";
import { TirBar, TirEnd, TirNote, TirScore, TirSheet, TirShot } from "./Tir";
import { DefiEnd, DefiNote, DefiScore } from "./Defi";
import { UpdateButton } from "./Update";

// Time on screen of what is said about a throw, in ms. The next one is played meanwhile.
const shoutFor = { call: 1800, fault: 3000 };
// Same conditions as in board.css. `sideways`: a phone held sideways.
const sideways = "(max-height: 550px) and (min-aspect-ratio: 1/1)",
  phone = `(max-width: 705px), ${sideways}`,
  // Too small to keep the whole chat open.
  folded = "(max-width: 999px), (max-height: 550px)",
  // Height taken by the field of the chat at the bottom of the screen, in points.
  chatHeight = 58;
// The team of the player. One against one, their own name is enough, unless both have the same.
const Mine = ({ g, t, mine }) =>
  t === mine && (!isDuel(g) || sideName(g, 0) === sideName(g, 1)) && (
    <em className="mine">{isDuel(g) ? "Toi" : "Ton équipe"}</em>
  );
// One against one on a phone, the score also tells whose turn it is, the time left and who is
// connected: the other banners are gone.
function Side({ t, duel }) {
  if (!duel) return null;
  const { seated, me, away, g, turn, secs } = duel,
    p = g.players[t];
  return (
    <>
      {seated && t !== me && <Presence p={p} away={away?.[t]} />}
      {turn === t && (
        <span className={"clock" + (secs != null && secs < 11 ? " low" : "")}>
          <Timer size={13} aria-hidden />
          {secs == null ? "Joue" : secs + " s"}
        </span>
      )}
    </>
  );
}
function PortScore({ g, score, mine, duel, children }) {
  return (
    <div className="score">
      {[0, 1].map((t) => (
        <div key={t} className={"scoreteam t" + t}>
          <Mine g={g} t={t} mine={mine} />
          <div>
            <b>{sideName(g, t)}</b>
            <Side t={t} duel={duel} />
            <span
              className="pips"
              aria-label={remaining(g, t) + " boules restantes"}
            >
              {Array.from({ length: boulesOf(g) }, (_, i) => (
                <i key={i} className={remaining(g, t) > i ? "ready" : ""} />
              ))}
            </span>
          </div>
          <strong>{score[t]}</strong>
        </div>
      ))}
      <div className="inning">
        Mène {g.round}
        <small>sur {goalOf(g.goal)} pts</small>
      </div>
      {children}
    </div>
  );
}
function Pips({ g, t }) {
  return (
    <span className="pips" aria-label={remaining(g, t) + " boules restantes"}>
      {Array.from({ length: boulesOf(g) }, (_, i) => (
        <i key={i} className={remaining(g, t) > i ? "ready" : ""} />
      ))}
    </span>
  );
}
// Score of a televised final: one line per team, boules left to play, then the mène.
function FinaleScore({ g, score, mine, duel, children }) {
  return (
    <div className="score">
      {[0, 1].map((t) => (
        <div key={t} className={"scoreteam t" + t}>
          <b>{sideName(g, t)}</b>
          <Mine g={g} t={t} mine={mine} />
          <Side t={t} duel={duel} />
          <Pips g={g} t={t} />
          <strong>{score[t]}</strong>
        </div>
      ))}
      <div className="inning">
        <span>Finale en {goalOf(g.goal)}</span>
        <span>Mène {g.round}</span>
      </div>
      {children}
    </div>
  );
}
// Online, tells who is really there, opponents first. A phone only shows the team that was
// tapped, but a player who is cut off always shows.
function Attendance({ g, me, away, crew }) {
  const players = g.players
    .map((p, i) => ({ p, i }))
    .sort((a, b) => ((a.i + me) % 2 === 0) - ((b.i + me) % 2 === 0));
  return (
    <ul className="attendance" aria-label="Joueurs en ligne">
      {players.map(({ p, i }) => (
        <li
          key={i}
          className={
            "t" + (i % 2) +
            (i === me ? " self" : "") +
            (crew === i % 2 || isCut(p, away?.[i]) ? "" : " calm")
          }
        >
          <b>{p.name}{i === me && " (toi)"}</b>
          <Presence p={p} away={away?.[i]} waiting />
        </li>
      ))}
    </ul>
  );
}
// On a phone, each half of the score opens the list of its team.
function CrewButtons({ crew, setCrew }) {
  return [0, 1].map((t) => (
    <button
      key={t}
      className={"crew c" + t}
      aria-expanded={crew === t}
      aria-label={"Joueurs de l’équipe " + teams[t]}
      onClick={() => setCrew(crew === t ? -1 : t)}
    >
      <ChevronDown size={13} aria-hidden />
    </button>
  ));
}
// Banner at the bottom of the screen between two mènes, so that the boules stay in sight.
function Interlude({ g, mine, tips, busy, next, measure, exit }) {
  const { team, n, reason } = g.result,
    call = calls[g.last?.call];
  return (
    <div className="interlude" role="dialog" aria-label={"Fin de la mène " + g.round}>
      <div className="headline">
        <span>{reason === "But nul" ? "But nul : le bouchon a pris le large" : "La finale du Vieux-Port"}</span>
        <b>Mène {g.round}</b>
        <span>
          {call ? "Dernière boule : " + call[0].replace(" !", "") : "PASTAG TV"}
        </span>
      </div>
      <div className="lineups">
        {[0, 1].map((t) => (
          <div key={t} className={"t" + t}>
            <div>
              <b>{sideName(g, t)}</b>
              <Mine g={g} t={t} mine={mine} />
              {!isDuel(g) && (
                <small>
                  {g.players
                    .filter((_, i) => i % 2 === t)
                    .map((p) => p.name)
                    .join(" · ")}
                </small>
              )}
            </div>
            {team === t && <i className="scored">+{n}</i>}
            <strong>{g.score[t]}</strong>
          </div>
        ))}
      </div>
      {tips && <p className="tipline">{resultTip(g)}</p>}
      <div className="after">
        <button className="link" onClick={measure}>
          Voir les mesures
        </button>
        <button className="btn gold compact" disabled={busy} onClick={next}>
          Mène suivante
        </button>
        <button className="link" onClick={exit}>
          Quitter
        </button>
      </div>
    </div>
  );
}
function StyleIcon({ i }) {
  return (
    <svg
      viewBox="0 0 42 23"
      width="38"
      height="22"
      aria-hidden
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M2 21H40"
        opacity=".45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d={
          [
            "M3 16Q12 -4 23 18Q27 12 30 18H36",
            "M4 17Q18 -13 31 17L35 18",
            "M3 15Q15 1 32 16",
            "M3 11Q8 13 11 18H28",
          ][i]
        }
        strokeWidth="2"
        strokeDasharray="2 4"
        strokeLinecap="round"
      />
      <circle
        cx="34"
        cy="16"
        r={isShot(i) ? 4 : 3}
        strokeWidth="1"
        fill="currentColor"
      />
    </svg>
  );
}
function LineupPopup({ g, shoot, close }) {
  const t = g.turn % 2,
    order = lineup(g, t);
  if (shoot) order.reverse();
  return (
    <div
      className="veil"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div role="dialog" aria-label="Ordre de jeu" className="panel small">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>{shoot ? "On tire" : "On pointe"}</h2>
        <div className={"roster t" + t}>
          {order.map((i) => {
            const p = g.players[i];
            return (
              <div
                key={i}
                className={
                  "seat pickseat " +
                  (g.turn === i ? "current" : g.left[i] ? "" : "spent")
                }
              >
                <span>
                  {g.size > 1 ? kits[p.kit].role : formats[1].name}
                  <small>
                    {p.name}
                    {p.bot ? " · Ordi" : ranks[p.level - 1] ? " · " + ranks[p.level - 1].name : ""} · {kits[p.kit].gram} g
                  </small>
                </span>
                <b>
                  {g.left[i]} boule{g.left[i] > 1 ? "s" : ""}
                </b>
                {g.turn === i && <Check />}
              </div>
            );
          })}
        </div>
        <p>
          {order.length < 2
            ? "En tête-à-tête, chacun pointe et tire lui-même."
            : shoot
              ? "Pour pointer, c’est l’ordre inverse."
              : "Pour tirer, c’est l’ordre inverse."}
        </p>
      </div>
    </div>
  );
}
function Measure({ g, close }) {
  const r = ranking(g),
    best = points(g);
  return (
    <div
      className="veil"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="panel small">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Le mètre</h2>
        <div className="measure">
          {r.map((v, i) => (
            <div className={"t" + v.team} key={v.id}>
              <span className="chip" />
              <b>{g.players[v.player].name}</b>
              {i < best.n && <span className="point">+1</span>}
              <strong>{fmtGap(v.d)}</strong>
            </div>
          ))}
        </div>
        <p>
          {!r.length
            ? "Il n’y a pas encore de boule en jeu."
            : "Écart entre le bord de chaque boule et le cochonnet."}
        </p>
      </div>
    </div>
  );
}
// The two boules as the thrower sees them: the target in white, the thrown one in yellow over it.
function ContactIcon({ side, thin }) {
  const shift = Math.sign(side) * Math.min(thin, 1.15) * 7;
  return (
    <svg viewBox="0 0 32 16" width="32" height="16" aria-hidden>
      <circle cx={16 + shift} cy="8" r="7" fill="#fff" />
      <circle cx={16 - shift} cy="8" r="6.2" fill="#ffda22aa" stroke="#ffda22" strokeWidth="1.6" />
    </svg>
  );
}
// `margin`: half of the green of the line. Without any, even a perfect gesture fails.
const contactName = ({ thin, ahead }, margin) =>
  thin >= 1 ? "À côté" : !margin ? (thin > 0.6 ? "Trop fin" : ahead > 0 ? "Trop court" : "Trop long") : thin < 0.2 ? "Plein fer" : thin < 0.6 ? "Sur le côté" : "Tout fin";
const ease = ["À sa main", "Se débrouille", "Pas son fort"];
// Place of the green on a gauge, and of its best spot inside the green.
const zoneOf = ([lo, hi], best) => ({
  left: 50 * (1 + lo) + "%",
  width: 50 * (hi - lo) + "%",
  "--spot": (100 * (best - lo)) / (hi - lo || 1) + "%",
});
// Both gauges of the last throw, with the needles where the player stopped them.
function Stroke({ line, error, zones, ideal }) {
  const gauges = [
    ["Ligne", line, zones.line, 0, ["À gauche", "À droite"]],
    ["Force", error, zones.force, ideal, ["Trop faible", "Trop fort"]],
  ];
  return (
    <div className="controls">
      <div className="console kept" role="status">
        {gauges.map(([name, at, zone, best, [under, over]]) => (
          <div className="power" key={name}>
            <div className="meterlabel">
              <span>{name}</span>
              <b>{at < zone[0] ? under : at > zone[1] ? over : "Dans le vert"}</b>
            </div>
            <div className="gauge">
              <div style={zoneOf(zone, best)} className="perfect" />
              <div className="needle" style={{ left: 50 * (1 + at) + "%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function Board({
  room,
  busy,
  send,
  open,
  sound,
  toggle,
  comments,
  toggleComments,
  crowd,
  toggleCrowd,
  full,
  expand,
  blocked,
  host,
  update,
  pop,
  tips,
  toggleTips,
  chat,
  toggleChat,
  reactions,
  react,
  say,
  leave,
  gain,
  stats,
  friends,
}) {
  const { game: g, me, local } = room,
    // Solo precision shooting. See lib/tir.mjs.
    tir = g.tir,
    // Daily challenge. See lib/defi.mjs.
    defi = g.defi,
    helped = tips && !tir && !defi,
    duel = isDuel(g),
    // The finale has its own score, banner and sounds.
    finale = g.map === "finale",
    turn = g.turn,
    stage = g.phase,
    mine = myTeam(room),
    player = g.players[turn],
    kit = stage === "jack" ? 3 : player.kit,
    // The jack is thrown, not placed: only its direction is aimed.
    launching = throwing(g);
  const [aimChoice, setAimChoice] = useState(null),
    [zoom, setZoom] = useState(false),
    [crew, setCrew] = useState(-1),
    [panel, setPanel] = useState(""),
    [charging, setCharging] = useState(""),
    // Boule whose set line has already been taken back.
    [taken, setTaken] = useState(-1);
  const [played, setPlayed] = useState(room.skip || -1),
    [loaded, setLoaded] = useState(false),
    [secs, setSecs] = useState(60);
  const [hint, setHint] = useState(true),
    [rendererError, setError] = useState(false);
  const cvs = useRef(),
    hud = useRef(),
    back = useRef(),
    court = useRef(),
    drag = useRef(),
    meter = useRef(),
    pin = useRef(),
    charge = useRef(null),
    lastGame = useRef(g),
    announced = useRef(room.skip || -1),
    pickLine = useRef(null),
    commented = useRef(room.skip || -1);
  const small = useMedia(phone),
    lying = useMedia(sideways),
    fold = useMedia(folded);
  const [shout, setShout] = useState(null);
  const [stroke, setStroke] = useState(null);
  const [tip, setTip] = useState(null),
    tipsSeen = useRef(new Set());
  const anim = !!g.last && played !== g.last.id,
    flying = anim && g.last;
  const active = isLive(g) && !anim,
    canPlay = active && !player.bot && (local || me === turn);
  const may = canPlay && !busy && loaded && !blocked && !panel;
  const aiming =
    aimChoice?.seq === g.seq && aimChoice?.turn === turn
      ? aimChoice
      : startAim(g);
  const j = jack(g),
    rank = ranking(g),
    p = points(g);
  const ideal = sweetSpot(kit, aiming.style, dist(aiming));
  const target = stage === "play" && foe(g);
  const shooting = stage === "play" && isShot(aiming.style),
    lining = charging !== "force",
    length = dist(aiming);
  const cancelable = charging !== "force" || taken !== g.seq;
  // How full the shot meets the boule it aims at, to the millimetre. It narrows the green.
  const contact = shooting
      ? contactOf(aiming, kit, tir ? [target] : g.balls.filter((p) => p.k !== 3))
      : null,
    side = contact ? Math.round(contact.side * 1000) / 1000 : 0,
    ahead = contact ? Math.round(contact.ahead * 200) / 200 : 0;
  const zones = useMemo(
    () =>
      tir
        ? tirWindow(tir.shot, side, ahead)
        : shooting
          ? shotWindow(kit, length, aiming.style, side, ahead)
          : pointWindow(kit, aiming.style, length),
    [tir?.shot, shooting, kit, aiming.style, length, side, ahead],
  );
  // Green zone of the gauge, narrower out of one's role. For a shot it is the real range that
  // drives the target away.
  const zone = zoneOf(zones[lining ? "line" : "force"], lining ? 0 : ideal);
  // What the player just did stays on screen until the boule has stopped, so that they can correct
  // themselves. Online, it also covers the wait for the server.
  const kept =
    stroke &&
    (anim
      ? g.last.id === stroke.id && g.last.aim.error === stroke.error
      : busy && g.seq + 1 === stroke.id);
  // Online, a teammate can step in to make the other call.
  const stepIn =
    active &&
    !local &&
    !player.bot &&
    me !== turn &&
    me % 2 === turn % 2 &&
    target &&
    caller(g, !g.call) === me;
  const name = flying ? g.players[g.last.actor].name : player.name;
  const actor = flying ? g.last.actor : turn;
  const stopped = !isLive(g) && !anim;
  // The state already knows how the throw ends: the score waits for the boules.
  const score = scoreShown(g, anim);
  // The player got on with the next throw: nothing about the last one stays in the way.
  const moved = canPlay && (!!charging || aimChoice?.seq === g.seq);
  function setAim(next) {
    setAimChoice({
      ...aiming,
      idle: false,
      ...next,
      ...(launching ? headTo(g, { ...aiming, ...next }) : legalAim(g, { ...aiming, ...next })),
      seq: g.seq,
      turn,
    });
  }
  function releaseGate() {
    charge.current = null;
    if (drag.current?.pull) drag.current = null;
    court.current?.swing(0);
    court.current?.run(null);
    setCharging("");
  }
  // Takes the throw back before the boule leaves. Nothing is known while the line needle runs: it is
  // free. Once the line is set, only once for each boule, or a player would start again until it is perfect.
  function cancel() {
    if (!cancelable) return;
    if (charging === "force") setTaken(g.seq);
    releaseGate();
  }
  function startGauge(step, line) {
    charge.current = {
      step,
      line,
      start: performance.now(),
      sweep: step === "jack" ? tuning.jack.sweep : sweepOf(aiming.style),
    };
    setCharging(step);
  }
  function setType(i) {
    if (charging || !may || tir) return;
    const shoot = isShot(i);
    if (shoot && !target) return;
    // The marker stays where the player left it, whatever the throw. Without one, still none.
    const kept = { ...aiming, style: i, seq: g.seq };
    // The team changes its mind, and someone else steps into the circle.
    const next = caller(g, shoot);
    if (next !== turn) {
      send({ action: "call", shoot }).then((done) => done && setAimChoice({ ...kept, turn: next }));
      return;
    }
    setAimChoice({ ...kept, turn });
  }
  useEffect(() => {
    let abort = false;
    import("../lib/court.js")
      .then(({ createCourt }) => {
        if (abort) return;
        court.current = createCourt(
          cvs.current,
          hud.current,
          back.current,
          (id) => setPlayed(id),
          g.map,
        );
        setLoaded(true);
      })
      .catch((e) => {
        console.error(e);
        setError(true);
      });
    return () => {
      abort = true;
      court.current?.dispose();
      court.current = null;
    };
  }, []);
  const seated = !local && me >= 0,
    talks = seated && chat,
    // Under the commands and the messages, the field of the chat.
    foot = talks && fold && !lying ? chatHeight : 0;
  useEffect(() => {
    if (loaded)
      court.current.update({
        foot,
        g,
        aim: aiming,
        zoom,
        canPlay,
        animate: anim,
        // Someone else is throwing: the broadcast camera faces the thrower.
        rival: local ? g.players[actor].bot : actor !== me,
      });
  }, [g, aimChoice, zoom, canPlay, anim, loaded, foot]);
  useEffect(() => {
    if (blocked || panel || !canPlay) releaseGate();
  }, [canPlay, blocked, panel]);
  useEffect(() => {
    const prev = lastGame.current;
    if (g.seq !== prev.seq) {
      setZoom(false);
      setPanel("");
      setHint(!g.tir && g.round === 1 && g.phase === "play" && g.balls.length === 1);
    }
    if (prev.turn !== g.turn) setPanel("");
    lastGame.current = g;
  }, [g]);
  // Names a notable throw once the boules have stopped, even if the next one starts meanwhile.
  useEffect(() => {
    // A precision shot has its own banner, with its points.
    if (!loaded || anim || !g.last || tir || announced.current === g.last.id) return;
    const { id, call, actor, fault } = g.last;
    const t = setTimeout(() => {
      announced.current = id;
      const text = fault
        ? [
            faults[fault][0],
            `${faults[fault][1]} ${sideName(g, 1 - (actor % 2))} ${
              duel
                ? placing(g) ? "le pose à la main" : "le lance à son tour"
                : placing(g) ? "le posent à la main" : "le lancent à leur tour"
            }.`,
          ]
        : calls[call];
      if (text) setShout({ id, text, team: actor % 2, lasts: shoutFor[fault ? "fault" : "call"] });
    }, 80);
    return () => clearTimeout(t);
  }, [anim, g, loaded]);
  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), shout.lasts);
    return () => clearTimeout(t);
  }, [shout]);
  // The commentator follows each throw from its start, once, even when muted or reconnecting mid-game.
  useEffect(() => {
    if (!comments) quiet();
    else if (charging || !g.last) cancelPendingLine();
    if (!g.last) {
      if (g.round === 1) pickLine.current = null;
      return;
    }
    if (!loaded || commented.current === g.last.id) return;
    commented.current = g.last.id;
    // Alone on a device, he remembers what he said there. Online, everyone hears the same lines.
    pickLine.current ??= createCommentator({ ...(local && diary()), me: local ? 0 : me, stats });
    const cues = pickLine.current.live(g);
    if (!comments || document.hidden) return;
    // A throw already over, after a reload: straight to the point.
    speak(anim ? cues : cues.filter((cue) => cue.at >= cues.at(-1).at).map((cue) => ({ ...cue, at: 0.3 })));
    if (local) keepLines(cues.flatMap((cue) => cue.ids));
  }, [anim, g, loaded, comments, charging]);
  // He also answers the chat, once the boules have stopped.
  const heard = useRef({});
  useEffect(() => {
    if (anim) return;
    for (const [seat, what] of Object.entries(chat ? reactions.shown : {})) {
      if (!what || !(what.id || what.text) || heard.current[seat] === what.key) continue;
      heard.current[seat] = what.key;
      if (!comments || charging || document.hidden) continue;
      const ids = pickLine.current?.reply(g, Number(seat), what);
      if (ids) speak([{ ids, at: 0.5, patience: 2.5 }], true);
    }
  }, [reactions.shown, chat, anim]);
  useEffect(() => {
    if (local && g.phase === "won" && !tir && !defi) keepGame(g);
  }, [local, g.phase, g.id]);
  useEffect(() => quiet, []);
  // One beginner tip per turn, each once per game. Computers play too fast to leave time to read.
  useEffect(() => {
    if (!helped || !loaded || !active || player.bot || tip?.seq === g.seq) return;
    const t = setTimeout(() => {
      const next = tipFor(g, { playing: canPlay, seen: tipsSeen.current });
      if (next) tipsSeen.current.add(next.id);
      setTip({ seq: g.seq, ...next });
    }, 80);
    return () => clearTimeout(t);
  }, [helped, loaded, active, player.bot, tip?.seq, g, canPlay]);
  function switchTips() {
    tipsSeen.current.clear();
    setTip(null);
    toggleTips();
  }
  useEffect(() => {
    if (!finale) return;
    setPlace("finale");
    return () => setPlace("port");
  }, [finale]);
  useEffect(() => {
    hush(!!charging || anim);
  }, [charging, anim]);
  useEffect(() => {
    if (!stopped) return;
    if (g.phase === "won") fx("win");
    else if (!tir || g.result.points) fx("score", { heat: stakes(g) });
  }, [stopped, stage === "won"]);
  // Twenty shots in a row: the next one comes by itself, unless a window is open.
  const tirDone = tir && stopped && stage === "end";
  useEffect(() => {
    if (!tirDone || blocked || panel) return;
    const t = setTimeout(() => send({ action: "next" }), 2400);
    return () => clearTimeout(t);
  }, [tirDone, blocked, panel]);
  useEffect(() => {
    if (local || !isLive(g)) return;
    const tick = () =>
      setSecs(
        Math.max(
          0,
          Math.ceil((room.stamp + room.timeLeft - Date.now()) / 1000),
        ),
      );
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [room]);
  useEffect(() => {
    if (!charging) return;
    let rid;
    function frame() {
      if (!charge.current) return;
      const v = draw(charge.current, performance.now());
      if (pin.current) pin.current.style.left = 100 * v + "%";
      if (charge.current.step === "jack") court.current?.run(runAt(v));
      if (charge.current.step === "line") court.current?.swing(v * 2 - 1);
      rid = requestAnimationFrame(frame);
    }
    frame();
    return () => cancelAnimationFrame(rid);
  }, [charging]);
  // The jack leaves the way it was pulled back, as last seen on screen.
  function letGo() {
    const { shot } = drag.current;
    releaseGate();
    if (!shot || !may) return;
    setAim(shot.aim);
    send({ action: "throw", aim: { ...spotAt(shot.aim, shot.run), style: aiming.style, error: 0 } });
  }
  // `time`: when the player made the gesture, which a busy device handles later.
  function shoot(time) {
    if (!may) return;
    const pos = charge.current ? seenAt(charge.current, time) : 0.5;
    // First step: keep the line, then set the force.
    if (charge.current?.step === "line") {
      const line = pos * 2 - 1;
      court.current?.swing(line);
      startGauge("force", line);
      return;
    }
    const line = charge.current?.line,
      thrown = charge.current?.step === "jack",
      spot = thrown ? spotAt(aiming, runAt(pos)) : aiming,
      error = pos * 2 - 1;
    // The jack has no gauge. A throw takes the next number of the game.
    if (charge.current && !thrown) setStroke({ id: g.seq + 1, line, error, zones, ideal });
    releaseGate();
    setHint(false);
    send({
      action: "throw",
      aim: {
        x: spot.x,
        z: spot.z,
        style: aiming.style,
        line,
        error,
      },
    });
  }
  function press(time) {
    if (!may) return;
    if (aiming.idle) {
      setHint(true);
      return;
    }
    if (placing(g) || charge.current) {
      shoot(time);
      return;
    }
    if (launching) {
      startGauge("jack");
      return;
    }
    startGauge("line");
    if (g.left[turn] > 1) fx("hand", { k: kit });
  }
  function release(time) {
    if (charge.current && time - charge.current.start > 235) shoot(time);
  }
  function down(e) {
    if (!may || charging) return;
    if (launching && (e.button !== 0 || !e.isPrimary)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // The first gesture puts the marker under the finger. The next ones move it from where it is.
    const from = (aiming.idle && court.current.pick(e.clientX, e.clientY)) || aiming;
    drag.current = { x: e.clientX, y: e.clientY, a: from, moved: false };
    if (!launching) return;
    Object.assign(drag.current, { pull: true, id: e.pointerId, shot: null });
    setZoom(false);
    setCharging("rest");
    court.current.pull(0, 0);
  }
  function move(e) {
    const start = drag.current;
    if (start?.pull) {
      if (e.pointerId !== start.id || !may) return;
      start.shot = court.current.pull(e.clientX - start.x, e.clientY - start.y);
      setCharging(start.shot ? "pull" : "rest");
      return;
    }
    if (!start || !may || charging) return;
    let dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 4 && !start.moved) return;
    start.moved = true;
    const scale =
      (zoom ? 0.00235 : stage === "jack" ? 0.013 : 0.0065) *
      Math.max(1, 700 / innerHeight);
    setAim({
      x: start.a.x + dx * scale,
      z: start.a.z - dy * scale * (zoom ? 1 : 1.55),
    });
    setHint(false);
  }
  function up(e) {
    if (!drag.current) return;
    if (drag.current.pull) {
      if (e.pointerId === drag.current.id) letGo();
      return;
    }
    if (!drag.current.moved && may && !charging) {
      const pick = court.current.pick(e.clientX, e.clientY);
      // Never onto a boule: hitting its middle is the skill.
      if (pick) setAim(pick);
    }
    drag.current = null;
  }
  useEffect(() => {
    // Letters, digits, arrows and the space bar belong to the message being written.
    const writing = (e) => e.target.tagName === "INPUT";
    function key(e) {
      if (writing(e)) {
        if (e.key === "Escape") e.target.blur();
        return;
      }
      if (blocked || panel) {
        if (e.key === "Escape") setPanel("");
        return;
      }
      if (e.key === "Escape") {
        if (charging) cancel();
        else setPanel("menu");
        return;
      }
      if (tirDone && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) send({ action: "next" });
        return;
      }
      if (e.key.toLowerCase() === "z" && active) {
        setZoom(!zoom);
        return;
      }
      if (!may || document.activeElement?.tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && !drag.current?.pull) press(e.timeStamp);
        return;
      }
      if (charging) return;
      if (["1", "2", "3", "4"].includes(e.key) && stage === "play")
        setType(Number(e.key) - 1);
      const step = e.shiftKey ? 0.005 : zoom ? 0.01 : 0.035;
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        setAim({
          x:
            aiming.x +
            step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
          z:
            aiming.z + step * ((e.key === "ArrowUp") - (e.key === "ArrowDown")),
        });
      }
    }
    function keyUp(e) {
      if (writing(e)) return;
      if (e.code === "Space") {
        e.preventDefault();
        release(e.timeStamp);
      }
    }
    document.addEventListener("keydown", key);
    document.addEventListener("keyup", keyUp);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("keyup", keyUp);
    };
  });
  const control = (
    <button
      ref={meter}
      disabled={!may || aiming.idle}
      aria-label={
        stage === "jack"
          ? "Poser le cochonnet"
          : charging
            ? "Relâcher"
            : aiming.idle
              ? "Lancer, une fois la visée posée"
              : "Lancer"
      }
      className={"btn launch " + (charging ? "running" : "")}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        press(e.timeStamp);
      }}
      onPointerUp={(e) => {
        // The gauge held down: slide to « Annuler » and let go.
        if (document.elementFromPoint(e.clientX, e.clientY)?.closest(".cancel")) cancel();
        else release(e.timeStamp);
      }}
      onPointerCancel={cancel}
      onClick={(e) => {
        if (e.detail === 0) press(e.timeStamp);
      }}
    >
      {busy
        ? "Envoi…"
        : stage === "jack"
          ? "Poser le cochonnet"
          : charging
            ? lining
              ? "Cale !"
              : shooting
                ? "Tire !"
                : "Pointe !"
            : aiming.idle
              ? "Vise"
              : "Lancer"}
    </button>
  );
  const crews = seated && !duel && <CrewButtons crew={crew} setCrew={setCrew} />,
    // Lines of the list on a phone. A tip opens under them.
    listed = seated
      ? g.players.filter((p, i) => crew === i % 2 || isCut(p, room.away?.[i])).length
      : 0;
  const sides = duel && {
    g,
    seated,
    me,
    away: room.away,
    turn: active ? turn : -1,
    secs: local || player.bot ? null : Math.min(60, secs),
  };
  // On a phone, what is said about a throw takes the place of the line under the ground, or of the
  // labels over the commands. Elsewhere, of the banner of the turn.
  const said = shout && !stopped && !moved && shout,
    notice = small && said && (
      <div key={said.id} className={"said t" + said.team} style={{ "--lasts": said.lasts + "ms" }}>
        <b>{said.text[0]}</b>
        <span>{said.text[1]}</span>
      </div>
    );
  useKnock(reactions.log, me, !talks || !!charging);
  const lastPlayer = g.last && g.players[g.last.actor];
  return (
    <div
      className={"board" + (finale ? " finale" : "") + (duel ? " duel" : "")}
      style={{ "--listed": listed, "--foot": foot + "px" }}
    >
      <div ref={back} className="vista"></div>
      <canvas className="scene" ref={cvs} />
      <canvas
        className={"hud " + (may ? "drag" : "")}
        ref={hud}
        aria-label="Boulodrome en 3D. Touche le terrain ou glisse pour viser, touche Z pour zoomer et espace pour lancer. Pour le cochonnet, tire en arrière et lâche."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          if (drag.current?.pull) releaseGate();
          drag.current = null;
        }}
      />
      <div className="matchbar">
        <img className="mini" src="/logo.webp" alt="Pastaga Club" />
        {tir ? <TirScore g={g} anim={anim} /> : defi ? <DefiScore g={g} anim={anim} /> : finale ? <FinaleScore g={g} score={score} mine={mine} duel={sides}>{crews}</FinaleScore> : <PortScore g={g} score={score} mine={mine} duel={sides}>{crews}</PortScore>}
        <div className="toolset">
          <button
            className="round aud"
            onClick={toggle}
            aria-label={sound ? "Couper le son" : "Activer le son"}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className={"round" + (update ? " news" : "")}
            disabled={!!charging}
            onClick={() => setPanel("menu")}
            aria-label={
              "Menu de la partie" + (update ? ", nouvelle version du jeu" : "")
            }
          >
            <Menu />
          </button>
        </div>
      </div>
      {seated && <Attendance g={g} me={me} away={room.away} crew={crew} />}
      {talks && (
        <>
          {!charging && <Bursts players={g.players} shown={reactions.shown} />}
          {fold ? (
            <TalkBar
              me={me}
              players={g.players}
              chat={reactions}
              busy={!!charging}
              react={react}
              say={say}
              hint={duel ? `Écrire à ${g.players[1 - me].name}…` : "Écrire aux autres…"}
            />
          ) : (
            <Talk players={g.players} chat={reactions} busy={!!charging} react={react} say={say} />
          )}
        </>
      )}
      {!loaded && (
        <div className="loader">
          {rendererError ? (
            <button onClick={() => location.reload()}>
              Recharger le terrain
            </button>
          ) : (
            "On ratisse la piste…"
          )}
        </div>
      )}
      {tir && stage !== "won" && (
        <TirBar g={g} disabled={!!charging} open={() => setPanel("turn")} />
      )}
      {!stopped && !tir && (
        <div className={"turnbar t" + (actor % 2)}>
          <button
            className="player"
            aria-label="Voir l’ordre de jeu"
            disabled={!active || !!charging}
            onClick={() => setPanel("turn")}
          >
            <span className="chip" />
            <b>{name}</b>
            {active && !charging && <ChevronDown size={17} />}
            <span className="playerkit">
              {(flying ? g.last.k : kit) === 3
                ? "Cochonnet"
                : (g.size > 1 ? kits[g.players[actor].kit].role + " · " : "") +
                  kits[g.players[actor].kit].gram +
                  " g"}
            </span>
          </button>
          {active && (
            <span className="activeinfo">
              <span className={mine < 0 || canPlay ? "" : "whose"}>
                {mine < 0
                  ? duel ? "À toi de jouer" : teams[turn % 2]
                  : canPlay
                    ? local
                      ? "À toi de jouer"
                      : "Ton tour"
                    : turn % 2 === mine
                      ? "Ton équipe"
                      : "Adversaire"}
              </span>
              {!local && !player.bot && (
                <b className={secs < 11 ? "low" : ""}>
                  <i> · </i>
                  {Math.min(60, secs)} s
                </b>
              )}
            </span>
          )}
        </div>
      )}
      {active && (
        <div className="side" role="group" aria-label="Outils">
          {!tir && !defi && (
            <button className="round" aria-label="Stats en direct" disabled={!!charging} onClick={() => setPanel("stats")}>
              <ChartNoAxesColumn />
              <span aria-hidden>Stats</span>
            </button>
          )}
          <button
            className="round"
            aria-label={zoom ? "Vue du cercle" : "Zoomer sur le jeu"}
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
            <span aria-hidden>Loupe</span>
          </button>
          {!!rank.length && (
            <button
              className="round measure-tool"
              aria-label="Mesurer les boules"
              disabled={!!charging}
              onClick={() => setPanel("measure")}
            >
              <Ruler />
              <span aria-hidden>Mètre</span>
            </button>
          )}
        </div>
      )}
      {active && p.team >= 0 && (
        <button
          className={"leading t" + p.team}
          aria-label={`${sideName(g, p.team)} ${duel ? "a" : "ont"} le point à ${fmtGap(rank[0].d)}, plus ${p.n}. Voir les mesures`}
          disabled={!!charging}
          onClick={() => setPanel("measure")}
        >
          <span className="chip" />
          <span>
            <span className="holder">{sideName(g, p.team)} <i>{duel ? "a" : "ont"} le point</i> · </span>
            {fmtGap(rank[0].d)}
          </span>
          <span className="pluspt">+{p.n}</span>
        </button>
      )}
      {tir && canPlay && !charging && !zoom && tir.shot % distances.length === 0 && (
        <TirNote shot={tir.shot} />
      )}
      {defi && !g.last && canPlay && !charging && !zoom && <DefiNote g={g} />}
      {helped && active && tip?.id && tip.seq === g.seq && !charging && !shout && !zoom && (
        <aside className={"tip" + (stage === "jack" ? " low" : "")} aria-live="polite">
          <Lightbulb size={20} />
          <div>
            <b>{tip.title}</b>
            <p>{tip.text}</p>
          </div>
          <button
            aria-label="Fermer l’astuce"
            onClick={() => setTip({ seq: g.seq })}
          >
            <X size={18} />
          </button>
        </aside>
      )}
      {active && !canPlay && (
        <div className="watch">
          {notice || <span>
            {player.name}{" "}
            {room.away?.[turn]
              ? "n’est plus en ligne, l’ordi va jouer"
              : stage === "jack"
                ? placing(g) ? "pose le cochonnet" : "lance le cochonnet"
                : "prépare son coup"}
            …
          </span>}
          {stepIn && (
            <button
              className="btn gold compact"
              disabled={busy}
              onClick={() => send({ action: "call", shoot: !g.call })}
            >
              {g.call ? "On pointe, j’y vais" : "On tire, j’y vais"}
            </button>
          )}
        </div>
      )}
      {kept && <Stroke {...stroke} />}
      {anim && !kept && (
        <div className="watch flight">
          {notice || (flying.k === 3
            ? "Envoie le bouchon !"
            : isShot(flying.aim.style)
              ? flying.aim.style === 3 ? "À la raspaille !" : "Au fer !"
              : flying.aim.style === 1
                ? "En portée !"
                : "Ça roule…")}
        </div>
      )}
      <div className="shoutzone" aria-live="polite">
        {!small && said && (
          <div
            key={said.id}
            className={"shout t" + said.team}
            style={{ "--lasts": said.lasts + "ms" }}
          >
            <b>{said.text[0]}</b>
            <span>{said.text[1]}</span>
          </div>
        )}
      </div>
      {canPlay && !kept && (
        <div className={"controls t" + (turn % 2) + " " + (stage === "jack" ? "jack" : "")}>
          {notice || <div className="aimer">
            {(hint || aiming.idle) && !charging && !launching && (
              <span className="tips">
                <Hand size={17} />
                {aiming.idle
                  ? shooting ? "Touche pour viser" : "Touche où elle tombe"
                  : shooting ? "Glisse pour ajuster" : "Choisis où elle tombe"}
              </span>
            )}
            {launching && !charging && (
              <span className="distance">
                <Target size={17} />6 à 10 m<small>un seul essai</small>
              </span>
            )}
            {/* When pointing, no figure: the player reads the distance and the roll on the ground. */}
            {!launching && !aiming.idle && (shooting || stage === "jack") && (
            <span className="distance">
              <Target size={17} />
              {fmtM(dist(aiming) - 0.25)}
              {stage === "jack" && <small>6 à 10 m</small>}
              {contact && (
                <small className="contact">
                  <ContactIcon {...contact} />
                  {contactName(contact, zones.line[1])}
                </small>
              )}
            </span>
            )}
          </div>}
          {(charging === "line" || charging === "force") && (
            <div className="call">
              <button type="button" className="cancel" disabled={!cancelable} onClick={cancel}>
                Annuler
                <small>{charging === "line" ? "revenir à la visée" : cancelable ? "une fois par boule" : "déjà fait"}</small>
              </button>
            </div>
          )}
          {target && !tir && !charging && (
            <div className="call" role="group" aria-label="On pointe ou on tire ?">
              {[false, true].map((shoot) => (
                <button
                  key={String(shoot)}
                  type="button"
                  disabled={!may || !!charging}
                  aria-pressed={shooting === shoot}
                  className={shooting === shoot ? "chosen" : ""}
                  onClick={() => shooting !== shoot && setType(shoot ? 2 : 0)}
                >
                  {shoot ? "On tire" : "On pointe"}
                  {g.size > 1 && (
                    <small>{g.players[caller(g, shoot)].name}</small>
                  )}
                </button>
              ))}
            </div>
          )}
          {launching ? (
            // Only a reminder: the gesture starts anywhere, even here.
            charging !== "pull" && (
              <p className="pullback">
                {busy
                  ? "Envoi…"
                  : charging === "rest"
                    ? "Tire vers toi, ou lâche pour annuler"
                    : charging
                      ? "Lâche !"
                      : <><Hand size={22} />Tire en arrière et lâche</>}
              </p>
            )
          ) : stage === "jack" ? (
            control
          ) : (
            <div className={"console" + (tir ? " single" : "")}>
              {!tir && <div className="styles">
                {(shooting ? [2, 3] : [0, 1]).map((i) => [types[i], i]).map(([s, i]) => (
                  <button
                    disabled={charging}
                    type="button"
                    className={aiming.style === i ? "chosen" : ""}
                    aria-pressed={aiming.style === i}
                    key={i}
                    onClick={() => setType(i)}
                  >
                    <StyleIcon i={i} />
                    {s}
                  </button>
                ))}
              </div>}
              <div className="power">
                <div className="meterlabel">
                  <span>
                    {lining ? "1/2 · Ligne" : "2/2 · Force"}
                  </span>
                  <b>{ease[unease(kit, aiming.style)]}</b>
                </div>
                <div className="gauge">
                  {!aiming.idle && <div style={zone} className="perfect" />}
                  <div
                    ref={pin}
                    className="needle"
                    style={{ left: charging ? undefined : "0%" }}
                  />
                </div>
              </div>
              {control}
            </div>
          )}
        </div>
      )}
      {tirDone && <TirShot g={g} next={() => send({ action: "next" })} />}
      {tir && stage === "won" && (
        <TirEnd g={g} again={() => send({ action: "again" })} exit={() => open("exit")}>
          {gain}
          {update && <UpdateButton playing />}
        </TirEnd>
      )}
      {stopped && defi && (
        <DefiEnd g={g} pop={pop} look={() => setPanel("measure")} exit={leave} friends={friends} open={() => open("friends")}>
          {gain}
          {update && <UpdateButton playing />}
        </DefiEnd>
      )}
      {stopped && !tir && !defi && finale && stage !== "won" && (
        <Interlude
          g={g}
          mine={mine}
          tips={tips}
          busy={busy}
          next={() => send({ action: "next" })}
          measure={() => setPanel("measure")}
          exit={() => open("exit")}
        />
      )}
      {stopped && !tir && !defi && (!finale || stage === "won") && (
        <div className="veil resultveil">
          <div className="panel small">
            <div className="eyebrow">
              {stage === "won"
                ? "Partie terminée"
                : "Mène " + g.round + " · " + g.result.reason}
            </div>
            {stage === "won" && <Trophy className="cup" />}
            <h2>
              {stage === "won"
                ? sideName(g, g.lead) + (duel ? " gagne !" : " gagnent !")
                : g.result.team < 0
                  ? "Mène nulle"
                  : sideName(g, g.lead) +
                    (duel ? " marque " : " marquent ") +
                    g.result.n +
                    " point" +
                    (g.result.n > 1 ? "s" : "") +
                    " !"}
            </h2>
            {calls[g.last?.call] && (
              <p className={"lastcall t" + (g.last.actor % 2)}>
                Dernière boule : <b>{calls[g.last.call][0]}</b>
              </p>
            )}
            <div className="results">
              {[0, 1].map((t) => (
                <span key={t} className={"t" + t}>
                  {sideName(g, t)}
                  <b>{g.score[t]}</b>
                  <Mine g={g} t={t} mine={mine} />
                </span>
              ))}
            </div>
            {stage === "won" ? (
              <p>
                {g.score.includes(0)
                  ? "Oh fan ! Une Fanny sur le Vieux-Port !"
                  : "La Bonne Mère en a vu des parties, mais celle-là !"}
              </p>
            ) : (
              <p>
                {g.result.reason === "But nul"
                  ? "Le bouchon a pris le large ! "
                  : ""}
                {sideName(g, g.lead)} {duel ? "ouvre" : "ouvrent"} la prochaine mène.
              </p>
            )}
            {stage === "won" && gain}
            {tips && stage !== "won" && (
              <p className="tipline">{resultTip(g)}</p>
            )}
            {rank.length > 0 && (
              <button className="link" onClick={() => setPanel("measure")}>
                Voir les mesures
              </button>
            )}
            {stage === "won" ? (
              host ? (
                <button
                  className="btn gold"
                  disabled={busy}
                  onClick={() => send({ action: "again" })}
                >
                  La revanche
                </button>
              ) : (
                <p>Le capitaine peut lancer la revanche.</p>
              )
            ) : (
              <button
                className="btn gold"
                disabled={busy}
                onClick={() => send({ action: "next" })}
              >
                Mène suivante
              </button>
            )}
            {stage === "won" && update && <UpdateButton playing />}
            <button className="link" onClick={() => open("exit")}>
              Quitter la partie
            </button>
          </div>
        </div>
      )}
      {panel === "stats" && (
        <LiveStats g={g} score={score} close={() => setPanel("")} measure={() => setPanel("measure")} />
      )}
      {panel === "measure" && <Measure g={g} close={() => setPanel("")} />}
      {panel === "turn" && tir && <TirSheet g={g} close={() => setPanel("")} />}
      {panel === "turn" && !tir && (
        <LineupPopup
          g={g}
          shoot={isShot(aiming.style)}
          close={() => setPanel("")} />
      )}
      {panel === "menu" && (
        <div className="veil">
          <div className="panel small menuplay">
            <button
              className="round close"
              onClick={() => setPanel("")}
              aria-label="Fermer"
            >
              <X />
            </button>
            <div className="eyebrow">
              {tir || defi ? "En solo" : local ? "Même écran" : "Salon " + room.code}
              {!tir && !defi && levelName(g) && " · Ordis niveau " + levelName(g)}
            </div>
            <h2>
              {tir ? "Tir de précision" : defi ? "Défi du jour" : `${formats[g.size].name} en ${goalOf(g.goal)}`}
            </h2>
            <button className="btn gold" onClick={() => setPanel("")}>
              Reprendre
            </button>
            {update && <UpdateButton playing />}
            <button
              className="link"
              onClick={() => {
                setPanel("");
                open("rules");
              }}
            >
              <BookOpen /> Comment jouer
            </button>
            <button className="link" onClick={toggle}>
              {sound ? <Volume2 /> : <VolumeX />}
              {sound ? "Couper le son" : "Activer le son"}
            </button>
            {sound && (
              <button className="link" onClick={toggleCrowd}>
                <Drum />
                {crowd ? "Couper le public et l'ambiance" : "Activer le public et l'ambiance"}
              </button>
            )}
            {sound && (
              <button className="link" onClick={toggleComments}>
                {comments ? <Mic /> : <MicOff />}
                {comments ? "Couper le commentateur" : "Activer le commentateur"}
              </button>
            )}
            {!tir && !defi && (
              <button className="link" onClick={switchTips}>
                <Lightbulb />
                {tips ? "Couper les astuces" : "Activer les astuces"}
              </button>
            )}
            {seated && (
              <button className="link" onClick={toggleChat}>
                <MessageCircle />
                {chat ? "Couper le chat" : "Activer le chat"}
              </button>
            )}
            {expand && (
              <button className="link" onClick={expand}>
                {full ? <Minimize /> : <Maximize />}
                {full ? "Quitter le plein écran" : "Plein écran"}
              </button>
            )}
            <button
              className="link"
              onClick={() => {
                setPanel("");
                open("exit");
              }}
            >
              <LogOut /> {tir ? "Quitter l’épreuve" : defi ? "Quitter le défi" : "Quitter la partie"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

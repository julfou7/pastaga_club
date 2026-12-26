"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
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
  ChevronRight,
  Check,
  RotateCcw,
  Maximize,
  Minimize,
  Lightbulb,
  MessageCircle,
  ChartNoAxesColumn,
  Drum,
  Gauge,
  Share2,
} from "lucide-react";
import { RoleAnswer, RolePick } from "./Roles";
import { Choices, Countdown, Unsure, Vote } from "./Vote";
import {
  teams,
  isDuel,
  sideName,
  formats,
  formatName,
  hasRole,
  mayChangeRole,
  roleAsked,
  askerOf,
  goalOf,
  hurry,
  turnTime,
  handOver,
  chronoOf,
  paces,
  levelName,
  boulesOf,
  remaining,
  lineup,
  caller,
  mayCall,
  mayVote,
  forcerOf,
  isVoted,
  votersOf,
  votesOf,
  foe,
  points,
  scoreShown,
  standingShown,
  jack,
  nullBoules,
  ranking,
  durationFor,
  pauseOf,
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
  sideOf,
  pointWindow,
  pointing,
  shootingStyles,
  unease,
  tuning,
  clamp,
  kits,
  types,
  isShot,
  sweepOf,
} from "../lib/physics.mjs";
import { asked } from "../lib/rematch.mjs";
import { helping, pingText } from "../lib/pings.mjs";
import { FaceOff } from "./Rivals";
import { Rematch } from "./Rematch";
import { circleAt, tracing } from "../lib/circle.mjs";
import { faults, headTo, placing, runAt, throwing } from "../lib/jack.mjs";
import { draw, seenAt, slide } from "../lib/gauge.mjs";
import { gripOf, holdsFor, wheelTimes } from "../lib/closer.mjs";
import { follow } from "../lib/drag.mjs";
import { entranceOf, mapOf, maps } from "../lib/maps.mjs";
import { cancelPendingLine, fx, onLine, prepare, quiet, scene, setPlace, speak } from "../lib/sound.mjs";
import { cheerOf, decisive, headline, stakes } from "../lib/stakes.mjs";
import { createCommentator } from "../lib/commentary.mjs";
import { createTally, modeOf } from "../lib/audit.mjs";
import { createMeter, deviceOf, mayMeasure } from "../lib/meter.mjs";
import { diary, keepGame, keepLines } from "../lib/diary.mjs";
import { calls } from "../lib/calls.mjs";
import { levelTag } from "../lib/collection.mjs";
import { prepareScreen, wantsFast } from "../lib/screen.js";
import Pace from "./Pace";
import { tipFor, resultTip } from "../lib/tips.mjs";
import { isNewStation, isPlayed, levelIn, standingOf, tirWindow } from "../lib/tir.mjs";
import { Balance, BotTag, isCut, Named, Presence } from "./Presence";
import { Bursts, Talk, TalkBar, useKnock } from "./Reactions";
import { LiveStats } from "./LiveStats";
import { Fanny } from "./Fanny";
import { Winner } from "./Winner";
import { Intro } from "./Intro";
import { News } from "./News";
import { newsFor, newsIn } from "../lib/news.mjs";
import { Recap } from "./Recap";
import { fannyOf } from "../lib/fanny.mjs";
import { useMedia } from "../hooks/use-media";
import { LevelEnd, TirBar, TirEnd, TirNote, TirScore, TirSheet, TirShot } from "./Tir";
import { DefiEnd, DefiNote, DefiScore } from "./Defi";
import { CentEnd, CentNote, CentScore } from "./Cent";
import { outcomeOf } from "../lib/cent.mjs";
import { isLaidOut } from "../lib/solo.mjs";
import { UpdateButton } from "./Update";
import { isKid, isTooClose, kidAim, kidPick, kidTarget, kidWindow } from "../lib/kid.mjs";
import { KidControls, KidEnd, KidPass, KidScore, KidStroke } from "./Kid";

// A child presses long and often. In the child mode, a gauge that just started does not stop (ms), and lifting the
// finger only counts once the needle nears the green.
const jitter = 350,
  longPress = 700;
const idleAfter = 9000; // ms without a throw before the commentator tells a story
const warning = 5; // seconds left when the player is warned by a sound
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
// Colours behind the scenery, which only show without WebGL: those of the port otherwise.
const sky = { candou: " candou", vague: " candou", finale: " candou", nuit: " night", masters: " night" };
// What the mène would bring if it stopped now (`p`, from `points`), beside the score of the team that has the point.
const Held = ({ g, t, p, busy, measure }) =>
  p?.team === t && (
    <button
      className="held"
      aria-label={`${sideName(g, t)} ${isDuel(g) ? "a" : "ont"} le point, plus ${p.n} si la mène s’arrête là. Voir les mesures`}
      disabled={busy}
      onClick={measure}
    >
      +{p.n}
    </button>
  );
// Top of a phone, on all maps: the score also tells whose turn it is, the time left, who is
// connected and what the mène would bring now (`p`, from `points`).
function TopScore({ g, score, mine, me, seated, away, up, thrower, secs, p, busy, crew, setCrew, order, measure, see }) {
  const duel = isDuel(g),
    time = secs != null && <time className={secs <= hurry(g) ? "low" : ""}>{secs} s</time>;
  return (
    <div className={"topscore" + (up < 0 ? "" : " live")}>
      {[0, 1].map((t) => {
        const crewed = g.players.filter((one, i) => one && i % 2 === t);
        return (
          <div key={t} className={"line t" + t + (up === t ? " up" : "")} aria-current={up === t || undefined}>
            {duel ? (
              <div className="whose name">
                <button className="who1" disabled={busy} aria-label={"Voir le profil de " + sideName(g, t)} onClick={() => see(t)}>
                  <b>{sideName(g, t)}</b>
                </button>
                <Mine g={g} t={t} mine={mine} />
                {g.players[t].bot ? <BotTag short /> : seated && t !== me && <Presence p={g.players[t]} away={away?.[t]} />}
                {up === t && time}
              </div>
            ) : (
              <div className="whose">
                {seated ? (
                  <button
                    className="name crewname"
                    aria-expanded={crew === t}
                    aria-label={"Joueurs de l’équipe " + teams[t]}
                    onClick={() => setCrew(crew === t ? -1 : t)}
                  >
                    <b>{teams[t]}</b>
                    <ChevronDown size={14} aria-hidden />
                    {t === mine && <em className="mine">Toi</em>}
                  </button>
                ) : (
                  <div className="name">
                    <b>{teams[t]}</b>
                    {t === mine && <em className="mine">Toi</em>}
                  </div>
                )}
                {up === t ? (
                  <button className="thrower" aria-label={thrower.name + ". Voir l’ordre de jeu"} disabled={busy} onClick={order}>
                    <span><Named p={thrower} short /></span>
                    {time}
                  </button>
                ) : (
                  <div className="thrower">
                    <span>
                      {crewed.map((one, n) => (
                        <Fragment key={n}>
                          {n > 0 && " · "}
                          <Named p={one} short />
                        </Fragment>
                      ))}
                    </span>
                  </div>
                )}
              </div>
            )}
            <Pips g={g} t={t} />
            <div className="mark">
              <strong>{score[t]}</strong>
              <Held g={g} t={t} p={p} busy={busy} measure={measure} />
            </div>
          </div>
        );
      })}
      <div className="goal">
        <span>Premier à {goalOf(g.goal)}</span>
        <span>Mène {g.round}</span>
      </div>
    </div>
  );
}
function PortScore({ g, score, mine, held }) {
  return (
    <div className="score">
      {[0, 1].map((t) => (
        <div key={t} className={"scoreteam t" + t}>
          <Mine g={g} t={t} mine={mine} />
          <div>
            <b>{sideName(g, t)}</b>
            {isDuel(g) && g.players[t].bot && <BotTag />}
            <span
              className="pips"
              aria-label={remaining(g, t) + " boules restantes"}
            >
              {Array.from({ length: boulesOf(g) }, (_, i) => (
                <i key={i} className={remaining(g, t) > i ? "ready" : ""} />
              ))}
            </span>
          </div>
          <div className="mark">
            <strong>{score[t]}</strong>
            <Held g={g} t={t} {...held} />
          </div>
        </div>
      ))}
      <div className="inning">
        Mène {g.round}
        <small>Premier à {goalOf(g.goal)}</small>
      </div>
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
function FinaleScore({ g, score, mine, held }) {
  return (
    <div className="score">
      {[0, 1].map((t) => (
        <div key={t} className={"scoreteam t" + t}>
          <b>{sideName(g, t)}</b>
          {isDuel(g) && g.players[t].bot && <BotTag />}
          <Mine g={g} t={t} mine={mine} />
          <Pips g={g} t={t} />
          <div className="mark">
            <strong>{score[t]}</strong>
            <Held g={g} t={t} {...held} />
          </div>
        </div>
      ))}
      <div className="inning">
        <span>Premier à {goalOf(g.goal)}</span>
        <span>Mène {g.round}</span>
      </div>
    </div>
  );
}
// Online, tells who is really there, opponents first. A phone only shows the team that was
// tapped, but a player who is cut off always shows.
function Attendance({ g, me, away, crew, busy, see }) {
  const players = g.players
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p)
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
          <button disabled={busy} aria-label={"Voir le profil de " + p.name} onClick={() => see(i)}>
            <b>{p.name}{i === me && " (toi)"}</b>
            {!p.bot && <Balance stats={p.stats} />}
            <Presence p={p} away={away?.[i]} waiting />
          </button>
        </li>
      ))}
    </ul>
  );
}
// Banner at the bottom of the screen between two mènes, so that the boules stay in sight.
function Interlude({ g, mine, tips, busy, next, measure, exit, roles }) {
  const { team, n, reason } = g.result,
    call = calls[g.last?.call];
  return (
    <div className="interlude" role="dialog" aria-label={"Fin de la mène " + g.round}>
      <div className="headline">
        <span>{reason === "But nul" ? "But nul : le bouchon a pris le large" : g.map === "masters" ? "La finale du Pastaga Masters" : "La finale du Vieux-Port"}</span>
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
              {isDuel(g) && g.players[t].bot && <BotTag />}
              <Mine g={g} t={t} mine={mine} />
              {!isDuel(g) && (
                <small>
                  {g.players
                    .filter((p, i) => p && i % 2 === t)
                    .map((p, n) => (
                      <Fragment key={n}>
                        {n > 0 && " · "}
                        <Named p={p} short />
                      </Fragment>
                    ))}
                </small>
              )}
            </div>
            {team === t && <i className="scored">+{n}</i>}
            <strong>{g.score[t]}</strong>
          </div>
        ))}
      </div>
      {roles}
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
            "M3 11Q6 12 8 19H29",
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
function LineupPopup({ g, shoot, close, see, roles }) {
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
              <button
                key={i}
                aria-label={"Voir le profil de " + p.name}
                onClick={() => see(i)}
                className={
                  "seat pickseat " +
                  (g.turn === i ? "current" : g.left[i] ? "" : "spent")
                }
              >
                <span>
                  {hasRole(g, i) ? kits[p.kit].role : isDuel(g) ? formats[1].name : "Polyvalent"}
                  <small>
                    <Named p={p} />
                    {!p.bot && levelTag(p.level) ? " · " + levelTag(p.level) : ""} · {kits[p.kit].gram} g
                  </small>
                </span>
                <b>
                  {g.left[i]} boule{g.left[i] > 1 ? "s" : ""}
                </b>
                {g.turn === i && <Check />}
                <ChevronRight size={16} aria-hidden />
              </button>
            );
          })}
        </div>
        <p>
          {order.length < 2
            ? isDuel(g)
              ? "En tête-à-tête, chacun pointe et tire lui-même."
              : "Seul dans l’équipe, on pointe et on tire soi-même."
            : shoot
              ? "Pour pointer, c’est l’ordre inverse."
              : "Pour tirer, c’est l’ordre inverse."}
        </p>
        {roles}
      </div>
    </div>
  );
}
function Measure({ g, close }) {
  const r = ranking(g),
    dead = nullBoules(g),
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
              <b><Named p={g.players[v.player]} /></b>
              {i < best.n && <span className="point">+1</span>}
              <strong>{fmtGap(v.d)}</strong>
            </div>
          ))}
          {dead.map((v) => (
            <div className={"dead t" + v.team} key={v.id}>
              <span className="chip" />
              <b><Named p={g.players[v.player]} /></b>
              <strong>Morte</strong>
            </div>
          ))}
        </div>
        <p>
          {!r.length
            ? dead.length
              ? "Aucune boule à mesurer."
              : "Il n’y a pas encore de boule en jeu."
            : "Écart entre le bord de chaque boule et le cochonnet."}
        </p>
      </div>
    </div>
  );
}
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
  mention,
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
  paced,
  togglePaced,
  chat,
  toggleChat,
  reactions,
  react,
  say,
  type,
  pings,
  point,
  expire,
  leave,
  gain,
  playLevel,
  campaign,
  playCent,
  centMap,
  stars,
  stats,
  friends,
  see,
  onStage,
}) {
  const { game: g, me, local } = room,
    // Solo precision shooting. See lib/tir.mjs.
    tir = g.tir,
    // Daily challenge. See lib/defi.mjs.
    defi = g.defi,
    // One of « Les 100 défis ». See lib/cent.mjs.
    cent = g.cent,
    // The boules were laid out in advance: a mène on its own, not a game.
    laid = isLaidOut(g),
    // Child mode. See lib/kid.mjs.
    // A child among the others in a usual game has these screens too, on this device only.
    kid = !!g.kid || (!local && !!g.players[me]?.kid),
    helped = tips && !tir && !laid && !kid,
    duel = isDuel(g),
    // The game is over: online, everyone says whether they play again.
    voting = !local && g.phase === "won" && asked(g).length > 1,
    // A final has its own score, banner and sounds.
    finale = maps[mapOf(g.map)].televised,
    turn = g.turn,
    stage = g.phase,
    mine = myTeam(room),
    player = g.players[turn],
    kit = stage === "jack" ? 3 : player.kit,
    // The jack is thrown, not placed: only its direction is aimed.
    launching = throwing(g);
  const [aimChoice, setAimChoice] = useState(null),
    // Where the player started to shoot this boule: the marker of the shot no longer moves.
    [locked, setLocked] = useState(null),
    [circle, setCircle] = useState(null),
    [zoom, setZoom] = useState(false),
    // The picture is enlarged by the wheel or two fingers: see lib/closer.mjs.
    [near, setNear] = useState(false),
    [crew, setCrew] = useState(-1),
    [panel, setPanel] = useState(""),
    [charging, setCharging] = useState("");
  const [played, setPlayed] = useState(room.skip || -1),
    // Whether the player in the ring could show up when the boules of the last throw stopped. See lib/lanceur.js.
    [present, setPresent] = useState(false),
    [loaded, setLoaded] = useState(false),
    // Until the terrain is ready, the players are introduced in front of it, and the game waits.
    [raised, setRaised] = useState(false),
    seen = loaded && raised,
    [secs, setSecs] = useState(60);
  const [hint, setHint] = useState(true),
    [rendererError, setError] = useState(false);
  const cvs = useRef(),
    hud = useRef(),
    back = useRef(),
    court = useRef(),
    drag = useRef(),
    fingers = useRef(new Map()),
    grip = useRef(null),
    root = useRef(),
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
  // The help is only for the child, never for the grown-up on the same screen.
  const little = canPlay && isKid(g);
  // Two people share the screen: it first says who takes it, each time that changes.
  const [handed, setHanded] = useState(""),
    hands = g.id + ":" + turn,
    passing = kid && local && canPlay && seen && !blocked && g.players.every((p) => !p.bot) && handed !== hands;
  // The last of « Les 100 défis » run against the clock: it starts once the player has read the situation, not on a new try.
  const [begun, setBegun] = useState(""),
    reading = Boolean(cent && g.chrono && canPlay && !g.last && !cent.fails && begun !== g.id);
  const may = canPlay && !busy && seen && !blocked && !panel && !passing && !reading;
  // The team that opens the game puts the ring down. Until then, only this screen knows where it is.
  const circling = canPlay && tracing(g),
    spot = circle?.game === g.id ? circle.spot : g.origin,
    shown = useMemo(() => (circling ? { ...g, origin: spot } : g), [g, circling, spot]);
  const aiming =
    aimChoice?.seq === g.seq && aimChoice?.turn === turn
      ? aimChoice
      : startAim(g);
  const j = jack(g),
    // Until the boules stop, the points by the score stay those of before the throw: losing them would tell the end.
    shownGame = standingShown(g, anim),
    rank = ranking(shownGame),
    p = points(shownGame);
  const ideal = sweetSpot(kit, aiming.style, dist(aiming));
  const target = stage === "play" && foe(g);
  const shooting = stage === "play" && isShot(aiming.style),
    lining = charging !== "force",
    length = dist(aiming);
  // Simulating a green takes time on a phone: it waits for the finger to leave the marker, or the marker
  // would lag behind. `reach`: distance of the marker once it is still.
  const reach = aiming.idle || aiming.sliding ? null : length,
    side = shooting && !tir && reach !== null ? sideOf(aiming, g.balls) ?? 0 : 0;
  const zones = useMemo(
    () =>
      reach === null || little
        ? null
        : tir
          ? tirWindow(tir.shot)
          : shooting
            ? shotWindow(kit, reach, aiming.style, side)
            : pointWindow(kit, aiming.style, reach),
    [tir?.shot, shooting, kit, aiming.style, reach, side, little],
  );
  // Seeing the gauge of a shot, then moving the marker, would tell how hard each spot is.
  const green = useMemo(() => (little && stage === "play" ? kidWindow(kit, aiming) : null), [little, stage, kit, aiming.x, aiming.z, aiming.style]);
  const lock = locked?.game === g.id && locked.seq === g.seq ? locked : null,
    fixed = shooting && !!lock;
  // Green zone of the gauge, narrower out of one's role. For a shot it is the real range that
  // drives the target away. It only shows once the needle runs: before, it would tell if the shot is easy.
  const zone = zones && zoneOf(zones[lining ? "line" : "force"], lining ? 0 : ideal);
  // What the player just did stays on screen until the boule has stopped, so that they can correct
  // themselves. Online, it also covers the wait for the server.
  const kept =
    stroke &&
    (anim
      ? g.last.id === stroke.id && (stroke.green || g.last.aim.error === stroke.error)
      : busy && g.seq + 1 === stroke.id);
  // Online, teammates choose together whether to point or to shoot. Otherwise one of them can step in to make the
  // other call.
  const polled = active && !local && mayVote(g, me, room.away),
    // Where the vote stands is told until someone changes the call alone.
    voted = active && !local && isVoted(g, room.away) && votersOf(g, room.away).includes(me),
    ballots = votesOf(g),
    // What each one answered stays in sight until the boule leaves, whatever they decided. The server only sends it to
    // the team. Everyone sees who shoots against a teammate's advice.
    forcer = active && !local && !kid ? forcerOf(g) : -1,
    chosen = active && !local && !kid && me >= 0 && me % 2 === turn % 2 && (voted || Object.keys(ballots).length > 0);
  const stepIn =
    active &&
    !local &&
    !player.bot &&
    me !== turn &&
    me % 2 === turn % 2 &&
    target &&
    !polled &&
    mayCall(g, me, room.away);
  const thrower = flying ? g.players[g.last.actor] : player;
  const actor = flying ? g.last.actor : turn;
  // On the same screen, only a boule played with the short time has a limit.
  const limit = turnTime(g),
    timed = active && !player.bot && !g.kid && (!local || limit < paces[0]);
  const stopped = !isLive(g) && !anim;
  // A Fanny has its scene before the result, once per game. Not after a reload on the result.
  const [feted, setFeted] = useState(() => (g.phase === "won" && !anim ? g.id : "")),
    fanny = useMemo(() => (kid ? null : fannyOf(g)), [g, kid]),
    feting = stopped && !!fanny && feted !== g.id;
  // Otherwise the winner shows his joy in the ring, once per game too.
  const [hailed, setHailed] = useState(""),
    hailing = stopped && stage === "won" && present && !fanny && !tir && !laid && !kid && hailed !== g.id;
  // Between two mènes, until the jack is thrown, or once it is all over. Alone, one shot follows another.
  // This boule can end the game: the place goes quiet, and the phone of its player beats.
  const tense = active && decisive(g);
  const between = tir ? stopped && isPlayed(g) : stopped || (!laid && !jack(g));
  // The state already knows how the throw ends: the score waits for the boules.
  const score = scoreShown(g, anim);
  // The player got on with the next throw: nothing about the last one stays in the way.
  const moved = canPlay && (!!charging || aimChoice?.seq === g.seq);
  const legal = (spot) => (little && stage === "play" ? kidAim : legalAim)(g, spot);
  function setAim(next) {
    setAimChoice({
      ...aiming,
      idle: false,
      sliding: false,
      ...next,
      ...(launching ? headTo(g, { ...aiming, ...next }) : legal({ ...aiming, ...next })),
      seq: g.seq,
      turn,
    });
  }
  // The finger leaves the marker, or the throw starts while it is still down.
  function settle() {
    if (drag.current?.ring) {
      drag.current = null;
      return;
    }
    if (drag.current?.moved && !drag.current.look) setAimChoice((aim) => aim && { ...aim, sliding: false });
    drag.current = null;
  }
  const moveCircle = (to) => setCircle({ game: g.id, spot: circleAt(to) });
  function releaseGate() {
    charge.current = null;
    if (drag.current?.pull) drag.current = null;
    court.current?.run(null);
    setCharging("");
  }
  // Back to the aim, for a player who chose the wrong throw. Only while the first needle runs: once
  // the line is set, the boule must leave, or a player would start again until it is perfect.
  function cancel() {
    if (charging !== "force") releaseGate();
  }
  function startGauge(step, line) {
    charge.current = {
      step,
      line,
      start: performance.now(),
      sweep: step === "jack" ? tuning.jack.sweep : little ? tuning.kid.sweep : sweepOf(aiming.style),
    };
    setCharging(step);
  }
  // `vote`: an answer to the teammates. If it comes too late, it changes nothing.
  const cast = (shoot) => send({ action: "call", shoot, seq: g.seq, ...(polled && { vote: true }) });
  function setType(i) {
    if (charging || !may || tir || little) return;
    const shoot = isShot(i);
    if (shoot && !target) return;
    // The marker stays: they only shoot if the teammates agree.
    if (shoot && polled) {
      if (!ballots[me]) cast(true);
      return;
    }
    // The marker stays where the player left it, whatever the throw. Without one, still none.
    const kept = { ...aiming, ...(shoot && lock && { x: lock.x, z: lock.z, idle: false }), style: i, seq: g.seq };
    // The team changes its mind, and someone else steps into the circle.
    const next = caller(g, shoot);
    if (next !== turn) {
      cast(shoot).then((done) => done && setAimChoice({ ...kept, turn: next }));
      return;
    }
    setAimChoice({ ...kept, turn });
  }
  // The other throw of a child: the jack, or a boule to chase.
  const swap = () => setAimChoice({ ...kidTarget(g, !shooting), seq: g.seq, turn });
  useEffect(() => {
    let abort = false;
    Promise.all([import("../lib/court.js"), prepareScreen(wantsFast())])
      .then(([{ createCourt }]) => {
        if (abort) return;
        court.current = createCourt(
          cvs.current,
          hud.current,
          back.current,
          (id) => {
            setPlayed(id);
            setPresent(court.current.present());
          },
          g.map,
          setNear,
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
  const seated = !local && !kid && me >= 0,
    talks = seated && chat,
    // Under the commands and the messages, the field of the chat.
    foot = talks && fold && !lying ? chatHeight : 0;
  // A teammate prepares a throw: the game is seen from above, and a touch shows them a spot. What is shown goes away
  // as soon as they start their gauge.
  const helps = seated && helping(g, me),
    guiding = talks && active && helps,
    spots = useMemo(
      () =>
        talks && active && stage === "play" && !charging
          ? Object.values(pings)
              .filter((p) => p?.game === g.id && p.seq === g.seq)
              .map((p) => ({ ...p, text: (p.seat === me ? "" : g.players[p.seat].name + " · ") + pingText(p) }))
          : [],
      [talks, active, stage, charging, pings, g.id, g.seq],
    );
  // A teammate has just answered.
  const answers = chosen ? Object.entries(ballots).filter(([i]) => Number(i) !== me).join() : "";
  useEffect(() => {
    if (answers) fx("talk");
  }, [answers]);
  const heardPing = useRef(0);
  useEffect(() => {
    const last = spots.findLast((p) => p.seat !== me && p.at > heardPing.current);
    if (!last) return;
    heardPing.current = last.at;
    fx("talk");
  }, [spots]);
  useEffect(() => {
    if (loaded)
      court.current.update({
        pings: spots,
        foot,
        // The vote is written over the commands: the magnifier leaves it room.
        asks: !!chosen || polled,
        g: shown,
        aim: aiming,
        zoom: zoom && !circling,
        canPlay,
        // A throw that came in the meantime is played once the terrain shows.
        animate: anim && raised,
        // Someone else is throwing: the broadcast camera faces the thrower.
        rival: local ? g.players[actor].bot : actor !== me,
        // The one who gets ready is a teammate, who may want advice.
        helps,
        // How long a computer takes before it throws. Online, the server decides and the news takes a moment to come.
        pause: local ? pauseOf(g) : 600,
        hail: hailing,
      });
  }, [shown, aimChoice, zoom, canPlay, anim && raised, loaded, foot, spots, hailing, helps, !!chosen || polled]);
  function raise() {
    court.current?.reveal();
    setRaised(true);
    onStage(true);
  }
  useEffect(() => () => onStage(false), []);
  useEffect(() => {
    if (blocked || panel || !canPlay) releaseGate();
  }, [canPlay, blocked, panel]);
  useEffect(() => {
    const prev = lastGame.current,
      // The menu stays while the others play: a computer would close it before a role is picked.
      stays = isLive(g) && g.turn !== (local ? 0 : me),
      closePanel = () => setPanel((open) => (open === "menu" && stays ? open : ""));
    if (g.seq !== prev.seq) {
      setZoom(false);
      closePanel();
      setHint(!g.tir && g.round === 1 && g.phase === "play" && g.balls.length === 1);
    }
    if (prev.turn !== g.turn) closePanel();
    lastGame.current = g;
  }, [g]);
  // Names a notable throw once the boules have stopped, even if the next one starts meanwhile.
  useEffect(() => {
    // A precision shot has its own banner, with its points.
    if (!seen || anim || !g.last || tir || announced.current === g.last.id) return;
    const { id, call, actor, fault, standIn } = g.last,
      who = g.players[actor].name;
    const t = setTimeout(() => {
      announced.current = id;
      const text = fault
        ? [
            faults[fault][0],
            `${fault === "court" || fault === "long" ? fmtM(dist(g.last.aim) - 0.25) + ". " : ""}${faults[fault][1]} ${sideName(g, 1 - (actor % 2))} ${
              duel
                ? placing(g) ? "le pose à la main" : "le lance à son tour"
                : placing(g) ? "le posent à la main" : "le lancent à leur tour"
            }.`,
          ]
        : standIn
          ? call
            ? [calls[call][0], `Joué par l’ordi, à la place de ${who}.`]
            : ["L’ordi a joué", standIn === "time" ? `Temps écoulé pour ${who}.` : `${who} n’est plus en ligne.`]
          : calls[call];
      if (text) setShout({ id, text, team: actor % 2, lasts: shoutFor[fault ? "fault" : "call"] });
    }, 80);
    return () => clearTimeout(t);
  }, [anim, g, seen]);
  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), shout.lasts);
    return () => clearTimeout(t);
  }, [shout]);
  // Alone on a device, he remembers what he said there. Online, everyone hears the same lines.
  const commentator = () =>
    (pickLine.current ??= createCommentator({ ...(local && diary()), me: local ? 0 : me, stats }));
  // The commentator follows each throw from its start, once, even when muted or reconnecting mid-game.
  useEffect(() => {
    // Nobody comments on a child.
    if (kid) return;
    if (!comments) quiet();
    else if (charging || !g.last) cancelPendingLine();
    if (!g.last) {
      if (g.round === 1) pickLine.current = null;
      return;
    }
    if (!seen || commented.current === g.last.id) return;
    commented.current = g.last.id;
    const cues = commentator().live(g);
    if (!comments || document.hidden) return;
    // A throw already over, after a reload: straight to the point.
    // The boule is already on its way: working out its throw took a moment, more on a phone.
    const start = anim && court.current.started(),
      elapsed = start ? (performance.now() - start) / 1000 : 0;
    speak(
      anim ? cues : cues.filter((cue) => cue.at >= cues.at(-1).at).map((cue) => ({ ...cue, at: 0.3 })),
      false,
      elapsed,
    );
    if (local) keepLines(cues.flatMap((cue) => cue.ids));
  }, [anim, g, seen, comments, charging]);
  // He introduces the terrain as soon as the players see it, before the first jack.
  useEffect(() => {
    if (!comments || kid || !seen || g.last || g.round > 1 || stage !== "jack" || document.hidden) return;
    const ids = commentator().welcome(g);
    if (!ids) return;
    speak([{ ids, at: 0.6, patience: 3, mood: "calm" }], true);
    if (local) keepLines(ids);
  }, [seen, comments, g.id]);
  // Nothing moves for a while: he tells a story. Never once a gauge has started.
  useEffect(() => {
    if (!comments || kid || !seen || anim || charging || stage !== "play") return;
    const t = setTimeout(() => {
      const ids = !document.hidden && commentator().idle(g);
      if (!ids) return;
      speak([{ ids, at: 0, patience: 0.5, mood: "calm" }], true);
      if (local) keepLines(ids);
    }, idleAfter);
    return () => clearTimeout(t);
  }, [comments, seen, anim, charging, stage, g.last?.id]);
  // He follows the vote of a team, and who shoots all the same. Never over a gauge.
  const poll = chosen || forcer >= 0 ? JSON.stringify([g.seq, g.call, ballots, forcer]) : "";
  useEffect(() => {
    if (!poll || !seen) return;
    const ids = commentator().vote(g, room.away);
    if (!ids || !comments || charging || document.hidden) return;
    speak([{ ids, at: 0.2, patience: 2, mood: forcer >= 0 ? "normal" : "calm" }], true);
  }, [poll, seen]);
  // A shot lands within a second: what he may say then is loaded while the player aims.
  useEffect(() => {
    if (comments && active && loaded && stage === "play") prepare(commentator().ready(g));
  }, [comments, active, loaded, stage, sound, g.last?.id]);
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
    if (local && g.phase === "won" && !tir && !laid && !kid) keepGame(g);
  }, [local, g.phase, g.id]);
  // Before the count below: a line cut by leaving is part of it.
  useEffect(() => quiet, []);
  // Counts what he says and what the players do, for the team (lib/audit.mjs, lib/meter.mjs). The totals leave with the
  // game, or when the player looks away. Nothing waits for them, and a failure changes nothing to the game.
  const mode = modeOf(g, local),
    deeds = useRef(null),
    heardNow = useRef([1, 1, 1]);
  useEffect(() => {
    if (kid) return;
    const tally = createTally();
    let first = true;
    onLine(tally.note);
    deeds.current = createMeter({ me, local });
    const post = () => {
      const lines = tally.take();
      let play = null;
      try {
        play = deeds.current.take({ version: __GAME_VERSION__, device: deviceOf(window), sound: heardNow.current });
      } catch {}
      if ((!lines && !play) || !mayMeasure()) return;
      navigator.sendBeacon?.("/api/dede", JSON.stringify({ mode, first, lines, play }));
      if (lines) first = false;
    };
    const away = () => document.hidden && post();
    document.addEventListener("visibilitychange", away);
    addEventListener("pagehide", post);
    return () => {
      document.removeEventListener("visibilitychange", away);
      removeEventListener("pagehide", post);
      onLine(() => {});
      post();
    };
  }, [g.id, mode, kid]);
  useEffect(() => {
    heardNow.current = [sound, comments, crowd].map(Number);
    if (kid) return;
    try {
      deeds.current.note(g);
    } catch {}
  }, [g, kid, sound, comments, crowd]);
  // Says what the teammates decided about the roles: a new one, or a no.
  const roleSeat = local ? 0 : me,
    changes = mayChangeRole(g, roleSeat),
    asker = askerOf(g, roleSeat),
    lastRole = useRef({});
  const pickRole = (kit) => {
    // Taking back one's own request is not a refusal.
    if (kit === g.players[roleSeat].kit) lastRole.current.asked = null;
    send({ action: "role", kit });
  };
  useEffect(() => {
    const was = lastRole.current,
      now = { id: g.id, kit: g.players[roleSeat]?.kit, asked: roleAsked(g, roleSeat) };
    lastRole.current = now;
    if (!changes || was.id !== g.id) return;
    // Between two mènes, the choice on screen already shows it.
    if (was.kit !== now.kit) isLive(g) && pop(`Tu es maintenant ${kits[now.kit].role.toLowerCase()}.`);
    else if (was.asked != null && now.asked == null) pop("Ton équipier préfère garder son rôle.");
  }, [g, changes]);
  // The first time someone plays with what a level unlocked, everyone sees it for a moment.
  const news = seen && !kid && !stopped ? newsIn(g) : null,
    newsKey = news && [g.id, news.i, news.kind].join(),
    [newsSeen, setNewsSeen] = useState([]),
    fresh = newsKey && !newsSeen.includes(newsKey) && news;
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setNewsSeen((keys) => [...keys, newsKey]), newsFor);
    return () => clearTimeout(t);
  }, [newsKey, !fresh]);
  // One beginner tip per turn, each once per game. Computers play too fast to leave time to read.
  useEffect(() => {
    if (!helped || !seen || !active || player.bot || tip?.seq === g.seq) return;
    const t = setTimeout(() => {
      const next = tipFor(g, { playing: canPlay, seen: tipsSeen.current });
      if (next) tipsSeen.current.add(next.id);
      setTip({ seq: g.seq, ...next });
    }, 80);
    return () => clearTimeout(t);
  }, [helped, seen, active, player.bot, tip?.seq, g, canPlay]);
  function switchTips() {
    tipsSeen.current.clear();
    setTip(null);
    toggleTips();
  }
  useEffect(() => {
    setPlace(mapOf(g.map));
    return () => setPlace(null);
  }, [g.map]);
  useEffect(() => {
    const now = charging || anim || tense ? "throw" : between ? "pause" : "play";
    // The music of a hall waits for its entrance, or for the air of the point.
    if (now === "pause" && seen && !tir && !laid) scene(now, headline(g) ? "tense" : "dance", entranceOf(g) / 1000 || 2.6);
    else scene(now);
  }, [charging, anim, between, tense, seen, headline(g)]);
  // The air of a shot that takes the point back starts with its lights.
  const saluted = useRef(g.last?.id);
  useEffect(() => {
    if (!seen || anim || !g.last || saluted.current === g.last.id) return;
    saluted.current = g.last.id;
    if (cheerOf(g)) fx("triumph");
  }, [anim, g, seen]);
  useEffect(() => {
    if (seen && tense && canPlay && !matchMedia("(prefers-reduced-motion: reduce)").matches) fx("pulse");
  }, [seen, tense, canPlay, g.seq]);
  useEffect(() => () => scene("play"), []);
  useEffect(() => {
    if (!stopped) return;
    // A lost level has nothing to celebrate.
    if (g.phase === "won") (!tir?.level || standingOf(g).passed) && fx("win");
    else if (cent ? !cent.mirror && outcomeOf(g) : !tir || g.result.points) fx("score", { heat: stakes(g) });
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
  // On the same screen, the clock is here. It waits for the menu and the windows, and for a phone put to
  // sleep, not for the measures nor the order of play. Changing the call leaves some time, once per boule.
  const clock = useRef({}),
    late = useRef();
  useEffect(() => {
    late.current = expire;
  });
  useEffect(() => {
    if (!local) return;
    const reset = () => {
      clock.current = { left: limit * 1000, turn };
      setSecs(limit);
    };
    reset();
  }, [local, g.id, g.seq]);
  const runs = local && timed && seen && !blocked && panel !== "menu" && !reading;
  useEffect(() => {
    if (!runs) return;
    const c = clock.current;
    if (c.turn !== turn) {
      if (!c.called) c.left = Math.max(c.left, handOver(g) * 1000);
      Object.assign(c, { turn, called: true });
    }
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) c.left -= Math.min(now - last, 1000);
      last = now;
      setSecs(Math.max(0, Math.ceil(c.left / 1000)));
      if (c.left > 0) return;
      clearInterval(t);
      late.current();
    }, 100);
    return () => clearInterval(t);
  }, [runs, g.seq, turn]);
  // The eyes are on the ground: the one who plays hears that 5 s are left, then each second (Julian, 2026-12-25).
  const rush = timed && canPlay && secs > 0 && secs <= warning ? secs : 0,
    warned = useRef(false);
  useEffect(() => {
    // A slow device may skip a second: the first one it shows is the warning.
    if (rush) fx(warned.current ? "tick" : "warn");
    warned.current = !!rush;
  }, [rush]);
  useEffect(() => {
    if (!charging) return;
    let rid;
    // `time`: the same for all that is drawn in this picture. The clock would add the time taken by
    // the scenery, never the same, and the needle would tremble.
    function frame(time) {
      if (!charge.current) return;
      const v = draw(charge.current, performance.now(), time);
      if (charge.current.step === "jack") court.current?.run(runAt(v));
      rid = requestAnimationFrame(frame);
    }
    frame(charge.current?.start);
    const stop = pin.current && charge.current && slide(pin.current, charge.current);
    return () => {
      cancelAnimationFrame(rid);
      stop?.();
    };
  }, [charging]);
  // A slow device leaves the scenery alone while a needle runs.
  const gauging = charging === "line" || charging === "force";
  useEffect(() => {
    court.current?.gauge(gauging);
  }, [gauging]);
  // The jack leaves the way it was pulled back, as last seen on screen.
  function letGo(time) {
    const { shot } = drag.current,
      spot = shot && court.current.letGo(time);
    releaseGate();
    if (!shot || !may) return;
    setAim(shot.aim);
    send({ action: "throw", aim: { ...spot, style: aiming.style, error: 0 } });
  }
  // `time`: when the player made the gesture, which a busy device handles later.
  function shoot(time) {
    if (!may) return;
    const pos = charge.current ? seenAt(charge.current, time) : 0.5;
    // First step: keep the line, then set the force.
    if (charge.current?.step === "line") {
      const line = pos * 2 - 1;
      startGauge("force", line);
      return;
    }
    const line = charge.current?.line,
      thrown = charge.current?.step === "jack",
      spot = thrown ? court.current.letGo(time) : aiming,
      error = pos * 2 - 1;
    // The jack has no gauge. A throw takes the next number of the game.
    if (charge.current && !thrown) setStroke({ id: g.seq + 1, line, error, zones, ideal, green });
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
    if (circling) {
      send({ action: "circle", spot });
      return;
    }
    if (aiming.idle) {
      setHint(true);
      return;
    }
    if (little && charge.current && time - charge.current.start < jitter) return;
    if (placing(g) || charge.current) {
      shoot(time);
      return;
    }
    if (launching) {
      startGauge("jack");
      return;
    }
    settle();
    if (little) {
      startGauge("force", 0);
      return;
    }
    startGauge("line");
    // Taking a throw to point is an answer: the time of the vote must not take the boule away meanwhile.
    if (polled && ballots[me] !== false) mention({ action: "call", shoot: false, seq: g.seq, vote: true });
    if (shooting && !tir) setLocked({ game: g.id, seq: g.seq, x: aiming.x, z: aiming.z });
    if (g.left[turn] > 1) fx("hand", { k: kit });
  }
  function release(time) {
    if (charge.current && time - charge.current.start > (little ? longPress : 235)) shoot(time);
  }
  // Two fingers enlarge the picture and move it. They never aim and never throw: whatever the first one had just
  // started is undone, and nothing listens until both have left. Not in the child mode, where stray fingers are common.
  function pinch(e) {
    if (e.pointerType !== "touch") return false;
    // The only finger on the screen: one that left unseen must not count any more.
    if (e.isPrimary) {
      fingers.current.clear();
      grip.current = null;
    }
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size < 2) return false;
    const first = drag.current,
      holds = charging || first?.ring || first?.pull || (first?.moved && !first.look && e.timeStamp - first.since > holdsFor);
    if (!grip.current && (kid || blocked || panel || holds)) return false;
    if (first?.moved && !first.look) setAimChoice(first.before);
    drag.current = null;
    grip.current = gripOf([...fingers.current.values()]);
    return true;
  }
  // The place of a finger or of the mouse changed. True when it belongs to two fingers.
  function pinching(e) {
    if (!fingers.current.has(e.pointerId)) return false;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!grip.current) return false;
    if (fingers.current.size < 2) return true;
    const last = grip.current,
      next = gripOf([...fingers.current.values()]);
    // Two fingers that only rest there change nothing.
    if (!last.live && Math.abs(next.apart - last.apart) < 6 && Math.hypot(next.x - last.x, next.y - last.y) < 6) return true;
    court.current?.closer(next.apart / last.apart, last.x, last.y, next.x - last.x, next.y - last.y);
    grip.current = { ...next, live: true };
    return true;
  }
  function lifted(e) {
    if (!fingers.current.delete(e.pointerId) || !grip.current) return false;
    if (!fingers.current.size) grip.current = null;
    else if (fingers.current.size > 1) grip.current = { ...gripOf([...fingers.current.values()]), live: true };
    return true;
  }
  // A touch on the court while there is nothing to aim at.
  function tap(x, y) {
    const spot = guiding && !panel && !blocked && court.current?.show(x, y, 1 - (turn % 2));
    if (spot) point(spot);
    else court.current?.skip();
  }
  useEffect(() => {
    const board = root.current,
      wheel = (e) => {
        // Lists and the chat scroll as usual. Over the game, the browser never enlarges the page itself.
        const over = e.target === hud.current;
        if (over || (e.ctrlKey && !panel && !blocked)) e.preventDefault();
        if (over && !kid && !blocked && !panel) court.current?.closer(wheelTimes(e), e.clientX, e.clientY, 0, 0, true);
      },
      // Safari has its own events for two fingers, on a screen or a touchpad, and enlarges the page.
      stay = (e) => e.target === hud.current && e.preventDefault();
    // Not through React, whose wheel events cannot hold the page back.
    board.addEventListener("wheel", wheel, { passive: false });
    board.addEventListener("gesturestart", stay);
    board.addEventListener("gesturechange", stay);
    return () => {
      board.removeEventListener("wheel", wheel);
      board.removeEventListener("gesturestart", stay);
      board.removeEventListener("gesturechange", stay);
    };
  });
  function down(e) {
    if (pinch(e) || grip.current) return;
    // Another finger, or the palm, on the screen: the first one keeps what it holds.
    if (drag.current && drag.current.id !== e.pointerId) return;
    const other = e.pointerType === "mouse" && e.button !== 0;
    if (!may || charging || other) {
      // It drags the enlarged picture. A simple touch waits for the finger to leave: it may be the first of two.
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { look: true, id: e.pointerId, x: e.clientX, y: e.clientY, from: { x: e.clientX, y: e.clientY }, moved: false, silent: other };
      return;
    }
    if (fixed || (launching && !e.isPrimary)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (circling) {
      // The ring moves with the finger, from wherever the gesture starts: it is never hidden under it.
      if (court.current.tracing())
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ring: spot, moved: false };
      return;
    }
    // The first gesture puts the marker under the finger. The next ones move it from where it is. A child has a
    // marker from the start: it never jumps to a finger put down lower, and goes as far as the finger does.
    const from = (aiming.idle && court.current.pick(e.clientX, e.clientY)) || aiming;
    drag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, speed: 0,
      a: from, at: court.current.where(from), moved: false, first: !!aiming.idle || little,
      since: e.timeStamp, before: aimChoice,
    };
    if (!launching) return;
    Object.assign(drag.current, { pull: true, shot: null });
    setZoom(false);
    setCharging("rest");
    court.current.pull(0, 0);
  }
  function move(e) {
    if (pinching(e)) return;
    const start = drag.current;
    if (start?.look) {
      if (e.pointerId !== start.id || !court.current?.enlarged) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
      court.current.closer(1, e.clientX, e.clientY, e.clientX - start.x, e.clientY - start.y);
      drag.current = { ...start, x: e.clientX, y: e.clientY, moved: true };
      return;
    }
    if (start?.ring) {
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (e.pointerId !== start.id || !may || (!start.moved && Math.hypot(dx, dy) < 4)) return;
      // From where the ring really is: held back by an edge, it leaves it as soon as the finger comes back.
      const ring = circleAt(court.current.slide(start.ring, dx, dy));
      drag.current = { ...start, x: e.clientX, y: e.clientY, ring, moved: true };
      moveCircle(ring);
      return;
    }
    if (start?.pull) {
      if (e.pointerId !== start.id || !may) return;
      start.shot = court.current.pull(e.clientX - start.x, e.clientY - start.y);
      setCharging(start.shot ? "pull" : "rest");
      return;
    }
    if (!start || e.pointerId !== start.id || !may || charging) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 4 && !start.moved) return;
    if (stage === "jack") {
      // Placed by hand, the jack takes the camera along: it moves by a set distance.
      start.moved = true;
      const scale = 0.013 * Math.max(1, 700 / innerHeight);
      setAim({ x: start.a.x + dx * scale, z: start.a.z - dy * scale * 1.55 });
      return;
    }
    const next = { ...follow(start, { x: e.clientX, y: e.clientY, t: e.timeStamp }), moved: true },
      spot = court.current.pick(next.at.x, next.at.y);
    // Above the horizon or out of the terrain, the marker waits at the edge for the finger to come back.
    if (spot) {
      const aim = legal(spot);
      setAim({ ...aim, sliding: true, ...(little && { style: 0 }) });
      if (dist(aim, spot) > 0.001) next.at = court.current.where(aim);
    } else next.at = start.at;
    drag.current = next;
    setHint(false);
  }
  function up(e) {
    if (lifted(e)) return;
    if (!drag.current || e.pointerId !== drag.current.id) return;
    if (drag.current.look) {
      const { from, moved, silent } = drag.current;
      drag.current = null;
      if (!moved && !silent) tap(from.x, from.y);
      return;
    }
    if (drag.current.pull) {
      letGo(e.timeStamp);
      return;
    }
    if (drag.current.ring) {
      if (!drag.current.moved && may) moveCircle(court.current.ground(e.clientX, e.clientY));
    } else if (little && stage === "play" && may && !charging) {
      // A touch, or the marker brought there: on a boule it chases it, and on the jack aims at it. Far away, the
      // ground is seen flat: a finger covers less of the screen in height.
      const { moved, at: end } = drag.current,
        { x, y } = moved ? end : { x: e.clientX, y: e.clientY },
        spot = court.current.pick(x, y),
        away = (p) => {
          const at = court.current.where(p);
          return Math.hypot(at.x - x, (at.y - y) * 2.5) / 25;
        };
      // A touch at the bottom of the screen is a hand that rests there, not a spot to aim at.
      const meant = spot && kidPick(g, spot, away);
      if (meant && (moved || meant.style === 2 || !isTooClose(g, spot))) setAimChoice({ ...meant, seq: g.seq, turn });
    } else if (!drag.current.moved && may && !charging) {
      const pick = court.current.pick(e.clientX, e.clientY);
      // Never onto a boule: hitting its middle is the skill.
      if (pick) setAim(pick);
    }
    settle();
  }
  useEffect(() => {
    // Letters, digits, arrows and the space bar belong to the message being written.
    const writing = (e) => /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
    function key(e) {
      if (writing(e)) {
        if (e.key === "Escape") e.target.blur();
        return;
      }
      // Nothing to see yet: only the menu opens.
      if (!raised && e.key !== "Escape") return;
      if (blocked || panel) {
        // A window of the game open over a panel closes first.
        if (e.key === "Escape" && !blocked) setPanel("");
        return;
      }
      if (e.key === "Escape") {
        if (charging) cancel();
        else if (kid) open("exit");
        else setPanel("menu");
        return;
      }
      if (tirDone && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) send({ action: "next" });
        return;
      }
      if (e.key.toLowerCase() === "z" && near) {
        court.current?.widen();
        return;
      }
      if (e.key.toLowerCase() === "z" && active && !tracing(g) && !kid) {
        setZoom(!zoom);
        return;
      }
      if (!may || writing({ target: document.activeElement ?? document.body })) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && !drag.current?.pull) press(e.timeStamp);
        return;
      }
      if (charging) return;
      if (["1", "2", "3", "4", "5"].includes(e.key) && stage === "play")
        setType([...pointing, ...shootingStyles][Number(e.key) - 1]);
      const step = e.shiftKey ? 0.005 : zoom ? 0.01 : 0.035;
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        if (circling) {
          moveCircle({
            x: spot.x + 2 * step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
            z: spot.z + 2 * step * ((e.key === "ArrowUp") - (e.key === "ArrowDown")),
          });
          return;
        }
        if (fixed) return;
        setAim({
          x:
            aiming.x +
            step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
          z:
            aiming.z + step * ((e.key === "ArrowUp") - (e.key === "ArrowDown")),
          ...(little && { style: 0 }),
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
  // What makes a throw of the big button, in every mode.
  const gesture = {
      ref: meter,
      disabled: !may || aiming.idle,
      "aria-label": circling
        ? "Poser le rond"
        : stage === "jack"
          ? "Poser le cochonnet"
          : charging
            ? "Relâcher"
            : aiming.idle
              ? "Lancer, une fois la visée posée"
              : "Lancer",
      onPointerDown(e) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        press(e.timeStamp);
      },
      onPointerUp(e) {
        // The gauge held down: slide to « Annuler » and let go.
        if (document.elementFromPoint(e.clientX, e.clientY)?.closest(".cancel")) cancel();
        else release(e.timeStamp);
      },
      onPointerCancel: cancel,
      onClick(e) {
        if (e.detail === 0) press(e.timeStamp);
      },
    };
  const control = (
    <button {...gesture} className={"btn launch " + (charging ? "running" : "")}>
      {busy
        ? "Envoi…"
        : circling
          ? "Poser le rond"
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
  const held = { p: active || anim ? p : null, busy: !active || !!charging, measure: () => setPanel("measure") };
  // A phone has one scoreboard and one bar of tools. The two solo modes have their own display.
  const compact = small && !tir && !laid,
    // Lines of the list on a phone. A tip opens under them.
    listed = seated
      ? g.players.filter((p, i) => p && (crew === i % 2 || isCut(p, room.away?.[i]))).length
      : 0;
  // On a phone, what is said about a throw takes the place of the line under the ground, or of the
  // labels over the commands. Elsewhere, of the banner of the turn.
  const said = shout && !stopped && !moved && shout,
    // Over the commands of a boule, only its name: the ring stays in sight for the next throw.
    brief = said && (
      <div key={said.id} className={"said t" + said.team} style={{ "--lasts": said.lasts + "ms" }}>
        <b>{said.text[0]}</b>
      </div>
    ),
    notice = small && said && (
      <div key={said.id} className={"said t" + said.team} style={{ "--lasts": said.lasts + "ms" }}>
        <b>{said.text[0]}</b>
        <span>{said.text[1]}</span>
      </div>
    );
  useKnock(reactions.log, me, !talks || !!charging);
  // On a phone, the call of the team shares the line of the two throws: one line less over the ground.
  const gathered = small && !tir,
    choice = charging === "line" ? (
      <div className="call">
        <button type="button" className="cancel" onClick={cancel}>
          Annuler
          <small>changer de lancer</small>
        </button>
      </div>
    ) : target && !tir && (
      <div className="call" role="group" aria-label="On pointe ou on tire ?">
        {[false, true].map((shoot) => (
          <button
            key={String(shoot)}
            type="button"
            disabled={!may || !!charging}
            aria-pressed={shooting === shoot}
            className={shooting === shoot ? "chosen" : polled && ballots[me] === shoot ? "wanted" : ""}
            onClick={() => {
              if (shooting !== shoot) setType(shoot ? 2 : 0);
              else if (polled && ballots[me] !== shoot) cast(shoot);
            }}
          >
            {polled && <Countdown room={room} shoot={shoot} />}
            {shoot ? "On tire" : "On pointe"}
            {hasRole(g, turn) && (
              <small><Named p={g.players[caller(g, shoot)]} short /></small>
            )}
          </button>
        ))}
      </div>
    );
  const statsTool = (
      <button className="round" aria-label="Stats en direct" disabled={!active || !!charging} onClick={() => setPanel("stats")}>
        <ChartNoAxesColumn />
        <span aria-hidden>Stats</span>
      </button>
    ),
    zoomTool = (
      <button
        className="round"
        aria-label={near ? "Revenir à la vue normale" : zoom ? "Vue du cercle" : "Zoomer sur le jeu"}
        aria-pressed={zoom || near}
        disabled={!near && (!active || tracing(g))}
        onClick={() => (near ? court.current?.widen() : setZoom(!zoom))}
      >
        {zoom || near ? <ZoomOut /> : <ZoomIn />}
        <span aria-hidden>{near ? "Retour" : "Loupe"}</span>
      </button>
    ),
    measureTool = (
      <button
        className="round"
        aria-label="Mesurer les boules"
        disabled={!active || !!charging || !rank.length}
        onClick={() => setPanel("measure")}
      >
        <Ruler />
        <span aria-hidden>Mètre</span>
      </button>
    ),
    // On a phone, the two tools of a turn sit under the thumb, on the side that the magnifier leaves free.
    thumbs = compact && active && !charging && (
      <div className="thumbs" role="group" aria-label="Outils">
        {!!rank.length && measureTool}
        {zoomTool}
      </div>
    );
  const lastPlayer = g.last && g.players[g.last.actor];
  return (
    <div
      ref={root}
      className={"board" + (finale ? " finale" : "") + (sky[g.map] ?? "") + (compact ? " compact" : "") + (compact && !duel ? " squad" : "")}
      style={{ "--listed": listed, "--others": seated ? g.players.filter(Boolean).length - 1 : 0, "--foot": foot + "px" }}
    >
      <div ref={back} className="vista"></div>
      <canvas className="scene" ref={cvs} />
      <canvas
        className={"hud " + (may ? "drag" : "")}
        ref={hud}
        aria-label="Boulodrome en 3D. Touche le terrain ou glisse pour viser, molette ou deux doigts pour voir de plus près, touche Z pour zoomer et espace pour lancer. Pour le cochonnet, tire en arrière et lâche. En début de partie, glisse le rond où tu veux."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onContextMenu={(e) => e.preventDefault()}
        onPointerCancel={(e) => {
          if (lifted(e)) return;
          if (drag.current && drag.current.id !== e.pointerId) return;
          if (drag.current?.pull) releaseGate();
          settle();
        }}
      />
      <div className="matchbar">
        {!kid && <img className="mini" src="/logo.webp" alt="Pastaga Club" />}
        {kid ? (
          <KidScore
            g={g}
            score={score}
            up={stopped ? -1 : actor % 2}
            rolling={anim}
            away={room.away}
            actor={stopped ? -1 : actor}
            secs={timed && secs <= hurry(g) ? secs : null}
            sound={sound}
            toggle={toggle}
            exit={() => open("exit")}
          />
        ) : tir ? (
          <TirScore g={g} anim={anim} />
        ) : defi ? (
          <DefiScore g={g} anim={anim} />
        ) : cent ? (
          <CentScore g={g} anim={anim} />
        ) : compact ? (
          <TopScore
            g={g}
            score={score}
            mine={mine}
            me={me}
            seated={seated}
            away={room.away}
            up={stopped ? -1 : actor % 2}
            thrower={thrower}
            see={see}
            secs={timed ? Math.min(limit, secs) : null}
            {...held}
            crew={crew}
            setCrew={setCrew}
            order={() => setPanel("turn")}
          />
        ) : finale ? (
          <FinaleScore g={g} score={score} mine={mine} held={held} />
        ) : (
          <PortScore g={g} score={score} mine={mine} held={held} />
        )}
        {!kid && <div className="toolset">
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
            {compact && <span aria-hidden>Menu</span>}
          </button>
          {paced && <Pace />}
        </div>}
      </div>
      {seated && <Attendance g={g} me={me} away={room.away} crew={crew} busy={!!flying || !!charging} see={see} />}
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
              type={type}
              hint={duel ? `Écrire à ${g.players[1 - me].name}…` : "Écrire aux autres…"}
            />
          ) : (
            <Talk players={g.players} chat={reactions} busy={!!charging} me={me} react={react} say={say} type={type} />
          )}
        </>
      )}
      <Intro
        g={g}
        court={court}
        loaded={loaded}
        failed={rendererError}
        child={kid}
        local={local}
        me={local ? 0 : me}
        own={stats}
        rivals={room.rivals}
        raise={raise}
        exit={() => open("exit")}
      />
      {tir && stage !== "won" && (
        <TirBar g={g} disabled={!!charging} open={() => setPanel("turn")} />
      )}
      {!stopped && !tir && !compact && !kid && (
        <div className={"turnbar t" + (actor % 2) + (laid ? " laid" : "")}>
          <button
            className="player"
            aria-label="Voir l’ordre de jeu"
            disabled={!active || !!charging}
            onClick={() => setPanel("turn")}
          >
            <span className="chip" />
            <b><Named p={thrower} /></b>
            {active && !charging && <ChevronDown size={17} />}
            <span className="playerkit">
              {(flying ? g.last.k : kit) === 3
                ? tracing(g) ? "Rond" : "Cochonnet"
                : (hasRole(g, actor) ? kits[g.players[actor].kit].role + " · " : "") +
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
              {timed && (
                <b className={secs <= hurry(g) ? "low" : ""}>
                  <i> · </i>
                  {Math.min(limit, secs)} s
                </b>
              )}
            </span>
          )}
        </div>
      )}
      {active && !compact && !kid && (
        <div className="side" role="group" aria-label="Outils">
          {!tir && !laid && statsTool}
          {zoomTool}
          {!!rank.length && measureTool}
        </div>
      )}
      {(active || anim) && !compact && !kid && p.team >= 0 && (
        <button
          className={"leading t" + p.team}
          aria-label={`${sideName(g, p.team)} ${duel ? "a" : "ont"} le point à ${fmtGap(rank[0].d)}. Voir les mesures`}
          disabled={!active || !!charging}
          onClick={() => setPanel("measure")}
        >
          <span className="chip" />
          <span>
            <span className="holder">{sideName(g, p.team)} <i>{duel ? "a" : "ont"} le point</i> · </span>
            {fmtGap(rank[0].d)}
          </span>
        </button>
      )}
      {tir && canPlay && !charging && !zoom && isNewStation(g) && (
        <TirNote g={g} />
      )}
      {defi && !g.last && canPlay && !charging && !zoom && <DefiNote g={g} />}
      {cent && !g.last && !stopped && (canPlay || cent.mirror) && !charging && !zoom && <CentNote g={g} begin={reading && seen ? () => setBegun(g.id) : null} />}
      {asker >= 0 && active && !charging && !zoom && (
        <aside className={"tip rolecall" + (stage === "jack" ? " low" : "")} aria-live="polite">
          <RoleAnswer g={g} seat={roleSeat} asker={asker} busy={busy} pick={pickRole} />
        </aside>
      )}
      {asker < 0 && fresh && !charging && !zoom && <News key={newsKey} g={g} {...fresh} mine={fresh.i === (local ? 0 : me)} low={stage === "jack"} />}
      {asker < 0 && !fresh && helped && active && !(small && (chosen || forcer >= 0)) && tip?.id && tip.seq === g.seq && !charging && !shout && !zoom && (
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
      {active && !canPlay && !kid && (
        <div className="watch">
          {thumbs}
          {notice || <span>
            <Named p={player} />{" "}
            {room.away?.[turn]
              ? "n’est plus en ligne, l’ordi va jouer"
              : stage === "jack"
                ? tracing(g) ? "choisit où poser le rond" : placing(g) ? "pose le cochonnet" : "lance le cochonnet"
                : guiding ? "vise. Touche le terrain pour lui montrer où" : "prépare son coup"}
            {guiding ? "" : "…"}
          </span>}
          {(chosen || forcer >= 0) && <Choices g={g} me={me} away={room.away} team={chosen} />}
          {voted && <Vote g={g} me={me} room={room} busy={busy} cast={cast} />}
          {stepIn && (
            <button
              className="btn gold compact"
              disabled={busy}
              onClick={() => cast(!g.call)}
            >
              {g.call ? "On pointe, j’y vais" : "On tire, j’y vais"}
            </button>
          )}
        </div>
      )}
      {kept && (stroke.green ? <KidStroke {...stroke} /> : <Stroke {...stroke} />)}
      {anim && !kept && !kid && (
        <div className="watch flight">
          {flying.standIn ? (
            // Everyone must know that a computer throws this one (Julian, 2026-12-25).
            <span className="standin">
              <BotTag />
              {flying.standIn === "time" ? "Temps écoulé, l’ordi joue" : "Déconnecté : l’ordi joue"} pour{" "}
              {g.players[flying.actor].name}
            </span>
          ) : notice || (flying.k === 3
            ? (local ? !g.players[flying.actor].bot : flying.actor === me) ? "Envoie le bouchon !" : `${g.players[flying.actor].name} envoie le bouchon !`
            : isShot(flying.aim.style)
              ? flying.aim.style === 3 ? "À la raspaille !" : "Au fer !"
              : flying.aim.style === 1
                ? "En portée !"
                : "Ça roule…")}
        </div>
      )}
      <div className="shoutzone" aria-live="polite">
        {!small && said && (!kid || g.last.fault) && (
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
      {little && !kept && (
        <KidControls
          team={turn % 2}
          step={stage}
          shooting={shooting}
          running={!!charging}
          green={green}
          pin={pin}
          other={target ? swap : null}
          button={gesture}
        />
      )}
      {canPlay && !little && !kept && !passing && (
        <div className={"controls t" + (turn % 2) + " " + (stage === "jack" ? "jack" : "")}>
          {/* On a phone, the vote takes the place of the hint: one of the two at a time, under the magnifier. */}
          {(small && stage === "play" ? brief : notice) || (gathered && (chosen || polled) && !charging ? null : <div className="aimer">
            {circling && (
              <span className="tips">
                <Hand size={17} />
                Glisse le rond où tu veux
              </span>
            )}
            {(hint || aiming.idle) && !fixed && !circling && !charging && !launching && (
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
            {/* No figure for a boule: the player reads the distance on the ground. */}
            {placing(g) && stage === "jack" && (
              <span className="distance">
                <Target size={17} />
                {fmtM(dist(aiming) - 0.25)}
                <small>6 à 10 m</small>
              </span>
            )}
          </div>)}
          {(chosen || polled) && !charging && (
            <div className="ballot">
              {chosen && <Choices g={g} me={me} away={room.away} team short={gathered} />}
              {polled && <Unsure mine={ballots[me]} busy={busy} cast={cast} />}
            </div>
          )}
          {!gathered && choice}
          {stage === "jack" && thumbs}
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
              {thumbs}
              {!tir && <div className="styles">
                {gathered && choice}
                {(shooting ? shootingStyles : pointing).map((i) => [types[i], i]).map(([s, i]) => (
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
                    {fixed && !gauging ? "Point verrouillé" : lining ? "1/2 · Ligne" : "2/2 · Force"}
                  </span>
                  <b>{ease[unease(kit, aiming.style)]}</b>
                </div>
                {/* While the player aims, the gauge waits without its green: that would tell if the throw is easy. */}
                <div className={"gauge" + (gauging ? "" : " waiting")}>
                  {gauging && zone && <div style={zone} className="perfect" />}
                  <div ref={pin} className="sweep">
                    <div className="needle" />
                  </div>
                </div>
              </div>
              {control}
            </div>
          )}
        </div>
      )}
      {tirDone && <TirShot g={g} next={() => send({ action: "next" })} />}
      {tir?.level && stage === "won" && (
        <LevelEnd g={g} again={() => send({ action: "again" })} play={playLevel} map={campaign}>
          {gain}
          {update && <UpdateButton playing />}
        </LevelEnd>
      )}
      {tir && !tir.level && stage === "won" && (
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
      {stopped && cent && (
        <CentEnd
          g={g}
          stars={stars}
          again={() => send({ action: "again" })}
          watch={() => send({ action: "again", mirror: true })}
          play={playCent}
          map={centMap}
          look={() => setPanel("measure")}
        >
          {gain}
          {update && <UpdateButton playing />}
        </CentEnd>
      )}
      {stopped && !tir && !laid && !kid && finale && stage !== "won" && (
        <Interlude
          g={g}
          mine={mine}
          tips={tips}
          busy={busy}
          next={() => send({ action: "next" })}
          measure={() => setPanel("measure")}
          exit={() => open("exit")}
          roles={changes && <RolePick g={g} seat={roleSeat} busy={busy} pick={pickRole} />}
        />
      )}
      {feting && seen && <Fanny key={g.id} g={g} mine={mine} close={() => setFeted(g.id)} />}
      {hailing && <Winner team={g.lead} words={sideName(g, g.lead) + (duel ? " gagne !" : " gagnent !")} close={() => setHailed(g.id)} />}
      {passing && <KidPass player={player} team={turn % 2} done={() => setHanded(hands)} />}
      {stopped && kid && (
        <KidEnd
          g={g}
          me={me}
          away={room.away}
          busy={busy}
          next={() => send({ action: "next" })}
          again={() => send({ action: "again" })}
          exit={leave}
        />
      )}
      {stopped && !feting && !hailing && !tir && !laid && !kid && (!finale || stage === "won") && (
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
                  <span className="scorename">
                    {sideName(g, t)}
                    {duel && g.players[t].bot && <BotTag />}
                  </span>
                  <b>{g.score[t]}</b>
                  <Mine g={g} t={t} mine={mine} />
                </span>
              ))}
            </div>
            {stage === "won" && duel && !local && <FaceOff g={g} me={me} rivals={room.rivals} />}
            {voting ? (
              <Rematch g={g} me={me} away={room.away} busy={busy} send={send} leave={leave} held={!!panel || blocked} see={see} />
            ) : stage === "won" ? (
              <p>
                {g.score.includes(0)
                  ? `Oh fan ! Une Fanny ! ${sideName(g, 1 - g.lead)} ${duel ? "n’a" : "n’ont"} pas marqué un point.`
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
            {changes && <RolePick g={g} seat={roleSeat} busy={busy} pick={pickRole} />}
            {stage === "won" && gain}
            {fanny && (
              <button className="link" onClick={() => setFeted("")}>
                Revoir la Fanny
              </button>
            )}
            {tips && stage !== "won" && (
              <p className="tipline">{resultTip(g)}</p>
            )}
            {rank.length > 0 && (
              <button className="link" onClick={() => setPanel("measure")}>
                Voir les mesures
              </button>
            )}
            {voting ? null : stage === "won" ? (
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
            {stage === "won" && (
              <button className="btn compact" onClick={() => setPanel("recap")}>
                <Share2 /> Partager le résumé
              </button>
            )}
            {stage === "won" && update && <UpdateButton playing />}
            {!voting && (
              <button className="link" onClick={() => open("exit")}>
                Quitter la partie
              </button>
            )}
          </div>
        </div>
      )}
      {panel === "stats" && (
        <LiveStats g={g} score={score} close={() => setPanel("")} measure={() => setPanel("measure")} see={see} own={{ seat: local ? 0 : me, stats }} />
      )}
      {panel === "recap" && <Recap g={g} close={() => setPanel("")} />}
      {panel === "measure" && <Measure g={g} close={() => setPanel("")} />}
      {panel === "turn" && tir && <TirSheet g={g} close={() => setPanel("")} />}
      {panel === "turn" && !tir && (
        <LineupPopup
          g={g}
          shoot={isShot(aiming.style)}
          see={see}
          roles={changes && turn % 2 === roleSeat % 2 && <RolePick g={g} seat={roleSeat} busy={busy} pick={pickRole} />}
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
              {tir || laid ? "En solo" : local ? "Contre les ordis" : "Salon " + room.code}
              {!tir && !laid && levelName(g) && " · Ordis niveau " + levelName(g)}
              {chronoOf(g.chrono) && ` · ${g.chrono} s par boule`}
            </div>
            <h2>
              {tir ? (tir.level ? `Niveau ${tir.level} · ${levelIn(g).name}` : "Tir de précision") : defi ? "Défi du jour" : cent ? `Défi n° ${cent.n}` : `${formatName(g)}, premier à ${goalOf(g.goal)}`}
            </h2>
            <button className="btn gold" onClick={() => setPanel("")}>
              Reprendre
            </button>
            {compact && (
              <button className="link" disabled={!active} onClick={() => setPanel("stats")}>
                <ChartNoAxesColumn /> Stats en direct
              </button>
            )}
            {changes && <RolePick g={g} seat={roleSeat} busy={busy} pick={pickRole} />}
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
            {!tir && !laid && (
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
            <button className="link" onClick={togglePaced}>
              <Gauge />
              {paced ? "Cacher les images par seconde" : "Afficher les images par seconde"}
            </button>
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
              <LogOut /> {tir ? (tir.level ? "Quitter le niveau" : "Quitter l’épreuve") : laid ? "Quitter le défi" : "Quitter la partie"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

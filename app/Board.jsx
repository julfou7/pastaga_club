"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Minus,
  UsersRound,
  Mic,
  Volume2,
  VolumeX,
  BookOpen,
  ZoomIn,
  LocateFixed,
  Ruler,
  LogOut,
  Menu,
  X,
  Target,
  Timer,
  MousePointer2,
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
  Pause,
  ChartNoAxesColumn,
  Gauge,
  Trophy,
} from "lucide-react";
import { Final } from "./Final";
import { HaltCall, HaltScreen, useHalt, useHaltNews } from "./Halt";
import { MeneEnd } from "./Mene";
import { Replay, ReplayButton } from "./Replay";
import { Actions } from "./Actions";
import { RoleCall, roleNews, RolePick, RolesAgain, RolesDoor, RolesPanel, RolesTool, RoleStill, stateOf } from "./Roles";
import { Countdown, Forced, Vote, waitText } from "./Vote";
import {
  teams,
  isDuel,
  sideName,
  formats,
  formatName,
  hasRole,
  mayChangeRole,
  planFor,
  planOf,
  isPlanAgreed,
  goalOf,
  stageOf,
  hurry,
  turnTime,
  handOver,
  holding,
  paces,
  levelName,
  boulesOf,
  crewOf,
  lineup,
  caller,
  mayCall,
  mayVote,
  forcerOf,
  isVoted,
  votesOf,
  canShoot,
  points,
  scoreShown,
  pointsShown,
  retakenPoint,
  standingShown,
  verdictOn,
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
  roleOf,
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
import { asked, isRefused } from "../lib/rematch.mjs";
import { askTime, replaysLeft, isReplayed, mayReplay, waitOf } from "../lib/replay.mjs";
import { gather, helping, holdFor, isSame, standing } from "../lib/pings.mjs";
import { FaceOff } from "./Rivals";
import { Rematch } from "./Rematch";
import { BracketPanel, CupNext } from "./Cup";
import { isCup, isFinal, roundOf } from "../lib/tournoi.mjs";
import { circleAt, tracing } from "../lib/circle.mjs";
import { faults, headTo, placing, runAt, throwing } from "../lib/jack.mjs";
import { draw, seenAt, slide } from "../lib/gauge.mjs";
import { gripOf, holdsFor, wheelTimes } from "../lib/closer.mjs";
import { follow } from "../lib/drag.mjs";
import { timeLeft } from "../lib/live.mjs";
import { faceOf } from "../lib/jacks.mjs";
import { entranceOf, mapOf, maps } from "../lib/maps.mjs";
import { cancelPendingLine, fx, hushPublic, neighbours, onLine, prepare, quiet, scene, setPlace, shout as shoutOut, speak } from "../lib/sound.mjs";
import { createPublic } from "../lib/public.mjs";
import { giveWay, playSeen, reactionOf } from "../lib/reaction.mjs";
import { cheerOf, decisive, headline } from "../lib/stakes.mjs";
import { createCommentator } from "../lib/commentary.mjs";
import { dropsWaiting } from "../lib/commentary-live.mjs";
import { createTally, modeOf } from "../lib/audit.mjs";
import { deciders, isHalted, mayHalt } from "../lib/halt.mjs";
import { createRenderMeter, platformOf } from "../lib/render-meter.mjs";
import { createMeter, isMeasured, deviceOf, mayMeasure } from "../lib/meter.mjs";
import { diary, keepGame, keepLines } from "../lib/diary.mjs";
import { calls, moodFor } from "../lib/calls.mjs";
import { levelTag, series, seriesFor } from "../lib/collection.mjs";
import { Boule } from "./Collection";
import { isMissing } from "../lib/rescue.mjs";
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
import { isRedrawn } from "../lib/intro.mjs";
import { News } from "./News";
import { OnAir } from "./OnAir";
import { airTiming, createAir, isAwaited } from "../lib/onair.mjs";
import { newsFor, newsIn } from "../lib/news.mjs";
import { Recap } from "./Recap";
import { fannyOf } from "../lib/fanny.mjs";
import { useMedia } from "../hooks/use-media";
import { LevelEnd, TirBar, TirEnd, TirNote, TirScore, TirSheet, TirShot } from "./Tir";
import { DefiEnd, DefiNote, DefiScore } from "./Defi";
import { CentEnd, CentNote, CentScore } from "./Cent";
import { outcomeOf } from "../lib/cent.mjs";
import { DrillBar, DrillPanel, DrillScore, DrillShot } from "./Drill";
import { isLaidOut } from "../lib/solo.mjs";
import { UpdateButton } from "./Update";
import { isKid, isTooClose, kidAim, kidNext, kidPick, kidWindow } from "../lib/kid.mjs";
import { isParty, KidControls, KidEnd, KidPass, KidScore, KidStroke, useKidCast } from "./Kid";

// A child presses long and often. In the child mode, a gauge that just started does not stop (ms), and lifting the
// finger only counts once the needle nears the green.
const jitter = 350,
  longPress = 700,
  // How far a finger moves before it aims, in points.
  slack = 10;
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
// The seat of the person holding the device: on one screen, the first person of the team, if any.
const seatOf = (g, me, mine) => (me >= 0 ? me : g.players.findIndex((p, i) => p && !p.bot && i % 2 === mine));
// Colours behind the scenery, which only show without WebGL: those of the port otherwise.
const sky = { candou: " candou", vague: " candou", finale: " candou", nuit: " night", masters: " night" };
// What the mène would bring if it stopped now (`p`, from `points`), beside the score of the team that has the point.
const Held = ({ g, t, p, busy, final, measure }) =>
  p?.team === t && (
    <button
      className={"held" + (final ? " final" : "")}
      aria-label={final ? `${sideName(g, t)}, plus ${p.n} dans cette mène` : `${sideName(g, t)} ${isDuel(g) ? "a" : "ont"} le point, plus ${p.n} si la mène s’arrête là. Voir les mesures`}
      disabled={busy}
      onClick={measure}
    >
      +{p.n}
    </button>
  );
// What the mène brings, as soon as its last boule has stopped: for a moment, nothing else moves. Then comes the end screen.
function Verdict({ g }) {
  const { team, n, reason } = g.result,
    names = team < 0 ? [] : g.players.flatMap((p, i) => (p && i % 2 === team ? [p.name] : []));
  return (
    <div className={"watch flight verdict" + (team < 0 ? "" : " t" + team)} role="status">
      {team < 0 ? (reason === "But nul" ? "But nul, 0 point" : "Égalité, 0 point") : (
        <>
          <b>+{n}</b>
          <span>{names.length > 2 ? teams[team] : names.join(" / ")}</span>
        </>
      )}
    </div>
  );
}
// The boules a player has left, as they look on the ground, then the thrown ones, faded.
// `next`: the one about to be thrown stands out, and carries the seconds left (`secs`), if any.
// `rolling`: the one just thrown, the first of the faded ones, blinks until the boules stop.
function Boules({ g, i, next, rolling, secs }) {
  const p = g.players[i],
    left = g.left[i],
    set = seriesFor(g, i, p.kit);
  return (
    <span className="pips" role="img" aria-label={`${left} boule${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}, ${series[set].name}${rolling ? ", une en jeu" : ""}${secs == null ? "" : `, ${secs} s pour jouer`}`}>
      {Array.from({ length: boulesOf(g) / crewOf(g, i % 2) }, (_, n) => (
        <i key={n} className={rolling && n === left ? "rolling" : n >= left ? "spent" : next && n === left - 1 ? "next" : ""}>
          <Boule set={set} kit={p.kit} team={i % 2} />
          {next && n === left - 1 && secs != null && <time className={secs <= hurry(g) ? "low" : ""}>{secs}</time>}
        </i>
      ))}
    </span>
  );
}
// The jack, beside the name of who throws it, then of who threw it for the whole mène. `live`: about to be thrown. It
// then beats, with the seconds left (`secs`), if any. `rolling`: just thrown, it blinks until it stops.
const Jack = ({ g, live, rolling, secs }) => (
  <i className={"but" + (rolling ? " rolling" : live ? " next" : "")} role="img" aria-label={rolling ? "Cochonnet en jeu" : live ? "Lance le cochonnet" + (secs == null ? "" : `, ${secs} s`) : "A lancé le cochonnet"}>
    <img className="boule" src={`/boules/${faceOf(g).key}.webp`} width="200" height="200" alt="" />
    {live && secs != null && <time className={secs <= hurry(g) ? "low" : ""}>{secs}</time>}
  </i>
);
// Who has the jack beside their name: who throws it, then who threw it. A throw that failed keeps it until the
// boules, or the jack, stand still.
const tosserOf = (g, actor = g.turn) => (g.phase === "jack" ? actor : (g.tosser ?? -1));
// The players of a side, each over their own boules. `extra`: what goes after the name of the player `i`, a computer
// has its robot there. `toss`: who has the jack.
// `flying`: the throw still on screen, or false: what was thrown blinks beside its player.
// `tap`: what a press on them does, as [label, action], or nothing. The name of `you` has its own colour.
const Side = ({ g, t, you, up, secs, busy, tap, extra, toss = tosserOf(g), tossing, live, flying }) => (
  <div className="crew">
    {g.players.map((p, i) => {
      if (!p || i % 2 !== t) return null;
      const press = tap?.(i),
        One = press ? "button" : "div";
      return (
        <One
          key={i}
          className={"one" + (up === i ? " on" : "") + (you === i ? " you" : "")}
          aria-current={up === i || undefined}
          {...(press
            ? { type: "button", disabled: busy, "aria-label": press[0] + (you === i ? " (toi)" : ""), onClick: press[1] }
            : you === i && { role: "group", "aria-label": p.name + " (toi)" })}
        >
          <span className="who">
            <b>{p.name}</b>
            {p.bot ? <BotTag short /> : extra?.(i)}
            {toss === i && <Jack g={g} live={live} rolling={flying && flying.k === 3} secs={secs} />}
          </span>
          <Boules g={g} i={i} next={up === i && !tossing && !flying} rolling={flying && flying.k !== 3 && flying.actor === i} secs={up === i ? secs : null} />
        </One>
      );
    })}
  </div>
);
// Top of the screen, on all maps, a phone and a computer alike: the score also tells whose turn it is (`actor`, -1 between two mènes), the
// time left, who is connected and what the mène would bring now (`p`, from `points`).
function TopScore({ g, score, mine, me, seated, away, actor, tossing, live, flying, secs, p, busy, final, crew, setCrew, order, measure, see }) {
  const duel = isDuel(g),
    up = actor < 0 ? -1 : actor % 2,
    // One against one, there is no order to show.
    tap = (i) =>
      !duel && i === actor ? [g.players[i].name + ". Voir l’ordre de jeu", order] : ["Voir le profil de " + g.players[i].name, () => see(i)];
  return (
    <div className={"topscore" + (up < 0 ? "" : " live") + (busy ? " still" : "")}>
      {[0, 1].map((t) => (
        <div key={t} className={"line t" + t + (up === t ? " up" : "")} aria-current={up === t || undefined}>
          <Side
            g={g}
            t={t}
            you={seatOf(g, me, mine)}
            up={actor}
            secs={secs}
            busy={busy}
            tap={tap}
            toss={tosserOf(g, actor)}
            tossing={tossing}
            live={live}
            flying={flying}
            extra={(i) => seated && <Presence p={g.players[i]} away={away?.[i]} />}
          />
          {seated && !duel && (
            <button
              type="button"
              className="unfold"
              aria-expanded={crew === t}
              aria-label={"Joueurs de l’équipe " + teams[t]}
              onClick={() => setCrew(crew === t ? -1 : t)}
            >
              <ChevronDown size={14} aria-hidden />
            </button>
          )}
          <div className="mark">
            <strong>{score[t]}</strong>
            <Held g={g} t={t} p={p} busy={busy} final={final} measure={measure} />
          </div>
        </div>
      ))}
      <div className="goal">
        <span>{stageOf(g)}</span>
        <span>Mène {g.round}</span>
      </div>
    </div>
  );
}
// Online, tells who is really there, opponents first. It only shows the team that was
// tapped in the score, but a player who is cut off always shows.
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
// A setting of the menu, on or off. Off, its icon is crossed out: the colour is never the only sign.
function Switch({ icon: Icon, on, flip, label, disabled, children }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} disabled={disabled} onClick={flip}>
      <i aria-hidden>
        <Icon />
      </i>
      {children}
    </button>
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
                  {hasRole(g, i) ? kits[roleOf(p)].role : isDuel(g) ? formats[1].name : "Polyvalent"}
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
        {roles && (
          <button type="button" className="btn cream roleswap" onClick={roles}>
            <Repeat2 />
            Changer les rôles
          </button>
        )}
      </div>
    </div>
  );
}
// The game from above is drawn by the court, beside this list: the ranks are the same on both.
function Measure({ g, close, mark }) {
  const r = ranking(g),
    dead = nullBoules(g),
    best = points(g);
  return (
    <div className="measures" role="dialog" aria-label="Les mesures" onClick={(e) => e.target === e.currentTarget && !mark(e.clientX, e.clientY) && close()}>
      <aside>
        <header>
          <h2>Mesures</h2>
          <button className="round" aria-label="Fermer" onClick={close}>
            <X />
          </button>
        </header>
        <ol>
          {r.map((v, i) => (
            <li className={"t" + v.team} key={v.id}>
              <i>{i + 1}</i>
              <b><Named p={g.players[v.player]} short /></b>
              {i < best.n && <span className="point">+1</span>}
              <strong>{fmtGap(v.d)}</strong>
            </li>
          ))}
          {dead.map((v) => (
            <li className={"dead t" + v.team} key={v.id}>
              <i aria-hidden>–</i>
              <b><Named p={g.players[v.player]} short /></b>
              <strong>Morte</strong>
            </li>
          ))}
        </ol>
        {!r.length && <p>{dead.length ? "Aucune boule à mesurer." : "Il n’y a pas encore de boule en jeu."}</p>}
      </aside>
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
// A gauge that has run, with the needle where the player stopped it.
function Stopped({ name, at, zone, best = 0, ends: [under, over] }) {
  return (
    <div className="power">
      <div className="meterlabel">
        <span>{name}</span>
        <b>{at < zone[0] ? under : at > zone[1] ? over : "Dans le vert"}</b>
      </div>
      <div className="gauge">
        <div style={zoneOf(zone, best)} className="perfect" />
        <div className="needle" style={{ left: 50 * (1 + at) + "%" }} />
      </div>
    </div>
  );
}
const sides = ["À gauche", "À droite"];
// Takes the turn from a teammate. It comes up where the players have just been voting or throwing, sometimes under a finger
// already on its way: it only answers once it has been in sight for a while.
const armedAfter = 1500;
function StepIn({ busy, take, children }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), armedAfter);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" className="stepin" disabled={busy || !armed} onClick={take}>
      {children}
    </button>
  );
}
// Both gauges of the last throw.
function Stroke({ line, error, zones, ideal }) {
  return (
    <div className="controls">
      <div className="console kept" role="status">
        <Stopped name="Direction" at={line} zone={zones.line} ends={sides} />
        <Stopped
          name="Longueur"
          at={error}
          zone={zones.force}
          best={ideal}
          ends={["Trop court", "Trop long"]}
        />
      </div>
    </div>
  );
}
export default function Board({
  gestureId,
  pointId = "",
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
  aim,
  leave,
  // In a tournament, the button that rings the teammate.
  callMate,
  gain,
  playLevel,
  campaign,
  playCent,
  centMap,
  stars,
  stats,
  friends,
  see,
  swap,
  onStage,
  onReview,
  onEnd,
}) {
  const { game: g, me, local } = room,
    // Solo precision shooting. See lib/tir.mjs.
    tir = g.tir,
    // Daily challenge. See lib/defi.mjs.
    defi = g.defi,
    // One of « Les 100 défis ». See lib/cent.mjs.
    cent = g.cent,
    // Training. See lib/drill.mjs.
    drill = g.drill,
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
  const kidCast = useKidCast(g, kid);
  const [aimChoice, setAimChoice] = useState(null),
    // Where the player started to shoot this boule: the marker of the shot no longer moves.
    [locked, setLocked] = useState(null),
    [circle, setCircle] = useState(null),
    [zoom, setZoom] = useState(false),
    // The picture is enlarged by the wheel or two fingers: see lib/closer.mjs.
    [near, setNear] = useState(false),
    // The camera is over the words of the floor of a hall: a touch brings it back.
    [showing, setShowing] = useState(false),
    [crew, setCrew] = useState(-1),
    [panel, setPanel] = useState(""),
    [charging, setCharging] = useState("");
  // Where the needle of the line stopped, from -1 to 1.
  const [lined, setLined] = useState(0);
  const [played, setPlayed] = useState(room.skip || -1),
    // The last throw whose boules have all stopped, a moment before it leaves the screen.
    [stillFor, setStillFor] = useState(-1),
    // Whether the player in the ring could show up when the boules of the last throw stopped. See lib/lanceur.js.
    [present, setPresent] = useState(false),
    [loaded, setLoaded] = useState(false),
    // Until the terrain is ready, the players are introduced in front of it, and the game waits.
    // A return game on the same terrain brings the curtain down again, for its draw. `raisedFor`: the last game shown.
    [raisedFor, setRaisedFor] = useState(null),
    raised = raisedFor !== null && (raisedFor === g.id || !isRedrawn(g, kid)),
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
    commented = useRef(room.skip || -1),
    spoken = useRef([]); // his lines about the last throw, for the public
  const small = useMedia(phone),
    touching = useMedia("(pointer: coarse)"),
    lying = useMedia(sideways),
    fold = useMedia(folded);
  const [shout, setShout] = useState(null);
  const [stroke, setStroke] = useState(null),
    // When the actions of a phone were unfolded, or "": see `spell`.
    [unfolded, setUnfolded] = useState("");
  const [tip, setTip] = useState(null),
    tipsSeen = useRef(new Set());
  // The shot whose slow motion this screen has shown, and the shot that can still be seen again, since when.
  const [reviewed, setReviewed] = useState(g.replay?.id ?? -1),
    [offered, setOffered] = useState(null),
    landed = useRef(room.skip || -1);
  const anim = !!g.last && played !== g.last.id,
    flying = anim && g.last,
    replaying = seen && !anim && isReplayed(g) && reviewed !== g.replay.id;
  // Asked for during a throw, the measures wait for the boules: they would tell the end.
  const measuring = panel === "measure" && !anim && !replaying;
  // Everyone agreed to stop. The last throw is seen to its end first.
  const halted = !local && isHalted(g),
    still = halted && !anim && !replaying,
    halt = useHalt(room, me);
  useHaltNews({ room, me, sent: halt.sent, pop });
  const active = isLive(g) && !anim && !replaying && !halted,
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
    rolling = anim && stillFor !== g.last.id,
    // The last boule of the mène has just stopped: its points show before anything else.
    verdict = anim && !rolling && verdictOn(g) > 0,
    shownGame = standingShown(g, rolling),
    rank = ranking(shownGame),
    p = pointsShown(g, rolling);
  const ideal = sweetSpot(kit, aiming.style, dist(aiming));
  const target = stage === "play" && canShoot(g);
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
  // A child sees the greens as soon as the marker is there.
  const green = useMemo(
    () => (little && stage === "play" && reach !== null ? kidWindow(kit, aiming) : null),
    [little, stage, kit, reach, aiming.x, aiming.z, aiming.style],
  );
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
    ballots = votesOf(g),
    // The team decides in two steps: first the question alone, then the wait or the throw.
    asking = polled && !(me in ballots),
    waiting = polled && !asking,
    // Everyone sees who shoots against a teammate's advice.
    forcer = active && !local && !kid ? forcerOf(g) : -1,
    // Whether the one in the ring is on the side of this player, who then knows the answers.
    team = active && !local && !kid && me >= 0 && me % 2 === turn % 2;
  const stepIn =
    active &&
    !local &&
    !player.bot &&
    me !== turn &&
    me % 2 === turn % 2 &&
    (g.call || canShoot(g, me)) &&
    !polled &&
    mayCall(g, me, room.away);
  const thrower = flying ? g.players[g.last.actor] : player;
  const actor = flying ? g.last.actor : turn;
  // On the same screen, only a boule has a limit, neither the ring nor the jack.
  const limit = turnTime(g),
    timed = active && !player.bot && !g.kid && (!local || limit < paces[0]);
  const ended = !isLive(g) && !anim,
    stopped = ended && !replaying;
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
  const between = drill ? false : tir ? stopped && isPlayed(g) : ended || (!laid && !jack(g));
  // For a few seconds after a shot, unless the player gets on with the next one. A Fanny and the final result come first.
  const viewer = local ? 0 : me,
    offering = !!offered && offered.id === g.last?.id && !anim && !replaying && !charging && !panel && !blocked && !feting && !halted &&
      (stage !== "won" || hailing) && mayReplay(g, viewer);
  // The state already knows how the throw ends: the score waits for the boules.
  const score = scoreShown(g, anim);
  // The player got on with the next throw: nothing about the last one stays in the way.
  const moved = canPlay && (!!charging || aimChoice?.seq === g.seq);
  // What is said about the last throw stays until the player begins his own.
  const calling = !!shout && !moved;
  const markedPoint = calling && !anim && !replaying && shout.id === g.last?.id ? shout.ball : null;
  const legal = (spot) => (little && stage === "play" ? kidAim : legalAim)(g, spot);
  // The time stops while the player aims, and a moment after (`holding`). Never in a trial against the clock.
  const boule = `${g.id}:${g.seq}:${turn}`,
    [stirred, setStirred] = useState(""),
    rest = useRef(0),
    holds = timed && canPlay && stage === "play" && !cent && (charging === "line" || charging === "force" || stirred === boule);
  function stir() {
    if (stage !== "play" || cent) return;
    setStirred(boule);
    clearTimeout(rest.current);
    rest.current = setTimeout(() => setStirred(""), holding.rest * 1000);
  }
  useEffect(() => () => clearTimeout(rest.current), []);
  // Online, the room keeps the time. A throw tells it enough: nothing more to say about a boule that has left.
  const halting = useRef("");
  useEffect(() => {
    if (local) return;
    if (holds) halting.current = aim(g.seq) ? boule : "";
    else if (halting.current === boule) {
      halting.current = "";
      aim(false);
    }
  }, [local, holds, boule]);
  function setAim(next) {
    stir();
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
  // Back to the usual view, whatever had enlarged it: the button, the wheel or two fingers.
  function recentre() {
    court.current?.widen();
    setZoom(false);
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
    if (charging === "force") return;
    stir();
    releaseGate();
  }
  function startGauge(step, line) {
    stir();
    charge.current = {
      step,
      line,
      start: performance.now(),
      sweep: step === "jack" ? tuning.jack.sweep : little ? tuning.kid.sweep[+shooting] : sweepOf(aiming.style),
    };
    setCharging(step);
  }
  // `vote`: an answer to the teammates. If it comes too late, it changes nothing.
  const cast = (shoot) => send({ action: "call", shoot, seq: g.seq, ...(polled && { vote: true }) });
  function setType(i) {
    if (charging || !may || tir) return;
    const shoot = isShot(i);
    // The other exercise: the boules are picked up.
    if (drill && shoot !== drill.shoot) {
      send({ action: "call", shoot });
      return;
    }
    if (shoot && !target) return;
    // A child only chooses to point or to shoot, then aims again.
    if (little) {
      if (shoot !== shooting) setAimChoice({ ...startAim(g), style: shoot ? 2 : 0, seq: g.seq, turn });
      return;
    }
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
  const childPresent = kid || g.players.some((p) => p?.kid);
  const eligible = !childPresent && isMeasured(g);
  const metrics = useMemo(() => eligible && mayMeasure() ? createRenderMeter() : null, [eligible, g.id]);
  const currentMetrics = useRef(null);
  useEffect(() => {
    currentMetrics.current = metrics;
    return () => { currentMetrics.current = null; };
  }, [metrics]);
  const initialGesture = useRef([gestureId, pointId]);
  useEffect(() => {
    let abort = false;
    Promise.all([import("../lib/court.js"), prepareScreen(wantsFast())])
      .then(([{ createCourt }]) => {
        if (abort) return;
        court.current = createCourt(
          cvs.current,
          hud.current,
          back.current,
          (id, again) => {
            if (again === "still") {
              setStillFor(id);
              return;
            }
            if (again) {
              setReviewed(id);
              return;
            }
            setPlayed(id);
            setPresent(court.current.present());
          },
          g.map,
          setNear,
          setShowing,
          ...initialGesture.current,
          currentMetrics,
        );
        setLoaded(true);
      })
      .catch((e) => {
        console.error(e);
        // A new version may have replaced this file: the page then reloads, and the game goes on.
        if (!isMissing(e) || !window.pastagaRescue?.(e, { file: true, soft: true })) setError(true);
      });
    return () => {
      abort = true;
      court.current?.dispose();
      court.current = null;
    };
  }, []);
  useEffect(() => {
    if (loaded) court.current?.style(gestureId, pointId);
  }, [loaded, gestureId, pointId]);
  const seated = !local && !kid && me >= 0,
    talks = seated && chat,
    // Under the commands and the messages, the field of the chat.
    foot = talks && fold && !lying ? chatHeight : 0;
  // A teammate prepares a throw: the game is seen from above, and a touch shows them a spot. What is shown goes away
  // as soon as they start their gauge.
  const helps = seated && helping(g, me),
    // The seat that marks on this screen. The thrower marks for themselves too, whatever the game.
    mark = local ? turn : me,
    markable = canPlay && stage === "play" && !tir && !kid && !little && !charging && !blocked && !passing,
    marking = markable && !panel,
    guiding = talks && active && helps,
    spots = active && stage === "play" && !charging ? standing(pings, { game: g.id, seq: g.seq, turn, only: talks ? null : mark }) : [],
    urging = near && marking && !waiting && !fixed && !spots.some((p) => p.seat === mark),
    marks = gather(spots, { turn, me: mark, nameOf: (i) => g.players[i].name, goal: jack(g) }),
    // Changes only when a mark does: the court draws again then.
    posted = marks.map((p) => [p.x, p.z, p.at, p.text]).join();
  // A teammate has just answered.
  const answers = team ? Object.entries(ballots).filter(([i]) => Number(i) !== me).join() : "";
  useEffect(() => {
    if (answers) fx("talk");
  }, [answers]);
  const heardPing = useRef(0),
    hold = useRef(0);
  useEffect(() => {
    const last = spots.findLast((p) => p.seat !== mark && p.at > heardPing.current);
    if (!last) return;
    heardPing.current = last.at;
    fx("talk");
  }, [posted]);
  // Before the update that brings the return game: its opening view waits for the curtain.
  useEffect(() => {
    if (raisedFor !== null && !raised) court.current?.cover();
  }, [g.id, raised]);
  useEffect(() => {
    if (loaded)
      court.current.update({
        pings: marks,
        markedPoint,
        foot,
        g: shown,
        aim: aiming,
        zoom: zoom && !circling,
        canPlay,
        // The player sees the ground and can throw, with no call written over it: the marks of the jack start to count.
        ready: canPlay && seen && !blocked && !passing && !calling,
        // A throw that came in the meantime is played once the terrain shows.
        animate: anim && raised,
        // Who the player hears after a throw: they do not always react together.
        voiced: comments && !kid,
        heard: crowd,
        // The shot to see again.
        review: replaying ? g.replay.id : null,
        // Someone else is throwing: the broadcast camera faces the thrower.
        rival: local ? g.players[actor].bot : actor !== me,
        // The one who gets ready is a teammate, who may want advice.
        helps,
        // The team of whoever looks at this screen, or a negative number, and their seat: « Ralenti » may be offered to them.
        mine,
        viewer,
        local,
        // How long a computer takes before it throws. Online, the server decides and the news takes a moment to come.
        pause: Math.max(local ? pauseOf(g) : 600, waitOf(g)),
        hail: hailing,
        measure: measuring,
        // The screen of a child, and the faces that « Le point » shows there.
        child: kid,
        cast: kidCast,
      });
  }, [shown, markedPoint, aimChoice, zoom, canPlay, anim && raised, loaded, foot, posted, hailing, helps, seen, blocked, passing, calling, replaying, measuring, kid, kidCast]);
  function raise() {
    court.current?.reveal();
    setRaisedFor(g.id);
    onStage(true);
  }
  useEffect(() => () => onStage(false), []);
  // A return game: the curtain is down until everyone has seen the draw. Where there is none, nobody waits for this screen.
  useEffect(() => {
    if (raisedFor !== null && raisedFor !== g.id && stage === "jack") onStage(raised);
  }, [g.id, stage]);
  // No computer plays during a slow motion.
  useEffect(() => {
    onReview(replaying);
    if (replaying) fx("tap");
    return () => onReview(false);
  }, [replaying]);
  // The boules have stopped and nothing hides the end screen: the parcel of a gift can come over it.
  const resting = stopped && !panel;
  useEffect(() => {
    onEnd(resting);
    return () => onEnd(false);
  }, [resting]);
  useEffect(() => {
    if (anim || !seen || !g.last || landed.current === g.last.id) return;
    landed.current = g.last.id;
    const { id } = g.last;
    if (!mayReplay(g, viewer)) return;
    setTimeout(() => setOffered({ id, at: performance.now() }));
    setTimeout(() => setOffered((now) => (now?.id === id ? null : now)), askTime);
  }, [anim, seen, g.last?.id]);
  const askReplay = () => send({ action: "replay", shot: g.last.id });
  useEffect(() => {
    if (blocked || panel || !canPlay) releaseGate();
  }, [canPlay, blocked, panel]);
  useEffect(() => {
    const prev = lastGame.current,
      // The menu and the roles stay while the others play: a computer would close them before a choice is made.
      stays = isLive(g) && g.turn !== (local ? 0 : me),
      closePanel = () => setPanel((open) => (["menu", "roles"].includes(open) && stays ? open : ""));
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
      const taken = retakenPoint(g);
      if (taken) {
        setShout({ id, ...taken, lasts: 2400 });
        return;
      }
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
    else if (dropsWaiting(g, charging)) cancelPendingLine();
    if (!g.last) {
      if (g.round === 1) pickLine.current = null;
      return;
    }
    if (!seen || commented.current === g.last.id) return;
    commented.current = g.last.id;
    const play = playSeen(g),
      cues = giveWay(commentator().live(g, play), reactionOf(g, { heard: crowd }), play);
    spoken.current = comments ? cues.flatMap((cue) => cue.ids) : [];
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
  const commentedStat = useRef(-1);
  // Nothing moves for a while: he tells a story. Never once a gauge has started.
  useEffect(() => {
    if (!comments || kid || !seen || anim || charging || stage !== "play") return;
    const t = setTimeout(() => {
      // One thing at a time: he has just talked about a stat.
      if (commentedStat.current === g.last?.id) return;
      const ids = !document.hidden && commentator().idle(g);
      if (!ids) return;
      speak([{ ids, at: 0, patience: 0.5, mood: "calm" }], true);
      if (local) keepLines(ids);
    }, idleAfter);
    return () => clearTimeout(t);
  }, [comments, seen, anim, charging, stage, g.last?.id]);
  // The public speaks up: about the throw that has just ended, then to the next player. Silence as soon as
  // someone starts a gauge or throws.
  const people = useRef(null),
    answered = useRef(),
    cheered = useRef();
  // What someone shouts about the last throw, once. Returns whether anyone did.
  function shoutAbout() {
    answered.current = g.last.id;
    people.current ??= createPublic();
    const cue = !document.hidden && people.current.after(g, spoken.current);
    if (!cue) return false;
    const heard = shoutOut(cue);
    // Someone made fun of the player: nobody encourages the next one, but the commentator may answer.
    if (cue.answer) {
      cheered.current = g.seq;
      heard.then((whole) => {
        const ids = whole && comments && !document.hidden && commentator().supporter(g, cue.answer);
        if (ids) speak([{ ids, at: 0.2, patience: 1 }], true);
      });
    }
    return true;
  }
  useEffect(() => {
    if (!crowd || !seen || anim || charging || kid || drill) {
      hushPublic();
      // A beau coup: someone shouts with the applause, without waiting for the boules to stop.
      if (!crowd || !seen || !anim || charging || kid || drill || moodFor(g.last?.call) !== "ole" || answered.current === g.last.id) return;
      const start = court.current?.started() ?? performance.now(),
        t = setTimeout(shoutAbout, Math.max(0, start + reactionOf(g, { voiced: comments }).at * 1000 - performance.now()));
      return () => clearTimeout(t);
    }
    people.current ??= createPublic();
    const wait = g.last && answered.current !== g.last.id && shoutAbout() ? 3.2 : 0.7;
    if (cheered.current === g.seq) return;
    const t = setTimeout(() => {
      cheered.current = g.seq;
      const cue = !document.hidden && people.current.before(g);
      if (cue) shoutOut(cue);
    }, wait * 1000);
    return () => clearTimeout(t);
  }, [crowd, seen, anim, charging, kid, g.id, g.seq, g.last?.id]);
  useEffect(() => hushPublic, []);

  // He follows the vote of a team, and who shoots all the same. Never over a gauge.
  const poll = (team && (isVoted(g, room.away) || Object.keys(ballots).length > 0)) || forcer >= 0 ? JSON.stringify([g.seq, g.call, ballots, forcer]) : "";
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
  const headOf = useCallback((seat) => court.current?.headOf(seat) ?? null, []);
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
    if (childPresent) return;
    const tally = createTally();
    let first = true;
    onLine(tally.note);
    deeds.current = createMeter({ me, local });
    const post = () => {
      const lines = tally.take();
      let play = null;
      try {
        metrics?.reset();
        play = deeds.current.take({ version: __GAME_VERSION__, device: deviceOf(window), sound: heardNow.current });
        if (play && metrics) play.render = metrics.take(platformOf(navigator));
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
  }, [g.id, mode, childPresent, metrics]);
  useEffect(() => {
    heardNow.current = [sound, comments, crowd].map(Number);
    if (childPresent) return;
    try {
      deeds.current?.note(g);
    } catch {}
  }, [g, childPresent, sound, comments, crowd]);
  // Says what the teammates decided about the roles.
  const roleSeat = local ? 0 : me,
    changes = mayChangeRole(g, roleSeat),
    asker = planFor(g, roleSeat),
    lastRole = useRef({}),
    [swapWith, setSwapWith] = useState(-1),
    openRoles = (_, i = -1) => {
      setSwapWith(i);
      setPanel("roles");
    };
  // From the card of a player.
  useEffect(() => {
    if (swap && changes) setTimeout(() => openRoles(null, swap.i));
  }, [swap]);
  const answerRoles = (plan, yes) => send({ action: "role", plan: plan.id, yes });
  const proposeRoles = (kits, plan, names) => {
    if (names) pop(`On demande à ${names}.`);
    send({ action: "role", kits, over: plan?.id });
  };
  useEffect(() => {
    const was = lastRole.current,
      plan = planOf(g, roleSeat);
    lastRole.current = { id: g.id, kit: g.players[roleSeat] && roleOf(g.players[roleSeat]), plan, agreed: !!plan && isPlanAgreed(g, plan) };
    // Between two mènes, only an icon tells that a teammate asks: it is said too.
    const words = changes && was.id === g.id &&
      (roleNews(g, roleSeat, was) || (g.phase === "end" && asker && was.plan?.id !== asker.id && `${g.players[asker.by].name} te propose d’être ${kits[asker.kits[roleSeat]].role.toLowerCase()}.`));
    if (words) pop(words);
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
  // Another person takes their time: a stat takes the place of the line under the ground, and he comments on it.
  // It waits until nothing else has to be read, and until the vote of the team is over.
  const quietly = seated && active && seen && !kid && isAwaited(g, me, room.away) && !polled && forcer < 0 && !blocked && !panel && !shout && !asker && !fresh &&
      !(helped && tip?.id && tip.seq === g.seq),
    [stat, setStat] = useState(null),
    air = useRef({});
  useEffect(() => {
    if (!quietly) return;
    if (air.current.id !== g.id) air.current = { id: g.id, pick: createAir() };
    let end;
    const start = setTimeout(() => {
      const next = !document.hidden && air.current.pick(g, { me, rivals: room.rivals });
      if (!next) return;
      setStat(next);
      end = setTimeout(() => setStat(null), airTiming.lasts);
      const ids = comments && commentator().figure(g, next);
      if (!ids) return;
      commentedStat.current = g.last.id;
      speak([{ ids, at: 0.4, patience: 1.5, mood: "calm" }], true);
    }, airTiming.after);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
      setStat(null);
    };
  }, [quietly, g.id, g.last?.id, g.turn]);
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
  // Everyone watches the final.
  const surrounded = isCup(g) && !isFinal(g.cup);
  useEffect(() => {
    neighbours(surrounded);
    return () => neighbours(false);
  }, [surrounded]);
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
  const praised = useRef("");
  useEffect(() => {
    // Not a second time after a slow motion.
    if (!stopped || praised.current === g.id + g.seq + stage) return;
    praised.current = g.id + g.seq + stage;
    if (drill) return;
    // A lost level has nothing to celebrate.
    const ended = (what) => {
      fx(what);
      court.current?.applaud(what);
    };
    if (kid && g.phase === "won") {
      ended("win");
      if (isParty(g, me)) fx("party");
    } else if (g.phase === "won") (!tir?.level || standingOf(g).passed) && ended("win");
    else if (cent ? !cent.mirror && outcomeOf(g) : !tir || g.result.points) ended("score");
  }, [stopped, stage === "won"]);
  // Twenty shots in a row: the next one comes by itself, unless a window is open. The same in training.
  const tirDone = tir && stopped && stage === "end",
    drillDone = drill && stopped;
  useEffect(() => {
    if (!(tirDone || drillDone) || blocked || panel) return;
    const t = setTimeout(() => send({ action: "next" }), drillDone ? 1800 : 2400);
    return () => clearTimeout(t);
  }, [tirDone, drillDone, blocked, panel]);
  useEffect(() => {
    if (local || !(isLive(g) || g.keen?.length)) return;
    const tick = () =>
      setSecs(
        Math.max(
          0,
          Math.ceil(timeLeft(room) / 1000),
        ),
      );
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [room]);
  // On the same screen, the clock is here. It waits for a player who aims, the menu and the windows, and for a phone put to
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
  const runs = local && timed && seen && !blocked && panel !== "menu" && !reading && !holds;
  useEffect(() => {
    if (!runs) return;
    const c = clock.current;
    if (c.turn !== turn) {
      if (!c.called) c.left = Math.max(c.left, handOver * 1000);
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
    stir();
    const pos = charge.current ? seenAt(charge.current, time) : 0.5;
    // First step: keep the line, then set the force.
    if (charge.current?.step === "line") {
      const line = pos * 2 - 1;
      setLined(line);
      startGauge("force", line);
      return;
    }
    const line = charge.current?.line,
      thrown = charge.current?.step === "jack",
      spot = thrown ? court.current.letGo(time) : aiming,
      error = pos * 2 - 1;
    // The jack has no gauge. A throw takes the next number of the game.
    if (charge.current && !thrown) setStroke({ id: g.seq + 1, line, error, zones, ideal, green, style: aiming.style });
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
    startGauge("line");
    if (little) return;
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
    else if (replaying) endReplay();
    else court.current?.skip();
  }
  // The thrower keeps a finger still: the boule or the spot under it is marked, or no longer is. `reach`: a
  // click, which marks only a boule, this close to its middle. Returns what is marked.
  function note(x, y, reach) {
    const spot = court.current?.show(x, y, 1 - (turn % 2), true, reach),
      last = spots.find((p) => p.seat === mark);
    if (!spot) return null;
    point(last && isSame(last, spot) ? { x: last.x, z: last.z, shoot: last.shoot, off: true } : spot);
    fx("talk");
    return spot;
  }
  // Over the measures, a touch marks a boule for the one who plays, or shows it to them. Anywhere else, it closes them.
  function measured(x, y) {
    if (markable) return !!note(x, y, 18);
    const spot = guiding && !blocked && court.current?.show(x, y, 1 - (turn % 2), true, 18);
    if (spot) point(spot);
    return !!spot;
  }
  // From this gesture on, until the finger moves or leaves.
  function wait(e) {
    clearTimeout(hold.current);
    if (!marking || drag.current.silent) return;
    const start = drag.current;
    hold.current = setTimeout(() => {
      if (drag.current === start && !grip.current && note(start.x, start.y)) start.noted = true;
    }, holdFor);
  }
  useEffect(() => () => clearTimeout(hold.current), [g.id, g.seq, turn, marking]);
  // Online, everybody sees the slow motion to its end: the game waits for it anyway.
  const endReplay = () => local && setReviewed(g.replay.id);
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
    clearTimeout(hold.current);
    if (pinch(e) || grip.current) return;
    // Another finger, or the palm, on the screen: the first one keeps what it holds.
    if (drag.current && drag.current.id !== e.pointerId) return;
    const other = e.pointerType === "mouse" && e.button !== 0;
    if (!may || charging || other) {
      // It drags the enlarged picture. A simple touch waits for the finger to leave: it may be the first of two.
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { look: true, id: e.pointerId, x: e.clientX, y: e.clientY, from: { x: e.clientX, y: e.clientY }, moved: false, silent: other };
      wait(e);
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
    // The first gesture puts the marker under the finger. The next ones move it from where it is. That of a child
    // always goes as far as the finger does.
    const from = (aiming.idle && court.current.pick(e.clientX, e.clientY)) || aiming;
    drag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, speed: 0,
      a: from, at: court.current.where(from), moved: false, first: !!aiming.idle || little,
      since: e.timeStamp, before: aimChoice,
    };
    wait(e);
    if (!launching) return;
    Object.assign(drag.current, { pull: true, shot: null });
    setZoom(false);
    setCharging("rest");
    court.current.pull(0, 0);
  }
  // The gesture starts to aim from here: the marker does not jump by what the finger has already done. The first one of
  // a boule keeps it under the finger.
  function taken(start, e) {
    const { clientX: x, clientY: y } = e,
      { at } = start;
    return { ...start, x, y, t: e.timeStamp, at: start.first ? { x: at.x + x - start.x, y: at.y + y - start.y } : at };
  }
  function move(e) {
    if (pinching(e)) return;
    let start = drag.current;
    if (start && e.pointerId === start.id && Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 6) clearTimeout(hold.current);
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
    // A press that has just marked does not aim if the finger only slips before it leaves. Further, it is a slow
    // gesture that aims: the marker moves from where it is, without a jump.
    if (start.noted && !start.slid) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 16) drag.current = { ...taken(start, e), slid: true };
      return;
    }
    if (!start.moved && !start.slid) {
      // A finger is never quite still: a simple touch must not aim.
      const loose = e.pointerType === "touch" && !little;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < (loose ? slack : 4)) return;
      if (loose) start = drag.current = taken(start, e);
    }
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (stage === "jack") {
      // Placed by hand, the jack takes the camera along: it moves by a set distance.
      drag.current = { ...start, moved: true };
      const scale = 0.013 * Math.max(1, 700 / innerHeight);
      setAim({ x: start.a.x + dx * scale, z: start.a.z - dy * scale * 1.55 });
      return;
    }
    const next = { ...follow(start, { x: e.clientX, y: e.clientY, t: e.timeStamp }), moved: true },
      spot = court.current.pick(next.at.x, next.at.y);
    // Above the horizon or out of the terrain, the marker waits at the edge for the finger to come back.
    if (spot) {
      const aim = legal(spot);
      setAim({ ...aim, sliding: true });
      if (dist(aim, spot) > 0.001) next.at = court.current.where(aim);
    } else next.at = start.at;
    drag.current = next;
    setHint(false);
  }
  function up(e) {
    clearTimeout(hold.current);
    if (lifted(e)) return;
    if (!drag.current || e.pointerId !== drag.current.id) return;
    if (drag.current.look) {
      const { from, moved, silent, noted } = drag.current;
      drag.current = null;
      if (noted) return;
      if (!moved && !silent && e.pointerType === "mouse" && marking) note(from.x, from.y, 12);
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
      // A touch, or the marker brought there: the game finishes the gesture, on the jack or on the boule to shoot. Far away, the
      // ground is seen flat: a finger covers less of the screen in height.
      const { moved, at: end } = drag.current,
        { x, y } = moved ? end : { x: e.clientX, y: e.clientY },
        spot = court.current.pick(x, y),
        away = (p) => {
          const at = court.current.where(p);
          return Math.hypot(at.x - x, (at.y - y) * 2.5) / 25;
        };
      // A touch at the bottom of the screen is a hand that rests there, not a spot to aim at.
      const meant = spot && kidPick(g, spot, shooting, away);
      if (meant && (moved || shooting || !isTooClose(g, spot))) setAimChoice({ ...meant, seq: g.seq, turn });
      // Let go far from any boule to shoot, the marker leaves: there is nothing to throw at.
      else if (shooting && moved) setAimChoice({ ...startAim(g), style: 2, seq: g.seq, turn });
    } else if (!drag.current.moved && !drag.current.noted && may && !charging) {
      if (little) {
        // The jack that a child places.
        const pick = court.current.pick(e.clientX, e.clientY);
        if (pick && !court.current.onWindow(e.clientX, e.clientY)) setAim(pick);
      } else {
        // Only a drag aims (Julian, 2026-12-31): a click marks the boule under it, and elsewhere a touch only says how to aim.
        court.current.wake();
        if (!(e.pointerType === "mouse" && marking && note(e.clientX, e.clientY, 12))) setHint(true);
      }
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
        recentre();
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
        if (little && shooting) {
          const way = (e.key === "ArrowRight" || e.key === "ArrowUp") - (e.key === "ArrowLeft" || e.key === "ArrowDown");
          setAimChoice({ ...kidNext(g, aiming, way), seq: g.seq, turn });
          return;
        }
        if (little && aiming.idle) {
          setAimChoice({ ...kidAim(g, startAim(g)), style: 0, error: 0, seq: g.seq, turn });
          return;
        }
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
  const held = { p: active || anim ? p : null, busy: !active || !!charging, final: verdict, measure: () => setPanel("measure") };
  // A phone has one button for the tools, and no banner of who has the point. The two solo modes have their own display.
  const compact = small && !tir && !laid,
    // Lines of the list on a phone. A tip opens under them.
    listed = seated
      ? g.players.filter((p, i) => p && (crew === i % 2 || isCut(p, room.away?.[i]))).length
      : 0;
  // One message says whose turn it is and what to do: « Ludo, touche pour lancer » (Julian, 2026-12-28). The score of a
  // phone, close by, already names the player just above, and the solo modes have only one.
  const call = (text) => (compact || tir || laid ? text : `${player.name}, ${text[0].toLowerCase()}${text.slice(1)}`);
  // On a phone, what is said about a throw takes the place of the line under the ground, or of the
  // labels over the commands. Elsewhere, it shows at the top.
  const said = shout && !stopped && !moved && (shout.ball == null || (!replaying && (rolling || shout.id === g.last?.id))) && shout,
    // Over the commands of a boule, only its name: the ring stays in sight for the next throw.
    brief = said && (
      <div key={said.id} className={"said t" + said.team} style={{ "--lasts": said.lasts + "ms" }}>
        <b>{said.text[0]}</b>
        {said.ball != null && <span>{said.text[1]}</span>}
      </div>
    ),
    notice = small && said && (
      <div key={said.id} className={"said t" + said.team} style={{ "--lasts": said.lasts + "ms" }}>
        <b>{said.text[0]}</b>
        <span>{said.text[1]}</span>
      </div>
    );
  useKnock(reactions.log, me, !talks || !!charging);
  // When pointing, the line stays in sight while the force runs: a very good force makes up for a part of it. Not for
  // a shot: a player who saw it missed would throw softly, to point instead (Julian, 2026-12-28).
  const recalled = charging === "force" && !shooting && zones,
    // On a phone, the call of the team shares the line of the two throws: one line less over the ground.
    gathered = small && !tir,
    choice = charging === "line" ? (
      <div className="call">
        <button type="button" className="cancel" onClick={cancel}>
          Annuler
          <small>changer de lancer</small>
        </button>
      </div>
    ) : recalled ? (
      <div className="linegauge" role="status">
        <Stopped name="Direction" at={lined} zone={zones.line} ends={sides} />
      </div>
    ) : (target || drill) && !tir && (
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
    // Yellow, so that whoever is lost in an enlarged picture sees it at once: the usual view in one touch.
    zoomTool = zoom || near ? (
      <button className="round recentre" aria-label="Remettre la caméra en place" title="Remettre la caméra en place" onClick={recentre}>
        <LocateFixed />
        <span aria-hidden>Retour</span>
      </button>
    ) : (
      <button className="round" aria-label="Zoomer sur le jeu" disabled={!active || tracing(g)} onClick={() => setZoom(true)}>
        <ZoomIn />
        <span aria-hidden>Loupe</span>
      </button>
    ),
    measureTool = (
      <button
        className="round"
        aria-label="Mesurer les boules"
        disabled={!(active || anim) || !!charging || !rank.length}
        aria-pressed={anim && panel === "measure"}
        onClick={() => setPanel(panel === "measure" ? "" : "measure")}
      >
        <Ruler />
        <span aria-hidden>Mètre</span>
      </button>
    ),
    menuButton = (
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
    ),
    // On a phone, one button under the thumb, on the side that the magnifier leaves free, unfolds everything. Between
    // two mènes, the menu alone stays at the top.
    single = compact && !stopped && !replaying,
    // They stay unfolded while the others throw, and fold when this player's turn comes, then at each of their throws.
    spell = [g.id, g.round, canPlay ? "seq" + g.seq : g.left?.[viewer]].join(),
    thumbs = compact && (active || anim) && !charging && (
      <Actions open={unfolded === spell} setOpen={(open) => setUnfolded(open ? spell : "")} back={(zoom || near) && zoomTool} roles={changes ? stateOf(g, roleSeat) : ""} news={update}>
        {!kid && statsTool}
        {!!rank.length && measureTool}
        {zoomTool}
        {changes && <RolesTool g={g} seat={roleSeat} open={openRoles} />}
        {!kid && menuButton}
      </Actions>
    );
  const replayButton = (
    <ReplayButton key={g.last?.id} left={replaysLeft(g, viewer)} since={offered?.at} busy={busy} ask={askReplay} />
  );
  const lastPlayer = g.last && g.players[g.last.actor];
  return (
    <div
      ref={root}
      className={"board" + (finale ? " finale" : "") + (sky[g.map] ?? "") + (compact ? " compact" : "") + (duel ? "" : " squad") + (measuring ? " measuring" : "")}
      style={{ "--listed": listed, "--foot": foot + "px" }}
    >
      <div ref={back} className="vista"></div>
      <canvas className="scene" ref={cvs} />
      <canvas
        className={"hud " + (may ? "drag" : "")}
        ref={hud}
        aria-label="Boulodrome en 3D. Glisse pour viser, molette ou deux doigts pour voir de plus près, touche Z pour zoomer et espace pour lancer. Pour le cochonnet, tire en arrière et lâche. En début de partie, glisse le rond où tu veux."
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
        ) : drill ? (
          <DrillScore g={g} anim={anim} />
        ) : (
          <TopScore
            g={g}
            score={score}
            mine={mine}
            me={me}
            seated={seated}
            away={room.away}
            actor={stopped ? -1 : actor}
            tossing={flying ? flying.k === 3 : g.phase === "jack"}
            live={!flying && g.phase === "jack"}
            flying={flying}
            see={see}
            secs={timed ? Math.min(limit, secs) : null}
            {...held}
            crew={crew}
            setCrew={setCrew}
            order={() => setPanel("turn")}
          />
        )}
        {!kid && <div className={"toolset" + (single ? " bare" : "")}>
          {!single && <button
            className="round aud"
            onClick={toggle}
            aria-label={sound ? "Couper le son" : "Activer le son"}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>}
          {!single && menuButton}
          {changes && !stopped && !single && <RolesTool g={g} seat={roleSeat} disabled={!!charging} open={openRoles} />}
          {changes && !stopped && <RoleStill g={g} seat={roleSeat} />}
          {paced && <Pace />}
        </div>}
      </div>
      {seated && <Attendance g={g} me={me} away={room.away} crew={crew} busy={!!flying || !!charging} see={see} />}
      {talks && (
        <>
          {!charging && <Bursts players={g.players} shown={reactions.shown} headOf={headOf} />}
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
        metrics={metrics}
        key={isRedrawn(g, kid) || raisedFor === null ? g.id : raisedFor}
        again={raisedFor !== null && raisedFor !== g.id}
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
      {drill && <DrillBar g={g} disabled={!active || !!charging} open={() => setPanel("turn")} pick={() => send({ action: "next" })} />}
      {!stopped && !replaying && laid && !drill && (
        <div className={"turnbar t" + (actor % 2) + " laid"}>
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
                : (hasRole(g, actor) ? kits[roleOf(g.players[actor])].role + " · " : "") +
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
      {near && !active && !anim && !panel && (
        <div className="side" role="group" aria-label="Outils">
          {zoomTool}
        </div>
      )}
      {(active || anim) && !compact && !kid && (
        <div className="side" role="group" aria-label="Outils">
          {!tir && !laid && statsTool}
          {zoomTool}
          {!!rank.length && measureTool}
        </div>
      )}
      {(active || anim) && !compact && !kid && !drill && p.team >= 0 && (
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
      {/* Never while this player throws: the mark on « Rôles » is enough. */}
      {asker && active && !canPlay && !zoom && !halt.asked && (
        <aside className={"tip rolecall" + (stage === "jack" ? " low" : "")} aria-live="polite">
          <RoleCall g={g} seat={roleSeat} plan={asker} busy={busy} answer={answerRoles} open={openRoles} />
        </aside>
      )}
      {!asker && !halt.asked && fresh && !charging && !zoom && <News key={newsKey} g={g} {...fresh} mine={fresh.i === (local ? 0 : me)} low={stage === "jack"} />}
      {!asker && !halt.asked && !fresh && helped && active && !(small && (waiting || forcer >= 0)) && !asking && tip?.id && tip.seq === g.seq && !charging && !shout && !zoom && (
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
          {asking ? (
            <Vote g={g} me={me} room={room} busy={busy} cast={cast} />
          ) : waiting ? (
            <span role="status">{waitText(g, me, room.away)}</span>
          ) : notice || (quietly && stat && <OnAir g={g} stat={stat} />) || <span>
            <Named p={player} />{" "}
            {room.away?.[turn]
              ? "n’est plus en ligne, l’ordi va jouer"
              : stage === "jack"
                ? tracing(g) ? "choisit où poser le rond" : placing(g) ? "pose le cochonnet" : "lance le cochonnet"
                : guiding ? "vise. Touche le terrain pour lui montrer où" : "prépare son coup"}
            {guiding ? "" : "…"}
          </span>}
          {forcer >= 0 && <Forced g={g} me={me} />}
          {stepIn && (
            <StepIn key={g.seq + ":" + turn + g.call} busy={busy} take={() => cast(!g.call)}>
              {g.call ? "On pointe, j’y vais" : "On tire, j’y vais"}
            </StepIn>
          )}
        </div>
      )}
      {verdict && <Verdict g={g} />}
      {kept && !verdict && (stroke.green ? <KidStroke {...stroke} /> : <Stroke {...stroke} />)}
      {/* While someone else throws, the actions stay where they were. */}
      {anim && !kept && !kid && !verdict && thumbs && <div className="watch aloft">{thumbs}</div>}
      {anim && !kept && !kid && !verdict && (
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
              ? "Au fer !"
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
          running={gauging ? charging : ""}
          idle={!!aiming.idle}
          green={green}
          pin={pin}
          choose={target ? (shoot) => setType(shoot ? 2 : 0) : null}
          button={gesture}
        />
      )}
      {canPlay && !little && !kept && !passing && (
        <div className={"controls t" + (turn % 2) + " " + (stage === "jack" ? "jack" : "")}>
          {/* One message at a time: the question has none, then who is awaited, then the hint. */}
          {(small && stage === "play" ? brief : notice) || (asking ? null : <div className="aimer">
            {waiting && !charging && <span className="tips" role="status">{waitText(g, me, room.away)}</span>}
            {circling && (
              <span className="tips">
                <Hand size={17} />
                {call("Glisse le rond où tu veux")}
              </span>
            )}
            {showing && !launching && !waiting && !charging && (
              <span className="tips">
                <Hand size={17} />
                {call("Touche pour jouer")}
              </span>
            )}
            {/* Who looks closer may want to mark what they see: until they do, that comes first. */}
            {urging && (
              <span className="tips">
                <Hand size={17} />
                {touching ? "Appui long pour marquer" : "Marque une boule d’un clic"}
              </span>
            )}
            {!urging && !showing && (hint || aiming.idle) && !waiting && !fixed && !circling && !charging && !launching && (
              <span className="tips">
                <Hand size={17} />
                {call(aiming.idle
                  ? shooting ? "Glisse pour viser" : "Glisse pour viser où elle tombe"
                  : shooting ? "Glisse pour ajuster" : "Choisis où elle tombe")}
              </span>
            )}
            {launching && !charging && !showing && (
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
          {forcer >= 0 && !charging && <Forced g={g} me={me} />}
          {asking ? null : !gathered && choice}
          {stage === "jack" && thumbs}
          {asking && !charging ? (
            <div className="console asking">
              {thumbs}
              <Vote g={g} me={me} room={room} busy={busy} cast={cast} />
            </div>
          ) : launching ? (
            // Only a reminder: the gesture starts anywhere, even here.
            charging !== "pull" && (
              <p className="pullback">
                {busy
                  ? "Envoi…"
                  : charging === "rest"
                    ? "Tire vers toi, ou lâche pour annuler"
                    : charging
                      ? "Lâche !"
                      : <><Hand size={22} />{call(showing ? "Touche pour lancer" : "Tire en arrière et lâche")}</>}
              </p>
            )
          ) : stage === "jack" ? (
            control
          ) : (
            <div className={"console" + (tir ? " single" : "")}>
              {thumbs}
              {!tir && <div className={"styles" + (recalled ? " past" : "")}>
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
                    {aiming.style === i && <small>{ease[unease(kit, i)]}</small>}
                  </button>
                ))}
              </div>}
              <div className="power">
                <div className="meterlabel">
                  <span>
                    {fixed && !gauging ? "Point verrouillé" : lining ? "Étape 1 - Direction" : "Étape 2 - Longueur"}
                  </span>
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
      {offering && stage !== "end" && <div className={"offer" + (hailing ? " over" : "")}>{replayButton}</div>}
      {replaying && <Replay g={g} skip={local ? endReplay : null} />}
      {tirDone && <TirShot g={g} next={() => send({ action: "next" })} />}
      {drillDone && <DrillShot g={g} next={() => send({ action: "next" })} />}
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
      {feting && seen && <Fanny key={g.id} g={g} mine={mine} close={() => setFeted(g.id)} />}
      {hailing && <Winner team={g.lead} words={sideName(g, g.lead) + (duel ? " gagne !" : " gagnent !")} close={() => setHailed(g.id)} />}
      {passing && <KidPass player={player} team={turn % 2} done={() => setHanded(hands)} />}
      {halt.asked && seen && !anim && !charging && <HaltCall g={g} busy={busy} send={send} />}
      {still && seen && <HaltScreen room={room} me={me} busy={busy} child={kid} send={send} leave={() => open("exit")} call={callMate} />}
      {stopped && !halted && kid && (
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
      {stopped && !halted && !tir && !laid && !kid && stage !== "won" && (
        <MeneEnd
          g={g}
          me={local ? -1 : me}
          away={room.away}
          secs={secs}
          busy={busy}
          next={() => send({ action: "next" })}
          roles={changes && <RolesDoor g={g} seat={roleSeat} open={openRoles} />}
          tip={tips && resultTip(g)}
          replay={offering && replayButton}
        />
      )}
      {stopped && !feting && !hailing && !tir && !laid && !kid && stage === "won" && (
        <Final
          g={g}
          mine={mine}
          you={seatOf(g, me, mine)}
          gain={gain}
          rivals={duel && !local ? <FaceOff g={g} me={me} rivals={room.rivals} /> : isCup(g) && <CupNext g={g} />}
          vote={voting && <Rematch g={g} me={me} away={room.away} busy={busy} send={send} leave={leave} held={!!panel || blocked} see={see} share={() => setPanel("recap")} call={callMate} />}
          roles={
            isCup(g) && voting
              ? !isRefused(g) && <RolePick g={g} seat={me} busy={busy} pick={(kit) => send({ action: "kit", kit })} draw={() => send({ action: "lot" })} />
              : changes && <RolesAgain g={g} seat={roleSeat} busy={busy} answer={answerRoles} open={openRoles} />
          }
          again={host && (() => send({ action: "again" }))}
          busy={busy}
          fanny={fanny && (() => setFeted(""))}
          measure={rank.length > 0 && (() => setPanel("measure"))}
          bracket={isCup(g) && (() => setPanel("cup"))}
          share={() => setPanel("recap")}
          exit={() => open("exit")}
        >
          {update && <UpdateButton playing />}
        </Final>
      )}
      {panel === "stats" && (
        <LiveStats g={g} score={score} close={() => setPanel("")} measure={() => setPanel("measure")} see={see} own={{ seat: local ? 0 : me, stats }} />
      )}
      {panel === "cup" && <BracketPanel g={g} close={() => setPanel("")} />}
      {panel === "recap" && <Recap g={g} close={() => setPanel("")} />}
      {measuring && <Measure g={g} close={() => setPanel("")} mark={measured} />}
      {panel === "turn" && tir && <TirSheet g={g} close={() => setPanel("")} />}
      {panel === "turn" && drill && <DrillPanel g={g} send={send} close={() => setPanel("")} />}
      {panel === "turn" && !tir && !drill && (
        <LineupPopup
          g={g}
          shoot={isShot(aiming.style)}
          see={see}
          roles={changes && turn % 2 === roleSeat % 2 && openRoles}
          close={() => setPanel("")} />
      )}
      {panel === "roles" && changes && (
        <RolesPanel g={g} seat={roleSeat} swap={swapWith} busy={busy} propose={proposeRoles} answer={answerRoles} close={() => setPanel("")} />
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
              {tir || laid ? "En solo" : local ? "Contre les ordis" : isCup(g) ? "Tournoi à deux" : "Salon " + room.code}
              {!tir && !laid && levelName(g) && (local ? " · " : " · Ordis ") + levelName(g)}
              {cent && g.chrono && <span>{g.chrono} s par boule</span>}
            </div>
            <h2>
              {tir ? (tir.level ? `Niveau ${tir.level} · ${levelIn(g).name}` : "Tir de précision") : defi ? "Défi du jour" : cent ? `Défi n° ${cent.no}` : drill ? "Entraînement" : `${isCup(g) ? roundOf(g.cup).name : formatName(g)}, premier à\u00a0${goalOf(g.goal)}`}
            </h2>
            <button className="btn gold" onClick={() => setPanel("")}>
              Reprendre
            </button>
            {update && <UpdateButton playing />}
            <div className="menudoors">
              <button
                type="button"
                onClick={() => {
                  setPanel("");
                  open("rules");
                }}
              >
                <BookOpen /> Comment jouer
              </button>
              {isCup(g) && (
                <button type="button" onClick={() => setPanel("cup")}>
                  <Trophy /> Le tableau
                </button>
              )}
              {expand && (
                <button type="button" onClick={expand}>
                  {full ? <Minimize /> : <Maximize />}
                  {full ? "Réduire" : "Plein écran"}
                </button>
              )}
              {!local && mayHalt(g) && !halted && deciders(g).includes(me) && (
                <button
                  type="button"
                  className="haltask"
                  disabled={busy || halt.sent || halt.spent}
                  onClick={() => {
                    setPanel("");
                    send({ action: "halt" });
                  }}
                >
                  <Pause /> {halt.sent ? "Pause demandée" : halt.spent ? "Pause : à la prochaine boule" : "Faire une pause"}
                </button>
              )}
            </div>
            <div className="menuswitches" role="group" aria-label="Réglages">
              <Switch icon={Volume2} on={sound} flip={toggle}>Son</Switch>
              {/* Without sound, neither can be heard: they stay in place, but cannot be pressed. */}
              <Switch icon={UsersRound} on={sound && crowd} flip={toggleCrowd} disabled={!sound} label="Public et ambiance">Public</Switch>
              {!drill && <Switch icon={Mic} on={sound && comments} flip={toggleComments} disabled={!sound} label="Dédé, le commentateur">Dédé</Switch>}
              {!tir && !laid && <Switch icon={Lightbulb} on={tips} flip={switchTips}>Astuces</Switch>}
              {seated && <Switch icon={MessageCircle} on={chat} flip={toggleChat}>Chat</Switch>}
              <Switch icon={Gauge} on={paced} flip={togglePaced} label="FPS, images par seconde">FPS</Switch>
            </div>
            <button
              type="button"
              className="link menuexit"
              onClick={() => {
                setPanel("");
                open("exit");
              }}
            >
              <LogOut /> {tir ? (tir.level ? "Quitter le niveau" : "Quitter l’épreuve") : drill ? "Quitter l’entraînement" : laid ? "Quitter le défi" : "Quitter la partie"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Minus,
  UsersRound,
  Volume2,
  VolumeX,
  BookOpen,
  ZoomIn,
  ZoomOut,
  Ruler,
  LogOut,
  Menu,
  X,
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
} from "lucide-react";
import {
  teams,
  remaining,
  lineup,
  caller,
  foe,
  points,
  jack,
  ranking,
  durationFor,
  fmtGap,
  defaultAim,
  isLive,
  myTeam,
} from "../lib/game.mjs";
import {
  clamp,
  kits,
  unease,
} from "../lib/physics.mjs";
import { pull, pullFor, release, target as aimOf } from "../lib/gesture.mjs";
import { fx } from "../lib/sound.mjs";
import { calls } from "../lib/calls.mjs";
import { UpdateButton } from "./Update";

function Score({ g, mine }) {
  return (
    <div className="score">
      {[0, 1].map((t) => (
        <div key={t} className={"scoreteam t" + t}>
          {t === mine && <em className="mine">Ton équipe</em>}
          <div>
            <b>{teams[t]}</b>
            <span
              className="pips"
              aria-label={remaining(g, t) + " boules restantes"}
            >
              {Array.from({ length: 6 }, (_, i) => (
                <i key={i} className={remaining(g, t) > i ? "ready" : ""} />
              ))}
            </span>
          </div>
          <strong>{g.score[t]}</strong>
        </div>
      ))}
      <div className="inning">
        Mène {g.round}
        <small>sur 13 pts</small>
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
          ][i]
        }
        strokeWidth="2"
        strokeDasharray="2 4"
        strokeLinecap="round"
      />
      <circle
        cx="34"
        cy="16"
        r={i === 2 ? 4 : 3}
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
                  {kits[p.kit].role}
                  <small>
                    {p.name}
                    {p.bot ? " · Ordi" : ""} · {kits[p.kit].gram} g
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
          {shoot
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
const ease = ["À sa main", "Se débrouille", "Pas son fort"];
// The finger slips when it leaves the screen: a throw reads where it was a moment before.
const settled = (trail, now) => trail.findLast((p) => now - p.t >= 70) ?? trail[0];
export default function Board({
  room,
  busy,
  send,
  open,
  sound,
  toggle,
  full,
  expand,
  blocked,
  host,
  update,
  pop,
}) {
  const { game: g, me, local } = room,
    turn = g.turn,
    stage = g.phase,
    mine = myTeam(room),
    player = g.players[turn],
    kit = stage === "jack" ? 3 : player.kit;
  const [choice, setChoice] = useState(null),
    [zoom, setZoom] = useState(false),
    [panel, setPanel] = useState(""),
    [pulling, setPulling] = useState(false);
  const [played, setPlayed] = useState(room.skip || -1),
    [loaded, setLoaded] = useState(false),
    [secs, setSecs] = useState(60);
  const [hint, setHint] = useState(true),
    [rendererError, setError] = useState(false);
  const cvs = useRef(),
    hud = useRef(),
    back = useRef(),
    court = useRef(),
    // The pull in progress: from the finger { from, trail } or from the keyboard { keys }.
    held = useRef(null),
    // Last pull of each player on this device, by kind of throw.
    pulls = useRef({}),
    effort = useRef(),
    lastGame = useRef(g),
    announced = useRef(room.skip || -1);
  const [shout, setShout] = useState(null);
  const anim = !!g.last && played !== g.last.id,
    flying = anim && g.last;
  const active = isLive(g) && !anim,
    canPlay = active && !player.bot && (local || me === turn);
  const may = canPlay && !busy && loaded && !blocked && !panel;
  const style =
    choice?.seq === g.seq && choice?.turn === turn ? choice.style : defaultAim(g).style;
  const rank = ranking(g),
    p = points(g);
  const shooting = stage === "play" && style === 2,
    memo = turn + "-" + (stage === "jack" ? "jack" : style);
  const target = stage === "play" && foe(g);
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
  const stopped = !isLive(g) && !anim;
  function letGo() {
    held.current = null;
    court.current?.hold(null);
    setPulling(false);
  }
  function setType(i) {
    if (pulling || !may) return;
    const shoot = i === 2;
    if (shoot && !target) return;
    // The team changes its mind, and someone else steps into the circle.
    if (caller(g, shoot) !== turn) {
      send({ action: "call", shoot });
      return;
    }
    setChoice({ style: i, seq: g.seq, turn });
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
  useEffect(() => {
    if (loaded)
      court.current.update({ g, aim: { ...defaultAim(g), style }, zoom, animate: anim });
  }, [g, style, zoom, anim, loaded]);
  useEffect(() => {
    if (blocked || panel || !canPlay) letGo();
  }, [canPlay, blocked, panel]);
  useEffect(() => {
    const prev = lastGame.current;
    if (g.seq !== prev.seq) {
      setZoom(false);
      setPanel("");
      setHint(g.round === 1 && g.balls.length < 3);
    }
    if (prev.turn !== g.turn) setPanel("");
    lastGame.current = g;
  }, [g]);
  // Names a notable throw once the boules have stopped, even if the next one starts meanwhile.
  useEffect(() => {
    if (!loaded || anim || !g.last || announced.current === g.last.id) return;
    const { id, call, actor } = g.last;
    const t = setTimeout(() => {
      announced.current = id;
      if (calls[call]) setShout({ id, call, team: actor % 2 });
    }, 80);
    return () => clearTimeout(t);
  }, [anim, g, loaded]);
  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), 4600);
    return () => clearTimeout(t);
  }, [shout]);
  useEffect(() => {
    if (stopped) fx(g.phase === "won" ? "win" : "score");
  }, [stopped]);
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
  // Where the arrow points now, or null when the pull is too short to throw.
  function reading(now, point) {
    const h = held.current,
      way = h.keys ?? pull(point.dx, point.dy, innerHeight, style);
    return way && { ...way, aim: aimOf(g, way, kit, style, now - h.start) };
  }
  useEffect(() => {
    if (!pulling) return;
    let rid;
    function frame() {
      const h = held.current;
      if (!h) return;
      const now = performance.now(),
        point = h.trail.at(-1),
        r = reading(now, point);
      if (effort.current)
        effort.current.textContent = r ? "Relâche pour lancer" : "Relâche ici pour annuler";
      court.current?.hold(
        r && { power: r.power, from: h.from, last: pulls.current[memo], dx: point.dx, dy: point.dy },
        r && { ...r.aim, style },
      );
      rid = requestAnimationFrame(frame);
    }
    frame();
    return () => cancelAnimationFrame(rid);
  }, [pulling]);
  function grab(from, keys) {
    held.current = {
      from,
      keys,
      start: performance.now(),
      trail: [{ dx: 0, dy: 0, t: performance.now() }],
    };
    setZoom(false);
    setPulling(true);
    if (stage === "play" && g.left[turn] > 1) fx("hand", { k: kit });
  }
  function launch() {
    if (!may || !held.current) return;
    const now = performance.now(),
      point = settled(held.current.trail, now),
      r = reading(now, point);
    if (r && !held.current.keys) pulls.current[memo] = { dx: point.dx, dy: point.dy };
    letGo();
    if (!r) return;
    setHint(false);
    send({ action: "throw", aim: release(r.aim, kit, style) });
  }
  function down(e) {
    if (!may || pulling || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab({ x: e.clientX, y: e.clientY });
  }
  function move(e) {
    const h = held.current;
    if (!h || h.keys) return;
    h.trail.push({ dx: e.clientX - h.from.x, dy: e.clientY - h.from.y, t: performance.now() });
    if (h.trail.length > 60) h.trail.shift();
  }
  function up() {
    if (held.current && !held.current.keys) launch();
  }
  useEffect(() => {
    function key(e) {
      if (blocked || panel) {
        if (e.key === "Escape") setPanel("");
        return;
      }
      if (e.key === "Escape") {
        if (pulling) letGo();
        else setPanel("menu");
        return;
      }
      if (e.key.toLowerCase() === "z" && active && !pulling) {
        setZoom(!zoom);
        return;
      }
      if (!may || document.activeElement?.tagName === "INPUT") return;
      if (!pulling && ["1", "2", "3"].includes(e.key) && stage === "play")
        setType(Number(e.key) - 1);
      // Arrows pull back and turn, space throws.
      const h = held.current;
      if (e.code === "Space") {
        if (document.activeElement?.tagName === "BUTTON" && !h) return;
        e.preventDefault();
        if (e.repeat) return;
        if (h?.keys) launch();
        else if (!h) grab({ x: innerWidth / 2, y: innerHeight * 0.6 }, pullFor(defaultAim(g, shooting)));
        return;
      }
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        if (!h) grab({ x: innerWidth / 2, y: innerHeight * 0.6 }, pullFor(defaultAim(g, shooting)));
        const { keys } = held.current ?? {};
        if (!keys) return;
        const fine = e.shiftKey ? 0.2 : 1;
        keys.turn += 0.006 * fine * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
        keys.power = clamp(
          keys.power + 0.008 * fine * ((e.key === "ArrowUp") - (e.key === "ArrowDown")),
          0,
          1,
        );
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  const actor = flying ? g.last.actor : turn;
  const lastPlayer = g.last && g.players[g.last.actor];
  return (
    <div className="board">
      <div ref={back} className="vista"></div>
      <canvas className="scene" ref={cvs} />
      <canvas
        className={"hud " + (may ? "drag" : "")}
        ref={hud}
        aria-label="Boulodrome en 3D. Tire en arrière et relâche pour lancer. Au clavier : flèches pour viser, espace pour lancer, Z pour zoomer."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={letGo}
      />
      <div className="matchbar">
        <img className="mini" src="/logo.webp" alt="Pastaga Club" />
        <Score g={g} mine={mine} />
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
            onClick={() => setPanel("menu")}
            aria-label={
              "Menu de la partie" + (update ? ", nouvelle version du jeu" : "")
            }
          >
            <Menu />
          </button>
        </div>
      </div>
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
      {!stopped && (
        <div className={"turnbar t" + (actor % 2)}>
          <button
            className="player"
            aria-label="Voir l’ordre de jeu"
            disabled={!active || pulling}
            onClick={() => setPanel("turn")}
          >
            <span className="chip" />
            <b>{name}</b>
            {active && !pulling && <ChevronDown size={17} />}
            <span className="playerkit">
              {(flying ? g.last.k : kit) === 3
                ? "Cochonnet"
                : kits[g.players[actor].kit].role +
                  " · " +
                  kits[g.players[actor].kit].gram +
                  " g"}
            </span>
          </button>
          {active && (
            <span className="activeinfo">
              {mine < 0
                ? teams[turn % 2]
                : canPlay
                  ? local
                    ? "À toi de jouer"
                    : "Ton tour"
                  : turn % 2 === mine
                    ? "Ton équipe"
                    : "Adversaire"}
              {!local && !player.bot && (
                <b className={secs < 11 ? "low" : ""}>
                  {" "}
                  · {Math.min(60, secs)} s
                </b>
              )}
            </span>
          )}
        </div>
      )}
      {active && (
        <div className="side">
          <button
            className="round"
            aria-label={zoom ? "Vue du cercle" : "Zoomer sur le jeu"}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          {!!rank.length && (
            <button
              className="round"
              aria-label="Mesurer les boules"
              onClick={() => setPanel("measure")}
            >
              <Ruler />
            </button>
          )}
        </div>
      )}
      {active && p.team >= 0 && (
        <button
          className={"leading t" + p.team}
          onClick={() => setPanel("measure")}
        >
          <span className="chip" />
          <span>
            {teams[p.team]} <i>ont le point</i> · {fmtGap(rank[0].d)}
          </span>
          <span className="pluspt">+{p.n}</span>
        </button>
      )}
      {active && !canPlay && (
        <div className="watch">
          <span>
            {player.name}{" "}
            {room.away?.[turn]
              ? "est absent, l’ordi va jouer"
              : stage === "jack"
                ? "lance le cochonnet"
                : "prépare son coup"}
            …
          </span>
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
      {anim && (
        <div className="watch flight">
          {flying.k === 3
            ? "Envoie le bouchon !"
            : flying.aim.style === 2
              ? "Au fer !"
              : flying.aim.style === 1
                ? "En portée !"
                : "Ça roule…"}
        </div>
      )}
      <div className="shoutzone" aria-live="polite">
        {shout && !stopped && (
          <div key={shout.id} className={"shout t" + shout.team}>
            <b>{calls[shout.call][0]}</b>
            <span>{calls[shout.call][1]}</span>
          </div>
        )}
      </div>
      {canPlay && (
        <div className={"controls t" + (turn % 2) + (pulling ? " pulling" : "")}>
          {pulling ? (
            <span className="tips" ref={effort} />
          ) : (
            hint && (
              <span className="tips">
                <Hand size={17} />
                Tire en arrière, puis relâche
              </span>
            )
          )}
          {stage === "play" && !pulling && (
            <div className="throws" role="group" aria-label="On pointe ou on tire ?">
              {["On pointe", "En portée", "On tire"].map(
                (name, i) =>
                  (i < 2 || target) && (
                    <button
                      key={i}
                      type="button"
                      disabled={!may}
                      aria-pressed={style === i}
                      className={style === i ? "chosen" : ""}
                      onClick={() => setType(i)}
                    >
                      <StyleIcon i={i} />
                      {name}
                      <small>
                        {caller(g, i === 2) === turn
                          ? ease[unease(kit, i)]
                          : g.players[caller(g, i === 2)].name}
                      </small>
                    </button>
                  ),
              )}
            </div>
          )}
        </div>
      )}
      {stopped && (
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
                ? teams[g.lead] + " gagnent !"
                : g.result.team < 0
                  ? "Mène nulle"
                  : teams[g.lead] +
                    " marquent " +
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
                  {teams[t]}
                  <b>{g.score[t]}</b>
                  {t === mine && <em className="mine">Ton équipe</em>}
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
                {teams[g.lead]} ouvrent la prochaine mène.
              </p>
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
      {panel === "measure" && <Measure g={g} close={() => setPanel("")} />}
      {panel === "turn" && (
        <LineupPopup
          g={g}
          shoot={shooting}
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
              {local ? "Même écran" : "Salon " + room.code}
            </div>
            <h2>{g.size === 2 ? "Doublette" : "Triplette"}</h2>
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
              <BookOpen /> Règles du jeu
            </button>
            <button className="link" onClick={toggle}>
              {sound ? <Volume2 /> : <VolumeX />}
              {sound ? "Couper le son" : "Activer le son"}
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
              <LogOut /> Quitter la partie
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

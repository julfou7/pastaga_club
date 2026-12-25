"use client";
// Screens of the child mode, for someone who cannot read: pictures and colors, and one button that moves, the
// right one. Rules: lib/kid.mjs. Styles: kid.css.
import { useEffect, useRef, useState } from "react";
import { Check, House, Lock, Repeat2, Trophy, Volume2, VolumeX } from "lucide-react";
import { boulesOf, goalOf, jack, points, remaining, sideName } from "../lib/game.mjs";
import { kidMaps } from "../lib/kid.mjs";
import { maps } from "../lib/maps.mjs";
import { fetchScenery } from "../lib/fetch-scenery.js";

const Drawing = ({ children, box = "0 0 100 100", className }) => (
  <svg viewBox={box} className={className} aria-hidden="true" stroke="#071c43" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);
const Eyes = ({ y = 58 }) => <path d={`M38 ${y}v5M62 ${y}v5`} strokeWidth="7" />;
// Who plays: the child, the grown-up or the computer.
const faces = {
  kid: (
    <Drawing>
      <circle cx="50" cy="57" r="33" fill="#f8c79b" />
      <path d="M17 49C17 24 34 13 51 13S84 25 84 46L17 49Z" fill="#2f9bf0" />
      <path d="M52 44H88Q98 46 95 55H60Z" fill="#1571c4" />
      <Eyes y={62} />
      <path d="M38 75Q50 86 62 75" fill="none" />
    </Drawing>
  ),
  adult: (
    <Drawing>
      <circle cx="50" cy="55" r="33" fill="#eeb58a" />
      <path d="M17 54Q14 20 50 18T83 54Q74 42 66 36Q46 44 26 40Z" fill="#6b4630" />
      <Eyes y={52} />
      <path d="M28 73Q38 61 50 69Q62 61 72 73Q60 79 50 73Q40 79 28 73Z" fill="#6b4630" />
    </Drawing>
  ),
  bot: (
    <Drawing>
      <path d="M50 26V12" />
      <circle cx="50" cy="10" r="6" fill="#ffca1c" />
      <rect x="16" y="27" width="68" height="58" rx="17" fill="#d5e3ee" />
      <circle cx="36" cy="52" r="8" fill="#ffca1c" />
      <circle cx="64" cy="52" r="8" fill="#ffca1c" />
      <path d="M36 71H64" />
    </Drawing>
  ),
};
const faceOf = (p) => (p.kid ? faces.kid : p.bot ? faces.bot : faces.adult);
const Jack = ({ x, y, r = 8 }) => <circle cx={x} cy={y} r={r} fill="#e23a2c" />;
// What the next throw does.
const acts = {
  jack: (
    <Drawing box="0 0 120 80">
      <path d="M12 66H108" opacity=".4" />
      <path d="M22 50Q50 2 84 42" fill="none" strokeDasharray="2 11" />
      <Jack x="88" y="54" r="11" />
    </Drawing>
  ),
  point: (
    <Drawing box="0 0 120 80">
      <path d="M12 66H108" opacity=".4" />
      <path d="M40 42Q58 26 74 46" fill="none" strokeDasharray="2 10" />
      <circle cx="25" cy="48" r="16" fill="#2f9bf0" />
      <Jack x="95" y="56" r="9" />
    </Drawing>
  ),
  shoot: (
    <Drawing box="0 0 120 80">
      <path d="M12 66H108" opacity=".4" />
      <circle cx="25" cy="48" r="16" fill="#2f9bf0" />
      <path d="M48 48H56M63 24L58 14M80 18V8M97 24L103 15" />
      <circle cx="80" cy="48" r="16" fill="#ff7a45" />
      <path d="M102 48H114" />
    </Drawing>
  ),
  stop: (
    <Drawing box="0 0 120 80">
      <path d="M41 45V24a6 6 0 0 1 12 0V17a6 6 0 0 1 12 0v5a6 6 0 0 1 12 0v9a6 6 0 0 1 12 0V50Q89 73 65 73Q50 73 43 62L31 47q-3-6 3-8t7 6Z" fill="#fff6dd" />
      <path d="M53 24V38M65 22V38M77 31V40" />
    </Drawing>
  ),
};
const Star = ({ on }) => (
  <Drawing className={"kidstar" + (on ? " on" : "")}>
    <path d="M50 8L62 37L94 39L69 59L78 91L50 73L22 91L31 59L6 39L38 37Z" fill={on ? "#ffca1c" : "#fff6dd66"} />
  </Drawing>
);
const Arrow = () => (
  <Drawing>
    <path d="M14 38H50V17L88 50L50 83V62H14Z" fill="#fff6dd" />
  </Drawing>
);
// A parent holds it, a child who taps everywhere does not. `held`: ms.
const held = 2000;
function HoldButton({ done }) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!down) return;
    const t = setTimeout(done, held);
    return () => clearTimeout(t);
  }, [down]);
  const key = (on) => (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) setDown(on);
  };
  return (
    <button
      type="button"
      className={"kidhold" + (down ? " down" : "")}
      style={{ "--held": held + "ms" }}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={() => setDown(false)}
      onKeyDown={key(true)}
      onKeyUp={key(false)}
    >
      <Lock />
      <span>Parents : appuyez 2 secondes pour sortir</span>
    </button>
  );
}
const Sound = ({ on, toggle }) => (
  <button type="button" className="round kidround" aria-label={on ? "Couper le son" : "Activer le son"} onClick={toggle}>
    {on ? <Volume2 /> : <VolumeX />}
  </button>
);
// Everything to choose before a game, on one screen, by pictures. A choice is already made.
export function KidHome({ adult, setAdult, map, setMap, play, leave, sound, toggle }) {
  useEffect(() => {
    fetchScenery(map);
  }, [map]);
  return (
    <main className="kidhome">
      <div className="kidtop">
        <HoldButton done={leave} />
        <Sound on={sound} toggle={toggle} />
      </div>
      <h1>Mode enfant</h1>
      <div className="kidrivals" role="group" aria-label="Contre qui ?">
        {[false, true].map((grown) => (
          <button key={String(grown)} type="button" className="kidpick" aria-pressed={adult === grown} onClick={() => setAdult(grown)}>
            <span>
              {faces.kid}
              {grown ? faces.adult : faces.bot}
            </span>
            <b>{grown ? "Avec un parent" : "Tout seul"}</b>
            {adult === grown && <Check className="kidcheck" />}
          </button>
        ))}
      </div>
      <div className="kidplaces" role="group" aria-label="Le terrain">
        {kidMaps.map((id) => (
          <button key={id} type="button" className="kidpick place" aria-pressed={map === id} onClick={() => setMap(id)}>
            <i style={{ backgroundImage: `url(/terrain-${id}.webp)` }} />
            <b>{maps[id].name}</b>
            {map === id && <Check className="kidcheck" />}
          </button>
        ))}
      </div>
      <button type="button" className="kidgo" aria-label="Jouer" onClick={play}>
        <Arrow />
      </button>
    </main>
  );
}
// `up`: the side that plays, or -1. `score`: waits for the boules.
export function KidScore({ g, score, up, rolling, sound, toggle, exit }) {
  const holder = !rolling && jack(g) ? points(g).team : -1;
  return (
    <div className="kidscore">
      {[0, 1].map((t) => (
        <div
          key={t}
          className={"kidside t" + t + (up === t ? " up" : "")}
          role="group"
          aria-current={up === t || undefined}
          aria-label={`${sideName(g, t)} : ${score[t]} sur ${goalOf(g.goal)}, ${remaining(g, t)} boules à jouer${holder === t ? ", a le point" : ""}`}
        >
          <span className="kidface">
            {faceOf(g.players[t])}
            {holder === t && (
              <Drawing className="kidheld">
                <path d="M50 8L62 37L94 39L69 59L78 91L50 73L22 91L31 59L6 39L38 37Z" fill="#ffca1c" strokeWidth="7" />
                <Jack x="50" y="54" r="13" />
              </Drawing>
            )}
          </span>
          <span className="kidcount">
            <span className="kidstars">
              {Array.from({ length: goalOf(g.goal) }, (_, i) => (
                <Star key={i} on={i < score[t]} />
              ))}
            </span>
            <span className="kidpips">
              {Array.from({ length: boulesOf(g) }, (_, i) => (
                <i key={i} className={remaining(g, t) > i ? "ready" : ""} />
              ))}
            </span>
          </span>
        </div>
      ))}
      <div className="kidtools">
        <Sound on={sound} toggle={toggle} />
        <button type="button" className="round kidround" aria-label="Quitter la partie" onClick={exit}>
          <House />
        </button>
      </div>
    </div>
  );
}
const zone = ([lo, hi]) => ({ left: 50 * (1 + lo) + "%", width: 50 * (hi - lo) + "%" });
function KidGauge({ pin, green, at }) {
  return (
    <div className="gauge kidgauge">
      <div className="perfect" style={zone(green)} />
      {at === undefined ? (
        <div ref={pin} className="sweep">
          <div className="needle" />
        </div>
      ) : (
        <div className="needle" style={{ left: 50 * (1 + at) + "%" }} />
      )}
    </div>
  );
}
// The last throw, with the needle where the child stopped it.
export function KidStroke({ error, green }) {
  const good = error >= green[0] && error <= green[1];
  return (
    <div className={"controls kidcontrols kept" + (good ? " good" : "")} role="status" aria-label={good ? "Dans le vert" : error < green[0] ? "Trop faible" : "Trop fort"}>
      {good && <Star on />}
      <KidGauge green={green} at={error} />
    </div>
  );
}
// One big button in color, always the right one. `other`: changes the throw, when there is a choice.
// `button`: what makes a gesture of it, from the board.
export function KidControls({ step, shooting, running, green, pin, other, button }) {
  const act = running ? "stop" : step === "jack" ? "jack" : shooting ? "shoot" : "point";
  return (
    <div className="controls kidcontrols">
      {step !== "jack" && <KidGauge pin={pin} green={green} />}
      <div className="kidrow">
        <button {...button} className={"kidgo act " + act}>
          {acts[act]}
        </button>
        {other && !running && (
          <button type="button" className="kidother" aria-label={shooting ? "Plutôt viser le cochonnet" : "Plutôt chasser une boule"} onClick={other}>
            <Repeat2 />
            {acts[shooting ? "point" : "shoot"]}
          </button>
        )}
      </div>
    </div>
  );
}
// Tells who takes the tablet. A touch starts their turn.
export function KidPass({ player, team, done }) {
  return (
    <button type="button" className={"kidpass t" + team} autoFocus onClick={done}>
      <span className="kidbig">{faceOf(player)}</span>
      <b>{player.kid ? "À l’enfant de jouer" : "Au parent de jouer"}</b>
      <span className="kidgo">
        <Arrow />
      </span>
    </button>
  );
}
// End of a mène, or of the game.
export function KidEnd({ g, busy, next, again, exit }) {
  const won = g.phase === "won",
    { team, n } = g.result,
    seen = won ? g.lead : team;
  return (
    <div className={"kidend" + (seen < 0 ? "" : " t" + seen) + (won ? " won" : "")} role="dialog" aria-label={won ? "Partie terminée" : "Fin de la mène"}>
      <div className="kidwho">
        {(seen < 0 ? [0, 1] : [seen]).map((t) => (
          <span key={t} className="kidbig">{faceOf(g.players[t])}</span>
        ))}
        {won ? <Trophy className="kidcup" /> : (
          <span className="kidstars">
            {Array.from({ length: n }, (_, i) => <Star key={i} on />)}
          </span>
        )}
      </div>
      <b className="kidsay">
        {won ? sideName(g, g.lead) + " gagne !" : team < 0 ? "Personne ne marque" : `${sideName(g, team)} marque ${n}`}
      </b>
      <div className="kidrow">
        <button type="button" className="kidgo" disabled={busy} aria-label={won ? "Rejouer" : "Continuer"} onClick={won ? again : next}>
          <Arrow />
        </button>
        {won && (
          <button type="button" className="kidother" aria-label="Retour à l’accueil" onClick={exit}>
            <House />
          </button>
        )}
      </div>
    </div>
  );
}
export function KidExit({ stay, leave }) {
  const first = useRef();
  useEffect(() => {
    first.current.focus();
    const key = (e) => e.key === "Escape" && (e.preventDefault(), stay());
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="veil">
      <section role="dialog" aria-modal="true" aria-label="Quitter la partie ?" className="kidend exit">
        <div className="kidrow">
          <button ref={first} type="button" className="kidgo" aria-label="Continuer la partie" onClick={stay}>
            <Arrow />
          </button>
          <button type="button" className="kidother" aria-label="Quitter la partie" onClick={leave}>
            <House />
          </button>
        </div>
      </section>
    </div>
  );
}

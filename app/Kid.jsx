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
// Every character is a boule, like those of the Fanny (lib/fanny.mjs), in the color of its side.
const Head = ({ id, light, dark, children }) => (
  <Drawing>
    <defs>
      <radialGradient id={"kid-" + id} cx=".36" cy=".3" r=".85">
        <stop offset="0" stopColor={light} />
        <stop offset="1" stopColor={dark} />
      </radialGradient>
    </defs>
    <circle cx="50" cy="56" r="39" fill={`url(#kid-${id})`} />
    <path d="M15 73Q50 92 85 73M22 83Q50 98 78 83" fill="none" strokeWidth="2.5" opacity=".45" />
    {children}
  </Drawing>
);
const Eye = ({ x }) => (
  <>
    <ellipse cx={x} cy="55" rx="8" ry="10" fill="#fff" strokeWidth="4" />
    <circle cx={x + 1.5} cy="57" r="3.4" fill="#071c43" stroke="none" />
    <circle cx={x + 3} cy="54.5" r="1.5" fill="#fff" stroke="none" />
  </>
);
// Who plays: the child in a cap, the grown-up with the glasses and the moustache of the sun of the logo, the computer.
const faces = {
  kid: (
    <Head id="blue" light="#5cbcff" dark="#0067c4">
      <circle cx="24" cy="69" r="6" fill="#ff8fa0" stroke="none" />
      <circle cx="76" cy="69" r="6" fill="#ff8fa0" stroke="none" />
      <Eye x={37} />
      <Eye x={62} />
      <path d="M36 70Q50 75 64 70Q62 84 50 84Q38 84 36 70Z" fill="#7a1238" strokeWidth="4" />
      <path d="M13 43C15 19 32 8 50 8S85 19 87 43Q50 31 13 43Z" fill="#ffca1c" />
      <path d="M50 8V35M31 13Q27 24 27 38M69 13Q73 24 73 38" fill="none" strokeWidth="2.5" opacity=".5" />
      <path d="M22 41Q50 25 78 41Q86 47 82 50Q50 37 18 50Q14 47 22 41Z" fill="#f05e27" strokeWidth="4" />
      <circle cx="50" cy="8" r="4" fill="#f05e27" strokeWidth="3.5" />
    </Head>
  ),
  adult: (
    <Head id="coral" light="#ff9a68" dark="#d8420f">
      <path d="M17 47H83L80 59Q77 66 66 65Q56 64 54 53H46Q44 64 34 65Q23 66 20 59Z" fill="#071c43" strokeWidth="3" />
      <path d="M28 59L36 50M61 59L69 50" stroke="#fff" strokeWidth="4" />
      <path d="M50 70C42 63 32 66 28 74C24 80 17 78 16 73C16 87 40 92 50 78C60 92 84 87 84 73C83 78 76 80 72 74C68 66 58 63 50 70Z" fill="#071c43" strokeWidth="2" />
      <path d="M4 41Q50 23 96 41Q93 49 50 41Q7 49 4 41Z" fill="#fff6dd" />
      <path d="M22 35C23 16 35 9 50 9S77 16 78 35Q50 27 22 35Z" fill="#fff6dd" />
      <path d="M22 35Q50 26 78 35L77 27Q50 18 23 27Z" fill="#0b6fc0" strokeWidth="3.5" />
    </Head>
  ),
  bot: (
    <Head id="steel" light="#fbfdff" dark="#75839a">
      <path d="M50 18V8" />
      <circle cx="50" cy="8" r="6" fill="#f05e27" strokeWidth="4" />
      <rect x="18" y="41" width="64" height="25" rx="12.5" fill="#071c43" />
      <circle cx="36" cy="53.5" r="6.5" fill="#ffca1c" stroke="none" />
      <circle cx="64" cy="53.5" r="6.5" fill="#ffca1c" stroke="none" />
      <path d="M17 77Q50 93 83 77" fill="none" stroke="#f05e27" strokeWidth="7" />
      <path d="M40 75H60" />
    </Head>
  ),
};
export const KidFace = () => faces.kid;
const faceOf = (p) => (p.kid ? faces.kid : p.bot ? faces.bot : faces.adult);
const Jack = ({ x, y, r = 8 }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#e23a2c" strokeWidth="4" />
    <circle cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.22} fill="#fff" stroke="none" />
  </>
);
// The real boule of the child, or of the other side.
const Ball = ({ x, y, r = 18, other = "" }) => (
  <>
    <image href={`/boules/plage-1${other && "-1"}.webp`} x={x - r} y={y - r} width={2 * r} height={2 * r} />
    <circle cx={x} cy={y} r={r} fill="none" strokeWidth="4" />
  </>
);
// What the next throw does.
const acts = {
  jack: (
    <Drawing box="0 0 120 72">
      <path d="M26 52Q54 -8 84 36" fill="none" strokeDasharray="1 10" />
      <Jack x="91" y="52" r="13" />
    </Drawing>
  ),
  point: (
    <Drawing box="0 0 120 72">
      <path d="M50 34Q66 14 82 40" fill="none" strokeDasharray="1 9" />
      <Ball x={26} y={42} r={22} />
      <Jack x="99" y="53" r="11" />
    </Drawing>
  ),
  shoot: (
    <Drawing box="0 0 120 72">
      <Ball x={24} y={44} r={20} />
      <path d="M51 44H57M65 17L59 7M82 12V2M99 17L105 7" />
      <Ball x={83} y={44} r={20} other />
      <path d="M110 44H116" />
    </Drawing>
  ),
  stop: (
    <Drawing box="0 0 120 72">
      <path d="M41 41V20a6 6 0 0 1 12 0V13a6 6 0 0 1 12 0v5a6 6 0 0 1 12 0v9a6 6 0 0 1 12 0V46Q89 69 65 69Q50 69 43 58L31 43q-3-6 3-8t7 6Z" fill="#fff6dd" />
      <path d="M53 20V34M65 18V34M77 27V36" />
    </Drawing>
  ),
};
const Star = ({ on }) => (
  <Drawing className={"kidstar" + (on ? " on" : "")}>
    <path d="M50 8L62 37L94 39L69 59L78 91L50 73L22 91L31 59L6 39L38 37Z" fill={on ? "#ffca1c" : "#fff6dd4d"} />
  </Drawing>
);
const Arrow = () => (
  <Drawing>
    <path d="M10 37H48V14L92 50L48 86V63H10Z" fill="#fff6dd" />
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
      <img className="kidlogo" src="/logo.webp" alt="Pastaga Club" />
      <div className="kidcard">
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
        <button type="button" className="kidgo" onClick={play}>
          <Arrow />
          <b>Jouer</b>
        </button>
      </div>
    </main>
  );
}
// `up`: the side that plays, or -1. `score`: waits for the boules.
export function KidScore({ g, score, up, rolling, sound, toggle, exit }) {
  const holder = !rolling && jack(g) ? points(g).team : -1;
  return (
    <div className="kidscore">
      <div className={"kidboard" + (up < 0 ? "" : " live")}>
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
            <strong>{score[t]}</strong>
          </div>
        ))}
      </div>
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
      <div className="console kidconsole">
        <KidGauge green={green} at={error} />
      </div>
    </div>
  );
}
// One big button in color, always the right one. `other`: changes the throw, when there is a choice.
// `button`: what makes a gesture of it, from the board.
export function KidControls({ step, shooting, running, green, pin, other, button }) {
  const act = running ? "stop" : step === "jack" ? "jack" : shooting ? "shoot" : "point";
  return (
    <div className="controls kidcontrols">
      <div className="console kidconsole">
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
    </div>
  );
}
// Tells who takes the tablet. A touch starts their turn.
export function KidPass({ player, team, done }) {
  return (
    <button type="button" className={"kidpass t" + team} autoFocus onClick={done}>
      <span className="kidcard">
        <span className="kidbig">{faceOf(player)}</span>
        <b>{player.kid ? "À l’enfant de jouer" : "Au parent de jouer"}</b>
        <span className="kidgo">
          <Arrow />
        </span>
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

"use client";
// Screens of the child mode, for someone who begins to read: pictures with one word, and one button that moves, the
// right one. Rules: lib/kid.mjs. Styles: kid.css.
import { Fragment, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, Check, Dices, House, Lock, RotateCcw, Trophy, Volume2, VolumeX, Wifi, WifiOff } from "lucide-react";
import { boulesOf, goalOf, isDuel, jack, points, remaining, sideName, standingShown } from "../lib/game.mjs";
import { kidMaps } from "../lib/kid.mjs";
import { anyMap, maps } from "../lib/maps.mjs";
import { signs } from "../lib/home.mjs";
import { answerOf, isRefused, waitedFor } from "../lib/rematch.mjs";
import { isKeen, lateFor } from "../lib/pause.mjs";
import { fetchScenery } from "../lib/fetch-scenery.js";
import { useGoOn } from "./Mene";
import { useBack } from "./useBack";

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
export const KidFaces = ({ who }) => (
  <span className="kidfaces">
    {who.map((id) => (
      <span key={id}>{faces[id]}</span>
    ))}
  </span>
);
// Who left after the game keeps their face on its result (`gone`).
export const faceOf = (p) => faces[p.gone] ?? (p.kid ? faces.kid : p.bot ? faces.bot : faces.adult);
// The same faces as pictures by seat, for the terrain, which is drawn on a canvas. Null until they are ready.
export function useKidCast(g, on) {
  const [cast, setCast] = useState(null),
    who = on ? g.players.map((p) => (p ? (p.gone ?? (p.kid ? "kid" : p.bot ? "bot" : "adult")) : "")).join() : "";
  useEffect(() => {
    if (!who) return;
    let gone = false;
    const drawn = {},
      box = document.createElement("div"),
      root = createRoot(box);
    // Drawn aside once: the page and the terrain then share one drawing of each face.
    root.render(<Faces done={() => {
      for (const svg of box.children) {
        svg.setAttribute("width", 160);
        svg.setAttribute("height", 160);
        const picture = new Image();
        picture.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        drawn[Object.keys(faces)[Object.keys(drawn).length]] = picture;
      }
      Promise.all(Object.values(drawn).map((one) => one.decode()))
        .then(() => gone || setCast(who.split(",").map((id) => drawn[id])))
        .catch(() => {});
    }} />);
    return () => {
      gone = true;
      setTimeout(() => root.unmount());
    };
  }, [who]);
  return cast;
}
function Faces({ done }) {
  useEffect(done, []);
  return Object.entries(faces).map(([id, face]) => <Fragment key={id}>{face}</Fragment>);
}
const Jack = ({ x, y, r = 8 }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#e23a2c" strokeWidth="4" />
    <circle cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.22} fill="#fff" stroke="none" />
  </>
);
// The real boule of the child, or of the other side.
const Ball = ({ x, y, r = 18, other = false }) => (
  <>
    <image href={`/boules/plage-1${other ? "-1" : ""}.webp`} x={x - r} y={y - r} width={2 * r} height={2 * r} />
    <circle cx={x} cy={y} r={r} fill="none" strokeWidth="4" />
  </>
);
// What the next throw does.
// `team`: the side of the child, for the color of the boules.
const actsOf = (team) => ({
  jack: (
    <Drawing box="0 0 120 72">
      <path d="M26 52Q54 -8 84 36" fill="none" strokeDasharray="1 10" />
      <Jack x="91" y="52" r="13" />
    </Drawing>
  ),
  point: (
    <Drawing box="0 0 120 72">
      <path d="M50 34Q66 14 82 40" fill="none" strokeDasharray="1 9" />
      <Ball x={26} y={42} r={22} other={!!team} />
      <Jack x="99" y="53" r="11" />
    </Drawing>
  ),
  shoot: (
    <Drawing box="0 0 120 72">
      <Ball x={24} y={44} r={20} other={!!team} />
      <path d="M51 44H57M65 17L59 7M82 12V2M99 17L105 7" />
      <Ball x={83} y={44} r={20} other={!team} />
      <path d="M110 44H116" />
    </Drawing>
  ),
  stop: (
    <Drawing box="0 0 120 72">
      <path d="M41 41V20a6 6 0 0 1 12 0V13a6 6 0 0 1 12 0v5a6 6 0 0 1 12 0v9a6 6 0 0 1 12 0V46Q89 69 65 69Q50 69 43 58L31 43q-3-6 3-8t7 6Z" fill="#fff6dd" />
      <path d="M53 20V34M65 18V34M77 27V36" />
    </Drawing>
  ),
});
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
// Drawings that two devices compare (lib/home.mjs): each has its own shape and its own color.
const signNames = {
  sun: "Le soleil", boat: "Le bateau", star: "L’étoile", fish: "Le poisson", tree: "Le sapin",
  house: "La maison", ice: "La glace", heart: "Le cœur", flower: "La fleur",
};
const petals = [0, 60, 120, 180, 240, 300];
const pictures = {
  sun: (
    <Drawing>
      <path d="M50 6V18M50 82V94M6 50H18M82 50H94M19 19L27 27M73 73L81 81M81 19L73 27M27 73L19 81" strokeWidth="8" />
      <circle cx="50" cy="50" r="23" fill="#ff9a1c" />
    </Drawing>
  ),
  boat: (
    <Drawing>
      <path d="M52 8V68" />
      <path d="M46 14V58H14ZM58 22V58H84Z" fill="#fff" />
      <path d="M8 68H92L78 90H22Z" fill="#0b6fc0" />
    </Drawing>
  ),
  star: (
    <Drawing>
      <path d="M50 8L62 37L94 39L69 59L78 91L50 73L22 91L31 59L6 39L38 37Z" fill="#ffe14a" />
    </Drawing>
  ),
  fish: (
    <Drawing>
      <path d="M68 50L94 28V72Z" fill="#e0562a" />
      <path d="M6 50Q36 14 74 50Q36 86 6 50Z" fill="#ff8a4a" />
      <circle cx="26" cy="46" r="4" fill="#071c43" stroke="none" />
      <path d="M44 34Q54 50 44 66" fill="none" />
    </Drawing>
  ),
  tree: (
    <Drawing>
      <path d="M43 78H57V94H43Z" fill="#9a5b2c" />
      <path d="M50 6L72 36H62L82 62H70L88 80H12L30 62H18L38 36H28Z" fill="#3fae5a" />
    </Drawing>
  ),
  house: (
    <Drawing>
      <path d="M20 46H80V92H20Z" fill="#fff6dd" />
      <path d="M6 50L50 10L94 50Z" fill="#d23b2c" />
      <path d="M42 92V66H58V92Z" fill="#0b6fc0" />
    </Drawing>
  ),
  ice: (
    <Drawing>
      <path d="M28 50H72L50 94Z" fill="#e0a45a" />
      <path d="M24 50A26 26 0 1 1 76 50Q63 60 50 50Q37 60 24 50Z" fill="#c9a2ff" />
      <circle cx="50" cy="15" r="7" fill="#e23a2c" />
    </Drawing>
  ),
  heart: (
    <Drawing>
      <path d="M50 90C8 58 4 40 10 26C18 8 42 10 50 30C58 10 82 8 90 26C96 40 92 58 50 90Z" fill="#ff5d8f" />
    </Drawing>
  ),
  flower: (
    <Drawing>
      {petals.map((a) => <circle key={a} cx="50" cy="24" r="17" fill="#5cbcff" transform={`rotate(${a} 50 50)`} />)}
      <circle cx="50" cy="50" r="15" fill="#fff" />
    </Drawing>
  ),
};
// What to choose in a first look: against whom, and on how many screens.
const Device = ({ x, wide, children }) => (
  <svg x={x} viewBox="0 0 100 100" width="100" height="100">
    <rect x={wide ? 4 : 20} y={wide ? 14 : 4} width={wide ? 92 : 60} height={wide ? 66 : 92} rx="10" fill="#fff6dd" />
    {wide && <path d="M30 93H70M50 80V93" />}
    <svg x={wide ? 24 : 26} y={wide ? 20 : 26} width={wide ? 52 : 48} height={wide ? 52 : 48}>{children}</svg>
  </svg>
);
const rivals = [
  ["adult", "Un écran", <>{faces.kid}{faces.adult}</>],
  ["far", "Deux écrans", (
    <Drawing key="far" box="0 0 210 100" className="kidfar">
      <Device x="0">{faces.kid}</Device>
      <Device x="110" wide>{faces.adult}</Device>
    </Drawing>
  )],
];
// A parent holds it, a child who taps everywhere does not. `held`: ms.
const held = 2000;
// On the home screen. A touch turns the child mode on, only a long press turns it off. `hint`: a touch was too short.
export function KidSwitch({ on, change, hint }) {
  const [down, setDown] = useState(false),
    off = useRef(false);
  useEffect(() => {
    if (!down) return;
    const t = setTimeout(() => {
      off.current = true;
      setDown(false);
      change(false);
    }, held);
    return () => clearTimeout(t);
  }, [down]);
  // The end of the long press also counts as a click, which must not turn the mode on again.
  const click = () => {
    if (off.current) off.current = false;
    else if (on) hint();
    else change(true);
  };
  const press = () => {
    off.current = false;
    if (on) setDown(true);
  };
  const key = (pressed) => (e) => {
    if (!on || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    if (!e.repeat) setDown(pressed);
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={on ? "Mode enfant. Parents : maintenez 2 secondes pour l’éteindre" : "Mode enfant"}
      className={"kidswitch" + (down ? " down" : "")}
      style={{ "--held": held + "ms" }}
      onClick={click}
      onPointerDown={press}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={() => setDown(false)}
      onKeyDown={key(true)}
      onKeyUp={key(false)}
    >
      <b>Enfant</b>
      <i>
        {faces.kid}
        {on && <Lock />}
      </i>
    </button>
  );
}
const Sound = ({ on, toggle }) => (
  <button type="button" className="round kidround" aria-label={on ? "Couper le son" : "Activer le son"} onClick={toggle}>
    {on ? <Volume2 /> : <VolumeX />}
  </button>
);
// Everything to choose before a game, on one screen, by pictures. A choice is already made.
// `rival`: "bot", "adult" or "far", on another device, where `seat` holds this one. `near`: a game that waits for
// this device on the same network. `missed`: the last try to play with the other device failed.
// `mode`: "solo" or "multi", chosen on the home screen.
export function KidHome({ mode, back, rival, setRival, seat, setSeat, near, join, missed, busy, map, setMap, play, sound, toggle }) {
  useBack(back);
  useEffect(() => {
    if (map !== anyMap) fetchScenery(map, true);
  }, [map]);
  const joining = rival === "far" && near;
  return (
    <main className="kidhome">
      <div className="kidtop">
        <button type="button" className="round kidround" aria-label="Retour" onClick={back}>
          <ArrowLeft />
        </button>
        <Sound on={sound} toggle={toggle} />
      </div>
      <img className="kidlogo" src="/logo.webp" alt="Pastaga Club" />
      <div className="kidcard">
        <h1>{mode === "solo" ? "Solo" : "Multi"}</h1>
        {mode === "solo" ? (
          <div className="kidrivals">
            <div className="kidpick still">
              <span>{faces.kid}</span>
            </div>
          </div>
        ) : (
        <div className="kidrivals" role="group" aria-label="Sur combien d’écrans ?">
          {rivals.map(([id, name, picture]) => (
            <button key={id} type="button" className={"kidpick" + (id === "far" && near && rival !== id ? " call" : "")} aria-pressed={rival === id} onClick={() => setRival(id)}>
              <span>{picture}</span>
              <b>{name}</b>
              {rival === id && <Check className="kidcheck" />}
            </button>
          ))}
        </div>
        )}
        {joining ? (
          <KidSigns who={near.kid} missed={missed} busy={busy} pick={join} />
        ) : (
        <>
        {rival === "far" && (
          <div className="kidrivals kidhere" role="group" aria-label="Qui joue sur cet appareil ?">
            {["kid", "adult"].map((id) => (
              <button key={id} type="button" className="kidpick" aria-pressed={seat === id} onClick={() => setSeat(id)}>
                <span>{faces[id]}</span>
                <b>{id === "kid" ? "L’enfant" : "Le parent"}</b>
                {seat === id && <Check className="kidcheck" />}
              </button>
            ))}
          </div>
        )}
        <div className="kidplaces" role="group" aria-label="Le terrain">
          {[anyMap, ...kidMaps].map((id) => (
            <button key={id} type="button" className="kidpick place" aria-pressed={map === id} onClick={() => setMap(id)}>
              {id === anyMap ? <i className="kiddice"><Dices /></i> : <i style={{ backgroundImage: `url(/terrain-${id}.webp)` }} />}
              <b>{id === anyMap ? "Au hasard" : maps[id].name}</b>
              {map === id && <Check className="kidcheck" />}
            </button>
          ))}
        </div>
        {rival === "far" && missed && (
          <p className="kidhelp" role="alert">
            <WifiOff /> Connexion impossible. Vérifiez le wifi, puis réessayez.
          </p>
        )}
        <button type="button" className="kidgo" disabled={busy} onClick={play}>
          <Arrow />
          <b>Jouer</b>
        </button>
        </>
        )}
      </div>
    </main>
  );
}
// The room of a usual game, for a child who joined it: who is there, and nothing to do but wait.
export function KidRoom({ g, away, leave, sound, toggle }) {
  return (
    <main className="kidhome">
      <div className="kidtop">
        <button type="button" className="round kidround" aria-label="Quitter le salon" onClick={leave}>
          <House />
        </button>
        <Sound on={sound} toggle={toggle} />
      </div>
      <div className="kidcard kidwait">
        <b className="kidsay">On attend le début</b>
        <div className="kidsides">
          {[0, 1].map((t) => (
            <div key={t} className={"kidcrew t" + t}>
              {g.players.map((p, i) => i % 2 === t && (p ? <span key={i} className={away?.[i] ? "away" : ""}>{faceOf(p)}</span> : <i key={i} />))}
            </div>
          ))}
        </div>
        <p className="kidhelp">
          <b>Parents :</b> {g.players[g.host]?.name} lance la partie. Le jeu aide l’enfant, sans chat ni commentateur.
        </p>
      </div>
    </main>
  );
}
// The other device already waits: the same drawing opens the door.
function KidSigns({ who, missed, busy, pick }) {
  return (
    <div className={"kidjoin" + (missed ? " missed" : "")} key={String(missed)}>
      <div className="kidsame">
        <span className="kidbig">{faces[who]}</span>
        <b>{missed ? "Regarde bien l’autre écran" : "Touche le même dessin que sur l’autre écran"}</b>
      </div>
      <div className="kidsigns" role="group" aria-label="Le dessin de l’autre écran">
        {signs.map((id) => (
          <button key={id} type="button" className="kidpick" disabled={busy} aria-label={signNames[id]} onClick={() => pick(id)}>
            {pictures[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
// Waiting for the other device. `other`: it waits as well, so one of the two goes back and joins.
export function KidWait({ g, sign, other, leave, sound, toggle }) {
  const here = g.players[0] ? "kid" : "adult",
    there = g.players[0] ? "adult" : "kid";
  return (
    <main className="kidhome">
      <div className="kidtop">
        <button type="button" className="round kidround" aria-label="Retour à l’accueil" onClick={leave}>
          <House />
        </button>
        <Sound on={sound} toggle={toggle} />
      </div>
      <div className="kidcard kidwait">
        <div className="kidpair">
          {faces[here]}
          <Wifi />
          <span>{faces[there]}</span>
        </div>
        <b className="kidsay">Sur l’autre appareil, touche ce dessin</b>
        <span className="kidsign" role="img" aria-label={signNames[sign]}>
          {pictures[sign]}
        </span>
        {other ? (
          <button type="button" className="kidgo" aria-label="Rejoindre l’autre appareil, qui attend aussi" onClick={leave}>
            <Arrow />
            {faces[there]}
          </button>
        ) : (
          <p className="kidhelp">
            <b>Parents :</b> sur l’autre appareil, allumez « Enfant », puis « Multi » et « Deux écrans ». Le dessin n’y est pas ? Mettez
            les deux appareils sur le même wifi, sans données mobiles ni VPN.
          </p>
        )}
      </div>
    </main>
  );
}
// `away`: by seat, who is cut off. `up`: the side that plays, or -1. `score`: waits for the boules.
// `actor`: the seat that plays. `secs`: the time left, only when it is short.
export function KidScore({ g, score, up, actor, secs, rolling, away, sound, toggle, exit }) {
  const now = standingShown(g, rolling),
    { team: holder, n } = jack(now) ? points(now) : { team: -1 };
  return (
    <div className="kidscore">
      <div className="kidpanel">
      <div className={"kidboard" + (up < 0 ? "" : " live")}>
        {[0, 1].map((t) => (
          <div
            key={t}
            className={"kidside t" + t + (up === t ? " up" : "")}
            role="group"
            aria-current={up === t || undefined}
            aria-label={`${sideName(g, t)} : ${score[t]} sur ${goalOf(g.goal)}, ${remaining(g, t)} boules à jouer${holder === t ? `, a le point, ${n} au sol` : ""}${away?.[t] ? ", déconnecté" : ""}`}
          >
            <span className={"kidface" + (isDuel(g) ? "" : " crew")}>
              {g.players.map(
                (p, i) =>
                  p && i % 2 === t && (
                    <span key={i} className={(actor === i || (isDuel(g) && up === t) ? "plays" : "") + (away?.[i] ? " away" : "")}>
                      {faceOf(p)}
                      {away?.[i] && <WifiOff className="kidoff" />}
                    </span>
                  ),
              )}
              {secs !== null && up === t && <em className="kidsecs">{secs}</em>}
            </span>
            <span className="kidcount">
              {/* Thirteen stars would not fit, nor stars beside a whole team: the number is enough. */}
              {goalOf(g.goal) < 13 && isDuel(g) && <span className="kidstars">
                {Array.from({ length: goalOf(g.goal) }, (_, i) => (
                  <Star key={i} on={i < score[t]} />
                ))}
              </span>}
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
      {/* The key plays its little jump again each time the point changes. */}
      {holder >= 0 && (
        <Drawing key={holder + "-" + n} className={"kidheld t" + holder}>
          <path d="M50 8L62 37L94 39L69 59L78 91L50 73L22 91L31 59L6 39L38 37Z" fill="#ffca1c" />
          <text x="48" y="67" textAnchor="middle" fill="#071c43" stroke="none">+{n}</text>
        </Drawing>
      )}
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
// The words of the usual game, so that the child finds them again there.
const steps = { line: "1 - Direction", force: "2 - Longueur" };
function KidGauge({ step, pin, green, at }) {
  return (
    <div className="kidmeter">
      <b>{steps[step]}</b>
      <div className={"gauge kidgauge" + (green ? "" : " waiting")}>
        {green && <div className="perfect" style={zone(green[step])} />}
        {at === undefined ? (
          <div ref={pin} className="sweep">
            <div className="needle" />
          </div>
        ) : (
          <div className="needle" style={{ left: 50 * (1 + at) + "%" }} />
        )}
      </div>
    </div>
  );
}
// The last throw, with both needles where the child stopped them.
export function KidStroke({ line, error, green }) {
  const isIn = (at, [lo, hi]) => at >= lo && at <= hi,
    good = isIn(line, green.line) && isIn(error, green.force),
    told = [
      isIn(line, green.line) ? "" : line < 0 ? "À gauche" : "À droite",
      isIn(error, green.force) ? "" : error < 0 ? "Trop court" : "Trop long",
    ].filter(Boolean);
  return (
    <div className={"controls kidcontrols kept" + (good ? " good" : "")} role="status" aria-label={told.join(", ") || "Dans le vert"}>
      {good && <Star on />}
      <div className="console kidconsole">
        <KidGauge step="line" green={green} at={line} />
        <KidGauge step="force" green={green} at={error} />
      </div>
    </div>
  );
}
// The choice of the throw, then one big button in color, always the right one.
// `running`: the gauge that moves, "line" or "force", or "". `idle`: the child has not aimed yet.
// `choose`: points or shoots, null when there is no boule to shoot. `button`: what makes a gesture of it, from the board.
export function KidControls({ team, step, shooting, running, idle, green, pin, choose, button }) {
  const acts = actsOf(team),
    act = running ? "stop" : step === "jack" ? "jack" : shooting ? "shoot" : "point";
  return (
    <div className="controls kidcontrols">
      <div className={"console kidconsole" + (choose ? " choice" : "")}>
        {choose && (
          <div className="kidacts" role="group" aria-label="Pointer ou tirer ?">
            {[false, true].map((shoot) => (
              <button key={String(shoot)} type="button" aria-pressed={shooting === shoot} disabled={button.disabled && !idle || !!running} onClick={() => choose(shoot)}>
                {acts[shoot ? "shoot" : "point"]}
                {shoot ? "Tirer" : "Pointer"}
              </button>
            ))}
          </div>
        )}
        {step !== "jack" && <KidGauge step={running || "line"} pin={pin} green={green} />}
        <div className="kidrow">
          <button {...button} className={"kidgo act " + act}>
            {acts[act]}
            <b>{running ? "Stop !" : step === "jack" ? "Poser" : idle ? "Vise" : choose ? "Lancer" : "Pointer"}</b>
          </button>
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
// How long a won game is celebrated before the buttons come, in ms: a child who still taps must not miss it.
const partyTime = 3500;
// A game against the computer on one screen: it speaks to the child.
const isSolo = (g, me) => !!g.kid && me < 0 && g.players[1].bot;
// Whether whoever looks at this screen has something to celebrate. The computer that wins gets no confetti.
export const isParty = (g, me = -1) => (g.kid ? !g.players[g.lead].bot : g.lead === me % 2);
const Rain = () => (
  <div className="kidrain" aria-hidden="true">
    {Array.from({ length: 44 }, (_, k) => (
      <i key={k} style={{ "--x": ((k * 37) % 100) + "%", "--late": ((k * 53) % 44) / 16 + "s", "--turn": k % 2 ? "700deg" : "-900deg" }} />
    ))}
  </div>
);
// The game is over: the winner fills the screen, with the cup. Nothing looks like the end of a mène.
function KidParty({ g, me, words, children }) {
  const [open, setOpen] = useState(false),
    party = isParty(g, me),
    solo = isSolo(g, me),
    crew = (t) => g.players.map((p, i) => p && i % 2 === t && <span key={i}>{faceOf(p)}</span>);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), partyTime);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={"kidparty t" + g.lead + (party ? "" : " calm") + (isDuel(g) ? "" : " crews")} role="dialog" aria-label="Partie terminée">
      {party && <Rain />}
      <h2 role="status">{solo ? (party ? "Bravo, tu as gagné !" : "L’ordi a gagné") : words}</h2>
      <div className="kidstage">
        <div className="kidchamp">
          <Trophy className="kidcup" />
          <div>{crew(g.lead)}</div>
        </div>
        <div className="kidnext">{crew(1 - g.lead)}</div>
      </div>
      <div className="kidtotal" role="img" aria-label={`${g.score[g.lead]} à ${g.score[1 - g.lead]}`}>
        <b className={"t" + g.lead}>{g.score[g.lead]}</b>
        <i>à</i>
        <b className={"t" + (1 - g.lead)}>{g.score[1 - g.lead]}</b>
      </div>
      <p>{party ? "La partie est finie" : "Bien joué quand même !"}</p>
      <div className={"kidrow" + (open ? "" : " kidlater")} inert={!open}>{children}</div>
    </div>
  );
}
// End of a mène, or of the game. On two devices, `me` is the seat of this one, and both must want to play again.
export function KidEnd({ g, me = -1, away, busy, next, again, exit }) {
  const won = g.phase === "won",
    alone = won && me >= 0 && isRefused(g),
    { ready, go } = useGoOn({ keen: isKeen(g, me), online: me >= 0, next }),
    waits = won ? me >= 0 && !alone && answerOf(g, me) === true : ready,
    { team, n } = g.result,
    // Whom this child waits for: several people in a usual game.
    late = waits && me >= 0 ? (won ? waitedFor : lateFor)(g, away).filter((i) => i !== me) : [],
    // A nickname chosen by a stranger is not for a child.
    name = (t) => (g.kid ? sideName(g, t) : isDuel(g) ? (t === me % 2 ? "Tu" : "L’autre") : t === me % 2 ? "Ton équipe" : "L’autre équipe"),
    verb = (t, one, you) => name(t) + (name(t) === "Tu" ? you : one),
    buttons = (
      <>
        {alone ? (
          <button type="button" className="kidgo" aria-label="L’autre joueur est parti : retour à l’accueil" onClick={exit}>
            <House />
          </button>
        ) : waits ? (
          <span className={"kidasked" + (late.length || !won ? "" : " away")} role="status" aria-label={late.length || won ? "On attend les autres" : "C’est parti"}>
            {late.length ? late.map((i) => <span key={i}>{faceOf(g.players[i])}</span>) : won ? <WifiOff /> : <Check />}
            {late.length > 0 && <i>…</i>}
          </span>
        ) : won ? (
          <button type="button" className="kidgo" disabled={busy} onClick={again}>
            <RotateCcw />
            <b>Rejouer</b>
          </button>
        ) : (
          <button type="button" className="kidgo" disabled={busy} aria-label="Continuer" onClick={go}>
            <Arrow />
          </button>
        )}
        {won && !alone && (
          <button type="button" className="kidother" aria-label="Retour à l’accueil" onClick={exit}>
            <House />
          </button>
        )}
      </>
    );
  if (won)
    return (
      <KidParty g={g} me={me} words={verb(g.lead, " gagne !", " gagnes !")}>
        {buttons}
      </KidParty>
    );
  return (
    <div className={"kidend" + (team < 0 ? "" : " t" + team)} role="dialog" aria-label="Fin de la mène">
      <div className="kidwho">
        {(team < 0 ? [0, 1] : [team]).map((t) => (
          <span key={t} className={"kidbig" + (isDuel(g) ? "" : " crew")}>
            {g.players.map((p, i) => p && i % 2 === t && <span key={i}>{faceOf(p)}</span>)}
          </span>
        ))}
        <span className="kidstars">
          {Array.from({ length: n }, (_, i) => <Star key={i} on />)}
        </span>
      </div>
      <b className="kidsay">{team < 0 ? "Personne ne marque" : verb(team, " marque ", " marques ") + n}</b>
      <div className="kidrow">{buttons}</div>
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

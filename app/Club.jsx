"use client";
import { anyMap, drawMap, entranceOf, mapChoiceOf, mapName, mapOf, maps, nightOf, placeOf, places } from "../lib/maps.mjs";
import { places as engravings } from "../lib/atelier.mjs";
import { fetchScenery } from "../lib/fetch-scenery.js";
import { useEffect, useRef, useState } from "react";
import { pingFor, pingPause } from "../lib/pings.mjs";
import { isReplayed, waitOf } from "../lib/replay.mjs";
import { cheerOf } from "../lib/stakes.mjs";
import {
  Volume2,
  VolumeX,
  BookOpen,
  MapPin,
  Moon,
  SlidersHorizontal,
  X,
  Check,
  Copy,
  Globe2,
  Crown,
  ChevronDown,
  ChevronRight,
  Dices,
  Hand,
  RefreshCw,
  Pencil,
  CirclePlus,
  Share2,
  Sun,
  TreeDeciduous,
  Construction,
  Trophy,
  Play,
  LogOut,
  RotateCcw,
  Sailboat,
  Maximize,
  Minimize,
  CircleHelp,
  Download,
  Lightbulb,
  Lock,
  UserRound,
  UserRoundPlus,
} from "lucide-react";
import {
  lobby,
  formats,
  goals,
  goalOf,
  goalKey,
  usualGoal,
  levels,
  levelOf,
  levelName,
  teams,
  perform,
  bot,
  assignRoles,
  canGather,
  startKid,
  crewOf,
  crewText,
  hasRole,
  rolesFor,
  automatic,
  automaticCircle,
  autoplay,
  chronoOf,
  paces,
  throwBall,
  isLive,
  durationFor,
  pauseOf,
  fmtM,
  mayChangeRole,
} from "../lib/game.mjs";
import { tracing } from "../lib/circle.mjs";
import { feelOf } from "../lib/ground.mjs";
import { kits, tuning } from "../lib/physics.mjs";
import { isQuit } from "../lib/stats.mjs";
import { levelTag, series, seriesFor } from "../lib/collection.mjs";
import { shownBy } from "../lib/news.mjs";
import { ambience, audioOn, fx } from "../lib/sound.mjs";
import { freshSession, isInstalled } from "../lib/install.mjs";
import { follow } from "../lib/live.mjs";
import { InstallCard, InstallSteps, OutsideFirst, useInstall } from "./Install";
import { UpdateButton, useUpdate } from "./Update";
import { arrived, arrivalText } from "../lib/arrivals.mjs";
import { Arrival } from "./Arrival";
import { ArrivalBell, BackCard, BackList, FriendInvites, Friends, InviteCard, friendSecret, useFriends } from "./Friends";
import { affairesOf, choices } from "../lib/affaires.mjs";
import { isLook, newLook, sentLook, wornLook } from "../lib/perso.mjs";
import { Player } from "./Player";
import { manyOf, pointers, wordOf } from "../lib/gesture-profiles.mjs";
import { Gear, Profile, ProfileRow } from "./Profile";
import { GiftBox, GiftCard } from "./Gift";
import { Haul } from "./Haul";
import { Slate } from "./Slate";
import { modeOf, parcelsOf } from "../lib/gifts.mjs";
import Board from "./Board";
import { Roulette } from "./Roulette";
import { useReactions } from "./Reactions";
import { OpenGameCard, OpenGameList, useOpenGames } from "./OpenGames";
import { Balance, BotTag, Presence } from "./Presence";
import { FriendCard, PlayerCard } from "./PlayerCard";
import { FaceOff } from "./Rivals";
import { RolePick, RolesSwap } from "./Roles";
import { cutFor } from "../lib/halt.mjs";
import { HomeMenu, KidMenu } from "./HomeMenu";
import HowTo from "./HowTo";
import { Boule, Gain, PlayerChip, useCollection } from "./Collection";
import { standingOf, startTir, total } from "../lib/tir.mjs";
import { passedOf } from "../lib/campagne.mjs";
import { Campaign, TirRules, TirSetup } from "./Tir";
import { botAim, joinStars, outcomeOf, passedOf as centOf, performCent, lossesOf, reopen, startCent, starsOf, triesOf, wise, withStar } from "../lib/cent.mjs";
import { choiceOf as drillOf, keptOf, startDrill } from "../lib/drill.mjs";
import { DrillChoices, DrillRules } from "./Drill";
import { isLaidOut } from "../lib/solo.mjs";
import { CentMap, CentRules } from "./Cent";
import { attemptOf, daysBefore, daysOf, isDone, joinDays, numberOf, scoreOf, startDefi, withDay } from "../lib/defi.mjs";
import { DefiRules, DefiSetup } from "./Defi";
import { kidMapOf, kidMaps } from "../lib/kid.mjs";
import { isKept, momentOf, offersOf, worthAsking } from "../lib/solos.mjs";
import { roomCall } from "../lib/share.mjs";
import { useShare } from "./Share";
import { followView } from "../lib/view.mjs";
import { cupLife, isCup, isFinal, isOpenCup } from "../lib/tournoi.mjs";
import { CallMate, CupIntro, CupLobby } from "./Cup";
import { KidExit, KidFace, KidHome, KidRoom, KidSwitch, KidWait } from "./Kid";
const names = ["Marcel", "Fanette", "Jeannot", "Magali", "Loulou", "Mireille"];
const titles = ["Pointeur", "Milieu", "Tireur"];
const prefs = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem("pc-" + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
function save(key, value) {
  try {
    localStorage.setItem("pc-" + key, JSON.stringify(value));
  } catch {}
}
function Panel({
  title,
  kicker,
  close,
  children,
  wide = false,
  small = false,
  className = "",
}) {
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [close]);
  return (
    <div
      className="veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={"panel " + (wide ? "wide " : "") + (small ? "small " : "") + className}
      >
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        {kicker && <div className="eyebrow">{kicker}</div>}
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  );
}
// `boules`: series worn.
function KitChoice({ value, onChange, size = 3, holders = {}, team = 0, boules, children }) {
  const roles = rolesFor(size);
  return (
    <div>
      <div className="label">Ton rôle</div>
      <div className={"options " + (roles.length > 2 ? "kits" : "")}>
        {roles.map((i) => [kits[i], i]).map(([k, i]) => (
          <button
            key={i}
            type="button"
            className={"choice " + (value === i ? "on" : "")}
            aria-pressed={value === i}
            onClick={() => onChange(i)}
          >
            <Boule set={boules} kit={i} team={team} />
            <strong>{k.role}</strong>
            <b>{k.gram} g</b>
            <small>
              {holders[i] && value !== i ? "Pris : " + holders[i] : `Ø ${k.mm} mm`}
            </small>
          </button>
        ))}
      </div>
      <p className="note kitnote">
        {[
          "Bonne accroche, roule moins loin sur le gravier.",
          "Une roule régulière pour alterner point et tir.",
          "Départ plus vif à effort égal, rebond amorti.",
        ][value]}
      </p>
      {children && <p className="note">{children}</p>}
    </div>
  );
}
// How the ground of a map plays, in a few words.
const groundNote = (map) =>
  map === anyMap ? "Tiré au sort au lancement" : feelOf({ ...tuning.ground, ...maps[map].ground });
// Online, the teams are drawn unless the captain picks them. Everyone reads which one it is.
function TeamsChoice({ draw, host, busy, send }) {
  if (!host)
    return <p className="note teamsnote">{draw ? "Équipes tirées au sort" : "Équipes choisies par le capitaine"}</p>;
  return (
    <div className="teamschoice">
      <div className="match-options" role="group" aria-label="Le choix des équipes">
        <button type="button" disabled={busy} aria-pressed={draw} onClick={() => !draw && send({ action: "teams", draw: true })}>
          <Dices /> Équipes au hasard
        </button>
        <button type="button" disabled={busy} aria-pressed={!draw} onClick={() => draw && send({ action: "teams", draw: false })}>
          <Hand /> À la main
        </button>
      </div>
      {draw ? (
        <button type="button" className="link" disabled={busy} onClick={() => send({ action: "teams", draw: true })}>
          <RefreshCw /> Refaire le tirage
        </button>
      ) : (
        <p className="note teamsnote">Touche un joueur, puis la place où le mettre.</p>
      )}
    </div>
  );
}
// The sceneries are heavy: the one that is picked comes while the player is still in the menu.
function useScenery(map) {
  useEffect(() => {
    if (map) fetchScenery(map);
  }, [map]);
}
// The terrain of the game, in one card. The list of all of them opens from it.
function PlaceCard({ map, open }) {
  useScenery(map);
  const any = map === anyMap;
  return (
    <button type="button" className="placecard" onClick={open}>
      <span className="views" aria-hidden="true">
        {(any ? places : [map]).map((id) => (
          <i key={id} style={{ backgroundImage: `url(/terrain-${id}.webp)` }} />
        ))}
      </span>
      <span className="caption">
        {any ? <Dices /> : maps[map].day ? <Moon /> : <MapPin />}
        <span>
          <strong>{mapName(map)}</strong>
          <small>{groundNote(map)}</small>
        </span>
        <em>Changer</em>
      </span>
    </button>
  );
}
function GoalChoice({ goal, change }) {
  return (
    <div className="match-goal">
      <span>Premier à</span>
      <div className="match-options" role="group" aria-label="Le score à atteindre">
        {[...goals].reverse().map((n) => (
          <button type="button" key={n} onClick={() => change(n)} aria-pressed={goal === n}>
            {n} points
          </button>
        ))}
      </div>
    </div>
  );
}
// Time for each boule. On the same screen, the usual turn has no limit.
const chronoText = (chrono = paces[0]) => `${chrono} s par boule`;
function ChronoChoice({ chrono, change, local }) {
  return (
    <div className="match-goal">
      <span>Par boule</span>
      <div className="match-options" role="group" aria-label="Le temps par boule">
        <button type="button" onClick={() => change()} aria-pressed={!chrono}>
          {local ? "Sans limite" : `${paces[0]} secondes`}
        </button>
        <button type="button" onClick={() => change(paces[1])} aria-pressed={!!chrono}>
          {paces[1]} secondes
        </button>
      </div>
    </div>
  );
}
// Settings that rarely change, behind one line that sums them up.
const MoreSettings = ({ text, children }) => (
  <details className="moresettings">
    <summary>
      <SlidersHorizontal />
      <span>{text}</span>
      <ChevronDown />
    </summary>
    <div>{children}</div>
  </details>
);
function MatchOptions({ size, crew, map, onSize, openMaps, children }) {
  return (
    <div className="match-settings">
      <PlaceCard map={map} open={openMaps} />
      <div>
        <div className="match-options" role="group" aria-label="Le format">
          {Object.keys(formats).map(Number).map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => onSize(n)}
              aria-pressed={size === n}
            >
              {formats[n].name}
            </button>
          ))}
        </div>
        <p className="formatnote" aria-live="polite">
          {crew ?? `${size} contre ${size} · ${formats[size].boules} boules chacun`}
        </p>
      </div>
      {children}
    </div>
  );
}
function LevelChoice({ level, change }) {
  return (
    <div>
      <div className="label">Le niveau des ordis</div>
      <div className="options sizes levels" role="group" aria-label="Le niveau des ordis">
        {Object.entries(levels).map(([id, { name, note }]) => (
          <button
            type="button"
            key={id}
            onClick={() => change(id)}
            aria-pressed={level === id}
            className={"choice format " + (level === id ? "on" : "")}
          >
            <span>{name}</span>
            <small>{note}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
function MapChoice({ map, change }) {
  useScenery(map);
  const any = map === anyMap,
    place = placeOf(map),
    night = nightOf(map),
    dark = map === night,
    // The moment last picked, for the player who looks at another place and comes back.
    [late, setLate] = useState(dark);
  const pickMoment = (id) => {
    setLate(id === night);
    change(id);
  };
  return (
    <>
      <div className="options places" role="group" aria-label="Le terrain">
        <button type="button" onClick={() => change(anyMap)} aria-pressed={any} className={"choice anyplace " + (any ? "on" : "")}>
          <Dices />
          <strong>Au hasard</strong>
          <small>Tiré au sort au lancement</small>
          {any && <Check className="place-check" />}
        </button>
        {places.map((id) => {
          const shown = (place === id ? dark : late) ? nightOf(id) ?? id : id;
          return (
            <button
              type="button"
              key={id}
              onClick={() => change(shown)}
              aria-pressed={place === id}
              className={"choice place " + (place === id ? "on" : "")}
              title={maps[shown].note}
            >
              <i
                aria-hidden="true"
                style={{ backgroundImage: `url(/terrain-${shown}.webp)` }}
              />
              {place === id && <Check className="place-check" />}
              <span>
                {id === "port" ? <Sailboat /> : id === "vague" ? <Construction /> : id === "masters" ? <Trophy /> : <TreeDeciduous />}
                {maps[id].name}
              </span>
            </button>
          );
        })}
      </div>
      {!any && !maps[place].indoor && (
        <div className="moment">
          <div className="match-options" role="group" aria-label="Le moment">
            <button type="button" aria-pressed={!dark} onClick={() => pickMoment(place)}>
              <Sun /> Jour
            </button>
            <button type="button" disabled={!night} aria-pressed={dark} onClick={() => pickMoment(night)}>
              {night ? <Moon /> : <Lock />} Nuit
            </button>
          </div>
          {!night && <p className="note">La nuit se joue seulement au Vieux-Port.</p>}
        </div>
      )}
    </>
  );
}
function Seat({ p, look, alone, me, host, away, edit, remove, seat, see, local, picked, pick, lot }) {
  const tap = pick ?? (p ? (edit ?? see) : seat);
  return (
    <div className={"seat" + (picked ? " picked" : "")}>
      <button
        disabled={!tap}
        onClick={tap}
        aria-label={p && tap === see ? "Voir le profil de " + p.name : undefined}
        aria-pressed={pick ? picked : undefined}
        className="rowname"
      >
        {p ? (
          <>
            {!local && <Boule {...look} />}
            <span>
              <span className="who">
                <b>{p.name}</b>
                {!local && <Balance stats={p.stats} />}
                {local ? p.bot && <BotTag /> : !me && <Presence p={p} away={away} />}
              </span>
              <small>
                {local
                  ? (alone ? "Polyvalent" : titles[p.kit])
                  : lot
                  ? ["Au hasard", levelTag(p.level)].filter(Boolean).join(" · ")
                  : `${alone ? "" : titles[p.kit] + " · "}${levelTag(p.level) ?? kits[p.kit].gram + " g"}`}
              </small>
            </span>
            {host && <Crown size={18} />} {edit ? <Pencil size={15} /> : tap === see && <ChevronRight size={17} className="seemore" />}
          </>
        ) : (
          <>
            {(pick ?? seat) && <CirclePlus size={22} />}
            {local ? "Ajouter un ordi" : pick ? "Le mettre ici" : seat ? "Prendre la place" : "Place libre"}
          </>
        )}
      </button>
      {remove && (
        <button
          aria-label={"Retirer " + p.name}
          onClick={remove}
          className="remove"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
// One against one, there is no team: only the color of each player.
const colors = ["En bleu", "En orange"];
function Teams({ g, local, me, away, edit, see, send, add, drop }) {
  // The captain picks a player, then the seat to give them.
  const [picked, setPicked] = useState(null);
  const drawn = !local && !!g.draw,
    moves = !local && !drawn && me === g.host && g.size > 1,
    from = moves && picked ? g.players.findIndex((p, i) => p && i === picked.i && p.name === picked.name) : -1;
  function pickFor(p, i) {
    if (!moves) return null;
    if (from < 0) return p && i !== me ? () => setPicked({ i, name: p.name }) : null;
    return async () => {
      setPicked(null);
      if (i !== from) await send({ action: "swap", from, to: i });
    };
  }
  return (
    <>
    <div className="teams">
      {teams.map((name, t) => (
        <section key={t} className={"team t" + t}>
          <h3>
            <span className="chip" />
            {g.size === 1 ? colors[t] : name}
          </h3>
          {g.players.map(
            (p, i) =>
              i % 2 === t && (
                <Seat
                  key={i}
                  p={p}
                  look={p && { set: seriesFor(g, i, p.kit), kit: p.kit, team: t }}
                  local={local}
                  alone={p ? !hasRole(g, i) : g.size === 1}
                  picked={i === from}
                  pick={pickFor(p, i)}
                  host={!local && g.host === i}
                  me={!local && me === i}
                  away={away?.[i]}
                  edit={(local ? i === 0 : me === i) ? () => edit(i) : null}
                  see={p && !local ? () => see(i) : null}
                  seat={p || drawn ? null : local ? () => add(i) : () => send({ action: "seat", index: i })}
                  remove={
                    local
                      ? // The first seat is the player of this device, and nobody plays against no one.
                        p && i > 0 && crewOf(g, t) > 1 ? () => drop(i) : null
                      : p && me === g.host && i !== me
                        ? () => send({ action: "remove", index: i })
                        : null
                  }
                />
              ),
          )}
        </section>
      ))}
    </div>
    {/* The tap of the captain picks a player to move: the profile is one more tap away. */}
    {from >= 0 && (
      <button type="button" className="link seepicked" onClick={() => see(from)}>
        Voir le profil de {g.players[from].name}
      </button>
    )}
    </>
  );
}
// Before a game is chosen, `g` is absent: the rules then describe every format.
// The credits and the privacy page stay reachable from here.
function Credits() {
  return (
    <>
      {/* Asked by ZapSplat's free licence. */}
      <p className="note">
        Fond sonore des grandes finales : Félix Blume, sur{" "}
        <a href="https://www.zapsplat.com" target="_blank" rel="noreferrer">ZapSplat</a>.
      </p>
      {/* ElevenLabs asks for this credit on its free plan. */}
      <p className="note">
        Au micro, Dédé la Mesure : voix de synthèse créée avec{" "}
        <a href="https://elevenlabs.io" target="_blank" rel="noreferrer">ElevenLabs</a>.
      </p>
      <p className="note">
        OBTUS est une marque inventée pour le jeu.{" "}
        <a href="/confidentialite" target="_blank" rel="noreferrer">Confidentialité</a>
      </p>
    </>
  );
}
async function request(payload) {
  const res = await fetch("/api/club", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      ...payload,
      ...(["create", "join", "kit"].includes(payload.action) && !payload.kid && !payload.sign && { friend: friendSecret() }),
    }),
  });
  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error("Connexion au salon impossible. Réessaie.");
  }
  if (!res.ok)
    throw Object.assign(new Error(body.error), { status: res.status });
  return body;
}
// A tab keeps its own game. The installed game has no tab to come back to, so it keeps the game after closing.
const store = () => (isInstalled(window) ? localStorage : sessionStorage);
function putSession(value) {
  try {
    if (value)
      store().setItem("pastaga", JSON.stringify({ ...value, at: Date.now() }));
    else store().removeItem("pastaga");
  } catch {}
}
function getSession() {
  try {
    const kept = freshSession(JSON.parse(store().getItem("pastaga")));
    return kept?.local ? { ...kept, game: reopen(kept.game) } : kept;
  } catch {
    return null;
  }
}
// Kept with the game, so that a reload does not bring the sounds back.
function getMutes() {
  try {
    return JSON.parse(store().getItem("pastaga-mutes"));
  } catch {
    return null;
  }
}
function putMutes(value) {
  try {
    store().setItem("pastaga-mutes", JSON.stringify(value));
  } catch {}
}
// Seats survive a closed tab, so that the invitation link gives the place back. As long as the rooms on the server.
const seatLife = 8 * 3600000;
const seats = () =>
  Object.fromEntries(
    Object.entries(prefs("seats", {})).filter(
      ([, s]) => Date.now() - s.at < (s.cup ? cupLife : seatLife),
    ),
  );
const keepSeat = (code, token, cup) =>
  save("seats", { ...seats(), [code]: { token, at: Date.now(), ...(cup && { cup }) } });
function dropSeat(code) {
  const rest = seats();
  delete rest[code];
  save("seats", rest);
}
const newToken = () =>
  crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
function changeURL(c) {
  try {
    history.replaceState(null, "", c ? "?salon=" + c : location.pathname);
  } catch {}
}
export default function Club() {
  const [dialog, setDialog] = useState(null),
    [sound, setSound] = useState(true),
    // What the player has turned off in one game, the crowd or the commentator. The next game starts with both.
    [mutes, setMutes] = useState(null),
    [tips, setTips] = useState(true),
    [paced, setPaced] = useState(true),
    [chat, setChat] = useState(true),
    [full, setFull] = useState(false),
    [canExpand, setCanExpand] = useState(false);
  const app = useInstall(),
    collection = useCollection();
  const [size, setSize] = useState(2),
    [map, setMap] = useState(anyMap),
    // Goals picked by hand on this device, by `goalKey`.
    [picked, setPicked] = useState({}),
    [level, setLevel] = useState(levelOf()),
    [chrono, setChrono] = useState(),
    [user, setUser] = useState({ name: "", kit: 0 }),
    // Typed before the first game, by someone who has no name yet.
    [firstName, setFirstName] = useState(""),
    // Throwing ring this player picked, maybe not unlocked: `rond` is the one they play with.
    [ring, setRing] = useState(null),
    [jacket, setJacket] = useState(null),
    [shirt, setShirt] = useState(null),
    [bag, setBag] = useState(null),
    [perso, setPerso] = useState(null),
    [gestureId, setGestureId] = useState(""),
    [pointId, setPointId] = useState(""),
    [part, setPart] = useState(null),
    [code, setCode] = useState(""),
    [record, setRecord] = useState(0),
    // Levels of precision shooting passed so far.
    [passed, setPassed] = useState(0),
    // « Les 100 défis »: how many are passed, and where every choice was right.
    [cent, setCent] = useState({ passed: 0, stars: starsOf() }),
    // Attempt at the daily challenge kept on this device, maybe from another day.
    [defi, setDefi] = useState(null),
    // What the player trains at: { shoot, metres, kit }.
    [drill, setDrill] = useState(drillOf());
  // Gifts already unwrapped on this device, and the mode whose parcels are on screen.
  const [unwrapped, setUnwrapped] = useState([]),
    [parcel, setParcel] = useState(null),
    // What the bag held when it came on screen.
    [haul, setHaul] = useState(null);
  const rond = collection.ring(ring),
    but = collection.jacket(jacket),
    maillot = collection.shirt(shirt),
    sac = collection.bag(bag);
  const [room, setRoom] = useState(null),
    [busy, setBusy] = useState(false),
    [notice, noticeSet] = useState(""),
    [edit, setEdit] = useState(null),
    // Player whose profile is open: a seat and its name, or a friend.
    [seen, setSeen] = useState(null),
    // The player whose role is to be exchanged, from their card: { id, i }.
    [swap, setSwap] = useState(null);
  const [resume, setResume] = useState(null),
    // Games left or put aside since the page was opened, by code or id: they are not offered again.
    [closed, setClosed] = useState([]),
    // When this device last played the game on screen, and whether it asked about the others.
    played = useRef(0),
    asked = useRef(false),
    // Latest state of the game against computers known by the account, and what is on its way there.
    kept = useRef({ moment: null, version: 0, line: Promise.resolve() }),
    // The return to the online game of this device, while the page opens.
    returning = useRef(null);
  // The child mode closes everything else: online games, friends, invitations. It stays on after a reload, until
  // a parent leaves it. Null until the device has answered.
  const [childish, setChildish] = useState(null),
    // Against whom: "bot", "adult" on this screen, or "far" on another device, where `kidSeat` says who holds this one.
    [rival, setRival] = useState("bot"),
    [kidSeat, setKidSeat] = useState("kid"),
    // The other device could not be joined: the drawing was wrong, or the game is gone.
    [missed, setMissed] = useState(false),
    // Joining a usual game: the one who will play on this device is a child.
    [forChild, setForChild] = useState(false),
    [kidMap, setKidMap] = useState(kidMapOf()),
    sealed = useRef(false);
  const openGames = useOpenGames(!room && !resume && childish === false),
    // Games of the child mode that wait on this network. Heard while waiting too: both may have opened one.
    nearGames = useOpenGames(childish === true && (!room || room.game.phase === "lobby"), "/api/enfant").filter((one) => one.code !== room?.code);
  // Map that just came out of « Au hasard »: the reel shows it, and the game waits behind.
  const [drawn, setDrawn] = useState(null);
  // The terrain is on screen: until then, the players are introduced and no computer plays.
  const [staged, setStaged] = useState(false),
    // A shot is being seen again: see lib/replay.mjs.
    [reviewing, setReviewing] = useState(false),
    // The last boule has stopped and the end screen shows.
    [resting, setResting] = useState(false);
  // Part of the home menu: "solo", "multi", or null for the first choice.
  const [menu, setMenu] = useState(null);
  const current = useRef(null),
    lock = useRef(false),
    noticeTimer = useRef(0),
    sessionId = useRef(0);
  const g = room?.game,
    live = g && g.phase !== "lobby",
    me = room?.me,
    local = room?.local,
    host = local || me === g?.host,
    // The screens of a child, for a whole game or for the one who holds this device.
    small = !!g && (g.kid || (!local && !!g.players[me]?.kid));
  const off = live && mutes?.game === g.id ? mutes : null,
    comments = !off?.comments,
    crowd = !off?.crowd;
  const update = useUpdate(g?.phase);
  // Those who join a room did not pick its terrain: it comes while they wait there.
  useScenery(room && !live && !local ? g.map : null);
  // Connection of an online game, and the chat that goes through it.
  const line = useRef(null),
    reactions = useReactions((seat) => current.current?.game.players[seat]?.name);
  function react(id) {
    if (!line.current?.react(id)) return offline();
    reactions.show(me, id);
    reactions.rest();
    return true;
  }
  function say(text) {
    if (!line.current?.say(text)) return offline();
    reactions.tell(me, text);
    reactions.pauseLine();
    return true;
  }
  const type = (typing) => !!line.current?.type(typing);
  // Spots of the ground that this team shows itself, by seat.
  const [pings, setPings] = useState({});
  function addPing(seat, spot) {
    const { id: game, seq } = current.current?.game ?? {},
      one = { ...spot, seat, game, seq, at: performance.now() };
    // The thrower keeps their mark until the throw. The others give advice, which goes away.
    one.stays = seat === current.current?.game?.turn;
    setPings((all) => ({ ...all, [seat]: spot.off ? null : one }));
    if (!one.stays) setTimeout(() => setPings((all) => (all[seat] === one ? { ...all, [seat]: null } : all)), pingFor);
  }
  const told = useRef({ at: -Infinity });
  function point(spot) {
    const { turn } = current.current.game;
    if (local || me === turn) {
      addPing(turn, spot);
      if (!local && chat) tellMark(spot);
      return;
    }
    if (performance.now() - told.current.at < pingPause) return;
    if (!line.current?.point(spot)) return offline();
    told.current.at = performance.now();
    addPing(me, spot);
  }
  // The thrower sees each mark at once. The teammates get the last one, no more often than the room lets through.
  function tellMark(spot) {
    const { id, seq } = current.current.game,
      send = () => {
        const now = current.current?.game;
        if (now?.id !== id || now.seq !== seq) return;
        if (!line.current?.point(spot)) return offline();
        told.current.at = performance.now();
      };
    clearTimeout(told.current.timer);
    told.current.timer = setTimeout(send, Math.max(0, told.current.at + pingPause - performance.now()));
  }
  function offline() {
    pop("Réseau en balade… réessaie dans un instant.");
    return false;
  }
  // Room where a friend expects this player, who is already in another game.
  const [called, setCalled] = useState(null);
  // What the top of the open game announces: { title, body, code } (Arrival.jsx).
  const [news, setNews] = useState(null);
  const pop = (s) => sealed.current || tell(s);
  const [shareIt, shareList] = useShare(pop);
  const tell = (s) => {
    noticeSet(s);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => noticeSet(""), 3600);
  };
  const best = useRef(0),
    climbed = useRef(0),
    descended = useRef({ passed: 0, stars: starsOf() }),
    // Daily challenges played (daysOf in lib/defi.mjs).
    days = useRef("");
  const friends = useFriends({
    pop,
    // Against computers, coming back to the game may tell that it went on elsewhere.
    playing: !!live && !local,
    record: best,
    campaign: climbed,
    foundCampaign: keepLevel,
    hundred: descended,
    foundHundred: keepCent,
    days,
    foundDays: keepDays,
    book: collection.known,
    foundBook: collection.found,
    // The character on this device and what goes with it, and whether the player changed them since the account heard of them.
    perso: () => ({
      perso: prefs("perso", null),
      changed: prefs("perso-neuf", false) === true,
      affaires: affairesOf(Object.fromEntries(choices.map((key) => [key, prefs(key, null)]))),
      moved: prefs("affaires-neuf", false) === true,
    }),
    foundAffaires: (chosen) => {
      for (const key of choices) save(key, chosen[key] ?? null);
      save("affaires-neuf", false);
      collection.reread();
      setRing(chosen.rond ?? null);
      setJacket(chosen.but ?? null);
      setShirt(chosen.maillot ?? null);
      setBag(chosen.sac ?? null);
      // A trial by the address stays on screen.
      if (!new URLSearchParams(location.search).has("geste")) setGestureId(chosen.geste ?? "");
      setPointId(chosen.pointage ?? "");
    },
    giveWay: () => {
      save("perso-neuf", false);
      save("affaires-neuf", false);
    },
    foundPerso: (look) => {
      save("perso", look);
      save("perso-neuf", false);
      setPerso(look);
    },
    daily: () => {
      const game = attemptOf(prefs("defi", null));
      return game && isDone(game) ? { n: game.defi.n, points: scoreOf(game) } : null;
    },
    // The answers Google leaves to the player are given with the friends.
    back: (data, from) => sealed.current || setDialog(!data.ask && from === "profile" ? "profile" : "friends"),
    found: keepRecord,
    named,
    settled: () => Promise.race([returning.current, new Promise((done) => setTimeout(done, 5000))]),
  });
  const offers = offersOf(friends.me, [...closed, room?.code, g?.id]);
  // Screens opened from another one, which comes back when they close.
  const trail = useRef([]);
  const open = (d) => {
    trail.current = [];
    setDialog(d);
    if (!d && !room) changeURL(null);
    setForChild(false);
  };
  // Every new game starts with a map drawn at random, whatever the last one was.
  function prepare(d) {
    setMap(anyMap);
    open(d);
  }
  function visit(d) {
    trail.current = dialog ? [...trail.current, dialog] : [];
    setDialog(d);
  }
  function leave() {
    const before = trail.current.pop();
    if (before !== "profile") present();
    if (before) setDialog(before);
    else open(null);
  }
  // « Ma boule et mon rond » closes.
  function putAway() {
    tellAccount();
    leave();
  }
  function commit(value) {
    const old = current.current;
    const child = value?.game.kid && !value.local;
    // A child who closes the game finds it again, and no invitation leads there.
    if (sealed.current) save("salon-enfant", child ? { code: value.code, token: value.token } : null);
    if (child);
    else if (value && !value.local) keepSeat(value.code, value.token, isOpenCup(value.game));
    else if (!value && old && !old.local) {
      dropSeat(old.code);
      setClosed((codes) => [...codes, old.code]);
    }
    const before = old?.game,
      after = value?.game;
    const guest = value && !value.local && old?.code === value.code ? arrived(before, after, value.me) : -1;
    if (guest >= 0 && !sealed.current) setNews(arrivalText(after, guest));
    // Said of the lobby, it means nothing once the game starts or the room is left.
    else if (!value || after.phase !== "lobby") setNews((n) => (n?.code ? n : null));
    if (!value) setDrawn(null);
    // A map was drawn, for a first game or for a return game. The final of a tournament is always at the same place.
    else if (before && before.map !== after.map && after.phase !== "lobby" && old.code === value.code && !(isCup(after) && isFinal(after.cup)))
      setDrawn(after.map);
    // After a game, the home screen starts again from its first choice.
    if (value) setMenu(null);
    if (value && (value.local || !old)) played.current = Date.now();
    current.current = value;
    setRoom(value);
    if (value && !child)
      putSession(
        value.local
          ? value
          : // A child who joined a usual game: nothing leaves this device if the game breaks down (lib/rescue.mjs).
            { code: value.code, token: value.token, ...(value.game.players[value.me]?.kid && { child: true }) },
      );
    else putSession(null);
  }
  useEffect(() => followView(), []);
  useEffect(() => {
    setCanExpand(!!document.fullscreenEnabled && !isInstalled(window));
    // An installed game asks the browser not to clear its choices when the device runs short of room. Nothing shows.
    if (isInstalled(window)) navigator.storage?.persist?.().catch(() => {});
    collection.load();
    setSound(prefs("audio", true));
    setMutes(getMutes());
    setTips(prefs("tips", true));
    setPaced(prefs("ips", true));
    setChat(prefs("reactions", true));
    setUser(prefs("user", { name: "", kit: 0 }));
    setPicked(Object.fromEntries([1, 2].map(goalKey).map((key) => [key, prefs(key, null)])));
    setLevel(levelOf(prefs("level")));
    setChrono(chronoOf(prefs("chrono")));
    setRing(prefs("rond", null));
    setJacket(prefs("but", null));
    setShirt(prefs("maillot", null));
    setBag(prefs("sac", null));
    // Without a nickname, someone at random stays on this device. With one, the account knows who (`foundPerso`).
    let someone = prefs("perso", null);
    if (!isLook(someone) && !friendSecret()) save("perso", (someone = sentLook(newLook())));
    setPerso(someone);
    const gesture = new URLSearchParams(location.search).get("geste") ?? prefs("geste", "");
    setGestureId(wordOf(manyOf(gesture)));
    const pointing = prefs("pointage", "");
    setPointId(Object.hasOwn(pointers, pointing) ? pointing : "");
    best.current = Number(prefs("tir", 0)) || 0;
    setRecord(best.current);
    climbed.current = passedOf(prefs("campagne", 0));
    setPassed(climbed.current);
    descended.current = { passed: centOf(prefs("cent", 0)), stars: starsOf(prefs("cent-etoiles", "")) };
    setCent(descended.current);
    setDefi(prefs("defi", null));
    setDrill(drillOf(prefs("entrainement", null), prefs("user", {}).kit));
    setUnwrapped([prefs("cadeaux", [])].flat());
    // The first time, what this device still knows of the days before the count.
    days.current = daysOf(prefs("defis", ""));
    if (!days.current) keepDays(daysBefore(prefs("xp", null)?.done, prefs("defi", null)));
    const fullscreen = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", fullscreen);
    const close = () => {
      ++sessionId.current;
      document.removeEventListener("fullscreenchange", fullscreen);
    };
    sealed.current = prefs("enfant", false) === true;
    setChildish(sealed.current);
    if (sealed.current) {
      // An invitation opened by mistake leads nowhere: no online game from here.
      changeURL(null);
      const game = getSession();
      if (game?.local && game.game.kid) commit(game);
      const far = !game && prefs("salon-enfant", null);
      if (far) {
        const sid = sessionId.current;
        request({ ...far, action: "poll" })
          .then((data) => sid === sessionId.current && !current.current && commit({ ...far, ...data, stamp: Date.now(), skip: data.game?.seq }))
          .catch((e) => [403, 404].includes(e.status) && save("salon-enfant", null));
      }
      return close;
    }
    const invite = new URL(location.href).searchParams
      .get("salon")
      ?.toUpperCase()
      .slice(0, 6);
    // `asked`: the page has just opened again on the game picked among several.
    const { asked: picked, ...last } = getSession() ?? {};
    let prior = last.at ? last : null;
    asked.current = !!picked;
    const seat = invite && invite !== prior?.code && seats()[invite];
    if (seat) prior = { code: invite, token: seat.token };
    if (prior && (!invite || invite === prior.code)) {
      if (prior.local) {
        // A game being prepared before the other seats all went to computers.
        if (prior.game.phase === "lobby")
          prior.game.players = prior.game.players.map((p, i) => p && (i ? { ...bot(i), kit: p.kit } : { ...p, bot: false }));
        commit(prior);
        played.current = prior.at;
        kept.current.moment = isKept(prior.game) ? momentOf(prior.game) : null;
        kept.current.version = prior.version;
      } else {
        returning.current = comeBack(prior, invite);
      }
    } else if (invite) {
      setCode(invite);
      // From a notification, the player already said yes.
      if (new URL(location.href).searchParams.has("invite"))
        joinFriend(invite, prefs("user", {}));
      else setDialog("join");
    } else if (new URL(location.href).searchParams.has("defi")) setDialog("defi");
    else if (new URL(location.href).searchParams.has("ami")) setDialog("friends");
    else if (new URL(location.href).searchParams.get("essai") === "perso") setDialog("collection");
    return close;
  }, []);
  useEffect(() => {
    function wake(e) {
      audioOn(sound);
      if (e.target.closest?.("button")) fx("tap");
    }
    document.addEventListener("pointerdown", wake);
    return () => document.removeEventListener("pointerdown", wake);
  }, [sound]);
  function toggle() {
    audioOn(!sound);
    if (!sound) fx("tap");
    save("audio", !sound);
    setSound(!sound);
  }
  useEffect(() => ambience(crowd), [crowd]);
  // `what`: "crowd" or "comments".
  function toggleMute(what) {
    const next = { ...off, game: g.id, [what]: !off?.[what] };
    putMutes(next);
    setMutes(next);
  }
  function toggleTips() {
    save("tips", !tips);
    setTips(!tips);
  }
  function togglePaced() {
    save("ips", !paced);
    setPaced(!paced);
  }
  function toggleChat() {
    save("reactions", !chat);
    setChat(!chat);
  }
  async function expand() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      pop("Le plein écran est indisponible sur cet appareil.");
    }
  }
  async function install() {
    if (!(await app.install())) open("install");
  }
  function chooseMap(id) {
    if (local) commit({ ...room, game: { ...g, map: id } });
    else setMap(id);
  }
  const goalFor = (n) => goalOf(picked[goalKey(n)] ?? usualGoal(n));
  function chooseGoal(n) {
    const key = goalKey(local ? g.size : size);
    setPicked({ ...picked, [key]: n });
    save(key, n);
    if (local) commit({ ...room, game: { ...g, goal: n } });
  }
  function chooseLevel(id) {
    setLevel(id);
    save("level", id);
    if (local) commit({ ...room, game: { ...g, level: id } });
  }
  function chooseChrono(n) {
    setChrono(n);
    save("chrono", n ?? null);
    if (local) commit({ ...room, game: { ...g, chrono: n } });
  }
  // What is chosen in « Mon joueur » beside the character: see lib/affaires.mjs.
  function keepChoice(key, id) {
    save(key, id);
    save("affaires-neuf", true);
  }
  // Told once, when the screen closes, not at each touch.
  function tellAccount() {
    if (prefs("perso-neuf", false) === true || prefs("affaires-neuf", false) === true) friends.keepPerso();
  }
  function chooseRing(id) {
    collection.refresh();
    setRing(id);
    keepChoice("rond", id);
  }
  function chooseJacket(id) {
    collection.refresh();
    setJacket(id);
    keepChoice("but", id);
  }
  function chooseShirt(id) {
    collection.refresh();
    setShirt(id);
    keepChoice("maillot", id);
  }
  function chooseBag(id) {
    collection.refresh();
    setBag(id);
    keepChoice("sac", id);
  }
  function chooseGesture(id) {
    setGestureId(id);
    keepChoice("geste", id);
    // A trial by the address would win over the choice at the next visit.
    const url = new URL(location.href);
    if (!url.searchParams.has("geste")) return;
    url.searchParams.delete("geste");
    history.replaceState(history.state, "", url);
  }
  // « Mon joueur », open at one of its rows.
  function dressUp(tab = null) {
    setPart(tab);
    visit("collection");
  }
  // Someone new around this screen.
  // Offline, the player of this device has the first seat, and computers have all the others.
  const owner = () => ({
    name: user.name.trim() || names[0],
    bot: false,
    kit: user.kit,
    boules: collection.set,
    atelier: collection.atelier,
    level: collection.level,
    rond,
    but,
    maillot,
    sac,
    ...wornLook(perso, collection.earned()),
    geste: gestureId,
    pointage: pointId,
    ...collection.news({ boules: collection.set, rond }),
  });
  // Without a computer, the seat stays free: the game is then played without it.
  function localSeat(i, p) {
    const game = structuredClone(g);
    game.players[i] = p;
    commit({ ...room, game: assignRoles(game, i) });
  }
  function localSetup(n, place) {
    setSize(n);
    const fresh = { ...lobby(n, place, goalFor(n), level), chrono };
    fresh.players = fresh.players.map((_, i) => (i ? bot(i) : owner()));
    assignRoles(fresh, 0, true);
    commit({ local: true, game: fresh, me: -1, version: 1 });
    setDialog(null);
  }
  // A nickname chosen from inside a room: the room must know it, or it could not call this player back.
  const introduced = useRef(null);
  useEffect(() => {
    const secret = friendSecret();
    if (dialog !== "friends" || !friends.me || !room || local || g.phase !== "lobby" || !g.players[seat] || g.players[seat].kid) return;
    if (introduced.current === room.code + secret) return;
    introduced.current = room.code + secret;
    dress(seat, g.players[seat].kit);
  }, [dialog, friends.me?.name, room?.code]);
  // The nickname is also the name in the games.
  function named(name) {
    save("user", { ...prefs("user", { kit: 0 }), name });
    setUser((u) => ({ ...u, name }));
  }
  // With a nickname, the server first checks that it is free.
  async function rename(name) {
    if (friends.me) {
      if (!(await friends.act("rename", { name }))) return;
    } else named(name);
    pop("Pseudo changé : " + name);
  }
  // The record of precision shooting stays on this device, and follows the Google account.
  function keepRecord(n) {
    best.current = n;
    setRecord(n);
    save("tir", n);
  }
  // Same thing for the levels passed. They never go down.
  function keepLevel(n) {
    if (n <= climbed.current) return;
    climbed.current = passedOf(n);
    setPassed(climbed.current);
    save("campagne", climbed.current);
  }
  // « Les 100 défis »: they never go down either, and the stars of two devices add up.
  function keepCent(passed, stars) {
    const next = { passed: Math.max(centOf(passed), descended.current.passed), stars: joinStars(stars, descended.current.stars) };
    if (next.passed === descended.current.passed && next.stars === descended.current.stars) return false;
    descended.current = next;
    setCent(next);
    save("cent", next.passed);
    save("cent-etoiles", next.stars);
    return true;
  }
  // Puts the boules of the player of this device on the ground, in a game played here.
  function dressed(game, boules = collection.set) {
    const [p, ...others] = game.players;
    return p.bot
      ? game
      : { ...game, players: [{ ...p, level: collection.level, boules, atelier: collection.atelier, maillot, sac, geste: gestureId, pointage: pointId, ...wornLook(prefs("perso", null), collection.earned()) }, ...others] };
  }
  // Brings the profile to the seat of this player, once it is closed. On one device, the first seat:
  // its ring serves every mène. A room that has started keeps what everyone came with.
  function present() {
    const p = g?.players[seat];
    if (!p || p.bot || p.kid || (!local && g.phase !== "lobby")) return;
    const next = {
      ...p,
      name: user.name.trim() || p.name,
      level: collection.level,
      boules: collection.set,
      atelier: collection.atelier,
      rond,
      but,
      maillot,
      sac,
      ...wornLook(perso, collection.earned()),
      geste: gestureId,
      pointage: pointId,
      ...collection.news({ boules: collection.set, rond }),
      // A ring already presented in this game stays so.
      ...(local && live && p.rond === rond && { rondNew: p.rondNew }),
    };
    if (Object.keys(next).every((key) => JSON.stringify(next[key]) === JSON.stringify(p[key]))) return;
    if (local) commit({ ...room, game: { ...g, players: [next, ...g.players.slice(1)] } });
    else send({ ...next, action: "kit" });
  }
  function playTir() {
    const name = user.name.trim() || names[0];
    const game = dressed({ ...startTir(name, drawMap(map), record), rond, but });
    commit({ local: true, game, me: -1, version: 1 });
    if (map === anyMap) setDrawn(game.map);
    setDialog(null);
  }
  function playLevel(level) {
    // Another tab may have gone further.
    keepLevel(passedOf(prefs("campagne", 0)));
    if (level > climbed.current + 1) return;
    const name = user.name.trim() || names[0],
      game = startTir(name, null, record, 0, { level, fresh: level > climbed.current });
    commit({ local: true, game: { ...dressed(game), rond, but }, me: -1, version: 1 });
    setDialog(null);
  }
  function playCent(n) {
    // Another tab may have gone further.
    keepCent(centOf(prefs("cent", 0)), prefs("cent-etoiles", ""));
    const { passed } = descended.current;
    if (n > passed + 1) return;
    const game = startCent(user.name.trim() || names[0], n, 0, { fresh: n > passed, ...losses()[n] });
    commit({ local: true, game: { ...dressed(game), rond, but }, me: -1, version: 1 });
    setDialog(null);
  }
  function chooseDrill(change) {
    const next = { ...drill, ...change };
    setDrill(next);
    save("entrainement", next);
  }
  function playDrill() {
    const game = startDrill(user.name.trim() || names[0], drawMap(map), drill);
    commit({ local: true, game: { ...dressed(game), rond, but }, me: -1, version: 1 });
    if (map === anyMap) setDrawn(game.map);
    setDialog(null);
  }
  // Tries lost on each challenge. `cent-essais`: by the numbers used until 27 December 2026.
  const losses = () => lossesOf(prefs("cent-pertes", null), prefs("cent-essais", null));
  // The end of a try: what it brings, and how many were lost on this one, for the clues.
  function closeCent(game) {
    const { no: n, mirror } = game.cent;
    if (mirror) return;
    save("cent-pertes", { ...losses(), [n]: triesOf(game) });
    const { stars } = descended.current;
    if (keepCent(outcomeOf(game) ? n : 0, wise(game) ? withStar(stars, n) : stars)) friends.keepRecord();
  }
  // The attempt is kept from the first look at the ground: leaving the game does not give another one.
  function keepDefi(game) {
    setDefi(game);
    save("defi", game);
  }
  // Every challenge played: two devices, or two tabs, add up.
  function keepDays(value) {
    days.current = joinDays(joinDays(prefs("defis", ""), days.current), value);
    save("defis", days.current);
  }
  function playDefi() {
    // An attempt made in another tab counts too.
    const begun = attemptOf(prefs("defi", defi)),
      game = begun ?? { ...startDefi(user.name.trim() || names[0], drawMap(map)), rond, but };
    keepDefi(game);
    commit({ local: true, game: dressed(game), me: -1, version: 1, skip: game.last?.id });
    if (!begun && map === anyMap) setDrawn(game.map);
    changeURL(null);
    setDialog(null);
  }
  function connect(e) {
    e.preventDefault();
    if (dialog === "join" && forChild) return enter("join", code, {}, { child: true });
    const who = { ...user, name: user.name.trim() || firstName.trim() };
    setUser(who);
    save("user", who);
    enter(dialog, code, who);
  }
  // A friend called this player by nickname: that is the name to show in the room.
  async function joinFriend(code, who) {
    const known = await friends.known(),
      mine = [known?.partie, ...(known?.tournois ?? [])].find((one) => one?.code === code);
    // The teammate of a tournament calls, or someone came into the room this player opened on another device: the
    // place is already theirs.
    if (mine) return comeBack({ code, token: mine.seat });
    enter("join", code, { ...who, name: known?.name ?? who.name });
  }
  // From the list of open rooms. Someone without a name first gets the screen where to type it.
  function joinOpen({ code, cup }) {
    if (cup) {
      // As when creating one: the nickname is what gives the tournament back later.
      if (friends.me) return enter("join", code, { ...user, name: friends.me.name }, { cup });
      open("friends");
      return pop("Pour un tournoi, choisis d’abord ton pseudo.");
    }
    if (forChild) return enter("join", code, {}, { child: true });
    const who = { ...user, name: user.name.trim() || firstName.trim() };
    if (!who.name && dialog !== "join") {
      setCode(code);
      return open("join");
    }
    setUser(who);
    save("user", who);
    enter("join", code, who);
  }
  // `child`: a child holds this device. Nothing of the grown-up it belongs to goes with them.
  // `cup`: the room is a co-op tournament.
  async function enter(action, code, who, { child = false, cup = false } = {}) {
    if (lock.current) return;
    const token =
      (action === "join" && seats()[code]?.token) || newToken();
    setBusy(true);
    lock.current = true;
    try {
      const data = await request({
        action,
        code,
        size,
        map,
        goal: goalFor(size),
        chrono,
        // The captain can then pick the teams in the room.
        draw: true,
        cup,
        token,
        ...(child
          ? { kid: true }
          : { ...who, ...collection.dress(), name: who.name?.trim() || names[Math.floor(Math.random() * 6)] }),
      });
      commit({ ...data, token, stamp: Date.now() });
      setDialog(null);
      changeURL(data.code);
      if (action === "join") friends.seen(data.code);
      if (cup) friends.renew();
    } catch (e) {
      pop(e.message);
      if (!dialog) changeURL(null);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function enterChild() {
    sealed.current = true;
    noticeSet("");
    save("enfant", true);
    setChildish(true);
    setMenu(null);
    open(null);
  }
  function leaveChild() {
    sealed.current = false;
    save("enfant", false);
    setChildish(false);
  }
  // Solo or Multi. When the other device already waits, straight to its drawing.
  function openChild(mode) {
    setMissed(false);
    // As in the other modes, every new game starts with a map drawn at random.
    setKidMap(kidMapOf());
    setRival(mode === "solo" ? "bot" : nearGames.length ? "far" : "adult");
    setMenu(mode);
  }
  // Back to where the drawing of the other device is asked for.
  function leaveFar() {
    exitRoom();
    setRival("far");
    setMenu("multi");
  }
  function playChild() {
    if (rival === "far") return enterFar({ action: "create", kid: kidSeat, map: kidMap });
    const game = startKid(kidMap, rival === "adult");
    commit({ local: true, game, me: -1, version: 1 });
    if (game.anywhere) setDrawn(game.map);
  }
  // On two devices. Neither a name nor a nickname goes with it.
  async function enterFar(op) {
    if (lock.current) return;
    const token = newToken(),
      sid = sessionId.current;
    lock.current = true;
    setBusy(true);
    setMissed(false);
    try {
      const data = await request({ ...op, token });
      if (sid === sessionId.current) commit({ ...data, token, stamp: Date.now() });
    } catch {
      setMissed(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function answerInvite(code) {
    if (sealed.current) return;
    const now = current.current;
    if (now?.code === code) return;
    if (now) {
      setCalled(code);
      setDialog("called");
    } else {
      setDialog(null);
      joinFriend(code, prefs("user", user));
    }
  }
  // The notification was touched while the game was open.
  const answer = useRef(answerInvite),
    heard = useRef(null);
  useEffect(() => {
    answer.current = answerInvite;
    // It has just rung on this device, while the game is on screen. The room on screen speaks for itself.
    heard.current = (rung) => {
      if (sealed.current || current.current?.code === rung.code) return;
      // The banner has its own button.
      setNews({ ...rung, body: rung.body.replace(/ Touche pour [^.]*\.$/, "") });
      if (!current.current) friends.renew();
    };
  });
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return;
    const hear = ({ data }) => {
      if (data?.invite) answer.current(data.invite);
      else if (data?.rung) heard.current(data.rung);
    };
    worker.addEventListener("message", hear);
    worker.startMessages();
    return () => worker.removeEventListener("message", hear);
  }, []);
  // Back to a seat this player already has: { code, token }. `invite`: the room asked for in the address.
  async function comeBack(prior, invite) {
    setResume(prior);
    const sid = sessionId.current;
    try {
      const data = await request({ ...prior, action: "poll" });
      if (sid !== sessionId.current) return;
      commit({ ...prior, ...data, stamp: Date.now(), skip: data.game?.seq });
      setResume(null);
      changeURL(prior.code);
    } catch (e) {
      if (sid !== sessionId.current) return;
      setResume(null);
      if ([404, 403].includes(e.status)) {
        putSession(null);
        dropSeat(prior.code);
        setClosed((codes) => [...codes, prior.code]);
      }
      if (invite) {
        setCode(invite);
        setDialog("join");
      } else pop(e.message);
    }
  }
  // The state goes to the account after the boules of the player and when it is their turn, one at a time.
  function keepSolo({ game, version }, options) {
    const { id } = game,
      line = kept.current;
    line.version = version;
    const work = line.line.then(async () => {
      const known = await friends.solo("solo", { id, version, game }, options);
      if (!known.saved) await catchUp(id, known);
    });
    // Without network, the next state replaces this one.
    line.line = work.catch(() => {
      line.moment = null;
      line.version = 0;
    });
    return work;
  }
  // Over or left: no device offers it any more, and its experience is not counted again.
  function endSolo(id) {
    setClosed((ids) => [...ids, id]);
    kept.current.line = kept.current.line.then(() => friends.solo("solo", { id, game: null })).catch(() => {});
  }
  // The game on screen went further on another device: `known` is what the account says.
  async function catchUp(id, known) {
    const here = () => current.current?.local && current.current.game.id === id && current.current;
    if (!here() || here().game.phase === "won") return;
    if (known.over) {
      setClosed((ids) => [...ids, id]);
      exitRoom(true);
      return pop("Cette partie s’est terminée sur ton autre appareil.");
    }
    const { version, game } = await friends.solo("open", { id }),
      now = here();
    if (!game || !now || version < now.version || JSON.stringify(game) === JSON.stringify(now.game)) return;
    kept.current.moment = momentOf(game);
    kept.current.version = version;
    commit({ ...now, game, version, called: false });
    pop("La partie a continué sur ton autre appareil : la voici.");
  }
  // One of `offers`. The game on screen, if any, is first put safely on the account or stays in its room.
  async function takeUp(one) {
    if (lock.current) return;
    const old = current.current;
    lock.current = true;
    setBusy(true);
    try {
      let next = one.code && { code: one.code, token: one.seat };
      if (!next) {
        const { game, version } = await friends.solo("open", { id: one.id });
        if (!game) {
          setClosed((ids) => [...ids, one.id]);
          return pop("Cette partie est déjà terminée.");
        }
        next = { local: true, game, version, me: -1, skip: game.last?.id };
      }
      if (old) {
        if (old.local && isKept(old.game) && friends.me?.google) await keepSolo(old);
        // The page opens again on the other game, like after a reload.
        putSession({ ...next, asked: true });
        changeURL(next.code);
        return location.reload();
      }
      if (next.local) {
        kept.current.moment = momentOf(next.game);
        kept.current.version = next.version;
        commit(next);
      } else {
        lock.current = false;
        await comeBack(next);
      }
    } catch {
      pop("Connexion impossible. Réessaie.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  // `over`: the game already ended elsewhere, the account knows.
  function exitRoom(over) {
    const old = current.current;
    sessionId.current++;
    setResume(null);
    setBusy(false);
    lock.current = false;
    // Leaving for good once a point is scored is a defeat. Closing the game is not: the seat waits.
    if (old?.game && !old.local && !old.game.kid && collection.quit(old.game, old.me, cutFor(old.game, old.away))) friends.keepRecord();
    if (old && !old.local)
      request({ token: old.token, code: old.code, action: "leave" }).catch(
        () => {},
      );
    if (over !== true && old?.local && isKept(old.game) && friends.me?.google) endSolo(old.game.id);
    commit(null);
    setDialog(null);
    setEdit(null);
    changeURL(null);
    setCode("");
  }
  // Leaves a tournament for later: the place stays, on the account too. Only `exitRoom` gives it up.
  function setAside() {
    sessionId.current++;
    setBusy(false);
    lock.current = false;
    putSession(null);
    current.current = null;
    setRoom(null);
    setDrawn(null);
    setDialog(null);
    setEdit(null);
    changeURL(null);
    setCode("");
    friends.renew();
  }
  function updateNet(res, prev) {
    const c = current.current;
    if (
      !c ||
      c.token !== prev.token ||
      c.code !== prev.code ||
      res.version < c.version
    )
      return;
    if (
      (res.game && res.version !== c.version) ||
      String(res.away) !== String(c.away) ||
      // The time of the turn has moved: someone sees the terrain at last.
      Math.abs(c.stamp + c.timeLeft - Date.now() - res.timeLeft) > 1500
    )
      commit({ ...c, ...res, stamp: Date.now() });
  }
  // Said on the way, while something else is being done: it neither waits, nor holds the next action, nor complains.
  function mention(op) {
    const prev = current.current;
    if (!prev || prev.local) return;
    const { code, token, version } = prev;
    request({ code, token, version, ...op }).then((result) => updateNet(result, prev), () => {});
  }
  async function send(op) {
    const prev = current.current;
    if (!prev || lock.current) return false;
    const g = prev.game,
      again = op.action === "again" && !g.kid && !g.tir && !isLaidOut(g);
    // A level may have been passed since the start: the return game is played with what the player has now.
    if (again && !prev.local) op = { ...collection.dress(), ...op };
    if (prev.local) {
      const game = structuredClone(g);
      if (again) {
        const look = collection.dress();
        delete look.stats;
        game.looks = { 0: look };
      }
      try {
        perform(
          game,
          op,
          // The player of this device has the first seat.
          ["role", "replay"].includes(op.action) ? 0 : ["start", "again"].includes(op.action) ? g.host : g.turn,
        );
        if (game.tir?.level) {
          // Kept as soon as the goal is reached, even if the player leaves before the result.
          if (standingOf(game).passed && game.tir.level > climbed.current) {
            keepLevel(game.tir.level);
            friends.keepRecord();
          }
        } else if (game.tir && game.phase === "won" && total(game) > best.current) {
          keepRecord(total(game));
          friends.keepRecord();
        }
        if (game.drill) chooseDrill(keptOf(game));
        if (game.cent && game.phase !== "play" && g.phase === "play") closeCent(game);
        if (game.defi) {
          keepDefi(game);
          if (isDone(game) && !isDone(g)) {
            keepDays(withDay("", game.defi.n, scoreOf(game)));
            friends.keepDefi({ n: game.defi.n, points: scoreOf(game) });
          }
        }
        commit({
          ...prev,
          game,
          version: prev.version + 1,
          called: ["role", "replay"].includes(op.action) ? prev.called : op.action === "call",
        });
        return true;
      } catch (e) {
        pop(e.message);
        return false;
      }
    }
    const { code, token, version } = prev;
    lock.current = true;
    setBusy(true);
    try {
      const result = await request({ code, token, version, ...op });
      updateNet(result, prev);
      return true;
    } catch (e) {
      pop(e.message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  // On the same screen, nobody has played in time: the computer throws this boule.
  function expire() {
    const prev = current.current;
    if (!prev?.local || !isLive(prev.game) || prev.game.players[prev.game.turn].bot) return;
    const game = structuredClone(prev.game);
    if (game.cent) {
      performCent(game, { action: "late" });
      if (game.phase !== "play") closeCent(game);
    } else autoplay(game);
    commit({ ...prev, game, version: prev.version + 1, called: false });
  }
  const slots = g?.players.filter((p) => !p).length;
  // What a finished game brings to the player of this device. On the same screen, the first seat.
  const seat = local ? 0 : me,
    // Said before leaving, when it would count.
    cost = g && !local && isQuit(g, seat, cutFor(g, room.away)) ? " Elle comptera comme une défaite." : "",
    // Training never ends, and brings nothing.
    over = g && !g.drill && (g.phase === "won" || (isLaidOut(g) && isDone(g)));
  // A gift just earned: its parcel comes once the player has seen how the try ended. The state is over as soon as the
  // last boule leaves the hand, so the end screen gives the start.
  const reward = over && resting ? modeOf(g) : null;
  useEffect(() => {
    if (!reward || !parcelsOf(reward, collection.earned(), unwrapped).length) return;
    const wait = setTimeout(() => showParcel(reward), 1500);
    return () => clearTimeout(wait);
  }, [reward, g?.id]);
  // The gift stays on screen once opened, although it no longer waits.
  function showParcel(mode) {
    const [gift] = parcelsOf(mode, collection.earned(), unwrapped);
    setParcel(gift ? { mode, gift } : null);
  }
  function unwrap(id) {
    const next = [...new Set([...[prefs("cadeaux", [])].flat(), id])];
    setUnwrapped(next);
    save("cadeaux", next);
  }
  // What the game brought besides the gifts: the bag of the player, after their parcels.
  const sacking = !!over && resting && !parcel && !dialog && !g.kid && !g.players[seat]?.kid && !(reward && parcelsOf(reward, collection.earned(), unwrapped).length);
  useEffect(() => {
    if (!sacking || haul) return;
    const wait = setTimeout(() => {
      const list = collection.haul();
      if (list.length) setHaul(list);
    }, 1500);
    return () => clearTimeout(wait);
  }, [sacking, g?.id]);
  // A return game does not wait for it: what was not taken out comes at the next end.
  useEffect(() => {
    if (over) return () => setHaul(null);
  }, [!over]);
  function putOn({ id, slot, key }) {
    if (Object.hasOwn(engravings, slot)) {
      collection.engrave({ [slot]: key });
      return tellAccount();
    }
    const row = { boules: collection.choose, rond: chooseRing, but: chooseJacket, maillot: chooseShirt, sac: chooseBag }[slot];
    if (row) {
      row(id);
      return tellAccount();
    }
    const look = { ...perso, [slot]: id.split(":")[1] };
    setPerso(look);
    save("perso", look);
    save("perso-neuf", true);
    friends.keepPerso();
  }
  function wearGift({ id, slot }) {
    if (slot === "rond") chooseRing(id);
    else if (slot === "but") chooseJacket(id);
    else if (slot === "maillot") chooseShirt(id);
    else collection.choose(id);
    tellAccount();
    showParcel(parcel.mode);
  }
  const giftCard = (mode) => {
    const state = collection.earned();
    return <GiftCard mode={mode} state={state} waiting={parcelsOf(mode, state, unwrapped).length} open={() => showParcel(mode)} />;
  };
  // What the account just said about the games of the other devices.
  function hearSolos() {
    const { google, solos = [], ended = [] } = friends.me ?? {};
    if (!google) return;
    if (ended.length) collection.close(ended);
    if (sealed.current) return;
    const { local, game: g, version } = current.current ?? {};
    for (const { id } of solos) if (id !== g?.id && collection.isDone(id)) endSolo(id);
    if (!local || !isKept(g)) return;
    const mine = solos.find((one) => one.id === g.id);
    if (ended.includes(g.id)) catchUp(g.id, { over: true });
    else if (mine?.version > version) catchUp(g.id, mine).catch(() => {});
    // The latest save did not get there, or the account has just been connected.
    else if (!(mine?.version >= version)) keepSolo(current.current).catch(() => {});
  }
  useEffect(() => {
    // After the experience of a game that ends here is counted.
    const soon = setTimeout(hearSolos);
    return () => clearTimeout(soon);
  }, [friends.me]);
  useEffect(() => {
    if (!local || !g || !friends.me?.google || sealed.current) return;
    if (!isKept(g)) {
      // The one of before a return game was ended with its result.
      if (g.phase === "won" && isKept({ ...g, phase: "play" }) && !closed.includes(g.id)) queueMicrotask(() => endSolo(g.id));
      return;
    }
    const moment = momentOf(g);
    if (!moment || moment === kept.current.moment) return;
    kept.current.moment = moment;
    keepSolo(room).catch(() => {});
  }, [room, !!friends.me?.google]);
  // The page closes or goes to the background between two saves, while computers play.
  useEffect(() => {
    const hide = () => {
      const now = current.current;
      if (document.hidden && now?.local && friends.me?.google && !sealed.current && isKept(now.game) && now.version > kept.current.version)
        keepSolo(now, { keepalive: true }).catch(() => {});
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  });
  // This device opens on its own game, while another one was played elsewhere.
  useEffect(() => {
    // At home, the card has said it.
    if (friends.me && !room && !resume) asked.current = true;
    if (asked.current || !friends.me || !room || dialog || resume || childish !== false || drawn) return;
    if (g.phase === "won" || (local && !isKept(g) && g.phase !== "lobby") || g.tir || isLaidOut(g)) return;
    if (!worthAsking(offers, { local, played: played.current })) return;
    const soon = setTimeout(() => {
      asked.current = true;
      setDialog("others");
    });
    return () => clearTimeout(soon);
  }, [friends.me, room?.code, g?.id, dialog, resume, drawn]);
  useEffect(() => {
    if (over && !g.kid && !g.players[seat]?.kid && seat >= 0 && g.players[seat] && !g.players[seat].bot && collection.count(g, seat, local))
      friends.keepRecord();
  }, [over, g?.id, seat]);
  // New boules or a new ring are only new once.
  const shown = live && !g.kid && seat >= 0 ? shownBy(g, seat).join() : "";
  useEffect(() => {
    if (shown) collection.shown(shown.split(","));
  }, [shown]);
  useEffect(() => {
    if (!room || local) return;
    const link = follow({
      current: () => current.current,
      poll: (c) =>
        request({
          action: "poll",
          token: c.token,
          code: c.code,
          version: c.version,
        }),
      receive: updateNet,
      reacted: reactions.show,
      told: reactions.tell,
      typed: reactions.type,
      shown: addPing,
      gone(message) {
        commit(null);
        changeURL(null);
        setDialog(null);
        pop(message);
      },
      trouble: () => pop("Réseau en balade… reconnexion en cours."),
    });
    line.current = link;
    reactions.clear();
    return () => {
      line.current = null;
      link.stop();
    };
  }, [room?.code, local]);
  const entered = useRef(null);
  useEffect(() => {
    if (!local || !isLive(g) || !g.players[g.turn].bot || dialog || drawn || !staged || reviewing) return;
    // The first computer to play lets the entrance of the players finish.
    const entrance = entered.current === g.id ? 0 : entranceOf(g),
      // Whether the throw has yet to be shown. After its slow motion, everyone has seen it twice.
      after = !room.called && !isReplayed(g);
    const t = setTimeout(
      () => {
        entered.current = g.id;
        send(tracing(g) ? { action: "circle", spot: automaticCircle() } : { action: "throw", aim: g.cent ? botAim(g) : automatic(g) });
      },
      // A call follows no throw, so there is no animation to wait for.
      Math.max((after ? durationFor(g) : 0) + Math.max(pauseOf(g), after ? Math.max(cheerOf(g), waitOf(g)) : 0), entrance),
    );
    return () => clearTimeout(t);
  }, [room, dialog, drawn, staged, reviewing]);
  // Online, the server waits for everyone to see the terrain before it plays or counts the time of the turn.
  function onStage(on) {
    setStaged(on);
    const prev = current.current;
    if (!on || !prev || prev.local || prev.game.round > 1) return;
    const { code, token, version } = prev;
    request({ action: "here", code, token, version }).then((state) => updateNet(state, prev), () => {});
  }
  function seePlayer(i) {
    setSeen({ i, name: g.players[i].name });
    visit("player");
  }
  function seeFriend(friend) {
    setSeen({ friend });
    visit("player");
  }
  // The teams may be drawn again while a profile is open: it follows the player, and closes when they leave.
  const at = (i) => g?.players[i]?.name === seen?.name,
    seenAt = !seen || seen.friend ? -1 : at(seen.i) ? seen.i : (g?.players.findIndex((_, i) => at(i)) ?? -1);
  useEffect(() => {
    if (dialog !== "player" || seen.friend || seenAt >= 0) return;
    const gone = setTimeout(() => open(null));
    return () => clearTimeout(gone);
  }, [dialog, seenAt]);
  function editSeat(i) {
    // A tête-à-tête leaves no role to choose.
    if (g.size === 1) return visit("gear");
    setEdit({ i, ...g.players[i] });
    setDialog("edit");
  }
  async function applyEdit(e) {
    e.preventDefault();
    if (await dress(edit.i, edit.kit)) setDialog(null);
  }
  // The player of this device, at the seat `i`, with the role `kit` and what the profile says.
  // `picked`: the role was chosen by hand, which takes the place of a draw.
  async function dress(i, kit, picked = false) {
    const p = {
      name: user.name.trim() || g.players[i].name.trim() || names[0],
      kit,
      bot: false,
      boules: collection.set,
      atelier: collection.atelier,
      level: collection.level,
      rond,
      but,
      maillot,
      sac,
      ...wornLook(perso, collection.earned()),
      geste: gestureId,
      pointage: pointId,
      ...collection.news({ boules: collection.set, rond }),
    };
    if (local) {
      const game = structuredClone(g);
      game.players[i] = p;
      assignRoles(game, i, true);
      commit({ ...room, game });
    } else if (!(await send({ ...p, action: "kit", picked }))) return false;
    if (g.size > 1) {
      const u = { ...user, kit: p.kit };
      setUser(u);
      save("user", u);
    }
    return true;
  }
  const invite = () =>
    shareIt(
      roomCall(room.code, isCup(room.game), location.origin + location.pathname + "?salon=" + room.code),
      "Lien copié, fais tourner !",
    );
  // Teammates by role, for the player being edited.
  // Online, the teams may be drawn again while the dressing room is open: the seat follows the player.
  const edited = edit && (local ? edit.i : me),
    holders = {};
  if (edit)
    g?.players.forEach((p, i) => {
      if (p && i !== edited && i % 2 === edited % 2) holders[p.kit] = p.name;
    });
  const profileRow = (
    <ProfileRow
      name={user.name}
      collection={collection}
      rond={rond}
      open={() => visit("gear")}
    />
  );
  const tipCheck = (
    <label className="botcheck tipcheck">
      <Lightbulb />
      <span>
        Astuces pour débutants
        {!local && <small>Sur ton écran seulement</small>}
      </span>
      <input type="checkbox" checked={tips} onChange={toggleTips} />
    </label>
  );
  const nameInput = (val, on) => (
    <label className="label">
      Ton pseudo
      <input
        maxLength={16}
        autoComplete="nickname"
        value={val}
        placeholder="Marcel"
        onChange={(e) => on(e.target.value)}
      />
    </label>
  );
  return (
    <div
      className={
        "club " + (live && !drawn ? "live" : !room && !dialog ? "home" : "setup")
      }
    >
      {(!live || drawn) && (
        <>
          <picture className="art">
            <source media="(max-aspect-ratio: 4/5)" srcSet="/phone.webp" />
            <img src="/art.webp" alt="" fetchPriority="high" />
          </picture>
          <div className="haze" />
        </>
      )}
      {!live && childish && room && (
        <KidWait g={g} sign={room.sign} other={nearGames.length > 0} leave={leaveFar} sound={sound} toggle={toggle} />
      )}
      {!live && childish && !room && menu && (
        <KidHome
          mode={menu}
          back={() => setMenu(null)}
          rival={rival}
          setRival={(who) => {
            setMissed(false);
            setRival(who);
          }}
          seat={kidSeat}
          setSeat={setKidSeat}
          near={nearGames[0]}
          join={(sign) => enterFar({ action: "join", code: nearGames[0].code, sign })}
          missed={missed}
          busy={busy}
          map={kidMap}
          setMap={setKidMap}
          play={playChild}
          sound={sound}
          toggle={toggle}
        />
      )}
      {!live && childish !== null && !small && !(childish && (room || menu)) && (
        <header className="header">
          {room ? (
            <div className="location">
              <MapPin size={20} fill="#ffca16" />
              <span>
                Vieux-Port<i>, Marseille</i>
              </span>
            </div>
          ) : (
            <div className="homewho">
              {!childish && <PlayerChip collection={collection} name={user.name} open={() => visit("profile")} />}
              <KidSwitch
                on={childish}
                change={(on) => (on ? enterChild() : leaveChild())}
                hint={() => tell("Parents : maintenez l’interrupteur 2 secondes.")}
              />
            </div>
          )}
          <div className="toolset">
            {room && (
              <button
                className={"round rulebtn " + (friends.news ? "news" : "")}
                aria-label={friends.news ? "Amis, du nouveau" : "Amis"}
                onClick={() => open("friends")}
              >
                <UserRoundPlus />
                <span>Amis</span>
              </button>
            )}
            {!childish && (
              <button
                className={"round " + (room ? "rulebtn" : "")}
                aria-label="Comment jouer"
                title="Comment jouer"
                onClick={() => open("rules")}
              >
                {room ? <BookOpen /> : <CircleHelp />}
                {room && <span>Comment jouer</span>}
              </button>
            )}
            <button
              className="round"
              aria-label={sound ? "Couper le son" : "Activer le son"}
              onClick={toggle}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {canExpand && (
              <button
                className="round"
                aria-label={full ? "Quitter le plein écran" : "Plein écran"}
                onClick={expand}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
            {!childish && app.os && !app.suggest && (
              <button
                className="round"
                aria-label="Installer le jeu"
                onClick={install}
              >
                <Download />
              </button>
            )}
          </div>
        </header>
      )}
      {!room && !(childish && menu) && (
        <main className="landing">
          <h1 className="logo">
            <img
              src="/logo.webp"
              width="1683"
              height="935"
              alt="Pastaga Club"
              fetchPriority="high"
            />
            <i className="star s1" />
            <i className="star s2" />
          </h1>
          {childish ? <KidMenu go={openChild} call={nearGames.length > 0} /> : (
          <HomeMenu
            at={menu}
            go={(to) => {
              setMenu(to);
              // Someone may have just left their computer, with this screen already open.
              if (to === "multi") friends.refresh();
            }}
            waiting={openGames.length}
            news={friends.news}
            local={() => localSetup(size, anyMap)}
            drill={() => prepare("drill")}
            defi={() => prepare("defi")}
            cent={() => prepare("cent")}
            create={() => prepare("create")}
            join={() => {
              setCode("");
              open("join");
            }}
            cup={() => {
              friends.renew();
              open("cup");
            }}
            friends={() => open("friends")}
            dress={() => dressUp()}
            slate={() => visit("ardoise")}
          />
          )}
        </main>
      )}
      {!room && !dialog && !resume && !childish && offers.length > 0 && (
        <BackCard
          games={offers}
          busy={busy}
          resume={takeUp}
          close={() => setClosed([...closed, ...offers.map((one) => one.code ?? one.id)])}
        />
      )}
      {!room && !dialog && !resume && !childish && !offers.length && !news?.code && friends.invite && (
        <InviteCard
          invite={friends.invite}
          busy={busy}
          join={() => answerInvite(friends.invite.code)}
          close={() => friends.seen(friends.invite.code)}
        />
      )}
      {!room && !dialog && !resume && !childish && !offers.length && !friends.invite && update && (
        <div className="updatecard">
          <UpdateButton />
        </div>
      )}
      {!room && !dialog && !resume && !childish && !menu && !offers.length && !friends.invite && !update && openGames.length > 0 && (
        <OpenGameCard games={openGames} busy={busy} join={joinOpen} all={() => open("join")} />
      )}
      {!room && !dialog && !resume && !childish && !menu && !offers.length && !friends.invite && !update && !openGames.length && app.suggest && (
        <InstallCard app={app} install={install} close={app.later} />
      )}
      {room && !live && !childish && small && (
        <KidRoom g={g} away={room.away} leave={() => open("exit")} sound={sound} toggle={toggle} />
      )}
      {room && !live && !childish && !small && (
        <main className="lobby">
          <div className={local ? "panel match-prep" : "panel wide"}>
            <button
              className="round close"
              onClick={() => (local ? exitRoom() : open("exit"))}
              aria-label="Quitter le salon"
            >
              <X />
            </button>
            {!local && (
              <div className="eyebrow">
                {isCup(g) ? "Tournoi à deux" : `Salon en ligne · ${mapName(g.map)} · Premier à ${goalOf(g.goal)}`}
                {chronoOf(g.chrono) && ` · ${chronoText(g.chrono)}`}
              </div>
            )}
            <h2>{local ? "Préparer la partie" : isCup(g) ? "Ton équipe" : formats[g.size].name + " entre amis"}</h2>
            {local ? (
              <MatchOptions
                size={g.size}
                crew={crewText(g)}
                map={mapChoiceOf(g.map)}
                onSize={(n) => localSetup(n, g.map)}
                openMaps={() => visit("maps")}
              />
            ) : (
              <div className="share">
                <div>
                  <small>Code du salon</small>
                  <span>{room.code}</span>
                </div>
                <button onClick={invite} className="btn gold compact">
                  <Share2 />
                  Inviter
                </button>
              </div>
            )}
            {!local && slots > 0 && (
              <FriendInvites
                friends={friends}
                room={room}
                open={() => open("friends")}
              />
            )}
            {!local && slots > 0 && !g.players[me]?.kid && <ArrivalBell friends={friends} />}
            {!local && g.size === 1 && <FaceOff g={g} me={me} rivals={room.rivals} />}
            {isCup(g) ? (
              <CupLobby g={g} busy={busy} host={host} start={() => send({ action: "start" })}>
                <div className="teams">
                  <section className="team t0 alone">
                    {[0, 2].map((i) => (
                      <Seat
                        key={i}
                        p={g.players[i]}
                        lot={g.lot === true}
                        look={g.players[i] && { set: seriesFor(g, i, g.players[i].kit), kit: g.players[i].kit, team: 0 }}
                        host={g.host === i}
                        me={me === i}
                        away={room.away?.[i]}
                        edit={me === i ? () => editSeat(i) : null}
                        see={g.players[i] ? () => seePlayer(i) : null}
                        remove={g.players[i] && host && i !== me ? () => send({ action: "remove", index: i }) : null}
                      />
                    ))}
                  </section>
                </div>
                {hasRole(g, seat) && (
                  <RolePick
                    g={g}
                    seat={seat}
                    busy={busy}
                    pick={(kit) => dress(seat, kit, true)}
                    draw={() => send({ action: "lot" })}
                  />
                )}
              </CupLobby>
            ) : (
            <div className={local ? "match-roster" : undefined}>
              {!local && g.size > 1 && <TeamsChoice draw={!!g.draw} host={host} busy={busy} send={send} />}
              <Teams
                g={g}
                local={local}
                me={me}
                away={room.away}
                edit={editSeat}
                see={seePlayer}
                send={send}
          mention={mention}
                add={(i) => localSeat(i, bot(i))}
                drop={(i) => localSeat(i, null)}
              />
              {hasRole(g, seat) && <RolePick g={g} seat={seat} busy={busy} pick={(kit) => dress(seat, kit)} />}
              {!local && (
                <p className="note">
                  {slots
                    ? (slots === 1 ? "Il reste une place." : slots + " places libres.") +
                      " Ce salon se voit aussi à l’accueil."
                    : "Au complet, les collègues !"}
                  <br />
                  {g.map === anyMap ? "Le terrain" : "Le sol"} : {groundNote(mapChoiceOf(g.map)).toLowerCase()}.
                </p>
              )}
              {!local && g.players.some((p) => p?.kid) && (
                <p className="note">Un enfant joue : le jeu l’aide, il ne voit pas le chat, et la partie ne compte dans les stats de personne.</p>
              )}
              {!local && !host && (
                <button type="button" className="link childlink" disabled={busy} onClick={() => send({ action: "kit", kid: true })}>
                  <KidFace />
                  C’est un enfant qui joue ici
                </button>
              )}
              {local ? (
                <MoreSettings
                  text={[
                    `Premier à ${goalOf(g.goal)}`,
                    chronoOf(g.chrono) && chronoText(g.chrono),
                    levelName(g) && `Ordis ${levelName(g)}`,
                    `${tips ? "Avec" : "Sans"} astuces`,
                  ].filter(Boolean).join(" · ")}
                >
                  <GoalChoice goal={goalOf(g.goal)} change={chooseGoal} />
                  <ChronoChoice chrono={chronoOf(g.chrono)} change={chooseChrono} local />
                  {levelName(g) && <LevelChoice level={levelOf(g.level)} change={chooseLevel} />}
                  {tipCheck}
                </MoreSettings>
              ) : (
                tipCheck
              )}
              {host ? (
                <button
                  disabled={busy}
                  className="btn gold"
                  onClick={() =>
                    slots && !local ? open("fill") : send({ action: "start", gaps: !!local })
                  }
                >
                  <Play fill="currentColor" />
                  {slots && !local && g.players.length - slots < 2 ? "Jouer avec des ordis" : "Lancer la partie"}
                </button>
              ) : (
                <div className="waiting">
                  {g.players[g.host]?.name} lance la partie.
                </div>
              )}
            </div>
            )}
            {update && <UpdateButton />}
          </div>
        </main>
      )}
      {live && drawn && (
        <Roulette map={drawn} from={g.kid ? kidMaps : undefined} note={g.kid ? "" : groundNote(mapOf(drawn))} done={() => setDrawn(null)} />
      )}
      {live && !drawn && (
        <Board
          // The court is built once, for one terrain. The final of a tournament comes without the reel that would close it.
          key={mapOf(g.map)}
          gestureId={g.drill ? "aerien" : gestureId}
          pointId={g.drill ? "" : pointId}
          room={room}
          send={send}
          busy={busy}
          pop={pop}
          open={open}
          sound={sound}
          toggle={toggle}
          // He teases, and he talks about pastis: not for children. Nor over someone who trains.
          comments={comments && !small && !g.drill}
          toggleComments={() => toggleMute("comments")}
          crowd={crowd}
          toggleCrowd={() => toggleMute("crowd")}
          full={full}
          expand={canExpand ? expand : null}
          blocked={!!dialog}
          invite={invite}
          host={host}
          update={update}
          tips={tips}
          toggleTips={toggleTips}
          paced={paced}
          togglePaced={togglePaced}
          chat={chat}
          toggleChat={toggleChat}
          reactions={reactions}
          react={react}
          say={say}
          type={type}
          pings={pings}
          point={point}
          expire={expire}
          leave={isOpenCup(g) ? setAside : exitRoom}
          callMate={!local && isCup(g) && <CallMate friends={friends} room={room} me={me} />}
          playLevel={playLevel}
          campaign={() => {
            exitRoom();
            trail.current = ["cent"];
            setDialog("tir");
          }}
          playCent={playCent}
          centMap={() => {
            exitRoom();
            setDialog("cent");
          }}
          stars={cent.stars}
          stats={collection.stats}
          friends={friends}
          see={seePlayer}
          swap={swap?.id === g.id ? swap : null}
          onStage={onStage}
          onReview={setReviewing}
          onEnd={setResting}
          gain={<Gain gain={collection.gainOf(g)} near={over ? collection.near(1)[0] : null} open={() => visit("ardoise")} />}
        />
      )}
      {resume && (
        <div className="veil">
          <div className="panel small">
            <h2>Retour au salon…</h2>
            <button className="link" onClick={exitRoom}>
              Annuler
            </button>
          </div>
        </div>
      )}
      {(dialog === "create" || dialog === "join") && (
        <Panel
          title={dialog === "create" ? "Créer un salon" : "Rejoindre un salon"}
          kicker={dialog === "join" && "Pétanque en ligne"}
          className={dialog === "create" ? "match-prep" : ""}
          close={() => open(null)}
        >
          {dialog === "join" && <OutsideFirst app={app} install={install} />}
          {dialog === "join" && (
            <div className="childask">
              <div className="match-options" role="group" aria-label="Qui joue sur cet appareil ?">
                <button type="button" aria-pressed={!forChild} onClick={() => setForChild(false)}>
                  <UserRound /> Moi
                </button>
                <button type="button" aria-pressed={forChild} onClick={() => setForChild(true)}>
                  <KidFace /> Un enfant
                </button>
              </div>
              {forChild && (
                <p className="note">
                  Le jeu l’aide, sans chat ni commentateur. Les autres joueurs peuvent être des inconnus : ils voient juste
                  « L’enfant ». La partie ne compte dans les stats de personne.
                </p>
              )}
            </div>
          )}
          {dialog === "join" && <OpenGameList games={forChild ? openGames.filter((one) => !one.cup) : openGames} busy={busy} join={joinOpen} />}
          <form
            onSubmit={connect}
            className={dialog === "create" ? "create-match" : ""}
          >
            {dialog === "create" ? (
              <MatchOptions
                size={size}
                map={map}
                onSize={setSize}
                openMaps={() => visit("maps")}
              >
                <MoreSettings text={`Premier à ${goalFor(size)} · ${chronoText(chrono)}`}>
                  <GoalChoice goal={goalFor(size)} change={chooseGoal} />
                  <ChronoChoice chrono={chrono} change={chooseChrono} />
                </MoreSettings>
              </MatchOptions>
            ) : (
              <label className="label">
                Code du salon
                <input
                  type="text"
                  className="code"
                  autoFocus={!code && !openGames.length}
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={6}
                  placeholder="ABC123"
                  required
                  minLength={6}
                  value={code}
                  onChange={(e) =>
                    setCode(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                    )
                  }
                />
              </label>
            )}
            <div className="player-setup">
              {!(dialog === "join" && forChild) && !user.name.trim() && nameInput(firstName, setFirstName)}
              {dialog === "join" && !forChild && (
                <KitChoice
                  value={user.kit}
                  onChange={(kit) => setUser({ ...user, kit })}
                  boules={collection.set}
                >
                  Si le rôle est déjà pris dans ton équipe, tu en reçois un libre.
                </KitChoice>
              )}
              {!(dialog === "join" && forChild) && profileRow}
              <button className="btn gold" disabled={busy} type="submit">
                {dialog === "create" ? "Créer le salon" : "Rejoindre la partie"}
              </button>
            </div>
          </form>
        </Panel>
      )}
      {dialog === "maps" && (
        <Panel title="Choisis le terrain" className="mapchoice" close={leave}>
          <MapChoice map={mapChoiceOf(local ? g.map : map)} change={chooseMap} />
          <button className="btn gold" onClick={leave}>
            <Check />
            Valider
          </button>
        </Panel>
      )}
      {dialog === "edit" && edit && (
        <Panel
          title="Le vestiaire"
          kicker={teams[edited % 2]}
          close={() => open(null)}
        >
          <form onSubmit={applyEdit}>
            {profileRow}
            <KitChoice
              value={edit.kit}
              size={g.size}
              holders={holders}
              onChange={(kit) => setEdit({ ...edit, kit })}
              team={edited % 2}
              boules={collection.set}
            >
              {holders[edit.kit] && g.players[edited] &&
                `${holders[edit.kit]} jouera ${titles[g.players[edited].kit].toLowerCase()}.`}
            </KitChoice>
            <button className="btn gold" disabled={busy} type="submit">
              <Check />
              Valider
            </button>
          </form>
        </Panel>
      )}
      {dialog === "fill" && (
        <Panel title={!slots ? "Au complet !" : slots > 1 ? "Il reste des places" : "Il reste une place"} close={() => open(null)} small>
          {canGather(g) ? (
            <>
              <button
                className="btn gold"
                disabled={busy}
                onClick={async () => {
                  if (await send({ action: "start", gaps: true })) open(null);
                }}
              >
                {slots ? "Jouer sans ordis" : "Lancer la partie"}
              </button>
              <p className="note crewnote">{crewText(g)}</p>
            </>
          ) : (
            g.players.length - slots > 1 && (
              <p>Pour jouer sans ordis, il faut un joueur d’écart au plus entre les équipes.</p>
            )
          )}
          {slots > 0 && (<>
          <LevelChoice level={level} change={chooseLevel} />
          <button
            className={"btn " + (canGather(g) ? "cream" : "gold")}
            disabled={busy}
            onClick={async () => {
              if (await send({ action: "start", fill: true, level })) open(null);
            }}
          >
            Compléter avec des ordis
          </button>
          </>)}
          <button className="link" onClick={() => open(null)}>
            Attendre mes amis
          </button>
        </Panel>
      )}
      {dialog === "install" && (
        <Panel title={app.inside ? "Change de navigateur" : "Installe le jeu"} small close={() => open(null)}>
          <InstallSteps os={app.os} />
          <button className="btn gold" onClick={() => open(null)}>
            Ça roule !
          </button>
        </Panel>
      )}
      {dialog === "collection" && (
        <Player
          look={perso}
          facts={collection.earned()}
          souvenir={collection.souvenir}
          name={user.name || g?.players[seat]?.name}
          worn={{ boules: collection.set, rond, but, maillot, sac }}
          wear={(slot, id) => ({ boules: collection.choose, rond: chooseRing, but: chooseJacket, maillot: chooseShirt, sac: chooseBag })[slot](id)}
          workshop={collection.workshop}
          engrave={collection.engrave}
          sets={collection.sets}
          wipe={collection.wipe}
          gesture={gestureId}
          chooseGesture={chooseGesture}
          pointing={pointId}
          choosePointing={(id) => {
            setPointId(id);
            keepChoice("pointage", id);
          }}
          start={part}
          later={live && !local}
          keep={(look) => {
            setPerso(look);
            save("perso", look);
            save("perso-neuf", true);
          }}
          close={() => {
            tellAccount();
            leave();
          }}
        />
      )}
      {dialog === "gear" && (
        <Panel title="Ma boule et mon rond" close={putAway}>
          <Gear collection={collection} rond={rond} chooseRing={chooseRing} close={putAway} />
        </Panel>
      )}
      {dialog === "profile" && (
        <Panel title="Mon profil" close={leave}>
          <Profile
            name={user.name}
            rename={rename}
            collection={collection}
            dress={() => dressUp()}
            rond={rond}
            friends={friends}
            passed={passed}
            hundred={cent.passed}
          />
        </Panel>
      )}
      {dialog === "friends" && (
        <Panel title="Mes amis" kicker="Pétanque en ligne" close={() => open(null)}>
          <Friends
            friends={friends}
            name={user.name}
            pop={pop}
            see={seeFriend}
          />
        </Panel>
      )}
      {dialog === "player" && (seen?.friend || seenAt >= 0) && (
        <Panel title={seen.friend?.name ?? seen.name} close={leave}>
          {seen.friend ? (
            <FriendCard friend={seen.friend} />
          ) : (
            <PlayerCard
              g={g}
              i={seenAt}
              local={local}
              away={room.away?.[seenAt]}
              own={seenAt === seat ? collection.stats : null}
              rival={room.rivals?.[seenAt]}
              roles={
                g.phase !== "lobby" && seenAt % 2 === seat % 2 && mayChangeRole(g, seat) && (
                  <RolesSwap
                    g={g}
                    seat={seat}
                    other={seenAt}
                    open={() => {
                      leave();
                      setSwap({ id: g.id, i: seenAt });
                    }}
                  />
                )
              }
            />
          )}
        </Panel>
      )}
      {dialog === "others" && room && (
        <Panel title="Tu as une autre partie" small close={() => open(null)}>
          <BackList games={offers} busy={busy} resume={takeUp} />
          <p>
            {local
              ? friends.me?.google
                ? "Celle-ci t’attendra à l’accueil."
                : "Celle-ci sera perdue : elle n’est gardée qu’avec un compte Google."
              : "Tu gardes ta place dans celle-ci."}
          </p>
          <button className="link" onClick={() => open(null)}>
            Rester sur celle-ci
          </button>
        </Panel>
      )}
      {dialog === "called" && (
        <Panel title="Un ami t’attend !" small close={() => open(null)}>
          <p>
            {local || !live
              ? "Pour le rejoindre, tu quittes la partie en cours."
              : isOpenCup(g)
                ? "Ton tournoi t’attendra à l’accueil."
                : "Pour le rejoindre, tu quittes la partie en cours. L’ordi reprendra ta place."}
            {!isOpenCup(g) && cost}
          </p>
          <button
            className="btn gold"
            disabled={busy}
            onClick={() => {
              if (live && isOpenCup(g)) setAside();
              else exitRoom();
              joinFriend(called, user);
            }}
          >
            Quitter et rejoindre
          </button>
          <button className="link" onClick={() => open(null)}>
            Rester
          </button>
        </Panel>
      )}
      {parcel && (
        <GiftBox key={parcel.gift.id} name={user.name} {...parcel} opened={unwrap} wear={wearGift} close={() => showParcel(parcel.mode)} />
      )}
      {haul && (
        <Haul haul={haul} name={user.name} taken={collection.taken} wear={putOn} close={() => setHaul(null)} />
      )}
      {dialog === "ardoise" && (
        <Panel title="L’ardoise du bar" kicker="Trois contrats" small close={leave}>
          <Slate slate={collection.slate()} change={collection.swapContract} near={collection.near(3)} facts={collection.earned()} />
        </Panel>
      )}
      {dialog === "cent" && (
        <Panel title="Les 100 défis" kicker="Du n° 1 au n° 100" close={() => open(null)}>
          <CentMap passed={cent.passed} stars={cent.stars} play={playCent} tir={() => visit("tir")} gift={giftCard("cent")} />
        </Panel>
      )}
      {dialog === "tir" && (
        <Panel title="Tir de précision" kicker="La campagne" close={leave}>
          <Campaign passed={passed} record={record} play={playLevel} official={() => visit("epreuve")} gift={giftCard("tir")} />
        </Panel>
      )}
      {dialog === "epreuve" && (
        <Panel title="Épreuve officielle" kicker="Tir de précision" close={leave}>
          <TirSetup record={record} play={playTir}>
            <MapChoice map={map} change={chooseMap} />
          </TirSetup>
        </Panel>
      )}
      {dialog === "drill" && (
        <Panel title="Entraînement" kicker="En solo" className="match-prep" close={() => open(null)}>
          <DrillChoices {...drill} change={chooseDrill}>
            <PlaceCard map={map} open={() => visit("maps")} />
          </DrillChoices>
          <div className="playbar">
            <button className="btn gold" onClick={playDrill}>
              <Play fill="currentColor" />
              S’entraîner
            </button>
          </div>
        </Panel>
      )}
      {dialog === "rules" && g?.drill && (
        <Panel title="L’entraînement" kicker="Comment ça marche" close={() => open(null)}>
          <DrillRules close={() => open(null)} />
        </Panel>
      )}
      {dialog === "defi" && (
        <Panel title="Défi du jour" kicker={"N° " + numberOf()} close={() => open(null)} small>
          <DefiSetup n={numberOf()} saved={attemptOf(defi)} play={playDefi} pop={pop} friends={friends} open={() => open("friends")} gift={giftCard("defi")} />
        </Panel>
      )}
      {dialog === "rules" && g?.defi && (
        <Panel title="Le défi du jour" kicker="Règle du jeu" close={() => open(null)}>
          <DefiRules close={() => open(null)} />
        </Panel>
      )}
      {dialog === "rules" && g?.cent && (
        <Panel title="Les 100 défis" kicker="Règle du jeu" close={() => open(null)}>
          <CentRules close={() => open(null)} />
        </Panel>
      )}
      {dialog === "rules" && g?.tir && (
        <Panel title="Le tir de précision" kicker="Règle du jeu" close={() => open(null)}>
          <TirRules level={g.tir.level} close={() => open(null)} />
        </Panel>
      )}
      {dialog === "rules" && !g?.tir && !(g && isLaidOut(g)) && (
        <Panel title="Comment jouer" close={() => open(null)} wide className="howto">
          <HowTo close={() => open(null)}>
            <Credits />
          </HowTo>
        </Panel>
      )}
      {dialog === "exit" && small && <KidExit stay={() => open(null)} leave={exitRoom} />}
      {dialog === "cup" && (
        <Panel title="Tournoi à deux" kicker="En coop, en ligne" close={() => open(null)}>
          <CupIntro
            ready={!!friends.me}
            busy={busy}
            name={() => open("friends")}
            create={() => enter("create", null, { ...user, name: friends.me.name }, { cup: true })}
          >
            {offers.some((one) => one.cup !== undefined) && <BackList games={offers.filter((one) => one.cup !== undefined)} busy={busy} resume={takeUp} />}
          </CupIntro>
        </Panel>
      )}
      {dialog === "exit" && live && isOpenCup(g) && (
        <Panel title="On s’arrête là ?" small close={() => open(null)}>
          <p>Le tournoi vous attend 30 jours. Tu le retrouveras à l’accueil, sur tous tes appareils.</p>
          <button className="btn gold" onClick={setAside}>
            Continuer plus tard
          </button>
          <button className="link" onClick={() => open(null)}>
            Rester
          </button>
          <button className="link" onClick={() => setDialog("giveup")}>
            Abandonner le tournoi
          </button>
        </Panel>
      )}
      {dialog === "giveup" && live && isOpenCup(g) && (
        <Panel title="Abandonner ?" small close={() => open(null)}>
          <p>
            Le tournoi s’arrête pour toi et pour {g.players[2 - me]?.name}. Vous pourrez en recommencer un autre.{cost}
          </p>
          <button className="btn red" onClick={exitRoom}>
            Oui, on abandonne
          </button>
          <button className="link" onClick={() => open(null)}>
            Non, on continue
          </button>
        </Panel>
      )}
      {dialog === "exit" && !small && !(live && isOpenCup(g)) && (
        <Panel title="Tu files déjà ?" small close={() => open(null)}>
          <p>
            {g?.defi
              ? isDone(g)
                ? "Ton résultat est gardé sur cet appareil."
                : "Ton essai t’attend à l’accueil jusqu’à minuit, heure de Paris."
              : g?.drill
              ? "Tes réglages sont gardés pour la prochaine fois."
              : g?.cent
              ? "Cet essai sera perdu. Tes défis réussis et tes étoiles restent."
              : g?.tir
              ? g.tir.level
                ? "Cet essai sera perdu. Tes niveaux réussis restent."
                : g.phase === "won"
                ? "Ton record est gardé sur cet appareil."
                : "Si tu quittes, cette série sera perdue. Ton record reste."
              : local
              ? "Si tu quittes, cette partie sera perdue, sur tous tes appareils." + cost
              : live
                ? "L’ordi reprendra ta place si tes amis restent." + cost
                : "Ta place dans le salon sera libérée."}
          </p>
          <button className="btn gold" onClick={exitRoom}>
            {g?.tir ? (g.tir.level ? "Quitter le niveau" : "Quitter l’épreuve") : g?.drill ? "Quitter l’entraînement" : g && isLaidOut(g) ? "Quitter le défi" : "Quitter la partie"}
          </button>
          <button className="link" onClick={() => open(null)}>
            Rester
          </button>
        </Panel>
      )}
      {shareList}
      {news && (
        <Arrival
          news={news}
          close={() => setNews(null)}
          go={(code) => {
            setNews(null);
            answerInvite(code);
          }}
        />
      )}
      <div className={"toast " + (notice ? "show" : "")} role="status">
        {notice}
      </div>
    </div>
  );
}

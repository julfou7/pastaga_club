"use client";
// In front of the terrain while it loads: the players, like the poster of a boxing match, then two halves that open on
// a terrain that is ready. What it says and when it goes: lib/intro.mjs. Styles: intro.css.
import { recordTerrain } from "../lib/terrain-trace.mjs";
import { useEffect, useRef, useState } from "react";
import { Swords, UsersRound } from "lucide-react";
import { challengeOf } from "../lib/cent.mjs";
import { bags } from "../lib/bags.mjs";
import { series, seriesFor } from "../lib/collection.mjs";
import { formatName, goalOf, lineup } from "../lib/game.mjs";
import { coinAt, drawOf, isLot, kindOf, kitOf, longest, lotAt, lotTime, posterOf, rises, shortest, slowAfter } from "../lib/intro.mjs";
import { mapName, mapOf } from "../lib/maps.mjs";
import { kits } from "../lib/physics.mjs";
import { fx, welcome } from "../lib/sound.mjs";
import { Bag } from "./Bags";
import { Boule } from "./Collection";
import { faceOf } from "./Kid";
import { Coin, Drawn } from "./Coin";
import { BotTag } from "./Presence";
import { Ring } from "./Rings";
import { Portrait, Stars } from "./Cup";
import { isCup, roundOf } from "../lib/tournoi.mjs";

const opens = 650; // how long the two halves take to leave, in ms: see intro.css
const results = { V: "gagnée", D: "perdue" };

export function Form({ form }) {
  if (!form.length) return <small className="newcomer">Aucune partie en ligne finie</small>;
  return (
    <span className="lastfive" role="img" aria-label={"Dernières parties : " + form.map((x) => results[x]).join(", ")}>
      {form.map((x, i) => (
        <i key={i} className={x === "V" ? "won" : ""}>
          {x}
        </i>
      ))}
    </span>
  );
}
// The boules of a player in front of their bag.
// `secret`: their role is not known yet, and the boules must not tell it.
function Kit({ g, i, secret }) {
  const { boules, bag } = kitOf(g, i),
    kit = secret ? 1 : g.players[i].kit,
    set = seriesFor(g, i, kit);
  return (
    <span className={"loadout" + (bag ? " bagged" : "") + (g.players[i].boulesNew ? " shiny" : "")}>
      {bag && <Bag id={bag} />}
      <span className={"trio n" + boules}>
        {Array.from({ length: boules }, (_, n) => (
          <Boule key={n} set={set} kit={kit} team={i % 2} />
        ))}
      </span>
    </span>
  );
}
// The role that comes out of the draw: the two names turn, then the right one stays.
function Lot({ role, state }) {
  return (
    <span className={"lotrole " + state}>
      {state === "landed" ? kits[role].role : state === "spin" ? <i>{[0, 2, 0].map((kit, n) => <span key={n}>{kits[kit].role}</span>)}</i> : "?"}
    </span>
  );
}
// `lot`: where the draw of the roles is, for the players it concerns.
function Fighter({ g, p, compared, lot }) {
  const player = g.players[p.i],
    crew = g.size > 1,
    secret = !!lot && lot !== "landed",
    sub = [!lot && p.role != null && kits[p.role].role, p.bot ? p.level : !compared && p.rank && "Niveau " + p.rank.n].filter(Boolean).join(" · ");
  return (
    <li>
      <Kit g={g} i={p.i} secret={secret} />
      {(p.stars || player.cast || p.kid) && <span className="glove">{p.stars || player.cast ? <Portrait name={p.name} /> : faceOf(player)}</span>}
      <div>
        <b>{p.name}</b>
        {p.bot && <BotTag />}
        {p.stars && <Stars n={p.stars} />}
        {lot && <Lot role={p.role} state={lot} />}
        {sub && <small>{sub}</small>}
        {p.note && <small>{p.note}</small>}
        {!crew && !p.kid && <small className="brought">{[!player.boulesNew && series[seriesFor(g, p.i, player.kit)].name, bags[kitOf(g, p.i).bag]?.name].filter(Boolean).join(" · ")}</small>}
        {player.boulesNew && (
          <small className="fresh">
            Nouvelles boules <i>{series[player.boules].name}</i>
          </small>
        )}
        {player.rondNew && (
          <small className="fresh">
            <Ring id={player.rond} />
            Nouveau rond
          </small>
        )}
        {p.form && <Form form={p.form} />}
        {p.figure && !compared && !secret && (
          <small className="figure">
            {p.figure.name} <strong>{p.figure.text}</strong>
          </small>
        )}
        {p.met && (
          <small className="met">
            {p.met.mate ? <UsersRound size={14} /> : <Swords size={14} />}
            {p.met.mate ? `Ensemble : ${p.met.won}\u00a0V,\u00a0${p.met.lost}\u00a0D` : `Contre toi : ${p.met.lost}\u00a0V,\u00a0${p.met.won}\u00a0D`}
          </small>
        )}
      </div>
    </li>
  );
}
function Tape({ rows, record }) {
  return (
    <div className="tape">
      {record && (
        <p className="record">
          {record[0] + record[1] ? (
            <>
              <b className={record[0] > record[1] ? "best" : ""}>{record[0]}</b>
              <span>Face-à-face</span>
              <b className={record[1] > record[0] ? "best" : ""}>{record[1]}</b>
            </>
          ) : (
            <span>Aucun face-à-face fini</span>
          )}
        </p>
      )}
      {rows.map(({ name, values, best }) => (
        <p key={name}>
          <b className={best === 0 ? "best" : ""}>{values[0]}</b>
          <span>{name}</span>
          <b className={best === 1 ? "best" : ""}>{values[1]}</b>
        </p>
      ))}
    </div>
  );
}
function Match({ g, me, own, rivals, coin, lot }) {
  const { sides, rows, record } = posterOf(g, { me, own, rivals }),
    [first, second] = lot ? lineup(g, 0).map((i) => g.players[i].name) : [];
  return (
    <div className={"bout" + (rows ? " compared" : "") + (g.size > 1 ? " crews" : "") + (coin === "landed" ? " won" + drawOf(g).team : "")}>
      {sides.map((list, t) => (
        <ul key={t} className={"fighters f" + t}>
          {list.map((p) => (
            <Fighter key={p.i} g={g} p={p} compared={!!rows} lot={p.bot ? null : lot} />
          ))}
        </ul>
      ))}
      <Coin g={g} state={coin} />
      {lot && coin !== "landed" ? (
        <p key={lot === "landed" ? "said" : "asked"} className="drawn shown lotsaid" role="status">
          <strong>{lot === "landed" ? `${first} pointe, ${second} tire !` : "Qui pointe ? Qui tire ?"}</strong>
        </p>
      ) : (
        <Drawn g={g} state={coin} me={me} />
      )}
      {rows && <Tape rows={rows} record={record} />}
    </div>
  );
}
// For a child: who plays, without a word to read, nor a nickname chosen by a stranger.
function Faces({ g }) {
  return (
    <div className="bout faces">
      {[0, 1].map((t) => (
        <ul key={t} className={"fighters f" + t}>
          {g.players.map((p, i) => p && i % 2 === t && <li key={i}>{faceOf(p)}</li>)}
        </ul>
      ))}
      <strong className="versus">VS</strong>
    </div>
  );
}
const titleOf = (g) =>
  g.defi ? "Défi du jour"
  : g.cent ? `Défi ${g.cent.no} · ${challengeOf(g.cent.no).name}`
  : g.tir?.level ? "Niveau " + g.tir.level
  : g.tir ? "Tir de précision"
  : g.drill ? "Entraînement"
  : "On reprend la partie";

// `court`: ref to the terrain, once it exists (`loaded`). `me`: seat of the player of this device, `own` their figures.
// `raise`: the terrain can be seen, the game goes on. `again`: a return game on the terrain already there.
export function Intro({ metrics, g, court, loaded, failed, child, local, me, own, rivals, again, raise, exit }) {
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current) return;
    counted.current = true;
    recordTerrain("intro");
    metrics?.intro();
  }, [metrics]);
  const [kind] = useState(() => kindOf(g, child)),
    [share, setShare] = useState(0),
    [ready, setReady] = useState(false),
    [slow, setSlow] = useState(false),
    [coin, setCoin] = useState(""),
    [drawn] = useState(() => kind === "match" && isLot(g)),
    [lot, setLot] = useState(drawn ? "wait" : null),
    [least] = useState(() => shortest[again ? "again" : kind !== "match" ? kind : local ? "local" : "online"] + (drawn ? lotTime : 0)),
    [calm] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches),
    [state, setState] = useState("shut"); // then "open", and "gone"
  const start = useRef(0),
    passed = useRef(false),
    look = useRef();
  function check() {
    const elapsed = performance.now() - start.current,
      settled = !!court.current?.settled;
    setShare((n) => Math.max(n, settled ? 1 : 0.1 * loaded + 0.85 * (court.current?.share ?? 0)));
    setReady(settled);
    setSlow(!settled && elapsed >= slowAfter);
    if (drawn) setLot(lotAt(elapsed, calm));
    if (kind === "match") setCoin(coinAt(elapsed, least, calm));
    if (state === "shut" && rises({ elapsed, settled, loaded, passed: passed.current, least, most: longest[again ? "again" : local ? "local" : "online"] })) {
      setState("open");
      raise();
    }
  }
  useEffect(() => {
    look.current = check;
  });
  useEffect(() => {
    if (state === "open") {
      const t = setTimeout(() => setState("gone"), opens);
      return () => clearTimeout(t);
    }
    if (state === "gone") return;
    start.current ||= performance.now();
    const t = setInterval(() => look.current(), 100);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => {
    if (lot === "landed") fx("coindown");
  }, [lot]);
  // A trial or a child is there for a second at most: the music only comes if the terrain is long to load.
  useEffect(() => {
    if (state === "shut" && !again) return welcome(kind === "match" ? 0 : 1.5);
  }, [state, kind]);
  if (state === "gone") return null;
  const pass = () => {
    passed.current = true;
    check();
  };
  const map = mapOf(g.map);
  return (
    <section className={`intro ${kind} ${state}`} aria-label="Présentation de la partie" onClick={ready ? pass : undefined}>
      <i className="half f0" />
      <i className="half f1" />
      <div className="poster">
        {kind !== "kid" && (
          <header>
            <h2>{kind === "plain" ? titleOf(g) : isCup(g) ? roundOf(g.cup).name : mapName(map)}</h2>
            <p>{kind === "plain" ? mapName(map) : [isCup(g) ? mapName(map) : formatName(g), `Premier à ${goalOf(g.goal)}`].join(" · ")}</p>
          </header>
        )}
        {kind === "match" ? (
          <Match g={g} me={me} own={own} rivals={rivals} coin={coin} lot={lot} />
        ) : kind === "kid" ? (
          <Faces g={g} />
        ) : (
          <div className="postcard" style={{ backgroundImage: `url(/terrain-${map}.webp)` }} />
        )}
        <footer>
          {/* The boule rolls up to the jack as the files arrive. */}
          <span className="approach" style={{ "--share": share }} aria-hidden="true">
            <i>
              <Boule set="inox" />
            </i>
          </span>
          {failed ? (
            <button type="button" className="btn gold compact" onClick={() => location.reload()}>
              Recharger le terrain
            </button>
          ) : slow ? (
            <span className="late">
              {loaded && (
                <button type="button" className="btn gold compact" onClick={pass}>
                  Entrer sans attendre
                </button>
              )}
              <button type="button" className="link" onClick={exit}>
                Quitter
              </button>
            </span>
          ) : (
            kind !== "kid" && <p role="status">{ready ? "C’est prêt !" : "On ratisse la piste…"}</p>
          )}
        </footer>
      </div>
    </section>
  );
}

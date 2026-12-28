"use client";
import { useState } from "react";
import Link from "next/link";
import { ChartNoAxesColumn, Check, ChevronRight, KeyRound, PersonStanding, SlidersHorizontal, Trophy } from "lucide-react";
import { profiles } from "../lib/gesture-profiles.mjs";
import { levelAt, series } from "../lib/collection.mjs";
import { campaign, isChampion } from "../lib/campagne.mjs";
import { total } from "../lib/cent.mjs";
import { goalOf, numbersOf, skins } from "../lib/skins.mjs";
import { allowMeasure, mayMeasure } from "../lib/meter.mjs";
import { Boule, Rank, SeriesPick } from "./Collection";
import { Account } from "./Friends";
import { Ring, RingChoice } from "./Rings";

const share = (n, all) => (all ? Math.round((100 * n) / all) + " %" : "–");
const day = (at) =>
  new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export const Tiles = ({ list, four }) => (
  <dl className={"stats" + (four ? " four" : "")}>
    {list.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
// `none`: what to say before the first finished game.
export function Stats({ stats, title = "Mes stats", none = "Elles commencent à ta prochaine partie en ligne finie." }) {
  const lost = stats.games - stats.wins;
  const { games, wins, shots, hits, points, gap, carreaux, biberons, given, taken, form, since } = stats;
  return (
    <section className="prep-section">
      <h3>
        <ChartNoAxesColumn />{title}
      </h3>
      {!games ? (
        <p className="note">{none}</p>
      ) : (
        <>
          <Tiles
            list={[
              [wins > 1 ? "Victoires" : "Victoire", wins],
              [lost > 1 ? "Défaites" : "Défaite", lost],
              ["Gagnées", share(wins, games)],
            ]}
          />
          <Tiles
            four
            list={[
              ["Tirs réussis", share(hits, shots)],
              ["Écart au but", points ? Math.round(gap / points / 10) + " cm" : "–"],
              [carreaux > 1 ? "Carreaux" : "Carreau", carreaux],
              [biberons > 1 ? "Biberons" : "Biberon", biberons],
            ]}
          />
          <div className="form" role="img" aria-label={`Dernières parties : ${[...form].map((x) => (x === "V" ? "gagnée" : "perdue")).join(", ")}`}>
            {[...form].map((x, i) => (
              <i key={i} className={x === "V" ? "won" : ""}>
                {x}
              </i>
            ))}
          </div>
          <p className="note">
            Fannys : {given} donnée{given > 1 ? "s" : ""}, {taken} reçue{taken > 1 ? "s" : ""}. Parties en ligne seulement, depuis le{" "}
            {day(since)}.
          </p>
        </>
      )}
    </section>
  );
}
function Name({ name, busy, rename }) {
  const [value, setValue] = useState(name),
    wanted = value.trim();
  return (
    <form
      className="addfriend"
      onSubmit={(e) => {
        e.preventDefault();
        if (wanted !== name) rename(wanted);
      }}
    >
      <label className="label">
        Mon pseudo
        <input
          maxLength={16}
          required
          autoComplete="nickname"
          value={value}
          placeholder="Marcel"
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      {wanted && wanted !== name && (
        <button className="btn gold compact" disabled={busy} type="submit">
          <Check />
          Garder
        </button>
      )}
    </form>
  );
}
// What the game counts to be balanced (lib/meter.mjs). On by default, and anyone can say no.
function Measure() {
  const [on, setOn] = useState(mayMeasure);
  return (
    <section className="prep-section">
      <h3>
        <SlidersHorizontal />Aider à régler le jeu
      </h3>
      <label className="botcheck">
        <span>Compter mes lancers et mes parties, sans mon nom</span>
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => {
            allowMeasure(e.target.checked);
            setOn(e.target.checked);
          }}
        />
      </label>
      <p className="note">
        Distance, lancer choisi, réussite : de quoi rendre le jeu plus juste. <Link href="/confidentialite">Ce qui est compté</Link>
      </p>
    </section>
  );
}
// What belongs to the player and does not change from one game to the next.
export function Profile({ gestureId, chooseGesture, name, rename, collection, boules, perso, rond, chooseRing, friends, wear, passed, hundred }) {
  return (
    <div className="profile">
      {/* A nickname that comes from the account, or a new one, starts the field again. */}
      <Name key={name} name={name} busy={friends.busy} rename={rename} />
      <Rank total={collection.total} />
      {hundred > 0 && (
        <p className="champion">
          <Trophy />
          <span>
            <b>{hundred} sur 100</b>
            <small>{hundred === total ? "Les 100 défis réussis, un par un." : `Défi${hundred > 1 ? "s réussis" : " réussi"} parmi les 100.`}</small>
          </span>
        </p>
      )}
      {isChampion(passed) && (
        <p className="champion">
          <Trophy />
          <span>
            <b>Champion de tir</b>
            <small>Les {campaign.length} niveaux du tir de précision sont passés.</small>
          </span>
        </p>
      )}
      {perso && (
        <button type="button" className="btn gold" onClick={perso}>
          <PersonStanding />
          Mon perso
        </button>
      )}
      <section className="prep-section">
        <h3>Mon geste</h3>
        <div className="gesturepick" role="group" aria-label="Mon geste">
          {[["", "Classique"], ...Object.entries(profiles).map(([id, p]) => [id, p.label])].map(([id, label]) => (
            <button type="button" className={gestureId === id ? "btn gold compact" : "btn compact"} key={id}
              aria-pressed={gestureId === id} onClick={() => chooseGesture(id)}>
              {gestureId === id && <Check aria-hidden="true" />}{label}
            </button>
          ))}
        </div>
        <p className="note">Pour tes prochains lancers sur cet appareil. La trajectoire reste la même.</p>
      </section>
      <Stats stats={collection.stats} />
      <section className="prep-section">
        <h3>
          Mes boules
          <small aria-live="polite">{series[collection.set].name}</small>
        </h3>
        <SeriesPick has={collection.has} value={collection.set} onChange={wear} />
        <button className="link more" onClick={boules}>
          Voir toute la collection
          <ChevronRight />
        </button>
      </section>
      <RingChoice value={rond} has={collection.has} change={chooseRing} />
      <section className="prep-section">
        <h3>
          <KeyRound />Mon compte
        </h3>
        <Account friends={friends} />
      </section>
      <Measure />
    </div>
  );
}
// A series still to unlock can be touched too, to see its name and its level, like a ring.
function SeriesChoice({ value, has, change }) {
  const [seen, setSeen] = useState(null),
    shown = series[seen ?? value];
  return (
    <section className="prep-section">
      <h3>
        Ma boule
        <small aria-live="polite">
          {shown.name}
          {seen && ` : ${goalOf(skins[seen], numbersOf()).text}`}
        </small>
      </h3>
      <div className="ringchoice" role="group" aria-label="La boule">
        {Object.entries(series).filter(([, s]) => !s.soon).map(([id, { name }]) => {
          const mine = has(id),
            goal = mine ? null : goalOf(skins[id], numbersOf());
          return (
            <button
              type="button"
              key={id}
              className={(mine ? "" : "shut ") + (seen === id ? "seen" : "")}
              title={name}
              aria-label={mine ? name : `${name}, à débloquer : ${goal.text}`}
              aria-pressed={value === id}
              onClick={() => {
                setSeen(mine ? null : id);
                if (mine) change(id);
              }}
            >
              <Boule set={id} />
              {goal && <small>{goal.tag}</small>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
// Before a game: only what the player brings to it. The rest of the profile stays on the home screen.
export function Gear({ collection, rond, chooseRing, close }) {
  return (
    <div className="playergear">
      <SeriesChoice value={collection.set} has={collection.has} change={collection.choose} />
      <RingChoice value={rond} has={collection.has} change={chooseRing} />
      <button type="button" className="btn gold" onClick={close}>
        <Check />
        Valider
      </button>
    </div>
  );
}
// Before a game: who is about to play, and the way to change their boules and their ring.
export function ProfileRow({ name, collection, rond, open }) {
  return (
    <button type="button" className="profilerow" onClick={open}>
      <Boule set={collection.set} />
      <Ring id={rond} />
      <span>
        <b>{name || "Ma boule et mon rond"}</b>
        <small>{name ? "Changer de boule ou de rond" : `Niveau ${levelAt(collection.total).n} · changer`}</small>
      </span>
      <ChevronRight />
    </button>
  );
}

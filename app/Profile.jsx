"use client";
import { useState } from "react";
import { ChartNoAxesColumn, Check, ChevronRight, KeyRound } from "lucide-react";
import { levelAt, series } from "../lib/collection.mjs";
import { Boule, Rank, SeriesPick } from "./Collection";
import { Account } from "./Friends";
import { Ring, RingChoice } from "./Rings";

const share = (n, all) => (all ? Math.round((100 * n) / all) + " %" : "–");
const day = (at) =>
  new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export const Tiles = ({ list }) => (
  <dl className="stats">
    {list.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
// `none`: what to say before the first finished game.
export function Stats({ stats, title = "Mes stats", none = "Elles commencent à ta prochaine partie finie." }) {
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
              [games > 1 ? "Parties" : "Partie", games],
              [wins > 1 ? "Victoires" : "Victoire", share(wins, games)],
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
            Fannys : {given} donnée{given > 1 ? "s" : ""}, {taken} reçue{taken > 1 ? "s" : ""}. Compté depuis le{" "}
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
// What belongs to the player and does not change from one game to the next.
export function Profile({ name, rename, collection, boules, rond, chooseRing, friends, wear }) {
  return (
    <div className="profile">
      {/* A nickname that comes from the account, or a new one, starts the field again. */}
      <Name key={name} name={name} busy={friends.busy} rename={rename} />
      <Rank total={collection.total} />
      <Stats stats={collection.stats} />
      <section className="prep-section">
        <h3>
          Mes boules
          <small aria-live="polite">{series[collection.set].name}</small>
        </h3>
        <SeriesPick xp={collection.total} value={collection.set} onChange={wear} />
        <button className="link more" onClick={boules}>
          Voir toute la collection
          <ChevronRight />
        </button>
      </section>
      <RingChoice value={rond} xp={collection.total} change={chooseRing} />
      <section className="prep-section">
        <h3>
          <KeyRound />Mon compte
        </h3>
        <Account friends={friends} />
      </section>
    </div>
  );
}
// Before a game: who is about to play, and the way to change it.
export function ProfileRow({ name, collection, rond, open }) {
  return (
    <button type="button" className="profilerow" onClick={open}>
      <Boule set={collection.set} />
      <Ring id={rond} />
      <span>
        <b>{name || "Mon profil"}</b>
        <small>Niveau {levelAt(collection.total).n} · modifier</small>
      </span>
      <ChevronRight />
    </button>
  );
}

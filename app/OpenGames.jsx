"use client";
import { useEffect, useState } from "react";
import { formats } from "../lib/game.mjs";
import { mapName } from "../lib/maps.mjs";
import { visit } from "../lib/visit.mjs";

// Online rooms that wait for players, while `active`: nobody needs them during a game.
export function useOpenGames(active, path) {
  const [games, setGames] = useState([]);
  useEffect(() => {
    if (!active) return;
    const stop = visit(setGames, path);
    return () => {
      stop();
      setGames([]);
    };
  }, [active]);
  return games;
}
const About = ({ game: { size, map, free } }) => (
  <>
    <small>
      {formats[size]?.name ?? "Partie"} · {mapName(map)}
    </small>
    <small>{free === 1 ? "1 place libre" : free + " places libres"}</small>
  </>
);

// On the home screen: the latest room, and the way to the others.
export function OpenGameCard({ games, busy, join, all }) {
  const [game] = games;
  return (
    <aside className="installcard opencard" aria-label="Partie en attente de joueurs">
      <div>
        <b>{game.host} attend des joueurs</b>
        <About game={game} />
        {games.length > 1 && (
          <button className="link" onClick={all}>
            Voir les {games.length} parties
          </button>
        )}
      </div>
      <button className="btn gold" disabled={busy} onClick={() => join(game.code)}>
        Rejoindre
      </button>
    </aside>
  );
}
export function OpenGameList({ games, busy, join }) {
  return (
    <section className="opengames" aria-live="polite">
      <h3 className="label">Parties en attente</h3>
      {games.length ? (
        <ul>
          {games.map((game) => (
            <li key={game.code}>
              <span>
                <b>{game.host}</b>
                <About game={game} />
              </span>
              <button
                type="button"
                className="btn gold"
                disabled={busy}
                aria-label={"Rejoindre " + game.host}
                onClick={() => join(game.code)}
              >
                Rejoindre
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">Personne n’attend pour l’instant. Crée un salon : les autres le verront ici.</p>
      )}
    </section>
  );
}

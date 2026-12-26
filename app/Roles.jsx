"use client";
// Who plays which role in a team: chosen before the game, changed from one mène to the next. Styles: roles.css.
import { formats, holderOf, isSwapAgreed, roleAsked } from "../lib/game.mjs";
import { kits } from "../lib/physics.mjs";

const lower = (kit) => kits[kit].role.toLowerCase();
// The teammate `asker` wants the role of the player at `seat`.
export function RoleAnswer({ g, seat, asker, busy, pick }) {
  const given = g.players[asker].kit;
  return (
    <div className="roleanswer">
      <b>{g.players[asker].name} veut être {lower(g.players[seat].kit)}</b>
      <p>Tu serais {lower(given)} {g.phase === "end" ? "dès maintenant" : "à la prochaine mène"}.</p>
      <span>
        <button type="button" className="btn gold compact" disabled={busy} onClick={() => pick(given)}>
          D’accord
        </button>
        <button type="button" className="btn compact" disabled={busy} onClick={() => pick(g.players[seat].kit)}>
          Non
        </button>
      </span>
    </div>
  );
}
// `pick` receives the role. In the lobby it is taken at once, in a game it is asked for.
export function RolePick({ g, seat, busy, pick }) {
  const crew = g.players.filter((p, i) => p && i % 2 === seat % 2).length,
    { roles } = formats[g.gaps ? crew : g.size],
    lobby = g.phase === "lobby",
    { kit } = g.players[seat],
    asked = lobby ? null : roleAsked(g, seat),
    // Someone asks for this player's role: the answer comes first.
    asker = lobby ? -1 : (g.swaps ?? []).find((s) => holderOf(g, s.i, s.kit) === seat && !isSwapAgreed(g, s.i))?.i ?? -1;
  if (asker >= 0)
    return (
      <div className="rolepick">
        <RoleAnswer g={g} seat={seat} asker={asker} busy={busy} pick={pick} />
      </div>
    );
  return (
    <div className="rolepick">
      <h3>Ton rôle</h3>
      <div className="match-options" role="group" aria-label="Ton rôle">
        {roles.map((one) => {
          const holder = holderOf(g, seat, one);
          return (
            <button
              key={one}
              type="button"
              disabled={busy}
              aria-pressed={one === kit}
              className={one === asked ? "asked" : ""}
              onClick={() => (one !== kit || asked != null) && pick(one)}
            >
              {kits[one].role}
              <small className={one === kit ? "you" : undefined}>{one === kit ? g.players[seat].name : g.players[holder]?.name ?? "Libre"}</small>
            </button>
          );
        })}
      </div>
      {asked != null ? (
        <p className="note" role="status">
          {isSwapAgreed(g, seat)
            ? `Tu seras ${lower(asked)} à la prochaine mène.`
            : `En attente de l’accord de ${g.players[holderOf(g, seat, asked)]?.name}.`}
        </p>
      ) : (
        !lobby && g.phase !== "end" && <p className="note">Ton rôle change à la prochaine mène.</p>
      )}
    </div>
  );
}

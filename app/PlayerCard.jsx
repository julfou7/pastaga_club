import { Bot, Gamepad2 } from "lucide-react";
import { hasRole, levelOf, levels, roleOf } from "../lib/game.mjs";
import { levelAt, levels as ranks, series, seriesFor } from "../lib/collection.mjs";
import { kits } from "../lib/physics.mjs";
import { ringOf, rings } from "../lib/rings.mjs";
import { liveOfPlayer, statsOf } from "../lib/stats.mjs";
import { Boule } from "./Collection";
import { Stats, Tiles } from "./Profile";
import { Presence } from "./Presence";
import { Ring } from "./Rings";
import { Portrait, Stars } from "./Cup";
import { players } from "../lib/joueurs.mjs";
import { isCup } from "../lib/tournoi.mjs";
import { Rivalry } from "./Rivals";

function Rank({ level }) {
  return (
    <div className="rank">
      <b>
        <em>{level.n}</em>
        {level.name}
      </b>
    </div>
  );
}
// What the player did since the start of the game on screen.
function Now({ g, i }) {
  const { boules, shots, hits, gap, carreaux, biberons } = liveOfPlayer(g, i);
  return (
    <section className="prep-section">
      <h3>
        <Gamepad2 />
        Dans cette partie
      </h3>
      {!boules ? (
        <p className="note">Pas encore de boule jouée.</p>
      ) : (
        <Tiles
          list={[
            [boules > 1 ? "Boules jouées" : "Boule jouée", boules],
            ["Tirs réussis", shots ? `${hits}/${shots}` : "–"],
            ["Écart au but", gap == null ? "–" : Math.round(gap * 100) + " cm"],
            [carreaux > 1 ? "Carreaux" : "Carreau", carreaux],
            [biberons > 1 ? "Biberons" : "Biberon", biberons],
          ]}
        />
      )}
    </section>
  );
}
// Someone else, or oneself, seen by touching their name. `own`: figures kept on this device, for its
// player. Those of the others came with them into the room. `roles`: a button to exchange roles with a teammate.
export function PlayerCard({ g, i, local, away, own, rival, roles }) {
  const p = g.players[i],
    set = seriesFor(g, i, p.kit),
    playing = g.phase !== "lobby";
  const gear = (
    <div className="gear">
      <div>
        <Boule set={set} kit={p.kit} team={i % 2} />
        <span>
          <b>{series[set].name}</b>
          <small>
            {hasRole(g, i) && g.lot !== true ? kits[roleOf(p)].role + " · " : ""}
            {kits[p.kit].gram} g
          </small>
        </span>
      </div>
      {(!p.bot || p.cast) && p.rond && (
        <div>
          <Ring id={ringOf(p.rond)} />
          <span>
            <b>{rings[p.rond]?.name}</b>
            <small>Rond de lancer</small>
          </span>
        </div>
      )}
    </div>
  );
  if (p.bot && isCup(g)) {
    const { stars, note } = players[p.name];
    return (
      <div className="profile playercard">
        <div className="botnote">
          <Portrait name={p.name} />
          <p>
            <b>{note}</b>
            <Stars n={stars} /> Joueur du tournoi. C’est un ordi.
          </p>
        </div>
        {gear}
        {playing && <Now g={g} i={i} />}
      </div>
    );
  }
  if (p.bot) {
    // The computer in the place of someone who left always plays at the usual level.
    const { name, note } = levels[p.standIn ? "club" : levelOf(g.level)];
    return (
      <div className="profile playercard">
        <div className="botnote">
          {p.cast ? <Portrait name={p.name} /> : <Bot aria-hidden />}
          <p>
            <b>C’est un ordi, niveau {name}</b>
            {p.standIn ? "Il a pris la place d’un joueur parti." : `${note}. Personne ne joue derrière ce prénom.`}
          </p>
        </div>
        {gear}
        {roles}
        {playing && <Now g={g} i={i} />}
      </div>
    );
  }
  if (p.kid)
    return (
      <div className="profile playercard">
        <div className="standing">{!local && <Presence p={p} away={away} />}</div>
        <p className="note">C’est un enfant. Le jeu vise pour lui et il n’a qu’une jauge. Il ne voit pas le chat, et cette partie ne compte dans les stats de personne.</p>
        {roles}
        {playing && <Now g={g} i={i} />}
      </div>
    );
  const stats = own ?? (p.stats && statsOf(p.stats));
  return (
    <div className="profile playercard">
      <div className="standing">
        {ranks[p.level - 1] && <Rank level={ranks[p.level - 1]} />}
        {!local && <Presence p={p} away={away} />}
      </div>
      {gear}
      {roles}
      {playing && <Now g={g} i={i} />}
      {!local && !own && <Rivalry rival={rival} name={p.name} />}
      {stats ? (
        <Stats stats={stats} title={own ? "Mes stats" : "Ses stats"} none="Aucune partie en ligne finie pour l’instant." />
      ) : (
        <p className="note">Ses stats ne sont pas arrivées jusqu’ici.</p>
      )}
    </div>
  );
}
// From the list of friends, outside any game.
export function FriendCard({ friend }) {
  if (!friend.stats)
    return (
      <div className="profile playercard">
        <Rivalry rival={friend.rival} name={friend.name} />
        <p className="note">
          {friend.name} joue sans compte Google : son niveau et ses stats restent sur son appareil. Tu les vois
          quand vous êtes dans le même salon.
        </p>
      </div>
    );
  return (
    <div className="profile playercard">
      <Rank level={levelAt(friend.xp)} />
      <Rivalry rival={friend.rival} name={friend.name} />
      <Stats stats={friend.stats} title="Ses stats" none="Aucune partie en ligne finie pour l’instant." />
    </div>
  );
}

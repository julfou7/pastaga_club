"use client";
// « Les 100 défis » : the list, the score and the end of a try. Rules and situations: lib/cent.mjs.
import { ArrowRight, Check, ChevronDown, Crosshair, Eye, Lightbulb, Lock, RotateCcw, Star, Trophy, X } from "lucide-react";
import { useState } from "react";
import {
  challengeOf, countStars, first, hasStar, hintOf, isLast, layout, nextOf, open, outcomeOf, patience, rankOf, rankText,
  tierOf, tiers, triesOf, wise,
} from "../lib/cent.mjs";
import { points } from "../lib/game.mjs";
import { mapName } from "../lib/maps.mjs";

const names = {
  pointe: "Pointer", roule: "Rouler", porte: "Portée", tire: "Tirer", raspe: "Tirer à la raspaille", but: "Tirer le but",
  vide: "Tirer dans le vide", tard: "Trop tard",
};
const nameOf = (choice) => names[choice.split(":")[0]];
const plural = (n) => `${n} boule${n > 1 ? "s" : ""}`;

// The ground seen from above: the jack in the middle, the thrower at the bottom.
function Ground({ challenge }) {
  const [jack, ...balls] = layout(challenge);
  return (
    <svg className="centplan" viewBox="-100 -100 200 200" aria-hidden>
      <circle className="ring" r="50" />
      <circle className="ring" r="96" />
      {balls.map((p) => (
        <circle key={p.id} className={"team" + p.player} cx={(p.x - jack.x) * 100} cy={(p.z - jack.z) * -100} r="8" />
      ))}
      <circle className="jack" r="5" />
    </svg>
  );
}
function Stars({ goal, choice, words }) {
  return (
    <span
      className={"centstars" + (words ? " words" : "")}
      role="img"
      aria-label={`Objectif ${goal ? "atteint" : "manqué"}, bon choix ${choice ? "trouvé" : "à trouver"}`}
    >
      <span className={goal ? "won" : ""}>
        <Star aria-hidden />
        {words && "Objectif"}
      </span>
      <span className={choice ? "won" : ""}>
        <Star aria-hidden />
        {words && "Bon choix"}
      </span>
    </span>
  );
}
export function CentMap({ passed, stars, play, tir }) {
  const next = nextOf(passed),
    ready = first - open + 1, // the last one that can be played for now
    [picked, setPicked] = useState(Math.max(next, ready)),
    [tier, setTier] = useState(tierOf(picked)),
    challenge = challengeOf(picked);
  return (
    <div className="tirsetup cent">
      <p>
        {passed
          ? next === 0 ? `N° 1 de la pétanque ! ${passed + countStars(stars)} étoiles sur 200.` : `Tu es ${rankText(rankOf(passed))} sur 100, avec ${passed + countStars(stars)} étoiles.`
          : "Trouve le bon coup, puis réussis-le. On part du n° 100, et on descend jusqu’au n° 1."}
      </p>
      <section className="levelcard" aria-live="polite">
        <Ground challenge={challenge} />
        <div>
          <small>
            Défi n° {picked} · {mapName(challenge.map)}
          </small>
          <b>{challenge.name}</b>
          <span>
            {challenge.goal.text}, avec {plural(challenge.boules)}
            {challenge.theirs ? ` contre ${challenge.theirs}` : ""}.
          </span>
        </div>
      </section>
      <ol className="tiers">
        {tiers.map(({ name, note }, t) => {
          const top = first - 10 * t,
            list = Array.from({ length: 10 }, (_, i) => top - i),
            soon = top < ready,
            unfolded = t === tier && !soon,
            done = Math.min(Math.max(passed - 10 * t, 0), 10);
          return (
            <li key={name}>
              <button
                type="button"
                className="tier"
                disabled={soon}
                aria-expanded={unfolded}
                onClick={() => setTier(unfolded ? -1 : t)}
              >
                <small>
                  {top} à {top - 9}
                </small>
                <b>{name}</b>
                <span>{soon ? "Bientôt" : `${done}/10`}</span>
                {!soon && <ChevronDown aria-hidden />}
              </button>
              {unfolded && (
                <>
                  <p>{note}</p>
                  <span className="rungs">
                    {list.map((n) => {
                      const won = n > next,
                        shut = n < next;
                      return (
                        <span key={n}>
                          <button
                            type="button"
                            className={won ? "won" : n === next ? "next" : ""}
                            disabled={shut}
                            aria-pressed={n === picked}
                            aria-label={`Défi n° ${n}${won ? `, réussi${hasStar(stars, n) ? ", bon choix trouvé" : ""}` : shut ? ", fermé" : ""}`}
                            onClick={() => setPicked(n)}
                          >
                            {shut ? <Lock /> : n}
                          </button>
                          {!shut && <Stars goal={won} choice={hasStar(stars, n)} />}
                        </span>
                      );
                    })}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <button className="btn gold" onClick={() => play(picked)}>
        <Trophy />
        {picked > next ? `Rejouer le défi n° ${picked}` : `Jouer le défi n° ${picked}`}
      </button>
      {next > 0 && next < ready && <p className="note">Tu as passé tous les défis ouverts. La suite arrive bientôt.</p>}
      <button className="link callfriend" onClick={tir}>
        <Crosshair />
        Tir de précision, 24 niveaux
      </button>
    </div>
  );
}
export function CentRules({ close }) {
  return (
    <div className="tirsetup">
      <ul className="defirules">
        <li>La mène est déjà commencée. Lis le terrain, puis atteins l’objectif affiché en haut.</li>
        <li>
          Tous les lancers sont permis. <b>Une étoile pour l’objectif, une pour le bon choix.</b>
        </li>
        <li>Les essais sont illimités, avec les mêmes boules à la même place. L’objectif atteint ouvre le défi suivant.</li>
        <li>Un mauvais choix donne un indice. Après {patience} essais perdus, tu peux regarder le bon coup.</li>
      </ul>
      <button className="btn gold" onClick={close}>
        Ça roule !
      </button>
    </div>
  );
}
export function CentScore({ g, anim }) {
  const { n } = g.cent,
    { goal, boules, theirs = 0, score: score13 } = challengeOf(n), // `score13`: the score of the game, near its end
    hold = goal.kind === "hold", // the points of the other side are the ones to watch
    // The points of the throw in progress wait for the boules to stop.
    balls = anim ? g.last.before : g.balls,
    jack = balls.find((p) => p.k === 3),
    now = points({ balls }),
    score =
      goal.kind === "near"
        ? balls.filter((p) => p.player === 0 && p.k !== 3 && jack && Math.hypot(p.x - jack.x, p.z - jack.z) <= goal.cm / 100).length
        : now.team === (hold ? 1 : 0) ? now.n : 0,
    [left, rest] = g.left;
  return (
    <div className="tirscore centscore">
      <strong>
        {score}
        <small>{hold ? ` max ${goal.n}` : `/${goal.n}`}</small>
      </strong>
      <div>
        <span className="centhead">
          <small>
            Défi n° {n}
            {score13 && ` · ${score13.join(" à ")}`}
          </small>
          <span className="pips" aria-label={`${plural(left)} à jouer`}>
            {Array.from({ length: boules }, (_, i) => (
              <i key={i} className={left > i ? "ready" : ""} />
            ))}
          </span>
          {theirs > 0 && (
            <span className="pips theirs" aria-label={`${plural(rest)} à jouer pour l’adversaire`}>
              {Array.from({ length: theirs }, (_, i) => (
                <i key={i} className={rest > i ? "ready" : ""} />
              ))}
            </span>
          )}
        </span>
        <span>{goal.text}</span>
      </div>
    </div>
  );
}
// Presents the situation before the first boule.
export function CentNote({ g }) {
  const { name, text, chrono } = challengeOf(g.cent.n),
    { mirror } = g.cent;
  return (
    <aside className="tip" aria-live="polite">
      {mirror ? <Eye size={20} /> : <Trophy size={20} />}
      <div>
        <b>{mirror ? "Regarde bien Dédé" : name}</b>
        <p>{mirror ? "Mêmes boules, même terrain : voilà le coup à jouer." : text}</p>
        {chrono && !mirror && <p>{chrono} s par boule.</p>}
      </div>
    </aside>
  );
}
// What was chosen, boule by boule.
function Choices({ choices }) {
  return (
    <ol className="centchoices">
      {choices.map(({ choice, good, astray }, i) => (
        <li key={i} className={good ? "good" : ""}>
          {good ? <Check aria-label="Bon choix" /> : <X aria-label="Mauvais choix" />}
          {nameOf(choice) + (astray ? ", mais pas cette boule" : "")}
        </li>
      ))}
    </ol>
  );
}
export function CentEnd({ g, stars, again, watch, play, map, look, children }) {
  const { n, choices, mirror, fresh, late } = g.cent,
    { name, why, hints } = challengeOf(n),
    passed = outcomeOf(g),
    right = wise(g),
    next = challengeOf(n - 1),
    { fails } = triesOf(g),
    hint = passed ? hints[0] : hintOf(g);
  return (
    <div className="veil resultveil">
      <div className="panel small levelend centend">
        <div className="eyebrow">
          Défi n° {n} · {name}
        </div>
        {passed && !mirror && <Trophy className="cup" />}
        <h2>
          {mirror
            ? "Voilà le bon coup"
            : late
              ? "Trop tard !"
              : passed
                ? n === 1
                  ? "N° 1 de la pétanque !"
                  : right
                    ? "Bien vu, bien joué !"
                    : "Réussi, avec de la chance !"
                : right
                  ? "Bon choix, il manquait le geste"
                  : "Pas encore !"}
        </h2>
        {!mirror && <Stars goal={passed} choice={right || hasStar(stars, n)} words />}
        <Choices choices={choices} />
        {right ? (
          <p>{why}</p>
        ) : (
          <p className="centhint">
            <Lightbulb aria-hidden />
            <span>
              {passed && "Il y a un meilleur coup. "}
              {hint}
            </span>
          </p>
        )}
        {mirror ? (
          <button className="btn gold" onClick={again}>
            <RotateCcw />À moi !
          </button>
        ) : passed && next ? (
          <button className="btn gold" onClick={() => play(n - 1)}>
            <ArrowRight />
            Défi n° {n - 1}
          </button>
        ) : passed ? (
          <p>
            <b>
              {n === 1
                ? "Les 100 défis sont passés. Ton trophée t’attend dans « Mon profil »."
                : "Tu as passé tous les défis ouverts. La suite arrive bientôt."}
            </b>
          </p>
        ) : (
          <button className="btn gold" onClick={again}>
            <RotateCcw />
            Réessayer
          </button>
        )}
        {passed && !mirror && isLast(n) && fresh && <p>Palier terminé : {tiers[tierOf(n)].name.toLowerCase()}.</p>}
        {children}
        {!mirror && (passed || !fresh || fails >= patience) && (
          <button className="link callfriend" onClick={watch}>
            <Eye />
            Voir le bon coup
          </button>
        )}
        {passed && !mirror && (
          <button className="link" onClick={again}>
            Rejouer ce défi
          </button>
        )}
        <button className="link" onClick={look}>
          Voir les mesures
        </button>
        <button className="link" onClick={map}>
          Voir les 100 défis
        </button>
      </div>
    </div>
  );
}

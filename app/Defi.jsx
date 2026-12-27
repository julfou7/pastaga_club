"use client";
import { CalendarDays, Check, Share2, Trophy, UserRoundPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { fmtGap, points } from "../lib/game.mjs";
import { bestOf, boules, isDone, scoreOf, shareText, situationOf } from "../lib/defi.mjs";

const plural = (n) => `${n} point${n > 1 ? "s" : ""}`;
const Rules = () => (
  <ul className="defirules">
    <li>Tout le monde a le même terrain, avec les boules déjà en place.</li>
    <li>
      <b>{boules} boules</b> à jouer, en pointant ou en tirant. L’adversaire n’en a plus.
    </li>
    <li>Tes points de la mène font ton score. Si l’autre garde le point, c’est zéro.</li>
    <li>
      <b>Un seul essai</b>, et un nouveau défi chaque jour à minuit, heure de Paris.
    </li>
  </ul>
);
export function DefiRules({ close }) {
  return (
    <div className="tirsetup">
      <Rules />
      <button className="btn gold" onClick={close}>
        Ça roule !
      </button>
    </div>
  );
}
// Points as round marks, the ones that were possible in outline.
function Pearls({ score, most }) {
  return (
    <span className="pearls" aria-hidden>
      {Array.from({ length: most }, (_, i) => (
        <i key={i} className={i < score ? "won" : ""} />
      ))}
    </span>
  );
}
const verdicts = [
  "Rien aujourd’hui. C’est toi qui payes la tournée.",
  "Un point, c’est un point. Au comptoir, tu diras deux.",
  "Joli ! Il y en a qui vont se taire à l’apéro.",
  "Oh fan ! Ça, c’est de la mène.",
];
// Which friends played today. Their points stay hidden until the player's own attempt is over.
function DefiFriends({ friends, mine, open }) {
  const { me, refresh } = friends;
  useEffect(() => {
    refresh();
  }, []);
  if (!me?.friends.length)
    return (
      <button className="link callfriend" onClick={open}>
        <UserRoundPlus />
        {me ? "Ajouter un ami pour comparer" : "Comparer avec mes amis"}
      </button>
    );
  const list = me.friends.toSorted((a, b) => b.done - a.done || (b.points ?? 0) - (a.points ?? 0)),
    done = list.filter((f) => f.done).length;
  return (
    <section className="defifriends">
      <h3>{done ? `Tes amis : ${done} sur ${list.length} ont joué` : "Aucun ami n’a encore joué"}</h3>
      <ul>
        {list.map((f) => (
          <li key={f.name} className={f.done ? "done" : ""}>
            <b>{f.name}</b>
            {!f.done ? (
              <small>Pas encore</small>
            ) : mine && f.points !== null ? (
              <span>{plural(f.points)}</span>
            ) : (
              <span>
                <Check /> Fait
              </span>
            )}
          </li>
        ))}
      </ul>
      {!mine && done > 0 && <p className="note">Leurs points s’affichent quand tu as fini.</p>}
    </section>
  );
}
function Result({ g, pop, friends, open }) {
  // The text to copy by hand, when the browser refuses to copy it.
  const [text, setText] = useState("");
  const score = scoreOf(g),
    { most } = g.defi,
    best = bestOf(g);
  async function share() {
    const words = shareText(g, fmtGap),
      url = location.origin + location.pathname + "?defi";
    try {
      if (navigator.share && matchMedia("(pointer:coarse)").matches) {
        await navigator.share({ text: words, url });
        return;
      }
      await navigator.clipboard.writeText(words + "\n" + url);
      pop("Résultat copié, envoie-le aux collègues !");
    } catch (e) {
      if (e.name !== "AbortError") setText(words + "\n" + url);
    }
  }
  return (
    <>
      <p className="tirtotal">
        {score}
        <small>/{most} points</small>
      </p>
      <Pearls score={score} most={most} />
      <p>
        {score === most
          ? "Toutes tes boules comptent. Il n’y a rien à ajouter."
          : verdicts[Math.min(score, verdicts.length - 1)]}
      </p>
      {best !== null && <p>Ta meilleure boule : {fmtGap(best)} du bouchon</p>}
      <DefiFriends friends={friends} mine open={open} />
      <button className="btn gold" onClick={share}>
        <Share2 />
        Envoyer mon résultat
      </button>
      {text && (
        <textarea
          className="sharetext"
          aria-label="Résultat à copier"
          readOnly
          rows={5}
          autoFocus
          onFocus={(e) => e.target.select()}
          value={text}
        />
      )}
    </>
  );
}
// `saved`: the attempt of the day on this device, or null.
export function DefiSetup({ n, saved, play, pop, friends, open, gift }) {
  if (saved && isDone(saved))
    return (
      <div className="tirsetup">
        <Result g={saved} pop={pop} friends={friends} open={open} />
        {gift}
        <button className="link" onClick={play}>
          Revoir le terrain
        </button>
        <p className="note">Le prochain défi arrive à minuit, heure de Paris.</p>
      </div>
    );
  return (
    <div className="tirsetup">
      <p className="definame">{situationOf(n).name}</p>
      <Rules />
      {gift}
      <button className="btn gold" onClick={play}>
        <CalendarDays />
        {saved ? "Reprendre mon essai" : "Jouer mon essai"}
      </button>
      <DefiFriends friends={friends} open={open} />
    </div>
  );
}
export function DefiScore({ g, anim }) {
  // The points of the throw in progress wait for the boules to stop.
  const now = anim ? points({ balls: g.last.before }) : points(g),
    score = !anim && g.result ? scoreOf(g) : now.team === 0 ? now.n : 0,
    left = g.left[0];
  return (
    <div className="tirscore">
      <strong>
        {score}
        <small>/{g.defi.most}</small>
      </strong>
      <div>
        <span>Défi n° {g.defi.n}</span>
        <span className="pips" aria-label={`${left} boule${left > 1 ? "s" : ""} à jouer`}>
          {Array.from({ length: boules }, (_, i) => (
            <i key={i} className={left > i ? "ready" : ""} />
          ))}
        </span>
      </div>
    </div>
  );
}
// Presents the situation before the first boule.
export function DefiNote({ g }) {
  const { team, n } = points(g);
  return (
    <aside className="tip" aria-live="polite">
      <CalendarDays size={20} />
      <div>
        <b>{situationOf(g.defi.n).name}</b>
        <p>
          {team === 0 ? "Tu as" : "L’adversaire a"} {n > 1 ? plural(n) : "le point"}. Il te reste{" "}
          {boules} boules pour marquer le plus possible.
        </p>
      </div>
    </aside>
  );
}
export function DefiEnd({ g, pop, look, exit, friends, open, children }) {
  return (
    <div className="veil resultveil">
      <div className="panel small defiend">
        <div className="eyebrow">Défi du jour n° {g.defi.n}</div>
        {scoreOf(g) === g.defi.most && <Trophy className="cup" />}
        <h2>
          {g.result.reason === "But nul"
            ? "Le bouchon est sorti !"
            : scoreOf(g)
              ? "Tu marques !"
              : "Pas de point"}
        </h2>
        <Result g={g} pop={pop} friends={friends} open={open} />
        {children}
        <button className="link" onClick={look}>
          Voir les mesures
        </button>
        <button className="link" onClick={exit}>
          Terminer
        </button>
      </div>
    </div>
  );
}

"use client";
// Who plays which role in a team: picked before the game, then organised with the teammates from one mène to the next.
// Styles: roles.css.
import { Blend, Check, Crosshair, Dices, Hourglass, Repeat2, Target, X } from "lucide-react";
import { useState } from "react";
import { awaitedFor, formats, holderOf, isPlanAgreed, movedBy, plannedKit, planFor, planOf, refusedPlan, roleOf } from "../lib/game.mjs";
import { kits } from "../lib/physics.mjs";

const icons = [Target, Blend, Crosshair];
const RoleIcon = ({ kit }) => {
  const Icon = icons[kit];
  return <Icon aria-hidden />;
};
const lower = (kit) => kits[kit].role.toLowerCase();
const namesOf = (g, seats) => seats.map((i) => g.players[i].name).join(" et ");
// What just happened to the roles, said to the player at `seat`. `was`: the state before, `{ kit, plan }`.
export function roleNews(g, seat, was) {
  const kit = roleOf(g.players[seat]),
    plan = planOf(g, seat),
    no = refusedPlan(g, seat),
    next = `à la mène\u00a0${g.round + 1}`;
  if (was.kit !== kit) return g.phase === "won" ? `C’est d’accord, tu seras ${lower(kit)}.` : `Tu es maintenant ${lower(kit)}.`;
  if (no && was.plan?.id === no.id && no.no !== seat && (no.by === seat || no.kits[seat] !== kit))
    return `${g.players[no.no].name} ${no.no === no.by ? "annule l’échange" : "préfère ne pas changer"}.`;
  if (plan && isPlanAgreed(g, plan) && !(was.plan?.id === plan.id && was.agreed))
    return plan.kits[seat] === kit ? `C’est d’accord, les rôles changent ${next}.` : `C’est d’accord, tu seras ${lower(plan.kits[seat])} ${next}.`;
  return "";
}
// Where the team stands: "ask" (this player must answer), "wait", "agreed" or "".
export const stateOf = (g, seat) => {
  const plan = planOf(g, seat);
  return !plan ? "" : planFor(g, seat) ? "ask" : isPlanAgreed(g, plan) ? "agreed" : "wait";
};
const badges = { ask: null, wait: <Hourglass />, agreed: <Check /> };
const told = { "": "", ask: ", on te propose un échange", wait: ", en attente d’une réponse", agreed: ", échange prévu à la prochaine mène" };
// The same mark, for the one button that holds every action on a phone.
export const rolesMark = (state) => ({ badge: state && (badges[state] ?? "!"), told: told[state] });
// In sight during the whole mène, whoever plays. On a phone, among the actions.
export function RolesTool({ g, seat, disabled, open }) {
  const state = stateOf(g, seat);
  return (
    <button type="button" className={"round rolestool " + state} disabled={disabled} onClick={open} aria-label={"Rôles de l’équipe" + told[state]}>
      <Repeat2 />
      <span aria-hidden>Rôles</span>
      {state && <i aria-hidden>{badges[state] ?? "!"}</i>}
    </button>
  );
}
// An exchange waits for the next mène: until then, the role still played stays written, during the gauges too. A message
// alone was gone too soon, and the gauges of the old role felt too hard (Julian, 2026-12-28).
export function RoleStill({ g, seat }) {
  const next = plannedKit(g, seat);
  return next === null ? null : (
    <p className="rolestill">
      <b>Encore {lower(roleOf(g.players[seat]))}</b>
      <span>{kits[next].role} à la mène {g.round + 1}</span>
    </p>
  );
}
// The same way in, between two mènes: an icon beside the names of the team.
export function RolesDoor({ g, seat, open }) {
  const state = stateOf(g, seat);
  return (
    <button type="button" className={"rolesdoor " + state} onClick={open} aria-label={"Changer les rôles" + told[state]}>
      <i aria-hidden>{state === "wait" ? <Hourglass /> : <Repeat2 />}</i>
    </button>
  );
}
// The same way in, once the game is over, for the return game: what a teammate asks, or the role of this player.
export function RolesAgain({ g, seat, busy, answer, open }) {
  const plan = planFor(g, seat),
    waits = stateOf(g, seat) === "wait";
  return plan ? (
    <div className="rolecall again">
      <RoleCall g={g} seat={seat} plan={plan} busy={busy} answer={answer} open={open} />
    </div>
  ) : (
    <button type="button" className="btn cream roleagain" disabled={busy} onClick={open}>
      {waits ? <Hourglass /> : <Repeat2 />}
      {waits ? "Échange proposé" : `${kits[roleOf(g.players[seat])].role} · Changer de rôle`}
    </button>
  );
}
// On the card of a player: exchange with them, or choose for oneself.
export const RolesSwap = ({ g, seat, other, open }) => (
  <button type="button" className="btn cream roleswap" onClick={open}>
    <Repeat2 />
    {seat === other ? "Changer de rôle" : `Échanger nos rôles${g.phase === "won" ? " à la revanche" : ""}`}
  </button>
);
// A teammate proposes another role: one line, while someone else plays.
export function RoleCall({ g, seat, plan, busy, answer, open }) {
  return (
    <>
      <button type="button" className="rolewhat" onClick={open} aria-label={`${g.players[plan.by].name} te propose d’être ${lower(plan.kits[seat])}. Voir les rôles`}>
        <RoleIcon kit={plan.kits[seat]} />
        <span>
          <small>{g.players[plan.by].name} te propose</small>
          <b>{kits[plan.kits[seat]].role}</b>
        </span>
      </button>
      <button type="button" className="rolesay" disabled={busy} onClick={() => answer(plan, false)}>
        Non
      </button>
      <button type="button" className="rolesay yes" disabled={busy} onClick={() => answer(plan, true)}>
        Oui
      </button>
    </>
  );
}
// The team organises itself: one place per role, and a press swaps two names. `propose` receives the roles and the
// plan they replace, `answer` a plan and a yes or a no.
// `swap`: a teammate touched on the score, whose role is already exchanged with the one of this player.
export function RolesPanel({ g, close, ...rest }) {
  const crew = g.players.flatMap((p, i) => (p && i % 2 === rest.seat % 2 ? [i] : []));
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Rôles de l’équipe" className={"panel small rolesplan t" + (rest.seat % 2)}>
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Les rôles</h2>
        <p className="when">{g.phase === "won" ? "pour la revanche" : `pour la mène ${g.round + 1}`}</p>
        {/* A teammate proposed something meanwhile, or the roles have changed: that takes the place of what was tried. */}
        <Places key={[planOf(g, rest.seat)?.id, ...crew.map((i) => roleOf(g.players[i]))].join()} g={g} crew={crew} close={close} {...rest} />
      </div>
    </div>
  );
}
function Places({ g, crew, seat, swap, busy, propose, answer, close }) {
  const pair = crew.length === 2,
    plan = planOf(g, seat),
    no = refusedPlan(g, seat),
    state = stateOf(g, seat),
    now = Object.fromEntries(crew.map((i) => [i, roleOf(g.players[i])])),
    base = plan?.kits ?? now,
    [draft, setDraft] = useState(() => (crew.includes(swap) && swap !== seat && !plan ? { ...now, [seat]: now[swap], [swap]: now[seat] } : null)),
    // Who moves at the next press. At first, the player themselves.
    [picked, setPicked] = useState(seat),
    changed = draft && crew.some((i) => draft[i] !== base[i]),
    shown = changed ? draft : base,
    moved = movedBy(g, shown);
  const press = (i) => {
    const from = pair ? crew.find((n) => n !== i) : picked;
    if (from == null) return setPicked(i);
    if (from === i) return setPicked(null);
    setDraft({ ...shown, [from]: shown[i], [i]: shown[from] });
  };
  const awaited = plan && !changed ? awaitedFor(g, plan) : [],
    asked = changed ? moved.filter((i) => i !== seat && awaitedFor(g, { kits: draft, yes: [] }).includes(i)) : [],
    involved = plan && (plan.by === seat || movedBy(g, plan.kits).includes(seat)),
    say = (yes) => {
      answer(plan, yes);
      if (yes) close();
    };
  const note = changed
    ? moved.length ? "" : "Rien ne change."
    : state === "ask"
      ? `${g.players[plan.by].name} propose cet échange.`
      : state === "wait"
        ? `On attend la réponse de ${namesOf(g, awaited)}.`
        : state === "agreed"
          ? "C’est d’accord !"
          : no && no.no !== seat
            ? `${g.players[no.no].name} ${no.no === no.by ? "a annulé" : "a dit non"}.`
            : pair
              ? "Touche un rôle pour échanger."
              : picked === seat ? "Touche le rôle que tu veux." : picked == null ? "Touche un prénom à déplacer." : `Touche la place de ${g.players[picked].name}.`;
  return (
    <>
      <div className="roleseats" role="group" aria-label="Qui joue quoi">
        {[...crew].sort((a, b) => shown[a] - shown[b]).map((i) => {
          const kit = shown[i],
            sure = plan && !changed && moved.includes(i);
          return (
            <button
              key={kit}
              type="button"
              disabled={busy}
              aria-pressed={pair ? undefined : picked === i}
              className={(moved.includes(i) ? "moved " : "") + (!pair && picked === i ? "picked" : "")}
              aria-label={`${kits[kit].role} : ${g.players[i].name}${i === seat ? " (toi)" : ""}`}
              onClick={() => press(i)}
            >
              <RoleIcon kit={kit} />
              <span>{kits[kit].role}</span>
              <b key={i} className={i === seat ? "you" : undefined}>
                <em>{g.players[i].name}</em>
              </b>
              {sure && (
                <i className={awaited.includes(i) ? "" : "yes"}>
                  {awaited.includes(i) ? <Hourglass aria-label="Pas encore répondu" /> : <Check aria-label="D’accord" />}
                </i>
              )}
            </button>
          );
        })}
        {pair && <Repeat2 className="swap" aria-hidden />}
      </div>
      {note && <p className="rolenote" role="status">{note}</p>}
      {moved.length > 0 && <p className="rolekeep">{g.phase === "won" ? "Chacun prend les boules de son rôle." : "Chacun garde ses boules jusqu’à la fin de la partie."}</p>}
      {changed ? (
        moved.length > 0 && (
          <button
            type="button"
            className="btn gold"
            disabled={busy}
            onClick={() => {
              propose(draft, plan, asked.length ? namesOf(g, asked) : "");
              close();
            }}
          >
            {asked.length ? `Proposer à ${namesOf(g, asked)}` : "C’est bon"}
          </button>
        )
      ) : state === "ask" ? (
        <div className="answers">
          <button type="button" className="btn" disabled={busy} onClick={() => say(false)}>
            Non
          </button>
          <button type="button" className="btn gold" disabled={busy} onClick={() => say(true)}>
            D’accord
          </button>
        </div>
      ) : (
        involved && (
          <button type="button" className="btn compact" disabled={busy} onClick={() => say(false)}>
            Annuler l’échange
          </button>
        )
      )}
    </>
  );
}
// Before the game, a role is taken at once: `pick` receives it.
// `draw`: leaves them to the draw, before a tournament and between two of its rounds (`g.lot`). It is made at the start, and nobody
// has a role until then.
export function RolePick({ g, seat, busy, pick, draw }) {
  const crew = g.players.filter((p, i) => p && i % 2 === seat % 2).length,
    { roles } = formats[g.gaps ? crew : g.size],
    lot = g.lot === true || (g.phase === "won" && !!g.lot),
    kit = lot ? null : roleOf(g.players[seat]);
  return (
    <div className="rolepick">
      <h3>Ton rôle</h3>
      <div className="match-options" role="group" aria-label="Ton rôle">
        {roles.map((one) => (
          <button key={one} type="button" disabled={busy} aria-pressed={one === kit} onClick={() => one !== kit && pick(one)}>
            {kits[one].role}
            {!lot && (
              <small className={one === kit ? "you" : undefined}>
                {one === kit ? g.players[seat].name : g.players[holderOf(g, seat, one)]?.name ?? "Libre"}
              </small>
            )}
          </button>
        ))}
        {draw && (
          <button type="button" className="lot" disabled={busy} aria-pressed={lot} onClick={() => lot || draw()}>
            <Dices aria-hidden />
            Au hasard
          </button>
        )}
      </div>
      {lot && g.phase === "lobby" && <p className="lotsays">Réponse au lancement du tournoi !</p>}
    </div>
  );
}

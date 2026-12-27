"use client";
// Who plays which role in a team: picked before the game, then organised with the teammates from one mène to the next.
// Styles: roles.css.
import { Blend, Check, Crosshair, Hourglass, Repeat2, Target, X } from "lucide-react";
import { useState } from "react";
import { awaitedFor, formats, holderOf, isPlanAgreed, movedBy, planFor, planOf, refusedPlan } from "../lib/game.mjs";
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
  const { kit } = g.players[seat],
    plan = planOf(g, seat),
    no = refusedPlan(g, seat),
    next = `à la mène ${g.round + 1}`;
  if (was.kit !== kit) return `Tu es maintenant ${lower(kit)}.`;
  if (no && was.plan?.id === no.id && no.no !== seat && (no.by === seat || no.kits[seat] !== kit))
    return `${g.players[no.no].name} ${no.no === no.by ? "annule l’échange" : "préfère ne pas changer"}.`;
  if (plan && isPlanAgreed(g, plan) && !(was.plan?.id === plan.id && was.agreed))
    return plan.kits[seat] === kit ? `C’est d’accord, les rôles changent ${next}.` : `C’est d’accord, tu seras ${lower(plan.kits[seat])} ${next}.`;
  return "";
}
// Where the team stands: "ask" (this player must answer), "wait", "agreed" or "".
const stateOf = (g, seat) => {
  const plan = planOf(g, seat);
  return !plan ? "" : planFor(g, seat) ? "ask" : isPlanAgreed(g, plan) ? "agreed" : "wait";
};
const badges = { ask: null, wait: <Hourglass />, agreed: <Check /> };
const told = { "": "", ask: ", on te propose un échange", wait: ", en attente d’une réponse", agreed: ", échange prévu à la prochaine mène" };
// In sight during the whole mène, whoever plays.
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
// The same way in, between two mènes.
export function RolesDoor({ g, seat, open }) {
  const state = stateOf(g, seat),
    plan = planOf(g, seat);
  return (
    <button type="button" className={"rolesdoor " + state} onClick={open}>
      {state === "wait" ? <Hourglass aria-hidden /> : <Repeat2 aria-hidden />}
      <span>
        {state === "ask"
          ? `${g.players[plan.by].name} propose un échange`
          : state === "wait"
            ? `On attend ${namesOf(g, awaitedFor(g, plan))}`
            : "Changer les rôles"}
      </span>
    </button>
  );
}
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
export function RolesPanel({ g, close, ...rest }) {
  const crew = g.players.flatMap((p, i) => (p && i % 2 === rest.seat % 2 ? [i] : []));
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Rôles de l’équipe" className={"panel small rolesplan t" + (rest.seat % 2)}>
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Les rôles</h2>
        <p className="when">pour la mène {g.round + 1}</p>
        {/* A teammate proposed something meanwhile, or the roles have changed: that takes the place of what was tried. */}
        <Places key={[planOf(g, rest.seat)?.id, ...crew.map((i) => g.players[i].kit)].join()} g={g} crew={crew} close={close} {...rest} />
      </div>
    </div>
  );
}
function Places({ g, crew, seat, busy, propose, answer, close }) {
  const pair = crew.length === 2,
    plan = planOf(g, seat),
    no = refusedPlan(g, seat),
    state = stateOf(g, seat),
    now = Object.fromEntries(crew.map((i) => [i, g.players[i].kit])),
    base = plan?.kits ?? now,
    [draft, setDraft] = useState(null),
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
      <div className="places" role="group" aria-label="Qui joue quoi">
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
export function RolePick({ g, seat, busy, pick }) {
  const crew = g.players.filter((p, i) => p && i % 2 === seat % 2).length,
    { roles } = formats[g.gaps ? crew : g.size],
    { kit } = g.players[seat];
  return (
    <div className="rolepick">
      <h3>Ton rôle</h3>
      <div className="match-options" role="group" aria-label="Ton rôle">
        {roles.map((one) => (
          <button key={one} type="button" disabled={busy} aria-pressed={one === kit} onClick={() => one !== kit && pick(one)}>
            {kits[one].role}
            <small className={one === kit ? "you" : undefined}>
              {one === kit ? g.players[seat].name : g.players[holderOf(g, seat, one)]?.name ?? "Libre"}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}

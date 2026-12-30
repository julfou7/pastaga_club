"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Dices, Glasses, Lock, PartyPopper, PersonStanding, Scissors, Shirt, Smile, X } from "lucide-react";
import { anyLook, goalFor, groups, groupsIn as allGroupsIn, has, hides, lookOf, offered, optionsIn as allOptionsIn, shortLook, tabs } from "../lib/perso.mjs";
import { Head, OptionIcon } from "./PersoIcons";

const icons = { corps: PersonStanding, visage: Smile, poil: Scissors, tenue: Shirt, plus: Glasses, attitude: PartyPopper },
  teams = ["#1274d4", "#f05e27"],
  // Only what changes something in 3D.
  optionsIn = (group) => allOptionsIn(group, offered),
  groupsIn = (tab) => allGroupsIn(tab, offered);

// The character as in the game, dressed again with each choice. `look`: tried options included. `group`: what is being
// changed, to look closer at it. His outline holds his place until he is there, or where 3D does not work.
function Stage({ look, group, set, rond }) {
  const canvas = useRef(null),
    mirror = useRef(null),
    [state, setState] = useState("wait"),
    // One more each time the device took its graphics chip back, in the background for instance.
    [life, setLife] = useState(0);
  useEffect(() => {
    let gone = false;
    import("../lib/mirror.js")
      .then(({ createMirror }) => {
        if (gone) return;
        mirror.current = createMirror(canvas.current, {
          set,
          ring: rond,
          calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
          ready: () => setState("there"),
          failed(again) {
            setState(again && life < 3 ? "wait" : "none");
            if (again) setLife(life + 1);
          },
        });
        setState("loaded");
      })
      .catch(() => !gone && setState("none"));
    return () => {
      gone = true;
      mirror.current?.dispose();
      mirror.current = null;
    };
    // The boules and the ring do not change while this is open.
  }, [life]);
  useEffect(() => mirror.current?.show(look, group), [state, look, group]);
  return (
    <div className={"persostage " + state}>
      <svg viewBox="0 0 200 330" aria-hidden="true">
        <path
          className="shape"
          d="M100 12C119 12 127 27 125 44C124 57 117 66 113 71L114 80C133 84 146 90 150 108L159 170C160 180 147 182 145 173L135 124L133 184L128 292C128 302 107 302 107 292L101 200L99 200L93 292C93 302 72 302 72 292L67 184L65 124L55 173C53 182 40 180 41 170L50 108C54 90 67 84 86 80L87 71C83 66 76 57 75 44C73 27 81 12 100 12Z"
        />
      </svg>
      {state !== "none" && <canvas key={life} ref={canvas} role="img" aria-label="Ton perso" />}
    </div>
  );
}

const Dots = ({ to, value, pick }) => (
  <div className="persodots" role="group" aria-label="Couleur">
    {optionsIn(to).map(([id, o]) => (
      <button key={id} type="button" aria-label={o.name} title={o.name} aria-pressed={value === id} style={{ "--dot": o.color }} onClick={() => pick(id)}>
        <i />
      </button>
    ))}
  </div>
);

const shownTabs = () => Object.keys(tabs).filter((id) => groupsIn(id).length);

// « Mon perso »: a tab, one line of choices at a time, and everything else out of sight. Something still to win can be
// tried on, never kept. `look`: as kept on the device. `facts`: what the player did and won, see `has` in lib/perso.mjs.
export function Perso({ look: kept, facts, set, rond, keep, close }) {
  const [look, setLook] = useState(() => lookOf(kept, facts)),
    [tab, setTab] = useState(() => shownTabs()[0]),
    [group, setGroup] = useState(() => groupsIn(shownTabs()[0])[0]),
    // The option tried on and not won yet: { group, id }.
    [tried, setTried] = useState(null);
  const list = useRef(null);
  const { options, tint, colours, team } = groups[group],
    // Something without a model yet, from a draw or an older menu, looks like the first option.
    own = hides(group, look[group], offered) ? groups[group].first : look[group],
    shown = tried?.group === group ? tried.id : own,
    { name } = options[shown],
    worn = useMemo(() => (tried ? { ...look, [tried.group]: tried.id } : look), [look, tried]),
    goal = tried && goalFor(group, shown, facts);
  function go(next, from = tab) {
    setTab(from);
    setGroup(next);
    setTried(null);
    list.current?.scrollTo(0, 0);
  }
  function pick(id) {
    if (!has(group, id, facts)) return setTried({ group, id });
    setTried(null);
    setLook({ ...look, [group]: id });
  }
  return (
    <div className="perso" role="dialog" aria-modal="true" aria-label="Mon perso">
      <header>
        <button className="round" aria-label="Fermer sans garder" onClick={close}>
          <X />
        </button>
        <h2>Mon perso</h2>
        <button
          className="round"
          aria-label="Au hasard"
          title="Au hasard"
          onClick={() => {
            setTried(null);
            setLook(anyLook(facts, Math.random, offered));
          }}
        >
          <Dices />
        </button>
      </header>
      <Stage look={worn} group={group} set={set} rond={rond} />
      <section className={tint ? "tinted" : ""}>
        <nav aria-label="Catégories">
          {shownTabs().map((id) => {
            const Icon = icons[id],
              { name: title } = tabs[id];
            return (
              <button key={id} type="button" aria-label={title} title={title} aria-pressed={tab === id} onClick={() => go(groupsIn(id)[0], id)}>
                <Icon />
              </button>
            );
          })}
        </nav>
        <div className="persochips" role="group" aria-label={tabs[tab].name}>
          {groupsIn(tab).map((id) => (
            <button key={id} type="button" aria-pressed={group === id} onClick={(e) => {
                go(id);
                e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
              }}
            >
              {groups[id].name}
            </button>
          ))}
        </div>
        <p className="personame" aria-live="polite">
          <b>{name}</b>
          {goal ? <small>{goal.text}{goal.n > 1 && ` · tu en es à ${goal.now}`}</small> : team && <small>Toujours à la couleur de ton équipe</small>}
        </p>
        <div className="persolist" ref={list}>
          {colours ? (
            <div className="persoskins" role="group" aria-label={groups[group].name}>
              {optionsIn(group).map(([id, o]) => (
                <button key={id} type="button" aria-label={o.name} aria-pressed={own === id} onClick={() => pick(id)}>
                  <Head look={{ ...look, [group]: id }} bare />
                </button>
              ))}
            </div>
          ) : (
            <div className="persogrid" role="group" aria-label={groups[group].name}>
              {optionsIn(group).map(([id, o]) => {
                const left = has(group, id, facts) ? null : goalFor(group, id, facts),
                  mine = !left;
                return (
                  <button
                    key={id}
                    type="button"
                    className={(mine ? "" : "shut ") + (shown === id && !mine ? "tried" : "")}
                    aria-label={mine ? o.name : `${o.name}, à débloquer. ${left.text}`}
                    aria-pressed={own === id}
                    onClick={() => pick(id)}
                  >
                    <OptionIcon group={group} id={id} look={look} team={teams[0]} />
                    {left && (
                      <small>
                        <Lock />
                        {left.tag.replace("victoires", "vict.")}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <footer>
          {tint && <Dots to={tint} value={look[tint]} pick={(id) => setLook({ ...look, [tint]: id })} />}
          <button type="button" className="btn gold" onClick={() => keep(shortLook(look))}>
            <Check />
            {goal ? "Garder le reste" : "Garder"}
          </button>
        </footer>
      </section>
    </div>
  );
}

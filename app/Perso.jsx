"use client";
import { useRef, useState } from "react";
import { Check, Dices, Glasses, Lock, PartyPopper, PersonStanding, Scissors, Shirt, Smile, X } from "lucide-react";
import { anyLook, groups, isOwned, lookOf, shortLook, tabs, tagOf, taskOf } from "../lib/perso.mjs";
import { Head, OptionIcon } from "./PersoIcons";

const icons = { corps: PersonStanding, visage: Smile, poil: Scissors, tenue: Shirt, plus: Glasses, attitude: PartyPopper },
  teams = ["#1274d4", "#f05e27"];

// Where the character in 3D will stand (docs/PERSO-3D.md): it gets `look`, tried options included, and the group being
// changed, to look closer at it. Until then, an empty place.
function Stage() {
  return (
    <div className="persostage">
      <svg viewBox="0 0 200 330" role="img" aria-label="Place du personnage en 3D">
        <ellipse className="ring" cx="100" cy="304" rx="82" ry="17" />
        <path
          className="shape"
          d="M100 12C119 12 127 27 125 44C124 57 117 66 113 71L114 80C133 84 146 90 150 108L159 170C160 180 147 182 145 173L135 124L133 184L128 292C128 302 107 302 107 292L101 200L99 200L93 292C93 302 72 302 72 292L67 184L65 124L55 173C53 182 40 180 41 170L50 108C54 90 67 84 86 80L87 71C83 66 76 57 75 44C73 27 81 12 100 12Z"
        />
        <text x="100" y="136">
          Perso
          <tspan x="100" dy="24">
            en 3D
          </tspan>
        </text>
      </svg>
    </div>
  );
}

const Dots = ({ to, value, pick }) => (
  <div className="persodots" role="group" aria-label="Couleur">
    {Object.entries(groups[to].options).map(([id, o]) => (
      <button key={id} type="button" aria-label={o.name} title={o.name} aria-pressed={value === id} style={{ "--dot": o.color }} onClick={() => pick(id)}>
        <i />
      </button>
    ))}
  </div>
);

// « Mon perso »: a tab, one line of choices at a time, and everything else out of sight. Something still to win can be
// tried on, never kept. `look`: as kept on the device. `progress`: see `isOwned` in lib/perso.mjs.
export function Perso({ look: kept, progress, keep, close }) {
  const [look, setLook] = useState(() => lookOf(kept, progress)),
    [tab, setTab] = useState("corps"),
    [group, setGroup] = useState("base"),
    // The option tried on and not won yet: { group, id }.
    [tried, setTried] = useState(null);
  const list = useRef(null);
  const { options, tint, colours, team } = groups[group],
    shown = tried?.group === group ? tried.id : look[group],
    { name, how } = options[shown],
    tag = tried && options[tried.id]?.how;
  function go(next, from = tab) {
    setTab(from);
    setGroup(next);
    setTried(null);
    list.current?.scrollTo(0, 0);
  }
  function pick(id) {
    if (!isOwned(options[id], progress)) return setTried({ group, id });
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
            setLook(anyLook(progress));
          }}
        >
          <Dices />
        </button>
      </header>
      <Stage look={tried ? { ...look, [tried.group]: tried.id } : look} group={group} />
      <section className={tint ? "tinted" : ""}>
        <nav aria-label="Catégories">
          {Object.entries(tabs).map(([id, t]) => {
            const Icon = icons[id];
            return (
              <button key={id} type="button" aria-label={t.name} title={t.name} aria-pressed={tab === id} onClick={() => go(t.groups[0], id)}>
                <Icon />
              </button>
            );
          })}
        </nav>
        <div className="persochips" role="group" aria-label={tabs[tab].name}>
          {tabs[tab].groups.map((id) => (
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
          {tag ? <small>{taskOf(how)}</small> : team && <small>Toujours à la couleur de ton équipe</small>}
        </p>
        <div className="persolist" ref={list}>
          {colours ? (
            <div className="persoskins" role="group" aria-label={groups[group].name}>
              {Object.entries(options).map(([id, o]) => (
                <button key={id} type="button" aria-label={o.name} aria-pressed={look[group] === id} onClick={() => pick(id)}>
                  <Head look={{ ...look, [group]: id }} bare />
                </button>
              ))}
            </div>
          ) : (
            <div className="persogrid" role="group" aria-label={groups[group].name}>
              {Object.entries(options).map(([id, o]) => {
                const mine = isOwned(o, progress);
                return (
                  <button
                    key={id}
                    type="button"
                    className={(mine ? "" : "shut ") + (shown === id && !mine ? "tried" : "")}
                    aria-label={mine ? o.name : `${o.name}, à débloquer. ${taskOf(o.how)}`}
                    aria-pressed={look[group] === id}
                    onClick={() => pick(id)}
                  >
                    <OptionIcon group={group} id={id} look={look} team={teams[0]} />
                    {!mine && (
                      <small>
                        <Lock />
                        {tagOf(o.how)}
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
            {tag ? "Garder le reste" : "Garder"}
          </button>
        </footer>
      </section>
    </div>
  );
}

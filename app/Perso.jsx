"use client";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Check, Dices, Glasses, Lock, PartyPopper, PersonStanding, Scissors, Shirt, Smile, X } from "lucide-react";
import { anyLook, goalFor, groups, groupsIn, has, lookOf, optionsIn, shortLook, tabs } from "../lib/perso.mjs";
import { catalog } from "../lib/vestiaire.mjs";
import { slots, isOwned, goalOf } from "../lib/skins.mjs";
import { Head, OptionIcon } from "./PersoIcons";

const icons = { sponsors: BadgeCheck, corps: PersonStanding, visage: Smile, poil: Scissors, tenue: Shirt, plus: Glasses, attitude: PartyPopper },
  teams = ["#1274d4", "#f05e27"];

const equipment = Object.fromEntries(slots);
function Catalogue({ facts, look, choose, close }) {
  const [route, filter] = useState("Tout"),
    [query, search] = useState(""),
    [line, select] = useState("essayage");
  const rows = catalog.filter(
    (item) =>
      (line === "tout" || item.model === line || (line === "équipement" && !item.key)) &&
      (route === "Tout" || route === item.route) &&
      (item.name + " " + (groups[item.slot]?.name ?? equipment[item.slot])).toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <div className="casier" role="dialog" aria-label="Catalogue du club">
      <div className="shelf">
        <b>Catalogue du club</b>
        <button type="button" onClick={close} aria-label="Retour au vestiaire">
          <X />
        </button>
      </div>
      <div className="shelf">
        <input placeholder="Rechercher" aria-label="Rechercher" value={query} onChange={(e) => search(e.target.value)} />
        <select aria-label="Collection" value={line} onChange={(e) => select(e.target.value)}>
          <option value="essayage">Essayage 3D</option>
          <option value="équipement">Matériel</option>
          <option value="tout">Tout le catalogue</option>
        </select>
      </div>
      <div className="persochips">
        {["Tout", "Départ", "Défis", "Tournoi", "Progression", "Premium", "Cadeau"].map((id) => (
          <button key={id} type="button" aria-pressed={route === id} onClick={() => filter(id)}>
            {id}
          </button>
        ))}
      </div>
      <small>{rows.length} choix · Essais gratuits, aucun achat</small>
      <div key={line + route + query} className="shelfList">
        {!rows.length && <p>Aucune pièce pour cette sélection.</p>}
        {rows.map((item) => {
          const { slot, key, id, how, name, model } = item;
          const trial = model === "essayage";
          const goal = how && goalOf(item, facts.numbers);
          const info =
            item.model === "à produire"
              ? "Modèle à produire"
              : item.route === "Premium"
                ? "Premium · aperçu uniquement"
                : goal && !isOwned(item, facts.numbers, facts.kept)
                  ? goal.text
                  : "Disponible";
          return (
            <button type="button" key={id} disabled={!trial} onClick={() => choose(slot, key)}>
              {trial && <OptionIcon group={slot} id={key} look={look} team={teams[0]} />}
              <span>
                <small>
                  {groups[slot]?.name ?? equipment[slot]} · {trial ? item.route : model === "équipement" ? "Mon joueur" : "À compléter"}
                </small>
                <b>{name}</b>
                <small>{info}</small>
              </span>
              {trial && <strong>{look[slot] === key ? "Porté" : "Essayer"}</strong>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Stage({ look, browse, footwear }) {
  const canvas = useRef(null),
    [back, flip] = useState(false),
    [zoom, closeUp] = useState(false);
  const detail = zoom && footwear && ["bouliste","obtus"].includes(look.pieds);
  const [studio, setStudio] = useState(null),
    [status, setStatus] = useState("Préparation du vestiaire…");
  useEffect(() => {
    let active = true,
      room;
    import("../lib/fitting.js")
      .then(({ fitting }) => {
        if (active) setStudio((room = fitting(canvas.current)));
      })
      .catch(() => setStatus("Aperçu 3D indisponible"));
    return () => {
      active = false;
      room?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!studio) return;
    let active = true;
    const draw = () => {
      setStatus("Habillage…");
      studio
        .show(look, back, detail ? "shoe" : zoom)
        .then((done) => {
          if (active && done) setStatus("");
        })
        .catch(() => {
          if (active) setStatus("Aperçu 3D indisponible");
        });
    };
    const obs = new ResizeObserver(draw);
    obs.observe(canvas.current);
    return () => {
      active = false;
      obs.disconnect();
    };
  }, [studio, look, back, zoom, detail]);
  return (
    <div className="persostage">
      <canvas ref={canvas} aria-label={back ? "Vue de dos" : "Vue de face"} />
      {status && <span role="status">{status}</span>}
      <div className="angles">
        <button type="button" onClick={browse}>
          Catalogue
        </button>
        <button type="button" onClick={() => flip(!back)}>
          {detail ? (back ? "Pied gauche" : "Pied droit") : back ? "Voir de face" : "Voir de dos"}
        </button>
        <button type="button" onClick={() => closeUp(!zoom)}>
          {zoom ? "En pied" : "Détails"}
        </button>
      </div>
    </div>
  );
}

const Dots = ({ to, value, pick }) => (
  <div className="persodots" role="group" aria-label="Couleur">
    {optionsIn(to).map(([id, o]) => (
      <button
        key={id}
        type="button"
        aria-label={o.name}
        title={o.name}
        aria-pressed={value === id}
        style={{ "--dot": o.color }}
        onClick={() => pick(id)}
      >
        <i />
      </button>
    ))}
  </div>
);

const shownTabs = () => Object.keys(tabs).filter((id) => groupsIn(id).length);

// « Mon perso »: a tab, one line of choices at a time, and everything else out of sight. Something still to win can be
// tried on, never kept. `look`: as kept on the device. `facts`: what the player did and won, see `has` in lib/perso.mjs.
export function Perso({ look: kept, facts, keep, close }) {
  const [look, setLook] = useState(() => lookOf(kept, facts)),
    [tab, setTab] = useState("tenue"),
    [group, setGroup] = useState("haut"),
    // The option tried on and not won yet: { group, id }.
    [tried, setTried] = useState(null);
  const [open, browse] = useState(false);
  const list = useRef(null);
  const { options, tint: palette, colours, team } = groups[group],
    shown = tried?.group === group ? tried.id : look[group],
    tint = group === "pieds" && ["bouliste","obtus"].includes(shown) ? null : palette,
    { name } = options[shown],
    planned = catalog.find((item) => item.slot === group && item.key === shown)?.model === "à compléter",
    goal = tried && goalFor(group, shown, facts);
  function go(next, from = tab) {
    setTab(from);
    setGroup(next);
    setTried(null);
    list.current?.scrollTo(0, 0);
  }
  function pick(id, slot = group) {
    if (!has(slot, id, facts) || groups[slot].options[id].how?.kind === "shop") return setTried({ group: slot, id });
    setTried(null);
    setLook({ ...look, [slot]: id });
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
            setLook({ ...anyLook(facts), ...Object.fromEntries(tabs.sponsors.groups.map(k=>[k,look[k]])) });
          }}
        >
          <Dices />
        </button>
      </header>
      <Stage footwear={group==="pieds"} browse={() => browse(true)} look={tried ? { ...look, [tried.group]: tried.id } : look} />
      <section className={tint ? "tinted" : ""}>
        <nav aria-label="Catégories">
          {shownTabs().map((id) => {
            const Icon = icons[id],
              { name: title } = tabs[id];
            return (
              <button
                key={id}
                type="button"
                aria-label={title}
                title={title}
                aria-pressed={tab === id}
                onClick={() => go(groupsIn(id)[0], id)}
              >
                <Icon />
              </button>
            );
          })}
        </nav>
        <div className="persochips" role="group" aria-label={tabs[tab].name}>
          {groupsIn(tab).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={group === id}
              onClick={(e) => {
                go(id);
                e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
              }}
            >
              {groups[id].name}
            </button>
          ))}
        </div>
        <p className="personame" aria-live="polite">
          <b>
            {name}
            {planned && !["base", "age", "carrure", "taille"].includes(group) && <small> · 3D à venir</small>}
          </b>
          {goal ? (
            <small>
              {options[shown].how?.kind === "shop" ? "Premium · aperçu uniquement" : goal.text}
              {goal.n > 1 && ` · tu en es à ${goal.now}`}
            </small>
          ) : (
            tab==="sponsors" ? <small>{options[shown].trade ?? "Emplacement libre"}</small> : team && <small>Toujours à la couleur de ton équipe</small>
          )}
        </p>
        <div className="persolist" ref={list}>
          {colours ? (
            <div className="persoskins" role="group" aria-label={groups[group].name}>
              {optionsIn(group).map(([id, o]) => (
                <button key={id} type="button" aria-label={o.name} aria-pressed={look[group] === id} onClick={() => pick(id)}>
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
                    aria-pressed={look[group] === id}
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
      {open && (
        <Catalogue
          look={look}
          facts={facts}
          close={() => browse(false)}
          choose={(slot, key) => {
            browse(false);
            go(
              slot,
              Object.keys(tabs).find((k) => tabs[k].groups.includes(slot)),
            );
            pick(key, slot);
          }}
        />
      )}
    </div>
  );
}

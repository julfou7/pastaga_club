"use client";
// Home menu: « Solo » and « Multi » first, then the games of each one, in the same place. Styles: menu.css.
import { useEffect, useRef } from "react";
import { ArrowLeft, CalendarDays, ClipboardList, Gamepad2, KeyRound, Plus, Target, Ticket, Trophy, UserRound, UserRoundPlus, UsersRound, WandSparkles } from "lucide-react";
import { KidFaces } from "./Kid";
import { useBack } from "./useBack";

const Count = ({ n }) =>
  n > 0 && (
    <span className="count" aria-label={n + " en attente"}>
      {n}
    </span>
  );
function Choices({ title, back, children }) {
  const box = useRef(null);
  useBack(back);
  useEffect(() => {
    // The button that was touched is gone: the keyboard and screen readers continue from here.
    box.current.focus({ preventScroll: true });
  }, []);
  return (
    <div className="menu choices" role="group" aria-label={title} tabIndex={-1} ref={box}>
      <div className="menutitle">
        <button className="round" aria-label="Retour" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}
// `dress`: opens « Mon joueur ». `slate`: the contracts. `at`: "solo", "multi" or null. `cup`: the co-op tournament. `waiting`: online rooms with a free seat. `news`: a friend asks something.
export function HomeMenu({ at, go, waiting, news, local, drill, defi, cent, create, join, cup, friends, dress, slate }) {
  if (at === "solo")
    return (
      <Choices key="solo" title="Solo" back={() => go(null)}>
        <button className="btn gold" onClick={local}>
          <Gamepad2 />
          Contre les ordis
        </button>
        <button className="btn blue" onClick={drill}>
          <Target />
          Entraînement
        </button>
        <button className="btn violet" onClick={defi}>
          <CalendarDays />
          Défi du jour
        </button>
        <button className="btn red" onClick={cent}>
          <Trophy />
          Les 100 défis
        </button>
      </Choices>
    );
  if (at === "multi")
    return (
      <Choices key="multi" title="Multi" back={() => go(null)}>
        <button className="btn gold" onClick={create}>
          <Plus />
          Créer un salon
        </button>
        {waiting > 0 && (
          <button className="btn blue" onClick={join}>
            <Ticket />
            Rejoindre
            <Count n={waiting} />
          </button>
        )}
        <button className="btn red" onClick={cup}>
          <Trophy />
          Tournoi à deux
        </button>
        <button className={"btn cream " + (news ? "news" : "")} aria-label={news ? "Amis, du nouveau" : undefined} onClick={friends}>
          <UserRoundPlus />
          Amis
        </button>
        {!waiting && (
          <button className="menulink" onClick={join}>
            <KeyRound />
            J’ai un code
          </button>
        )}
      </Choices>
    );
  return (
    <div className="menu" key="home">
      <button className="btn gold" onClick={() => go("solo")}>
        <UserRound />
        Solo
      </button>
      <button
        className={"btn blue " + (news && !waiting ? "news" : "")}
        aria-label={news && !waiting ? "Multi, du nouveau chez tes amis" : undefined}
        onClick={() => go("multi")}
      >
        <UsersRound />
        Multi
        <Count n={waiting} />
      </button>
      <button className="btn cream" onClick={dress}>
        <WandSparkles />
        Mon joueur
      </button>
      <button className="menulink" onClick={slate}>
        <ClipboardList />
        L’ardoise du bar
      </button>
    </div>
  );
}
// The same two choices in the child mode, with who plays drawn on them, and Solo larger: a child plays it without help. `call`: another device waits for this one.
export function KidMenu({ go, call }) {
  return (
    <div className="menu kidmenu">
      <button className="btn gold" aria-label="Solo, contre l’ordi" onClick={() => go("solo")}>
        <KidFaces who={["kid"]} />
        <b>Solo</b>
      </button>
      <button className={"btn blue less " + (call ? "call" : "")} aria-label="Multi, avec un parent" onClick={() => go("multi")}>
        <KidFaces who={["kid", "adult"]} />
        <b>Multi</b>
      </button>
    </div>
  );
}

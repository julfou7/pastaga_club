"use client";
// Home menu: « Solo » and « Multi » first, then the games of each one, in the same place. Styles: menu.css.
import { useEffect, useRef } from "react";
import { ArrowLeft, CalendarDays, Crosshair, Gamepad2, KeyRound, Plus, Ticket, UserRound, UserRoundPlus, UsersRound } from "lucide-react";
import { KidFace } from "./Kid";

const Count = ({ n }) =>
  n > 0 && (
    <span className="count" aria-label={n + " en attente"}>
      {n}
    </span>
  );
function Choices({ title, back, children }) {
  const box = useRef(null),
    leave = useRef(back);
  useEffect(() => {
    leave.current = back;
  });
  useEffect(() => {
    // The button that was touched is gone: the keyboard and screen readers continue from here.
    box.current.focus({ preventScroll: true });
    // The back button of the phone returns to the first menu instead of leaving the game.
    const watcher = window.CloseWatcher && new window.CloseWatcher(),
      key = (e) => e.key === "Escape" && leave.current();
    if (watcher) watcher.onclose = () => leave.current();
    else document.addEventListener("keydown", key);
    return () => {
      watcher?.destroy();
      document.removeEventListener("keydown", key);
    };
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
// `at`: "solo", "multi" or null. `waiting`: online rooms with a free seat. `news`: a friend asks something.
export function HomeMenu({ at, go, waiting, news, local, defi, tir, create, join, friends, child, rules }) {
  if (at === "solo")
    return (
      <Choices key="solo" title="Solo" back={() => go(null)}>
        <button className="btn gold" onClick={local}>
          <Gamepad2 />
          Contre les ordis
        </button>
        <button className="btn violet" onClick={defi}>
          <CalendarDays />
          Défi du jour
        </button>
        <button className="btn red" onClick={tir}>
          <Crosshair />
          Tir de précision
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
      <button className="btn green kidentry" onClick={child}>
        <KidFace />
        Mode enfant
      </button>
      <button className="menulink howtolink" onClick={rules}>
        Comment jouer ?
      </button>
    </div>
  );
}

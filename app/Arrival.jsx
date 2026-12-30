"use client";
// At the top of the open game: someone has come into the room, or a friend calls. Styles: arrival.css.
import { useEffect } from "react";
import { X } from "lucide-react";
import { fx } from "../lib/sound.mjs";

const shown = 7000,
  offered = 12000; // when there is something to answer

// `news`: { title, body, code }. With a `code`, the news comes from another room than the one on screen.
export function Arrival({ news, close, go }) {
  useEffect(() => {
    let timer;
    // It waits for the player who is looking elsewhere.
    const look = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(close, news.code ? offered : shown);
    };
    fx("hit", { v: 3 });
    fx("shake");
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [news]);
  return (
    <aside className="arrival" role="status">
      <img src="/favicon.svg" width="42" height="42" alt="" />
      <div>
        <b>{news.title}</b>
        <small>{news.body}</small>
      </div>
      {news.code && (
        <button type="button" className="btn gold" onClick={() => go(news.code)}>
          Y aller
        </button>
      )}
      <button type="button" className="hush" aria-label="Fermer l’annonce" onClick={close}>
        <X />
      </button>
    </aside>
  );
}

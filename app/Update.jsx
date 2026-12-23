"use client";
import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { watchVersion } from "../lib/update.mjs";

// `screen` changes when the player goes from one screen to another: a good time to look.
export function useUpdate(screen) {
  const [ready, setReady] = useState(false);
  const check = useRef(null);
  useEffect(() => {
    check.current ??= watchVersion({
      version: __GAME_VERSION__,
      found: () => setReady(true),
    });
    check.current();
  }, [screen]);
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === "visible") check.current?.();
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  return ready;
}
export function UpdateButton({ playing = false }) {
  const [going, setGoing] = useState(false);
  return (
    <div className="update">
      <button
        type="button"
        className="btn cream"
        disabled={going}
        onClick={() => {
          setGoing(true);
          location.reload();
        }}
      >
        <RefreshCw />
        {going ? "Ça recharge…" : "Nouvelle version, recharger"}
      </button>
      {playing && <small>La partie reprendra où elle en est.</small>}
    </div>
  );
}

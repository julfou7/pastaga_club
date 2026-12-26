import { useEffect, useRef } from "react";

// Escape, or the back button of an Android phone, returns to the previous menu instead of leaving the game.
export function useBack(back) {
  const leave = useRef(back);
  useEffect(() => {
    leave.current = back;
  });
  useEffect(() => {
    const watcher = window.CloseWatcher && new window.CloseWatcher(),
      key = (e) => e.key === "Escape" && leave.current();
    if (watcher) watcher.onclose = () => leave.current();
    else document.addEventListener("keydown", key);
    return () => {
      watcher?.destroy();
      document.removeEventListener("keydown", key);
    };
  }, []);
}

import { useCallback, useSyncExternalStore } from "react";
// Whether the window matches a media query, kept up to date.
export function useMedia(query) {
  return useSyncExternalStore(
    useCallback(
      (changed) => {
        const list = matchMedia(query);
        list.addEventListener("change", changed);
        return () => list.removeEventListener("change", changed);
      },
      [query],
    ),
    () => matchMedia(query).matches,
    () => false,
  );
}

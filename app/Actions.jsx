"use client";
// On a phone, one button holds every action of a turn (Julian, 2026-12-28), under the thumb. Styles: actions.css.
import { Menu, X } from "lucide-react";
import { useEffect } from "react";
import { rolesMark } from "./Roles";

// `back`: shown beside the button while the view is close, so that one press leaves it. `roles`: what the team is deciding
// about them, marked on the button too. `news`: a new version of the game waits in the menu. `children`: the actions.
// `open`: unfolded, which the page remembers from one throw to the next.
export function Actions({ open, setOpen, back, roles = "", news, children }) {
  const mark = rolesMark(roles);
  useEffect(() => {
    if (!open) return;
    // Before the game hears it, which would open the menu.
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);
  return (
    <div className={"thumbs" + (open ? " open" : "")} role="group" aria-label="Actions">
      {open && <div className="away" aria-hidden onPointerDown={() => setOpen(false)} />}
      {open && (
        <div className="actions" onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
      {!open && back}
      <button
        type="button"
        className={"round fold " + roles + (news ? " news" : "")}
        aria-expanded={open}
        aria-label={open ? "Fermer les actions" : "Actions" + mark.told + (news ? ", nouvelle version du jeu" : "")}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
        {!open && mark.badge && <i aria-hidden>{mark.badge}</i>}
      </button>
    </div>
  );
}

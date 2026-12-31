"use client";
// The bench of the workshop: the boules of the player, large, turned with a finger. Drawn out of the page, so that they
// never stop turning. `look`: as for lib/boules.js. `face`: the side to look at, see `facing` in lib/gravure.js.
import { useEffect, useRef, useState } from "react";
import { FlatBoule } from "./Skins";

export function Bench({ look, face }) {
  const canvas = useRef(null),
    tools = useRef(null),
    turn = useRef(0),
    [state, setState] = useState("wait"),
    key = JSON.stringify(look);
  useEffect(() => {
    let gone = false;
    Promise.all([import("../lib/boules.js"), import("../lib/engraver.js")])
      .then(([{ createShowcase, isSlow }, { createEngraver }]) => {
        if (gone) return;
        const shelf = createShowcase(canvas.current, { calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
        tools.current = { shelf, isSlow, engraver: createEngraver() };
        setState("ready");
      })
      .catch(() => !gone && setState("none"));
    return () => {
      gone = true;
      turn.current++;
      tools.current?.engraver.dispose();
      tools.current?.shelf.dispose();
      tools.current = null;
    };
  }, []);
  useEffect(() => {
    if (!tools.current) return;
    const { shelf, isSlow, engraver } = tools.current,
      mine = ++turn.current,
      put = async (width) => {
        const drawn = isSlow(look) ? await engraver.draw(look, width) : undefined;
        if (mine !== turn.current) return drawn?.forEach((t) => t.dispose());
        const first = !shelf.shown;
        await shelf.show(look, { width, stay: !first, face, drawn });
        setState("there");
      };
    // Quick and a little soft first, then at its best once the player stops choosing. A letter being typed waits.
    const wait = setTimeout(async () => {
      if (!isSlow(look)) return put(2048);
      await put(1024);
      if (mine === turn.current) late = setTimeout(() => put(2048), 350);
    }, 60);
    let late = 0;
    return () => {
      clearTimeout(wait);
      clearTimeout(late);
    };
  }, [state !== "wait" && state !== "none", key]);
  useEffect(() => {
    tools.current?.shelf.turnTo(face);
  }, [state, face, key]);
  return (
    <div className="bench">
      {state !== "there" && <FlatBoule id={look.set} />}
      {state !== "none" && <canvas ref={canvas} className={state} role="img" aria-label="Ta boule, à tourner avec le doigt" />}
    </div>
  );
}

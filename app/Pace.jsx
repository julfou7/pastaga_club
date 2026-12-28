"use client";
import { useEffect, useRef } from "react";
import { dropPicture, nextPicture, leftOut } from "../lib/screen.js";

// Pictures shown in the last second. Written straight on the page, once a second: nothing else is drawn
// again, so that the needle of the gauges keeps gliding.
export default function Pace() {
  const box = useRef();
  useEffect(() => {
    let raf,
      count = 0,
      left = leftOut.count,
      from = performance.now();
    function tick(now) {
      count++;
      const past = now - from;
      if (past >= 1000) {
        // After a pause, like a hidden page, the figure would mean nothing.
        if (past < 2000 && box.current) box.current.textContent = Math.round(((count - (leftOut.count - left)) * 1000) / past) + " FPS";
        count = 0;
        left = leftOut.count;
        from = now;
      }
      raf = nextPicture(tick);
    }
    raf = nextPicture(tick);
    return () => dropPicture(raf);
  }, []);
  return <span ref={box} className="pace" aria-hidden="true" />;
}

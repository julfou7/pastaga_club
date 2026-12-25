// Real height of the page, in the CSS variable `--view` that app/globals.css uses in full screen. On Android,
// 100vh can be taller than the screen there, which hides the buttons at the bottom.
import { platform } from "./install.mjs";

export function followView(win = window) {
  // An iPhone has the right 100vh, but may start with an `innerHeight` that is too small.
  if (platform(win.navigator) === "ios") return () => {};
  const { document: page } = win;
  const fit = () => {
    // A keyboard takes height for a moment: the page stays as it is behind it.
    if (/^(INPUT|TEXTAREA)$/.test(page.activeElement?.tagName)) return;
    page.documentElement.style.setProperty("--view", win.innerHeight + "px");
  };
  fit();
  win.addEventListener("resize", fit);
  page.addEventListener("fullscreenchange", fit);
  // The height may have changed behind the keyboard.
  page.addEventListener("focusout", fit);
  return () => {
    win.removeEventListener("resize", fit);
    page.removeEventListener("fullscreenchange", fit);
    page.removeEventListener("focusout", fit);
  };
}

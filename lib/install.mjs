// Installation on the home screen. Pure helpers, so that the tests can run them without a browser.

// The page can miss `beforeinstallprompt` while React loads: this script, inlined in the layout, keeps it.
export const keepPrompt =
  'addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.pastagaInstall=e;dispatchEvent(new Event("pastaga-install"))})';

export function platform({ userAgent = "", platform = "", maxTouchPoints = 0 }) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  // An iPad presents itself as a Mac, but no Mac has a touch screen.
  if (platform === "MacIntel" && maxTouchPoints > 1) return "ios";
  if (/Android/.test(userAgent)) return "android";
  return "desktop";
}

export const isInstalled = (win) =>
  win.navigator.standalone === true ||
  ["fullscreen", "standalone"].some(
    (mode) => win.matchMedia(`(display-mode: ${mode})`).matches,
  );

const pause = 30 * 24 * 3600000;
// `memo` is what the player last did: { at } when closed, { done: true } once installed.
// A prompt from the browser proves that the game is not installed, even if it was before.
export const shouldSuggest = (memo, prompt, now = Date.now()) =>
  memo?.done ? !!prompt : !memo?.at || now - memo.at > pause;

// An installed game reopens where it was closed. Same limit as the rooms on the server.
export const sessionLife = 8 * 3600000;
export const freshSession = (value, now = Date.now()) =>
  value && !(now - value.at > sessionLife) ? value : null;

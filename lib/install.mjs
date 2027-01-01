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

// Opening the page in the real browser from the one inside another app, which can't install anything.
// Returns the address to follow, and whether it needs a new window, or null where the app lets nothing out:
// the player then uses its menu. Messenger lets Safari open, Facebook only with a new window.
// Seen in github.com/shalanah/inapp-debugger: no official way exists, so the steps are always one tap away.
export function wayOut(userAgent, os, href) {
  const url = href.split("#")[0];
  if (!url.startsWith("https://")) return null;
  // Android asks the browser of the player. Without `package`, it is not always Chrome.
  if (os === "android")
    return { url: url.replace("https:", "intent:") + "#Intent;scheme=https;action=android.intent.action.VIEW;end" };
  if (/Instagram|TikTok|musical_ly|Snapchat/.test(userAgent)) return null;
  return { url: "x-safari-" + url, apart: /FBAN\/FBIOS|IABMV/.test(userAgent) };
}

// Sending something to friends: the share sheet of the phone when there is one, else a list of apps, else a copy.
// `message`: { title, text, url }. Pure enough for the tests to run it without a browser.
import { platform } from "./install.mjs";

// The user agent counts too: a phone with a stylus or a mouse may not say that its pointer is coarse.
export const isHandheld = (win) =>
  platform(win.navigator) !== "desktop" || win.matchMedia("(pointer: coarse)").matches;

export const wordsOf = ({ text, url }) => [text, url].filter(Boolean).join("\n");

// "sent" or "closed": nothing left to do. "copied": to be said. "list": the player picks an app in ShareList.
// `words`: what a computer copies. Must be called straight from a tap, with nothing awaited before: browsers refuse a share sheet otherwise.
export async function share(message, words = message.url, win = window) {
  const { navigator } = win;
  if (isHandheld(win)) {
    if (!navigator.share) return "list"; // the browser inside Messenger or Instagram, for example
    try {
      await navigator.share(message);
      return "sent";
    } catch (e) {
      // Closed without choosing, or a second tap while the sheet opens.
      return e.name === "AbortError" || e.name === "InvalidStateError" ? "closed" : "list";
    }
  }
  return (await copy(words, win)) ? "copied" : "list";
}
export async function copy(words, win = window) {
  try {
    await win.navigator.clipboard.writeText(words);
    return true;
  } catch {
    return false;
  }
}
// Messenger only takes a link. `?&` is what both Android and iPhone understand for an SMS.
export const appsFor = (message) => {
  const words = encodeURIComponent(wordsOf(message));
  return {
    whatsapp: "https://wa.me/?text=" + words,
    messenger: "fb-messenger://share/?link=" + encodeURIComponent(message.url),
    sms: "sms:?&body=" + words,
  };
};
// What a player sends to have someone in a room.
export const roomCall = (code, cup, url) => ({
  title: "Pastaga Club",
  text: cup
    ? `Fais équipe avec moi au tournoi de pétanque ! Code du salon : ${code}`
    : `Une petite pétanque ? Je t’attends ! Code du salon : ${code}`,
  url,
});

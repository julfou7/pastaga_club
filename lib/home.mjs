// The child mode on two devices: both must be on the same network, and one shows a drawing that the other touches.
// See « Sur deux appareils » in docs/GAMEPLAY.md.

// Drawings of the waiting game, in the order of the grid. Pictures: app/Kid.jsx.
export const signs = ["sun", "boat", "star", "fish", "tree", "house", "ice", "heart", "flower"];
export const mostMisses = 3; // the waiting game closes after this many wrong drawings
export const drawSign = (not) => {
  const others = signs.filter((s) => s !== not);
  return others[crypto.getRandomValues(new Uint32Array(1))[0] % others.length];
};
// What the devices of a home have in common, seen from the server: the whole IPv4 address, which the box shares
// between them, or the first half of an IPv6 address, since each device has its own second half.
export function homeOf(ip) {
  const text = String(ip ?? "").trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return text;
  if (!/^[\da-f:]+$/.test(text) || !text.includes(":")) return null;
  const [head, tail] = text.split("::"),
    first = head ? head.split(":") : [],
    last = tail ? tail.split(":") : [],
    groups = tail === undefined ? first : [...first, ...Array(Math.max(0, 8 - first.length - last.length)).fill("0"), ...last];
  return groups.length === 8 ? groups.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") : null;
}
// Only a fingerprint of it goes further. Null when the address is unknown: nobody can then play on two devices.
export async function networkOf(headers) {
  const home = homeOf(headers.get("CF-Connecting-IP"));
  if (!home) return null;
  const sum = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pastaga-enfant " + home));
  return [...new Uint8Array(sum).slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Header that carries it to the room. The worker always writes it, so a visitor cannot choose it.
export const networkHeader = "Pastaga-Network";

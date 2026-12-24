// Ce que Dédé retient sur cet appareil, sans compte : les phrases déjà dites et les dernières
// parties jouées ici. Rien ne part sur le réseau. Voir docs/GAMEPLAY.md.
import { memoryOf } from "./game.mjs";

const key = "pc-dede",
  most = { lines: 400, games: 10 };
function read() {
  try {
    const { lines, games } = JSON.parse(localStorage.getItem(key)) ?? {};
    return { lines: Array.isArray(lines) ? lines : [], games: Array.isArray(games) ? games : [] };
  } catch {
    return { lines: [], games: [] };
  }
}
function write(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}
// `heard` : de la plus ancienne à la plus récente.
export function diary() {
  const { lines, games } = read();
  return { heard: lines, past: games };
}
export function keepLines(ids) {
  const now = read(),
    fresh = new Set(ids);
  write({ ...now, lines: [...now.lines.filter((id) => !fresh.has(id)), ...fresh].slice(-most.lines) });
}
// Une partie ne compte qu'une fois, même après un rechargement.
export function keepGame(g) {
  const now = read();
  if (!g.id || now.games.some((one) => one.id === g.id)) return;
  write({ ...now, games: [...now.games, { id: g.id, ...memoryOf(g) }].slice(-most.games) });
}

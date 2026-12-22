import {
  lobby,
  perform,
  bot,
  isLive,
  automatic,
  throwBall,
  durationFor,
} from "./game.mjs";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codeFor = () =>
  [...crypto.getRandomValues(new Uint8Array(6))]
    .map((x) => alphabet[x & 31])
    .join("");
const ttl = 8 * 3600000;
const error = (message, status = 400) =>
  Response.json({ error: message }, { status });
const asPlayer = (p) => ({
  name:
    (typeof p?.name === "string"
      ? p.name
          .trim()
          .replace(/[\p{C}]/gu, "")
          .slice(0, 16)
      : "") || "Bouliste",
  kit: [0, 1, 2].includes(p?.kit) ? p.kit : 1,
  bot: false,
});
export async function serve(req, db) {
  if (!db) return error("Le boulodrome est indisponible.", 503);
  if (!req.headers.get("content-type")?.includes("application/json"))
    return error("Requête invalide.");
  if (Number(req.headers.get("content-length")) > 2500)
    return error("Requête trop longue.");
  const raw = await req.text();
  if (raw.length > 2500) return error("Requête trop longue.");
  let op;
  try {
    op = JSON.parse(raw);
  } catch {
    return error("Requête invalide.");
  }
  if (
    !op ||
    typeof op.token !== "string" ||
    !/^[-a-f0-9]{32,40}$/.test(op.token)
  )
    return error("Identifiant manquant.", 403);
  const { token, action } = op;
  const now = Date.now();
  function reply(room, version, code) {
    const { game, ready, deadline } = room;
    const me = room.tokens.indexOf(token);
    const base = {
      code,
      version,
      me,
      readyIn: Math.max(0, ready - now),
      timeLeft: Math.max(0, deadline - now),
    };
    return Response.json(
      op.version === version && action === "poll" ? base : { ...base, game },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (action === "create") {
    const game = lobby(op.size === 3 ? 3 : 2);
    game.players[0] = asPlayer(op);
    const tokens = game.players.map(() => null);
    tokens[0] = token;
    const room = { game, tokens, ready: 0, deadline: 0 };
    await db
      .prepare(
        "DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE updated < ? LIMIT 60)",
      )
      .bind(now - ttl)
      .run();
    for (let i = 0; i < 4; i++) {
      const code = codeFor();
      const saved = await db
        .prepare(
          "INSERT OR IGNORE INTO rooms (code,version,data,updated) VALUES (?,1,?,?)",
        )
        .bind(code, JSON.stringify(room), now)
        .run();
      if (saved.meta.changes) return reply(room, 1, code);
    }
    return error("Réessaie dans un instant.", 503);
  }
  const code = op.code;
  if (typeof code !== "string" || !/^[A-Z2-9]{6}$/.test(code))
    return error("Le code comporte six caractères.");
  for (let tries = 0; tries < 4; tries++) {
    const row = await db
      .prepare("SELECT data,version,updated FROM rooms WHERE code = ?")
      .bind(code)
      .first();
    if (!row || row.updated < now - ttl)
      return error("Salon introuvable ou expiré.", 404);
    const room = JSON.parse(row.data),
      { game: g, tokens } = room;
    const me = tokens.indexOf(token),
      host = me >= 0 && g.host === me,
      lobby = g.phase === "lobby";
    if (action === "join" && me >= 0) return reply(room, row.version, code);
    if (action !== "join" && me < 0)
      return error("Tu as quitté le salon.", 403);
    const due =
      isLive(g) &&
      now >= room.ready &&
      (g.players[g.turn].bot || now >= room.deadline);
    const cool = () => {
      room.ready = now + durationFor(g) + 550;
      room.deadline = room.ready + 60000;
    };
    if (action === "poll") {
      if (!due) return reply(room, row.version, code);
      throwBall(g, automatic(g));
      cool();
    } else if (action === "join") {
      if (!lobby) return error("La partie a déjà commencé.");
      const slot = g.players.indexOf(null);
      if (slot < 0) return error("Le salon est complet.");
      tokens[slot] = token;
      g.players[slot] = asPlayer(op);
    } else if (action === "leave") {
      g.players[me] = lobby ? null : bot(me);
      tokens[me] = null;
      if (host) g.host = tokens.findIndex(Boolean);
      if (g.host < 0) {
        const d = await db
          .prepare("DELETE FROM rooms WHERE code=? AND version=?")
          .bind(code, row.version)
          .run();
        if (d.meta.changes) return Response.json({ left: true });
        continue;
      }
    } else {
      if (op.version !== row.version)
        return error("La partie vient de changer. Réessaie.", 409);
      if (action === "kit" && lobby) {
        g.players[me] = asPlayer(op);
      } else if (action === "seat" && lobby) {
        const i = op.index;
        if (!Number.isInteger(i) || i < 0 || i >= tokens.length || g.players[i])
          return error("Cette place est prise.");
        g.players[i] = g.players[me];
        g.players[me] = null;
        tokens[i] = token;
        tokens[me] = null;
        if (host) g.host = i;
      } else if (action === "remove" && host && lobby) {
        const i = op.index;
        if (!Number.isInteger(i) || i < 0 || i >= tokens.length || i === me)
          return error("Place invalide.");
        tokens[i] = null;
        g.players[i] = null;
      } else {
        if (isLive(g) && now < room.ready - 550)
          return error("Attends la fin du lancer.");
        if (isLive(g) && due) return error("Le tour est terminé.", 409);
        try {
          perform(g, op, me);
        } catch (e) {
          return error(e.message);
        }
        if (action !== "pass") cool();
        if (action === "start" || action === "again" || action === "next") {
          room.ready = now + (g.players[g.turn].bot ? 1550 : 0);
          room.deadline = room.ready + 60000;
        }
      }
    }
    // A simultaneous write cannot replay a move or claim a seat twice.
    const save = await db
      .prepare(
        "UPDATE rooms SET data=?, version=version+1, updated=? WHERE code=? AND version=?",
      )
      .bind(JSON.stringify(room), now, code, row.version)
      .run();
    if (save.meta.changes)
      return action === "leave"
        ? Response.json({ left: true })
        : reply(room, row.version + 1, code);
  }
  return error("Salon en cours de mise à jour.", 409);
}

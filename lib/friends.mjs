import { formats } from "./game.mjs";
import { mapOf, maps } from "./maps.mjs";
import { makeKeys, push, subscriptionOf } from "./push.mjs";
import { isCode, load } from "./service.mjs";
// Nicknames, friends and invitations. A nickname belongs to the device that chose it: the
// device keeps a secret, the server only its hash. No e-mail, no password.
export const inviteLife = 30 * 60000;
const again = 60000; // between two invitations to the same friend
const abandoned = 365 * 24 * 3600000; // a nickname unused for this long is free again
const most = { friends: 50, waiting: 20 };

// "Théo", "theo" and "T-H-E-O" are the same nickname, so that nobody can pass for another.
export const slugOf = (name) =>
  name
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
export function nameOf(value) {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFC").trim().replace(/\s+/g, " ");
  return name.length <= 16 &&
    /^[\p{Script=Latin}\d '’_.-]+$/u.test(name) &&
    /^[\p{Script=Latin}\d]{2,}$/u.test(slugOf(name))
    ? name
    : null;
}
async function hash(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
class Refusal extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
// Made on first use and kept in the database: nothing to configure, nothing in the repository.
async function keysOf(db) {
  const read = () =>
    db.prepare("SELECT value FROM settings WHERE name = ?").bind("push").first();
  let row = await read();
  if (!row) {
    await db
      .prepare("INSERT OR IGNORE INTO settings (name,value) VALUES (?,?)")
      .bind("push", JSON.stringify(await makeKeys()))
      .run();
    row = await read();
  }
  return JSON.parse(row.value);
}
const removal = (db, id) => [
  db.prepare("DELETE FROM invites WHERE host = ? OR guest = ?").bind(id, id),
  db.prepare("DELETE FROM friends WHERE asker = ? OR asked = ?").bind(id, id),
  db.prepare("DELETE FROM players WHERE id = ?").bind(id),
];
// What a player sees: friends, requests, and the rooms where they are expected.
async function overview(db, me, now) {
  const [people, calls] = await db.batch([
    db
      .prepare(
        `SELECT p.name, f.state, f.asker = ?1 AS mine, p.push IS NOT NULL AS bell
         FROM friends f JOIN players p ON p.id = CASE f.asker WHEN ?1 THEN f.asked ELSE f.asker END
         WHERE f.asker = ?1 OR f.asked = ?1 ORDER BY p.slug`,
      )
      .bind(me.id),
    db
      .prepare(
        `SELECT p.name, i.code, json_extract(r.data,'$.game.size') AS size, json_extract(r.data,'$.game.map') AS map
         FROM invites i JOIN players p ON p.id = i.host JOIN rooms r ON r.code = i.code
         WHERE i.guest = ? AND i.open = 1 AND i.at > ? AND json_extract(r.data,'$.game.phase') = 'lobby'
         ORDER BY i.at DESC`,
      )
      .bind(me.id, now - inviteLife),
  ]);
  const rows = people.results;
  return {
    name: me.name,
    bell: !!me.push,
    key: (await keysOf(db)).open,
    friends: rows.filter((r) => r.state === 1).map((r) => ({ name: r.name, bell: !!r.bell })),
    requests: rows.filter((r) => r.state === 0 && !r.mine).map((r) => r.name),
    // A refusal stays between the server and the one who refused.
    waiting: rows.filter((r) => r.state !== 1 && r.mine).map((r) => r.name),
    invites: calls.results.map(({ name, code, size, map }) => ({
      name,
      code,
      game: `${formats[size]?.name ?? "Partie"} · ${maps[mapOf(map)].name}`,
    })),
  };
}
async function linkBetween(db, a, b) {
  return db
    .prepare("SELECT * FROM friends WHERE (asker=?1 AND asked=?2) OR (asker=?2 AND asked=?1)")
    .bind(a, b)
    .first();
}
const setLink = (db, asker, asked, state) =>
  db
    .prepare("UPDATE friends SET state=? WHERE asker=? AND asked=?")
    .bind(state, asker, asked)
    .run();

async function register(db, secret, op, now) {
  const name = nameOf(op.name);
  if (!name)
    throw new Refusal("Choisis un pseudo de 2 à 16 caractères, avec des lettres ou des chiffres.");
  const slug = slugOf(name);
  const old = await db.prepare("SELECT id,seen FROM players WHERE slug = ?").bind(slug).first();
  if (old && old.seen < now - abandoned) await db.batch(removal(db, old.id));
  const done = await db
    .prepare("INSERT OR IGNORE INTO players (secret,name,slug,seen) VALUES (?,?,?,?)")
    .bind(secret, name, slug, now)
    .run();
  if (!done.meta.changes) throw new Refusal("Ce pseudo est déjà pris.", 409);
}
async function befriend(db, me, other) {
  const link = await linkBetween(db, me.id, other.id);
  if (link) {
    // They had asked first, even if I had refused at the time: this is a yes.
    if (link.asked === me.id && link.state !== 1) {
      await setLink(db, link.asker, me.id, 1);
      return `${other.name} est dans tes amis.`;
    }
    return link.state === 1
      ? `${other.name} est déjà dans tes amis.`
      : `Demande déjà envoyée à ${other.name}.`;
  }
  const { friends, waiting } = await db
    .prepare(
      `SELECT COUNT(*) AS friends, COALESCE(SUM(state<>1 AND asker=?1),0) AS waiting
       FROM friends WHERE asker=?1 OR (asked=?1 AND state=1)`,
    )
    .bind(me.id)
    .first();
  if (friends >= most.friends) throw new Refusal(`Ta liste est pleine : ${most.friends} amis au plus.`);
  if (waiting >= most.waiting) throw new Refusal("Attends que tes amis répondent avant d’en ajouter.");
  await db
    .prepare("INSERT OR IGNORE INTO friends (asker,asked,state) VALUES (?,?,0)")
    .bind(me.id, other.id)
    .run();
  return `Demande envoyée à ${other.name}.`;
}
async function invite(db, me, other, op, { now, contact, send }) {
  const link = await linkBetween(db, me.id, other.id);
  if (link?.state !== 1) throw new Refusal("Vous n’êtes pas encore amis.", 403);
  const found = isCode(op.code) ? await load(db, op.code, now) : null;
  if (!found || typeof op.seat !== "string" || !found.room.tokens.includes(op.seat))
    throw new Refusal("Tu n’es plus dans ce salon.", 403);
  const { game } = found.room;
  if (game.phase !== "lobby") throw new Refusal("La partie a déjà commencé.");
  if (!game.players.includes(null)) throw new Refusal("Le salon est complet.");
  const { meta } = await db
    .prepare(
      `INSERT INTO invites (host,guest,code,at,open) VALUES (?1,?2,?3,?4,1)
       ON CONFLICT (host,guest) DO UPDATE SET code=?3, at=?4, open=1 WHERE at <= ?5`,
    )
    .bind(me.id, other.id, op.code, now, now - again)
    .run();
  if (!meta.changes) throw new Refusal(`${other.name} vient d’être invité. Laisse-lui une minute.`, 429);
  const subscription = other.push && JSON.parse(other.push);
  const result = subscription
    ? await push(
        subscription,
        {
          title: `${me.name} t’attend !`,
          body: `${formats[game.size].name} · ${maps[mapOf(game.map)].name}. Touche pour jouer.`,
          code: op.code,
        },
        { keys: await keysOf(db), contact, topic: op.code, life: inviteLife / 1000, now, send },
      )
    : "gone";
  if (subscription && result === "gone")
    await db
      .prepare("UPDATE players SET push=NULL WHERE id=? AND push=?")
      .bind(other.id, other.push)
      .run();
  if (result === "sent") return `Notification envoyée à ${other.name}.`;
  const later = "L’invitation s’affichera à l’ouverture du jeu.";
  return result === "failed"
    ? `La notif n’est pas partie. ${later}`
    : `${other.name} ne reçoit pas les notifs. ${later}`;
}

async function act(db, op, options) {
  const { now } = options;
  const secret = await hash(op.token);
  const find = () => db.prepare("SELECT * FROM players WHERE secret = ?").bind(secret).first();
  let me = await find();
  if (op.action === "create" && !me) {
    await register(db, secret, op, now);
    me = await find();
  }
  if (!me) throw new Refusal("Ce pseudo n’existe plus.", 404);
  if (me.seen < now - 24 * 3600000)
    await db.prepare("UPDATE players SET seen=? WHERE id=?").bind(now, me.id).run();
  let notice;
  if (op.action === "delete") {
    await db.batch(removal(db, me.id));
    return { left: true };
  } else if (op.action === "bell") {
    const subscription = op.subscription ? subscriptionOf(op.subscription) : null;
    if (op.subscription && !subscription)
      throw new Refusal("Ce navigateur ne permet pas les notifs du jeu.");
    me.push = subscription && JSON.stringify(subscription);
    // A browser rings for one nickname only: the last one that asked.
    if (me.push)
      await db.prepare("UPDATE players SET push=NULL WHERE push=?").bind(me.push).run();
    await db.prepare("UPDATE players SET push=? WHERE id=?").bind(me.push, me.id).run();
  } else if (op.action === "seen") {
    await db
      .prepare("UPDATE invites SET open=0 WHERE guest=? AND code=?")
      .bind(me.id, String(op.code))
      .run();
  } else if (["add", "accept", "refuse", "remove", "invite"].includes(op.action)) {
    const other = await db
      .prepare("SELECT * FROM players WHERE slug = ?")
      .bind(slugOf(typeof op.name === "string" ? op.name.slice(0, 40) : ""))
      .first();
    if (!other) throw new Refusal("Aucun joueur n’a ce pseudo. Vérifie avec ton ami.", 404);
    if (other.id === me.id) throw new Refusal("C’est ton pseudo, fada !");
    if (op.action === "add") notice = await befriend(db, me, other);
    else if (op.action === "accept") await setLink(db, other.id, me.id, 1);
    else if (op.action === "refuse")
      await db
        .prepare("UPDATE friends SET state=2 WHERE asker=? AND asked=? AND state=0")
        .bind(other.id, me.id)
        .run();
    else if (op.action === "remove") {
      const pair = [me.id, other.id];
      await db.batch([
        db
          .prepare("DELETE FROM invites WHERE (host=?1 AND guest=?2) OR (host=?2 AND guest=?1)")
          .bind(...pair),
        // Taking back a request that was refused must not allow asking again and again.
        db
          .prepare(
            "DELETE FROM friends WHERE (asker=?1 AND asked=?2 AND state<>2) OR (asker=?2 AND asked=?1 AND state=1)",
          )
          .bind(...pair),
      ]);
    } else notice = await invite(db, me, other, op, options);
  } else if (op.action !== "list" && op.action !== "create") throw new Refusal("Requête invalide.");
  return { ...(await overview(db, me, now)), notice };
}
// `contact` is the address of the game, which the push services ask for.
export async function serveFriends(req, db, { contact, send } = {}) {
  const answer = (body, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (!db) return answer({ error: "La liste d’amis est indisponible." }, 503);
  let op;
  try {
    if (!req.headers.get("content-type")?.includes("application/json")) throw 0;
    const text = await req.text();
    if (text.length > 2500) throw 0;
    op = JSON.parse(text);
  } catch {}
  if (typeof op?.token !== "string" || !/^[a-f0-9]{64}$/.test(op.token))
    return answer({ error: "Requête invalide." }, 400);
  try {
    return answer(await act(db, op, { now: Date.now(), contact, send }));
  } catch (e) {
    if (e instanceof Refusal) return answer({ error: e.message }, e.status);
    throw e;
  }
}

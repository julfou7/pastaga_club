import { affairesOf } from "./affaires.mjs";
import { arrivalText } from "./arrivals.mjs";
import { bodyOf } from "./people.mjs";
import { isLook, newLook, sentLook, usual } from "./perso.mjs";
import { daysOf, joinDays, mostOf, numberOf } from "./defi.mjs";
import { formats } from "./game.mjs";
import { accountOf, digest } from "./google.mjs";
import { mapName } from "./maps.mjs";
import { makeKeys, push, subscriptionOf } from "./push.mjs";
import { isCode, load, ttl } from "./service.mjs";
import { perfect } from "./tir.mjs";
import { passedOf } from "./campagne.mjs";
import { joinStars, passedOf as centOf, starsOf } from "./cent.mjs";
import { xpOf } from "./collection.mjs";
import { isRicher, joinKept, keptOf } from "./skins.mjs";
import { isUsedMore, joinSets, setsOf } from "./atelier.mjs";
import { friendToken, holderOf, metBy, readRivals } from "./rivals.mjs";
import { gameText, keepSolo, openSolo, readSolos, solosOf } from "./solos.mjs";
import { era, isAhead, statsOf } from "./stats.mjs";
import { cupsOf, readCup } from "./cups.mjs";
import { cupText, isCup, isOpenCup } from "./tournoi.mjs";
// Nicknames, friends and invitations. A device proves who is playing with a secret, of which the
// server keeps only the hash. A nickname lives on one device until the player signs in with
// Google: the Google account is then the player, on as many devices as they like.
export const inviteLife = 30 * 60000;
const again = 60000; // between two invitations to the same friend
const abandoned = 365 * 24 * 3600000; // a nickname unused for this long is free again
const most = { friends: 50, waiting: 20, devices: 10 };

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
const figures = (player) => statsOf(player.stats ? JSON.parse(player.stats) : null);
const wornOf = (player) => setsOf(player.triplettes ? JSON.parse(player.triplettes) : null);
const skinsOf = (player) => keptOf(player.kept ? JSON.parse(player.kept) : null);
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
  // The tournaments they were playing hold their name for weeks. Before the devices, which lead to them.
  db
    .prepare(
      `DELETE FROM rooms WHERE code IN (SELECT r.code FROM rooms r CROSS JOIN json_each(r.data,'$.people') p JOIN devices d ON d.secret = p.value
         WHERE d.player = ? AND json_extract(r.data,'$.game.cup') IS NOT NULL)`,
    )
    .bind(id),
  db.prepare("DELETE FROM invites WHERE host = ? OR guest = ?").bind(id, id),
  db.prepare("DELETE FROM friends WHERE asker = ? OR asked = ?").bind(id, id),
  db.prepare("DELETE FROM devices WHERE player = ?").bind(id),
  db.prepare("DELETE FROM results WHERE player = ?").bind(id),
  db.prepare("DELETE FROM solos WHERE player = ?").bind(id),
  db.prepare("DELETE FROM players WHERE id = ?").bind(id),
];
// The online game this player has not left, whatever the device it was played on: the latest one. `seat` opens the
// place, exactly as a second tab does. Read from the rooms, so nothing more is kept about anyone.
const pending = (db, id, now) =>
  db
    .prepare(
      `SELECT r.code, t.value AS seat, t.key AS i, json_extract(r.data,'$.game.phase') AS phase,
         json_extract(r.data,'$.game.size') AS size, json_extract(r.data,'$.game.map') AS map,
         json_extract(r.data,'$.game.score') AS score
       FROM rooms r CROSS JOIN json_each(r.data,'$.people') p CROSS JOIN devices d CROSS JOIN json_each(r.data,'$.tokens') t
       WHERE r.updated > ?2 AND json_extract(r.data,'$.game.phase') <> 'won' AND json_extract(r.data,'$.game.cup') IS NULL
         AND d.secret = p.value AND d.player = ?1 AND t.value = p.key
       ORDER BY r.updated DESC LIMIT 1`,
    )
    .bind(id, now - ttl);
function gameOf(row) {
  if (!row) return null;
  const { code, seat, i, phase, size, map } = row,
    score = JSON.parse(row.score ?? "[0,0]"),
    waiting = phase === "lobby";
  return { code, seat, waiting, game: gameText(size, map, waiting ? null : [score[i % 2], score[1 - (i % 2)]]) };
}
// What a player sees: friends, requests, and the rooms where they are expected.
async function overview(db, me, now) {
  const [people, calls, met, games, alone, cups] = await db.batch([
    db
      .prepare(
        `SELECT p.id, p.name, p.defi, p.points, p.google, p.xp, p.stats, f.state, f.asker = ?1 AS mine, 
           EXISTS (SELECT 1 FROM devices d WHERE d.player = p.id AND d.push IS NOT NULL) AS bell
         FROM friends f JOIN players p ON p.id = CASE f.asker WHEN ?1 THEN f.asked ELSE f.asker END
         WHERE f.asker = ?1 OR f.asked = ?1 ORDER BY p.slug`,
      )
      .bind(me.id),
    db
      .prepare(
        `SELECT p.name, i.code, json_extract(r.data,'$.game.size') AS size, json_extract(r.data,'$.game.map') AS map,
           json_extract(r.data,'$.game.cup') IS NOT NULL AS cup
         FROM invites i JOIN players p ON p.id = i.host JOIN rooms r ON r.code = i.code
         WHERE i.guest = ? AND i.open = 1 AND i.at > ? AND json_extract(r.data,'$.game.phase') = 'lobby'
         ORDER BY i.at DESC`,
      )
      .bind(me.id, now - inviteLife),
    metBy(db, me.id),
    pending(db, me.id, now),
    solosOf(db, me.id, now),
    cupsOf(db, me.id, now),
  ]);
  const rows = people.results,
    rival = readRivals(met.results),
    today = numberOf(now),
    played = me.defi === today;
  return {
    name: me.name,
    google: !!me.google,
    tir: me.tir,
    campagne: me.campagne,
    cent: me.cent,
    etoiles: starsOf(me.etoiles),
    jours: daysOf(me.jours, today),
    xp: me.xp,
    stats: figures(me),
    kept: skinsOf(me),
    triplettes: wornOf(me),
    perso: JSON.parse(me.perso),
    affaires: me.affaires ? affairesOf(JSON.parse(me.affaires)) : null,
    bell: !!me.push,
    key: (await keysOf(db)).open,
    defi: played ? me.points : null,
    partie: gameOf(games.results[0]),
    tournois: cups.results.map(readCup),
    ...readSolos(alone.results),
    // The points of the others would tell what the ground allows: they come after one's own attempt.
    friends: rows
      .filter((r) => r.state === 1)
      .map((r) => {
        const done = r.defi === today;
        return {
          name: r.name,
          bell: !!r.bell,
          done,
          points: done && played ? r.points : null,
          rival: rival(r.id),
          // Without an account, the level and the figures stay on the device of the friend.
          ...(r.google && { xp: r.xp, stats: figures(r) }),
        };
      }),
    requests: rows.filter((r) => r.state === 0 && !r.mine).map((r) => r.name),
    // A refusal stays between the server and the one who refused.
    waiting: rows.filter((r) => r.state !== 1 && r.mine).map((r) => r.name),
    invites: calls.results.map(({ name, code, size, map, cup }) => ({
      name,
      code,
      game: cup ? "Un tournoi à deux, dans la même équipe" : `${formats[size]?.name ?? "Partie"} · ${mapName(map)}`,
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

// Checks a nickname and frees it when nobody has used it for a long time.
async function claim(db, value, now) {
  const name = nameOf(value);
  if (!name)
    throw new Refusal("Choisis un pseudo de 2 à 16 caractères, avec des lettres ou des chiffres.");
  const slug = slugOf(name);
  const old = await db.prepare("SELECT id,seen FROM players WHERE slug = ?").bind(slug).first();
  if (old && old.seen < now - abandoned) await db.batch(removal(db, old.id));
  return { name, slug };
}
const taken = () => new Refusal("Ce pseudo est déjà pris.", 409);
// The friends stay: they are linked to the player, not to the nickname.
async function rename(db, me, op, now) {
  const { name, slug } = await claim(db, op.name, now);
  const done = await db
    .prepare("UPDATE OR IGNORE players SET name=?, slug=? WHERE id=?")
    .bind(name, slug, me.id)
    .run();
  if (!done.meta.changes) throw taken();
  me.name = name;
}
async function register(db, secret, op, now, google = null) {
  const { name, slug } = await claim(db, op.name, now);
  const done = await db
    .prepare("INSERT OR IGNORE INTO players (secret,name,slug,seen,google) VALUES (?,?,?,?,?)")
    .bind(secret, name, slug, now, google)
    .run();
  if (!done.meta.changes) throw taken();
  const { id } = await db.prepare("SELECT id FROM players WHERE slug = ?").bind(slug).first();
  await attach(db, secret, id, now);
}
// Signs a device in. Only the latest ones stay.
const attach = (db, secret, id, now) =>
  db.batch([
    db
      .prepare(
        `INSERT INTO devices (secret,player,seen) VALUES (?1,?2,?3)
         ON CONFLICT (secret) DO UPDATE SET player=?2, seen=?3`,
      )
      .bind(secret, id, now),
    db
      .prepare(
        `DELETE FROM devices WHERE player=?1 AND secret NOT IN
         (SELECT secret FROM devices WHERE player=?1 ORDER BY seen DESC LIMIT ?2)`,
      )
      .bind(id, most.devices),
  ]);
// The nickname of a device joins an account that has its own: friends, record and devices
// follow, the nickname is free again.
async function absorb(db, from, into) {
  const statsFrom = (id) => db.prepare("SELECT stats, etoiles, jours, kept, perso, affaires, triplettes FROM players WHERE id=?").bind(id).first();
  const [lost, own] = [await statsFrom(from), await statsFrom(into)];
  const stats = isAhead(figures(lost), figures(own)) ? lost.stats : own.stats;
  const both = (text) => db.prepare(text).bind(from, into);
  // Everyone already linked to the account, whatever the answer was.
  const linked = "SELECT CASE asker WHEN ?2 THEN asked ELSE asker END FROM friends WHERE asker=?2 OR asked=?2";
  const accepted =
    "SELECT CASE asker WHEN ?1 THEN asked ELSE asker END FROM friends WHERE state=1 AND (asker=?1 OR asked=?1)";
  return db.batch([
    both(
      `UPDATE friends SET state=1 WHERE (asker=?2 AND asked IN (${accepted})) OR (asked=?2 AND asker IN (${accepted}))`,
    ),
    both(`UPDATE friends SET asker=?2 WHERE asker=?1 AND asked<>?2 AND asked NOT IN (${linked})`),
    both(`UPDATE friends SET asked=?2 WHERE asked=?1 AND asker<>?2 AND asker NOT IN (${linked})`),
    both("UPDATE devices SET player=?2 WHERE player=?1"),
    both("UPDATE OR IGNORE results SET player=?2 WHERE player=?1"),
    both(
      `UPDATE players SET tir=MAX(tir,(SELECT tir FROM players WHERE id=?1)),
         xp=MAX(xp,(SELECT xp FROM players WHERE id=?1)),
         campagne=MAX(campagne,(SELECT campagne FROM players WHERE id=?1)),
         cent=MAX(cent,(SELECT cent FROM players WHERE id=?1)) WHERE id=?2`,
    ),
    db.prepare("UPDATE players SET stats=?, etoiles=?, jours=?, kept=?, perso=?, affaires=?, triplettes=? WHERE id=?").bind(stats, joinStars(lost.etoiles, own.etoiles), joinDays(lost.jours, own.jours), JSON.stringify(joinKept(skinsOf(lost), skinsOf(own))), own.perso ?? lost.perso, own.affaires ?? lost.affaires, JSON.stringify(joinSets(wornOf(lost), wornOf(own))), into),
    ...removal(db, from),
  ]);
}
// Returns null once this device is signed in, or what the player must decide first.
async function signIn(db, secret, me, op, { now, google }) {
  const sub = await accountOf(op.credential, op.proof, { now, ...google });
  if (!sub) throw new Refusal("Google n’a pas confirmé la connexion. Réessaie.", 401);
  const owner = await db.prepare("SELECT id,name FROM players WHERE google = ?").bind(sub).first();
  if (me?.google && me.id !== owner?.id)
    throw new Refusal("Déconnecte d’abord l’autre compte Google.", 409);
  if (!owner) {
    if (me) await db.prepare("UPDATE players SET google=? WHERE id=?").bind(sub, me.id).run();
    else if (op.name === undefined) return { ask: "name" };
    else await register(db, secret, op, now, sub);
  } else if (!me) await attach(db, secret, owner.id, now);
  else if (me.id !== owner.id) {
    if (op.merge !== true) return { ask: "merge", name: owner.name, lost: me.name };
    await absorb(db, me.id, owner.id);
  }
  return null;
}
// Everyone has a character of their own: the one their device already shows, or someone drawn here, once. From then on, only
// the player changes it (`changed`, from « Mon joueur »).
async function settlePerso(db, me, op) {
  // « Mon joueur » keeps only what differs from the usual: without a base, it is the usual one.
  const told = isLook(op.perso) ? { base: usual.base, ...sentLook(op.perso) } : null;
  if (me.perso && !(told && op.changed === true)) return;
  const look = JSON.stringify(told ?? (await drawPerso(db, me.id)));
  // Two devices may ask at once: the first one wins.
  if (me.perso) await db.prepare("UPDATE players SET perso=? WHERE id=?").bind(look, me.id).run();
  else await db.prepare("UPDATE players SET perso=? WHERE id=? AND perso IS NULL").bind(look, me.id).run();
  me.perso = (await db.prepare("SELECT perso FROM players WHERE id=?").bind(me.id).first()).perso;
}
// The same for what they wear and play with, except that nothing is drawn: a device that chose something tells it once, then
// only a change of the player replaces it (`moved`).
async function settleAffaires(db, me, op) {
  const told = affairesOf(op.affaires);
  if (!told || (op.moved !== true && (me.affaires || !Object.keys(told).length))) return;
  const text = JSON.stringify(told);
  if (text === me.affaires) return;
  if (me.affaires) await db.prepare("UPDATE players SET affaires=? WHERE id=?").bind(text, me.id).run();
  else await db.prepare("UPDATE players SET affaires=? WHERE id=? AND affaires IS NULL").bind(text, me.id).run();
  me.affaires = (await db.prepare("SELECT affaires FROM players WHERE id=?").bind(me.id).first()).affaires;
}
// Friends play together: as far as possible, nobody gets the body of one of theirs.
async function drawPerso(db, id) {
  const { results } = await db
      .prepare(
        `SELECT p.perso FROM friends f JOIN players p ON p.id = CASE f.asker WHEN ?1 THEN f.asked ELSE f.asker END
         WHERE (f.asker = ?1 OR f.asked = ?1) AND f.state = 1 AND p.perso IS NOT NULL`,
      )
      .bind(id)
      .all(),
    taken = new Set(results.map((r) => bodyOf(JSON.parse(r.perso))));
  let look = newLook();
  for (let n = 0; n < 40 && taken.has(bodyOf(look)); n++) look = newLook();
  return sentLook(look);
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
// Every device of the player rings: nobody knows which one is at hand. `message`: { title, body, code }.
async function ringAll(db, player, message, { contact, now, send }) {
  const { results: bells } = await db
    .prepare("SELECT push FROM devices WHERE player=? AND push IS NOT NULL")
    .bind(player)
    .all();
  const keys = bells.length && (await keysOf(db));
  const ring = async (bell) => {
    const result = await push(JSON.parse(bell), message, { keys, contact, topic: message.code, life: inviteLife / 1000, now, send });
    if (result === "gone")
      await db.prepare("UPDATE devices SET push=NULL WHERE push=?").bind(bell).run();
    return result;
  };
  return Promise.all(bells.map((b) => ring(b.push)));
}
// `token` has just come into the room `code`. `absentees`: tokens of the players to tell (`missing` in lib/service.mjs).
export async function ringArrival(db, room, code, token, absentees, { contact, now = Date.now(), send }) {
  const own = await holderOf(db, room, token),
    { title, body } = arrivalText(room.game, room.tokens.indexOf(token)),
    message = { title, body: `${body} Touche pour revenir.`, code },
    found = await Promise.all(absentees.map((t) => holderOf(db, room, t)));
  // The same player may have come in from another device.
  const players = [...new Set(found)].filter((id) => id && id !== own);
  await Promise.all(players.map((id) => ringAll(db, id, message, { contact, now, send })));
}
async function invite(db, me, other, op, { now, contact, send }) {
  const link = await linkBetween(db, me.id, other.id);
  if (link?.state !== 1) throw new Refusal("Vous n’êtes pas encore amis.", 403);
  const found = isCode(op.code) ? await load(db, op.code, now) : null;
  if (!found || typeof op.seat !== "string" || !found.room.tokens.includes(op.seat))
    throw new Refusal("Tu n’es plus dans ce salon.", 403);
  const { room } = found,
    { game } = room,
    // Between two rounds of a tournament, or in the middle of one: the teammate, and nobody else, is called back.
    mate = isOpenCup(game) && game.phase !== "lobby";
  if (mate) {
    const seat = room.tokens.find((t) => t && t !== op.seat);
    if ((await holderOf(db, room, seat)) !== other.id) throw new Refusal(`${other.name} ne joue pas ce tournoi.`);
  } else {
    if (game.phase !== "lobby") throw new Refusal("La partie a déjà commencé.");
    if (!game.players.includes(null)) throw new Refusal("Le salon est complet.");
  }
  const { meta } = await db
    .prepare(
      `INSERT INTO invites (host,guest,code,at,open) VALUES (?1,?2,?3,?4,1)
       ON CONFLICT (host,guest) DO UPDATE SET code=?3, at=?4, open=1 WHERE at <= ?5`,
    )
    .bind(me.id, other.id, op.code, now, now - again)
    .run();
  if (!meta.changes) throw new Refusal(`${other.name} vient d’être invité. Laisse-lui une minute.`, 429);
  const results = await ringAll(
    db,
    other.id,
    {
      title: `${me.name} t’attend !`,
      body: `${mate ? `${cupText(game.cup.round + (game.phase === "won"))} du tournoi` : isCup(game) ? "Un tournoi, dans la même équipe" : `${formats[game.size].name} · ${mapName(game.map)}`}. Touche pour jouer.`,
      code: op.code,
    },
    { contact, now, send },
  );
  if (results.includes("sent")) return `Notification envoyée à ${other.name}.`;
  const later = "L’invitation s’affichera à l’ouverture du jeu.";
  return results.includes("failed")
    ? `La notif n’est pas partie. ${later}`
    : `${other.name} ne reçoit pas les notifs. ${later}`;
}

async function act(db, op, options) {
  const { now } = options;
  const secret = await digest(op.token);
  const find = () =>
    db
      .prepare(
        `SELECT p.id, p.name, p.google, p.tir, p.campagne, p.cent, p.etoiles, p.xp, p.stats, p.kept, p.perso, p.affaires, p.triplettes, p.defi, p.points, p.jours, d.push, d.seen
         FROM devices d JOIN players p ON p.id = d.player WHERE d.secret = ?`,
      )
      .bind(secret)
      .first();
  let me = await find(),
    // This device has just come to a player who already had a character: theirs wins over the one it shows.
    joined = false;
  if (op.action === "google") {
    const before = me?.id,
      question = await signIn(db, secret, me, op, options);
    if (question) return question;
    me = await find();
    joined = me.id !== before && !!me.perso;
  }
  if (op.action === "create" && !me) {
    await register(db, secret, op, now);
    me = await find();
  }
  if (!me) throw new Refusal("Ce pseudo n’existe plus.", 404);
  await settlePerso(db, me, op);
  await settleAffaires(db, me, op);
  if (me.seen < now - 24 * 3600000)
    await db.batch([
      db.prepare("UPDATE players SET seen=? WHERE id=?").bind(now, me.id),
      db.prepare("UPDATE devices SET seen=? WHERE secret=?").bind(now, secret),
    ]);
  // Sent during a game: a short answer, without the friends.
  if (op.action === "solo" || op.action === "open") {
    if (!me.google) throw new Refusal("Connecte ton compte Google pour retrouver tes parties ailleurs.", 403);
    const answer = op.action === "open" ? await openSolo(db, me.id, op.id) : await keepSolo(db, me.id, op, now);
    if (!answer) throw new Refusal("Requête invalide.");
    return answer;
  }
  let notice;
  if (op.action === "delete") {
    await db.batch(removal(db, me.id));
    return { left: true };
  } else if (op.action === "leave") {
    // Without an account, nothing would lead back to the nickname.
    if (!me.google) throw new Refusal("Ce pseudo n’existe que sur cet appareil.");
    await db.prepare("DELETE FROM devices WHERE secret=?").bind(secret).run();
    return { left: true };
  } else if (op.action === "defi") {
    // The first result of the day stays, even if the player starts again on another device. The
    // day may just have changed: yesterday's result then has nobody left to show it to.
    const { n, points } = op;
    if (n === numberOf(now) && n > me.defi && Number.isInteger(points) && points >= 0 && points <= mostOf(n)) {
      await db
        .prepare("UPDATE players SET defi=?1, points=?2 WHERE id=?3 AND defi<?1")
        .bind(n, points, me.id)
        .run();
      Object.assign(me, { defi: n, points });
    }
  } else if (op.action === "record" || op.action === "google") {
    // The game cannot check a series played on the device. Fine between friends, not for a ranking.
    const { tir } = op;
    if (me.google && Number.isInteger(tir) && tir > me.tir && tir <= perfect) {
      await db.prepare("UPDATE players SET tir=MAX(tir,?) WHERE id=?").bind(tir, me.id).run();
      me.tir = tir;
    }
    const passed = passedOf(op.campagne);
    if (me.google && passed > me.campagne) {
      await db.prepare("UPDATE players SET campagne=MAX(campagne,?) WHERE id=?").bind(passed, me.id).run();
      me.campagne = passed;
    }
    const cent = centOf(op.cent),
      etoiles = joinStars(me.etoiles, op.etoiles);
    if (me.google && (cent > me.cent || etoiles !== starsOf(me.etoiles))) {
      await db.prepare("UPDATE players SET cent=MAX(cent,?), etoiles=? WHERE id=?").bind(cent, etoiles, me.id).run();
      Object.assign(me, { cent: Math.max(cent, me.cent), etoiles });
    }
    const jours = joinDays(me.jours, op.jours, numberOf(now));
    if (me.google && jours !== daysOf(me.jours, numberOf(now))) {
      await db.prepare("UPDATE players SET jours=? WHERE id=?").bind(jours, me.id).run();
      me.jours = jours;
    }
    // Same thing for the experience. The device starts from the account's: the highest is the latest.
    const xp = xpOf(op.xp);
    if (me.google && xp > me.xp) {
      await db.prepare("UPDATE players SET xp=MAX(xp,?) WHERE id=?").bind(xp, me.id).run();
      me.xp = xp;
    }
    if (me.google && isRicher(op.kept, skinsOf(me))) {
      me.kept = JSON.stringify(joinKept(skinsOf(me), op.kept));
      await db.prepare("UPDATE players SET kept=? WHERE id=?").bind(me.kept, me.id).run();
    }
    if (me.google && isUsedMore(op.triplettes, wornOf(me))) {
      me.triplettes = JSON.stringify(joinSets(wornOf(me), op.triplettes));
      await db.prepare("UPDATE players SET triplettes=? WHERE id=?").bind(me.triplettes, me.id).run();
    }
    const stats = statsOf(op.stats);
    if (me.google && isAhead(stats, figures(me))) {
      me.stats = JSON.stringify(stats);
      await db
        .prepare(
          `UPDATE players SET stats=?1 WHERE id=?2 AND (COALESCE(json_extract(stats,'$.era'),0) <> ?4
             OR COALESCE(json_extract(stats,'$.boules'),0) < ?3)`,
        )
        .bind(me.stats, me.id, stats.boules, era)
        .run();
    }
  } else if (op.action === "rename") {
    await rename(db, me, op, now);
  } else if (op.action === "bell") {
    const subscription = op.subscription ? subscriptionOf(op.subscription) : null;
    if (op.subscription && !subscription)
      throw new Refusal("Ce navigateur ne permet pas les notifs du jeu.");
    me.push = subscription && JSON.stringify(subscription);
    // A browser rings for one nickname only: the last one that asked.
    if (me.push)
      await db.prepare("UPDATE devices SET push=NULL WHERE push=?").bind(me.push).run();
    await db.prepare("UPDATE devices SET push=? WHERE secret=?").bind(me.push, secret).run();
  } else if (op.action === "seen") {
    await db
      .prepare("UPDATE invites SET open=0 WHERE guest=? AND code=?")
      .bind(me.id, String(op.code))
      .run();
  } else if (["add", "accept", "refuse", "remove", "invite"].includes(op.action)) {
    const other = await db
      .prepare("SELECT id,name FROM players WHERE slug = ?")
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
  return { ...(await overview(db, me, now)), notice, ...(joined && { joined }) };
}
// `contact` is the address of the game, which the push services ask for. `google` is only given
// by the tests, which sign their own passes.
export async function serveFriends(req, db, { contact, send, google } = {}) {
  const answer = (body, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (!db) return answer({ error: "La liste d’amis est indisponible." }, 503);
  let op;
  try {
    if (!req.headers.get("content-type")?.includes("application/json")) throw 0;
    const text = await req.text();
    if (text.length > 15000) throw 0;
    op = JSON.parse(text);
  } catch {}
  if (typeof op?.token !== "string" || !friendToken.test(op.token))
    return answer({ error: "Requête invalide." }, 400);
  try {
    return answer(await act(db, op, { now: Date.now(), contact, send, google }));
  } catch (e) {
    if (e instanceof Refusal) return answer({ error: e.message }, e.status);
    throw e;
  }
}

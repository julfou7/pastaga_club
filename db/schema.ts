import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  version: integer('version').notNull(),
  data: text('data').notNull(),
  updated: integer('updated').notNull(),
}, t => [index('rooms_updated').on(t.updated)]);
// A player. `google` is the number of their Google account, null while the nickname lives on one
// device only. `secret` and `push` are those of the first device, unused since `devices`: they
// stay so that the previous version of the game can come back.
export const players = sqliteTable('players', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  secret: text('secret').notNull().unique(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  push: text('push'),
  seen: integer('seen').notNull(),
  google: text('google').unique(),
  tir: integer('tir').notNull().default(0), // record of precision shooting
  campagne: integer('campagne').notNull().default(0), // levels of precision shooting passed (lib/campagne.mjs)
  cent: integer('cent').notNull().default(0), // how many of « Les 100 défis » are passed (lib/cent.mjs)
  etoiles: text('etoiles').notNull().default(''), // and where every choice was right
  defi: integer('defi').notNull().default(0), // latest daily challenge finished, and its points
  points: integer('points').notNull().default(0),
  jours: text('jours').notNull().default(''), // every daily challenge played, one digit each (daysOf in lib/defi.mjs)
  xp: integer('xp').notNull().default(0), // experience, from which the level comes
  kept: text('kept'), // ids of the skins earned for good, in JSON (lib/skins.mjs)
  triplettes: text('triplettes'), // games played with each set of boules, in JSON (lib/atelier.mjs)
  perso: text('perso'), // their character, in JSON (lib/perso.mjs), drawn once then kept
  affaires: text('affaires'), // what they wear and play with beside it: boules, ring, bag, gestures..., in JSON (lib/affaires.mjs)
  stats: text('stats'), // figures of the finished games, in JSON (lib/stats.mjs)
});
// The devices where a player is signed in. A device's secret is only kept as a hash.
export const devices = sqliteTable('devices', {
  secret: text('secret').primaryKey(),
  player: integer('player').notNull(),
  push: text('push'),
  seen: integer('seen').notNull(),
}, t => [index('devices_player').on(t.player)]);
// One row per request, from the player who asked. state: 0 waiting, 1 accepted, 2 refused.
export const friends = sqliteTable('friends', {
  asker: integer('asker').notNull(),
  asked: integer('asked').notNull(),
  state: integer('state').notNull(),
}, t => [primaryKey({ columns: [t.asker, t.asked] }), index('friends_asked').on(t.asked)]);
// The last invitation from one friend to another.
export const invites = sqliteTable('invites', {
  host: integer('host').notNull(),
  guest: integer('guest').notNull(),
  code: text('code').notNull(),
  at: integer('at').notNull(),
  open: integer('open').notNull(),
}, t => [primaryKey({ columns: [t.host, t.guest] }), index('invites_guest').on(t.guest)]);
// How often the commentator says each line (lib/audit.mjs): totals per game and device, with the day and nothing
// about the player. first: 1 for the first totals of a game. lines: { id: [said, cut, dropped] }, in JSON.
export const dede = sqliteTable('dede', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  day: integer('day').notNull(),
  mode: text('mode').notNull(),
  first: integer('first').notNull(),
  lines: text('lines').notNull(),
}, t => [index('dede_day').on(t.day)]);
// What real players do, to balance the game (lib/meter.mjs): one row per game and device, or several when the player
// looked away. Only the day, and nothing that tells who played.
export const parties = sqliteTable('parties', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  day: integer('day').notNull(),
  data: text('data').notNull(),
}, t => [index('parties_day').on(t.day)]);
// What broke the game (lib/breakdowns.mjs). Only the day, and nothing that tells who played.
export const pannes = sqliteTable('pannes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  day: integer('day').notNull(),
  data: text('data').notNull(),
}, t => [index('pannes_day').on(t.day)]);
// Games against computers of the players with a Google account (lib/solos.mjs), to be resumed on another device.
// data: the game, in JSON, or null once it is over.
export const solos = sqliteTable('solos', {
  player: integer('player').notNull(),
  game: text('game').notNull(),
  version: integer('version').notNull(),
  data: text('data'),
  at: integer('at').notNull(),
}, t => [primaryKey({ columns: [t.player, t.game] })]);
// Values the server makes for itself, such as the key that signs notifications.
export const settings = sqliteTable('settings', {
  name: text('name').primaryKey(),
  value: text('value').notNull(),
});
// One row per player with a nickname in each finished online game, from which the record between two
// players comes (lib/rivals.mjs). side: 0 or 1. duel: 1 for one against one, 0 for teams.
export const results = sqliteTable('results', {
  game: text('game').notNull(),
  player: integer('player').notNull(),
  side: integer('side').notNull(),
  won: integer('won').notNull(),
  duel: integer('duel').notNull(),
  at: integer('at').notNull(),
}, t => [primaryKey({ columns: [t.game, t.player] }), index('results_player').on(t.player)]);

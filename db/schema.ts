import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  version: integer('version').notNull(),
  data: text('data').notNull(),
  updated: integer('updated').notNull(),
}, t => [index('rooms_updated').on(t.updated)]);
// A nickname held by one device. The device's secret is only kept as a hash.
export const players = sqliteTable('players', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  secret: text('secret').notNull().unique(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  push: text('push'),
  seen: integer('seen').notNull(),
});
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
// Values the server makes for itself, such as the key that signs notifications.
export const settings = sqliteTable('settings', {
  name: text('name').primaryKey(),
  value: text('value').notNull(),
});

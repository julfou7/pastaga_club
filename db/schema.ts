import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  version: integer('version').notNull(),
  data: text('data').notNull(),
  updated: integer('updated').notNull(),
}, t => [index('rooms_updated').on(t.updated)]);

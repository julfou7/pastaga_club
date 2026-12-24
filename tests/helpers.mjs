import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

// Minimal D1 adapter over an in-memory SQLite database, with the real migrations.
export function database() {
  const sql = new DatabaseSync(":memory:");
  const folder = new URL("../drizzle/", import.meta.url);
  for (const file of readdirSync(folder).filter((f) => f.endsWith(".sql")).sort())
    sql.exec(readFileSync(new URL(file, folder), "utf8"));
  const prepare = (text) => ({
    bind: (...args) => {
      // D1 numbers its parameters (?1), which SQLite for Node only takes by name.
      const values = /\?\d/.test(text)
        ? [Object.fromEntries(args.map((v, i) => ["?" + (i + 1), v]))]
        : args;
      return {
        run: async () => ({
          meta: { changes: Number(sql.prepare(text).run(...values).changes) },
        }),
        first: async () => sql.prepare(text).get(...values) ?? null,
        all: async () => ({ results: sql.prepare(text).all(...values) }),
      };
    },
  });
  return {
    prepare,
    batch: async (list) => {
      const done = [];
      for (const statement of list) done.push(await statement.all());
      return done;
    },
  };
}

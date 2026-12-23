import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

// Minimal D1 adapter over an in-memory SQLite database, with the real migration.
export function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(new URL("../drizzle/0000_safe_mephistopheles.sql", import.meta.url), "utf8"),
  );
  return {
    prepare: (text) => ({
      bind: (...args) => ({
        run: async () => ({ meta: { changes: Number(sql.prepare(text).run(...args).changes) } }),
        first: async () => sql.prepare(text).get(...args) ?? null,
      }),
    }),
  };
}

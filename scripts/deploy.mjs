// Publie dist/ sur Cloudflare Workers. Lancer `npm run build` avant.
// Avec --dry-run, prépare la configuration sans contacter Cloudflare.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { projectRoot } from "./sites-env.mjs";

const DATABASE = "pastaga-club";
const PLACEHOLDER_ID = "00000000-0000-4000-8000-000000000000";
const configPath = path.join(projectRoot, "dist/server/wrangler.json");
const dryRun = process.argv.includes("--dry-run");

function wrangler(args, { capture = false } = {}) {
  const result = spawnSync(
    process.execPath,
    [path.join(projectRoot, "node_modules/wrangler/bin/wrangler.js"), ...args],
    {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (capture) console.error(result.stdout);
    throw new Error(`Échec de wrangler ${args.slice(0, 3).join(" ")}`);
  }
  return result.stdout;
}

const findDatabase = () =>
  JSON.parse(wrangler(["d1", "list", "--json"], { capture: true })).find(
    (db) => db.name === DATABASE,
  );

function databaseId() {
  if (dryRun) return PLACEHOLDER_ID;
  let database = findDatabase();
  if (!database) {
    wrangler(["d1", "create", DATABASE, "--location", "weur"]);
    database = findDatabase();
  }
  if (!database) throw new Error(`Base D1 ${DATABASE} introuvable.`);
  return database.uuid;
}

const config = JSON.parse(readFileSync(configPath, "utf8"));
const binding = config.d1_databases.find((db) => db.binding === "DB");
if (!binding) throw new Error("Liaison D1 `DB` absente de la compilation.");
Object.assign(binding, {
  database_name: DATABASE,
  database_id: databaseId(),
  migrations_dir: path
    .relative(path.dirname(configPath), path.join(projectRoot, "drizzle"))
    .replaceAll(path.sep, "/"),
});
writeFileSync(configPath, JSON.stringify(config));

if (dryRun) {
  wrangler(["deploy", "--dry-run", "--config", configPath]);
} else {
  // Les migrations passent avant le code qui en dépend.
  wrangler(["d1", "migrations", "apply", "DB", "--remote", "--config", configPath]);
  wrangler(["deploy", "--config", configPath]);
}

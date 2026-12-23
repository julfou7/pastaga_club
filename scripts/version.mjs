import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

// What the player's browser receives. Documentation and tests do not make a new version.
const sources = ["app", "lib", "public", "package-lock.json"];

function files(full) {
  if (!statSync(full).isDirectory()) return [full];
  return readdirSync(full)
    .sort()
    .flatMap((name) => files(path.join(full, name)));
}

export function versionOf(root) {
  const hash = createHash("sha256");
  for (const file of sources.flatMap((s) => files(path.join(root, s)))) {
    hash.update(path.relative(root, file).replaceAll(path.sep, "/") + "\0");
    hash.update(readFileSync(file));
  }
  return hash.digest("hex").slice(0, 12);
}

// Writes the version twice: inside the game, and in a static file that an open game can compare with.
export function gameVersion() {
  return {
    name: "game-version",
    config(config, { command }) {
      const version =
        command === "build" ? versionOf(config.root ?? process.cwd()) : "";
      return { define: { __GAME_VERSION__: JSON.stringify(version) } };
    },
    generateBundle() {
      if (this.environment.name !== "client") return;
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ version: versionOf(this.environment.config.root) }),
      });
    },
  };
}

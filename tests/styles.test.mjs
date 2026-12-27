import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

// Classes are global. When a screen styles a bare class that globals.css already uses, it can break another
// screen: `.places`, for the roles, broke the list of terrains (#588). Give the new class its own name.
// Listed here: the same thing on purpose, styled by both files.
const shared = ["boule", "match-settings"];
test("Le style d’un écran ne reprend pas une classe de globals.css", async () => {
  const app = new URL("../app/", import.meta.url),
    globals = await readFile(new URL("globals.css", app), "utf8"),
    clashes = [];
  for (const file of (await readdir(app)).filter((name) => name.endsWith(".css") && name !== "globals.css"))
    for (const [, name] of (await readFile(new URL(file, app), "utf8")).matchAll(/^\.([\w-]+) \{/gm))
      if (!shared.includes(name) && new RegExp(`\\.${name}(?![\\w-])`).test(globals)) clashes.push(`${file} : .${name}`);
  assert.deepEqual(clashes, []);
});

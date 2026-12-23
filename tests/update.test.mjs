import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { watchVersion } from "../lib/update.mjs";
import { versionOf } from "../scripts/version.mjs";

function setup(answer, version = "a") {
  const s = { time: 0, loads: 0, found: 0, answer };
  s.check = watchVersion({
    version,
    now: () => s.time,
    load: async () => {
      s.loads++;
      if (s.answer instanceof Error) throw s.answer;
      return { version: s.answer };
    },
    found: () => s.found++,
  });
  return s;
}

test("propose de recharger une seule fois quand la version en ligne change", async () => {
  const s = setup("a");
  await s.check();
  assert.equal(s.found, 0);
  s.answer = "b";
  s.time = 61000;
  await s.check();
  assert.equal(s.found, 1);
  s.time = 200000;
  await s.check();
  assert.deepEqual([s.found, s.loads], [1, 2]);
});

test("ne regarde pas plus d'une fois par minute", async () => {
  const s = setup("a");
  for (s.time = 0; s.time < 60000; s.time += 1000) await s.check();
  assert.equal(s.loads, 1);
});

test("ne propose rien hors ligne et réessaie au retour suivant", async () => {
  const s = setup(new Error("hors ligne"));
  await s.check();
  assert.equal(s.found, 0);
  s.answer = "b";
  s.time = 61000;
  await s.check();
  assert.equal(s.found, 1);
});

test("ne regarde rien en développement, où le jeu n'a pas de version", async () => {
  const s = setup("b", "");
  await s.check();
  assert.deepEqual([s.found, s.loads], [0, 0]);
});

test("la version suit le jeu, pas la documentation", () => {
  const root = mkdtempSync(path.join(tmpdir(), "pastaga-"));
  try {
    for (const dir of ["app", "lib", "public", "docs"]) mkdirSync(path.join(root, dir));
    writeFileSync(path.join(root, "package-lock.json"), "{}");
    writeFileSync(path.join(root, "app/Board.jsx"), "un");
    const before = versionOf(root);
    writeFileSync(path.join(root, "docs/GAMEPLAY.md"), "texte");
    assert.equal(versionOf(root), before);
    writeFileSync(path.join(root, "app/Board.jsx"), "deux");
    assert.notEqual(versionOf(root), before);
  } finally {
    rmSync(root, { recursive: true });
  }
});

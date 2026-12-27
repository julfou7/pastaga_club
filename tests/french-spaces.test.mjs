import test from "node:test";
import assert from "node:assert/strict";
import { parseAst } from "vite";
import { glue } from "../scripts/vite/french-spaces.mjs";

const shown = (code) => glue(code, (c) => parseAst(c)).replaceAll("\u00a0", "~");

test("a sign never goes alone to the next line", () => {
  assert.equal(shown('say("Envoie le bouchon !")'), 'say("Envoie le bouchon~!")');
  assert.equal(shown("say(`${name} envoie le bouchon !`)"), "say(`${name} envoie le bouchon~!`)");
  assert.equal(shown("say(`Allez ${name} ! Compte : ${n} ?`)"), "say(`Allez ${name}~! Compte~: ${n}~?`)");
  assert.equal(shown('jsx("b", { children: [name, " !"] })'), 'jsx("b", { children: [name, "~!"] })');
});

test("the code and the questions to the database stay as they are", () => {
  for (const code of [
    'const a = b ? "x" : "y";',
    'db.prepare("SELECT id FROM players LIMIT ?")',
    "const a = `t${b ? 1 : 2} up`;",
    'import a from "./a.mjs";',
    "const a = /x !/;",
  ])
    assert.equal(shown(code), code);
});

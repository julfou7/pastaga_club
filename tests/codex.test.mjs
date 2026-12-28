import assert from "node:assert/strict";
import test from "node:test";
import { BOT, findings, issueOf, LABEL, missing } from "../scripts/codex.mjs";

const user = { login: BOT };
const body =
  "**<sub><sub>![P1 Badge](https://img.shields.io/badge/P1-orange?style=flat)</sub></sub>  Garder le score `final`**\n\nLe score se perd. @codex fix\n\nUseful? React with 👍 / 👎.";
const remark = { id: 7, user, body, html_url: "https://exemple/7", path: "lib/game.mjs", line: null, original_line: 12, pull_request_review_id: 1 };

test("une remarque de Codex devient une issue lisible", () => {
  const issue = issueOf(findings([remark], [])[0], 42);
  assert.equal(issue.title, "[P1] Garder le score final");
  assert.deepEqual(issue.labels, [LABEL]);
  assert.match(issue.body, /#42 : https:\/\/exemple\/7/);
  assert.match(issue.body, /`lib\/game\.mjs`, ligne 12/);
  assert.doesNotMatch(issue.body, /@codex|Useful\?|Badge|<sub>/);
});

test("seules les remarques de Codex comptent, une fois chacune", () => {
  const others = [
    { ...remark, id: 8, user: { login: "julfou7" } },
    { ...remark, id: 9, in_reply_to_id: 7 },
  ];
  const reviews = [
    { id: 1, user, state: "COMMENTED", body: "### Codex Review", html_url: "https://exemple/r1" },
    { id: 2, user, state: "COMMENTED", body: "Une remarque générale", html_url: "https://exemple/r2" },
    { id: 3, user, state: "COMMENTED", body: "", html_url: "https://exemple/r3" },
    { id: 4, user, state: "APPROVED", body: "Rien à dire", html_url: "https://exemple/r4" },
  ];
  assert.deepEqual(findings([remark, ...others], reviews).map((one) => `${one.kind}-${one.id}`), ["comment-7", "review-2"]);
});

test("relancer ne crée pas de doublon", () => {
  const found = findings([remark], []);
  assert.equal(missing(found, [{ body: null }]).length, 1);
  assert.equal(missing(found, [{ body: issueOf(found[0], 42).body }]).length, 0);
});

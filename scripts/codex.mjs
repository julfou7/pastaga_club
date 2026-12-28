// Crée une issue pour chaque remarque que Codex a écrite dans une pull request. Lancé par .github/workflows/codex.yml.
// Relancer ne crée pas de doublon : chaque issue garde le numéro de sa remarque dans un commentaire caché.
import { pathToFileURL } from "node:url";

export const BOT = "chatgpt-codex-connector[bot]";
export const LABEL = "revue-codex";

const markOf = (kind, id) => `<!-- codex-${kind}:${id} -->`;

// Retire les images, les balises et l'invitation à réagir. « @codex » dans une issue relancerait Codex.
const clean = (text) =>
  text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<\/?sub>/g, "")
    .replace(/^Useful\? React with.*$/gm, "")
    .replace(/@(?=codex\b)/gi, "")
    .trim();

export function issueOf({ kind, id, body, url, path, line }, pull) {
  const priority = body.match(/\bP[0-3]\b(?= Badge)/)?.[0];
  const text = clean(body);
  const first = text.split("\n").find((one) => one.trim()) ?? "";
  const name = first.replace(/[*#`]/g, "").trim() || "Remarque sans titre";
  const title = `${priority ? `[${priority}] ` : ""}${name}`;
  const place = path ? `\n\nFichier : \`${path}\`${line ? `, ligne ${line}` : ""}` : "";
  return {
    title: title.length > 200 ? `${title.slice(0, 199)}…` : title,
    body: `Remarque de Codex sur la pull request #${pull} : ${url}${place}\n\nÀ vérifier avant de corriger : Codex peut se tromper.\n\n---\n\n${text}\n\n${markOf(kind, id)}`,
    labels: [LABEL],
  };
}

// Une revue sans remarque attachée à une ligne peut porter la sienne dans son propre texte.
export function findings(comments, reviews) {
  const mine = comments.filter((one) => one.user?.login === BOT && !one.in_reply_to_id);
  const covered = new Set(mine.map((one) => one.pull_request_review_id));
  return [
    ...mine.map((one) => ({
      kind: "comment",
      id: one.id,
      body: one.body,
      url: one.html_url,
      path: one.path,
      line: one.line ?? one.original_line,
    })),
    ...reviews
      .filter((one) => one.user?.login === BOT && one.state !== "APPROVED" && !covered.has(one.id) && clean(one.body ?? ""))
      .map((one) => ({ kind: "review", id: one.id, body: one.body, url: one.html_url })),
  ];
}

export const missing = (found, issues) =>
  found.filter((one) => !issues.some((issue) => issue.body?.includes(markOf(one.kind, one.id))));

async function main() {
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, PULL } = process.env;
  if (!/^\d+$/.test(PULL ?? "")) throw new Error("PULL doit être un numéro de pull request.");
  const call = async (path, body) => {
    const answer = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
      body: body && JSON.stringify(body),
    });
    if (!answer.ok) throw new Error(`${path} : ${answer.status} ${await answer.text()}`);
    return answer.json();
  };
  const all = async (path) => {
    const list = [];
    for (let page = 1; ; page++) {
      const part = await call(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
      list.push(...part);
      if (part.length < 100) return list;
    }
  };
  // Le résumé peut arriver juste avant les remarques : on les attend 30 s au plus.
  let found = [];
  for (let turn = 0; turn < 4 && !found.length; turn++) {
    if (turn) await new Promise((done) => setTimeout(done, 10_000));
    found = findings(await all(`pulls/${PULL}/comments`), await all(`pulls/${PULL}/reviews`));
  }
  const fresh = missing(found, await all(`issues?state=all&labels=${LABEL}`));
  for (const one of fresh) {
    const issue = await call("issues", issueOf(one, PULL));
    console.log(`Issue créée : ${issue.html_url}`);
  }
  console.log(`${found.length} remarque(s) de Codex, ${fresh.length} nouvelle(s) issue(s).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

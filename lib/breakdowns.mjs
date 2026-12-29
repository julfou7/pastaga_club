// Les pannes du jeu (lib/rescue.mjs), pour en trouver la cause : le jour, la version, le message et l'endroit du code.
// Jamais qui joue, le salon, l'adresse ni l'appareil. À lire avec .github/workflows/pannes.yml.
export const keptDays = 30;
export const mostPerDay = 200;
const kinds = ["fichier", "jeu"];

// Un message de JSON invalide cite ce qu'il lisait : ce qui est entre guillemets ne part pas. Ni l'adresse d'une page.
const plain = (text, most) =>
  text
    .replace(/"[^"]*"?/g, '"…"')
    .replace(/https?:\/\/[^\s)]*\/([\w.-]+\.m?js)/g, "$1")
    .replace(/https?:\/\/[^\s)]+/g, "…")
    .slice(0, most);
export function clean(body) {
  if (!body || !kinds.includes(body.kind) || typeof body.message !== "string" || typeof body.stack !== "string") return null;
  const places = [...body.stack.matchAll(/([\w.-]+\.m?js):(\d+):(\d+)/g)].slice(0, 6).map(([at]) => at);
  return {
    version: /^[a-f0-9]{0,12}$/.test(body.version) ? body.version : "",
    kind: body.kind,
    again: body.again === true,
    message: plain(body.message, 200),
    places,
  };
}
export async function serveBreakdown(request, db, now = Date.now()) {
  const text = await request.text();
  let body = null;
  if (text.length <= 5000)
    try {
      body = clean(JSON.parse(text));
    } catch {}
  if (!body) return new Response(null, { status: 400 });
  const day = Math.floor(now / 86400000);
  await db.batch([
    db.prepare("DELETE FROM pannes WHERE day < ?").bind(day - keptDays),
    db
      .prepare("INSERT INTO pannes (day,data) SELECT ?1,?2 WHERE (SELECT COUNT(*) FROM pannes WHERE day = ?1) < ?3")
      .bind(day, JSON.stringify(body), mostPerDay),
  ]);
  return new Response(null, { status: 204 });
}

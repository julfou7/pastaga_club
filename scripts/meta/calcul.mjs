// Les calculs de la page de scripts/meta.mjs. Ce fichier est aussi copié dans la page, où les filtres refont les comptes :
// il n'importe rien. L'ordre des nombres d'une boule et d'une mène est celui de lib/meter.mjs.
const [STYLE, ROLE, TARGET, DM, FORCE, LINE, HIT, NAME, CM, WAS, NOW, VOTE, FORCED] = Array(13).keys();
export const styles = ["Pointer", "Portée", "Tir au fer", "Tir court", "Rouler"];
export const pointing = [0, 1, 4];
export const shooting = [2, 3];
export const enough = 30; // boules en dessous desquelles un pourcentage ne dit rien
export const bands = [[0, 65, "6 m"], [65, 75, "7 m"], [75, 85, "8 m"], [85, 95, "9 m"], [95, 999, "10 m et +"]];

export const enoughGames = 8; // et parties de joueurs différents ou non : une seule bonne main ne fait pas une règle

// Une part et ce qu'elle vaut : de `lo` à `hi`, 95 chances sur 100 d'y trouver la vraie valeur (intervalle de Wilson).
// `groups` : [k, n] de chaque partie d'un joueur. Ses boules se ressemblent, donc cent boules d'une même main en valent
// bien moins : l'intervalle s'élargit d'autant que les parties diffèrent entre elles. `sure` : de quoi en parler.
export function rate(k, n, groups) {
  if (!n) return { k, n, p: null, lo: 0, hi: 1, sure: false };
  const p = k / n, G = groups?.length ?? n,
    spread = groups && G > 1 && p > 0 && p < 1 ? (groups.reduce((sum, [a, b]) => sum + (a - p * b) ** 2, 0) * G) / (G - 1) / (n * p * (1 - p)) : 1,
    worth = n / Math.max(1, spread),
    z = 1.96, d = 1 + (z * z) / worth,
    mid = (p + (z * z) / (2 * worth)) / d,
    half = (z * Math.sqrt((p * (1 - p)) / worth + (z * z) / (4 * worth * worth))) / d;
  return { k, n, p, lo: Math.max(0, mid - half), hi: Math.min(1, mid + half), sure: n >= enough && G >= enoughGames };
}
export const median = (list) => {
  if (!list.length) return null;
  const all = [...list].sort((a, b) => a - b), m = all.length >> 1;
  return all.length % 2 ? all[m] : (all[m - 1] + all[m]) / 2;
};
// `g` : la partie d'où vient une boule ou une mène.
function share(list, test) {
  const groups = new Map();
  for (const one of list) {
    const now = groups.get(one.g ?? one) ?? [0, 0];
    groups.set(one.g ?? one, [now[0] + !!test(one), now[1] + 1]);
  }
  return rate(list.filter(test).length, list.length, [...groups.values()]);
}
const from = (rows, key) => rows.flatMap((r) => r[key].map((one) => Object.assign([...one], { g: r })));
const hits = (list) => share(list, (t) => t[HIT]);
// Reprendre le point, parmi les boules pointées quand l'autre équipe l'avait.
const takes = (list) => share(list.filter((t) => t[WAS] < 0), (t) => t[NOW] > 0);
const isShot = (t) => shooting.includes(t[STYLE]);
const within = ([lo, hi]) => (t) => t[DM] >= lo && t[DM] < hi;

// `filters` : { mode, map, device, setting, role }, chacun absent ou vide pour tout garder.
export function measure(rows, filters = {}) {
  const kept = rows.filter((r) => ["mode", "map", "device", "setting", "version"].every((key) => !filters[key] || r[key] === filters[key]) &&
    (!filters.platform || (r.render?.platform ?? "inconnu") === filters.platform)),
    // Une partie en ligne est vue par plusieurs appareils : un seul la compte.
    lead = kept.filter((r) => r.lead),
    throws = from(kept, "throws").filter((t) => !filters.role || String(t[ROLE]) === filters.role),
    shots = throws.filter(isShot), points = throws.filter((t) => !isShot(t)),
    ends = from(lead, "ends"), nul = ends.filter((e) => e[2]),
    begun = lead.filter((r) => r.first), done = lead.filter((r) => r.end),
    asked = throws.filter((t) => t[VOTE]), forced = shots.filter((t) => t[FORCED]),
    // Une main qui se trompe d'autant dans un sens que dans l'autre : la médiane de l'écart, sans son signe.
    hand = (list) => ({ n: list.length, force: median(list.map((t) => Math.abs(t[FORCE]))), line: median(list.map((t) => Math.abs(t[LINE]))) }),
    jacks = kept.reduce((sum, r) => sum.map((n, i) => n + r.jacks[i]), [0, 0, 0, 0, 0]),
    by = (key, list = kept) => [...new Set(list.map((r) => r[key]))];
  return {
    rendering: renderReport(kept, filters.step),
    begun: begun.length, done: done.length, throws: throws.length,
    minutes: median(done.flatMap((r) => (r.end.min === null ? [] : [r.end.min]))),
    goals: [7, 13].map((goal) => {
      const all = done.filter((r) => r.goal === goal);
      return { goal, begun: begun.filter((r) => r.goal === goal).length, done: all.length, minutes: median(all.flatMap((r) => (r.end.min === null ? [] : [r.end.min]))) };
    }),
    levels: ["apero", "club", "national"].map((level) => ({ level, won: share(done.filter((r) => r.level === level && r.mode === "local" && r.end.won !== null), (r) => r.end.won) })),
    ends: ends.length, nul: share(ends, (e) => e[2]),
    causes: [1, 2, 3].map((c) => nul.filter((e) => e[3] === c).length),
    nulBy: [...styles.map((name, i) => ({ name, n: nul.filter((e) => e[4] === i).length })), { name: "Une boule de l’ordi", n: nul.filter((e) => e[4] === -1).length }],
    choices: styles.map((name, i) => ({ name, ...share(throws, (t) => t[STYLE] === i) })),
    // La part de chaque lancer parmi ceux qui servent à la même chose : pointer ou tirer.
    among: [pointing, shooting].map((set) => set.map((i) => ({ name: styles[i], ...share(throws.filter((t) => set.includes(t[STYLE])), (t) => t[STYLE] === i) }))),
    choicesAt: bands.map((band) => {
      const all = throws.filter(within(band));
      return { name: band[2], n: all.length, parts: styles.map((_, i) => share(all, (t) => t[STYLE] === i)) };
    }),
    shotsAt: shooting.map((s) => ({ name: styles[s], style: s, all: hits(shots.filter((t) => t[STYLE] === s && t[TARGET] === 1)), at: bands.map((band) => hits(shots.filter((t) => t[STYLE] === s && t[TARGET] === 1).filter(within(band)))) })),
    pointsAt: pointing.map((s) => ({ name: styles[s], style: s, all: takes(points.filter((t) => t[STYLE] === s)), at: bands.map((band) => takes(points.filter((t) => t[STYLE] === s).filter(within(band)))) })),
    gaps: pointing.map((s) => {
      const all = points.filter((t) => t[STYLE] === s);
      return { name: styles[s], n: all.length, cm: median(all.filter((t) => t[CM] >= 0).map((t) => t[CM])) };
    }),
    atJack: hits(shots.filter((t) => t[TARGET] === 2)),
    carreaux: share(shots, (t) => t[NAME] === 2),
    maps: by("map").map((map) => {
      const first = begun.filter((r) => r.map === map),
        its = throws.filter((t) => t.g.map === map), others = throws.filter((t) => t.g.map !== map), over = ends.filter((e) => e.g.map === map),
        shot = (list) => hits(list.filter((t) => isShot(t) && t[TARGET] === 1)), point = (list) => takes(list.filter((t) => !isShot(t)));
      return {
        map, begun: first.length, picked: first.filter((r) => !r.drawn).length, drawn: first.filter((r) => r.drawn).length,
        shot: shot(its), point: point(its), elsewhere: { shot: shot(others), point: point(others) },
        cm: median(its.filter((t) => !isShot(t) && t[CM] >= 0).map((t) => t[CM])), nul: share(over, (e) => e[2]),
      };
    }).sort((a, b) => b.begun - a.begun),
    roles: ["Pointeur", "Milieu ou seul", "Tireur"].map((name, k) => {
      const all = from(kept, "throws").filter((t) => t[ROLE] === k);
      return { name, n: all.length, shots: share(all, isShot), fer: hits(all.filter((t) => t[STYLE] === 2 && t[TARGET] === 1)), raspaille: hits(all.filter((t) => t[STYLE] === 3 && t[TARGET] === 1)), point: takes(all.filter((t) => !isShot(t))) };
    }),
    hands: ["ordi", "tel", "tablette"].map((device) => {
      const all = kept.filter((r) => r.device === device).flatMap((r) => r.throws);
      return { device, people: kept.filter((r) => r.device === device && r.first).length, point: hand(all.filter((t) => !isShot(t))), shot: hand(all.filter(isShot)) };
    }),
    vote: { asked: asked.length, shot: share(asked, isShot), forced: forced.length, forcedHit: hits(forced), otherHit: hits(shots.filter((t) => t[VOTE] && !t[FORCED])) },
    jacks, jackMissed: rate(jacks.slice(1).reduce((a, b) => a + b, 0), jacks.reduce((a, b) => a + b, 0)),
    late: kept.reduce((n, r) => n + r.late, 0),
    sound: ["Son coupé", "Dédé coupé", "Public et ambiance coupés"].map((name, i) => ({ name, ...share(kept.filter((r) => r.first || r.end), (r) => !r.sound[i]) })),
    settings: by("setting", rows),
  };
}

export const above = (a, b) => a.sure && b.sure && a.lo > b.hi;
const percent = (r) => Math.round(100 * r.p) + " %";
// Ce qui ressort, en phrases. Rien n'est dit sans assez de boules, ni quand l'écart peut venir du hasard.
export function findings(m, mapNames = {}) {
  const out = [];
  m.among.forEach((all, i) => {
    const top = [...all].sort((a, b) => b.k - a.k)[0];
    if (top.sure && top.lo > 0.7) out.push(`${i ? "Pour tirer" : "Pour pointer"}, « ${top.name} » écrase le reste : ${percent(top)} des choix.`);
    for (const one of all) if (one.sure && one.n >= 100 && one.hi < 0.08) out.push(`« ${one.name} » ne sert presque jamais : ${percent(one)} des choix.`);
  });
  for (const list of [m.shotsAt, m.pointsAt])
    bands.forEach(([, , name], b) => {
      const known = list.filter((one) => one.at[b].sure).sort((x, y) => y.at[b].p - x.at[b].p);
      if (known.length > 1 && above(known[0].at[b], known.at(-1).at[b]))
        out.push(`À ${name}, « ${known[0].name} » réussit mieux que « ${known.at(-1).name} » : ${percent(known[0].at[b])} contre ${percent(known.at(-1).at[b])}.`);
    });
  if (m.nul.sure && m.nul.lo > 0.2) out.push(`Beaucoup de buts nuls : ${percent(m.nul)} des mènes.`);
  for (const one of m.maps) {
    for (const [key, what] of [["shot", "les tirs réussissent"], ["point", "on reprend le point en pointant"]]) {
      const rest = one.elsewhere[key], low = above(rest, one[key]), high = above(one[key], rest);
      if (low || high) out.push(`${mapNames[one.map] ?? one.map} : ${what} ${low ? "moins" : "plus"} qu’ailleurs, ${percent(one[key])} contre ${percent(rest)}.`);
    }
  }
  if (above(m.vote.otherHit, m.vote.forcedHit)) out.push(`Les tirs forcés ratent plus que les autres : ${percent(m.vote.forcedHit)} de réussite contre ${percent(m.vote.otherHit)}.`);
  return out;
}

// A row can be a fragment of a session, never add its FPS as if it were a game.
function renderReport(rows, step) {
  const groups = new Map();
  let intros = 0, losses = 0, reports = 0;
  for (const { render } of rows) {
    if (!render) continue;
    reports++;
    intros += render.intros;
    losses += render.losses;
    for (const [phase, level, ms, ...bins] of render.frames) {
      if (step && String(level) !== step) continue;
      const minimum = bins.pop(), key = phase * 3 + level;
      if (!groups.has(key)) groups.set(key, { phase, level, ms: 0, n: 0, bins: Array(8).fill(0), minimum: null });
      const group = groups.get(key);
      group.ms += ms;
      if (minimum) group.minimum = Math.min(group.minimum ?? Infinity, minimum);
      bins.forEach((n, i) => { group.bins[i] += n; group.n += n; });
    }
  }
  const samples = [...groups.values()].sort((a,b) => a.phase - b.phase || a.level - b.level);
  for (const g of samples) {
    let sum = 0;
    g.fps = g.n * 1000 / g.ms;
    g.spikes = g.bins.slice(5).reduce((a,b) => a+b, 0);
    g.p95 = [10,17,25,34,50,100,250,1000].find((_, i) => (sum += g.bins[i]) >= g.n * .95);
  }
  return { reports, missing: rows.length - reports, intros, losses, samples };
}

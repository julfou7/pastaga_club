// The Fanny: a game lost without a single point. The tradition of the bars of Provence, told with a donkey.
// Everything about the scene but its display: what is drawn, what moves and when, what is written.
// Played by app/Fanny.jsx, drawn on the summary by lib/postcard.js. Documented in docs/GAMEPLAY.md.
import { colors, isDuel, sideName } from "./game.mjs";

const ink = "#071c43";
// The part always in sight. The wall and the ground go on far around it.
export const frame = { width: 640, height: 700 };
// Seats of the losers, from the first in line, then of the winners. The more they are, the smaller.
const places = {
  1: { scale: 1, lose: [104], win: [540] },
  2: { scale: 0.86, lose: [136, 50], win: [506, 592] },
  3: { scale: 0.74, lose: [162, 102, 42], win: [480, 540, 600] },
};
const floor = 634;
// Where the lips land.
const kiss = { x: 247, y: 398 };

// Who takes part, as numbers of players. The daily challenge and precision shooting have no Fanny.
export function fannyOf(g) {
  if (g.phase !== "won" || g.tir || g.defi || !g.score.includes(0)) return null;
  const side = (t) => g.players.flatMap((p, i) => (p && i % 2 === t ? [i] : [])).slice(0, 3);
  return { team: 1 - g.lead, lose: side(1 - g.lead), win: side(g.lead) };
}
// What is read under the scene, and from when, in ms. `mine`: the team of this player, or -1.
export function wordsOf(g, mine, { opens, first, each, done }) {
  const t = 1 - g.lead,
    one = isDuel(g),
    name = sideName(g, t);
  return [
    [0, mine === t ? "Zéro point. Tu connais la tradition…" : "Zéro point. Tout le monde connaît la tradition…"],
    [opens, mine === t && one ? "Allez, approche. Fanny t’attend." : `${name}, ${one ? "approche" : "approchez"} ! Fanny attend.`],
    ...(one
      ? [[first, "Et on s’applique !"]]
      : fannyOf(g).lose.map((seat, i) => [first + each * i - 420, `${g.players[seat].name}, à toi !`])),
    [done, mine === t && one ? "Tu as embrassé Fanny. Tout le quartier est au courant." : `${name} ${one ? "a" : "ont"} embrassé Fanny. Tout le quartier est au courant.`],
  ];
}
// The clock of the scene, in ms, for `n` losers.
export function clockOf(n) {
  const opens = 1700, first = 3500, each = 1150,
    slap = first + each * (n - 1) + 950,
    done = slap + 900;
  return { opens, first, each, slap, done, ends: done + 3000 };
}

const p = (d, more = "") => `<path d="${d}" ${more}/>`;
const line = `stroke="${ink}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`,
  thin = `stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`,
  bare = `fill="none"`;

const defs = `<defs>
<linearGradient id="fy-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9b84a"/><stop offset="1" stop-color="#ee9138"/></linearGradient>
<linearGradient id="fy-dirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3cf92"/><stop offset="1" stop-color="#d9a05c"/></linearGradient>
<radialGradient id="fy-in" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#d9405f"/><stop offset="1" stop-color="#7a1238"/></radialGradient>
<radialGradient id="fy-steel" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fbfdff"/><stop offset=".45" stop-color="#c5ced9"/><stop offset="1" stop-color="#75839a"/></radialGradient>
<linearGradient id="fy-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5a9a6"/><stop offset="1" stop-color="#8b7d80"/></linearGradient>
<clipPath id="fy-hole"><rect x="186" y="128" width="268" height="414"/></clipPath>
<clipPath id="fy-rump"><path d="${"M320 262C250 262 206 312 206 384C206 440 230 474 262 480C290 484 310 470 320 452C330 470 350 484 378 480C410 474 434 440 434 384C434 312 390 262 320 262Z"}"/></clipPath>
</defs>`;

const stone = (x, y, w, h, tone = "#f8cf86") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${tone}" stroke="#cf7a2c" stroke-width="4"/>`;
function wall() {
  const stones = [[-20, 210, 74, 34], [30, 252, 58, 32], [560, 470, 84, 36], [520, 512, 60, 32], [-190, 90, 90, 38],
    [-120, 420, 70, 36], [-330, 300, 88, 36], [760, 130, 84, 36], [700, 330, 66, 34], [890, 420, 90, 38], [-60, -160, 80, 36], [640, -120, 80, 36]];
  const bunting = Array.from({ length: 23 }, (_, i) => {
    const x = -588 + i * 80, at = ((i + 1) % 8) / 8, sag = 46 * 4 * at * (1 - at);
    return p(`M${x - 24} ${-4 + sag}L${x + 24} ${-4 + sag}L${x} ${44 + sag}Z`,
      `fill="${["#fff6dd", "#ffca1c", "#f7a1b4"][i % 3]}" ${thin}`);
  }).join("");
  return `<rect x="-1400" y="-1000" width="3440" height="1570" fill="url(#fy-wall)"/>
${stones.map((s) => stone(...s)).join("")}
${bunting}
<rect x="-1400" y="540" width="3440" height="34" fill="#c9672a"/>
<rect x="-1400" y="570" width="3440" height="1100" fill="url(#fy-dirt)"/>
${p("M-1400 570H2040", line)}
${[[20, 676], [250, 662], [410, 684], [610, 596], [-150, 640], [760, 660], [330, 610], [-300, 600], [900, 610]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${9 + (i % 3) * 3}" ry="5" fill="#fff1cf" stroke="#b77a3c" stroke-width="3"/>`).join("")}`;
}
const niche = () => `<rect x="168" y="110" width="304" height="446" rx="14" fill="#fff1cf" ${line}/>
<rect x="186" y="128" width="268" height="414" fill="url(#fy-in)" ${line}/>
<g clip-path="url(#fy-hole)">
<g class="fy-rays" opacity=".32" fill="#ffd98a">${Array.from({ length: 12 }, (_, i) => p("M320 330L296 -60H344Z", `transform="rotate(${i * 30} 320 330)"`)).join("")}</g>
${p("M180 470H460V560H180Z", `fill="#e2b04a"`)}
${Array.from({ length: 15 }, (_, i) => p(`M${184 + i * 19} ${486 + (i % 3) * 14}l${i % 2 ? 18 : -14} -20`, `stroke="${i % 2 ? "#fbdc86" : "#b98428"}" stroke-width="5" stroke-linecap="round"`)).join("")}
</g>`;

// Grey, with the dark cross on the back: a donkey of Provence.
const donkey = () => `<g class="fy-ass">
<g clip-path="url(#fy-hole)"><g class="fy-head">
${p("M352 300C356 262 366 232 384 212L436 250C424 280 412 304 404 330Z", `fill="#a4979a" ${line}`)}
<g class="fy-ear">${p("M352 190C326 168 316 138 322 112C348 118 368 144 374 176Z", `fill="#a4979a" ${line}`)}${p("M353 174C341 160 335 146 335 132C348 142 356 154 361 168Z", `fill="#f3b6b0"`)}</g>
<g class="fy-ear two">${p("M414 174C420 146 436 128 458 126C462 150 450 176 430 194Z", `fill="#a4979a" ${line}`)}${p("M425 172C430 156 438 146 448 141C447 156 440 168 431 178Z", `fill="#f3b6b0"`)}</g>
${p("M352 188C352 162 372 150 394 151C418 152 436 168 434 194C433 212 428 226 425 244C422 266 408 276 391 275C373 274 362 262 361 242C360 222 352 208 352 188Z", `fill="url(#fy-fur)" ${line}`)}
${p("M362 236C368 222 380 218 394 218C410 219 421 226 424 240C424 262 410 275 392 274C373 273 362 260 362 236Z", `fill="#fff1dd" ${thin}`)}
<ellipse cx="382" cy="240" rx="4" ry="6" fill="${ink}"/><ellipse cx="405" cy="241" rx="4" ry="6" fill="${ink}"/>
${p("M378 256Q393 268 410 255", `${bare} ${thin}`)}
<circle cx="365" cy="222" r="8" fill="#ff8fa0" opacity=".75"/><circle cx="423" cy="224" r="7" fill="#ff8fa0" opacity=".75"/>
<g class="fy-eyes"><ellipse cx="375" cy="198" rx="10" ry="12" fill="#fff" ${thin}/><ellipse cx="412" cy="199" rx="10" ry="12" fill="#fff" ${thin}/><circle cx="371" cy="202" r="5.5" fill="${ink}"/><circle cx="408" cy="203" r="5.5" fill="${ink}"/></g>
${p("M363 189L354 183M368 184L362 175M420 184L427 176M424 190L434 185M365 193Q375 182 385 193M402 194Q412 183 422 194", `${bare} ${thin}`)}
${p("M340 172C366 150 424 148 450 176C430 184 360 184 340 172Z", `fill="#ffd65a" ${line}`)}
${p("M364 164C364 134 378 124 396 125C416 126 428 138 428 166C410 172 380 172 364 164Z", `fill="#ffd65a" ${line}`)}
${p("M364 164C364 160 364 156 365 151C384 158 410 158 427 152L428 166C410 172 380 172 364 164Z", `fill="#f0416b" ${thin}`)}
</g></g>
${p("M236 440C234 476 238 506 242 540H290C292 506 294 482 296 452Z", `fill="url(#fy-fur)" ${line}`)}
${p("M404 440C406 476 402 506 398 540H350C348 506 346 482 344 452Z", `fill="url(#fy-fur)" ${line}`)}
${p("M240 518H291L294 546H236Z", `fill="#4a4252" ${line}`)}
${p("M349 518H400L404 546H346Z", `fill="#4a4252" ${line}`)}
<g class="fy-rump">
${p("M320 262C250 262 206 312 206 384C206 440 230 474 262 480C290 484 310 470 320 452C330 470 350 484 378 480C410 474 434 440 434 384C434 312 390 262 320 262Z", `fill="url(#fy-fur)" ${line}`)}
<g clip-path="url(#fy-rump)">
<ellipse cx="256" cy="350" rx="30" ry="42" fill="#fff" opacity=".2" transform="rotate(24 256 350)"/><ellipse cx="386" cy="350" rx="28" ry="42" fill="#fff" opacity=".16" transform="rotate(-24 386 350)"/>
${p("M200 440C250 506 390 506 440 440V500H200Z", `fill="#5d4f5c" opacity=".28"`)}
${p("M304 255H336L330 322H310Z", `fill="#5a4c56"`)}
${p("M240 268C270 292 370 292 400 268L396 284C366 306 274 306 244 284Z", `fill="#5a4c56"`)}
</g>
${p("M320 452C314 436 314 420 320 404", `${bare} ${thin}`)}
</g>
<g class="fy-lips">${[[0, 0, -14], [-6, 44, 10], [8, -44, -30]].map(([x, y, turn]) => `<g class="fy-lip" opacity="0"><g transform="translate(${kiss.x + 4 + x} ${kiss.y + y}) rotate(${turn}) scale(1.25)">${p("M-15 0C-10 -9 -5 -11 0 -6C5 -11 10 -9 15 0C8 -2 -8 -2 -15 0ZM-14 3C-7 5 7 5 14 3C8 13 -8 13 -14 3Z", `fill="#e8174b"`)}</g></g>`).join("")}</g>
<g class="fy-tail">
${p("M320 316C326 344 312 368 321 396", `${bare} stroke="${ink}" stroke-width="27" stroke-linecap="round"`)}
${p("M320 316C326 344 312 368 321 396", `${bare} stroke="#a4979a" stroke-width="15" stroke-linecap="round"`)}
${p("M321 386C340 402 346 430 322 462C298 432 302 402 321 386Z", `fill="#4a3d48" ${line}`)}
${p("M321 384C304 366 288 370 288 386C288 400 306 402 321 388C336 402 354 400 354 386C354 370 338 366 321 384Z", `fill="#ff5c86" ${thin}`)}
<circle cx="321" cy="386" r="7" fill="#ff5c86" ${thin}/>
</g></g>`;

// Drawn open. Closed, they are the same, turned over around their hinge.
function shutter(name, x) {
  return `<g class="fy-shutter ${name}"><rect x="${x}" y="122" width="140" height="426" rx="6" fill="#1b86b8" ${line}/>
${Array.from({ length: 17 }, (_, i) => `<path d="M${x + 18} ${148 + i * 23.4}h104" stroke="${i % 2 ? "#0f5f8c" : "#6cc3e4"}" stroke-width="7" stroke-linecap="round"/>`).join("")}
<rect x="${x + 11}" y="322" width="118" height="22" fill="#1b86b8" ${thin}/></g>`;
}
const sign = () => `<g class="fy-sign">${p("M206 62L222 10M434 62L418 10", `${bare} ${thin}`)}
${p("M160 48C200 38 440 38 480 48C486 66 486 86 480 104C440 112 200 112 160 104C154 86 154 66 160 48Z", `fill="#fff6dd" ${line}`)}
${p("M172 59C210 51 430 51 468 59", `${bare} stroke="#edcd98" stroke-width="5" stroke-linecap="round"`)}</g>`;
const plant = (x) => `<g transform="translate(${x} 0)">${[[-30, 500, -34], [0, 484, 0], [30, 500, 34], [-15, 494, -16], [16, 492, 17]].map(([, y, turn]) => `<g transform="rotate(${turn} 0 562)">${p(`M0 566L0 ${y}`, `${bare} stroke="#4b7d3b" stroke-width="7"`)}<ellipse cx="0" cy="${y - 8}" rx="9" ry="24" fill="#9a6fd0" ${thin}/></g>`).join("")}${p("M-32 556H32L24 612H-24Z", `fill="#d3612f" ${line}`)}<rect x="-38" y="546" width="76" height="18" rx="6" fill="#e8763f" ${line}/></g>`;

const star = (x, y, r, fill = "#ffca1c") =>
  p(Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    return `${i ? "L" : "M"}${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`;
  }).join("") + "Z", `fill="${fill}" ${thin}`);
const heart = p("M0 12C-22 -4 -16 -20 -6 -18C-2 -17 0 -13 0 -11C0 -13 2 -17 6 -18C16 -20 22 -4 0 12Z", `fill="#ff3d6e" ${thin}`);

// Also worn by the players' own boules on the last screen: app/Final.jsx.
export const faces = {
  // They look up at Fanny, and wish they were elsewhere.
  shy: `<ellipse cx="4" cy="-7" rx="9" ry="11" fill="#fff" ${thin}/><ellipse cx="28" cy="-7" rx="7" ry="10" fill="#fff" ${thin}/><circle cx="8" cy="-11" r="4.5" fill="${ink}"/><circle cx="31" cy="-11" r="4" fill="${ink}"/>
${p("M-8 -20L8 -27M24 -26L36 -20M10 16Q19 9 28 16", `${bare} ${thin}`)}${p("M-22 -26C-28 -16 -26 -11 -21 -11C-16 -11 -15 -17 -22 -26Z", `fill="#7fd4ff" ${thin}`)}`,
  kiss: `${p("M-4 -7Q5 1 13 -7M22 -7Q28 0 35 -7M-6 -22L8 -25M22 -25L34 -21", `${bare} ${thin}`)}<circle cx="4" cy="9" r="7" fill="#ff8fa0"/>
${p("M27 8C31 0 38 1 39 6C46 4 49 10 43 13C49 17 45 23 39 20C37 25 30 24 27 17Z", `fill="#e8174b" ${thin}`)}`,
  dizzy: `${p("M-10 -14L4 -2M4 -14L-10 -2M18 -14L30 -2M30 -14L18 -2M-2 17q5 -7 10 0t10 0t8 0", `${bare} ${thin}`)}`,
  laugh: `${p("M-33 -5Q-26 -15 -19 -5M-7 -5Q1 -16 9 -5M-34 -20L-22 -23M-6 -23L8 -20", `${bare} ${thin}`)}${p("M-30 6C-16 9 -4 9 8 5C8 24 -4 31 -12 31C-22 30 -30 20 -30 6Z", `fill="#7a1238" ${thin}`)}${p("M-24 23C-18 17 -6 17 1 22C-4 29 -16 32 -24 23Z", `fill="#ff7a8c"`)}`,
};
// `looks`: the faces it will wear, the first one shown.
function boule(team, looks) {
  return `<circle r="42" fill="url(#fy-steel)" ${line}/>
${p("M-39 -13C-16 -30 16 -36 32 -27M-41 -4C-30 -13 -20 -18 -12 -21", `${bare} stroke="#5f6d86" stroke-width="3.5" stroke-linecap="round"`)}
<ellipse cx="-17" cy="-27" rx="10" ry="6" fill="#fff" transform="rotate(-32 -17 -27)"/>
${p("M-38 19C-20 33 20 33 38 19L34 30C24 40 -24 40 -34 30Z", `fill="${colors[team]}" ${thin}`)}
${looks.map((look, i) => `<g class="fy-${look}" ${i ? `opacity="0"` : ""}>${faces[look]}</g>`).join("")}`;
}
export const glass = () => `<g class="fy-glass" transform="translate(-44 14) rotate(-10)">${p("M-15 -22H15L10 16H-10Z", `fill="#fff" fill-opacity=".55" ${thin}`)}${p("M-13 -9H13L10 15H-10Z", `fill="#ffe98a"`)}<rect x="-6" y="-14" width="11" height="11" rx="2" fill="#fff" stroke="#9cc8dc" stroke-width="2" transform="rotate(14)"/>${p("M-15 -22H15L10 16H-10Z", `${bare} ${thin}`)}</g>`;

// What the first loser does on a still picture: the kiss itself.
const reach = (x, scale) => ({ x: kiss.x - 44 * scale - x, y: kiss.y - 12 * scale - floor });

// Words painted on the scene. A picture made from the drawing has no fonts: the summary writes them itself.
export const painted = [
  { text: "CHEZ FANNY", x: 320, y: 92, px: 45, color: ink },
  { text: "SMACK !", x: 122, y: 306, px: 54, color: "#fff", turn: -12, name: "smack" },
];
const lettering = ({ text, x, y, px, color, turn = 0, name = "sign", hidden }) =>
  `<g class="fy-${name}word" ${hidden ? `opacity="0"` : ""}><text transform="translate(${x} ${y}) rotate(${turn})" text-anchor="middle" font-family="Lilita One" font-size="${px}" fill="${color}" ${turn ? `stroke="${ink}" stroke-width="11" stroke-linejoin="round" paint-order="stroke"` : ""}>${text}</text></g>`;
// The drawing, without any name: they come from other players, and this goes straight into the page.
export function scene({ team, lose, win }, { texts = true, window } = {}) {
  const { scale } = places[Math.max(lose.length, win.length)] ?? places[3],
    spots = (list, side) => (places[list.length] ?? places[3])[side];
  const shade = `<ellipse class="fy-shade" cx="0" cy="${46 * scale}" rx="${40 * scale}" ry="${8 * scale}" fill="#8a5526" opacity=".45"/>`;
  const losers = lose.map((seat, i) => {
    const x = spots(lose, "lose")[i], to = reach(x, scale);
    return `<g class="fy-line l${i}" transform="translate(${x} ${floor})">${shade}<g class="fy-loser l${i}" ${i ? "" : `transform="translate(${to.x} ${to.y})"`}><g class="fy-spin"><g transform="scale(${scale})">${boule(team, i ? ["shy", "kiss", "dizzy"] : ["kiss", "shy", "dizzy"])}</g></g>
<g class="fy-stars" opacity="0">${star(-34, -54 * scale, 10)}${star(0, -66 * scale, 12)}${star(34, -54 * scale, 10)}</g></g></g>`;
  }).reverse().join("");
  const winners = win.map((seat, i) =>
    `<g transform="translate(${spots(win, "win")[i]} ${floor})">${shade}<g class="fy-winner"><g class="fy-laughing" style="--i:${i}"><g transform="scale(${scale})">${boule(1 - team, ["laugh"])}${i ? "" : glass()}</g></g></g></g>`).join("");
  // `window`: the part to show, for a picture. In the page, the wall goes on to the edges of the screen.
  const box = window ? [window.x, window.y, window.width / window.scale, window.height / window.scale] : [0, 0, frame.width, frame.height];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}" width="${window?.width ?? frame.width}" height="${window?.height ?? frame.height}" overflow="visible">${defs}
${wall()}${niche()}${donkey()}${shutter("left", 40)}${shutter("right", 460)}${sign()}
${texts ? lettering(painted[0]) : ""}
${plant(690)}${plant(-50)}
${winners}${losers}
<g class="fy-hearts" transform="translate(${kiss.x - 14} ${kiss.y - 36})">${[[-34, -20, 1.1], [-8, -48, 1.5], [-62, -54, 0.9]].map(([x, y, s]) => `<g class="fy-heart"><g transform="translate(${x} ${y}) scale(${s})">${heart}</g></g>`).join("")}</g>
${texts ? lettering(painted[1]) + lettering({ text: "CLAC !", x: 150, y: 350, px: 66, color: "#ffca1c", turn: 9, name: "clac", hidden: true }) : ""}
</svg>`;
}

const at = (x, y, more = "") => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${more}`;
// The moves of the scene. Each one: which parts, and their keyframes over the whole scene, `total` ms.
export function moves({ lose, win }) {
  const clock = clockOf(lose.length),
    { opens, first, each, slap, done, ends: total } = clock,
    { scale } = places[Math.max(lose.length, win.length)] ?? places[3],
    list = [];
  // `points`: [ms, what it is then, how it goes to the next one].
  function track(select, name, points) {
    const inOrder = [...points].sort((a, b) => a[0] - b[0]);
    if (inOrder[0][0] > 0) inOrder.unshift([0, inOrder[0][1], "step-end"]);
    if (inOrder.at(-1)[0] < total) inOrder.push([total, inOrder.at(-1)[1]]);
    list.push({
      select, total,
      frames: inOrder.map(([ms, value, easing = "linear"]) => ({ offset: Math.min(1, ms / total), [name]: value, easing })),
    });
  }
  const shows = (select, points) => track(select, "opacity", points.map(([ms, on]) => [ms, on ? 1 : 0, "step-end"]));
  const up = "cubic-bezier(.2,.7,.5,1)", down = "cubic-bezier(.5,0,.8,.3)";
  // Comes in from `from` to its place, in hops.
  const hops = (from, start, n = 4) =>
    Array.from({ length: n * 2 + 1 }, (_, i) => [start + i * 130, at(from * (1 - i / (n * 2)), i % 2 ? -46 : 0), i % 2 ? down : up]);

  track(".fy-shutter.left", "transform", [
    [0, "translateX(360px) scaleX(-1)"], [opens - 420, "translateX(360px) scaleX(-1)"], [opens - 330, "translateX(350px) scaleX(-.944)"],
    [opens - 240, "translateX(360px) scaleX(-1)"], [opens - 150, "translateX(346px) scaleX(-.922)"],
    [opens, "translateX(360px) scaleX(-1)", "cubic-bezier(.4,0,.5,1)"], [opens + 400, "translateX(-14px) scaleX(1.078)", "ease-out"], [opens + 540, "translateX(0px) scaleX(1)"],
  ]);
  track(".fy-shutter.right", "transform", [
    [0, "translateX(920px) scaleX(-1)"], [opens - 420, "translateX(920px) scaleX(-1)"], [opens - 330, "translateX(894px) scaleX(-.944)"],
    [opens - 240, "translateX(920px) scaleX(-1)"], [opens - 150, "translateX(884px) scaleX(-.922)"],
    [opens, "translateX(920px) scaleX(-1)", "cubic-bezier(.4,0,.5,1)"], [opens + 400, "translateX(-36px) scaleX(1.078)", "ease-out"], [opens + 540, "translateX(0px) scaleX(1)"],
  ]);

  const kisses = lose.map((_, i) => first + each * i);
  lose.forEach((_, i) => {
    const x = (places[lose.length] ?? places[3]).lose[i],
      to = reach(x, scale),
      me = `.fy-loser.l${i}`,
      last = i === lose.length - 1,
      leaves = last ? slap : kisses[i] + 520,
      lands = last ? done - 250 : leaves + 430;
    track(me, "transform", [
      ...hops(-x - 420, 150 + i * 140),
      [kisses[i] - 430, at(0, 0), up],
      [kisses[i] - 150, at(to.x * 0.72, to.y - 62), down],
      [kisses[i], at(to.x, to.y)],
      ...(last
        ? [[leaves, at(to.x, to.y), up], [leaves + 330, at(-x - 30, to.y - 190), down], [lands, at(0, 0), up], [lands + 130, at(0, -44), down], [lands + 260, at(0, 0)]]
        : [[leaves, at(to.x, to.y), up], [leaves + 140, at(to.x * 0.6, to.y - 30), down], [lands, at(0, 0)]]),
    ]);
    track(`${me} .fy-spin`, "transform", [
      [kisses[i] - 640, "scale(1, 1)", "ease-out"], [kisses[i] - 450, "translateY(9px) scale(1.14, .8)", "ease-out"],
      [kisses[i] - 330, "scale(.9, 1.12)"], [kisses[i], "scale(1, 1)"], [kisses[i] + 90, "scale(.88, 1.1)"], [kisses[i] + 200, "scale(1, 1)"],
      ...(last ? [[slap, "rotate(0deg)"], [lands, "rotate(-1080deg)"]] : []),
    ]);
    shows(`${me} .fy-shy`, [[0, true], [kisses[i] - 160, false], ...(last ? [] : [[leaves + 60, true]])]);
    shows(`${me} .fy-kiss`, [[0, false], [kisses[i] - 160, true], [last ? slap : leaves + 60, false]]);
    shows(`${me} .fy-dizzy`, [[0, false], ...(last ? [[slap, true]] : [])]);
    shows(`${me} .fy-stars`, [[0, false], ...(last ? [[lands, true]] : [])]);
    track(`.fy-line.l${i} > .fy-shade`, "opacity", [
      [0, 0], [150 + i * 140 + 1000, 0], [150 + i * 140 + 1040, 0.45], [kisses[i] - 430, 0.45], [kisses[i] - 200, 0], [lands - 140, 0], [lands, 0.45],
    ]);
  });
  kisses.forEach((ms, i) => shows(`.fy-lip:nth-child(${i + 1})`, [[0, false], [ms + 60, true]]));
  // Behind the lips that made them, the hearts rise, then vanish. One wave for each kiss.
  [0, 1, 2].forEach((n) =>
    track(`.fy-heart:nth-child(${n + 1})`, "transform", [
      [0, "translateY(30px)"], ...kisses.flatMap((ms) => [[ms, "translateY(34px)", "ease-out"], [ms + 700 + n * 60, `translateY(${-26 - n * 14}px)`, "step-end"]]),
    ]));
  const flash = (from, to) => [[from - 1, 0], [from + 70, 1], [to - 120, 1], [to, 0]];
  track(".fy-hearts", "opacity", [[0, 0], ...kisses.flatMap((ms) => flash(ms + 20, ms + 720))]);
  track(".fy-smackword", "opacity", [[0, 0], ...kisses.flatMap((ms) => flash(ms, ms + 640))]);
  track(".fy-clacword", "opacity", [[0, 0], ...flash(slap, slap + 800)]);

  // She waits for the last one, then the tail goes.
  const swish = [];
  for (let ms = opens + 300, i = 0; ms < slap - 420; ms += 420, i++) swish.push([ms, `rotate(${i % 2 ? 11 : -11}deg)`, "ease-in-out"]);
  track(".fy-tail", "transform", [
    [0, "rotate(0deg)"], ...swish, [slap - 150, "rotate(-58deg)", "ease-in"], [slap, "rotate(66deg)", "ease-out"],
    [slap + 90, "rotate(80deg)", "ease-in-out"], [slap + 420, "rotate(-12deg)", "ease-in-out"], [slap + 720, "rotate(7deg)", "ease-in-out"], [slap + 980, "rotate(0deg)"],
  ]);
  track(".fy-rump", "transform", [
    [0, "translateX(0px)"], ...kisses.flatMap((ms) => [[ms, "translateX(0px)", "ease-out"], [ms + 80, "translateX(9px)", "ease-in-out"], [ms + 260, "translateX(-3px)"], [ms + 380, "translateX(0px)"]]),
    [slap - 150, "translateX(-10px)"], [slap, "translateX(8px)", "ease-out"], [slap + 260, "translateX(0px)"],
  ]);
  track(".fy-head", "transform", [
    [0, "rotate(12deg)"], [opens + 350, "rotate(12deg)", "ease-out"], [opens + 750, "rotate(-5deg)", "ease-in-out"], [opens + 1000, "rotate(0deg)"],
    ...kisses.flatMap((ms) => [[ms, "rotate(0deg)", "ease-out"], [ms + 130, "rotate(7deg)", "ease-in-out"], [ms + 420, "rotate(0deg)"]]),
    [slap, "rotate(-7deg)"], [slap + 200, "rotate(4deg)"], [slap + 400, "rotate(-5deg)"], [slap + 600, "rotate(3deg)"], [slap + 800, "rotate(0deg)"],
  ]);
  // Nothing of her shows between the shutters while they shake.
  shows(".fy-ass", [[0, false], [opens, true]]);
  track(".fy-winner", "transform", hops(480, 350));
  return list;
}

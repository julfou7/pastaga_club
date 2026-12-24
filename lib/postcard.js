// Draws the summary of a game (lib/recap.mjs) on this device. Nothing is sent anywhere.
export const size = { width: 1080, height: 1350 };
const ink = "#071c43", cream = "#fff6dd", sun = "#ffca1c";
const side = ["#1283e9", "#ef572b"]; // `colors` in lib/game.mjs
const display = (px) => `400 ${px}px "Lilita One", "Trebuchet MS", sans-serif`,
  plain = (px, weight = 800) => `${weight} ${px}px "Nunito Variable", sans-serif`;

// A missing picture must not cost the summary: it is drawn without it.
const picture = (src) =>
  new Promise((done) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });

// Rendered as a JPEG file, light enough for a chat.
export async function postcard(recap, address) {
  const words = JSON.stringify(recap);
  const [view, logo] = await Promise.all([
    picture(`/terrain-${recap.map}.webp`),
    picture("/logo.webp"),
    // A canvas does not wait for fonts. The text tells which alphabets are needed.
    ...[display(80), plain(30)].map((font) => document.fonts.load(font, words).catch(() => {})),
  ]);
  const canvas = Object.assign(document.createElement("canvas"), size);
  paint(canvas.getContext("2d"), recap, { view, logo, address });
  const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  if (!blob) throw new Error("Image impossible.");
  return new File([blob], `pastaga-club-${recap.sides.map((s) => s.score).join("-")}.jpg`, { type: "image/jpeg" });
}

function paint(c, { title, about, lead, fanny, sides, best, worst, jibe }, { view, logo, address }) {
  const { width, height } = size,
    middle = width / 2;
  // Writes one line, smaller if it does not fit.
  function line(text, x, y, font, px, { color = ink, most = width, align = "center" } = {}) {
    c.font = font(px);
    const wide = c.measureText(text).width;
    if (wide > most) c.font = font((px * most) / wide);
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(text, x, y);
  }
  function cut(text, most) {
    const lines = [""];
    for (const word of text.split(" ")) {
      const longer = (lines.at(-1) + " " + word).trim();
      if (lines.at(-1) && c.measureText(longer).width > most) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    return lines;
  }
  // Cuts a text into lines of similar lengths, at the largest size that holds in `rows` lines.
  function wrap(text, font, px, most, rows) {
    c.font = font(px);
    while (px > 20 && cut(text, most).length > rows) c.font = font((px -= 2));
    let lines = cut(text, most);
    for (let less = most - 20; less > most / 2; less -= 20) {
      const even = cut(text, less);
      if (even.length > lines.length) break;
      lines = even;
    }
    return { lines, px };
  }
  function box(x, y, w, h, r, fill, edge) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (!edge) return;
    c.lineWidth = edge;
    c.strokeStyle = ink;
    c.stroke();
  }

  // The ground of the game, fading into the night blue of the card.
  c.fillStyle = "#0b3a78";
  c.fillRect(0, 0, width, height);
  const top = 600;
  if (view) {
    const scale = Math.max(width / view.width, top / view.height);
    c.imageSmoothingQuality = "high";
    c.drawImage(view, middle - (view.width * scale) / 2, 0, view.width * scale, view.height * scale);
  }
  const fade = c.createLinearGradient(0, 120, 0, top);
  fade.addColorStop(0, "#0b3a7800");
  fade.addColorStop(1, "#0b3a78");
  c.fillStyle = fade;
  c.fillRect(0, 120, width, height);
  if (logo) {
    const w = 440;
    c.drawImage(logo, middle - w / 2, 26, w, (w * logo.height) / logo.width);
  }

  // The card.
  const left = 50, inner = width - 2 * left, start = 292;
  box(left, start + 12, inner, 960, 50, ink);
  box(left, start, inner, 960, 50, cream, 8);
  line(about, middle, start + 62, plain, 30, { color: "#0869a4", most: inner - 80 });
  line(title, middle, start + 146, display, 78, { most: inner - 80 });

  // The score, each side in its color.
  sides.forEach(({ name, score, players }, t) => {
    const x = middle + (t ? 1 : -1) * 245;
    line(name, x, start + 220, display, 42, { color: side[t], most: 410 });
    line(String(score), x, start + 382, display, 180, { color: side[t] });
    players.forEach((player, i) => line(player, x, start + 428 + i * 35, plain, 30, { most: 410 }));
  });
  line("à", middle, start + 352, display, 60);
  if (fanny) {
    c.save();
    // Beside the zero, on the outer side, without touching it.
    c.translate(middle + (lead ? -1 : 1) * 398, start + 300);
    c.rotate(-0.14);
    box(-74, -30, 148, 60, 14, sun, 5);
    line("FANNY !", 0, 13, display, 35);
    c.restore();
  }

  // The two throws to remember, side by side, or alone in the middle.
  const cards = [["Le plus beau coup", best], ["La pire boule", worst]].filter(([, one]) => one),
    w = 440, y = start + 532;
  cards.forEach(([label, { title, who }], i) => {
    const x = cards.length === 1 ? middle - w / 2 : i ? middle + 15 : middle - 15 - w;
    box(x, y, w, 172, 28, label === "Le plus beau coup" ? "#ffe384" : "#f0dfb9", 5);
    line(label, x + w / 2, y + 45, plain, 27, { color: "#4a4a55" });
    line(title, x + w / 2, y + 100, display, 46, { most: w - 40 });
    line(who, x + w / 2, y + 144, plain, 30, { most: w - 40 });
  });

  // Dédé has the last word.
  const quote = { y: y + 202, h: 192 };
  box(middle - 455, quote.y, 910, quote.h, 28, ink);
  const said = wrap(`« ${jibe} »`, display, 44, 830, 2),
    first = quote.y + (said.lines.length === 1 ? 82 : 62);
  said.lines.forEach((text, i) => line(text, middle, first + i * 50, display, said.px, { color: "#fff" }));
  line("Dédé la Mesure", middle, quote.y + quote.h - 26, plain, 28, { color: sun });
  line(address, middle, height - 34, plain, 30, { color: "#fff", most: inner });
}

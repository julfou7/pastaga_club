// French puts a space before "!", "?", ":" and ";". A plain one lets the line break there, and leaves the sign
// alone on the next line (Julian, 2026-12-27). The texts of the game keep plain spaces in the source; this makes
// them unbreakable in what players receive.
const texts = /\/(app\/.*\.[jt]sx|lib\/.*\.mjs)$/;
// A space between a word and its sign, or at the start of a piece that follows a value: `${name} !`.
const loose = /(?<=^|[\p{L}\p{N})»”’%…]) (?=[!?:;]+(?:[\s"'`<.,)»]|$|\$\{))/gu;
const sql = /\b(SELECT|INSERT|UPDATE|DELETE|CREATE|WHERE|LIMIT|VALUES)\b/;

// `parse` gives the ESTree of `code`, already free of JSX. Each space is replaced by one character, so that nothing
// moves in the file.
export function glue(code, parse) {
  const at = [];
  (function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const quoted = node.type === "Literal" && typeof node.value === "string";
    if (quoted || node.type === "TemplateElement") {
      // The quotes of a string, or those some parsers count with a piece of template, are left out.
      const raw = quoted ? code.slice(node.start + 1, node.end - 1) : node.value.raw,
        start = quoted ? node.start + 1 : code.indexOf(raw, node.start);
      if (!sql.test(raw)) for (const m of raw.matchAll(loose)) at.push(start + m.index);
      return;
    }
    for (const key in node) if (typeof node[key] === "object") walk(node[key]);
  })(parse(code));
  if (!at.length) return code;
  const out = [...at].sort((a, b) => a - b);
  let done = 0,
    text = "";
  for (const i of out) {
    text += code.slice(done, i) + "\u00a0";
    done = i + 1;
  }
  return text + code.slice(done);
}

export function frenchSpaces() {
  return {
    name: "french-spaces",
    enforce: "post",
    transform(code, id) {
      if (id.includes("/node_modules/") || !texts.test(id.split("?")[0])) return null;
      const out = glue(code, (c) => this.parse(c));
      return out === code ? null : { code: out, map: null };
    },
  };
}

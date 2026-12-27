// Reads the tables of numbers written by art/lanceur/alleger.py, from a file opened by lib/pack.mjs. Each one is packed as tight as
// it can be: see `Paquet` over there.
const kinds = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array };
// The neighbours of each point of a mesh written before it: their mean foretells it.
async function neighbours(faces, n, breathe) {
  const seen = new Set(),
    start = new Uint32Array(n + 1),
    pairs = [];
  for (let i = 0; i < faces.length; i += 3) {
    if (i % 3072 === 0) await breathe();
    for (let k = 0; k < 3; k++) {
      const p = faces[i + k],
        q = faces[i + ((k + 1) % 3)],
        [a, b] = p < q ? [p, q] : [q, p],
        key = a * 65536 + b;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push(a, b);
      start[b + 1]++;
    }
  }
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const at = start.slice(),
    list = new Uint16Array(pairs.length / 2);
  for (let i = 0; i < pairs.length; i += 2) list[at[pairs[i + 1]]++] = pairs[i];
  return { start, list };
}
// `whole` gives the numbers of a table as they are, `real` brings them back to their true size. Each number is written as
// the gap with the line before (`ordre` 1), with the run of the two before (2), or with its neighbours on the mesh.
// `meshes`: the neighbours already known, by piece.
export function tablesOf({ head, list }, breathe, meshes = new Map()) {
  const { tables } = head;
  async function whole(name) {
    const { ou: from, forme: [rows, columns], genre, ordre = 1, voisins } = tables[name],
      total = rows * columns,
      out = new kinds[genre](total),
      wide = out.BYTES_PER_ELEMENT === 2,
      raw = list([from, total * out.BYTES_PER_ELEMENT, "uint8"]);
    let near = null;
    if (voisins) {
      const part = name.split(".")[0];
      if (!meshes.has(part)) meshes.set(part, await neighbours(await whole(part + ".faces"), rows, breathe));
      near = meshes.get(part);
    }
    let at = 0;
    for (let c = 0; c < columns; c++) {
      let value = 0,
        run = 0;
      for (let row = 0, l = c; row < rows; row++, l += columns, at++) {
        if (row % 4096 === 0) await breathe();
        const z = wide ? raw[at] | (raw[at + total] << 8) : raw[at],
          gap = (z >>> 1) ^ -(z & 1);
        if (near) {
          const a = near.start[row],
            b = near.start[row + 1];
          let sum = 0;
          for (let k = a; k < b; k++) sum += out[near.list[k] * columns + c];
          out[l] = (b > a ? Math.floor(sum / (b - a)) : row ? out[l - columns] : 0) + gap;
        } else out[l] = value += ordre === 2 ? (run += gap) : gap;
      }
    }
    return out;
  }
  async function real(name) {
    const { forme: [, columns], bas, pas } = tables[name],
      a = await whole(name),
      out = new Float32Array(a.length),
      each = Array.isArray(pas);
    for (let i = 0; i < a.length; i++) out[i] = (bas ? bas[i % columns] : 0) + a[i] * (each ? pas[i % columns] : pas);
    return out;
  }
  return { head, whole, real, names: Object.keys(tables), has: (name) => name in tables, columns: (name) => tables[name].forme[1], step: (name) => tables[name].pas };
}

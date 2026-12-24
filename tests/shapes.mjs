import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Checks a file of meshes made by art/candou/pack.py: each shape stays inside the file, and only
// points at its own points.
export function checkShapes(file, names) {
  const data = gunzipSync(readFileSync(file)),
    size = data.readUInt32LE(0),
    head = JSON.parse(data.subarray(4, 4 + size)),
    kinds = { uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array };
  assert.deepEqual(Object.keys(head).sort(), names);
  for (const part of Object.values(head)) {
    const list = ([at, n, kind]) => {
      const start = 4 + size + at,
        bytes = n * kinds[kind].BYTES_PER_ELEMENT;
      assert.ok(at % 4 === 0 && start + bytes <= data.length);
      return new kinds[kind](Uint8Array.from(data.subarray(start, start + bytes)).buffer);
    };
    const points = list(part.p).length / 3;
    if (part.i) assert.ok(list(part.i).every((i) => i < points));
    if (part.uv) assert.equal(list(part.uv).length, 2 * points);
    if (part.own) assert.equal(list(part.own).length, 4 * points);
  }
}

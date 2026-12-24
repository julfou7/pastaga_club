// Reads the files of numbers written by art/*/pack.py and art/public/assemble.py: the size of the header, the
// header in JSON, then the numbers. `list` gives the numbers behind a [start, length, kind] of the header.
const kinds = { int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array };
export function unpack(data) {
  const size = new DataView(data).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
  return { head, list: ([at, length, kind]) => new kinds[kind](data, 4 + size + at, length) };
}
export async function openPack(address) {
  const packed = (await fetch(address)).body.pipeThrough(new DecompressionStream("gzip"));
  return unpack(await new Response(packed).arrayBuffer());
}

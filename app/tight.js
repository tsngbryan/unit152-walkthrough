// Models travel smaller: neighbouring numbers in a mesh are alike, so each list is sent as differences, low and high bytes apart,
// which Brotli packs about a third better. The page puts them back (untight() in src/js/00-setup.js), byte for byte.
import zlib from 'node:zlib';
export const brotli = (b, q = 9) => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: q } });
// what a part's lists hold: bytes per number, numbers per point, and the ways worth trying
const LISTS = { p: [2, 3, 'dq'], n: [1, 3, 'd'], uv: [2, 2, 'dq'], i: [2, 1, 'ht'], j: [1, 4, 'd'], w: [1, 4, 'd'], m: [1, 3, 'd'], v: [1, 3, 'd'] };
// d: from the point before; t: from the triangle before; q: from where the last two points lead; h: how far below the highest number so far
function differ(b, size, per, way) {
  const n = b.length / size, rows = n / per, M = size === 2 ? 65535 : 255, out = Buffer.alloc(b.length), at = i => size === 2 ? b.readUInt16LE(i * 2) : b[i];
  for (let i = 0, top = 0; i < n; i++) {
    const v = at(i); let d;
    if (way === 'h') { d = top - v & M; if (v >= top) top = v + 1; }
    else { d = v - (i < per ? 0 : way === 'q' && i >= 2 * per ? 2 * at(i - per) - at(i - 2 * per) : at(i - per)) & M; d = (d > M >> 1 ? (M + 1 - d) * 2 - 1 : d * 2) & M; }
    const to = i % per * rows + (i / per | 0); out[to] = d & 255; if (size === 2) out[n + to] = d >> 8;
  }
  return out;
}
// 'TIGH', the length of a list, the list [start, length, size, per, way], then the file with those stretches changed; null when it isn't a model
export function tight(b) {
  const kind = b.length > 8 && b.readUInt32BE(0); if (kind !== 0x46555231 && kind !== 0x50455231) return null;
  const n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n)), out = Buffer.from(b), list = [];
  for (const part of head.parts) for (const [k, [size, per0, ways]] of Object.entries(LISTS)) {
    if (!Array.isArray(part[k]) || part[k].length !== 2 || !part[k].every(Number.isInteger)) continue;
    const start = 8 + n + part[k][0], len = part[k][1], raw = b.subarray(start, start + len); let best = brotli(raw, 5).length, won = null;
    for (const w of ways) { const per = w === 't' ? 3 : per0; if (!len || len % (size * per)) continue; const c = differ(raw, size, per, w === 't' ? 'd' : w), l = brotli(c, 5).length; if (l < best) { best = l; won = [c, per, w === 't' ? 'd' : w]; } }
    if (won) { won[0].copy(out, start); list.push([start, len, size, won[1], won[2]]); }
  }
  const j = Buffer.from(JSON.stringify(list)), h = Buffer.alloc(8); h.write('TIGH'); h.writeUInt32LE(j.length, 4);
  return Buffer.concat([h, j, out]);
}

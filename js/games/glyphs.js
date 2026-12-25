// Letters and numbers as lines of light, for every game that shows one. assets/letters.json has them as pen strokes.
import { even, calm, curve } from "../engine/ink.js";
import { json } from "../engine/assets.js";
export const COLOURS = [[0x18d2ff, 0x3b82ff], [0xff2f7d, 0xff7438], [0x36ff8e, 0x10d8c8], [0xffc31c, 0xff7a18], [0xa66bff, 0xff4fd2], [0xff4438, 0xff2f9a], [0x4df0ff, 0x36ff8e], [0xffe14a, 0xffa01e]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)); let glyphs = null;
const SIGNS = { "+": [[0, 56, 52, 56], [26, 30, 26, 82]], "-": [[0, 56, 46, 56]] };       // for sums; numbers are 100 high
export const loadGlyphs = async () => (glyphs ||= { ...await json("letters.json"), ...SIGNS });
/** Of how many lines a letter is made: fitted() gives those of a whole word one after the other. */
export const linesOf = (k) => glyphs[k].length;
/** Letters side by side, as lines of points. */
function shape(keys) {
  const out = []; let x = 0;
  for (const k of keys) {
    const g = glyphs[k].map((s) => { const p = []; for (let i = 0; i < s.length; i += 2) p.push([s[i], s[i + 1]]); return p; }); let a = 1e9, b = -1e9;
    for (const s of g) for (const p of s) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); }
    for (const s of g) out.push(s.map((p) => [p[0] - a + x, p[1]])); x += b - a + 26;
  }
  return out;
}
/** Letters as large as fit into bw × bh, with their middle at cx, cy: { R: radius of the glass tube, w, h, strokes: [{ p: points, dot }] } */
export function fitted(keys, bw, bh, cx = 0, cy = 0, { min = 9, max = 20, step = 5 } = {}) {
  const raw = shape(keys); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of raw) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = Math.min(bw / Math.max(x1 - x0, 20), bh / Math.max(y1 - y0, 20), (bh / 100) * 1.2), R = clamp(5.2 * k, min, max), ox = cx - ((x0 + x1) / 2) * k, oy = cy - ((y0 + y1) / 2) * k;
  return { R, w: (x1 - x0) * k, h: (y1 - y0) * k, strokes: raw.map((s) => { const p = s.map(([x, y]) => [ox + x * k, oy + y * k]); return p.length === 1 ? { p: [p[0], [p[0][0] + 0.5, p[0][1]]], dot: true } : { p: calm(even(curve(p), step), Math.round(2 * ((R * 0.8) / step) ** 2)), dot: false }; }) };
}

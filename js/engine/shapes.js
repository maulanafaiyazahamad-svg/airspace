// Tidies up a rough drawing: a wobbly circle, heart, star, triangle, square, flower or straight line comes
// back drawn perfectly, in the same place and size. Anything it is not sure about is left alone.
import { even, lengthOf } from "./ink.js";
const N = 64, TAU = Math.PI * 2;
const ring = (f, n = 192) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU));
const poly = (v) => { const o = []; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; for (let k = 0; k < 24; k++) o.push([a[0] + ((b[0] - a[0]) * k) / 24, a[1] + ((b[1] - a[1]) * k) / 24]); } o.push(v[0]); return o; };
const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.42 : 1, a = -Math.PI / 2 + (i * Math.PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r]; });
const FORMS = {
  circle: { p: ring((t) => [Math.cos(t), Math.sin(t)]) },
  heart: { p: ring((t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]) },
  star: { p: poly(star) },
  star5: { p: poly([0, 4, 8, 2, 6].map((i) => star[i])) },             // a star drawn in five strokes without lifting the finger
  triangle: { p: poly([[0, -1], [1, 0.8], [-1, 0.8]]) },
  square: { p: poly([[-1, -1], [1, -1], [1, 1], [-1, 1]]) },
  diamond: { p: poly([[0, -1], [0.8, 0], [0, 1], [-0.8, 0]]) },
  flower: { p: ring((t) => { const r = 0.62 + 0.38 * Math.abs(Math.cos(2.5 * t)); return [Math.sin(t) * r, -Math.cos(t) * r]; }) },
};
const box = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const unit = (p) => { const [a, b, c, d] = box(p), w = Math.max(c - a, 1e-6), h = Math.max(d - b, 1e-6); return p.map(([x, y]) => [(x - a) / w - 0.5, (y - b) / h - 0.5]); };
function take(p, n) { const L = lengthOf(p), o = even(p, L / n); while (o.length < n) o.push(o[o.length - 1]); return o.slice(0, n); }
for (const k in FORMS) { FORMS[k].n = unit(take(FORMS[k].p, N)); const [a, b, c, d] = box(FORMS[k].p); FORMS[k].ratio = (c - a) / (d - b); }

function away(a, b) {                                       // how far apart two outlines are, whatever their first point and direction
  let best = 9; for (const dir of [1, -1]) for (let s = 0; s < N; s++) { let d = 0; for (let i = 0; i < N && d < best * N; i++) { const q = b[(((s + dir * i) % N) + N) % N]; d += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } if (d / N < best) best = d / N; }
  return best;
}
/** pts: the drawn line. Returns { name, pts, closed } or null. */
export function perfect(pts) {
  const L = lengthOf(pts); if (L < 90 || pts.length < 6) return null;
  const a = pts[0], z = pts[pts.length - 1], chord = Math.hypot(z[0] - a[0], z[1] - a[1]);
  // a straight line
  if (chord / L > 0.955) {
    let off = 0; for (const [x, y] of pts) off = Math.max(off, Math.abs((z[0] - a[0]) * (y - a[1]) - (z[1] - a[1]) * (x - a[0])) / chord);
    if (off < Math.max(5, chord * 0.045)) {
      let b = a.slice(), e = z.slice(); const t = Math.atan2(e[1] - b[1], e[0] - b[0]), q = Math.round(t / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(t - q) < 0.085) { const mx = (b[0] + e[0]) / 2, my = (b[1] + e[1]) / 2, c = Math.cos(q) * chord * 0.5, s = Math.sin(q) * chord * 0.5; b = [mx - c, my - s]; e = [mx + c, my + s]; }
      return { name: "line", closed: false, pts: even([b, e], 5) };
    }
    return null;
  }
  // a closed outline: cut off what overlaps where the end meets the beginning
  const p = even(pts, L / 90), n = p.length; let i0 = 0, j0 = n - 1, bd = 1e9;
  for (let i = 0; i < n * 0.22; i++) for (let j = Math.floor(n * 0.74); j < n; j++) { const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) + (i + n - 1 - j) * L * 0.0011; if (d < bd) { bd = d; i0 = i; j0 = j; } }
  const gap = Math.hypot(p[i0][0] - p[j0][0], p[i0][1] - p[j0][1]); if (gap > L * 0.13) return null;
  const q = p.slice(i0, j0 + 1); q.push(q[0].slice()); const [x0, y0, x1, y1] = box(q), w = x1 - x0, h = y1 - y0; if (Math.min(w, h) < 34 || w / h > 2.4 || h / w > 2.4) return null;
  const u = unit(take(q, N)), score = Object.entries(FORMS).map(([k, f]) => [k, away(u, f.n)]).sort((s, t) => s[1] - t[1]);
  const [name, d] = score[0], next = score.find(([k]) => k !== name && !(k.startsWith("star") && name.startsWith("star")));
  if (d > (name === "circle" ? 0.052 : name === "heart" || name === "flower" ? 0.062 : 0.058) || d > next[1] * 0.86) return null;
  const f = FORMS[name], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = w / h / f.ratio; let W = w, H = h;
  if (r > 0.74 && r < 1.35) { const s = Math.sqrt((w / f.ratio) * h); W = s * f.ratio; H = s; }        // nearly even: make it even
  const [a0, b0, a1, b1] = box(f.p);
  return { name, closed: true, pts: even(f.p.map(([x, y]) => [cx + ((x - a0) / (a1 - a0) - 0.5) * W, cy + ((y - b0) / (b1 - b0) - 0.5) * H]), 5) };
}
/** Pairs up two lines so that one can melt into the other. */
export function pairUp(from, to, closed, n = 120) {
  const a = take(from, n), b = take(to, closed ? n : n); if (!closed) { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); return { a, b: d(a[0], b[0]) <= d(a[0], b[n - 1]) ? b : b.reverse() }; }
  let best = 1e18, bs = 0, bd = 1; for (const dir of [1, -1]) for (let s = 0; s < n; s += 2) { let d = 0; for (let i = 0; i < n; i += 4) { const q = b[(((s + dir * i) % n) + n) % n]; d += (a[i][0] - q[0]) ** 2 + (a[i][1] - q[1]) ** 2; } if (d < best) { best = d; bs = s; bd = dir; } }
  return { a, b: a.map((_, i) => b[(((bs + bd * i) % n) + n) % n]) };
}

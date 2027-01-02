// The clay of "Matka", without any picture: which pots there are, what every level asks for, and what the clay does under a finger.
// A pot is a list of N radii from its bottom to its rim. All lengths are in units of the wheel: 1 = 200 px on a small phone.
export const N = 40;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** A smooth line through a few radii. */
export function curve(p, n = N) {
  const out = new Float32Array(n); for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (p.length - 1), k = Math.min(p.length - 2, t | 0), f = t - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(p.length - 1, k + 2)]; out[i] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); } return out;
}
export const at = (r, t) => { const v = clamp(t, 0, 1) * (r.length - 1), i = Math.min(r.length - 2, v | 0); return r[i] + (r[i + 1] - r[i]) * (v - i); };

/* ---------- the pots ---------- */
// h: how high, r: the radii, from: how thick the lump is before, dye: the colours it can have after the fire (one of DYES), end: what happens with it when it is finished, closed: no opening at the top
export const POTS = {
  kulhad: { h: 0.80, r: [0.25, 0.275, 0.30, 0.328, 0.36, 0.395, 0.43], from: 0.205, end: "chai", dyes: [0, 0, 1] },
  gamla: { h: 0.92, r: [0.31, 0.335, 0.362, 0.392, 0.425, 0.46, 0.495, 0.56, 0.57], from: 0.26, end: "paudha", dyes: [0, 1, 3] },
  katora: { h: 0.56, r: [0.25, 0.37, 0.475, 0.55, 0.60, 0.625], from: 0.20, end: "paani", dyes: [2, 3, 5, 0] },
  matka: { h: 1.10, r: [0.29, 0.46, 0.59, 0.635, 0.58, 0.43, 0.29, 0.265, 0.33], from: 0.37, end: "paani", dyes: [0, 1, 0] },
  gullak: { h: 1.0, r: [0.31, 0.46, 0.56, 0.60, 0.575, 0.48, 0.30, 0.09], from: 0.37, end: "sikke", closed: true, dyes: [4, 3, 0, 2] },
  surahi: { h: 1.58, r: [0.30, 0.46, 0.555, 0.53, 0.38, 0.225, 0.155, 0.145, 0.16, 0.225], from: 0.33, end: "paani", dyes: [0, 2, 1] },
  phooldaan: { h: 1.32, r: [0.24, 0.31, 0.42, 0.50, 0.49, 0.38, 0.25, 0.18, 0.20, 0.31], from: 0.31, end: "phool", dyes: [2, 5, 3, 4] },
  handi: { h: 0.76, r: [0.33, 0.52, 0.615, 0.62, 0.55, 0.45, 0.43, 0.51], from: 0.29, end: "bhaap", dyes: [1, 0, 6] },
  bartan: { h: 1.42, r: [0.37, 0.46, 0.515, 0.535, 0.535, 0.51, 0.43, 0.32, 0.32, 0.35], from: 0.27, end: "dhakkan", dyes: [5, 6, 1] },
  gilaas: { h: 1.02, r: [0.27, 0.262, 0.262, 0.275, 0.30, 0.33, 0.365], from: 0.38, end: "paani", dyes: [2, 0, 4] },
};
export const IDS = Object.keys(POTS);
/** Clay after the fire: red, dark red, blue glaze, yellow glaze, pink glaze, white glaze, black. [the colour as light, how much it shines, the four colours that suit it] */
export const DYES = [
  [[0.47, 0.165, 0.07], 0.12, [0xf6ead2, 0x1a1f2b, 0xffc53a, 0x0f6b62]], [[0.33, 0.085, 0.045], 0.3, [0xf3e3c6, 0xffb21e, 0x111318, 0x2f9a8a]], [[0.012, 0.13, 0.36], 1, [0xffffff, 0xffc62e, 0x9fe0ff, 0xff6a4a]],
  [[0.72, 0.40, 0.045], 1, [0xffffff, 0x9c1d1d, 0x0d5a4c, 0x23337a]], [[0.60, 0.07, 0.16], 1, [0xffffff, 0xffd23c, 0x4a0a26, 0x7fe3d0]], [[0.56, 0.53, 0.45], 1, [0x1440a0, 0xd4371f, 0x0d7a5a, 0xe8a010]], [[0.030, 0.028, 0.030], 0.85, [0xffb52a, 0xf2e6d0, 0xe2452c, 0x3fb8a8]],
];
/** What the rows look like: a plain ring (0) or a pattern (1 to 8 of lathe.js), how high, how long one piece of it is for its height. */
const BEL = [1, 0.17, 1.7], DOTS = [2, 0.085, 1], TRI = [3, 0.12, 1], PHOOL = [4, 0.17, 1.05], LEHAR = [5, 0.13, 1], PATTI = [6, 0.15, 0.95], MOTI = [7, 0.09, 1], KAIRI = [8, 0.18, 0.95], RING = [0, 0.034, 1], WIDE = [0, 0.075, 1];
export const ROWS = [BEL, DOTS, TRI, PHOOL, LEHAR, PATTI, MOTI, KAIRI];
// How a pot can be painted: [row, how far above or below the widest place (in units), which of the four colours], the most beautiful one first
const DRESS = [
  [[BEL, 0, 0], [RING, 0.125, 1], [RING, -0.125, 1], [PATTI, -0.24, 0]], [[PHOOL, 0, 0], [RING, 0.125, 1], [RING, -0.125, 1], [DOTS, 0.20, 0]], [[TRI, 0.02, 1], [WIDE, -0.086, 1], [DOTS, 0.13, 0], [RING, 0.20, 1]],
  [[KAIRI, 0, 0], [RING, 0.13, 1], [RING, -0.13, 1], [LEHAR, -0.225, 2]], [[LEHAR, 0, 0], [WIDE, 0.12, 1], [WIDE, -0.12, 1], [MOTI, 0.22, 0]], [[PATTI, 0.03, 0], [WIDE, -0.092, 1], [MOTI, 0.16, 1], [RING, 0.23, 0]], [[MOTI, 0, 0], [WIDE, 0.095, 1], [WIDE, -0.095, 1], [BEL, 0.23, 0]],
];
/** The rows for a pot: [{ a, b, c, kind, n }], heights from 0 to 1. They stay on the pot, whatever its shape. */
export function dressed(r, h, dress, dye, many = 4) {
  let w = 0; for (let i = 1; i < N; i++) if (r[i] > r[w] + 1e-4) w = i; const top = (h - 0.09) / h, low = 0.06 / h, mid = clamp(w / (N - 1), low + 0.2 / h, top - 0.2 / h) * h, out = [];
  for (const [[kind, high, long], up, c] of DRESS[dress % DRESS.length].slice(0, many)) { const y = clamp(mid + up, 0.07 + high / 2, h - 0.07 - high / 2); if (out.some((q) => Math.abs(q.y - y) < (q.high + high) / 2 + 0.004)) continue; out.push({ y, high, a: (y - high / 2) / h, b: (y + high / 2) / h, c: DYES[dye][2][c], kind, n: kind ? Math.max(3, Math.round((2 * Math.PI * at(r, y / h)) / (high * long))) : 1 }); }
  return out;
}
/** One row in the middle of y (in units), for painting freely. */
export const rowAt = (r, h, y, [kind, high, long], c) => { const m = clamp(y, high / 2 + 0.03, h - high / 2 - 0.03); return { y: m, high, a: (m - high / 2) / h, b: (m + high / 2) / h, c, kind, n: kind ? Math.max(3, Math.round((2 * Math.PI * at(r, m / h)) / (high * long))) : 1 }; };

/* ---------- the levels ---------- */
// The first ten are made by hand: which pots one after the other, how many rows are painted. In level 9 the shape is only seen near the finger, in level 10 it is seen once and then done from memory.
const FIRST = [
  { pots: ["kulhad"], rows: 0 }, { pots: ["gamla"], rows: 1 }, { pots: ["katora"], rows: 2 }, { pots: ["matka"], rows: 3 }, { pots: ["kulhad", "kulhad", "kulhad"], rows: 0, shop: true },
  { pots: ["gullak"], rows: 2 }, { pots: ["surahi"], rows: 3 }, { pots: ["phooldaan"], rows: 3 }, { pots: ["handi"], rows: 2, near: true }, { pots: ["bartan"], rows: 3, blind: true },
];
const hash = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = (x * 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
/** Another shape of the same pot for every level: a little higher or lower, slimmer or rounder. */
function varied(id, n, k) { const p = POTS[id], a = hash(n * 7 + k * 13 + 1), b = hash(n * 11 + k * 17 + 2), c = hash(n * 5 + k * 19 + 3), h = p.h * mix(0.92, 1.08, a), r = p.r.map((v, i) => clamp(v * (1 + (b - 0.5) * 0.16) + Math.sin((i / (p.r.length - 1)) * 5 + c * 6) * 0.018, 0.09, 0.64)); return { id, h: Math.min(h, 1.62), r: curve(r), from: p.from, end: p.end, closed: p.closed }; }
/** From level 11 on: all ten pots come once in every ten levels, each time in another order. */
const order = (b) => { const l = IDS.slice(); for (let i = l.length - 1; i > 0; i--) { const j = (hash(b * 31 + i * 7 + 5) * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
function next(n) { const b = Math.floor((n - 1) / 10), l = order(b); if (l[0] === order(b - 1)[9]) [l[0], l[4]] = [l[4], l[0]]; return l[(n - 1) % 10]; }
/** What level n asks for: { pots: [{ id, h, r, from, dye, dress, rows }], seconds, help (how far from the line the clay still finds it), tol (how exact), soft (how fast the clay follows), shop, near, blind } */
export function plan(n) {
  const k = Math.min(1, (n - 1) / 40), f = FIRST[n - 1], shop = f ? !!f.shop : n % 5 === 0 && n % 10 !== 0;
  let ids = f?.pots; if (!ids) { if (shop) { const small = ["kulhad", "gilaas", "katora", "gamla"], a = small[(hash(n) * small.length) | 0]; ids = n % 15 === 0 ? [a, small[(small.indexOf(a) + 1) % 4], a] : [a, a, a]; } else ids = [next(n)]; }
  const rows = f ? f.rows : shop ? (n > 20 ? 1 : 0) : 2 + ((hash(n + 77) * 3) | 0), blind = f ? !!f.blind : n % 10 === 0, near = f ? !!f.near : !shop && !blind && n % 4 === 1;
  const pots = ids.map((id, i) => { const p = f ? { id, h: POTS[id].h, r: curve(POTS[id].r), from: POTS[id].from, end: POTS[id].end, closed: POTS[id].closed } : varied(id, n, shop ? 0 : i), dyes = POTS[id].dyes, dye = dyes[(f ? i : (hash(n + i * 5 + 40) * dyes.length) | 0) % dyes.length]; return { ...p, dye, dress: f ? (n * 2 + i) % DRESS.length : (hash(n * 9 + i) * DRESS.length) | 0, rows }; });
  const each = pots.map((p) => mix(11.5, 7, k) + (p.h - 0.8) * 4), seconds = Math.round(each.reduce((a, b) => a + b, 0) * 1.3 * (shop ? 0.8 : 1) + rows * pots.length * mix(2.6, 2, k) + (near ? 2 : 0) + (blind ? 4 : 0) + (n < 4 ? 8 : n < 7 ? 4 : 0));
  return { pots, seconds, shop, near, blind, help: mix(0.2, 0.12, k), tol: mix(0.039, 0.028, k), soft: mix(1, 1.4, k), rows };
}

/* ---------- the clay ---------- */
/** A fresh lump for a pot: already as high as the pot will be, and as thick everywhere. to = the shape it shall get (or null when somebody makes what they like). */
export function lump(p, free = false) {
  const r = new Float32Array(N), done = new Uint8Array(N), T = free ? null : Float32Array.from(p.r); for (let i = 0; i < N; i++) { const t = i / (N - 1); r[i] = p.from * (1 + 0.05 * Math.sin(t * 3.1)); if (T) { r[i] = mix(T[i], r[i], ease(t / 0.16)); if (p.closed) r[i] = mix(r[i], T[i], ease((t - 0.9) / 0.1)); } }
  return { r, T, done, h: p.h, n: 0, wide: 0.25 };
}
/** A finger lies at height y (0 to 1) and wants the wall at radius w. help: so near to the line the clay finds it by itself. Gives how far the wall has moved there. */
export function press(c, y, w, dt, { help = 0.12, soft = 1.2 } = {}) {
  const { r, T, done } = c, j = clamp(y, 0, 1) * (N - 1), now = at(r, y); w = clamp(w, 0.085, 0.66); if (T) { const to = at(T, y); if (Math.abs(w - to) < help) w = to; }
  const most = soft * dt, d = clamp(w - now, -most, most), s = (0.115 / c.h) * (N - 1), a = Math.max(0, Math.floor(j - s * 2.6)), b = Math.min(N - 1, Math.ceil(j + s * 2.6));
  for (let i = a; i <= b; i++) { if (done[i]) continue; const e = (i - j) / s, g = Math.exp(-0.5 * e * e); r[i] = clamp(r[i] + d * g, 0.085, 0.66); }
  for (let i = Math.max(1, a); i <= Math.min(N - 2, b); i++) if (!done[i]) r[i] += ((r[i - 1] + r[i + 1]) / 2 - r[i]) * Math.min(0.5, dt * 7);          // clay has no corners
  return at(r, y) - now;
}
/** The beginning: what is right already. A few parts that are right by chance in the middle of the wall don't count, they would stand out as a thin ring. */
export function begun(c, tol) { settle(c, tol, 0); for (let i = 0, j; i < N; i = j + 1) { j = i; while (j < N && c.done[j]) j++; if (i > 0 && j < N && j - i < 5) for (let k = i; k < j; k++) { c.done[k] = 0; c.n--; } } }
/** Which parts have their shape now? They keep it. Gives how many are new. near: only parts so close (in height) to the finger's place y are looked at, so that nothing is finished far away from the hand. */
export function settle(c, tol, dt, y = null, near = 0.16) {
  const { r, T, done } = c; if (!T) return 0; let fresh = 0;
  for (let i = 0; i < N; i++) { if (done[i]) { r[i] += (T[i] - r[i]) * Math.min(1, dt * 10); continue; } if (y !== null && Math.abs(i / (N - 1) - y) * c.h > near) continue; if (Math.abs(r[i] - T[i]) < tol) { done[i] = 1; c.n++; fresh++; } }
  // a gap of one or two between finished parts closes by itself
  for (let i = 1; i < N - 1; i++) if (!done[i] && done[i - 1] && (done[i + 1] || (i < N - 2 && done[i + 2])) && Math.abs(r[i] - T[i]) < tol * 2.2) { done[i] = 1; c.n++; fresh++; }
  return fresh;
}
/** Where the next work is: the middle of the longest unfinished part, or the one next to y. */
export function open_(c, y = 0) { let best = -1, far = 9; for (let i = 0; i < N; i++) if (!c.done[i]) { const d = Math.abs(i / (N - 1) - y); if (d < far) { far = d; best = i; } } return best < 0 ? -1 : best / (N - 1); }
/** For the shelf: a pot in few letters, and back. */
export const packed = (p) => ({ i: p.id, h: +p.h.toFixed(3), r: Array.from(p.r, (v) => Math.round(v * 200)), d: p.dye, c: p.closed ? 1 : 0, w: p.rows.map((q) => [Math.round(q.y * 1000), Math.round(q.high * 1000), q.c, q.kind, q.n]) });
export function unpacked(k) { try { const h = +k.h, r = Float32Array.from(k.r, (v) => clamp(v / 200, 0.05, 0.7)); if (!(h > 0.2 && h < 2) || r.length !== N || !DYES[k.d]) return null; return { id: k.i, h, r, dye: k.d, closed: !!k.c, rows: (k.w || []).slice(0, 8).map(([y, g, c, kind, n]) => { y /= 1000; g /= 1000; return { y, high: g, a: (y - g / 2) / h, b: (y + g / 2) / h, c: c | 0, kind: kind | 0, n: n | 0 || 1 }; }) }; } catch { return null; } }

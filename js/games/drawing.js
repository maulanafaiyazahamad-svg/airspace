// Drawing in the air. A pointing finger draws, an open hand rests. Pinching picks up one line, a fist picks up
// the whole thing it belongs to: let go and it stays there, throw it and it flies off. Waving an open hand
// wipes everything. Undo brings anything back. A rough heart, circle or star tidies itself up and comes alive for a moment: the heart
// beats, the star turns, the ball hops. It does so again whenever an open hand passes over it, and always ends exactly where it was.
import { stage, begin, end, room, shine, glow, draw, pic, into, lay, layLight, surface, dropSurface, chain, soften, shade, drop, openShine } from "../engine/gl.js";
import { mesh, drawMesh, dropMesh, growing, even, bend, lengthOf, openInk } from "../engine/ink.js";
import { ptr, near, sighted, tips } from "../engine/pointer.js";
import { openHandLight, closeHandLight, handLight } from "../engine/handlight.js";
import { penLine } from "../engine/pen.js";
import { part, burst, moveParts, drawParts, clearParts, SPARK, DUST } from "../engine/parts.js";
import { perfect, pairUp } from "../engine/shapes.js";
import { picture, link } from "../engine/assets.js";
import { el, ui, hud } from "../engine/ui.js";
import { quality } from "../engine/quality.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const COLOURS = [0xffffff, 0xff2b4e, 0xff8a1a, 0xffd21f, 0x2dea6b, 0x21d4ff, 0x4a6bff, 0xc15bff, 0xff4fb8];
const WARM = { 0xffffff: 0xdfe9ff, 0xff2b4e: 0xff2f9a, 0xff8a1a: 0xff4f2a, 0xffd21f: 0xff9a1e, 0x2dea6b: 0x10d8c8, 0x21d4ff: 0x3b82ff, 0x4a6bff: 0x8a4dff, 0xc15bff: 0xff4fd2, 0xff4fb8: 0xff5a6e };
const BRUSH = {                                             // shines: gives light. R: thickness
  neon: { R: 8, shines: 1 }, rainbow: { R: 9, shines: 1 }, glitter: { R: 10, shines: 0.8 }, paint: { R: 11 }, chalk: { R: 9 },
  phool: { R: 15, stamps: ["genda", "genda2", "genda", "mogra"], gap: 1.42 }, dil: { R: 15, stamps: ["dil"], gap: 1.75 }, tare: { R: 15, stamps: ["tara"], gap: 1.8 },
};
const DARK = [0.5, 0.95, 0.12];
let strokes = [], past = [], cur = null, held = null, melting = null, brush = "neon", colour = COLOURS[5], size = 1, rub = false, dark = 0, dim = 0.5, sym = 0;
let ink = null, halo = null, haloKey = "", version = -1, stale = true, baked = 0, lights = [], pointT = 0, offT = 0, overT = 0, time = 0, wave = null, alive = false, tray = null, more = null, stamps = new Map(), nextId = 1, quiet = 0, opt = {};

/* ---------- lines ---------- */
const width = (kind) => (kind === "paint" || kind === "chalk" ? (i, n, R) => { const q = Math.min(1, (Math.min(i, n - 1 - i) * 5) / (R * 4)); return 0.68 + 0.32 * q * (2 - q); } : null);
const thick = () => BRUSH[brush].R * [0.6, 1, 1.75][size] * clamp(stage.W / 412, 0.9, 1.5) * (sym ? 0.62 : 1);
function finish(s) {                                       // works out what a line needs to be drawn: its shape and its middle
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of s.pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  s.box = [a, b, c, d]; s.x ||= 0; s.y ||= 0; if (!BRUSH[s.kind].stamps) s.m = mesh([s.pts], s.R, { wide: width(s.kind), s0: s.s0 || 0, capA: !s.joinA, capB: !s.joinB }); return s;
}
const TURNS = () => { if (!sym) return [null]; const o = []; for (let i = 0; i < sym; i++) { const a = (i / sym) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); o.push([c, s, -s, c], [-c, -s, -s, c]); } return o; };
const mid = () => [stage.W / 2, stage.H * 0.47];
function place(t, x, y) { if (!t) return [x, y]; const [cx, cy] = mid(); return [cx - t[0] * cx - t[2] * cy + x, cy - t[1] * cx - t[3] * cy + y]; }
function paintLine(s, glowing, x = s.x, y = s.y, a = 1) {
  const B = BRUSH[s.kind]; if (B.stamps) { if (!glowing) stampLine(s, x, y, a); return; }
  if (glowing && !B.shines) return;
  for (const t of TURNS()) { const [px, py] = place(t, x, y); drawMesh(s.m, { kind: s.kind, c0: s.c0, c1: s.c1, x: px, y: py, turn: t, glowing, a: glowing ? a * B.shines : a, t: glowing || s === cur ? undefined : s.t }); }
}
function stampLine(s, x, y, a) {                           // a garland: flowers, hearts or stars along the line
  const B = BRUSH[s.kind], gap = s.R * B.gap, r = s.R * 1.12; if (!s.at || s.atN !== s.pts.length) { s.at = even(s.pts, gap); s.atN = s.pts.length; }
  for (const t of TURNS()) { const [px, py] = place(t, x, y); for (let i = 0; i < s.at.length; i++) {
    const p = stamps.get(B.stamps[(i + s.id) % B.stamps.length]); if (!p) continue; const q = s.at[i], h = Math.sin((i + 1) * 12.9898 + s.id * 7.7) * 43758.5453, u = h - Math.floor(h), X = t ? t[0] * q[0] + t[2] * q[1] + px : q[0] + px, Y = t ? t[1] * q[0] + t[3] * q[1] + py : q[1] + py;
    const born = s === cur ? Math.min(1, (s.at.length - i) * 0.35 + 0.3) : 1, k = r * (0.88 + 0.24 * u) * born * 2, m = k / Math.max(p.w, p.h);
    shade(X + 1, Y + r * 0.28, r * 1.25, r * 1.15, 0.34 * a); draw(p, X, Y, p.w * m, p.h * m, (u - 0.5) * (s.kind === "phool" ? 6 : 0.5), a);
  } }
}
const LIVE = [0, 1500, 4000, 10000, 20000];                // how much line may be drawn afresh each frame, by quality level
function bake() {
  const W = stage.W, H = stage.H; stale = false; baked = 0; lights = []; const shining = strokes.filter((s) => BRUSH[s.kind].shines && !busyNow(s));
  let len = 0; const turns = sym ? sym * 2 : 1; for (const s of strokes) len += s.len * turns; const max = LIVE[quality.level] ?? 4000;
  if (len > max || sym && quality.level < 3) { baked = strokes.length; }
  if (baked) { if (!ink || ink.w !== Math.round(W * stage.S)) { dropSurface(ink); ink = surface(Math.round(W * stage.S), Math.round(H * stage.S)); } into(ink, true); for (const s of strokes) if (!busyNow(s)) paintLine(s, false); into(null); }
  if (shining.length) {
    const key = W + "x" + H + "x" + quality.bloom; if (!halo || haloKey !== key) { halo?.forEach(dropSurface); halo = chain(); haloKey = key; }
    into(halo[0], true); for (const s of shining) paintLine(s, true); soften(halo, 0.8); halo.on = true;
    for (const t of TURNS()) for (const s of shining) for (let i = 20; i < s.pts.length && lights.length < 36; i += 44) { const [px, py] = place(t, s.x, s.y), q = s.pts[i]; lights.push([t ? t[0] * q[0] + t[2] * q[1] + px : q[0] + px, t ? t[1] * q[0] + t[3] * q[1] + py : q[1] + py, 130, s.c0, sym ? 0.12 : 0.3]); }
  } else if (halo) halo.on = false;
}
/* ---------- changes, and taking them back ---------- */
function keep() { past.push({ list: strokes.slice(), pos: strokes.map((s) => [s.x, s.y]) }); if (past.length > 40) { past.shift(); sweep(); } quiet = 0; paintTray(); }
function sweep() { const used = new Set(strokes); past.forEach((p) => p.list.forEach((s) => used.add(s))); all.forEach((s) => { if (!used.has(s)) { dropMesh(s.m); all.delete(s); } }); }
const all = new Set();
function add(s) { finish(s); s.len = lengthOf(s.pts); all.add(s); strokes.push(s); stale = true; }
function undo() { const p = past.pop(); if (!p) return; strokes = p.list.slice(); strokes.forEach((s, i) => { [s.x, s.y] = p.pos[i]; }); melting = null; stale = true; sfx.swish(0.4); paintTray(); save(); }
function clear() { if (!strokes.length) return; keep(); blow(strokes, 0, -200); strokes = []; stale = true; sfx.swish(1); buzz(25); paintTray(); save(); }
function blow(list, vx, vy) {                              // a line falls apart into light
  let n = Math.min(160, 24 * list.length) * (quality.parts || 1); const turns = TURNS();
  while (n-- > 0) { const s = list[(Math.random() * list.length) | 0], q = s.pts[(Math.random() * s.pts.length) | 0], t = turns[(Math.random() * turns.length) | 0], [px, py] = place(t, s.x, s.y); part(t ? t[0] * q[0] + t[2] * q[1] + px : q[0] + px, t ? t[1] * q[0] + t[3] * q[1] + py : q[1] + py, vx * 0.5 + rand(-190, 190), vy * 0.5 + rand(-260, 80), rand(0.5, 1.3), rand(1.4, 3.6), Math.random() < 0.75 ? s.c0 : 0xffffff, SPARK, 700, 1.2); }
}

/* ---------- drawing a line ---------- */
function start() {                                          // the finger was already moving while the tracker made sure of it: begin where it began
  let i = tips.length; const now = i ? tips[i - 1][2] : 0; while (i > 0 && tips[i - 1][3] === "point" && now - tips[i - 1][2] < 450 && tips[i - 1][2] >= since) i--;
  const seen = tips.slice(i).map(([x, y]) => [x, y, time, true]), c = brush === "rainbow" ? 0xffffff : colour; if (!seen.length) seen.push([ptr.x, ptr.y, time, true]);
  cur = { id: nextId++, gid: nextId, kind: brush, c0: c, c1: WARM[c] ?? c, R: thick(), pts: way.start([seen[0]]), bx: ptr.x, by: ptr.y, x: 0, y: 0, s0: 0, t: time, born: time, n: 0 };
  pen.start(cur.R, { wide: width(brush) }); pen.add(seen[0][0], seen[0][1]); for (const p of seen.slice(1)) sight(p); keep(); if (BRUSH[brush].shines) sfx.glint(0.2);
}
function sight(p) { const l = way.seen[way.seen.length - 1], q = Math.hypot(p[0] - l[0], p[1] - l[1]); if (q <= 5.5 * near()) return; for (const a of way.add(p)) { cur.pts.push(a); pen.add(a[0], a[1]); } cur.n += q; }
function extend() {
  if (ptr.fresh) { const [x, y] = sighted(8); sight([x, y, time, ptr.sure]); }
  const d = Math.hypot(ptr.x - cur.bx, ptr.y - cur.by), r = 5 * near(); if (d <= r) return; const q = d - r; cur.bx += ((ptr.x - cur.bx) * q) / d; cur.by += ((ptr.y - cur.by) * q) / d;   // the tip hangs on a short string: shaking doesn't reach it
  if (BRUSH[cur.kind].stamps) { const k = Math.floor(cur.n / (cur.R * BRUSH[cur.kind].gap)); if (k !== cur.k) { cur.k = k; sfx.pop(0.9 + ((k * 7) % 5) * 0.08); burst(cur.bx, cur.by, 4, 120, [0xffffff, 0xffd58a], { life: 0.4, size: 1.6 }); } }
  else if (BRUSH[cur.kind].shines) for (let i = 0; i < 1 + q * 0.1; i++) part(cur.bx, cur.by, rand(-150, 150), rand(-190, 60), rand(0.25, 0.7), rand(1.2, 2.6), cur.kind === "rainbow" ? COLOURS[1 + ((Math.random() * 8) | 0)] : cur.c0, SPARK, 900, 1.4);
  else if (cur.kind === "chalk" && Math.random() < 0.5) part(cur.bx, cur.by, rand(-24, 24), rand(0, 60), rand(0.5, 0.9), rand(1, 2.2), cur.c0, DUST, 160, 2);
  if (pen.full) split();
}
function split() {                                          // a very long line is kept in pieces; the pieces join without a seam
  const p = pen.points(), cut = p.length - 24, a = p.slice(0, cut + 1), rest = p.slice(cut); add({ ...cur, id: nextId++, pts: a, joinA: cur.joinA, joinB: true, m: null, at: null, long: true });
  Object.assign(cur, { pts: rest, lead: rest.slice(), from: way.seen.length - 2, s0: (cur.s0 || 0) + lengthOf(a), joinA: true, long: true, at: null, id: nextId++ }); pen.start(cur.R, { wide: width(cur.kind), s0: cur.s0, capA: false }); rest.forEach((q) => pen.add(q[0], q[1]));
}
function stop(opened) {
  const c = cur, S = way.seen; cur = null; c.m = c.at = null;
  if (opened) { const min = c.from ? c.from + 1 : 1; while (S.length > min && !S[S.length - 1][3]) S.pop(); const t = S[S.length - 1][2]; let off = 0; const step = () => Math.hypot(S[S.length - 1][0] - S[S.length - 2][0], S[S.length - 1][1] - S[S.length - 2][1]); while (S.length > min + 1 && S[S.length - 1][2] > t - 0.05 && S[S.length - 1][2] > time - 0.2 - ptr.every && (off += step()) < 18 * near()) S.pop(); }   // the finger moves a little while the hand opens: leave that little out, but not more
  c.pts = c.long ? c.lead.concat(way.all().slice(-Math.max(1, way.tail(...S[S.length - 1]).length))) : way.all();
  if (lengthOf(c.pts) < 9 && !c.long) { const [x, y] = c.pts[0]; if (time - c.born < 0.22) { past.pop(); paintTray(); return; } c.pts = [[x, y], [x + 0.6, y]]; add(c); sfx.pop(1.2); save(); return; }
  pen.start(c.R); c.pts.forEach((q) => pen.add(q[0], q[1])); const raw = c.pts = pen.points(), f = c.long || quality.neat === false ? null : perfect(raw);
  if (!f) { add(c); save(); return; }
  // it looks like a heart, a star, a circle ...: let it melt into a perfect one. Undo gives the rough one back.
  const rough = { ...c, id: nextId++ }; add(rough); keep(); strokes.pop(); past[past.length - 1].list = strokes.concat(rough); past[past.length - 1].pos = past[past.length - 1].list.map((s) => [s.x, s.y]);
  const pts = f.name === "line" || f.name === "circle" || f.name === "flower" ? f.pts : bend(f.pts, c.R * 1.1); c.form = f.name; melting = { s: c, ...pairUp(raw, pts, f.closed), to: pts, t: 0, closed: f.closed }; stale = true;
}
function melt(dt) {
  const M = melting; M.t += dt / 0.32; const k = M.t >= 1 ? 1 : 1 - (1 - M.t) ** 3 * Math.cos(M.t * 5); if (M.t < 1) { M.s.pts = M.a.map((p, i) => [p[0] + (M.b[i][0] - p[0]) * k, p[1] + (M.b[i][1] - p[1]) * k]); if (M.closed) M.s.pts.push(M.s.pts[0].slice()); M.s.m = mesh([M.s.pts], M.s.R, { live: true, into: M.s.m, wide: width(M.s.kind) }); M.s.at = null; return; }
  dropMesh(M.s.m); M.s.m = null; M.s.at = null; M.s.pts = M.to; add(M.s); wake(M.s); melting = null; sfx.ding(3); buzz(12); const [a, b, c, d] = M.s.box; burst((a + c) / 2, (b + d) / 2, 18, 260, [M.s.c0, 0xffffff], { life: 0.7, size: 2.2 }); save();
}

/* ---------- rubbing out, picking up, throwing, wiping ---------- */
function erase() {                                          // every spot the finger passed since the last frame, so a quick rub misses nothing
  const f = rubAt || [ptr.x, ptr.y], n = Math.min(30, Math.ceil(Math.hypot(ptr.x - f[0], ptr.y - f[1]) / 22) || 1); for (let i = 1; i <= n; i++) rubOut(f[0] + ((ptr.x - f[0]) * i) / n, f[1] + ((ptr.y - f[1]) * i) / n); rubAt = [ptr.x, ptr.y];
}
function rubOut(X, Y) {
  const r = 24 * near(), out = []; let hit = false; const turns = TURNS().map((t) => { if (!t) return null; const [cx, cy] = mid(), dx = X - cx, dy = Y - cy; return [cx + t[0] * dx + t[1] * dy, cy + t[2] * dx + t[3] * dy]; });
  for (const s of strokes) {
    const at = turns.map((q) => (q ? [q[0] - s.x, q[1] - s.y] : [X - s.x, Y - s.y])), R = r + s.R * 0.6, [a, b, c, d] = s.box; if (!at.some(([x, y]) => x > a - R && x < c + R && y > b - R && y < d + R)) { out.push(s); continue; }
    const runs = [[]]; let cut = false; s.pts.forEach((p) => { if (at.some(([x, y]) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < R * R)) { cut = true; if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p); });
    if (!cut) { out.push(s); continue; }
    if (!hit && !rubbing) { keep(); rubbing = true; } hit = true; for (const p of runs) if (p.length > 3) { const n = finish({ ...s, id: s.id, form: null, pts: p, m: null, at: null, joinA: false, joinB: false }); n.len = lengthOf(p); all.add(n); out.push(n); }
  }
  if (hit) { strokes = out; stale = true; for (let i = 0; i < 3; i++) part(X + rand(-10, 10), Y + rand(-10, 10), rand(-80, 80), rand(-40, 120), rand(0.3, 0.7), rand(1, 2.4), 0xffffff, DUST, 500, 1.5); if (time - scrub > 0.09) { scrub = time; sfx.knock(0.12, 2.2); } }
}
let rubbing = false, rubAt = null, scrub = 0, ready = true, rest = 0, since = 0; const pen = growing(), way = penLine();
const gapTo = (s, x, y) => { let d = 1e9; for (let i = 0; i < s.pts.length; i += 2) d = Math.min(d, Math.hypot(s.pts[i][0] + s.x - x, s.pts[i][1] + s.y - y)); return d - s.R; };
function pick() {
  let b = null, bd = 46 * Math.max(1, near()) * (ptr.fist ? 1.9 : 1); for (let i = strokes.length - 1; i >= 0; i--) { const d = gapTo(strokes[i], ptr.gx, ptr.gy); if (d < bd) { bd = d; b = strokes[i]; } } if (!b) return;
  const set = new Set(strokes.filter((s) => s === b || s.gid === b.gid));
  if (ptr.fist) { const todo = [...set]; while (todo.length) { const s = todo.pop(), [a, c, e, f] = s.box, m = 26; for (const o of strokes) if (!set.has(o)) { const [g, h, k, l] = o.box; if (g + o.x < e + s.x + m && k + o.x > a + s.x - m && h + o.y < f + s.y + m && l + o.y > c + s.y - m && o.pts.some((p, i) => i % 6 === 0 && gapTo(s, p[0] + o.x, p[1] + o.y) < m)) { set.add(o); todo.push(o); } } } }
  for (const s of set) living.delete(s); keep(); held = { set, gx: ptr.gx, gy: ptr.gy, from: new Map([...set].map((s) => [s, [s.x, s.y]])), dx: 0, dy: 0 }; stale = true; sfx.clinkGlass(); buzz(10);
}
function carry(dt) {
  const h = held; h.dx = ptr.gx - h.gx; h.dy = ptr.gy - h.gy;
  if (ptr.grab) return; const v = Math.hypot(ptr.fx, ptr.fy), list = [...h.set]; held = null; list.forEach((s) => { s.x += h.dx; s.y += h.dy; });
  if (v > Math.max(850, stage.W * 2.1)) { strokes = strokes.filter((s) => !h.set.has(s)); flying.push({ list, vx: ptr.fx * 0.9, vy: ptr.fy * 0.9, x: 0, y: 0, t: 0 }); sfx.swish(1); list.forEach((s) => (s.home = h.from.get(s))); } else sfx.knock(0.25, 1.4);
  stale = true; save();
}
let flying = [];
/* ---------- tidy shapes come alive for a moment ---------- */
const living = new Map(), busyNow = (s) => held?.set.has(s) || living.has(s);
// how long, and where the shape is at a moment k (0 to 1): larger, turned, wider than high, higher up
const LIFE = {
  heart: [1.25, (k) => { const b = (a) => { const q = (k - a) / 0.2; return q > 0 && q < 1 ? Math.sin(q * Math.PI) : 0; }; return [1 + 0.2 * b(0.04) + 0.13 * b(0.24) + 0.2 * b(0.54) + 0.13 * b(0.74), 0, 0, 0]; }, [[0.06, () => sfx.thud(0.9)], [0.26, () => sfx.thud(0.6)], [0.56, () => sfx.thud(0.9)], [0.76, () => sfx.thud(0.6)]]],
  star: [1.1, (k) => { const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; return [1 + 0.28 * Math.sin(k * Math.PI), e * Math.PI * 2, 0, 0.12 * Math.sin(k * Math.PI)]; }, [[0.05, () => sfx.star(1)]]],
  flower: [1.2, (k) => { const e = 1 - (1 - k) ** 3; return [1 + 0.3 * Math.sin(Math.min(1, k * 1.25) * Math.PI) * (1 - 0.4 * k), e * Math.PI * 0.4, 0, 0]; }, [[0.05, () => sfx.ting(2)], [0.25, () => sfx.ting(5)]]],
  circle: [1.5, (k) => { const q = [[0, 0.5, 1], [0.5, 0.8, 0.45], [0.8, 1, 0.16]].find((w) => k < w[1]) || [0, 1, 0], u = (k - q[0]) / (q[1] - q[0]), h = 4 * u * (1 - u) * q[2], flat = Math.max(0, 1 - Math.min(u, 1 - u) * 9) * 0.13 * q[2] * (k > 0.02 && k < 0.98 ? 1 : 0); return [1, 0, flat, h * 0.6]; }, [[0.02, () => sfx.boing(0.6)], [0.5, () => sfx.boing(0.45)], [0.8, () => sfx.boing(0.25)]]],
  box: [0.9, (k) => { const w = Math.exp(-k * 3.6) * (1 - k); return [1 + 0.05 * w, Math.sin(k * 24) * 0.16 * w, Math.cos(k * 20) * 0.14 * w, 0]; }, [[0.03, () => sfx.pop(0.8)]]],
};
const kindOf = (form) => LIFE[form === "star5" ? "star" : form] ? (form === "star5" ? "star" : form) : ["square", "triangle", "diamond"].includes(form) ? "box" : null;
function wake(s) { const kind = !sym && kindOf(s.form); if (!kind || living.has(s) || time - (s.woke ?? -9) < 1.2) return; living.set(s, { kind, t: 0, n: 0 }); s.woke = time + LIFE[kind][0]; stale = true; buzz(10); }
function live(dt) {
  if (ptr.on && !ptr.grab && ptr.sign !== "point" && !cur && !melting) for (const s of strokes) { if (!s.form || Math.hypot(ptr.cvx || 0, ptr.cvy || 0) < 60) continue; const [a, b, c, d] = s.box, X = ptr.cx - s.x, Y = ptr.cy - s.y; if (X > a && X < c && Y > b && Y < d) wake(s); }
  for (const [s, l] of living) { l.t += dt / LIFE[l.kind][0]; const steps = LIFE[l.kind][2]; while (l.n < steps.length && l.t > steps[l.n][0]) { steps[l.n++][1](); const [a, b, c, d] = s.box; burst((a + c) / 2 + s.x, (b + d) / 2 + s.y, 9, 300, [s.c0, 0xffffff], { life: 0.7, size: 2.2 }); } if (l.t >= 1 || !strokes.includes(s)) { living.delete(s); stale = true; } }
}
/** Draws a shape that is alive just now: the same line, larger, turned or higher up, around its own middle. */
function paintLiving() {
  for (const [s, l] of living) {
    const B = BRUSH[s.kind], [a, b, c, d] = s.box, cx = (a + c) / 2, cy = (b + d) / 2, [k, rot, flat, up] = LIFE[l.kind][1](Math.min(1, l.t)), h = up * (d - b), low = flat * (d - b) * 0.5; if (B.stamps) { stampLine(s, s.x, s.y - h, 1); continue; }
    const q = Math.cos(rot) * k, w = Math.sin(rot) * k, t = [q * (1 + flat), w * (1 - flat), -w * (1 + flat), q * (1 - flat)], o = { kind: s.kind, c0: s.c0, c1: s.c1, turn: t, x: cx + s.x - t[0] * cx - t[2] * cy, y: cy + s.y - h + low - t[1] * cx - t[3] * cy };
    drawMesh(s.m, { ...o, glowing: false, a: 1, t: s.t }); if (B.shines) shine(() => drawMesh(s.m, { ...o, glowing: true, a: B.shines }), 1.3);
  }
}
let pointing = 0, pointed = -9, haste = 0;
function waving(dt) {                                       // an open hand going left and right quickly, three times
  // A finger that draws quickly looks like an open hand for a moment now and then. Left and right like that, it once wiped the whole picture away. So nobody waves who has pointed just before.
  if (!ptr.on || ptr.grab) { wave = null; return; } if (ptr.sign === "point") { if ((pointing += dt) > 0.1) { wave = null; pointed = time; } return; } pointing = 0; if (cur || time - pointed < 0.6) { wave = null; return; }
  if (!wave) { wave = { x: ptr.cx, dir: 0, far: ptr.cx, n: 0, t: time }; return; }
  const min = stage.W * 0.17; if (time - wave.t > 0.55) { wave.n = 0; wave.far = ptr.cx; wave.t = time; wave.dir = 0; }
  if (!wave.dir) { if (Math.abs(ptr.cx - wave.far) > min) { wave.dir = Math.sign(ptr.cx - wave.far); wave.far = ptr.cx; wave.t = time; } return; }
  if ((ptr.cx - wave.far) * wave.dir > 0) wave.far = ptr.cx; else if (Math.abs(ptr.cx - wave.far) > min) { wave.dir *= -1; wave.far = ptr.cx; wave.n++; wave.t = time; if (wave.n >= 3) { wave = null; clear(); } }
}

/* ---------- one frame ---------- */
export function frame(now, dt) {
  time += dt; quiet += dt; const W = stage.W, H = stage.H; moveParts(dt); if (stage.version !== version) { version = stage.version; stale = true; }
  overT = ui.busy && ptr.tipV < 150 ? overT + dt : 0;
  // after touching a button in the air, the finger has to come to rest first: the way from the button to the paper is not a line
  const points = ptr.on && ptr.sign === "point"; if (!points) { ready = true; rest = 0; since = 0; } else if (ui.busy && !cur) { ready = false; rest = 0; } else if (!ready) { rest = ptr.tipV < 110 * near() ? rest + dt : 0; if (rest > 0.15) { ready = true; since = now - 120; } }
  const draws = points && ready && !held && !melting && (!ui.busy || cur && overT < 0.3); pointT = draws ? pointT + dt : 0; offT = draws ? 0 : offT + dt;
  if (rub) { if (draws && pointT > 0.05) erase(); else { rubAt = null; if (offT > 0.2 && rubbing) { rubbing = false; save(); } } }
  else if (cur) { if (draws) { extend(dt); haste += (ptr.tipV - haste) * Math.min(1, dt * 8); } else if (offT > (ptr.on ? Math.max(haste > 420 * near() ? 0.21 : 0.09, ptr.every * 1.1) : 0.24)) stop(ptr.on); }          // a quick finger is blurred in the camera's picture: its line waits for it a little longer
  else if (draws && pointT > 0.07) start();
  if (held) carry(dt); else if (ptr.down && !cur && !sym && !ui.busy) pick();
  if (melting) melt(dt); waving(dt); live(dt);
  if (stale) bake();
  dim += (DARK[dark] - dim) * Math.min(1, dt * 5); hud.classList.toggle("drawing", !!cur);

  const glowNow = cur && BRUSH[cur.kind].shines, L = glowNow ? lights.concat([[cur.bx, cur.by, 170, cur.kind === "rainbow" ? 0xffffff : cur.c0, 0.6]]) : lights;
  begin(now); room(dim, L); handLight(0.85 - 0.2 * dim);
  if (baked) lay(ink); else for (const s of strokes) if (!busyNow(s)) paintLine(s, false); if (living.size) paintLiving();
  if (cur) { const T = way.tail(cur.bx, cur.by); if (BRUSH[cur.kind].stamps) { const p = cur.pts; cur.pts = p.concat(T); paintLine(cur, false); cur.pts = p; } else { cur.m = pen.mesh(T); paintLine(cur, false); } }
  if (melting && melting.s.m) paintLine(melting.s, false); if (halo?.on) layLight(halo[0], sym ? 0.8 : 1.3);
  if (held) for (const s of held.set) paintLine(s, false, s.x + held.dx, s.y + held.dy);
  for (const f of flying) { f.t += dt; f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; for (const s of f.list) paintLine(s, false, s.x + f.x, s.y + f.y, Math.max(0, 1 - f.t / 0.9)); if (Math.random() < 0.8) { const s = f.list[(Math.random() * f.list.length) | 0], q = s.pts[(Math.random() * s.pts.length) | 0]; part(q[0] + s.x + f.x, q[1] + s.y + f.y, f.vx * 0.3 + rand(-90, 90), f.vy * 0.3 + rand(-90, 90), rand(0.3, 0.8), rand(1.2, 2.8), s.c0, SPARK, 500, 1); } }
  if (flying.length) { flying.forEach((f) => { if (f.t >= 0.9) f.list.forEach((s) => { if (s.home) [s.x, s.y] = s.home; }); }); flying = flying.filter((f) => f.t < 0.9); }
  if (glowNow || held || melting && BRUSH[melting.s.kind].shines) shine(() => { if (glowNow) { paintLine(cur, true); glow(cur.bx, cur.by, 26, cur.c0, 0.9); } if (held) for (const s of held.set) paintLine(s, true, s.x + held.dx, s.y + held.dy, 1.5); if (melting) paintLine(melting.s, true, 0, 0, 1.4); }, sym ? 0.9 : 1.4);
  drawParts(); tip(); end();
}
function tip() {
  if (!ptr.on || held) return; const x = cur ? cur.bx : ptr.x, y = cur ? cur.by : ptr.y;
  if (rub) { glow(ptr.x, ptr.y, 30, 0xffffff, 0.5); draw(pic.dot, ptr.x, ptr.y, 60 * near(), 60 * near(), 0, 0.25); return; }
  if (ptr.sign !== "point" || ui.busy) return; const c = brush === "rainbow" ? 0xffffff : colour, k = cur ? 1.25 : ready ? 0.85 : 0.35 + rest * 3, f = 0.88 + 0.12 * Math.sin(stage.t * 0.045);
  glow(x, y, 26 * k * f, c, 0.8); glow(x, y, 8 * k, 0xffffff, 1);
}

/* ---------- colours and tools ---------- */
const I = { undo: '<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.500h9a5 5 0 010 10h-3"/>', bin: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>', rub: '<path d="M8 19l-4-4 9.500-9.500 6 6L12 19z"/><path d="M9 10l6 6M8 19h12"/>', moon: '<path d="M19 14.500A8 8 0 019.500 5 8 8 0 1019 14.500z"/>', size: "" };
const icon = (k) => `<svg viewBox="0 0 24 24">${I[k]}</svg>`, css = (c) => "#" + c.toString(16).padStart(6, "0");
function buildTray() {
  tray = el("div.tray"); const row = el("div.colours", {}, tray);
  // only a pointing finger presses them in the air: the open hand that rests after a line has pressed the bin before
  COLOURS.forEach((c) => { const b = el("button.dot", { point: true, air: () => { colour = c; rub = false; if (brush === "rainbow" || BRUSH[brush].stamps) brush = "neon"; paintTray(); }, style: `--c:${css(c)}`, label: "Rang" }, row); b.dataset.c = c; });
  const side = el("div.side", {}, tray);
  const b = el("button.round.now", { point: true, air: () => { more.hidden = !more.hidden; rub = false; paintTray(); }, label: "Brush", html: "<i></i>" }, side); b.dataset.t = "brush";
  el("button.round", { point: true, air: () => { rub = !rub; more.hidden = true; paintTray(); }, label: "Mitao", html: icon("rub") }, side).dataset.t = "rub";
  el("button.round", { point: true, air: undo, label: "Wapas", html: icon("undo") }, side).dataset.t = "undo";
  el("button.round", { point: true, hold: 1.1, air: clear, label: "Sab hatao", html: icon("bin") }, side).dataset.t = "bin";
  el("button.round", { point: true, air: () => { dark = (dark + 1) % DARK.length; paintTray(); }, label: "Andhera", html: icon("moon") }, side).dataset.t = "moon";
  more = el("div.brushes", {}, tray); more.hidden = true;
  for (const k in BRUSH) { const e = el("button.brush", { point: true, air: () => { brush = k; rub = false; more.hidden = true; if (BRUSH[k].stamps) want(k); paintTray(); }, label: k, html: `<i></i>` }, more); e.dataset.b = k; link(`ui/brush-${k}.webp`).then((u) => (e.querySelector("i").style.backgroundImage = `url(${u})`)).catch(() => {}); }
  el("button.brush.size", { point: true, air: () => { size = (size + 1) % 3; paintTray(); }, label: "Mota patla", html: "<i></i>" }, more);
  paintTray();
}
function paintTray() {
  if (!tray) return; tray.querySelectorAll(".dot").forEach((b) => b.classList.toggle("on", +b.dataset.c === colour && brush !== "rainbow" && !BRUSH[brush].stamps)); tray.style.setProperty("--now", css(colour));
  tray.querySelector("[data-t=rub]").classList.toggle("on", rub); tray.querySelector("[data-t=undo]").disabled = !past.length; tray.querySelector("[data-t=bin]").disabled = !strokes.length; tray.querySelector("[data-t=moon]").classList.toggle("on", dark === 1);
  { const i = tray.querySelector(".now i"), b = brush; link(`ui/brush-${b}.webp`).then((u) => { if (b === brush) i.style.backgroundImage = `url(${u})`; }).catch(() => {}); } tray.querySelector(".now").classList.toggle("on", !more.hidden); more.querySelectorAll("[data-b]").forEach((b) => b.classList.toggle("on", b.dataset.b === brush)); more.querySelector(".size").dataset.s = size;
}
function want(k) { for (const n of BRUSH[k].stamps) if (!stamps.has(n)) { stamps.set(n, null); picture(`things/${n}.webp`).then((r) => { if (alive) { stamps.set(n, r); stale = true; } else drop(r); }).catch(() => stamps.delete(n)); } }

/* ---------- a drawing is still there the next time ---------- */
const KEY = () => "shahzad.drawing" + (sym ? ".design" : ""); let saveT = 0;
function save() { paintTray(); clearTimeout(saveT); saveT = setTimeout(put, 700); }
function put() { clearTimeout(saveT); try { const d = strokes.map((s) => [s.kind, s.c0, s.c1, +s.R.toFixed(1), s.gid, Math.round(s.s0 || 0), (s.joinA ? 1 : 0) + (s.joinB ? 2 : 0), even(s.pts, 6).flatMap(([x, y]) => [Math.round((x + s.x) * 2), Math.round((y + s.y) * 2)]), s.form || 0]), t = JSON.stringify({ w: stage.W, h: stage.H, d }); if (t.length < 900000) localStorage.setItem(KEY(), t); } catch {} }
function restore() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || "null"); if (!o) return; const k = stage.W / o.w; for (const [kind, c0, c1, R, gid, s0, j, f, form] of o.d) { if (!BRUSH[kind]) continue; const pts = []; for (let i = 0; i < f.length; i += 2) pts.push([(f[i] / 2) * k, (f[i + 1] / 2 - o.h / 2) * k + stage.H / 2]); if (pts.length < 2) continue; add({ id: nextId++, gid, kind, c0, c1, R: R * k, pts, s0, joinA: !!(j & 1), joinB: !!(j & 2), t: 0, form: form || null }); nextId = Math.max(nextId, gid + 1); if (BRUSH[kind].stamps) want(kind); } } catch {}
}
export async function open(o) { ptr.keep = true;
  opt = o; sym = o.sym || 0; alive = true; time = 0; strokes = []; past = []; living.clear(); cur = held = melting = null; flying = []; rub = false; ready = true; dark = sym ? 1 : 0; dim = DARK[dark]; version = -1; stale = true; pointT = offT = 0; clearParts(); openInk(); openShine(); openHandLight();
  if (sym && brush === "neon") colour = COLOURS[4]; buildTray(); restore(); paintTray();
}
export function close() {
  if (cur) stop(false); if (melting) { add(melting.s); melting = null; } put(); alive = false; closeHandLight(); hud.classList.remove("drawing"); all.forEach((s) => dropMesh(s.m)); all.clear(); strokes = []; past = []; living.clear(); flying = []; held = null; pen.drop(); dropSurface(ink); ink = null; halo?.forEach(dropSurface); halo = null; haloKey = ""; stamps.forEach(drop); stamps.clear(); tray = more = null;
}
/** For the tests. */
export const debug = () => ({ strokes: strokes.map((s) => ({ kind: s.kind, n: s.pts.length, box: s.box.map((v, i) => Math.round(v + (i % 2 ? s.y : s.x))), len: Math.round(s.len) })), drawing: !!cur, alive: [...living.values()].map((l) => l.kind), held: !!held, past: past.length, brush, colour, baked });
export const test = { use: (b, c, z) => { if (b) { brush = b; if (BRUSH[b].stamps) want(b); } if (c != null) colour = c; if (z != null) size = z; paintTray(); }, put: (pts, neat = true) => { start(); way.start(pts.map(([x, y]) => [x, y, 0, true])); const k = quality.neat; quality.neat = neat; stop(false); quality.neat = k; }, dark: (d) => { dark = d; } };

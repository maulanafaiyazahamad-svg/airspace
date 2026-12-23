// Phal Kaato: fruit flies up, the hand cuts it in two, and its juice runs into the glass. A full glass is drunk, then more
// fruit comes, a little faster. A hot chilli costs juice. Nobody can lose: fruit that is missed simply falls.
import { stage, begin, end, room, draw, quad, glow, text, drop, pic, region, paint, box } from "../engine/gl.js";
import { ptr } from "../engine/pointer.js";
import { ui } from "../engine/ui.js";
import { quality } from "../engine/quality.js";
import { sheet } from "../engine/assets.js";
import { solids, solidsEnd, solid, turned, spin, aligned } from "../engine/solid.js";
import { burst, part, moveParts, drawParts, clearParts, DUST, DROP } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { FRUIT, NAMES, orchard, fell } from "./fruit.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const CELLS = 26;                                    // layers of juice in the glass
let S = null, O = null, disc = null, streak = null, alive = false, W = 0, H = 0, U = 1, G = 500, time = 0, speed = 1, slow = 0, heat = 0, shakeT = 0;
let fruit = [], halves = [], splats = [], stream = [], slashes = [], queue = [], wait = 0, made = 0, cuts = 0, level = 0, last = "", quiet = 0, num = null, helped = false, hover = null, glass = null;
const blade = { on: false, had: false, x: 0, y: 0, cx: 0, cy: 0, vx: 0, vy: 0, v: 0, lost: 9, path: [], row: 0, rowT: 9, at: [0, 0], swished: 0 };

function layout() {
  W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); const w = 104 * U, old = glass;
  glass = Object.assign(old || { fill: 0, show: 0, c: new Float32Array(CELLS * 3), mode: "fill", t: 0, tilt: 0, vt: 0, hop: 0, vh: 0, straw: 0, sips: 0 }, { x: W / 2, w, h: (w * S.gilas2.h) / S.gilas2.w }); glass.y = H - Math.max(14, H * 0.022) - glass.h;
}
const need = () => 14 + Math.min(level, 6) * 3;                    // how much fruit fills the glass

/* ---------- throwing ---------- */
const dizzy = (k = 1) => [rand(-2.4, 2.4) * k, rand(-2.4, 2.4) * k, rand(-1.4, 1.4) * k];
/** Throw one: from x0 at the bottom, highest point at xa, ya (parts of the screen). */
function toss(n, x0, xa, ya) {
  const f = FRUIT[n], size = f.size * U, y0 = H + size, top = ya * H, vy = Math.sqrt(2 * G * (y0 - top)), R = turned(); spin(R, rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(0.4, 1.4));
  const o = { n, f, x: x0 * W, y: y0, vx: ((xa - x0) * W * G) / vy, vy: -vy, R, w: dizzy(f.long ? 0.8 : 1), size, age: 0 }; fruit.push(o); made++; return o;
}
function wave() {
  const hard = level + Math.min(2, made / 16), list = []; const fresh = () => { let n; do n = pick(NAMES); while (n === last && Math.random() < 0.8); return (last = n); };
  if (made < 3) { queue.push([0, ["tarbooz", "santra", "seb"][made], 0.5 + (made ? rand(-0.22, 0.22) : 0), 0.5 + (made ? rand(-0.2, 0.2) : 0), made ? 0.3 : 0.36]); wait = 2.1; return; }
  const n = 1 + Math.floor(rand(0, Math.min(4.6, 1.5 + hard * 0.55))), kind = n === 1 ? "one" : pick(["fan", "stairs", "row", "cross"]), same = Math.random() < 0.22 ? fresh() : null, flip = Math.random() < 0.5 ? 1 : -1, ya = rand(0.2, 0.36);
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1) - 0.5, name = same || fresh();
    if (kind === "one") { const x = rand(0.15, 0.85); list.push([0, name, x, clamp(0.5 + (0.5 - x) * rand(0, 0.8), 0.2, 0.8), rand(0.18, 0.36)]); }
    else if (kind === "fan") list.push([i * 0.05, name, 0.5 + k * 0.25, 0.5 + k * 0.62, ya + Math.abs(k) * 0.14]);
    else if (kind === "stairs") list.push([i * 0.2, name, 0.5 + k * 0.64 * flip, 0.5 + k * 0.6 * flip, ya + rand(-0.02, 0.05)]);
    else if (kind === "row") list.push([0, name, 0.5 + k * 0.68, 0.5 + k * 0.66, ya + k * 0.16 * flip]);
    else list.push([i * 0.12, name, i % 2 ? 0.1 + 0.05 * i : 0.9 - 0.05 * i, i % 2 ? 0.66 - 0.05 * i : 0.34 + 0.05 * i, ya + i * 0.04]);
  }
  if (cuts > 9 && Math.random() < Math.min(0.42, 0.2 + level * 0.05)) { const x = rand(0.15, 0.85); list.push([rand(0, 0.4), "mirchi", x, clamp(0.5 + (0.5 - x) * rand(0.2, 0.9), 0.15, 0.85), rand(0.2, 0.4)]); }
  queue.push(...list); wait = Math.max(1.15, 2.35 - level * 0.16) + n * 0.14;
}
function storm() { for (let i = 0; i < 12; i++) { const x = rand(0.12, 0.88); queue.push([0.7 + i * 0.2, pick(NAMES), x, clamp(0.5 + (0.5 - x) * rand(-0.2, 1), 0.15, 0.85), rand(0.14, 0.42)]); } wait = 4.6; }

/* ---------- the hand as a knife ---------- */
const T = [0, 0], A = [0, 0];
function tip() {                                     // the end of the hand: the first finger, or between two fingers when it is open
  const p = ptr.pts, a = Math.hypot(p[8][0] - ptr.cx, p[8][1] - ptr.cy) || 1, b = Math.hypot(p[12][0] - ptr.cx, p[12][1] - ptr.cy), k = clamp((b / a - 0.75) / 0.2, 0, 1) * 0.5; T[0] = p[8][0] + (p[12][0] - p[8][0]) * k; T[1] = p[8][1] + (p[12][1] - p[8][1]) * k;
}
const toLine = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
/** The hand moved from (cx cy – x y) to (cx1 cy1 – x1 y1), middle of the palm to fingertip: whatever it passed through is cut. */
function sweep(cx, cy, x, y, cx1, cy1, x1, y1, v, dx, dy) {
  const far = Math.hypot(x1 - x, y1 - y);
  for (const o of fruit) {
    if (o.gone || o.age < 0.08 || v < (o.f.hot ? 420 : o === hover ? 120 : 190) * U) continue;
    const long = o.f.long, r = (long ? 0.3 : 0.9) * o.size + ptr.size * 0.08, n = Math.min(14, Math.ceil(far / (r * 0.6)) + 1); let hit = false;
    for (let i = 0; i <= n && !hit; i++) { const t = i / n, ax = cx + (cx1 - cx) * t, ay = cy + (cy1 - cy) * t, bx = x + (x1 - x) * t, by = y + (y1 - y) * t; if (long) { for (const k of [-0.6, 0, 0.6]) if (toLine(o.x + o.R[0] * k * o.size, o.y - o.R[1] * k * o.size, ax, ay, bx, by) < r) hit = true; } else hit = toLine(o.x, o.y, ax, ay, bx, by) < r; }
    if (hit) cut(o, dx, dy, v);
  }
}
function moveBlade(dt) {
  const b = blade; for (const p of b.path) p[2] += dt; while (b.path.length && b.path[0][2] > 0.17) b.path.shift();
  b.rowT += dt; if (b.row && b.rowT > 0.4) { inARow(b.row); b.row = 0; }
  if (!ptr.on || ui.busy) { if (b.on) { b.on = false; b.lost = 0; b.v = b.vx = b.vy = 0; } b.lost += dt; return; }
  tip(); A[0] = ptr.cx; A[1] = ptr.cy; const mx = T[0] - b.x, my = T[1] - b.y, far = Math.hypot(mx, my);
  if (!b.on) {
    b.on = true;                                     // a hand that was too fast to be seen comes back somewhere else: it cut its way there
    if (b.had && b.lost < 0.4 && far > 80 * U && far < W * 1.2) { const v = far / Math.max(0.05, b.lost); for (let i = 0; i <= 6; i++) b.path.push([b.x + (mx * i) / 6, b.y + (my * i) / 6, 0.07 * (1 - i / 6), 1]); sweep(b.cx, b.cy, b.x, b.y, A[0], A[1], T[0], T[1], v, mx / far, my / far); }
    else b.path.length = 0;
    b.had = true;
  } else if (dt > 0) {
    const k = Math.min(1, dt * 22); b.vx += (mx / dt - b.vx) * k; b.vy += (my / dt - b.vy) * k; b.v = Math.hypot(b.vx, b.vy);
    if (b.v > 1) sweep(b.cx, b.cy, b.x, b.y, A[0], A[1], T[0], T[1], b.v, b.vx / b.v, b.vy / b.v);
    b.path.push([T[0], T[1], 0, clamp((b.v / U - 380) / 700, 0, 1)]); if (b.path.length > 40) b.path.shift();
    if (b.v > 1500 * U && time - b.swished > 0.34) { b.swished = time; sfx.swish(0.45); }
  }
  b.x = T[0]; b.y = T[1]; b.cx = A[0]; b.cy = A[1];
}
const light = (c, k) => { const q = (s) => { const v = (c >> s) & 255; return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)) << s; }; return q(16) | q(8) | q(0); };
function cut(o, dx, dy, v) {
  o.gone = true; const f = o.f, sz = o.size, x = o.x, y = o.y; let nx = dy, ny = dx;                                    // across the cut, y up
  if (f.long) { const l = Math.hypot(o.R[0], o.R[1]) || 1; let ax = o.R[0] / l, ay = o.R[1] / l; if (nx * ax + ny * ay < 0) { nx = -nx; ny = -ny; } const c = nx * ax + ny * ay; if (c < 0.8) { nx = ax * 1.4 + nx; ny = ay * 1.4 + ny; const q = Math.hypot(nx, ny) || 1; nx /= q; ny /= q; } }
  else if (o.R[0] * nx + o.R[1] * ny < 0) { nx = -nx; ny = -ny; }
  const push = Math.min(v, 1500 * U) * 0.13, apart = rand(105, 150) * U, open = rand(2.6, 3.6), roll = rand(-0.9, 0.9);
  for (const s of [-1, 1]) { const R = aligned(o.R, nx, ny); spin(R, -s * ny, s * nx, 0, 0.16); halves.push({ n: o.n, f, side: s, x: x + s * nx * sz * 0.05, y: y - s * ny * sz * 0.05, vx: o.vx * 0.5 + dx * push + s * nx * apart, vy: Math.min(o.vy * 0.5, 60 * U) + dy * push - s * ny * apart - 50 * U, R, w: [-s * ny * open, s * nx * open, roll + s * 0.5], size: sz, age: 0 }); }
  cuts++; blade.at = [x, y]; slashes.push({ x, y, a: Math.atan2(dy, dx), L: sz * 3.1 + Math.min(120, v * 0.03) * U, t: 0 }); buzz(f.hot ? 60 : 14); slow = Math.max(slow, 0.055);
  const c = f.juice, tones = [c, c, light(c, 0.35), light(c, -0.18)], a = Math.atan2(dy, dx);
  burst(x, y, 13, 620 * U, tones, { life: 0.8, size: 4.4 * U, kind: DROP, g: 1100 * U, drag: 1.2, dir: a, spread: 1.3, up: 60 * U }); burst(x, y, 7, 380 * U, tones, { life: 0.7, size: 3.4 * U, kind: DROP, g: 1100 * U, drag: 1.3, dir: a + 3.14, spread: 2.2, up: 90 * U });
  splats.push({ x: x + dx * sz * 0.3, y: y + dy * sz * 0.3, r: sz * rand(1.25, 1.55), k: 1 + ((Math.random() * 4) | 0), rot: a + (Math.random() < 0.5 ? 0 : 3.1416) + rand(-0.25, 0.25), rgb: light(c, -0.04), t: 0, vy: 0 }); if (splats.length > 7) splats.shift();
  if (f.hot) return hot(x, y);
  sfx.chop(1, f.hard); blade.row++; blade.rowT = 0;
  if (o === hover) { hover = null; helped = true; try { localStorage.setItem("shahzad.knows.cut", "1"); } catch {} wait = 1.0; }
  if (time > quiet && (cuts < 30 || Math.random() < 0.4)) quiet = time + say("phal_" + o.n, 0.06) + 0.1;
  if (glass.mode === "fill") { const m = 4 + f.give; for (let i = 0; i < m; i++) stream.push({ x0: x + rand(-0.4, 0.4) * sz, y0: y + rand(-0.4, 0.4) * sz, ax: x + rand(-0.8, 0.8) * sz + dx * 60 * U, ay: y - rand(20, 90) * U, t: -rand(0, 0.12), T: rand(0.42, 0.62), rgb: c, give: (f.give / m) * (CELLS / need()), s: rand(4, 6.5) * U }); }
}
function hot(x, y) {
  heat = 1; shakeT = 0.35; blade.row = 0; hush(); quiet = time + say(Math.random() < 0.6 ? "phal_mirchi1" : "phal_mirchi2", 0.05) + 0.2; sfx.chop(0.8); sfx.sizzle();
  burst(x, y, 16, 260 * U, [0xff5a1c, 0xffa02c], { life: 0.6, size: 3 * U, g: -120 * U });
  if (glass.mode === "fill") { const lose = Math.min(glass.fill, 2.5 * (CELLS / need())); glass.fill -= lose; glass.vt += 9; for (let i = 0; i < 10; i++) part(glass.x + rand(-0.3, 0.3) * glass.w, glass.y + 10 * U, rand(-30, 30) * U, rand(-170, -60) * U, rand(0.7, 1.2), rand(9, 16) * U, 0xffe8de, DUST, -40 * U, 0.8); }
}
/** Several with one swing. */
function inARow(n) {
  if (n < 2 || (n === 2 && (level > 2 || time < quiet))) return; n = Math.min(n, 6); quiet = time + say("phal_saath" + n, 0) + 0.15;
  if (n > 2) { num = { n, x: clamp(blade.at[0], 80 * U, W - 80 * U), y: clamp(blade.at[1], 150 * U, H * 0.6), t: 0 }; sfx.ding(n * 2); slow = Math.max(slow, 0.1); if (glass.mode === "fill") pour(0xffd24a, (n - 2) * (CELLS / need())); }
}

/* ---------- the glass ---------- */
function pour(rgb, k) {
  const g = glass, c = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255]; let l = g.fill; const to = Math.min(CELLS, l + k);
  while (l < to - 1e-6) { const i = Math.min(CELLS - 1, Math.floor(l)), step = Math.min(to, i + 1) - l, was = l - i, q = step / (was + step || 1); for (let j = 0; j < 3; j++) g.c[i * 3 + j] += (c[j] - g.c[i * 3 + j]) * q; l += step; }
  g.fill = to;
}
function moveGlass(dt) {
  const g = glass; g.t += dt; g.show += (g.fill - g.show) * Math.min(1, dt * 9); g.vt += (-g.tilt * 190 - g.vt * 5.5) * dt; g.tilt = clamp(g.tilt + g.vt * dt, -0.3, 0.3); g.vh += 2400 * U * dt; g.hop += g.vh * dt; if (g.hop > 0) { if (g.vh > 220 * U) { sfx.clinkGlass(); g.vt += 3; } g.hop = 0; g.vh = g.vh > 260 * U ? -g.vh * 0.32 : 0; }
  const top = Math.ceil(g.fill), c = g.c, k = Math.min(0.2, dt * 0.12); for (let i = 1; i < top; i++) for (let j = 0; j < 3; j++) { const a = (c[i * 3 + j] - c[i * 3 - 3 + j]) * k; c[i * 3 + j] -= a; c[i * 3 - 3 + j] += a; }
  if (g.mode === "fill") { if (g.fill >= CELLS - 0.01 && g.show > CELLS - 0.6) { g.mode = "full"; g.t = 0; g.vh = -430 * U; queue = []; stream = []; sfx.hitBig(); buzz(40); quiet = time + say("wah" + (1 + ((Math.random() * 5) | 0)), 0.25) + 0.3; const top = g.y + 8 * U; burst(g.x, top, 40, 820 * U, [0xfff0b0, 0xffc04a, 0xffffff], { life: 0.8, size: 2.8 * U, spread: 2.2, dir: -1.57, g: 900 * U, drag: 1.5 }); burst(g.x, top, 16, 560 * U, [0xff9414, 0xff2f3f, 0xffd24a, 0x9bd630], { life: 0.9, size: 4.6 * U, kind: DROP, g: 1300 * U, spread: 1.6, dir: -1.57 }); } }
  else if (g.mode === "full") { g.straw = clamp((g.t - 0.5) / 0.28, 0, 1); if (g.t > 0.78 && !g.sips) { g.sips = 1; sfx.knock(0.4, 1.6); g.vt += 4; } if (g.t > 1.25) { g.mode = "drink"; g.t = 0; } }
  else if (g.mode === "drink") { g.fill = Math.max(0, CELLS * (1 - g.t / 1.7)); if (g.t > g.sips * 0.17 && g.t < 1.6) { g.sips++; sfx.glug(1.25 - g.t * 0.3); g.vt += rand(-2, 2); } if (g.t > 1.7) { sfx.slurp(); quiet = time + say(level % 2 ? "phal_maza2" : "phal_maza1", 0.3) + 0.3; g.mode = "rest"; g.t = 0; } }
  else if (g.mode === "rest") { if (g.t > 0.7) g.straw = clamp(1 - (g.t - 0.7) / 0.25, 0, 1); if (g.t > 1.7) { level++; g.mode = "fill"; g.t = g.sips = 0; g.fill = g.show = 0; G = (500 + 48 * Math.min(level, 8)) * U * (H / (760 * U)); quiet = time + say("phal_toofan", 0) + 0.1; storm(); } }
}
const depth = (z) => (0.07 + (1.212 - z) * 0.987) / 1.32;     // how far down in its picture a height inside the glass is
function drawGlass() {
  const g = glass, w = g.w, h = g.h, y0 = g.y + g.hop, x = g.x, r = S.ras2, d = Math.tan(g.tilt) * w * 0.4;
  draw(S.soft, x, g.y + h - 5 * U, w * 1.7, 30 * U, 0, 0.6, 0);
  if (g.straw > 0) { const sw = w * 0.62, sh = (sw * S.nali.h) / S.nali.w; draw(S.nali, x + w * 0.20, y0 + h * 0.30 - sh * 0.10 - (1 - ease(g.straw)) * H * 0.5, sw, sh, 0, 1); }
  if (g.show > 0.05) {
    const at = (l) => depth(0.13 + (0.95 * l) / CELLS), n = Math.ceil(g.show);
    for (let i = 0; i < n; i++) {
      const v1 = i ? at(i) : 0.945, last = i === n - 1, v0 = at(last ? g.show : i + 1), c = (Math.round(g.c[i * 3]) << 16) | (Math.round(g.c[i * 3 + 1]) << 8) | Math.round(g.c[i * 3 + 2]), e = last ? d : 0;
      quad(r, x - w / 2, y0 + v0 * h + e, x + w / 2, y0 + v0 * h - e, x - w / 2, y0 + v1 * h + 0.6, x + w / 2, y0 + v1 * h + 0.6, 1, c, 0, r.u0, r.v0 + (r.v1 - r.v0) * v0, r.u1, r.v0 + (r.v1 - r.v0) * v1);
    }
    const z = 0.13 + (0.95 * g.show) / CELLS, hw = ((0.309 + 0.0875 * z) / 0.885) * w, i = n - 1, c = light((Math.round(g.c[i * 3]) << 16) | (Math.round(g.c[i * 3 + 1]) << 8) | Math.round(g.c[i * 3 + 2]), 0.28); draw(disc, x, y0 + at(g.show) * h, hw * 2, hw * 0.33, -g.tilt * 0.8, 1, c);
  }
  draw(S.gilas2, x, y0 + h / 2, w, h);
}

/* ---------- everything moves ---------- */
function move(dt) {
  if (glass.mode === "fill" && !hover) { wait -= dt; if (wait <= 0 || (!fruit.length && !queue.length && wait < (level ? 1.3 : 1.7) && made > 2)) wave(); }
  for (let i = queue.length - 1; i >= 0; i--) { const q = queue[i]; q[0] -= dt; if (q[0] <= 0) { queue.splice(i, 1); const o = toss(q[1], q[2], q[3], q[4]); if (!helped && made === 1) hover = o; sfx.swish(0.22); } }
  for (let i = fruit.length - 1; i >= 0; i--) {
    const o = fruit[i]; if (o.gone) { fruit.splice(i, 1); continue; } o.age += dt;
    if (o === hover && o.vy > -90 * U) { o.vx *= 0.9; o.vy = Math.sin(time * 2.2) * 9 * U; o.y += o.vy * dt; } else { o.vy += G * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
    if (o.x < o.size * 0.6 && o.vx < 0) o.vx *= -0.6; else if (o.x > W - o.size * 0.6 && o.vx > 0) o.vx *= -0.6;
    spin(o.R, o.w[0], o.w[1], o.w[2], dt); if (o.f.hot && Math.random() < dt * 26) part(o.x + rand(-0.6, 0.6) * o.size, o.y + rand(-0.2, 0.2) * o.size, rand(-20, 20) * U, rand(-70, -20) * U, 0.5, rand(3, 6) * U, pick([0xff6a2a, 0xffb04a]), DUST, -60 * U, 1);
    if (o.y > H + o.size * 1.4 && o.vy > 0) fruit.splice(i, 1);
  }
  for (let i = halves.length - 1; i >= 0; i--) { const o = halves[i], k = Math.exp(-dt * 1.15); o.age += dt; o.vy += G * 1.35 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.w[0] *= k; o.w[1] *= k; spin(o.R, o.w[0], o.w[1], o.w[2], dt); if (o.y > H + o.size * 1.5) halves.splice(i, 1); }
  for (let i = splats.length - 1; i >= 0; i--) { const s = splats[i]; s.t += dt; s.vy = Math.min(46 * U, s.vy + 40 * U * dt); s.y += s.vy * dt; if (s.t > 1.5) splats.splice(i, 1); }
  for (let i = stream.length - 1; i >= 0; i--) { const s = stream[i]; s.t += dt / s.T; if (s.t >= 1) { stream.splice(i, 1); if (glass.mode === "fill") { pour(s.rgb, s.give); glass.vt += rand(-0.7, 0.7); sfx.drip(glass.fill / CELLS); } } }
  moveGlass(dt); moveParts(dt);
}

/* ---------- drawing ---------- */
function drawBlade() {
  const P = blade.path, n = P.length; if (n < 3) return;
  for (const [wide, rgb, a] of [[26, 0x9fd8ff, 0.5], [11, 0xffffff, 1]]) {
    let lx = 0, ly = 0, rx = 0, ry = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1, life = 1 - p[2] / 0.17, w = (wide * U * 0.5 * life * (i === n - 1 ? 0 : i === n - 2 ? 0.7 : 1)) * (0.3 + 0.7 * p[3]), X0 = p[0] - (dy / L) * w, Y0 = p[1] + (dx / L) * w, X1 = p[0] + (dy / L) * w, Y1 = p[1] - (dx / L) * w;
      if (i && p[3] > 0.01) quad(streak, lx, ly, X0, Y0, rx, ry, X1, Y1, a * p[3] * Math.min(1, life * 1.6), rgb, 1); lx = X0; ly = Y0; rx = X1; ry = Y1;
    }
  }
}
const lights = [];
export function frame(now, real) {
  real = Math.min(real, 0.05); time += real; begin(now); if (!S || !O) { end(); return; }
  moveBlade(real); slow = Math.max(0, slow - real); speed += ((slow > 0 ? 0.22 : 1) - speed) * Math.min(1, real * 30); const dt = real * speed; move(dt); heat = Math.max(0, heat - real * 1.1); shakeT = Math.max(0, shakeT - real);
  lights.length = 0; lights.push([W * 0.2, H * 0.05, H * 0.5, 0xfff0d0, 0.5], [glass.x, glass.y + glass.h * 0.4, 150 * U, 0xffd9a0, 0.42]); if (heat > 0) lights.push([W / 2, H / 2, H * 0.6, 0xff3010, heat * 0.95]); room(0.4 + heat * 0.12, lights);
  for (const s of splats) { const k = Math.min(1, s.t / 0.09), e = 0.55 + 0.45 * (1 - (1 - k) ** 3) + 0.05 * Math.min(1, s.t), r = S["chheenta" + s.k]; draw(r, s.x, s.y, s.r * 2.5 * e, (s.r * 1.75 * e * r.h) / r.w, s.rot, 0.86 * clamp((1.5 - s.t) * 1.5, 0, 1), s.rgb); }
  solids(O.set);
  for (const o of halves) solid(O.things[o.n], o.side, o.x, o.y, o.size, o.R, o.f.gloss, 1, o.age < 0.09 ? [1, 1, 0.94, 0.55 * (1 - o.age / 0.09)] : null);
  for (const o of fruit) if (!o.gone) solid(O.things[o.n], 0, o.x, o.y, o.size, o.R, o.f.gloss, 1);
  solidsEnd();
  for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.t += real / 0.17; if (s.t >= 1) { slashes.splice(i, 1); continue; } const L = s.L * (0.6 + 0.4 * Math.min(1, s.t * 4)), w = 13 * U * (1 - s.t); draw(pic.dot, s.x, s.y, L, w * 2.6, s.a, 0.8 * (1 - s.t), 0xffffff, 1); draw(pic.dot, s.x, s.y, L * 0.9, w, s.a, 1, 0xffffff, 1); }
  for (const s of stream) if (s.t > 0) { const q = (t) => { const u = 1 - t, X = glass.x + (s.x0 - glass.x) * 0.06, Y = glass.y + 26 * U; return [u * u * s.x0 + 2 * u * t * s.ax + t * t * X, u * u * s.y0 + 2 * u * t * s.ay + t * t * Y]; }, e = s.t * s.t * 0.6 + s.t * 0.4; for (let j = 2; j >= 0; j--) { const [x, y] = q(Math.max(0, e - j * 0.035)), r = s.s * (1 - j * 0.24); draw(disc, x, y, r * 2, r * 2, 0, 1, s.rgb); if (!j) draw(pic.dot, x - r * 0.3, y - r * 0.35, r * 0.9, r * 0.9, 0, 0.7, 0xffffff, 1); } }
  drawParts(); drawGlass(); drawBlade();
  if (heat > 0) box(0, 0, W, H, heat * 0.13, 0xff2200);
  if (ptr.on && blade.v < 400 * U && !ui.busy) glow(blade.x, blade.y, 15 * U, 0xffffff, 0.45);
  if (num) { num.t += real; const t = num.t, k = 1 - Math.exp(-t * 11) * Math.cos(t * 17), a = clamp((1.1 - t) * 4, 0, 1), r = text(String(num.n), 132, { fill: "#fffaf0", shadow: "rgba(60,20,0,.85)" }); if (a <= 0) num = null; else { glow(num.x, num.y, 115 * U * k, 0xff9a1c, 0.55 * a); draw(r, num.x, num.y - t * 26 * U, r.w * U * k, r.h * U * k, 0, a); } }
  if (hover && hover.vy > -90 * U) teach(real);
  end();
}
/** The very first fruit waits in the air while a hand shows how to cut it. */
let taught = 0;
function teach(dt) {
  if (ptr.on && blade.v > 300 * U) taught = 0; taught += dt; const t = (taught % 2.1) / 0.95; if (t > 1.5) return; const e = ease(t), a = clamp(t * 5, 0, 1) * clamp((1.45 - t) * 4, 0, 1), L = 135 * U, x = (k) => hover.x - L + 2 * L * k, y = (k) => hover.y + L * 0.75 - 1.5 * L * k;
  for (let i = 0; i < 9; i++) { const k0 = ease(t - 0.03 * i), k1 = ease(t - 0.03 * (i + 1)), w = (9 - i) * 1.5 * U; if (k0 > k1) quad(streak, x(k1), y(k1) - w, x(k0), y(k0) - w, x(k1), y(k1) + w, x(k0), y(k0) + w, a * 0.75 * (1 - i / 9), 0xffffff, 1); }
  demoPoint(x(e), y(e), a);
}

/* ---------- screen ---------- */
export async function open() {
  alive = true; time = heat = slow = shakeT = 0; speed = 1; fruit = []; halves = []; splats = []; stream = []; slashes = []; queue = []; wait = 0.5; made = cuts = level = 0; quiet = 0; num = hover = glass = null; taught = 0; clearParts(); Object.assign(blade, { on: false, had: false, lost: 9, path: [], row: 0, rowT: 9, v: 0, vx: 0, vy: 0 });
  helped = false; try { helped = localStorage.getItem("shahzad.knows.cut") === "1"; } catch {} if (!helped) loadPoint(); loadVoice("phal"); loadVoice("wah");
  const [s, o] = await Promise.all([sheet("khel/phal"), orchard(() => alive)]); if (!alive || !o) { drop(s.all); fell(o); return; }
  S = s; O = o; disc = region(paint(96, 96, (c) => { const g = c.createRadialGradient(48, 48, 0, 48, 48, 46); g.addColorStop(0, "#fff"); g.addColorStop(0.8, "#f4f4f4"); g.addColorStop(1, "#d8d8d8"); c.fillStyle = g; c.beginPath(); c.arc(48, 48, 46, 0, 7); c.fill(); }), { mip: true }); streak = region(paint(8, 32, (c) => { for (let i = 0; i < 32; i++) { const q = 1 - Math.abs((i + 0.5) / 16 - 1); c.fillStyle = `rgba(255,255,255,${q ** 1.4})`; c.fillRect(0, i, 8, 1); } })); layout(); G = 500 * U * (H / (760 * U));
}
export function close() { alive = false; hush(); clearParts(); if (S) { drop(S.all); drop(disc); drop(streak); S = null; } fell(O); O = null; dropDemo(); fruit = []; halves = []; splats = []; stream = []; slashes = []; queue = []; glass = hover = num = null; }
export function resize() { if (S) layout(); }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!O, fruit: fruit.map((o) => [o.n, Math.round(o.x), Math.round(o.y), Math.round(o.size)]), halves: halves.length, cuts, level, juice: glass ? +(glass.fill / CELLS).toFixed(3) : 0, mode: glass?.mode, hover: !!hover && hover.vy > -90 * U, blade: [Math.round(blade.x), Math.round(blade.y), Math.round(blade.v)], made });
export const test = {
  /** One fruit that stands still at x, y */
  put(n, x, y) { const o = toss(n, 0.5, 0.5, 0.4); Object.assign(o, { x, y, vx: 0, vy: 0, age: 1 }); return o; },
  quiet() { wait = 1e9; fruit = []; queue = []; hover = null; helped = true; }, still(on = true) { G = on ? 0 : 500 * U; }, fill(k) { while (glass.fill < CELLS * k - 0.01) pour(FRUIT[pick(NAMES)].juice, 1.6); }, wave: () => { made = Math.max(made, 3); wave(); }, get glass() { return glass; },
};

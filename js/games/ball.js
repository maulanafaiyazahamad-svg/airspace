// Ball Uchhalo: keep the ball in the air with the hand, the voice counts. The balloon gets bigger with every touch and bursts
// at ten, the next ball falls out of it. Every ten brings another ball, after the last kind two fly at once. A ball that
// falls bounces and hops up again by itself: the count starts anew, nothing else is lost.
import { stage, begin, end, room, draw, quad, glow, shade, line, drop, pic, region, paint, part as cut } from "../engine/gl.js";
import { ptr } from "../engine/pointer.js";
import { quality } from "../engine/quality.js";
import { solids, solidsEnd, solid, turned, spin } from "../engine/solid.js";
import { burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush, canSay } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { BALLS, KINDS, loadBalls, dropBalls } from "./balls.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const DYES = [0xff2338, 0x2a8bff, 0xffb400, 0x22c65b, 0xff4fa8, 0x9b4dff], PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], KEY = "shahzad.best.ball", KNOWS = "shahzad.knows.ball";
let O = null, digits = null, crown = null, ring = null, alive = false, W = 0, H = 0, U = 1, G = 1250, floor = 0, time = 0, real = 0;
let balls = [], rings = [], count = 0, best = 0, kind = 0, pace = 1, slow = 0, pop = 0, fallen = null, medal = null, waiting = true, idle = 0, shows = false, later = [], drops = 0, hops = 0, record = 0, newBest = false;
const was = { on: false, lost: 9, p: Array.from({ length: 6 }, () => [0, 0]) };

function layout() { const w0 = W, h0 = H; W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); G = 1250 * U * (H / (760 * U)); floor = H - Math.max(16, H * 0.03); for (const o of balls) { if (w0) { o.x *= W / w0; o.y *= H / h0; } o.size = o.f.size * U; } }

/* ---------- a ball ---------- */
function make(n, x, y, vx = 0, vy = 0) {
  const f = BALLS[n], o = { n, f, x, y, vx, vy, size: f.size * U, grow: 1, swell: 1, R: turned(), w: [rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1, 1)], tilt: 0, vt: 0, sq: 0, vs: 0, dx: 0, dy: 1, cool: 0, low: 0, out: false, dye: n === "gubbara" ? DYES[(Math.random() * DYES.length) | 0] : 0xffffff, string: null, path: [] };
  if (n !== "gubbara") spin(o.R, rand(-1, 1), rand(-1, 1), rand(-1, 1), 1.5); return o;
}
const radius = (o) => o.size * o.swell;
/** How fast it must start to rise by h, and how long it is on its way up and down again. Air slows the light ones. */
function arc(h, g, k) {
  if (k < 0.01) { const v = Math.sqrt(2 * g * h); return [v, (2 * v) / g]; }
  let a = 0, b = 30 * Math.sqrt(g * h); for (let i = 0; i < 30; i++) { const v = (a + b) / 2; if (v / k - (g / (k * k)) * Math.log(1 + (k * v) / g) < h) a = v; else b = v; } const up = Math.log(1 + (k * a) / g) / k; let c = 0, d = 12; for (let i = 0; i < 26; i++) { const t = (c + d) / 2; if ((g / k) * t - (g / (k * k)) * (1 - Math.exp(-k * t)) < h) c = t; else d = t; } return [a, up + c];
}
function squash(o, dx, dy, k) { const l = Math.hypot(dx, dy) || 1; o.dx = dx / l; o.dy = dy / l; o.sq = -k; o.vs = 0; }
/** The hand touches it at px, py while moving with hx, hy. */
function touch(o, px, py, hx, hy) {
  const f = o.f, r = radius(o), power = clamp(Math.hypot(hx, hy) / (1100 * U), 0, 1), first = waiting; waiting = false; idle = hops = 0; o.cool = 0.24; o.low = 0;
  if (first) { try { localStorage.setItem(KNOWS, "1"); } catch {} shows = false; }
  count++; pop = 1; const ten = count % 10 === 0, bang = ten && o.n === "gubbara", off = ten && !bang;
  const top = off ? -0.5 * H : mix(0.33, 0.14, power) * H, rise = off ? o.y - top : clamp(o.y - top, 0.14 * H, Math.max(0.15 * H, o.y - r * 0.4)), g = f.g * G, [v, T] = arc(rise, g, f.air);
  const side = clamp((o.x - px) / r, -1, 1), stray = rand(-1, 1) * (30 + 100 * Math.min(1, count / 40)) * U, to = clamp(mix(o.x + side * 60 * U + hx * 0.2 + stray, W / 2, 0.22), 0.18 * W, 0.82 * W), k = f.air; o.vy = -v; o.vx = off ? (W / 2 - o.x) * 0.5 : k > 0.01 ? ((to - o.x) * k) / (1 - Math.exp(-k * T)) : (to - o.x) / T; o.out = off;
  o.w = [-v / r * 0.3 - rand(0, 1.5), (o.vx / r) * 0.8 + rand(-0.8, 0.8), -side * 5]; o.vt += side * 5; const nx = o.x - px, ny = o.y - py; squash(o, nx, ny, o.n === "gubbara" ? 0.1 + 0.08 * power : 0.12 + 0.16 * power);
  const l = Math.hypot(nx, ny) || 1, X = o.x - (nx / l) * r * 0.9, Y = o.y - (ny / l) * r * 0.9; rings.push({ x: X, y: Y, r: r * (0.7 + 0.5 * power), t: 0 }); if (rings.length > 5) rings.shift();
  burst(X, Y, 5 + 6 * power, (240 + 260 * power) * U, [0xffffff, 0xffe9b0], { life: 0.38, size: 2.1 * U, g: 500 * U }); sfx.tap(o.n, 0.6 + 0.4 * power); buzz(12);
  if (o.n === "gubbara") { o.grow = 1 + 0.05 * (count % 10); if (count % 10 > 6) sfx.squeak(); }
  if (canSay("n" + count)) say("n" + count, 0.05); else if (!ten) sfx.ding(count % 10);
  if (count > best) { if (record > 4 && !newBest && !ten) { newBest = true; sfx.ding(9); burst(W / 2, H * 0.4, 18, 420 * U, [0xffd24a, 0xfff0b0], { life: 0.8, size: 2.6 * U }); } best = count; }
  if (ten) tenth(o, bang);
}
/** Every tenth: another ball. */
function tenth(o, bang) {
  pace = Math.min(1.55, pace * 1.06); drops = 0; const next = KINDS[(kind + 1) % KINDS.length], two = kind + 1 >= KINDS.length; buzz(40);
  if (bang) { slow = 0.12; sfx.burstPop(); const r = radius(o); burst(o.x, o.y, 26, 900 * U, [o.dye, o.dye, 0xffffff], { life: 0.9, size: 7 * U, kind: SHRED, g: 900 * U, drag: 2.4 }); burst(o.x, o.y, 44, 760 * U, PARTY, { life: 1.6, size: 4.6 * U, kind: SHRED, g: 420 * U, drag: 2.6, up: 160 * U }); burst(o.x, o.y, 22, 900 * U, [0xffffff, 0xfff0b0], { life: 0.4, size: 2.6 * U }); rings.push({ x: o.x, y: o.y, r: r * 2.4, t: 0 }); change(o, next, o.x, o.y, 0, -430 * U); }
  else { sfx.swish(0.8); burst(o.x, o.y, 26, 620 * U, PARTY, { life: 1.3, size: 4.2 * U, kind: SHRED, g: 420 * U, drag: 2.4, up: 120 * U }); o.next = next; }
  kind++; if (two && balls.length < 2) { later.push([1.5, "ball_do"]); const b = make(next === "gubbara" ? "beach" : "gubbara", W * 0.3, -90 * U, 0, 0); balls.push(b); }
}
function change(o, n, x, y, vx, vy) { const b = make(n, x, y, vx, vy); Object.assign(o, b, { cool: 0.3 }); later.push([0.7, "ball_" + n]); }
/** It touched the floor. */
function fall(o) {
  if (!count) return; const good = count > record && count > 4; if (!good) fallen = { n: count, t: 0, x: W / 2, y: H * 0.4, vy: -260 * U, a: rand(-0.5, 0.5) }; record = Math.max(record, best);
  if (good) { try { localStorage.setItem(KEY, String(best)); } catch {} later.push([0.15, "ball_naya"]); sfx.hitBig(); burst(W / 2, H * 0.34, 60, 700 * U, PARTY, { life: 1.8, size: 4.6 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 220 * U }); medal = { n: best, t: 0, gold: true }; }
  else { sfx.thud(0.5); if (count > 3) later.push([0.2, Math.random() < 0.5 ? "ball_phir" : "ball_gir"]); if (best > 4) medal = { n: best, t: 0, gold: false }; }
  if (count < 5) { if (++drops > 1) pace = Math.max(0.68, pace * 0.9); } else drops = 0; count = 0; newBest = false; pop = 0;
  if (balls.length > 1) { const gone = balls.find((b) => b !== o) || balls[1]; gone.leaving = true; balls = [o, gone]; }
}

/* ---------- the hand ---------- */
const now = Array.from({ length: 6 }, () => [0, 0]);
function near(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [ax + dx * t, ay + dy * t]; }
/** Everything the hand passed through since the last frame. */
function hands(dt) {
  if (!ptr.on) { if (was.on) { was.on = false; was.lost = 0; } was.lost += dt; return; }
  const P = ptr.pts, q = now; q[0][0] = ptr.cx; q[0][1] = ptr.cy; [4, 8, 12, 16, 20].forEach((i, k) => { q[k + 1][0] = P[i][0]; q[k + 1][1] = P[i][1]; });
  const back = !was.on && was.lost < 0.4 && Math.hypot(q[0][0] - was.p[0][0], q[0][1] - was.p[0][1]) < W; if (!was.on && !back) for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; }
  const span = back ? Math.max(0.05, was.lost) : dt || 0.016, far = Math.max(Math.hypot(q[0][0] - was.p[0][0], q[0][1] - was.p[0][1]), Math.hypot(q[2][0] - was.p[2][0], q[2][1] - was.p[2][1]));
  for (const o of balls) {
    if (o.cool > 0 || o.out || o.leaving || (o.vy < -170 * U && !waiting)) continue; const r = radius(o), steps = Math.min(12, Math.ceil(far / (r * 0.5)) + 1); let done = false;
    for (let s = back || steps > 1 ? 0 : 1; s <= steps && !done; s++) {
      const t = s / steps, X = (i) => mix(was.p[i][0], q[i][0], t), Y = (i) => mix(was.p[i][1], q[i][1], t), cx = X(0), cy = Y(0);
      for (let i = 0; i < 6 && !done; i++) { const [px, py] = i ? near(o.x, o.y, cx, cy, X(i), Y(i)) : [cx, cy], fat = ptr.size * (i ? 0.1 : 0.42); if (Math.hypot(o.x - px, o.y - py) < r + fat) { done = true; touch(o, px, py, back ? (q[0][0] - was.p[0][0]) / span : ptr.cvx, back ? (q[0][1] - was.p[0][1]) / span : ptr.cvy); } }
    }
  }
  for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; } was.on = true;
}

/* ---------- everything moves ---------- */
function moveBall(o, dt) {
  const f = o.f, r = radius(o), g = f.g * G; o.cool -= dt; o.swell += (o.grow - o.swell) * Math.min(1, dt * 9);
  if (waiting && o === balls[0]) { o.y += (H * 0.42 + Math.sin(time * 1.9) * 9 * U - o.y) * Math.min(1, dt * 3); o.x += (W / 2 - o.x) * Math.min(1, dt * 3); o.vy = 0; }
  else {
    const k = Math.exp(-f.air * dt); o.vy = o.vy * k + g * dt; o.vx *= k; o.x += o.vx * dt; o.y += o.vy * dt;
    if (!o.leaving) { if (o.x < r && o.vx < 0) { o.vx *= -0.8; o.x = r; squash(o, 1, 0, 0.12); sfx.tap(o.n, 0.35); } else if (o.x > W - r && o.vx > 0) { o.vx *= -0.8; o.x = W - r; squash(o, 1, 0, 0.12); sfx.tap(o.n, 0.35); } }
    if (o.out && o.y < -r * 1.6) { change(o, o.next || o.n, clamp(o.x, W * 0.3, W * 0.7), -80 * U, 0, 0); o.y = -radius(o) * 1.4; }
    const deep = o.n === "gubbara" ? r * 1.36 : r;
    if (o.y > floor - deep && o.vy > 0) {
      o.y = floor - deep; const v = o.vy; if (!o.low && !o.leaving) { fall(o); if (o.n === "gubbara" && o.grow > 1.02) sfx.phuss(); o.grow = 1; } o.low = Math.max(o.low, 0.001);
      if (v > 60 * U) { o.vy = -v * f.jump; o.vx *= 0.86; squash(o, 0, 1, clamp(v / (1500 * U), 0.05, 0.3)); sfx.tap(o.n, clamp(v / (900 * U), 0.15, 0.8)); o.w[0] = -v / r * 0.25; o.w[2] = (-o.vx / r) * 0.9; } else { o.vy = 0; o.vx *= 1 - dt * 1.5; }
    }
    if (o.low) { o.low += dt; if (o.low > 2.1 && !o.leaving) { const [v, T] = arc(o.y - H * 0.36, g, f.air); o.vy = -v; o.vx = ((W / 2 - o.x) / T) * 1.6; o.low = 0; o.w = [-3, rand(-1, 1), rand(-1, 1)]; squash(o, 0, 1, 0.2); if (++hops > 3) { waiting = true; hops = 0; idle = 0; } else sfx.tap(o.n, 0.4); } }
  }
  if (o.n === "gubbara") { o.vt += (-o.tilt * 26 - o.vt * 2.6 + o.vx * 0.012) * dt; o.tilt = clamp(o.tilt + o.vt * dt, -0.7, 0.7); const c = Math.cos(o.tilt), s = Math.sin(o.tilt); o.R = turned([c, s, 0], [-s, c, 0]); spin(o.R, 0.2, 0, 0, 1); sway(o, dt); } else spin(o.R, o.w[0], o.w[1], o.w[2], dt);
  const soft = o.n === "gubbara" ? 0.5 : 1; o.vs += (-o.sq * 1500 * soft - o.vs * 15) * dt; o.sq = clamp(o.sq + o.vs * dt, -0.36, 0.3);
  const p = o.path; for (const q of p) q[2] += dt; while (p.length && p[0][2] > 0.16) p.shift(); if (Math.hypot(o.vx, o.vy) > 420 * U) p.push([o.x, o.y, 0]); if (p.length > 14) p.shift();
}
/** The thread under the balloon. */
const L = 13;
function sway(o, dt) {
  const r = radius(o), R = o.R, k = 1.34 * r, ax = o.x - R[6] * k, ay = o.y + R[7] * k; let s = o.string; if (!s) s = o.string = Array.from({ length: 8 }, (_, i) => [ax, ay + i * L * U, ax, ay + i * L * U]);
  for (let i = 1; i < 8; i++) { const p = s[i], vx = (p[0] - p[2]) * 0.965, vy = (p[1] - p[3]) * 0.965; p[2] = p[0]; p[3] = p[1]; p[0] += vx + Math.sin(time * 2.1 + i) * 0.05 * U; p[1] += vy + 900 * U * dt * dt; }
  s[0][0] = ax; s[0][1] = ay; for (let n = 0; n < 3; n++) for (let i = 1; i < 8; i++) { const a = s[i - 1], b = s[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (d - L * U) / d; if (i === 1) { b[0] -= dx * e; b[1] -= dy * e; } else { a[0] += dx * e * 0.5; a[1] += dy * e * 0.5; b[0] -= dx * e * 0.5; b[1] -= dy * e * 0.5; } if (b[1] > floor) b[1] = floor; }
  for (let i = 2; i < 8; i++) { const a = s[i - 2], b = s[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (1.7 * L * U - d) / d; if (e > 0) { b[0] += dx * e * 0.35; b[1] += dy * e * 0.35; } }      // it does not fold sharply
}

/* ---------- drawing ---------- */
const M = new Float32Array(9);
function squeezed(o) { if (Math.abs(o.sq) < 0.004) return o.R; const s = 1 + o.sq, p = 1 / Math.sqrt(s), x = o.dx, y = -o.dy; for (let i = 0; i < 9; i += 3) { const d = (o.R[i] * x + o.R[i + 1] * y) * (s - p); M[i] = o.R[i] * p + x * d; M[i + 1] = o.R[i + 1] * p + y * d; M[i + 2] = o.R[i + 2] * p; } return M; }
function number(n, x, y, size, a, rot = 0, rgb = 0xffffff) {
  const s = String(n), z = size / digits.h; let w = 0; for (const c of s) w += digits.d[c].adv; let px = -w / 2; const c = Math.cos(rot), q = Math.sin(rot);
  for (const ch of s) { const d = digits.d[ch], m = (px + d.adv / 2) * z; draw(d.r, x + m * c, y + m * q, d.r.w * z, d.r.h * z, rot, a, rgb); px += d.adv; }
}
const lights = [];
export function frame(t, dt) {
  real = Math.min(dt, 0.05); time += real; begin(t); if (!O) { end(); return; }
  hands(real); slow = Math.max(0, slow - real); const d = real * (slow > 0 ? 0.3 : 1) * (waiting ? 1 : pace) * (balls.length > 1 ? 0.86 : 1); for (let left = d; left > 0; left -= 0.02) for (const o of balls) moveBall(o, Math.min(0.02, left)); balls = balls.filter((o) => !(o.leaving && o.low > 1.2)); moveParts(real);
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { say(later[i][1]); later.splice(i, 1); }
  const b = balls[0]; lights.length = 0; lights.push([W * 0.25, H * 0.06, H * 0.5, 0xfff0d6, 0.45], [b.x, b.y, 190 * U, 0xffffff, 0.24]); room(0.46, lights);
  // the count, big and quiet behind the ball
  pop = Math.max(0, pop - real * 3.2); if (count) { const k = (count > 99 ? 0.74 : 1) * (1 + 0.35 * Math.sin(Math.min(1, 1 - pop) * 3.1416) * pop); number(count, W / 2, H * 0.4, 230 * U * k, 0.34 + 0.5 * pop); if (newBest) draw(crown, W / 2, H * 0.4 - 128 * U, 92 * U, (92 * U * crown.h) / crown.w, Math.sin(time * 3) * 0.05); }
  if (fallen) { const f = fallen; f.t += real; f.vy += 1500 * U * real; f.y += f.vy * real; number(f.n, f.x, f.y, 230 * U, clamp(0.8 - f.t * 0.7, 0, 1), f.a * f.t * 1.6); if (f.t > 1.1) fallen = null; }
  if (medal && !count) { const m = medal; m.t += real; const k = 1 - Math.exp(-m.t * 9) * Math.cos(m.t * 13), a = clamp((2.6 - m.t) * 3, 0, 1); if (a <= 0) medal = null; else { const y = H * 0.36; if (m.gold) glow(W / 2, y, 190 * U * k, 0xffb21c, 0.5 * a); draw(crown, W / 2, y - 62 * U, 104 * U * k, (104 * U * k * crown.h) / crown.w, 0, a); number(m.n, W / 2, y + 34 * U, 116 * U * k, a, 0, 0xffe08a); } } else if (count) medal = null;
  for (const o of balls) { const h = clamp((floor - o.y) / H, 0, 1), r = radius(o); shade(o.x, floor + 2 * U, r * (1.5 - 0.5 * h), r * (0.24 - 0.06 * h), 0.62 * (1 - h) ** 1.3 + 0.1); }
  for (const o of balls) trail(o);
  for (const o of balls) if (o.string) thread(o.string);
  solids(O.set); for (const o of balls) { const far = 1 - 0.1 * clamp((floor - o.y) / H, 0, 1); solid(O.things[o.n], 0, o.x, o.y, radius(o) * far, squeezed(o), o.f.gloss, 1, null, o.dye, o.f.lamp); } solidsEnd();
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.28; if (q.t >= 1) { rings.splice(i, 1); continue; } const s = q.r * (0.5 + 1.1 * (1 - (1 - q.t) ** 2)); draw(ring, q.x, q.y, s * 2, s * 2, 0, 0.75 * (1 - q.t), 0xffffff, 1); }
  drawParts(); idle += real; if (waiting && (shows || idle > 5)) teach(); end();
}
function thread(s) { let x = s[0][0], y = s[0][1]; for (let i = 1; i < 8; i++) { const a = s[i], b = s[Math.min(7, i + 1)], ex = i < 7 ? (a[0] + b[0]) / 2 : a[0], ey = i < 7 ? (a[1] + b[1]) / 2 : a[1], x0 = x, y0 = y; for (let k = 1; k <= 3; k++) { const t = k / 3, u = 1 - t, nx = u * u * x0 + 2 * u * t * a[0] + t * t * ex, ny = u * u * y0 + 2 * u * t * a[1] + t * t * ey; line(x, y, nx, ny, 1.7 * U, 0.85, 0xf4efe4); x = nx; y = ny; } } }
const TRAIL = { gubbara: 0, beach: 0xffffff, football: 0xffffff, basket: 0xffa04a, tennis: 0xe6ff6a, leather: 0xff7a6a };
function trail(o) {
  const P = o.path, n = P.length; if (n < 3 || !TRAIL[o.n]) return; let lx = 0, ly = 0, rx = 0, ry = 0;
  for (let i = 0; i < n; i++) { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = i / (n - 1), w = radius(o) * 0.82 * k, x0 = p[0] - (dy / l) * w, y0 = p[1] + (dx / l) * w, x1 = p[0] + (dy / l) * w, y1 = p[1] - (dx / l) * w; if (i) quad(pic.white, lx, ly, x0, y0, rx, ry, x1, y1, 0.2 * k * k, TRAIL[o.n], 1); lx = x0; ly = y0; rx = x1; ry = y1; }
}
/** Shows without words what to do: a finger comes from below and taps the ball. */
let taught = 0;
function teach() {
  const o = balls[0], r = radius(o) * 1.36, c = 1.9, was = taught % c; taught += real; const t = taught % c, y0 = o.y + r + 150 * U, y1 = o.y + r - 6 * U, k = t < 0.62 ? ease(t / 0.62) : 1 - ease((t - 0.72) / 0.6), a = clamp(t * 5, 0, 1) * clamp((c - 0.35 - t) * 5, 0, 1);
  if (was < 0.6 && t >= 0.6) { squash(o, 0, 1, 0.16); o.y -= 5 * U; } demoPoint(o.x + 4 * U, mix(y0, y1, k), a);
}

/* ---------- screen ---------- */
function pictures() {
  const px = 200, k = Math.min(2, (devicePixelRatio || 1)) * (quality.level < 2 ? 0.6 : 1), m = document.createElement("canvas").getContext("2d"), font = `700 ${px * k}px Baloo, Geist, sans-serif`; m.font = font; const wide = [...Array(10)].map((_, i) => m.measureText(String(i)).width), pad = 14 * k, cw = Math.ceil(Math.max(...wide) + pad * 2), ch = Math.ceil(px * k * 0.86);
  const s = region(paint(cw * 5, ch * 2, (c) => { c.font = font; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 9 * k; for (let i = 0; i < 10; i++) c.fillText(String(i), (i % 5) * cw + cw / 2, ((i / 5) | 0) * ch + ch * 0.8); }), { mip: true });
  digits = { all: s, h: ch, d: {} }; for (let i = 0; i < 10; i++) digits.d[i] = { r: cut(s, (i % 5) * cw, ((i / 5) | 0) * ch, cw, ch), adv: wide[i] - 2 * k };
  crown = region(paint(192, 132, (c) => { const g = c.createLinearGradient(0, 10, 0, 124); g.addColorStop(0, "#fff3b8"); g.addColorStop(0.35, "#ffd24a"); g.addColorStop(0.75, "#f09a12"); g.addColorStop(1, "#b86a06"); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 7; c.fillStyle = g; c.beginPath(); c.moveTo(26, 118); c.lineTo(14, 44); c.quadraticCurveTo(40, 74, 58, 66); c.quadraticCurveTo(80, 52, 96, 18); c.quadraticCurveTo(112, 52, 134, 66); c.quadraticCurveTo(152, 74, 178, 44); c.lineTo(166, 118); c.quadraticCurveTo(96, 130, 26, 118); c.fill(); c.shadowBlur = 0; for (const [x, y, r] of [[14, 38, 9], [96, 14, 11], [178, 38, 9]]) { const q = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r); q.addColorStop(0, "#fffbe0"); q.addColorStop(0.5, "#ffcf3e"); q.addColorStop(1, "#c27808"); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = "rgba(120,60,0,.35)"; c.beginPath(); c.moveTo(27, 104); c.quadraticCurveTo(96, 116, 165, 104); c.lineTo(166, 109); c.quadraticCurveTo(96, 121, 26, 109); c.fill(); for (const [x, y, r, h] of [[96, 88, 10, "#e8233c"], [58, 90, 7, "#1f86ff"], [134, 90, 7, "#1f86ff"]]) { const q = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0.5, x, y, r); q.addColorStop(0, "#fff"); q.addColorStop(0.35, h); q.addColorStop(1, "#22060a"); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }), { mip: true });
  ring = region(paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 40, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.72, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), { mip: true });
}
export async function open() {
  alive = true; time = count = kind = drops = hops = pop = idle = taught = slow = 0; pace = 1; rings = []; later = []; fallen = medal = null; newBest = false; waiting = true; was.on = false; was.lost = 9; clearParts(); balls = []; best = record = 0; shows = true;
  try { best = record = +localStorage.getItem(KEY) || 0; shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadPoint(); loadVoice("gino"); loadVoice("ball"); loadVoice("wah");
  const o = await loadBalls(() => alive); if (!alive || !o) { dropBalls(o); return; } O = o; W = 0; layout(); pictures(); balls = [make("gubbara", W / 2, -90 * U)];
}
export function close() { alive = false; hush(); clearParts(); if (best > 4) try { localStorage.setItem(KEY, String(best)); } catch {} dropBalls(O); O = null; for (const r of [digits?.all, crown, ring]) drop(r); digits = crown = ring = null; dropDemo(); balls = []; rings = []; later = []; }
export function resize() { if (O) layout(); }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!O, balls: balls.map((o) => [o.n, Math.round(o.x), Math.round(o.y), Math.round(radius(o)), Math.round(o.vy), !!o.low]), count, best, kind, waiting, pace: +pace.toFixed(2) });
export const test = {
  put(x, y, vx = 0, vy = 0, n = null) { waiting = false; const o = balls[0]; if (n) Object.assign(o, make(n, x, y)); Object.assign(o, { x, y, vx, vy, cool: 0, low: 0, out: false }); return o; },
  count(n) { count = n; waiting = false; kind = Math.floor(n / 10); const k = KINDS[kind % KINDS.length], o = balls[0]; if (o.n !== k) Object.assign(o, make(k, o.x, o.y)); if (k === "gubbara") o.grow = 1 + 0.05 * (n % 10); }, get balls() { return balls; },
};

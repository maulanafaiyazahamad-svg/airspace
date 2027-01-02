// Ball Uchhalo: keep the ball in the air with the hand, the voice counts. Every level brings its own ball, or two or three at
// once, and asks for so many touches. Gold stars float in the air: the ball that hits one brings the player three steps further.
// Every fifth level clay money boxes hang from the ceiling: the ball breaks them, and the coins rain down.
// A ball that falls hops up again by itself, but only three may fall. With the last touch the balloon bursts, any other ball flies off.
import { stage, begin, end, room, draw, quad, cord, glow, shade, drop, pic, region, paint } from "../engine/gl.js";
import { openScore, closeScore, number } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { picture } from "../engine/assets.js";
import { ptr } from "../engine/pointer.js";
import { openHandLight, closeHandLight, handLight } from "../engine/handlight.js";
import { solids, solidsEnd, solid, turned, spin } from "../engine/solid.js";
import { burst, moveParts, drawParts, clearParts, SHRED, RAG, DUST } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush, canSay } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { BALLS, KINDS, loadBalls, dropBalls } from "./balls.js";
import { loadModel, dropModel, closeModels, models, facing, about, after, rotate } from "../engine/model.js";
import { read } from "../engine/progress.js";
import { DYES, sway, thread, squeezed } from "./balloon.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], KNOWS = "shahzad.knows.ball";
let O = null, ring = null, alive = false, W = 0, H = 0, U = 1, G = 1250, floor = 0, time = 0, real = 0;
let balls = [], rings = [], count = 0, pace = 1, slow = 0, pop = 0, waiting = true, idle = 0, shows = false, later = [], hops = 0, job = null, gem = null, gemT = 4, gold = null, M = null, asked = null, pots = [], bits = [], owed = 0, calm = 0;
const was = { on: false, lost: 9, p: Array.from({ length: 6 }, () => [0, 0]) };

function layout() { const w0 = W, h0 = H; W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); G = 1250 * U * (H / (760 * U)); floor = H - Math.max(16, H * 0.03); for (const o of balls) { if (w0) { o.x *= W / w0; o.y *= H / h0; } o.size = o.f.size * U; } }

/* ---------- the levels ---------- */
// balls: which ones fly. n: so many touches for three stars. gems: gold stars in the air. pots: so many money boxes to break instead, hard: how many of them need two hits
const FIRST = [{ balls: ["gubbara"], n: 12 }, { balls: ["beach"], n: 14 }, { balls: ["gubbara"], n: 18, gems: 1 }, { balls: ["football"], n: 17, gems: 1 }, { balls: ["beach"], pots: 8 }, { balls: ["basket"], n: 20, gems: 1 }, { balls: ["tennis"], n: 18, gems: 1 }, { balls: ["beach", "football"], n: 26, gems: 1 }, { balls: ["gubbara", "beach", "gubbara"], n: 34, gems: 1 }, { balls: ["football"], pots: 11, hard: 0.3 }];
/** The same number is always the same level. */
function plan(n) {
  let l = FIRST[n - 1]; const k = Math.min(1, (n - 1) / 30); if (!l) { const d = (m) => ((n * 7919 + m * 104729) % 1009) / 1009, one = () => KINDS[1 + Math.floor(d(1) * (KINDS.length - 1))], light = ["gubbara", "beach"]; l = n % 5 === 0 ? { balls: [["basket", "tennis", "football", "leather"][(n / 5) % 4]], pots: Math.round(10 + 6 * k), hard: 0.3 + 0.35 * k } : n % 10 === 9 ? { balls: ["gubbara", light[n % 2], one()], n: 30 + 10 * k } : n % 5 === 3 ? { balls: [light[(n >> 1) % 2], one()], n: 26 + 14 * k } : { balls: [one()], n: 20 + 16 * k }; if (!l.pots) l.gems = 1; } if (l.pots) l = { ...l, n: l.pots };
  const m = Math.round(l.n); return { gems: 0, ...l, n: m, marks: [Math.round(m * 0.35), Math.round(m * 0.68), m], pace: 0.96 + 0.42 * k, stray: 60 + 215 * Math.min(1, (n - 1) / 11) };
}
const lv = levels("ball", { name: "Ball Uchhalo", begin: setUp });
function setUp(n) {
  job = plan(n); count = pop = hops = idle = slow = 0; pots = []; bits = []; calm = 0; owed = job.pots || 0; if (job.pots || plan(n + 1).pots) boxes(); pace = job.pace; waiting = true; gem = null; gemT = rand(2.5, 4); later = [[1.4, "ball_" + job.balls[0]]]; balls = [make(job.balls[0], W / 2, -120 * U)]; rings = []; was.on = false; was.lost = 9;
  lv.earn(job.marks); const R = turned(), kind = job.balls[0]; lv.lives(3, (x, y, s, on, dt) => { spin(R, 0.2, 0.6, 0, dt / 3); solids(O.set); solid(O.things[kind], 0, x, y, s * 0.47, R, BALLS[kind].gloss, on ? 1 : 0.28, on ? null : [0.05, 0.06, 0.1, 0.75], kind === "gubbara" ? 0xff3148 : 0xffffff, BALLS[kind].lamp); solidsEnd(); });
}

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
  const on = lv.playing; if (on && !job.pots) { count++; pop = 1; lv.add(1); if (count === 1) for (let i = 1; i < job.balls.length; i++) later.push([1.1 + 1.6 * (i - 1), job.balls[i], i]); } const done = on && !lv.playing, bang = done && o.n === "gubbara", off = !lv.playing && !bang;
  const goal = !off && nearest(o, px, hx), top = off ? -0.5 * H : goal ? clamp(goal.y - 14 * U, 0.1 * H, o.y - 0.16 * H) : mix(0.33, 0.14, power) * H, rise = off ? o.y - top : clamp(o.y - top, 0.14 * H, Math.max(0.15 * H, o.y - r * 0.4)), g = f.g * G, [v, T] = arc(rise, g, f.air);
  const side = clamp((o.x - px) / r, -1, 1), stray = rand(-1, 1) * job.stray * (0.6 + 0.4 * Math.min(1, count / job.n)) * U, to = clamp(mix(o.x + side * 60 * U + hx * 0.2 + stray * (goal ? 0.35 : 1), goal ? goal.x : W / 2, goal ? 0.72 : 0.22), 0.16 * W, 0.84 * W), k = f.air; o.vy = -v; o.vx = off ? (W / 2 - o.x) * 0.5 : k > 0.01 ? ((to - o.x) * k) / (1 - Math.exp(-k * T)) : (to - o.x) / T; o.out = off;
  o.w = [-v / r * 0.3 - rand(0, 1.5), (o.vx / r) * 0.8 + rand(-0.8, 0.8), -side * 5]; o.vt += side * 5; const nx = o.x - px, ny = o.y - py; squash(o, nx, ny, o.n === "gubbara" ? 0.1 + 0.08 * power : 0.12 + 0.16 * power);
  const l = Math.hypot(nx, ny) || 1, X = o.x - (nx / l) * r * 0.9, Y = o.y - (ny / l) * r * 0.9; rings.push({ x: X, y: Y, r: r * (0.7 + 0.5 * power), t: 0 }); if (rings.length > 5) rings.shift();
  burst(X, Y, 5 + 6 * power, (240 + 260 * power) * U, [0xffffff, 0xffe9b0], { life: 0.38, size: 2.1 * U, g: 500 * U }); sfx.tap(o.n, 0.6 + 0.4 * power); buzz(12);
  if (o.n === "gubbara" && !bang) { o.grow = 1 + 0.5 * Math.min(1, count / job.n) ** 1.5; if (count > job.n * 0.7) sfx.squeak(); }
  if (on && !done && !job.pots) { if (canSay("n" + count)) say("n" + count, 0.05); else sfx.ding(count % 10); }
  if (done) finale(o);
}
/** The last touch: the balloon bursts, any other ball flies off through the ceiling. */
function finale(o) {
  const r = radius(o); for (const b of balls) if (b !== o && !b.out) b.leaving = true; if (o.n !== "gubbara") { if (!o.out) { o.out = true; o.vy = -arc(o.y + 0.5 * H, o.f.g * G, o.f.air)[0]; } sfx.swish(0.8); return; }
  slow = 0.12; sfx.burstPop(); burst(o.x, o.y, 26, 900 * U, o.dye, { life: 0.9, size: 9 * U, kind: RAG, g: 900 * U, drag: 2.4 }); burst(o.x, o.y, 44, 760 * U, PARTY, { life: 1.6, size: 4.6 * U, kind: SHRED, g: 420 * U, drag: 2.6, up: 160 * U }); burst(o.x, o.y, 22, 900 * U, [0xffffff, 0xfff0b0], { life: 0.4, size: 2.6 * U }); rings.push({ x: o.x, y: o.y, r: r * 2.4, t: 0 }); o.gone = true;
}
/** It touched the floor. */
function fall(o) {
  if (waiting || !lv.playing) return; if (!ptr.on && was.lost > 1.2) { hops = 9; return; } sfx.thud(0.6); buzz(45); burst(o.x, floor, 14, 300 * U, [0xd8c8a8, 0xb9a78a], { life: 0.6, size: 6 * U, kind: DUST, dir: -1.57, spread: 2.6, g: -30 * U }); if (lv.hurt()) later.push([0.2, Math.random() < 0.5 ? "ball_phir" : "ball_gir"]); else { for (const b of balls) b.leaving = true; lv.done(1); }
}
/** A gold star floats in the air. The ball that hits it brings three steps. */
function moveGem(dt) {
  if (!job.gems || !lv.ready) { if (gem && !lv.playing) gem = null; return; } if (!gem) { if (waiting || !ptr.on || (gemT -= dt) > 0) return; gem = { x: rand(0.18, 0.82) * W, y: rand(0.24, 0.46) * H, t: 0 }; sfx.glint(0.9); return; }
  gem.t += dt; if (gem.t > 9) { gem = null; gemT = rand(3, 6); return; } const y = gem.y + Math.sin(gem.t * 2) * 8 * U; for (const o of balls) if (!o.leaving && !o.out && Math.hypot(o.x - gem.x, o.y - y) < radius(o) + 27 * U) { sfx.star(1); sfx.glint(1); buzz(30); burst(gem.x, y, 32, 620 * U, [0xffd24a, 0xfff4c8, 0xffffff], { life: 0.8, size: 3 * U, g: 420 * U }); rings.push({ x: gem.x, y, r: 60 * U, t: 0 }); gem = null; gemT = rand(4, 7); count += 3; pop = 1; lv.add(3); if (!lv.playing) finale(o); return; }
}
function drawGem() { if (!gem) return; const t = gem.t, k = (1 - Math.exp(-t * 9) * Math.cos(t * 12)) * clamp((9 - t) * 2.5, 0, 1), y = gem.y + Math.sin(t * 2) * 8 * U, s = 58 * U * k, turn = Math.cos(t * 2.6); glow(gem.x, y, 62 * U * k, 0xffb21c, 0.6); draw(gold, gem.x, y, s * (0.22 + 0.78 * Math.abs(turn)), s, 0.08 * Math.sin(t * 2.6)); if (Math.abs(turn) > 0.96) glow(gem.x - 9 * U, y - 11 * U, 15 * U, 0xffffff, 0.9); }

/* ---------- the money boxes ---------- */
const CLAY = [0xd8242c, 0x1457c8, 0x0f8a4a, 0xe8920c].map((paint) => ({ paint })), BOX = 50, SLOTS = [0.5, 0.21, 0.79];
/** The model comes when the first level with money boxes is near, not for somebody who begins. */
function boxes() { return (asked ||= loadModel("todo").then((m) => { if (alive) M = m; else dropModel(m); }, () => { asked = null; })); }
/** Where a hit ball wants to go: to the money box that lies most in the direction of the touch. */
function nearest(o, px, hx) { let best = null, d = 1e9; for (const p of pots) if (!p.off && p.t > 0.5) { const e = Math.abs(p.x - clamp(o.x + (o.x - px) * 1.6 + hx * 0.2, 0.1 * W, 0.9 * W)); if (e < d) { d = e; best = p; } } return best; }
function movePots(dt) {
  if (!job.pots) return;
  calm -= dt; if (M && lv.ready && lv.playing && owed > 0 && calm < 0 && pots.length < Math.min(3, 2 + (job.n > 9)) && !pots.some((p) => p.t < 0.5)) { const at = SLOTS.filter((x) => !pots.some((p) => p.slot === x)), slot = at[job.n === owed ? 0 : (Math.random() * at.length) | 0]; owed--; pots.push({ slot, ax: slot * W, len: rand(0.25, 0.37) * H, t: 0, a: rand(-0.16, 0.16), va: 0, hp: Math.random() < (job.hard || 0) ? 2 : 1, dye: CLAY[(Math.random() * CLAY.length) | 0], yaw: rand(-0.5, 0.5), vy: 0, turn: rand(0, 6), x: slot * W, y: -99 }); sfx.swish(0.35); }
  for (const p of pots) { p.t += dt; const down = 1 - Math.exp(-p.t * 5) * Math.cos(p.t * 7); p.va += (-p.a * 15 - p.va * 0.55) * dt; if (Math.abs(p.a) < 0.05 && Math.abs(p.va) < 0.12) p.va += rand(-0.5, 0.5) * dt; p.a += p.va * dt; p.vy += -p.vy * 1.2 * dt; p.yaw += p.vy * dt; p.x = p.ax + Math.sin(p.a) * p.len; p.y = mix(-0.12 * H, Math.cos(p.a) * p.len, down); }
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i], k = Math.exp(-dt * 0.5); b.t += dt; b.v[1] += 1700 * U * dt; for (let c = 0; c < 3; c++) b.v[c] *= k; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt; b.Q = after(about(b.a[0], b.a[1], b.a[2], b.w * dt), b.Q);
    if (b.y > floor && b.v[1] > 0 && !b.still) { if (b.hop++ > 1 || b.v[1] < 120 * U) { b.still = true; } b.v[1] *= b.coin ? -0.42 : -0.24; b.v[0] *= 0.7; b.y = floor; b.w *= 0.6; if (b.coin && b.hop < 2) sfx.ting((Math.random() * 4) | 0, 0.5); } if (b.still) { b.v[0] = b.v[1] = b.v[2] = b.w = 0; } if (b.coin && b.t > 0.25 && ptr.on && Math.hypot(b.x - ptr.cx, b.y - ptr.cy) < ptr.size * 0.55) { b.t = 9; sfx.ting((Math.random() * 4) | 0); burst(b.x, b.y, 7, 220 * U, [0xffe08a, 0xffffff], { life: 0.4, size: 2.2 * U }); } if (b.t > 2.6) bits.splice(i, 1);
  }
}
/** The ball o flies against a money box. */
function knock(o) {
  if (o.leaving || o.out || waiting) return; const r = radius(o);
  for (const p of pots) { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1, R = r + BOX * U * 0.94; if (d > R || p.t < 0.4) continue; const nx = dx / d, ny = dy / d, v = -(o.vx * nx + o.vy * ny); o.x = p.x + nx * R; o.y = p.y + ny * R; if (v < 40 * U) continue;
    const hit = v > 150 * U; if (hit) p.hp--; p.va += clamp((-nx * v) / (p.len * 1.1), -3.4, 3.4); p.vy += rand(-5, 5); squash(o, nx, ny, 0.16); o.cool = Math.min(o.cool, 0.05); if (p.hp <= 0) { smash(p, o, nx, ny); o.vx += nx * v * 0.7; o.vy += ny * v * 0.9; } else { o.vx += nx * v * 1.6; o.vy += ny * v * 1.6; sfx.tap("leather", 0.7); if (hit) { p.split = true; sfx.crack(0.8, 1.25); burst(p.x + nx * 30 * U, p.y + ny * 30 * U, 12, 300 * U, [0xc87a4c, 0xa85f36], { life: 0.6, size: 3 * U, kind: DUST, g: 700 * U }); } } break; }
}
function smash(p, o, nx, ny) {
  p.off = true; calm = 0.9; const k = BOX * U * SIZE, Q = pose(p); slow = 0.1; buzz(45); sfx.crack(1.1, 0.95); sfx.shatter(0.5); for (let i = 0; i < 5; i++) later.push([0.06 + i * 0.08, "", 0, () => sfx.ting(i % 4)]);
  for (let i = 0; i < 11; i++) { const m = M.parts["gullak" + i].mid, c = rotate(Q, m).map((v) => v * k), l = Math.hypot(...c) || 1, s = rand(150, 420) * U; bits.push({ part: "gullak" + i, m, dye: p.dye, x: p.x + c[0], y: p.y - c[1], z: c[2], v: [(c[0] / l) * s - nx * 120 * U, (-c[1] / l) * s - rand(40, 200) * U, (c[2] / l) * s * 0.7], Q, a: [rand(-1, 1), rand(-1, 1), rand(-1, 1)], w: rand(3, 11), size: k, t: 0, hop: 0 }); }
  for (let i = 0; i < 12; i++) bits.push({ coin: true, part: "sikka", m: [0, 0, 0], x: p.x + rand(-20, 20) * U, y: p.y + rand(-16, 16) * U, z: rand(-14, 20) * U, v: [rand(-260, 260) * U, -rand(120, 620) * U, rand(-60, 160) * U], Q: facing(rand(0, 6), rand(0, 3)), a: [rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)], w: rand(9, 20), size: k * 1.15, t: 0, hop: 0 });
  burst(p.x, p.y, 20, 520 * U, [0xc87a4c, 0xa85f36, 0xe0a070], { life: 0.8, size: 3.6 * U, kind: DUST, g: 800 * U }); burst(p.x, p.y, 16, 620 * U, [0xffe08a, 0xffc83c], { life: 0.7, size: 2.2 * U, up: 120 * U }); rings.push({ x: p.x, y: p.y, r: 70 * U, t: 0 });
  if (!lv.playing) return; count++; pop = 1; lv.add(1); if (canSay("n" + count)) say("n" + count, 0.05); else sfx.ding(count % 10); if (!lv.playing) finale(o);
}
const SIZE = 0.86, pose = (p) => facing(p.yaw + 0.3 * Math.sin(time * 0.7 + p.turn), 0.1, -p.a * 0.8);
function drawPots() {
  if (!M || !pots.length && !bits.length) return; const k = BOX * U * SIZE, list = [];
  for (const p of pots) if (!p.off) { const top = [p.x - Math.sin(p.a) * BOX * U * 0.9, p.y - Math.cos(p.a) * BOX * U * 0.9]; cord(p.ax, -12 * U, top[0], top[1], 3.4 * U, 1, 0x8a6a42); cord(p.ax - 0.8 * U, -12 * U, top[0] - 0.8 * U, top[1], 1.2 * U, 0.7, 0xd9bd8c);
    const Q = pose(p); if (!p.split) { list.push({ m: M, part: "gullak", x: p.x, y: p.y, z: 0, size: k, Q, dye: p.dye }); continue; }
    for (let i = 0; i < 11; i++) { const part = "gullak" + i, m = M.parts[part].mid, R = after(Q, about(m[1] + 0.2, m[2] - 0.1, m[0], i % 2 ? 0.05 : -0.05)), far = rotate(Q, m.map((c) => c * 1.07)), own = rotate(R, m); list.push({ m: M, part, x: p.x + (far[0] - own[0]) * k, y: p.y - (far[1] - own[1]) * k, z: (far[2] - own[2]) * k, size: k, Q: R, dye: p.dye }); } }
  for (const b of bits) { const q = rotate(b.Q, b.m); list.push({ m: M, part: b.part, x: b.x - q[0] * b.size, y: b.y + q[1] * b.size, z: b.z - q[2] * b.size, size: b.size, Q: b.Q, dye: b.dye, far: true, alpha: clamp((2.6 - b.t) * 3, 0, 1) }); }
  if (list.length) models(list, performance.now());
}

/* ---------- the hand ---------- */
const now = Array.from({ length: 6 }, () => [0, 0]);
function near(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [ax + dx * t, ay + dy * t]; }
/** Everything the hand passed through since the last frame. */
function hands(dt) {
  if (!ptr.on || !lv.ready && lv.playing) { if (was.on) { was.on = false; was.lost = 0; } was.lost += dt; return; }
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
  if (waiting && o === balls[0]) { if (!lv.ready) return; o.y += (H * 0.42 + Math.sin(time * 1.9) * 9 * U - o.y) * Math.min(1, dt * 3); o.x += (W / 2 - o.x) * Math.min(1, dt * 3); o.vy = 0; }
  else {
    const k = Math.exp(-f.air * dt); o.vy = o.vy * k + g * dt; o.vx *= k; o.x += o.vx * dt; o.y += o.vy * dt;
    if (!o.leaving) { if (o.x < r && o.vx < 0) { o.vx *= -0.8; o.x = r; squash(o, 1, 0, 0.12); sfx.tap(o.n, 0.35); } else if (o.x > W - r && o.vx > 0) { o.vx *= -0.8; o.x = W - r; squash(o, 1, 0, 0.12); sfx.tap(o.n, 0.35); } }
    if (o.out && o.y < -r * 1.6) { o.gone = true; return; } if (pots.length) { knock(o); pots = pots.filter((p) => !p.off); }
    const deep = o.n === "gubbara" ? r * 1.36 : r;
    if (o.y > floor - deep && o.vy > 0) {
      o.y = floor - deep; const v = o.vy; if (!o.low && !o.leaving) { fall(o); if (o.n === "gubbara" && o.grow > 1.02) sfx.phuss(); o.grow = 1; } o.low = Math.max(o.low, 0.001);
      if (v > 60 * U) { o.vy = -v * f.jump; o.vx *= 0.86; squash(o, 0, 1, clamp(v / (1500 * U), 0.05, 0.3)); sfx.tap(o.n, clamp(v / (900 * U), 0.15, 0.8)); o.w[0] = -v / r * 0.25; o.w[2] = (-o.vx / r) * 0.9; } else { o.vy = 0; o.vx *= 1 - dt * 1.5; }
    }
    if (o.low) { o.low += dt; if (o.low > 2.1 && !o.leaving) { const [v, T] = arc(o.y - H * 0.36, g, f.air); o.vy = -v; o.vx = ((W / 2 - o.x) / T) * 1.6; o.low = 0; o.w = [-3, rand(-1, 1), rand(-1, 1)]; squash(o, 0, 1, 0.2); if (++hops > 3) { waiting = true; hops = 0; idle = 0; } else sfx.tap(o.n, 0.4); } }
  }
  if (o.n === "gubbara") { o.vt += (-o.tilt * 26 - o.vt * 2.6 + o.vx * 0.012) * dt; o.tilt = clamp(o.tilt + o.vt * dt, -0.7, 0.7); const c = Math.cos(o.tilt), s = Math.sin(o.tilt); o.R = turned([c, s, 0], [-s, c, 0]); spin(o.R, 0.2, 0, 0, 1); sway(o, r, U, time, dt, floor); } else spin(o.R, o.w[0], o.w[1], o.w[2], dt);
  const soft = o.n === "gubbara" ? 0.5 : 1; o.vs += (-o.sq * 1500 * soft - o.vs * 15) * dt; o.sq = clamp(o.sq + o.vs * dt, -0.36, 0.3);
  const p = o.path; for (const q of p) q[2] += dt; while (p.length && p[0][2] > 0.16) p.shift(); if (Math.hypot(o.vx, o.vy) > 420 * U) p.push([o.x, o.y, 0]); if (p.length > 14) p.shift();
}

/* ---------- drawing ---------- */
const lights = [];
export function frame(t, dt) {
  real = Math.min(dt, 0.05); time += real; begin(t); if (!O) { end(); return; }
  if (!lv.paused) hands(real); slow = Math.max(0, slow - real); const d = lv.paused ? 0 : real * (slow > 0 ? 0.3 : 1) * (waiting ? 1 : pace) * (balls.length > 1 ? 0.86 : 1); for (let left = d; left > 0; left -= 0.02) for (const o of balls) moveBall(o, Math.min(0.02, left)); balls = balls.filter((o) => !o.gone && !(o.leaving && o.low > 1.2)); moveParts(real);
  movePots(d); moveGem(d); for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= lv.paused ? 0 : real) <= 0) { const [, id, more, f] = later[i]; later.splice(i, 1); if (f) f(); else if (!more) say(id); else if (lv.playing) { balls.push(make(id, W * (more % 2 ? 0.28 : 0.72), -90 * U)); if (more === 1) say("ball_do"); } }
  const b = balls[0] || { x: W / 2, y: H * 0.4 }; lights.length = 0; lights.push([W * 0.25, H * 0.06, H * 0.5, 0xfff0d6, 0.45], [b.x, b.y, 190 * U, 0xffffff, 0.24]); room(0.46, lights); handLight();
  // the count, big and quiet behind the ball
  pop = Math.max(0, pop - real * 3.2); if (count) { const k = (count > 99 ? 0.74 : 1) * (1 + 0.35 * Math.sin(Math.min(1, 1 - pop) * 3.1416) * pop); number(count, W / 2, H * 0.42, 230 * U * k, (0.34 + 0.5 * pop) * (lv.playing ? 1 : 0.4)); } drawGem(); drawPots();
  for (const o of balls) { const h = clamp((floor - o.y) / H, 0, 1), r = radius(o); shade(o.x, floor + 2 * U, r * (1.5 - 0.5 * h), r * (0.24 - 0.06 * h), 0.62 * (1 - h) ** 1.3 + 0.1); }
  for (const o of balls) trail(o);
  for (const o of balls) if (o.string) thread(o.string, U);
  solids(O.set); for (const o of balls) { const far = 1 - 0.1 * clamp((floor - o.y) / H, 0, 1); solid(O.things[o.n], 0, o.x, o.y, radius(o) * far, squeezed(o), o.f.gloss, 1, null, o.dye, o.f.lamp); } solidsEnd();
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.28; if (q.t >= 1) { rings.splice(i, 1); continue; } const s = q.r * (0.5 + 1.1 * (1 - (1 - q.t) ** 2)); draw(ring, q.x, q.y, s * 2, s * 2, 0, 0.75 * (1 - q.t), 0xffffff, 1); }
  drawParts(); if (lv.ready) idle += real; if (waiting && balls[0] && lv.ready && (shows || idle > 5)) teach(); lv.frame(real); end();
}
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
  ring = region(paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 40, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.72, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), { mip: true });
}
export async function open() {
  alive = true; time = count = hops = pop = idle = taught = slow = 0; pace = 1; rings = []; later = []; gem = null; waiting = true; was.on = false; was.lost = 9; clearParts(); balls = []; shows = true;
  try { shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadPoint(); openHandLight(); loadVoice("gino"); loadVoice("ball"); loadVoice("wah");
  const at = read("ball").at, [o, g] = await Promise.all([loadBalls(() => alive), picture("level/star.webp"), plan(at).pots || plan(at + 1).pots ? boxes() : 0]); if (!alive || !o) { dropBalls(o); drop(g); return; } O = o; gold = g; W = 0; layout(); openScore(); pictures(); await lv.open();
}
export function close() { alive = false; if (M) { dropModel(M); closeModels(); } M = asked = null; pots = []; bits = []; closeHandLight(); lv.close(); hush(); clearParts(); dropBalls(O); O = null; drop(ring); drop(gold); ring = gold = null; closeScore(); dropDemo(); balls = []; rings = []; later = []; gem = null; }
export function resize() { if (O) { layout(); lv.resize(); } }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!O, balls: balls.map((o) => [o.n, Math.round(o.x), Math.round(o.y), Math.round(radius(o)), Math.round(o.vy), !!o.low]), count, waiting, pace: +pace.toFixed(2), gem: gem && [Math.round(gem.x), Math.round(gem.y)], pots: pots.map((p) => [Math.round(p.x), Math.round(p.y), p.hp]), lv: lv.debug() });
export const test = {
  put(x, y, vx = 0, vy = 0, n = null) { waiting = false; const o = balls[0]; if (n) Object.assign(o, make(n, x, y)); Object.assign(o, { x, y, vx, vy, cool: 0, low: 0, out: false }); return o; },
lv, plan, get pots() { return pots; }, gem(x, y) { gem = { x, y, t: 0.5 }; }, get balls() { return balls; },
};

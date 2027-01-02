// Phal Kaato: every level orders a juice, so many of this fruit and so many of that. Fruit flies up, the hand cuts it in two, and
// the juice of what was ordered runs into the glass. A full glass is drunk. The time runs: a golden apple and many with one swing
// give some back, a hot chilli costs some. In between it rains fruit, or a giant one comes that takes many cuts. Who cuts seven
// ordered ones right after one another gets a storm: for some seconds fruit flies from both sides, all of it counts, and the time waits.
import { stage, begin, end, room, draw, quad, glow, text, drop, pic, region, paint, box } from "../engine/gl.js";
import { ptr } from "../engine/pointer.js";
import { openHandLight, closeHandLight, handLight } from "../engine/handlight.js";
import { ui } from "../engine/ui.js";
import { quality } from "../engine/quality.js";
import { sheet } from "../engine/assets.js";
import { solids, solidsEnd, solid, turned, spin, aligned } from "../engine/solid.js";
import { burst, part, moveParts, drawParts, clearParts, DUST, DROP } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, sayAll, hush } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { FRUIT, NAMES, orchard, fell } from "./fruit.js";
import { levels } from "../engine/levels.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const CELLS = 26;                                    // layers of juice in the glass
let S = null, O = null, disc = null, streak = null, alive = false, W = 0, H = 0, U = 1, G = 500, time = 0, speed = 1, slow = 0, heat = 0, shakeT = 0;
let fruit = [], halves = [], splats = [], stream = [], slashes = [], queue = [], wait = 0, made = 0, cuts = 0, last = "", quiet = 0, num = null, helped = false, hover = null, glass = null, job = null, giant = null, goldT = 0, storm = 0, stormy = 0, blown = 0;
const blade = { on: false, had: false, x: 0, y: 0, cx: 0, cy: 0, vx: 0, vy: 0, v: 0, lost: 9, path: [], row: 0, rowT: 9, at: [0, 0], swished: 0 };

function layout() {
  W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); const w = 104 * U, old = glass;
  glass = Object.assign(old || { fill: 0, show: 0, c: new Float32Array(CELLS * 3), mode: "fill", t: 0, tilt: 0, vt: 0, hop: 0, vh: 0, straw: 0, sips: 0 }, { x: W / 2, w, h: (w * S.gilas2.h) / S.gilas2.w }); glass.y = H - Math.max(14, H * 0.022) - glass.h;
}

/* ---------- the levels ---------- */
// want: what is ordered. with: what else flies. hot: how often a chilli comes. giant: one that takes so many cuts. rain: everything counts and falls from above.
const EASY = ["tarbooz", "santra", "seb", "papita", "aam", "nariyal"], FIRST = [
  { want: { tarbooz: 5 }, with: ["santra"] }, { want: { santra: 7 }, with: ["tarbooz", "seb"] }, { want: { seb: 6, aam: 6 }, with: ["santra", "anar"] }, { want: { kela: 11 }, with: ["papita", "santra"], hot: 0.25 }, { giant: "tarbooz", cuts: 15, with: ["santra", "seb"] },
  { want: { nariyal: 8, papita: 7 }, with: ["seb", "kiwi"], hot: 0.25 }, { want: { anar: 9, kiwi: 9 }, with: ["aam", "santra"], hot: 0.3 }, { rain: 32 }, { want: { tamatar: 8, amrood: 7, nimbu: 6 }, with: ["seb", "aam"], hot: 0.3 }, { giant: "nariyal", cuts: 22, with: ["kela", "aam"], hot: 0.2 },
];
/** The same number is always the same level. */
function plan(n) {
  let q = n * 9301 + 49297; const dice = () => (q = (q * 9301 + 49297) % 233280) / 233280, shuffled = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let l = FIRST[n - 1]; const k = Math.min(1, (n - 1) / 30), all = shuffled(NAMES);
  if (!l) { const hot = 0.25 + 0.2 * k; if (n % 5 === 0) l = { giant: shuffled(EASY)[0], cuts: Math.round(22 + 18 * k), with: all.slice(0, 2), hot }; else if (n % 5 === 3) l = { rain: Math.round(32 + 22 * k), hot: hot * 0.6 }; else { const kinds = 2 + (dice() < 0.3 + 0.5 * k), sum = Math.round(19 + 17 * k), want = {}; for (let i = 0; i < kinds; i++) want[all[i]] = Math.max(3, Math.round(sum / kinds + (dice() - 0.5) * 4)); l = { want, with: all.slice(kinds, kinds + 2), hot }; } }
  const want = l.rain ? [["", l.rain]] : l.giant ? [[l.giant, l.cuts]] : Object.entries(l.want), total = want.reduce((a, w) => a + w[1], 0);
  return { ...l, hot: l.hot || 0, want, total, k, many: 2 + 2.5 * Math.min(1, n / 14), rest: 1.6 - 0.5 * k, fast: 1 + 0.55 * k, seconds: Math.round(l.giant ? 12 + total * (1.1 - 0.35 * k) : l.rain ? 9 + total * (0.8 - 0.15 * k) : (n < 4 ? 22 : 12 - 3 * k) + total * (1.25 - 0.35 * k)) };
}
const lv = levels("phal", { name: "Phal Kaato", begin: setUp, all: done, over: () => { glass.vt += 16; sfx.phuss(); queue = []; lv.lose(1); } });
function setUp(n) {
  job = plan(n); queue = []; stream = []; for (const o of fruit) o.gone = o.age < 0.1; hover = giant = num = null; storm = stormy = 0; wait = 0.15; goldT = rand(7, 11); made = 0; blade.row = 0; Object.assign(glass, { mode: "fill", t: 0, fill: 0, show: 0, straw: 0, sips: 0 }); G = 500 * U * (H / (760 * U)) * job.fast;
  lv.time(job.seconds); lv.goals(job.want.map(([name, m]) => { const R = turned(); spin(R, 0.3, 1, 0.1, 0.5); return { n: m, icon: (x, y, s, dt) => icon(name, R, x, y, s, dt) }; })); lv.hold = !helped;
  const names = job.want.filter(([name]) => name).map(([name]) => "phal_" + name); quiet = time + 0.5 + (job.rain ? say("phal_toofan", 0.35) : sayAll(names, 0.05, 0.45)); if (job.giant) bring(job.giant, job.want[0][1]);
}
/** An ordered fruit, small under the bar. No name: any fruit counts. */
function icon(name, R, x, y, s, dt) {
  spin(R, 0.12, 0.8, 0, dt); solids(O.set); const one = (n, dx, dy, k) => solid(O.things[n], 0, x + dx * s, y + dy * s, s * k * (FRUIT[n].long ? 0.56 : n === "papita" ? 0.42 : 0.5), R, FRUIT[n].gloss, 1); if (name) one(name, 0, 0, 1); else { one("santra", -0.22, 0.16, 0.66); one("tarbooz", 0.2, 0.12, 0.72); one("seb", -0.02, -0.24, 0.6); } solidsEnd();
}
/** Everything that was ordered is in the glass. */
function done() { glass.mode = "full"; glass.t = 0; glass.vh = -430 * U; queue = []; pour(FRUIT[job.want[0][0] || "santra"].juice, CELLS); stream = []; const top = glass.y + 8 * U; burst(glass.x, top, 40, 820 * U, [0xfff0b0, 0xffc04a, 0xffffff], { life: 0.8, size: 2.8 * U, spread: 2.2, dir: -1.57, g: 900 * U, drag: 1.5 }); burst(glass.x, top, 16, 560 * U, [0xff9414, 0xff2f3f, 0xffd24a, 0x9bd630], { life: 0.9, size: 4.6 * U, kind: DROP, g: 1300 * U, spread: 1.6, dir: -1.57 }); quiet = time + 9; lv.win(2.1); }

/* ---------- throwing ---------- */
const dizzy = (k = 1) => [rand(-2.4, 2.4) * k, rand(-2.4, 2.4) * k, rand(-1.4, 1.4) * k];
/** Throw one: from x0 at the bottom, highest point at xa, ya (parts of the screen). */
function toss(n, x0, xa, ya) {
  const f = FRUIT[n], size = f.size * U, y0 = H + size, top = ya * H, vy = Math.sqrt(2 * G * (y0 - top)), R = turned(); spin(R, rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(0.4, 1.4));
  const o = { n, f, x: x0 * W, y: y0, vx: ((xa - x0) * W * G) / vy, vy: -vy, R, w: dizzy(f.long ? 0.8 : 1), size, age: 0 }; fruit.push(o); made++; return o;
}
/** One that falls from above. */
function falls(n, x) { const f = FRUIT[n], size = f.size * U, R = turned(); spin(R, rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(0.4, 1.4)); fruit.push({ n, f, x: x * W, y: -size, vx: rand(-25, 25) * U, vy: rand(120, 210) * U * job.fast, R, w: dizzy(f.long ? 0.8 : 1), size, age: 0.2, rain: true }); made++; }
/** One of those that are still missing, the more often the more of it is asked for. */
function missing() { const miss = job.want.map(([name], i) => [name, lv.need(i)]).filter((q) => q[0] && q[1] > 0); let r = Math.random() * miss.reduce((a, q) => a + q[1], 0); for (const q of miss) if ((r -= q[1]) <= 0) return q[0]; return miss[0]?.[0]; }
/** Which one comes next: mostly what is still missing. */
function fresh() {
  let n; const miss = job.want.map(([name], i) => [name, lv.need(i)]).filter((q) => q[0] && q[1] > 0 && !job.giant); if (miss.length && Math.random() < 0.7) { let r = Math.random() * miss.reduce((a, q) => a + q[1], 0); for (const q of miss) if ((r -= q[1]) <= 0) return (last = q[0]); return (last = miss[0][0]); }
  const from = job.with || NAMES; do n = pick(from); while (n === last && Math.random() < 0.8 && from.length > 1); return (last = n);
}
/** Fruit from both sides, more than anybody can cut. */
function startStorm() { storm = 4.2; stormy = 1; blown = 0; queue = []; lv.hold = true; quiet = time + 0.3 + say("phal_toofan", 0.05); sfx.launch?.(); buzz(40); slow = Math.max(slow, 0.12); for (const o of fruit) if (o.f.hot) o.gone = true; }
function blows(dt) {
  storm -= dt; if (storm <= 0) { storm = 0; lv.hold = false; wait = 0.9; return; }
  if (storm < 0.9 || fruit.length > (quality.level ? 8 : 6)) return; blown -= dt; if (blown > 0) return; blown = 0.15;
  const left = made % 2, name = Math.random() < 0.6 ? fresh() : pick(job.with || NAMES), o = toss(name, left ? 0.02 : 0.98, left ? rand(0.3, 0.75) : rand(0.25, 0.7), rand(0.14, 0.4)); o.blown = true; if (made % 3 === 0) sfx.swish(0.3);
}
function wave() {
  if (hover || storm) return; const list = [], first = made < 2 && !job.rain;
  if (!helped && !made) { queue.push([0, "tarbooz", 0.5, 0.5, 0.36]); wait = 2.1; return; }
  if (job.rain) { const n = 3 + Math.floor(rand(0, 2.2)); for (let i = 0; i < n; i++) list.push([rand(0, 1), fresh(), rand(0.12, 0.88), 0, -1]); if (cuts > 4 && Math.random() < job.hot) list.push([rand(0, 1), "mirchi", rand(0.15, 0.85), 0, -1]); queue.push(...list); wait = 1.05 - 0.25 * job.k; return; }
  const n = first ? 1 : 1 + Math.floor(rand(0, job.giant ? 1.6 : job.many)), kind = n === 1 ? "one" : pick(["fan", "stairs", "row", "cross"]), same = Math.random() < 0.22 ? fresh() : null, flip = Math.random() < 0.5 ? 1 : -1, ya = rand(0.2, 0.36), sure = Math.floor(rand(0, n));      // one of them is always one that is still missing, or there is nothing to do until the next ones come
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1) - 0.5, name = same || (i === sure && !job.giant ? missing() || fresh() : fresh());
    if (kind === "one") { const x = rand(0.15, 0.85); list.push([0, name, x, clamp(0.5 + (0.5 - x) * rand(0, 0.8), 0.2, 0.8), rand(0.18, 0.36)]); }
    else if (kind === "fan") list.push([i * 0.05, name, 0.5 + k * 0.25, 0.5 + k * 0.62, ya + Math.abs(k) * 0.14]);
    else if (kind === "stairs") list.push([i * 0.2, name, 0.5 + k * 0.64 * flip, 0.5 + k * 0.6 * flip, ya + rand(-0.02, 0.05)]);
    else if (kind === "row") list.push([0, name, 0.5 + k * 0.68, 0.5 + k * 0.66, ya + k * 0.16 * flip]);
    else list.push([i * 0.12, name, i % 2 ? 0.1 + 0.05 * i : 0.9 - 0.05 * i, i % 2 ? 0.66 - 0.05 * i : 0.34 + 0.05 * i, ya + i * 0.04]);
  }
  if (made > 3 && Math.random() < job.hot) { const x = rand(0.15, 0.85); list.push([rand(0, 0.4), "mirchi", x, clamp(0.5 + (0.5 - x) * rand(0.2, 0.9), 0.15, 0.85), rand(0.2, 0.4)]); }
  queue.push(...list); wait = (job.giant ? 2.4 : job.rest) + n * 0.12;
}
/** An apple of gold: more time for whoever cuts it. */
function golden() { const x = rand(0.2, 0.8), o = toss("seb", x, clamp(1 - x + rand(-0.15, 0.15), 0.2, 0.8), rand(0.16, 0.28)); o.gold = true; o.vx *= 1.1; sfx.glint(0.8); }

/* ---------- a giant fruit ---------- */
function bring(n, cuts) { const f = FRUIT[n]; giant = { n, f, x: W / 2, y: -H * 0.3, size: Math.min(150 * U, W * 0.37), R: turned(), cuts, all: cuts, t: 0, punch: 0, cool: 0, dx: 0, dy: 0, in: false, vx: 0, vy: 0, scars: [] }; spin(giant.R, 0.2, 0.5, 0.1, 1); }
function moveGiant(dt) {
  const g = giant; g.t += dt; g.cool -= dt; g.punch = Math.max(0, g.punch - dt * 5); const tx = W / 2 + Math.sin(g.t * 0.7) * 34 * U, ty = H * 0.42 + Math.sin(g.t * 1.1) * 22 * U; g.vx += ((tx - g.x) * 46 - g.vx * 7.5) * dt; g.vy += ((ty - g.y) * 46 - g.vy * 7.5) * dt; g.x += g.vx * dt; g.y += g.vy * dt; spin(g.R, 0.15 + g.dy * 1.6 * g.punch, 0.35 + g.dx * 1.6 * g.punch, 0.1, dt);
  for (let i = g.scars.length - 1; i >= 0; i--) g.scars[i].t += dt; const hurt = 1 - g.cuts / g.all; if (g.scars.length && Math.random() < dt * 9 * hurt) { const q = pick(g.scars), c = light(g.f.juice, 0.1); part(g.x - Math.sin(q.a) * q.off + rand(-0.3, 0.3) * g.size, g.y + Math.cos(q.a) * q.off + 4 * U, rand(-20, 20) * U, rand(20, 90) * U, 0.8, rand(2.6, 5) * U, c, DROP, 1100 * U, 0.6); }
}
/** Cuts along the same way lie beside one another, or one sees only the first of them. */
function apart(g, off, a) { const step = g.size * 0.17; for (const k of [0, 1, -1, 2, -2, 3, -3]) { const o = off + k * step; if (Math.abs(o) < g.size * 0.72 && !g.scars.some((q) => Math.abs(Math.sin(q.a - a)) < 0.35 && Math.abs(q.off * Math.sign(Math.cos(q.a - a)) - o) < step * 0.8)) return o; } return off; }
/** Every time the knife comes in, or turns around inside, it is one cut. */
function slashGiant(x, y, dx, dy, v) {
  const g = giant, d = Math.hypot(x - g.x, y - g.y), inside = d < g.size * 0.96, turns = g.in && dx * g.dx + dy * g.dy < 0.1; if (!inside) { g.in = false; return; } if ((g.in && !turns) || g.cool > 0 || v < 330 * U) return; g.in = true; g.dx = dx; g.dy = dy; g.cool = 0.1; g.punch = 1; g.cuts--; cuts++; blade.row = 0;
  const c = g.f.juice, tones = [c, c, light(c, 0.35), light(c, -0.18)], a = Math.atan2(dy, dx), off = apart(g, clamp((x - g.x) * -dy + (y - g.y) * dx, -g.size * 0.6, g.size * 0.6), a), px = g.x - dy * off, py = g.y + dx * off; g.vx += dx * 260 * U; g.vy += dy * 260 * U; g.scars.push({ off, a, t: 0, s: rand(0.75, 1) }); if (g.scars.length > 11) g.scars.shift();
  slashes.push({ x: px, y: py, a, L: g.size * 2.5, t: 0 }); burst(px, py, 20, 760 * U, tones, { life: 0.8, size: 5 * U, kind: DROP, g: 1100 * U, drag: 1.2, dir: a, spread: 1.6, up: 90 * U }); splats.push({ x: px + dx * g.size * 1.1, y: py + dy * g.size * 1.1, r: g.size * rand(0.5, 0.7), k: 1 + ((Math.random() * 4) | 0), rot: a, rgb: light(c, -0.04), t: 0, vy: 0 }); if (splats.length > 7) splats.shift();
  sfx.chop(1, g.f.hard); buzz(22); slow = Math.max(slow, 0.05); lv.got(0, px, py, c); juice(px, py, dx, c, CELLS / g.all, g.size * 0.5); if (g.cuts > 0) return;
  slow = 0.32; sfx.hitBig(); sfx.splat(1); buzz(120); shakeT = 0.4; for (let i = 0; i < 9; i++) { const R = turned(); spin(R, rand(-2, 2), rand(-2, 2), rand(-2, 2), 1); const q = (i / 9) * 6.283; halves.push({ n: g.n, f: g.f, side: i % 2 ? 1 : -1, x: g.x + Math.cos(q) * g.size * 0.4, y: g.y + Math.sin(q) * g.size * 0.4, vx: Math.cos(q) * rand(250, 560) * U, vy: Math.sin(q) * rand(250, 520) * U - 240 * U, R, w: [rand(-5, 5), rand(-5, 5), rand(-3, 3)], size: g.size * rand(0.34, 0.52), age: 0 }); }
  burst(g.x, g.y, 60, 1150 * U, tones, { life: 1.1, size: 7 * U, kind: DROP, g: 1000 * U, drag: 1.4, up: 160 * U }); burst(g.x, g.y, 24, 1200 * U, [0xffffff, 0xfff0b0], { life: 0.45, size: 3 * U }); for (let i = 0; i < 4; i++) splats.push({ x: g.x + rand(-1, 1) * W * 0.3, y: g.y + rand(-0.8, 0.8) * g.size, r: g.size * rand(0.7, 1), k: 1 + i, rot: rand(0, 6), rgb: light(c, -0.04), t: 0, vy: 0 }); giant = null;
}
function drawGiant() {
  const g = giant, s = g.size * (1 + 0.07 * Math.sin(g.punch * 3.14)); glow(g.x, g.y, s * 1.75, 0xffe2a0, 0.4); solids(O.set); solid(O.things[g.n], 0, g.x, g.y, s, g.R, g.f.gloss, 1, g.punch > 0.6 ? [1, 1, 0.94, 0.5 * g.punch] : null); solidsEnd();
  for (const q of g.scars) { const c = Math.cos(q.a), n = Math.sin(q.a), L = Math.sqrt(Math.max(0, 1 - (q.off / g.size) ** 2)) * s * 1.7 * q.s, a = clamp(1.15 - q.t * 0.05, 0.8, 1), gape = (0.7 + 0.9 * (1 - g.cuts / g.all)) * (1 + 0.7 * Math.exp(-q.t * 7)), x = g.x - n * q.off, y = g.y + c * q.off; draw(pic.dot, x, y, L * 1.1, 26 * U * gape, q.a, 0.7 * a, light(g.f.juice, -0.7)); draw(disc, x, y, L * 0.86, 13 * U * gape, q.a, a, g.n === "tarbooz" ? 0xe9f2c8 : light(g.f.juice, 0.55)); draw(disc, x, y, L * 0.8, 9 * U * gape, q.a, a, light(g.f.juice, -0.12)); draw(disc, x + n * 1.4 * U * gape, y - c * 1.4 * U * gape, L * 0.7, 4 * U * gape, q.a, 0.85 * a, light(g.f.juice, 0.3)); }
}

/* ---------- the hand as a knife ---------- */
const T = [0, 0], A = [0, 0];
function tip() {                                     // the end of the hand: the first finger, or between two fingers when it is open
  const p = ptr.pts, a = Math.hypot(p[8][0] - ptr.cx, p[8][1] - ptr.cy) || 1, b = Math.hypot(p[12][0] - ptr.cx, p[12][1] - ptr.cy), k = clamp((b / a - 0.75) / 0.2, 0, 1) * 0.5; T[0] = p[8][0] + (p[12][0] - p[8][0]) * k; T[1] = p[8][1] + (p[12][1] - p[8][1]) * k;
}
const toLine = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
/** The hand moved from (cx cy – x y) to (cx1 cy1 – x1 y1), middle of the palm to fingertip: whatever it passed through is cut. */
function sweep(cx, cy, x, y, cx1, cy1, x1, y1, v, dx, dy) {
  const far = Math.hypot(x1 - x, y1 - y); if (giant && giant.t > 0.7) { const n = Math.min(14, Math.ceil(far / (giant.size * 0.3)) + 1); for (let i = 1; i <= n && giant; i++) { const t = i / n; slashGiant(x + (x1 - x) * t, y + (y1 - y) * t, dx, dy, v); } }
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
  if (o === hover) { hover = null; helped = true; lv.hold = false; try { localStorage.setItem("shahzad.knows.cut", "1"); } catch {} wait = 0.8; }
  if (o.gold) { lv.more(4); sfx.ding(12); sfx.glint(1); buzz(30); burst(x, y, 34, 700 * U, [0xffd24a, 0xfff4c8, 0xffffff], { life: 0.9, size: 3 * U, g: 500 * U }); return; }
  let i = job.rain ? 0 : job.giant ? -1 : job.want.findIndex((w) => w[0] === o.n); if (storm && !job.rain && !(i >= 0 && lv.need(i) > 0)) i = job.want.reduce((b, w, j) => (lv.need(j) > (b < 0 ? 0 : lv.need(b)) ? j : b), -1); const asked = i >= 0 && glass.mode === "fill" && lv.playing && lv.need(i) > 0; if (asked) { lv.got(i, x, y, c, 0.06); juice(x, y, dx, c, CELLS / job.total, sz); if (!stormy && !job.rain && lv.run >= 6 && job.want.reduce((a, w, j) => a + lv.need(j), 0) > 1) startStorm(); }
  if (time > quiet && Math.random() < (asked ? 0.45 : 0.15)) quiet = time + say("phal_" + o.n, 0.06) + 0.3;
}
/** Juice jumps from x, y into the glass. */
function juice(x, y, dx, c, give, sz) { const m = 5; for (let i = 0; i < m; i++) stream.push({ x0: x + rand(-0.4, 0.4) * sz, y0: y + rand(-0.4, 0.4) * sz, ax: x + rand(-0.8, 0.8) * sz + dx * 60 * U, ay: y - rand(20, 90) * U, t: -rand(0, 0.12), T: rand(0.42, 0.62), rgb: c, give: give / m, s: rand(4, 6.5) * U }); }
function hot(x, y) {
  heat = 1; shakeT = 0.35; blade.row = 0; hush(); quiet = time + say(Math.random() < 0.6 ? "phal_mirchi1" : "phal_mirchi2", 0.05) + 0.2; sfx.chop(0.8); sfx.sizzle();
  burst(x, y, 16, 260 * U, [0xff5a1c, 0xffa02c], { life: 0.6, size: 3 * U, g: -120 * U });
  lv.more(-4); if (glass.mode === "fill") { glass.vt += 9; for (let i = 0; i < 10; i++) part(glass.x + rand(-0.3, 0.3) * glass.w, glass.y + 10 * U, rand(-30, 30) * U, rand(-170, -60) * U, rand(0.7, 1.2), rand(9, 16) * U, 0xffe8de, DUST, -40 * U, 0.8); }
}
/** Several with one swing. */
function inARow(n) {
  if (n < 2 || !lv.playing || (n === 2 && (lv.n > 3 || time < quiet))) return; n = Math.min(n, 6); quiet = time + say("phal_saath" + n, 0) + 0.15;
  if (n > 2) { num = { n, x: clamp(blade.at[0], 80 * U, W - 80 * U), y: clamp(blade.at[1], 190 * U, H * 0.6), t: 0 }; sfx.ding(n * 2); slow = Math.max(slow, 0.1); lv.more(n * 0.6); }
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
  if (g.mode === "full") { g.straw = clamp((g.t - 0.16) / 0.24, 0, 1); if (g.t > 0.4 && !g.sips) { g.sips = 1; sfx.knock(0.4, 1.6); g.vt += 4; } if (g.t > 0.62) { g.mode = "drink"; g.t = 0; } }
  else if (g.mode === "drink") { g.fill = Math.max(0, CELLS * (1 - g.t / 1.15)); if (g.t > g.sips * 0.17 && g.t < 1.05) { g.sips++; sfx.glug(1.25 - g.t * 0.4); g.vt += rand(-2, 2); } if (g.t > 1.15) { sfx.slurp(); g.mode = "rest"; g.t = 0; } }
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
  if (storm) { if (glass.mode === "fill" && lv.playing) blows(dt); else { storm = 0; lv.hold = false; } } if (lv.ready && glass.mode === "fill" && !hover) { wait -= dt; if (wait <= 0 || (!fruit.length && !queue.length && wait < 1.2 && made > 1)) wave(); if (lv.n > 2 && ptr.on && !storm && (goldT -= dt) < 0) { goldT = rand(13, 19); golden(); } } if (giant && (lv.ready || giant.t > 0)) moveGiant(dt);
  for (let i = queue.length - 1; i >= 0; i--) { const q = queue[i]; q[0] -= dt; if (q[0] <= 0) { queue.splice(i, 1); const o = q[4] < 0 ? falls(q[1], q[2]) : toss(q[1], q[2], q[3], q[4]); if (!helped && made === 1) hover = o; if (q[4] >= 0) sfx.swish(0.22); } }
  for (let i = fruit.length - 1; i >= 0; i--) {
    const o = fruit[i]; if (o.gone) { fruit.splice(i, 1); continue; } o.age += dt;
    if (o === hover && o.vy > -90 * U) { o.vx *= 0.9; o.vy = Math.sin(time * 2.2) * 9 * U; o.y += o.vy * dt; } else { o.vy += G * (o.rain ? 0.24 : 1) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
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
  moveBlade(real); slow = Math.max(0, slow - real); speed += ((slow > 0 ? 0.22 : 1) - speed) * Math.min(1, real * 30); const dt = lv.paused ? 0 : real * speed; move(dt); heat = Math.max(0, heat - real * 1.1); shakeT = Math.max(0, shakeT - real);
  lights.length = 0; lights.push([W * 0.2, H * 0.05, H * 0.5, 0xfff0d0, 0.5], [glass.x, glass.y + glass.h * 0.4, 150 * U, 0xffd9a0, 0.42]); if (heat > 0) lights.push([W / 2, H / 2, H * 0.6, 0xff3010, heat * 0.95]); if (storm) lights.push([W * 0.06, H * 0.62, H * 0.5, 0xffb030, 0.75 * Math.min(1, storm)], [W * 0.94, H * 0.62, H * 0.5, 0xffb030, 0.75 * Math.min(1, storm)]); room(0.4 + heat * 0.12, lights); handLight();
  for (const s of splats) { const k = Math.min(1, s.t / 0.09), e = 0.55 + 0.45 * (1 - (1 - k) ** 3) + 0.05 * Math.min(1, s.t), r = S["chheenta" + s.k]; draw(r, s.x, s.y, s.r * 2.5 * e, (s.r * 1.75 * e * r.h) / r.w, s.rot, 0.86 * clamp((1.5 - s.t) * 1.5, 0, 1), s.rgb); }
  if (giant) drawGiant(); for (const o of fruit) if (o.gold) glow(o.x, o.y, o.size * 2.4, 0xffc02a, 0.75); else if (!o.gone && !job.rain && !job.giant && lv.playing && !o.f.hot && job.want.some((w, i) => w[0] === o.n && lv.need(i) > 0)) glow(o.x, o.y, o.size * 1.65, 0xffe6a0, 0.5);
  solids(O.set);
  for (const o of halves) solid(O.things[o.n], o.side, o.x, o.y, o.size, o.R, o.f.gloss, 1, o.age < 0.09 ? [1, 1, 0.94, 0.55 * (1 - o.age / 0.09)] : null);
  for (const o of fruit) if (!o.gone) o.gold ? solid(O.things[o.n], 0, o.x, o.y, o.size, o.R, [0.9, 0.22, 0], 1, [1, 0.72, 0.1, 0.82]) : solid(O.things[o.n], 0, o.x, o.y, o.size, o.R, o.f.gloss, 1);
  solidsEnd();
  for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.t += real / 0.17; if (s.t >= 1) { slashes.splice(i, 1); continue; } const L = s.L * (0.6 + 0.4 * Math.min(1, s.t * 4)), w = 13 * U * (1 - s.t); draw(pic.dot, s.x, s.y, L, w * 2.6, s.a, 0.8 * (1 - s.t), 0xffffff, 1); draw(pic.dot, s.x, s.y, L * 0.9, w, s.a, 1, 0xffffff, 1); }
  for (const s of stream) if (s.t > 0) { const q = (t) => { const u = 1 - t, X = glass.x + (s.x0 - glass.x) * 0.06, Y = glass.y + 26 * U; return [u * u * s.x0 + 2 * u * t * s.ax + t * t * X, u * u * s.y0 + 2 * u * t * s.ay + t * t * Y]; }, e = s.t * s.t * 0.6 + s.t * 0.4; for (let j = 2; j >= 0; j--) { const [x, y] = q(Math.max(0, e - j * 0.035)), r = s.s * (1 - j * 0.24); draw(disc, x, y, r * 2, r * 2, 0, 1, s.rgb); if (!j) draw(pic.dot, x - r * 0.3, y - r * 0.35, r * 0.9, r * 0.9, 0, 0.7, 0xffffff, 1); } }
  drawParts(); drawGlass(); drawBlade();
  if (heat > 0) box(0, 0, W, H, heat * 0.13, 0xff2200);
  if (ptr.on && blade.v < 400 * U && !ui.busy) glow(blade.x, blade.y, 15 * U, 0xffffff, 0.45);
  if (num) { num.t += real; const t = num.t, k = 1 - Math.exp(-t * 11) * Math.cos(t * 17), a = clamp((1.1 - t) * 4, 0, 1), r = text(String(num.n), 132, { fill: "#fffaf0", shadow: "rgba(60,20,0,.85)" }); if (a <= 0) num = null; else { glow(num.x, num.y, 115 * U * k, 0xff9a1c, 0.55 * a); draw(r, num.x, num.y - t * 26 * U, r.w * U * k, r.h * U * k, 0, a); } }
  if (hover && hover.vy > -90 * U) teach(real);
  lv.frame(real); end();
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
  alive = true; time = heat = slow = shakeT = 0; speed = 1; fruit = []; halves = []; splats = []; stream = []; slashes = []; queue = []; wait = 0.5; made = cuts = 0; quiet = 0; num = hover = glass = giant = null; job = plan(1); taught = 0; clearParts(); Object.assign(blade, { on: false, had: false, lost: 9, path: [], row: 0, rowT: 9, v: 0, vx: 0, vy: 0 });
  helped = false; try { helped = localStorage.getItem("shahzad.knows.cut") === "1"; } catch {} if (!helped) loadPoint(); openHandLight(); loadVoice("phal"); loadVoice("wah");
  const [s, o] = await Promise.all([sheet("khel/phal"), orchard(() => alive)]); if (!alive || !o) { drop(s.all); fell(o); return; }
  S = s; O = o; disc = region(paint(96, 96, (c) => { const g = c.createRadialGradient(48, 48, 0, 48, 48, 46); g.addColorStop(0, "#fff"); g.addColorStop(0.8, "#f4f4f4"); g.addColorStop(1, "#d8d8d8"); c.fillStyle = g; c.beginPath(); c.arc(48, 48, 46, 0, 7); c.fill(); }), { mip: true }); streak = region(paint(8, 32, (c) => { for (let i = 0; i < 32; i++) { const q = 1 - Math.abs((i + 0.5) / 16 - 1); c.fillStyle = `rgba(255,255,255,${q ** 1.4})`; c.fillRect(0, i, 8, 1); } })); layout(); G = 500 * U * (H / (760 * U)); await lv.open();
}
export function close() { alive = false; closeHandLight(); lv.close(); hush(); clearParts(); if (S) { drop(S.all); drop(disc); drop(streak); S = null; } fell(O); O = null; dropDemo(); fruit = []; halves = []; splats = []; stream = []; slashes = []; queue = []; glass = hover = num = giant = null; }
export function resize() { if (S) { layout(); lv.resize(); } }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!O, storm: +storm.toFixed(2), fruit: fruit.map((o) => [o.n, Math.round(o.x), Math.round(o.y), Math.round(o.size)]), halves: halves.length, cuts, lv: lv.debug(), giant: giant ? [Math.round(giant.x), Math.round(giant.y), giant.cuts] : null, gold: fruit.some((o) => o.gold), juice: glass ? +(glass.fill / CELLS).toFixed(3) : 0, mode: glass?.mode, hover: !!hover && hover.vy > -90 * U, blade: [Math.round(blade.x), Math.round(blade.y), Math.round(blade.v)], made });
export const test = {
  /** One fruit that stands still at x, y */
  put(n, x, y) { const o = toss(n, 0.5, 0.5, 0.4); Object.assign(o, { x, y, vx: 0, vy: 0, age: 1 }); return o; },
  quiet() { wait = goldT = 1e9; fruit = []; queue = []; hover = null; helped = true; lv.hold = false; lv.test.now(); }, still(on = true) { G = on ? 0 : 500 * U; }, golden, plan, lv, get glass() { return glass; },
  /** Everything ordered comes at once. */
  all() { job.want.forEach((w, i) => { for (let j = lv.need(i); j > 0; j--) lv.got(i, W / 2, H / 2, 0xffd24a, j * 0.03); }); },
};

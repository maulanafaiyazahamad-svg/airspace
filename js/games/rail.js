// Ginti Rail: counting with the fingers. A small steam train, like a real toy, comes through the room. Every wagon has a number
// on its side and as many glowing places. The player holds up that many fingers: out of every fingertip comes a fruit and
// hangs over its place, and once the number is right they drop in one after the other, counted aloud. When the train is full,
// the rails curl up into a ring and it runs around the player's own hand.
// With the button + a robot helps: its hand brings some of the fruit, the player adds the rest, and the wagon says 2 + 3 = 5. Later it takes some away.
// Levels: a train is a level, and the time only runs while a wagon waits for the player. Some wagons come full and without a number: how many are there?
// Every fifth train is a fast one that never quite stops, every tenth has big wagons which are filled in several goes.
import { stage, begin, end, room, draw, drop, glow, region, part as cut, paint } from "../engine/gl.js";
import { openFront, closeFront, front, cutHand, back as behind } from "../engine/front.js";
import { models, loadModel, dropModel, closeModels, facing, about, after, rotate, seen } from "../engine/model.js";
import { solids, solid, solidsEnd, turned, spin } from "../engine/solid.js";
import { openCount, counting, count, shows, which } from "../engine/count.js";
import { openScore, closeScore, number } from "../engine/score.js";
import { ptr } from "../engine/pointer.js";
import { burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { puff, moveSmoke, drawSmoke, readySmoke, dropSmoke, clearSmoke } from "../engine/smoke.js";
import { demoSign, demoTips, loadDemo, dropDemo } from "../engine/demo.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { levels } from "../engine/levels.js";
import { el } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { buzz, view } from "../core.js";
import { FRUIT, orchard, fell } from "./fruit.js";
import { loadHand } from "./haath.js";

const PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0], over = (t) => { t = clamp(t, 0, 1) - 1; return 1 + 2.3 * t * t * t + 1.3 * t * t; };
const shuffled = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
// measures of the model (tools/jodo/rail.py), in its own units: a wagon with its coupling, a piece of track, the floor of a wagon, from one place to the next, the wheels
const STEP = 2.1, PIECE = 1.05, BED = 0.737, CUP = 0.335, CRANK = 0.13, WHEEL = 0.3, SMALL = 0.17, ROD = 0.56, CROSS = 0.33, ROUND = 17, LAP = ROUND * PIECE, RADIUS = LAP / 2 / PI;
const GOODS = { seb: 0xe0202c, santra: 0xff8c14, aam: 0xffb21c, nimbu: 0xf6e236, tamatar: 0xf03c22, anar: 0xc8204a };
// the engine's two colours, and its wagons
const LOOKS = [
  [0x1d62e8, 0xe0242e, [0xe5262c, 0xffb612, 0x20ad52, 0x9443e6, 0x12a9c0]], [0x17994c, 0xf4b41c, [0xff7a14, 0x2f7af5, 0xec3f90, 0xf7c81a, 0xdc2630]], [0xd8232c, 0x20232a, [0x1fa9dc, 0xf8a512, 0x38b250, 0xea4a92, 0x5f5ae6]],
  [0x23272f, 0xe0242e, [0xf4b41c, 0xe5262c, 0x1f9fe0, 0x37b24d, 0xff7a14]], [0x8036d8, 0xffc21a, [0x18b0a8, 0xff6a1f, 0xffc61c, 0x2f7af5, 0xe83a6a]], [0xf07f12, 0x1f55d8, [0x2f7af5, 0x37b24d, 0xe5262c, 0x9443e6, 0xffc61c]],
];
/** What the wagons ask for. A number: so many fingers. "3": there are three in it, how many? [2, 3]: the robot brings two, the player three. [5, -2]: it takes two away, how many are left? */
const FIRST = {
  ginti: [[1, 2, 3], [2, 4, 3], [3, 5, 2, 4], ["2", "3", "4"], [2, 1, 3, 2, 4, 1, 3], [4, "3", 5, "2"], [3, 5, 1, 4, 2], ["5", 2, "4", 3], [5, "3", 1, "4", 2], [6, 8]],
  jod: [[[1, 1], [2, 1], [1, 2]], [[2, 2], [3, 1], [1, 3]], [[3, 2], [1, 4], [2, 3]], [[4, 1], [2, 2], [1, 3], [3, 2]], [5, 7], [[3, -1], [4, -2], [2, -1]], [[5, 1], [4, 2], [3, 3]], [[5, -2], [4, -3], [5, -1]], [[5, 2], [3, 4], [4, 4]], [8, 10]],
};
const ROWS = { ginti: "rail", jod: "rail.jod" };
const APPLE = { paint: GOODS.seb };
const KEY = "shahzad.rail", AMBER = 0xffa51f, GREEN = 0x25e07c, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], BLUE = 0x1c49c8, TIPS = [4, 8, 12, 16, 20], ORDER = [1, 2, 3, 4, 0], SIGN = ["fist", "point", "v", "three", "four", "open"];

let T = null, F = null, H = null, plates = null, alive = false, W = 0, HH = 0, U = 1, Z = 160, time = 0;
let mode = "ginti", knows = false, trains = 0, train = null, at = 0, phase = "", t = 0, buttons = {}, own = null, job = null, ready = false, icons = [];
let pos = 0, go = null, way = 0, v = 0, cam = 0, off = 0, curl = 0, low = 0, spot = { x: 0, y: 0 };         // where the train is, how far it has rolled, how fast, and what the player sees of the track
let up = [], gone = [], hold = 0, stuck = 0, wrong = 0, spoken = 0, helped = false, landed = 0, pops = [], later = [], marks = [];
let crowd = 0, gear = 3, since = 0;                      // how much room the hand needs; how many fingers drive the train when it runs around the hand
let pilot = false, pt = 0, here = 0, away = 9; const ghost = { a: 0, n: 1, x: 0, y: 0, h: 1 }, me = { x: 0, y: 0, a: 0 };
const arm = { y: 0, vy: 0, to: -1, spin: 0 }, C = { x: 0, y: 0, z: 0, size: 160, Q: facing(-0.22, 0.4), k: 0 };
const tell = (id, delay = 0) => later.push([delay, id]), car = () => train.cars[at];
/** So many fingers are wanted now. A big wagon takes any number that still fits: five at most. */
const need = () => { const c = car(); return c.count ? c.n : c.big ? (phase === "drop" ? c.lot : Math.min(5, c.n - c.base)) : c.n - c.bot; };
function layout() { W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); Z = 162 * U; }

/* ---------- the levels ---------- */
/** The same number is always the same train. */
function plan(n, m = mode) {
  let q = n * 7919 + (m === "jod" ? 31337 : 104729); const dice = () => (q = (q * 9301 + 49297) % 233280) / 233280, of = (a, b) => a + Math.floor(dice() * (b - a + 1)), k = Math.min(1, (n - 1) / 30), big = m === "ginti" ? n % 10 === 0 : n % 5 === 0, fast = m === "ginti" && n % 10 === 5; let cars = FIRST[m][n - 1], last = 0; const other = (a, b) => { let v = of(a, b); while (v === last) v = of(a, b); return (last = v); };
  if (!cars) {
    const len = big ? 2 + Math.round(k) : fast ? 7 : m === "ginti" ? 4 + Math.round(2 * k) : 3 + Math.round(1.3 * k);
    cars = Array.from({ length: len }, () => { if (big) return other(6, 10); const v = other(1, 5); if (m === "ginti") return !fast && dice() < 0.42 ? String(v) : v; return dice() < 0.45 ? (([a, b]) => [a + b, -b])([v, of(1, 5)]) : [of(Math.max(1, 5 - v), 5), v]; });
  }
  const each = (c) => (typeof c === "string" ? mix(7, 5, k) : Array.isArray(c) ? mix(8, 5.4, k) : big ? mix(8, 6.4, k) + c * 0.9 : fast ? mix(4.8, 3.6, k) : mix(6.8, 4.2, k));
  return { n, cars, fast, big, dark: m === "ginti" && n > 6, seconds: Math.round(cars.reduce((a, c) => a + each(c), 2)) };
}
const lv = levels(() => ROWS[mode], { name: "Ginti Rail", quiet: true, begin: setUp, all() {}, over() { hush(); later = []; tell("chhuti", 0.35); sfx.lampOut(0.6); sfx.whistle(0.4, 0.7); raise(0); for (const f of up) gone.push(f); up = []; arm.to = -1.6; phase = "leave"; t = 0; go = null; run(pos + train.cars.length + 2.2, 2.3, "out"); lv.lose(1.5); } });
function setUp(n) { job = own || plan(n); trains = n - 1; pilot = false; hush(); later = []; if (job.cars.some(Array.isArray)) robot(); lv.time(job.seconds); lv.goals([{ n: job.cars.length, icon: (x, y, s) => icons.push([x, y, s]) }]); arrive(true); }
/** A small wagon for what is still to be done, drawn together after everything else. */
function drawIcons(now) { if (!icons.length) return; const Q = facing(-0.5, 0.32), dye = train.cars[0].dye, m = [0, 0, 0.62], q = rotate(Q, m), l = []; for (const [x, y, s] of icons) { const size = s * 0.52; for (const part of ["pairs", "wagon", "side", "load5"]) l.push({ m: T, part, x: x - q[0] * size, y: y + q[1] * size, z: 0, size, Q, dye: part === "load5" ? APPLE : dye, far: true }); } icons.length = 0; models(l, now); }

/* ---------- the train ---------- */
/** One wagon of the plan. room: how many places it has; base: how many of them were full before the player's turn; plate: how much of its number is seen. */
function wagon(p, i, look, good) {
  const l = Array.isArray(p) ? p : [0, +p], count = typeof p === "string", less = l[1] < 0, n = l[0] + l[1], big = !count && !l[0] && n > 5;
  const c = { n, bot: less ? 0 : l[0], had: less ? l[0] : 0, less: less ? -l[1] : 0, count: count || less, big, room: less ? l[0] : n, base: 0, lot: 0, told: 0, plate: count || less ? 0 : 1, shown: false, good, dye: { paint: look[2][i % 5], paint2: look[1] }, load: [], lit: count || less || job.dark ? 0 : 1, y: 0, vy: 0, tick: 0 }; stock(c); return c;
}
/** What is in the wagon before anybody has done anything. */
function stock(c) { c.load = c.count ? Array.from({ length: c.room }, (_, k) => ({ k, R: upright(), t: 9 })) : []; c.plate = c.count ? 0 : 1; c.told = c.base = c.lot = c.step = c.wait = 0; c.full = c.shown = false; }
/** Where the train stands for wagon i. The fast one doesn't stop, it only gets slower. */
const stop = (i) => i - (job.fast ? 0.3 : 0);
/** The next train rolls in from the left. */
function arrive(quick = false) {
  const look = LOOKS[trains % LOOKS.length], goods = shuffled(Object.keys(GOODS));
  train = { dye: { paint: look[0], paint2: look[1] }, cars: job.cars.map((p, i) => wagon(p, i, look, goods[i % goods.length])) };
  at = 0; pos = -2.3; off = (((off - cam) % PIECE) + PIECE) % PIECE; cam = curl = v = 0; up = []; gone = []; phase = "come"; t = 0; run(stop(0), quick ? 2.2 : 2.7, "in"); tell(job.fast ? "tez_aayi" : trains ? "agli" : "aayi", 0.35); later.push([0.9, () => sfx.whistle(0.5, 0.8)]); arm.to = -1.6;
}
/** The one who shows how has filled wagons already, and now there is a player: the train comes back to its first wagon, as if nothing had been. */
function again() { for (const c of train.cars) if (c.shown) { sfx.soft(); stock(c); } raise(0); for (const f of up) gone.push(f); up = []; at = 0; phase = "go"; t = 0; go = null; hold = 0; run(stop(0), clamp(Math.abs(pos - stop(0)) * 0.6, 0.1, 1.4), "back"); }
function run(to, len, kind) { go = { from: pos, to, len, kind, t: 0 }; if (kind !== "in" && kind !== "back") sfx.clank(0.7); }
/** Moves the train along and lets it be heard: four breaths for every turn of the big wheels, and the gaps between the rails. */
function rolls(dt) {
  const was = pos; if (go) { go.t += dt; const q = clamp(go.t / go.len, 0, 1), e = go.kind === "in" ? 1 - (1 - q) ** 2.1 : go.kind === "out" ? q * q : ease(q); pos = mix(go.from, go.to, e); if (q >= 1) { const end = go.kind; go = null; if (end !== "out") { sfx.clank(0.6); if (end === "in" && !job.fast) sfx.brakes(0.9); } } } else if (job.fast && (phase === "ask" || phase === "drop")) pos = Math.max(pos, Math.min(at + 0.32, pos + 0.17 * dt)); else pos += (v * dt) / STEP;
  const d = (pos - was) * STEP, breath = (2 * PI * WHEEL) / (curl > 0.5 ? 2 : 4), a = way; way += d; if (d < 1e-4) return; const fast = clamp(d / dt / 3.4, 0, 1), loud = curl > 0.5 ? mix(0.75, 0.32, clamp((t - 1.5) / 3, 0, 1)) : 0.8;
  if (Math.floor(way / breath) > Math.floor(a / breath)) { sfx.chuff(loud * mix(1, 0.8, fast), mix(0.8, 1.15, fast)); const p = chimney(); if (p) for (let i = 0; i < 2; i++) puff(p[0], p[1], rand(-14, 14) * U - fast * 30 * U, rand(-120, -70) * U * p[2], 9 * U * p[2], 46 * U * p[2], rand(0.7, 1.2), 0.62, 0xffffff, 0xc9ced6, { up: 70 * U, z: p[3] }); }
  if (Math.floor(way / PIECE) > Math.floor(a / PIECE)) sfx.clack(loud * 0.6);
}
/** How far a vehicle is from the place in front of the player: the engine is -1, the wagons are 0, 1, 2. On the closed ring it comes round again. */
function reach(i) { const r = (pos - i) * STEP - cam; return curl > 0.985 ? ((((r + LAP / 2) % LAP) + LAP) % LAP) - LAP / 2 : r; }
/** Where something stands that is s along the track: its place on the screen and how it is turned. The track bends with C.k. */
function on(s, lift = 0) { const a = C.k * s, p = rotate(C.Q, C.k ? [Math.sin(a) / C.k, (1 - Math.cos(a)) / C.k, lift] : [s, 0, lift]); return { x: C.x + p[0] * C.size, y: C.y - p[1] * C.size, z: C.z + p[2] * C.size, Q: a ? after(C.Q, about(0, 0, 1, a)) : C.Q }; }
const bit = (o, part, p, dye, more) => { const q = rotate(o.Q, p), z = C.size; return { m: T, part, x: o.x + q[0] * z, y: o.y - q[1] * z, z: o.z + q[2] * z, size: z, Q: o.Q, dye, ...more }; };
const HALF = about(0, 0, 1, PI), LIT = { glow: { paint: 0.22 } };
function wheels(out, o, part, x, r, dye) { const Q = after(o.Q, about(0, 1, 0, way / r)); out.push(bit(o, part, [x, -0.3, r], dye, { Q }), bit(o, part, [x, 0.3, r], dye, { Q: after(Q, HALF) }), bit(o, "axle", [x, 0, r], dye)); }
function engine(out, o) {
  const d = train.dye, a = way / WHEEL, px = -CRANK * Math.sin(a), pz = WHEEL - CRANK * Math.cos(a), dx = Math.sqrt(ROD * ROD - (CROSS - pz) ** 2); out.push(bit(o, "engine", [0, 0, 0], d, { glow: { lamp: 1.6, fire: 1.2 } }));
  wheels(out, o, "wheel", -0.42, WHEEL, d); wheels(out, o, "wheel", 0.22, WHEEL, d); wheels(out, o, "small", 0.86, SMALL, d);
  out.push(bit(o, "rod", [-0.1 + px, -0.42, pz], d), bit(o, "piston", [0.22 + px, -0.455, pz], d, { Q: after(o.Q, about(0, 1, 0, -Math.atan2(CROSS - pz, dx))) }), bit(o, "cross", [0.22 + px + dx, -0.47, CROSS], d));
}
/** The top of the chimney on the screen, if it can be seen: [x, y, how big, in front of the hand or behind it] */
function chimney() { const r = reach(-1); if (Math.abs(r) * C.size > W * 0.5 + C.size * 1.2 && !C.k) return null; const p = bit(on(r), "engine", [0.93, 0, 1.76]), q = seen(p.x, p.y, p.z); return [q[0], q[1], (q[2] * C.size) / Z, curl > 0.5 && p.z < 0 ? -1 : 1]; }
/** Where the places of a wagon are: up to five in one row, more in two rows, the ones behind first. Fruit for which there is no place hangs beside the wagon. */
function place(n, k) {
  if (k >= n) { const s = (k - n) % 2 ? -1 : 1; return [s * ((Math.min(n, 5) - 1) / 2 + 1 + ((k - n) >> 1)) * CUP, 0]; } if (n <= 5) return [(k - (n - 1) / 2) * CUP, 0]; return k < 5 ? [(k - 2) * CUP, 0.195] : [(k - 5 - 2) * CUP, -0.195];
}
/** That place on the screen, h above the floor of the wagon: [x, y, scale] */
function above(i, k, h) { const c = train.cars[i], [x, y] = place(c.room, k), p = bit(on(reach(i), c.y), "cup", [x, y, BED + h]); return seen(p.x, p.y, p.z); }

/* ---------- fruit ---------- */
const big = (good) => 0.152 * C.size * (FRUIT[good].size / 53), upright = () => { const a = rand(-0.5, 0.5), R = turned([Math.cos(a), 0, -Math.sin(a)], [0, 0.93, 0.36]); return spin(R, 0, rand(-0.4, 0.4), rand(-0.2, 0.2), 1); };
/** One more comes out of the fingertip at x, y. */
function born(k, x, y, bot = false) { return { k, good: car().good, x, y, from: [x, y], s: 0.1, R: upright(), t: 0, state: bot ? "hang" : "up", bot, turn: rand(-1, 1) }; }
/** As many hang over the wagon as fingers are up. */
function raise(m) {
  const c = car(); while (up.length > m) { const f = up.pop(); f.state = "back"; f.t = 0; f.from = [f.x, f.y]; f.s0 = f.s; gone.push(f); sfx.soft(); }
  while (up.length < m) { const k = up.length, [x, y] = tip(k, m); up.push(born(c.base + k, x, y)); sfx.pop(0.85 + (c.base + k) * 0.09); buzz(8); burst(x, y, 5, 190 * U, [0xffffff, GOODS[c.good]], { life: 0.35, size: 2.2 * U, g: 200 * U }); }
}
function hangs(dt) {
  const c = train?.cars[at]; if (!c) return;
  for (const f of up) {
    if (f.state === "rise") continue; f.t += dt; const extra = f.k >= c.n; if (f.state === "up") {
      const e = ease(f.t / 0.42), h = 0.62 - 0.26 * hold + 0.022 * Math.sin(time * 3.1 + f.k * 1.3), [x, y, s] = above(at, f.k, h), arc = Math.sin(e * PI) * 46 * U; f.x = mix(f.from[0], x, e) + (extra ? Math.sin(time * 34) * 3.2 * U * e : 0); f.y = mix(f.from[1], y, e) - arc; f.s = mix(0.12, s, over(f.t / 0.42)); spin(f.R, 0, 0.55 * f.turn, 0, dt); f.red = extra ? e * (0.3 + 0.2 * Math.sin(time * 9)) : 0;
    } else if (f.state === "drop") { const e = clamp(f.t / f.len, 0, 1), [x, y, s] = above(at, f.k, 0.135); f.x = mix(f.from[0], x, ease(e * 1.3)); f.y = mix(f.from[1], y, e * e); f.s = mix(f.s0, s, e); f.red = 0; if (e >= 1) lands(f); }
  }
  up = up.filter((f) => f.state !== "in"); for (const f of gone) { f.t += dt; const e = ease(f.t / 0.26), x = ptr.on && !pilot ? ptr.cx : f.from[0], y = ptr.on && !pilot ? ptr.cy : f.from[1] + 60 * U; f.x = mix(f.from[0], x, e); f.y = mix(f.from[1], y, e); f.s = f.s0 * (1 - e); } gone = gone.filter((f) => f.t < 0.26);
  for (const c of train.cars) { c.vy += (-c.y * 420 - c.vy * 13) * dt; c.y += c.vy * dt; for (const q of c.load) q.t += dt; }
}
function falls(f, len) { f.state = "drop"; f.t = 0; f.len = len; f.from = [f.x, f.y]; f.s0 = f.s; }
/** It lies in the wagon and is counted. */
function lands(f) {
  const c = car(), n = f.k + 1; f.state = "in"; c.load.push({ k: f.k, R: f.R, t: 0 }); landed++; c.vy -= 0.55; sfx.thud(0.55); sfx.ding(n + 1); say("n" + n); buzz(18); const [x, y] = above(at, f.k, 0.1); burst(x, y, 9, 260 * U, [0xffffff, GREEN, 0xfff0a8], { life: 0.45, size: 2.3 * U, g: 500 * U, up: 60 * U }); const p = above(at, f.k, 0.5); pops.push({ n, x: p[0], y: p[1], t: 0, rgb: f.bot ? 0xffd24a : 0xffffff });
}

/* ---------- what the hand shows ---------- */
/** The end of the k-th raised finger, when m of them count. */
function tip(k, m) {
  if (pilot) { const p = ghost.hand && demoTips(ghost.hand, Math.max(1, ghost.n))[Math.min(k, ghost.n - 1)]; return p ? [p[0], p[1]] : [ghost.x, ghost.y - 120 * U]; }
  const w = which(m), f = ORDER.filter((q) => w.includes(q))[k] ?? 1, p = ptr.pts[TIPS[f]]; return [p[0], p[1]];
}
/** [how many fingers, is it the right number: 2 yes, 1 it may be, 0 no] */
function sees(n) { if (pilot) { const m = clamp(Math.floor((pt - 0.35) / 0.46), 0, n); return [m, m === n ? 2 : 0]; } if (!count.on) return [0, 0]; const s = shows(n); return [s ? n : count.n, s]; }
/** A big wagon takes any number that fits; counting the fruit in a wagon shows nothing but numbers at the fingers. */
function sight(c, n) { if (pilot) return sees(n); if (!c.big) return sees(n); const m = count.on ? count.n : 0; return [m, m && m <= n ? shows(m) : 0]; }
/** Somebody there? If not, a hand appears and plays, so that one sees how it goes. */
function who(dt) {
  if (ptr.on) { here += dt; away = 0; } else { away += dt; if (away > 0.7) here = 0; } const wait = knows ? 7 : 1.4;
  if (pilot && here > 0.15) { pilot = false; stuck = 0; if (train.cars.some((c) => c.shown)) again(); else if (phase === "ask") { raise(0); hold = 0; car().first = -1; } } else if (!pilot && lv.ready && phase === "ask" && t > wait && away > wait && !car().wait) { pilot = true; pt = 0; hush(); }
  if (pilot && phase === "ask") pt += dt; const x = ptr.on ? ptr.cx : me.x, y = ptr.on ? ptr.cy : me.y; me.x = x; me.y = y; me.a += ((ptr.on || pilot ? 1 : 0) - me.a) * Math.min(1, dt * 6);
}
function asks(dt) {
  const c = car(), n = need(); if (c.wait) return c.less ? takes(dt) : brings(dt); const [m, ok] = sight(c, n); if (count.n !== c.first) c.moved = true; if (c.big && m !== c.lot) { c.lot = m; hold = 0; } if (!c.count) raise(m); const flown = c.count || (up.length === (c.big ? m : n) && up.every((f) => f.t > 0.4));
  if (ok && flown && (pilot || c.moved || (ok === 2 && t > 1.6))) hold += dt / (pilot ? 0.7 : c.big ? (ok === 2 ? 0.8 : 1.5) : ok === 2 ? 0.5 : 1.3); else hold = Math.max(0, hold - dt * 3); if (hold >= 1) return lets();
  if (pilot) return; stuck = hold > 0 ? stuck : stuck + dt; const quiet = time - spoken; wrong = ptr.on && !ok && m && count.steady > 0.9 ? wrong + dt : 0;
  if (wrong > 0.35 && quiet > 2.6 && t > 1.2) { spoken = time; tell(m > n ? (m === n + 1 ? "kam" : "zyada") : m === n - 1 ? "ek_aur" : "aur"); }
  else if (ptr.on && !m && t > 3.4 && quiet > 4.5) { spoken = time; tell(count.steady > 2 ? "ungli" : "khol"); } else if (!ptr.on && away > 3 && quiet > 9) { spoken = time; tell("haath"); }
  if (stuck > 6 && ptr.on) helped = true; if (!c.count && !c.lit && stuck > 3.5) c.lit = 1;
}
/** The number is right: they drop, one after the other. */
function lets() { const c = car(); c.lot = c.count ? 0 : up.length; c.shown = pilot; phase = "drop"; t = 0; landed = 0; hush(); later = []; sfx.swish(0.5); if (!pilot && !knows) { knows = true; keep(); } }
const BEAT = 0.54;
/** The fruit that was there already is counted, one hops after the other, and then the number comes on its place. */
function tells() {
  const c = car(), beat = 0.44, k = c.told; if (k < c.n && t > 0.12 + k * beat) { const f = c.load[k]; c.told++; f.t = 0; c.vy -= 0.3; sfx.ding(k + 2); say("n" + (k + 1)); buzz(14); const p = above(at, f.k, 0.5); pops.push({ n: k + 1, x: p[0], y: p[1], t: 0, rgb: 0xffffff }); burst(p[0], p[1] + 20 * U, 6, 200 * U, [0xffffff, 0xfff0a8], { life: 0.4, size: 2 * U, g: 400 * U, up: 40 * U }); }
  if (c.told < c.n || t < 0.12 + c.n * beat + 0.2) return; if (!c.full) { c.full = true; c.since = t; sfx.clunk(0.7); c.vy -= 0.5; const p = plateAt(c, at); burst(p[0], p[1], 14, 300 * U, [0xffffff, GREEN, 0xffd24a], { life: 0.5, size: 2.6 * U, g: 300 * U }); } if (t > c.since + 0.55) { if (c.less) { phase = "sum"; t = 0; sfx.hitBig(); arm.to = -1.6; if (H) H.pose("open", 300); } else onwards(); }
}
function drops() { const c = car(); if (c.count) return tells(); const n = need(); for (const f of up) if (f.state === "up" && t > 0.04 + (f.k - c.base) * BEAT) falls(f, 0.2); if (landed >= n && t > 0.3 + n * BEAT + (c.big ? 0.05 : 0.28)) { if (c.big && c.load.length < c.n) return more(); c.full = true; if (c.bot) { phase = "sum"; t = 0; tell(`s${c.bot}${n}`, 0.12); sfx.hitBig(); arm.to = -1.6; if (H) H.pose("open", 300); } else onwards(); } }
/** A big wagon isn't full yet: what else? */
function more() { const c = car(); phase = "ask"; t = hold = stuck = wrong = 0; pt = 0; c.base = c.load.length; c.lot = 0; c.first = count.on ? count.n : -1; c.moved = false; up = []; spoken = time; tell(c.n - c.base === 1 ? "ek_aur" : "aur", 0); }
/** The robot's hand comes down and takes some away. */
function takes(dt) {
  const c = car(), q = (c.wait += dt), k = c.less; if (!H) { if (q > 6) { c.load.length = c.n; left(c); } return; } arm.to = q > 2.1 ? -1.6 : 0; const s = c.step || 0;
  if (s < 1 && q > 0.55) { c.step = 1; H.pose(SIGN[k], 420); sfx.servo(0.7, 1.1, 0.22); }
  if (s === 1 && q > 1) { c.step = 2; for (let i = 0; i < k; i++) { const l = c.load.pop(), [x, y] = above(at, l.k, 0.135), f = born(i, x, y, true); f.R = l.R; f.s = 1; f.state = "rise"; up.push(f); } }
  for (const f of up) if (f.state === "rise") { f.t += dt; const e = ease((f.t - f.k * 0.13) / 0.42), [x, y] = nail(f.k); if (e > 0 && !f.off) { f.off = true; sfx.pop(0.7 + f.k * 0.08); c.vy += 0.2; } f.x = mix(f.from[0], x, e); f.y = mix(f.from[1], y + big(f.good) * 0.8, e) - Math.sin(e * PI) * 30 * U; }
  if (s === 2 && q > 2.1) { c.step = 3; tell("le"); } if (q > 2.95) { up = []; left(c); }
}
const left = (c) => { c.wait = 0; c.first = count.n; c.moved = false; t = 0; stuck = 0; spoken = time; tell("k_bache", 0); };
/** The robot's hand comes down and brings its part. */
function brings(dt) {
  const c = car(), q = (c.wait += dt), k = c.bot; if (!H) { if (q > 6) { for (let i = 0; i < k; i++) c.load.push({ k: i, R: upright(), t: 0 }); c.wait = 0; c.first = count.n; c.moved = false; t = stuck = 0; } return; } arm.to = 0; const s = c.step || 0;
  if (s < 1 && q > 0.55) { c.step = 1; H.pose(SIGN[k], 420); sfx.servo(0.7, 1.1, 0.22); }
  if (s === 1 && q > 1) { c.step = 2; for (let i = 0; i < k; i++) { const [x, y] = nail(i); up.push(born(i, x, y, true)); } sfx.pop(0.8); }
  for (const f of up) if (f.state === "hang") { const [x, y] = nail(f.k); f.x = x; f.y = y + big(f.good) * 0.8; f.s = over((q - 1) / 0.3); if (q > 1.75 + f.k * BEAT) { falls(f, 0.34); landed = 0; } }
  if (s === 2 && q > 1.75 + k * BEAT + 0.55) { c.wait = 0; c.first = count.n; c.moved = false; t = 0; stuck = 0; spoken = time; tell(need() === 1 ? "ek_aur" : "aur", 0); }
}
/** The end of the robot's finger that carries fruit k. */
function nail(k) { const i = [7, 10, 13, 16, 19][k], p = H.m.parts.f3, q = H.point(i, [p.mid[0], p.mid[1], p.mid[2] + p.r * 0.85]), s = seen(q[0], q[1], q[2]); return [s[0], s[1]]; }
function onwards() {
  const c = car(), last = at === train.cars.length - 1; arm.to = -1.6; if (H) H.pose("relax", 200); if (!pilot) { const p = above(at, 0, 0.35); lv.got(0, p[0], p[1], GOODS[c.good]); } if (last) return finish(); if (!pilot && !job.fast && Math.random() < 0.45) tell(any(["shab", "waah", "badhiya"]), 0.05); at++; phase = "go"; t = 0; up = []; run(stop(at), job.fast ? 0.62 : 1.25, "step"); if (!job.fast) sfx.whistle(0.16, 0.55);
}
function asked() {
  const c = car(); phase = "ask"; t = 0; hold = stuck = wrong = 0; helped = false; pt = 0; spoken = time; c.first = count.on ? count.n : -1; c.moved = false; c.base = c.bot; c.lot = 0; up = [];
  if (c.bot || c.less) { c.wait = 0.001; c.step = 0; if (c.bot) tell("q" + c.n, 0.05); } else tell(c.count ? "k_" + c.good : c.big ? "bhar" : c.good + c.n, 0.05);
}

/* ---------- the whole train is full ---------- */
function finish() { if (pilot || away > 2) { if (!pilot) lv.win(1.4); phase = "leave"; t = 0; run(pos + train.cars.length + 2.2, 2.6, "out"); sfx.whistle(0.4, 0.7); return; } phase = "curl"; t = 0; v = 0; lv.win(RIDE + 1.5); tell("poori", 0.1); sfx.whistle(0.7, 0.8); spot.x = me.x; spot.y = me.y; for (const k of [0, 0.35, 0.7]) later.push([k + 0.2, () => burst(rand(0.2, 0.8) * W, HH * 0.3, 26, 620 * U, PARTY, { life: 1.6, size: 4.2 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 160 * U })]); }
const RIDE = 6.4;                                        // so long it runs around the hand before the stars come
/** All the steam at once. */
function steam() { const p = chimney(); if (p) for (let i = 0; i < 9; i++) puff(p[0], p[1], rand(-60, 60) * U, rand(-190, -60) * U, 8 * U, rand(50, 95) * U, rand(0.8, 1.5), 0.7, 0xffffff, 0xd6dbe2, { up: 60 * U, z: p[3] }); }
const middle = () => ((pos + 1 + pos - (train.cars.length - 1)) / 2) * STEP;
function parties(dt) {
  const mid = middle();
  if (phase === "curl") { curl = clamp(t / 1.5, 0, 1); cam = mid * ease(t / 1.5); if (curl >= 1) { phase = "party"; t = since = 0; gear = 3; sfx.whistle(0.3, 0.7); tell("tez", 0.35); } }
  else if (phase === "party") {
    if (ptr.on && count.steady > 0.28 && count.n !== gear) { gear = count.n; since = t; if (!gear) { sfx.whistle(0.6, 0.9); steam(); } }                                      // a fist stops it
    const aim = !ptr.on ? 3 : t > 26 ? 3.4 : [0, 1.2, 2.2, 3.3, 4.6, 6.2][gear]; v += clamp(aim - v, -dt * 6, dt * 2.4); const r = mid - cam, turn = Math.round(r / LAP); if (t > RIDE + 0.6 && r - turn * LAP >= 0 && r - turn * LAP < 0.5) { cam += turn * LAP; phase = "uncurl"; t = 0; sfx.whistle(0.5, 0.8); } }
  else { v = Math.min(6.5, v + dt * 2.6); curl = 1 - clamp(t / 1.25, 0, 1); if (curl <= 0 && reach(train.cars.length - 1) * C.size > W / 2 + C.size * 1.6) { v = 0; phase = "gone"; } }
}
function keep() { try { localStorage.setItem(KEY, JSON.stringify({ m: mode, k: knows })); } catch {} }
function set(m) { mode = m; for (const k in buttons) buttons[k].classList.toggle("on", k === m); if (m === "jod") robot(); }
let asking = false;
async function robot() { if (H) return; loadVoice("rail2"); if (asking) return; asking = true; const h = await loadHand(); asking = false; if (!alive || H) return h.drop(); H = h; H.dye = { paint: 0xffbd12, paint2: 0x17181c, amber: GREEN, tail: GREEN, lamp: GREEN }; H.glow = { amber: 1.6, tail: 1.6, lamp: 1.6 }; arm.y = -1.6; arm.vy = 0; }
function choose(m) { if (!ready || m === mode) return; set(m); keep(); lv.start(1e9); }

/* ---------- one frame ---------- */
export function frame(now, real) {
  if (!ready || !train) { begin(now); front(now, real); cutHand(); behind(() => room(0.25, [])); end(); return; } const pass = Math.min(real, 0.05), dt = lv.paused ? 0 : pass; layout(); time += dt; t += dt; counting(dt); who(dt); showing(dt);
  if (phase === "come" || phase === "go") { if (!go && lv.ready && t > (job.fast ? 0.05 : 0.2)) asked(); } else if (phase === "ask") asks(dt); else if (phase === "drop") drops(); else if (phase === "sum") { if (t > 2.6) onwards(); } else if (phase === "leave") { if (!go) { if (lv.playing) arrive(true); else phase = "gone"; } } else if (phase && phase !== "gone") parties(dt);
  lv.hold = pilot || phase !== "ask" || !!car()?.wait; for (const c of train.cars) if (c.full && c.plate < 1) c.plate = Math.min(1, c.plate + dt * 3.4);
  rolls(dt); see(dt); reaches(dt); hangs(dt); moveParts(dt); moveSmoke(dt); for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 1);
  for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); if (typeof l[1] === "function") l[1](); else say(l[1]); }
  picture(now, dt, pass);
}
/** How far up the hand reaches, the player's or the one that shows how. */
function handTop() { if (!ptr.on) return ghost.a > 0.3 && ghost.hand ? Math.min(...demoTips(ghost.hand, 5).map((q) => q[1])) : HH; let y = HH; for (const i of TIPS) y = Math.min(y, ptr.pts[i][1]); return y; }
/** From where the track is seen: straight before the player, or as a ring around the hand. */
function see(dt) {
  low += ((mode === "jod" && phase !== "leave" ? 1 : 0) - low) * Math.min(1, dt * 3); const e = ease(curl), small = 54 * U; const base = HH * mix(0.415, 0.53, low), want = curl || !(ptr.on || pilot) ? 0 : clamp((base + 0.35 * Z + 16 * U - handTop()) / (120 * U), 0, 1), full = Z * (1 - 0.22 * crowd); crowd += clamp(want - crowd, -dt * 0.5, dt * 0.9);
  C.size = full * (small / full) ** e; C.Q = facing(mix(-0.2, 0, e), mix(0.4, 0.46, e)); C.k = curl > 0 ? Math.max(1e-4, ease(clamp(curl * 1.06, 0, 1))) / RADIUS : 0; if (curl >= 0.985) C.k = 1 / RADIUS;
  if (curl > 0) { const k = Math.min(1, dt * (ptr.on ? 9 : 2)), x = ptr.on ? clamp(ptr.cx, W * 0.4, W * 0.6) : W / 2, y = ptr.on ? clamp(ptr.cy, HH * 0.34, HH * 0.74) : HH * 0.52; spot.x += (x - spot.x) * k; spot.y += (y - spot.y) * k; }
  const c = rotate(C.Q, [0, RADIUS, 0]), sway = curl ? 0 : Math.sin(time * 0.7) * 0.6 * U; C.x = mix(W / 2, spot.x - c[0] * C.size, e); C.y = mix(base - 1.36 * (Z - full) + sway, spot.y + c[1] * C.size, e); C.z = -c[2] * C.size * e;
}
/** The robot's arm: a spring from above, and it is never quite still. */
function reaches(dt) {
  if (!H) return; for (let q = dt; q > 0; q -= 0.008) { const h = Math.min(q, 0.008); arm.vy += ((arm.to - arm.y) * 62 - arm.vy * 11) * h; arm.y += arm.vy * h; } const size = 172 * U; H.floor = HH * 3;
  Object.assign(H.at, { x: W / 2 + 6 * U + Math.sin(time * 0.9) * 4 * U, y: HH * 0.028 + arm.y * size + Math.sin(time * 1.3) * 3 * U, z: 0, size, yaw: 0.16 + Math.sin(time * 0.6) * 0.07, tip: -0.12 + Math.sin(time * 1.1) * 0.03, lean: Math.sin(time * 0.8) * 0.03, bend: 0.04, side: 0, roll: 0 }); H.move(dt);
}
/** The hand that shows how: it plays while nobody is there, and stands beside as help when somebody finds no way. */
function showing(dt) {
  const help = helped && phase === "ask" && !pilot, on_ = (pilot && (phase === "ask" || phase === "drop") && !(phase === "ask" && car().wait)) || help; ghost.a += ((on_ ? 1 : 0) - ghost.a) * Math.min(1, dt * 7); const n = phase === "drop" || help ? need() : clamp(Math.floor((pt - 0.35) / 0.46), 1, need()); if (on_) ghost.n = n;
  const side = help ? (me.x > W / 2 ? 0.2 : 0.8) : 0.5; ghost.x = W * side; ghost.y = HH * (help ? 0.83 : 0.77) + Math.sin(time * 1.7) * 3 * U; ghost.big = (help ? 84 : 124) * U;
}
const LIST = [];
function picture(now, dt, pass) {
  const ring = C.k > 0 && curl > 0.3, all = LIST, sides = []; all.length = 0; begin(now); front(now, pass); const back = () => behind(() => room(ring ? 0.36 : 0.44, [[W / 2, C.y - 0.9 * C.size, 280 * U, 0xffeccc, 0.75], [me.x, me.y, 190 * U, 0xfff0da, 0.75 * me.a]]));         // the room comes last, behind it all
  if (ghost.a > 0.02) ghost.hand = demoSign(ghost.n, ghost.x, ghost.y, ghost.big, view.facing === "user", ghost.a * 0.98);
  drawSmoke(false); const edge = W / 2 / C.size + 1.5, open = C.k ? Math.min(12.6, PI / C.k + 1e-3) : edge, first = Math.ceil((cam - open - off) / PIECE), lastP = Math.floor((cam + open - off) / PIECE - 1e-6), bend = C.k ? [0, 0, 0, C.k] : null;
  for (let i = first; i <= lastP; i++) all.push(bit(on(i * PIECE + off - cam), "track", [0, 0, 0], train.dye, { casts: false, bend }));
  const near = (r) => (C.k ? Math.abs(r) < Math.min(14, PI / C.k + (curl > 0.985 ? 1 : 0)) : Math.abs(r) < edge + 0.4), re = reach(-1); if (near(re)) engine(all, on(re));
  train.cars.forEach((c, i) => {
    const r = reach(i); if (!near(r)) return; const o = on(r), b = on(r, c.y), plate = { paint: BLUE }; all.push(bit(b, "wagon", [0, 0, 0], c.dye, LIT)); if (ring) { all.push(bit(b, "side", [0, 0, 0], c.dye, LIT), bit(o, "pairs", [0, 0, 0], c.dye)); if (c.load.length) all.push(bit(b, "load" + c.load.length, [0, 0, 0], { paint: GOODS[c.good] })); } else { wheels(all, o, "small", -0.56, SMALL, c.dye); wheels(all, o, "small", 0.56, SMALL, c.dye); sides.push(bit(b, "side", [0, 0, 0], c.dye, { far: true, glow: LIT.glow })); }
    const mine = i === at && phase === "ask" && !c.wait && !c.count, beat = mine && !hold ? 1 + 0.1 * Math.max(0, Math.sin(time * 5)) ** 3 : 1, sign = bit(b, "n" + c.n, [0, -0.535, 0.59], plate); sign.size *= beat; if (ring) all.push(sign); else if (c.plate > 0.02) { const e = c.plate < 1 ? over(c.plate) : 1; if (e !== 1) { const m = rotate(b.Q, T.parts["n" + c.n].mid), d = sign.size * (1 - e); sign.x += m[0] * d; sign.y -= m[1] * d; sign.z += m[2] * d; sign.size *= e; } sides.push({ ...sign, far: true }); }
    if (!ring && c.lit && Math.abs(r) < edge) for (let k = 0; k < c.room; k++) { const [x, y] = place(c.room, k), full = c.load.some((q) => q.k === k), over_ = up.some((f) => f.k === k && f.state === "up" && f.t > 0.25), p = i === at && phase === "ask" && !full ? 0.5 + 0.5 * Math.sin(time * 4.4 - k * 0.9) : 0; all.push(bit(b, "cup", [x, y, BED], { lamp: full ? GREEN : AMBER }, { glow: { lamp: full ? 0.7 : 0.45 + p * 0.8 + (over_ ? 0.6 : 0) }, casts: false })); }
  });
  if (!ring) straight(all, sides, now, back); else around(all, now, back);
  if (phase === "sum") sum(now); for (const p of pops) { const e = over(p.t / 0.22); number(p.n, p.x, p.y - ease(p.t) * 46 * U, 54 * U * e, clamp((1 - p.t) * 3, 0, 1), 0, p.rgb); } fingersUp(dt); drawSmoke(true); drawParts(); lv.frame(pass); drawIcons(now); end();
}
/** The wagon stands before the player: first the train, then the fruit in it, then the front side of the wagons. */
function straight(all, sides, now, room) {
  if (H && arm.y > -1.5) H.list(all); models(all, now); const lie = [];
  train.cars.forEach((c, i) => { if (Math.abs(reach(i)) > W / 2 / C.size + 1.2) return; if (c.lit) for (let k = 0; k < c.n; k++) if (!c.load.some((q) => q.k === k) && i === at && phase === "ask") { const [x, y, s] = above(i, k, 0.03); glow(x, y, 34 * U * s, AMBER, 0.2 + 0.14 * Math.sin(time * 4.4 - k * 0.9)); } for (const q of [...c.load].sort((a, b) => a.k - b.k)) { const sq = Math.exp(-q.t * 9) * Math.cos(q.t * 30) * 0.12, [x, y, s] = above(i, q.k, 0.135 - sq * 0.3); lie.push({ x, y, s, R: q.R, good: c.good, red: 0 }); } });
  solids(F.set); for (const f of [...lie, ...up.filter((f) => f.state === "drop")]) fruit(f); solidsEnd(); if (sides.length) models(sides, now); train.cars.forEach((c, i) => { if (!c.count || c.plate > 0.4 || Math.abs(reach(i)) > W / 2 / C.size + 0.4) return; const [x, y, k] = plateAt(c, i), mine = i === at && phase === "ask" && !c.wait, w = 66 * U * k * (1 - c.plate * 2.4) * (mine && !hold ? 1 + 0.08 * Math.max(0, Math.sin(time * 5)) ** 3 : 1); draw(plates[2], x, y, w, w); });
  if (!ptr.on || (!pilot && handTop() < C.y + 0.4 * C.size)) cutHand(); room();                                    // the hand is nearer than the train
  const air = [...gone, ...up.filter((f) => f.state !== "drop")]; if (air.length) { for (const f of air) if (f.state === "up") glow(f.x, f.y, 40 * U * f.s, 0xfff2c8, 0.16 + 0.3 * hold); solids(F.set); for (const f of air) fruit(f); solidsEnd(); }
}
const fruit = (f) => { const g = FRUIT[f.good]; if (f.s > 0.02) solid(F.things[f.good], 0, f.x, f.y, big(f.good) * f.s, f.R, g.gloss, 1, f.red ? [1, 0.12, 0.08, f.red] : null); };
/** The train runs around the hand: what is behind it, the hand out of the camera's picture, what is before it. */
function around(all, now, room) { const back = [], front = []; for (const q of all) { const m = rotate(q.Q, T.parts[q.part].mid); (q.z + m[2] * q.size < 0 ? back : front).push(q); } models(back, now); cutHand(); room(); models(front, now); }
/** Where the number of a wagon is on the screen. */
function plateAt(c, i) { const o = on(reach(i), c.y), p = bit(o, "cup", [0, -0.56, 0.59]); return seen(p.x, p.y, p.z); }
/** 2 + 3 = 5, over the wagon and beside the buttons. */
function sum(now) {
  const c = car(), list = c.less ? [["n" + c.had, 0xffc21c], ["minus", 0xffffff], ["n" + c.less, 0x2f7af5], ["equal", 0xffffff], ["n" + c.n, 0x27c46a]] : [["n" + c.bot, 0xffc21c], ["plus", 0xffffff], ["n" + need(), 0x27c46a], ["equal", 0xffffff], ["n" + c.n, 0xf0323c]], gap = Math.min(64 * U, (W - 96 * U) / 4.9), out = 1 - ease((t - 2.25) / 0.3), y = Math.max(108 * U, above(at, 0, 1.02)[1]);
  models(list.map(([part, paint], i) => { const e = over((t - 0.12 - i * 0.24) / 0.3) * out; return e > 0.02 ? { m: T, part, x: W / 2 + 26 * U + (i - 2) * gap, y: y - 5 * U * Math.sin(time * 2.4 + i), z: 0, size: gap * (i === 4 ? 3 : 2.45) * e, Q: facing(-0.14, 0.12), dye: { paint }, glow: LIT.glow, far: true } : null; }).filter(Boolean), now);
}
/** A number at every raised finger. They go on from what the robot has brought: 3, 4, 5. */
function fingersUp(dt) {
  const c = train.cars[at], m = phase === "ask" && !c.wait ? (c.count ? sees(c.n)[0] : up.length) : phase === "drop" ? (c.count ? c.n : need()) : phase === "party" && ptr.on ? count.n : 0;
  for (let k = 0; k < 5; k++) { const q = (marks[k] ||= { a: 0, x: 0, y: 0 }), onIt = k < m && (pilot || ptr.on) && (phase === "party" || c.count || up.some((f) => f.k === c.base + k && f.state === "up")); q.a += ((onIt ? 1 : 0) - q.a) * Math.min(1, dt * (onIt ? 12 : 16)); if (onIt) { const [x, y] = tip(k, m); if (q.a < 0.2) { q.x = x; q.y = y; } q.x += (x - q.x) * Math.min(1, dt * 26); q.y += (y - q.y) * Math.min(1, dt * 26); q.n = phase === "party" || c.count ? k + 1 : c.base + k + 1; q.red = phase !== "party" && !c.count && q.n > c.n; } if (q.a > 0.03) { const s = 30 * U * over(q.a); const y = q.y - 22 * U, w = 50 * U * over(q.a); draw(plates[q.red ? 1 : 0], q.x, y, w, w, 0, Math.min(1, q.a * 1.5)); number(q.n, q.x, y + 1 * U, s, q.a); } }
}
/** Small round plates of enamel, blue and red, for the numbers at the fingertips, and one with a question for a wagon without a number. */
function enamel() {
  const all = region(paint(384, 128, (c) => [["#4d86ff", "#1740c4"], ["#ff6a5c", "#c4141c"], ["#4d86ff", "#1740c4"]].forEach(([a, b], i) => {
    const x = 64 + i * 128, disc = (r, f) => { c.beginPath(); c.arc(x, 64, r, 0, 7); c.fillStyle = f; c.fill(); }, g = c.createRadialGradient(x - 14, 44, 4, x, 64, 48); g.addColorStop(0, a); g.addColorStop(1, b); c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 9; c.shadowOffsetY = 3; disc(50, "#fff"); c.shadowColor = "transparent"; disc(43, g); if (i === 2) { c.fillStyle = "#fff"; c.font = "700 74px Baloo, Geist, sans-serif"; c.textAlign = "center"; c.fillText("?", x, 90); }
    const h = c.createLinearGradient(0, 20, 0, 62); h.addColorStop(0, "rgba(255,255,255,.42)"); h.addColorStop(1, "rgba(255,255,255,0)"); c.beginPath(); c.ellipse(x, 42, 32, 19, 0, 0, 7); c.fillStyle = h; c.fill();
  })), { mip: true }); return Object.assign([0, 1, 2].map((i) => cut(all, i * 128, 0, 128, 128)), { all });
}

/* ---------- open and close ---------- */
export async function open() {
  alive = true; ready = false; own = job = null; icons = []; T = F = H = train = null; ghost.hand = null; time = way = v = cam = off = curl = low = 0; phase = ""; t = 0; at = trains = 0; up = []; gone = []; pops = []; later = []; marks = []; hold = stuck = wrong = 0; spoken = 0; helped = pilot = false; here = 0; away = 0; ghost.a = me.a = crowd = 0; arm.y = -1.6; arm.vy = 0; clearParts(); clearSmoke(); openCount(); layout(); me.x = W / 2; me.y = HH * 0.75;
  mode = "ginti"; knows = false; try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s.m === "jod") mode = "jod"; knows = !!s.k; } catch {}
  const box = el("div.sets"); buttons = {}; for (const [k, face] of [["ginti", "1"], ["jod", "+"]]) buttons[k] = el("button.round" + (k === mode ? ".on" : ""), { air: () => choose(k), text: face, label: k === "ginti" ? "Ginti" : "Jod", point: true }, box);
  loadVoice("rail"); loadVoice("rail3"); readySmoke(); openFront(); openScore();
  const [m, f] = await Promise.all([loadModel("rail"), orchard(() => alive, Object.keys(GOODS)), mode === "jod" ? robot() : 0, loadDemo(), document.fonts.load("700 74px Baloo", "?")]); if (!alive) { dropModel(m); fell(f); return; } T = m; F = f; plates = enamel(); await lv.open(); ready = alive;
}
export function close() { alive = ready = false; closeFront(); lv.close(); hush(); dropModel(T); fell(F); H?.drop(); dropDemo(); if (plates) drop(plates.all); T = F = H = plates = train = null; closeModels(); closeScore(); dropSmoke(); clearParts(); up = []; gone = []; buttons = {}; phase = ""; }
export function resize() { layout(); lv.resize(); }
export const look = { dim: 0 };
export const debug = () => ({ ready: ready && !!phase, on: ptr.on, phase, mode, trains, t: +t.toFixed(2), at, n: train?.cars[at]?.n, need: train ? need() : 0, bot: train?.cars[at]?.bot, count: !!train?.cars[at]?.count, big: !!train?.cars[at]?.big, wait: !!train?.cars[at]?.wait, up: up.length, hold: +hold.toFixed(2), sees: count.n, load: train?.cars.map((c) => c.load.length), pilot, helped, pos: +pos.toFixed(2), curl: +curl.toFixed(2), ghost: +ghost.a.toFixed(2), crowd: +crowd.toFixed(2), gear, v: +v.toFixed(1), lv: lv.debug() });
/** For the tests and the pictures. */
export const test = {
  lv, choose, look: (n, m) => plan(n, m), get job() { return job; }, plan: (cars, m = mode) => { if (m !== mode) set(m); own = { ...plan(1, m), cars, seconds: 60 }; knows = true; lv.start(1); own = null; }, stand: () => { go = null; pos = stop(at); later = []; asked(); }, pilot: () => { pilot = true; pt = 0; },
  fill: () => { for (const c of train.cars) { if (!c.load.length) for (let k = 0; k < c.n; k++) c.load.push({ k, R: upright(), t: 9 }); c.full = true; } at = train.cars.length - 1; pos = at; go = null; up = []; pilot = false; }, party: () => { test.fill(); away = 0; finish(); }, get C() { return C; }, get H() { return H; }, at: (n) => { at = n; pos = n; go = null; }, speed: (q) => { v = q; }, set: (o) => { if ("curl" in o) curl = o.curl; if ("cam" in o) cam = o.cam; if ("pos" in o) pos = o.pos; if ("phase" in o) { phase = o.phase; t = o.t || 0; } },
};

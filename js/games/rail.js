// Ginti Rail: counting with the fingers. A small steam train, like a real toy, comes through the room. Every wagon has a number
// on its side and as many glowing places. The player holds up that many fingers: out of every fingertip comes a fruit and
// hangs over its place, and once the number is right they drop in one after the other, counted aloud. When the train is full,
// the rails curl up into a ring and it runs around the player's own hand.
// Later a robot helps: its hand brings some of the fruit, the player adds the rest, and the wagon says 2 + 3 = 5.
import { stage, begin, end, room, draw, drop, glow, cutOut, under, region, part as cut, paint, openFingers } from "../engine/gl.js";
import { models, loadModel, dropModel, closeModels, facing, about, after, rotate, seen } from "../engine/model.js";
import { solids, solid, solidsEnd, turned, spin } from "../engine/solid.js";
import { openCount, counting, count, shows, which } from "../engine/count.js";
import { openScore, closeScore, number } from "../engine/score.js";
import { ptr, whole } from "../engine/pointer.js";
import { burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { puff, moveSmoke, drawSmoke, readySmoke, dropSmoke, clearSmoke } from "../engine/smoke.js";
import { sheet } from "../engine/assets.js";
import { quality } from "../engine/quality.js";
import { loadVoice, say, hush } from "../engine/voice.js";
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
/** What the wagons ask for, every train a little harder than the one before. With the robot: [what it brings, what the player adds]. */
const GINTI = [[1, 2, 3], [2, 4, 3, 1], [3, 5, 2, 4]], JOD = [[[1, 1], [2, 1], [1, 2]], [[2, 2], [3, 1], [1, 3], [2, 1]], [[3, 2], [1, 4], [2, 3], [4, 1]]];
const KEY = "shahzad.rail", AMBER = 0xffa51f, GREEN = 0x25e07c, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], BLUE = 0x1c49c8, TIPS = [4, 8, 12, 16, 20], ORDER = [1, 2, 3, 4, 0], SIGN = ["fist", "point", "v", "three", "four", "open"];

let T = null, F = null, H = null, S = null, plates = null, alive = false, W = 0, HH = 0, U = 1, Z = 160, time = 0;
let mode = "ginti", stages = { ginti: 0, jod: 0 }, knows = false, trains = 0, train = null, at = 0, phase = "", t = 0, buttons = {}, plans = null;
let pos = 0, go = null, way = 0, v = 0, cam = 0, off = 0, curl = 0, low = 0, spot = { x: 0, y: 0 };         // where the train is, how far it has rolled, how fast, and what the player sees of the track
let up = [], gone = [], hold = 0, stuck = 0, wrong = 0, spoken = 0, helped = false, landed = 0, pops = [], later = [], marks = [];
let crowd = 0, gear = 3, since = 0;                      // how much room the hand needs; how many fingers drive the train when it runs around the hand
let pilot = false, pt = 0, here = 0, away = 9; const ghost = { a: 0, n: 1, x: 0, y: 0, h: 1 }, me = { x: 0, y: 0, a: 0 };
const arm = { y: 0, vy: 0, to: -1, spin: 0 }, C = { x: 0, y: 0, z: 0, size: 160, Q: facing(-0.22, 0.4), k: 0 };
const tell = (id, delay = 0) => later.push([delay, id]), car = () => train.cars[at], need = () => { const c = car(); return c.n - c.bot; };
function layout() { W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); Z = 162 * U; }

/* ---------- the train ---------- */
function plan() {
  if (plans) return plans; const l = stages[mode]; if (mode === "ginti") return GINTI[l] || shuffled([1, 2, 3, 4, 5]).slice(0, 4); if (JOD[l]) return JOD[l];
  const out = []; for (const b of shuffled([1, 2, 3, 4, 5]).slice(0, 4)) out.push([any([2, 3, 4, 5].filter((a) => a + b > 4)), b]); return out;
}
/** The next train rolls in from the left. */
function arrive(quick = false) {
  const look = LOOKS[trains % LOOKS.length], goods = shuffled(Object.keys(GOODS)), dark = mode === "ginti" && !plans && stages.ginti > 3;
  train = { dye: { paint: look[0], paint2: look[1] }, cars: plan().map((p, i) => { const [bot, mine] = Array.isArray(p) ? p : [0, p]; return { n: bot + mine, bot, good: goods[i % goods.length], dye: { paint: look[2][i % 5], paint2: look[1] }, load: [], lit: dark ? 0 : 1, y: 0, vy: 0, tick: 0 }; }) };
  at = 0; pos = -2.3; off = (((off - cam) % PIECE) + PIECE) % PIECE; cam = curl = 0; up = []; gone = []; phase = "come"; t = 0; run(0, quick ? 2.2 : 2.7, "in"); tell(trains ? "agli" : "aayi", 0.15); later.push([0.9, () => sfx.whistle(0.5, 0.8)]); arm.to = -1.6;
}
function run(to, len, kind) { go = { from: pos, to, len, kind, t: 0 }; if (kind !== "in") sfx.clank(0.7); }
/** Moves the train along and lets it be heard: four breaths for every turn of the big wheels, and the gaps between the rails. */
function rolls(dt) {
  const was = pos; if (go) { go.t += dt; const q = clamp(go.t / go.len, 0, 1), e = go.kind === "in" ? 1 - (1 - q) ** 2.1 : go.kind === "out" ? q * q : ease(q); pos = mix(go.from, go.to, e); if (q >= 1) { const end = go.kind; go = null; if (end !== "out") { sfx.clank(0.6); if (end === "in") sfx.brakes(0.9); } } } else pos += (v * dt) / STEP;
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
function above(i, k, h) { const c = train.cars[i], [x, y] = place(c.n, k), p = bit(on(reach(i), c.y), "cup", [x, y, BED + h]); return seen(p.x, p.y, p.z); }

/* ---------- fruit ---------- */
const big = (good) => 0.152 * C.size * (FRUIT[good].size / 53), upright = () => { const a = rand(-0.5, 0.5), R = turned([Math.cos(a), 0, -Math.sin(a)], [0, 0.93, 0.36]); return spin(R, 0, rand(-0.4, 0.4), rand(-0.2, 0.2), 1); };
/** One more comes out of the fingertip at x, y. */
function born(k, x, y, bot = false) { return { k, good: car().good, x, y, from: [x, y], s: 0.1, R: upright(), t: 0, state: bot ? "hang" : "up", bot, turn: rand(-1, 1) }; }
/** As many hang over the wagon as fingers are up. */
function raise(m) {
  const c = car(); while (up.length > m) { const f = up.pop(); f.state = "back"; f.t = 0; f.from = [f.x, f.y]; f.s0 = f.s; gone.push(f); sfx.soft(); }
  while (up.length < m) { const k = up.length, [x, y] = tip(k, m); up.push(born(c.bot + k, x, y)); sfx.pop(0.85 + (c.bot + k) * 0.09); buzz(8); burst(x, y, 5, 190 * U, [0xffffff, GOODS[c.good]], { life: 0.35, size: 2.2 * U, g: 200 * U }); }
}
function hangs(dt) {
  const c = train?.cars[at]; if (!c) return;
  for (const f of up) {
    f.t += dt; const extra = f.k >= c.n; if (f.state === "up") {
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
  if (pilot) { const p = tips(Math.max(1, ghost.n))[Math.min(k, ghost.n - 1)] || [0.5, 0.2]; const [, , w, h] = ghost.box || [0, 0, 100, 100]; return [ghost.x + (p[0] - 0.5) * w, ghost.y + (p[1] - 0.5) * h]; }
  const w = which(m), f = ORDER.filter((q) => w.includes(q))[k] ?? 1, p = ptr.pts[TIPS[f]]; return [p[0], p[1]];
}
/** [how many fingers, is it the right number: 2 yes, 1 it may be, 0 no] */
function sees(n) { if (pilot) { const m = clamp(Math.floor((pt - 0.35) / 0.46), 0, n); return [m, m === n ? 2 : 0]; } if (!count.on) return [0, 0]; const s = shows(n); return [s ? n : count.n, s]; }
/** Somebody there? If not, a hand appears and plays, so that one sees how it goes. */
function who(dt) {
  if (ptr.on) { here += dt; away = 0; } else { away += dt; if (away > 0.7) here = 0; } const wait = knows ? 7 : 1.4;
  if (pilot && here > 0.15) { pilot = false; stuck = 0; if (phase === "ask") { raise(0); hold = 0; car().first = -1; } } else if (!pilot && phase === "ask" && t > wait && away > wait && !car().wait) { pilot = true; pt = 0; hush(); }
  if (pilot && phase === "ask") pt += dt; const x = ptr.on ? ptr.cx : me.x, y = ptr.on ? ptr.cy : me.y; me.x = x; me.y = y; me.a += ((ptr.on || pilot ? 1 : 0) - me.a) * Math.min(1, dt * 6);
}
function asks(dt) {
  const c = car(), n = need(); if (c.bot && c.wait) return brings(dt); const [m, ok] = sees(n); if (count.n !== c.first) c.moved = true; raise(m); const flown = up.length === n && up.every((f) => f.t > 0.4);
  if (ok && flown && (pilot || c.moved || (ok === 2 && t > 1.6))) hold += dt / (pilot ? 0.7 : ok === 2 ? 0.5 : 1.3); else hold = Math.max(0, hold - dt * 3); if (hold >= 1) return lets();
  if (pilot) return; stuck = hold > 0 ? stuck : stuck + dt; const quiet = time - spoken; wrong = ptr.on && !ok && m && count.steady > 0.9 ? wrong + dt : 0;
  if (wrong > 0.35 && quiet > 2.6 && t > 1.2) { spoken = time; tell(m > n ? (m === n + 1 ? "kam" : "zyada") : m === n - 1 ? "ek_aur" : "aur"); }
  else if (ptr.on && !m && t > 3.4 && quiet > 4.5) { spoken = time; tell(count.steady > 2 ? "ungli" : "khol"); } else if (!ptr.on && away > 3 && quiet > 9) { spoken = time; tell("haath"); }
  if (stuck > 5.5 && ptr.on) { helped = true; c.lit = 1; } if (!c.lit && stuck > 3.5) c.lit = 1;
}
/** The number is right: they drop, one after the other. */
function lets() { phase = "drop"; t = 0; landed = 0; hush(); later = []; sfx.swish(0.5); if (!pilot && !knows) { knows = true; keep(); } }
const BEAT = 0.54;
function drops() { const c = car(), n = need(); for (const f of up) if (f.state === "up" && t > 0.04 + (f.k - c.bot) * BEAT) falls(f, 0.2); if (landed >= n && t > 0.3 + n * BEAT + 0.28) { c.full = true; if (c.bot) { phase = "sum"; t = 0; tell(`s${c.bot}${n}`, 0.12); sfx.hitBig(); arm.to = -1.6; if (H) H.pose("open", 300); } else onwards(); } }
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
  const c = car(), last = at === train.cars.length - 1; arm.to = -1.6; if (H) H.pose("relax", 200); if (last) return finish(); if (!pilot && Math.random() < 0.45) tell(any(["shab", "waah", "badhiya"]), 0.05); at++; phase = "go"; t = 0; up = []; run(pos + 1, 1.25, "step"); sfx.whistle(0.16, 0.55);
}
function asked() { const c = car(); phase = "ask"; t = 0; hold = stuck = wrong = 0; helped = false; pt = 0; spoken = time; c.first = count.on ? count.n : -1; c.moved = false; if (c.bot) { c.wait = 0.001; c.step = 0; tell("q" + c.n, 0.05); } else tell(c.good + c.n, 0.05); }

/* ---------- the whole train is full ---------- */
function finish() { if (pilot || away > 2) { phase = "leave"; t = 0; run(pos + train.cars.length + 2.2, 2.6, "out"); sfx.whistle(0.4, 0.7); return; } phase = "curl"; t = 0; v = 0; tell("poori", 0.1); sfx.whistle(0.7, 0.8); spot.x = me.x; spot.y = me.y; for (const k of [0, 0.35, 0.7]) later.push([k + 0.2, () => burst(rand(0.2, 0.8) * W, HH * 0.3, 26, 620 * U, PARTY, { life: 1.6, size: 4.2 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 160 * U })]); }
/** All the steam at once. */
function steam() { const p = chimney(); if (p) for (let i = 0; i < 9; i++) puff(p[0], p[1], rand(-60, 60) * U, rand(-190, -60) * U, 8 * U, rand(50, 95) * U, rand(0.8, 1.5), 0.7, 0xffffff, 0xd6dbe2, { up: 60 * U, z: p[3] }); }
const middle = () => ((pos + 1 + pos - (train.cars.length - 1)) / 2) * STEP;
function parties(dt) {
  const mid = middle();
  if (phase === "curl") { curl = clamp(t / 1.5, 0, 1); cam = mid * ease(t / 1.5); if (curl >= 1) { phase = "party"; t = since = 0; gear = 3; sfx.whistle(0.3, 0.7); tell("tez", 0.35); } }
  else if (phase === "party") {
    if (ptr.on && count.steady > 0.28 && count.n !== gear) { gear = count.n; since = t; if (!gear) { sfx.whistle(0.6, 0.9); steam(); } }                                      // a fist stops it
    const aim = !ptr.on ? 3 : t > 26 ? 3.4 : [0, 1.2, 2.2, 3.3, 4.6, 6.2][gear]; v += clamp(aim - v, -dt * 6, dt * 2.4); const r = mid - cam, turn = Math.round(r / LAP); if (t > 8.2 && t - since > 3.6 && r - turn * LAP >= 0 && r - turn * LAP < 0.5) { cam += turn * LAP; phase = "uncurl"; t = 0; sfx.whistle(0.5, 0.8); } }
  else { v = Math.min(6.5, v + dt * 2.6); curl = 1 - clamp(t / 1.25, 0, 1); if (curl <= 0 && reach(train.cars.length - 1) * C.size > W / 2 + C.size * 1.6) { v = 0; stages[mode]++; next(); } }
}
/** After three trains of counting the robot joins in by itself. Whoever needed help stays where they are. */
function next() { trains++; if (mode === "ginti" && stages.ginti === 3 && !plans) { stages.ginti = 4; set("jod"); } keep(); arrive(); }
function keep() { if (plans) return; try { localStorage.setItem(KEY, JSON.stringify({ m: mode, s: stages, k: knows })); } catch {} }
function set(m) { mode = m; for (const k in buttons) buttons[k].classList.toggle("on", k === m); if (m === "jod") robot(); }
async function robot() { if (H) return; loadVoice("rail2"); const h = await loadHand(); if (!alive || H) return h.drop(); H = h; H.dye = { paint: 0xffbd12, paint2: 0x17181c, amber: GREEN, tail: GREEN, lamp: GREEN }; H.glow = { amber: 1.6, tail: 1.6, lamp: 1.6 }; arm.y = -1.6; arm.vy = 0; }
function choose(m) { if (!T || !F) return; plans = null; if (m === mode) { if (stages[m]) { stages[m] = 0; } else return; } hush(); later = []; set(m); keep(); if (pilot) pilot = false; if (curl > 0) { curl = 0; v = 0; next0(); return; } raise(0); for (const f of up) gone.push(f); up = []; phase = "leave"; t = 0; go = null; run(pos + train.cars.length + 2.2, 1.7, "out"); }
function next0() { trains++; arrive(true); }

/* ---------- one frame ---------- */
export function frame(now, real) {
  if (!alive || !T || !F || !train) { begin(now); room(0.25, []); end(); return; } const dt = Math.min(real, 0.05); layout(); time += dt; t += dt; counting(dt); who(dt); showing(dt);
  if (phase === "come" || phase === "go") { if (!go && t > 0.2) asked(); } else if (phase === "ask") asks(dt); else if (phase === "drop") drops(); else if (phase === "sum") { if (t > 2.9) onwards(); } else if (phase === "leave") { if (!go) { trains++; arrive(true); } } else if (phase) parties(dt);
  rolls(dt); see(dt); reaches(dt); hangs(dt); moveParts(dt); moveSmoke(dt); for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 1);
  for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); if (typeof l[1] === "function") l[1](); else say(l[1]); }
  picture(now, dt);
}
/** How far up the hand reaches, the player's or the one that shows how. */
function handTop() { if (!ptr.on) return ghost.a > 0.3 ? ghost.y - ghost.box[3] * 0.46 : HH; let y = HH; for (const i of TIPS) y = Math.min(y, ptr.pts[i][1]); return y; }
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
  const help = helped && phase === "ask" && !pilot, on_ = (pilot && (phase === "ask" || phase === "drop") && !(phase === "ask" && car().wait)) || help; ghost.a += ((on_ ? 1 : 0) - ghost.a) * Math.min(1, dt * 7); if (!S) return; const n = phase === "drop" || help ? need() : clamp(Math.floor((pt - 0.35) / 0.46), 1, need()); if (on_) ghost.n = n;
  const side = help ? (me.x > W / 2 ? 0.2 : 0.8) : 0.5; ghost.x = W * side; ghost.y = HH * (help ? 0.83 : 0.77) + Math.sin(time * 1.7) * 3 * U; const r = S["g" + ghost.n], h = (help ? 190 : 290) * U; ghost.box = [0, 0, (h * r.w) / r.h, h];
}
const LIST = [];
function picture(now, dt) {
  const ring = C.k > 0 && curl > 0.3, all = LIST, sides = []; all.length = 0; begin(now); const back = () => under(() => room(ring ? 0.36 : 0.44, [[W / 2, C.y - 0.9 * C.size, 280 * U, 0xffeccc, 0.75], [me.x, me.y, 190 * U, 0xfff0da, 0.75 * me.a]]));         // the room comes last, behind it all
  if (ghost.a > 0.02 && S) { const r = S["g" + ghost.n]; draw(r, ghost.x, ghost.y, ghost.box[2], ghost.box[3], 0, ghost.a * 0.96); }
  drawSmoke(false); const edge = W / 2 / C.size + 1.5, open = C.k ? Math.min(12.6, PI / C.k + 1e-3) : edge, first = Math.ceil((cam - open - off) / PIECE), lastP = Math.floor((cam + open - off) / PIECE - 1e-6), bend = C.k ? [0, 0, 0, C.k] : null;
  for (let i = first; i <= lastP; i++) all.push(bit(on(i * PIECE + off - cam), "track", [0, 0, 0], train.dye, { casts: false, bend }));
  const near = (r) => (C.k ? Math.abs(r) < Math.min(14, PI / C.k + (curl > 0.985 ? 1 : 0)) : Math.abs(r) < edge + 0.4), re = reach(-1); if (near(re)) engine(all, on(re));
  train.cars.forEach((c, i) => {
    const r = reach(i); if (!near(r)) return; const o = on(r), b = on(r, c.y), plate = { paint: BLUE }; all.push(bit(b, "wagon", [0, 0, 0], c.dye, LIT)); if (ring) { all.push(bit(b, "side", [0, 0, 0], c.dye, LIT), bit(o, "pairs", [0, 0, 0], c.dye)); if (c.load.length) all.push(bit(b, "load" + c.load.length, [0, 0, 0], { paint: GOODS[c.good] })); } else { wheels(all, o, "small", -0.56, SMALL, c.dye); wheels(all, o, "small", 0.56, SMALL, c.dye); sides.push(bit(b, "side", [0, 0, 0], c.dye, { far: true, glow: LIT.glow })); }
    const mine = i === at && phase === "ask" && !c.wait, beat = mine && !hold ? 1 + 0.1 * Math.max(0, Math.sin(time * 5)) ** 3 : 1, sign = bit(b, "n" + c.n, [0, -0.535, 0.59], plate); sign.size *= beat; if (ring) all.push(sign); else sides.push({ ...sign, far: true });
    if (!ring && c.lit && Math.abs(r) < edge) for (let k = 0; k < c.n; k++) { const [x, y] = place(c.n, k), full = c.load.some((q) => q.k === k), over_ = up.some((f) => f.k === k && f.state === "up" && f.t > 0.25), p = i === at && phase === "ask" && !full ? 0.5 + 0.5 * Math.sin(time * 4.4 - k * 0.9) : 0; all.push(bit(b, "cup", [x, y, BED], { lamp: full ? GREEN : AMBER }, { glow: { lamp: full ? 0.7 : 0.45 + p * 0.8 + (over_ ? 0.6 : 0) }, casts: false })); }
  });
  if (!ring) straight(all, sides, now, back); else around(all, now, back);
  if (phase === "sum") sum(now); for (const p of pops) { const e = over(p.t / 0.22); number(p.n, p.x, p.y - ease(p.t) * 46 * U, 54 * U * e, clamp((1 - p.t) * 3, 0, 1), 0, p.rgb); } fingersUp(dt); drawSmoke(true); drawParts(); end();
}
/** The wagon stands before the player: first the train, then the fruit in it, then the front side of the wagons. */
function straight(all, sides, now, room) {
  if (H && arm.y > -1.5) H.list(all); models(all, now); const lie = [];
  train.cars.forEach((c, i) => { if (Math.abs(reach(i)) > W / 2 / C.size + 1.2) return; if (c.lit) for (let k = 0; k < c.n; k++) if (!c.load.some((q) => q.k === k) && i === at && phase === "ask") { const [x, y, s] = above(i, k, 0.03); glow(x, y, 34 * U * s, AMBER, 0.2 + 0.14 * Math.sin(time * 4.4 - k * 0.9)); } for (const q of [...c.load].sort((a, b) => a.k - b.k)) { const sq = Math.exp(-q.t * 9) * Math.cos(q.t * 30) * 0.12, [x, y, s] = above(i, q.k, 0.135 - sq * 0.3); lie.push({ x, y, s, R: q.R, good: c.good, red: 0 }); } });
  solids(F.set); for (const f of [...lie, ...up.filter((f) => f.state === "drop")]) fruit(f); solidsEnd(); if (sides.length) models(sides, now);
  if (ptr.on && !pilot && handTop() < C.y + 0.4 * C.size) cutOut(whole(!quality.fingers)); room();                                    // the hand is nearer than the train
  const air = [...gone, ...up.filter((f) => f.state !== "drop")]; if (air.length) { for (const f of air) if (f.state === "up") glow(f.x, f.y, 40 * U * f.s, 0xfff2c8, 0.16 + 0.3 * hold); solids(F.set); for (const f of air) fruit(f); solidsEnd(); }
}
const fruit = (f) => { const g = FRUIT[f.good]; if (f.s > 0.02) solid(F.things[f.good], 0, f.x, f.y, big(f.good) * f.s, f.R, g.gloss, 1, f.red ? [1, 0.12, 0.08, f.red] : null); };
/** The train runs around the hand: what is behind it, the hand out of the camera's picture, what is before it. */
function around(all, now, room) { const back = [], front = []; for (const q of all) { const m = rotate(q.Q, T.parts[q.part].mid); (q.z + m[2] * q.size < 0 ? back : front).push(q); } models(back, now); if (ptr.on) cutOut(whole(!quality.fingers)); room(); models(front, now); }
/** 2 + 3 = 5, over the wagon and beside the buttons. */
function sum(now) {
  const c = car(), b = need(), list = [["n" + c.bot, 0xffc21c], ["plus", 0xffffff], ["n" + b, 0x27c46a], ["equal", 0xffffff], ["n" + c.n, 0xf0323c]], gap = Math.min(64 * U, (W - 96 * U) / 4.9), out = 1 - ease((t - 2.55) / 0.3), y = Math.max(108 * U, above(at, 0, 1.02)[1]);
  models(list.map(([part, paint], i) => { const e = over((t - 0.12 - i * 0.24) / 0.3) * out; return e > 0.02 ? { m: T, part, x: W / 2 + 26 * U + (i - 2) * gap, y: y - 5 * U * Math.sin(time * 2.4 + i), z: 0, size: gap * (i === 4 ? 3 : 2.45) * e, Q: facing(-0.14, 0.12), dye: { paint }, glow: LIT.glow, far: true } : null; }).filter(Boolean), now);
}
/** A number at every raised finger. They go on from what the robot has brought: 3, 4, 5. */
function fingersUp(dt) {
  const c = train.cars[at], m = phase === "ask" && !c.wait ? up.length : phase === "drop" ? need() : phase === "party" && ptr.on ? count.n : 0;
  for (let k = 0; k < 5; k++) { const q = (marks[k] ||= { a: 0, x: 0, y: 0 }), onIt = k < m && (pilot || ptr.on) && (phase === "party" || up.some((f) => f.k === c.bot + k && f.state === "up")); q.a += ((onIt ? 1 : 0) - q.a) * Math.min(1, dt * (onIt ? 12 : 16)); if (onIt) { const [x, y] = tip(k, m); if (q.a < 0.2) { q.x = x; q.y = y; } q.x += (x - q.x) * Math.min(1, dt * 26); q.y += (y - q.y) * Math.min(1, dt * 26); q.n = phase === "party" ? k + 1 : c.bot + k + 1; q.red = phase !== "party" && q.n > c.n; } if (q.a > 0.03) { const s = 30 * U * over(q.a); const y = q.y - 22 * U, w = 50 * U * over(q.a); draw(plates[q.red ? 1 : 0], q.x, y, w, w, 0, Math.min(1, q.a * 1.5)); number(q.n, q.x, y + 1 * U, s, q.a); } }
}
/** Small round plates of enamel, blue and red, for the numbers at the fingertips. */
function enamel() {
  const all = region(paint(256, 128, (c) => [["#4d86ff", "#1740c4"], ["#ff6a5c", "#c4141c"]].forEach(([a, b], i) => {
    const x = 64 + i * 128, disc = (r, f) => { c.beginPath(); c.arc(x, 64, r, 0, 7); c.fillStyle = f; c.fill(); }, g = c.createRadialGradient(x - 14, 44, 4, x, 64, 48); g.addColorStop(0, a); g.addColorStop(1, b); c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 9; c.shadowOffsetY = 3; disc(50, "#fff"); c.shadowColor = "transparent"; disc(43, g);
    const h = c.createLinearGradient(0, 20, 0, 62); h.addColorStop(0, "rgba(255,255,255,.42)"); h.addColorStop(1, "rgba(255,255,255,0)"); c.beginPath(); c.ellipse(x, 42, 32, 19, 0, 0, 7); c.fillStyle = h; c.fill();
  })), { mip: true }); return Object.assign([0, 1].map((i) => cut(all, i * 128, 0, 128, 128)), { all });
}
const tips = (n) => (S?.tips || [])[n - 1] || [];

/* ---------- open and close ---------- */
export async function open() {
  alive = true; T = F = H = S = train = null; time = way = v = cam = off = curl = low = 0; phase = ""; t = 0; at = trains = 0; up = []; gone = []; pops = []; later = []; marks = []; hold = stuck = wrong = 0; spoken = 0; helped = pilot = false; here = 0; away = 0; ghost.a = me.a = crowd = 0; plans = null; arm.y = -1.6; arm.vy = 0; clearParts(); clearSmoke(); openCount(); layout(); me.x = W / 2; me.y = HH * 0.75;
  mode = "ginti"; stages = { ginti: 0, jod: 0 }; knows = false; try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s.m === "jod") mode = "jod"; for (const k in stages) stages[k] = Math.max(0, (s.s?.[k] | 0) - 1); knows = !!s.k; } catch {}
  const box = el("div.sets"); buttons = {}; for (const [k, face] of [["ginti", "1"], ["jod", "+"]]) buttons[k] = el("button.round" + (k === mode ? ".on" : ""), { air: () => choose(k), text: face, label: k === "ginti" ? "Ginti" : "Jod", point: true }, box);
  loadVoice("rail"); readySmoke(); openFingers({ cut: true }); openScore(); const side = view.facing === "user" ? "palm" : "back";
  const [m, f, s] = await Promise.all([loadModel("rail"), orchard(() => alive, Object.keys(GOODS)), sheet("hand/ginti_" + side).catch(() => null), mode === "jod" ? robot() : 0]); if (!alive) { dropModel(m); fell(f); if (s) drop(s.all); return; } T = m; F = f; S = s; if (S) S.tips = ENDS[side]; plates = enamel(); arrive();
}
// where the raised fingers of that hand end, as parts of its picture: first, middle, ring, little, thumb
const ENDS = {
  back: [[[0.41, 0.08]], [[0.337, 0.08], [0.64, 0.05]], [[0.318, 0.08], [0.538, 0.045], [0.76, 0.125]], [[0.284, 0.08], [0.48, 0.045], [0.693, 0.12], [0.818, 0.25]], [[0.367, 0.08], [0.572, 0.045], [0.788, 0.12], [0.917, 0.255], [0.09, 0.445]]],
  palm: [[[0.59, 0.08]], [[0.66, 0.08], [0.35, 0.05]], [[0.68, 0.08], [0.462, 0.045], [0.24, 0.125]], [[0.708, 0.08], [0.515, 0.045], [0.31, 0.12], [0.182, 0.255]], [[0.633, 0.08], [0.432, 0.045], [0.212, 0.12], [0.087, 0.255], [0.917, 0.445]]],
};
export function close() { alive = false; hush(); dropModel(T); fell(F); H?.drop(); if (S) drop(S.all); if (plates) drop(plates.all); T = F = H = S = plates = train = null; closeModels(); closeScore(); dropSmoke(); clearParts(); up = []; gone = []; buttons = {}; phase = ""; }
export function resize() { layout(); }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!train && !!phase, on: ptr.on, phase, mode, stages: { ...stages }, trains, t: +t.toFixed(2), at, n: train?.cars[at]?.n, need: train ? need() : 0, bot: train?.cars[at]?.bot, wait: !!train?.cars[at]?.wait, up: up.length, hold: +hold.toFixed(2), sees: count.n, load: train?.cars.map((c) => c.load.length), pilot, helped, pos: +pos.toFixed(2), curl: +curl.toFixed(2), ghost: +ghost.a.toFixed(2), crowd: +crowd.toFixed(2), gear, v: +v.toFixed(1) });
/** For the tests and the pictures. */
export const test = { plan: (list, m = mode) => { plans = list; set(m); hush(); later = []; go = null; curl = v = 0; pilot = false; knows = true; arrive(true); }, stand: () => { go = null; pos = at; later = []; asked(); }, pilot: () => { pilot = true; pt = 0; }, fill: () => { for (const c of train.cars) if (!c.load.length) for (let k = 0; k < c.n; k++) c.load.push({ k, R: upright(), t: 9 }); at = train.cars.length - 1; pos = at; go = null; up = []; pilot = false; }, party: () => { test.fill(); away = 0; finish(); }, choose, get C() { return C; }, get H() { return H; }, at: (n) => { at = n; pos = n; go = null; }, speed: (q) => { v = q; }, set: (o) => { if ("curl" in o) curl = o.curl; if ("cam" in o) cam = o.cam; if ("pos" in o) pos = o.pos; if ("phase" in o) { phase = o.phase; t = o.t || 0; } } };

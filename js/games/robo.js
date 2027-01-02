// Robo Haath: the player's own hand becomes a robot's, and whatever floats by can be crushed with it. A fist holds the thing and presses it until it
// bursts, a blow breaks it too. Levels: so many of these things in so much time; from the fourth on they sway. Every fifth level brings coal: pressed
// long enough it glows from inside, and a diamond is left, which is counted for good. Every tenth a giant thing that takes many blows. The lamps on the back
// of the hand show how much is done. The glove is in dastana.js, the things come from tools/jodo/todo.py.
import { stage, canvas, begin, end, glow, box, draw, pic } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit } from "../engine/outline.js";
import { openEdge } from "../engine/edge.js";
import { loadNet, closeNet } from "./mehndi.js";
import { models, loadModel, dropModel, seen, rotate, about, after, between, facing } from "../engine/model.js";
import { openGlove, closeGlove, glove, follow, grasp, stand, place, hold, parts, rubber, gleam, dress, recolour, pose, wear, DRESSED, COLOURS, gloveDebug } from "./dastana.js";
import { quality } from "../engine/quality.js";
import { part, burst, moveParts, drawParts, clearParts, DUST, DROP, SHRED } from "../engine/parts.js";
import { puff, moveSmoke, drawSmoke, readySmoke, dropSmoke, clearSmoke } from "../engine/smoke.js";
import { openScore, closeScore, number } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { hush } from "../engine/voice.js";
import { el, clearHud } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { view, buzz, boom } from "../core.js";

const PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0], out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, over = (t) => { t = clamp(t, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const KEY = "shahzad.heere", LOOK = "shahzad.robo.look", STILL = [0, 0, 0, 1];
// size: of the model, r: how big it is between the fingers, both in the palm's measure. time: how long a fist has to press, blows: how often it has to be hit, n: its pieces, dyes: the colours it comes in, long: it lies across the hand
const THINGS = {
  can: { size: 1.42, r: 0.8, long: "z", time: 0.32, blows: 1, n: 0, dyes: [{ paint: 0xf47a12, paint2: 0xffd23c }, { paint: 0x1f9d3a, paint2: 0xc8f04a }, { paint: 0xe0245e, paint2: 0xffb3cf }, { paint: 0x1466e0, paint2: 0x8fd8ff }] },
  tarbuj: { size: 1.3, r: 1.22, time: 0.38, blows: 1, n: 9 },
  gullak: { size: 1.3, r: 1.13, time: 0.5, blows: 1, n: 11, dyes: [{ paint: 0xd8242c }, { paint: 0x1457c8 }, { paint: 0x0f8a4a }] },
  nariyal: { size: 1.38, r: 1.14, time: 0.85, blows: 2, n: 8 },
  barf: { size: 1.26, r: 1.05, time: 0.7, blows: 2, n: 10 },
  ghadi: { size: 1.18, r: 0.95, time: 0.6, blows: 2, n: 14, always: true, dyes: [{ paint: 0xd8242c, paint2: 0x202226 }, { paint: 0x1b63d8, paint2: 0x202226 }, { paint: 0xf2b20c, paint2: 0x202226 }] },
  eent: { size: 1.42, r: 0.72, long: "x", time: 1.2, blows: 2, n: 10 },
  patthar: { size: 1.24, r: 1.12, time: 1.6, blows: 3, n: 8, dyes: [{ agate: 0x8a3df0 }, { agate: 0x16b86a }, { agate: 0xe0264e }, { agate: 0x1f7af0 }] },
  koyla: { size: 1.16, r: 0.98, time: 2.1, blows: 0, n: 9 },
};
const FIRST = [[["can", 4]], [["can", 2], ["tarbuj", 3]], [["gullak", 3], ["tarbuj", 2]], [["nariyal", 3], ["can", 3]], [["koyla", 2]], [["barf", 3], ["gullak", 3]], [["ghadi", 3], ["can", 4]], [["eent", 2], ["nariyal", 2], ["tarbuj", 3]], [["patthar", 2], ["barf", 3], ["ghadi", 2]], "tarbuj"], GIANTS = ["gullak", "barf", "patthar", "eent", "nariyal", "tarbuj"];
const STONES = [null, null, [0.05, 0.95, 0.38], null, [1.7, 0.8, 0.05], null, [0.1, 0.5, 2.2]];                        // most diamonds are clear, now and then one is pink, blue or yellow

let told = false;                                       // somebody has been shown already how it goes (js/kaise.js)
let net = null, M = null, alive = false, ready = false, W = 0, H = 0, U = 1, K0 = 70, time = 0, job = null, before = "", thing = null, bits = [], heere = 0, icons = [], later = [], gem = null, flash = null, bump = 0;
let away = 9, dressed = false, shown = 0, frozen = 0, fist = 0, near = 9, last = { closed: 0, near: 9, v: 0 }, pilot = null, slow = 1, stuck = false, patience = 1, size1 = 70, back = 0, quake = 0, wasShut = false, light = 1;
export const look = { dim: 0 };
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); K0 = Math.min(W * 0.168, H * 0.082); }
const soon = (delay, f) => later.push([delay, f]), scr = (p) => seen(p[0], p[1], p[2]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
/** The turning whose x, y and z go to these three directions. */
function turning(x, y, z) { const t = x[0] + y[1] + z[2]; let q; if (t > 0) q = [y[2] - z[1], z[0] - x[2], x[1] - y[0], 1 + t]; else if (x[0] > y[1] && x[0] > z[2]) q = [1 + x[0] - y[1] - z[2], x[1] + y[0], x[2] + z[0], y[2] - z[1]]; else if (y[1] > z[2]) q = [x[1] + y[0], 1 + y[1] - x[0] - z[2], y[2] + z[1], z[0] - x[2]]; else q = [x[2] + z[0], y[2] + z[1], 1 + z[2] - x[0] - y[1], x[1] - y[0]]; const l = Math.hypot(...q) || 1; return q.map((v) => v / l); }
const undo = (q) => [-q[0], -q[1], -q[2], q[3]];
function palmAxes() { const h = unit(pose.palm.A), n = pose.palm.N, y = unit(sub(pose.palm.B, h.map((v) => v * (pose.palm.B[0] * h[0] + pose.palm.B[1] * h[1] + pose.palm.B[2] * h[2])))); return [h, y, n]; }

/* ---------- the levels ---------- */
/** The same number is always the same level. want: how many of what; giant: one big thing and how many blows it takes; sway: how far the things move about. */
function plan(n) {
  let q = n * 9301 + 49297; const dice = () => (q = (q * 9301 + 49297) % 233280) / 233280, k = Math.min(1, (n - 1) / 30), sway = n < 4 ? 0 : 0.3 + 0.7 * k; let want = FIRST[n - 1];
  if (typeof want === "string" || (!want && n % 10 === 0)) { const id = want || GIANTS[(n / 10 - 2) % GIANTS.length], blows = Math.min(20, 8 + Math.round(n / 5)); return { n, giant: id, want: [[id, blows]], blows, sway: 0.5 * sway, seconds: Math.round(12 + blows * (2 - 0.5 * k)) }; }
  if (!want && n % 5 === 0) want = [["koyla", Math.min(5, 2 + Math.floor(n / 14))]];
  if (!want) { const l = Object.keys(THINGS).filter((id) => id !== "koyla"), m = 2 + (dice() < 0.35 + 0.4 * k ? 1 : 0), sum = 7 + Math.round(3 * k); want = Array.from({ length: m }, (_, i) => [l.splice((dice() * l.length) | 0, 1)[0], Math.floor((sum + i) / m)]); }
  return { n, want, sway: want[0][0] === "koyla" ? 0.4 * sway : sway, seconds: Math.round(6 + want.reduce((s, [id, m]) => s + m * (4.6 - 1.3 * k + THINGS[id].time * 2.2), 0)) };
}
const lv = levels("robohaath", { name: "Robo Haath", begin: setUp, all() { if (lv.n % 5 === 0) soon(0.5, change); lv.win(1.3); }, over() { if (thing) { if (thing.held) letGo(); thing.fall = true; } sfx.lampOut(0.6); lv.lose(1); } });
function setUp(n) {
  job = plan(n); turbo = turbos = rapid = 0; lastOne = -9; before = ""; later = later.filter((q) => q[2]); if (thing) { if (thing.held) letGo(); thing.fall = true; } lv.time(job.seconds); lv.goals(job.want.map(([id, m]) => ({ n: m, icon: (x, y, s) => sign(id === "koyla" ? "heera" : id, x, y, s) }))); soon(0.75, () => !thing && bring());
}
/** A small one of it, for what is still to be done. All of them are drawn together after everything else. */
function sign(id, x, y, s) {
  const q = THINGS[id], dye = q?.dyes?.[0], Q = id === "ghadi" ? facing(Math.sin(time * 1.4) * 0.5, 0.12) : id === "eent" || id === "can" ? facing(0.6 + Math.sin(time) * 0.4, 0.35, 0.2) : facing(time * 0.9, id === "heera" ? 0.55 : 0.3), names = id === "can" ? ["can0"] : q?.always ? Array.from({ length: q.n }, (_, i) => id + i) : [id], r = id === "ghadi" ? 0.92 : M.parts[names[0]].r, size = (s * 0.54) / r, m = id === "ghadi" ? [0, 0, 0] : rotate(Q, M.parts[names[0]].mid);
  for (const part of names) icons.push({ m: M, part, x: x - m[0] * size, y: y + m[1] * size, z: 0, size, Q, dye, far: true });
}

/* ---------- things come and go ---------- */
/** One of those that are still wanted, not the same as before if there is another one. */
function next() { const l = job.want.flatMap(([id], i) => (lv.need(i) > 0 ? Array(lv.need(i)).fill(id) : [])), o = l.filter((id) => id !== before); return (before = any(o.length ? o : l)); }
function bring(id) {
  if (!id && !lv.playing) return; id ||= next(); if (!id) return;
  const q = THINGS[id], side = Math.random() < 0.5 ? -1 : 1, big = job.giant === id ? (H / W > 1.7 ? 2.1 : 1.8) : 1; let hx = W * (big > 1 ? 0.5 : rand(0.32, 0.68)), hy = H * (big > 1 ? 0.45 : rand(0.33, 0.47)); if (big === 1 && pose.on && !pilot) { const c = scr(place(0.05, 2.4, 0)); if (Math.hypot(hx - c[0], hy - c[1]) < K0 * 2.6) hx = c[0] > W / 2 ? W * 0.27 : W * 0.73; }
  thing = { id, q, big, dye: q.dyes ? any(q.dyes) : undefined, p: 0, gap: 0, open: 0, x: W / 2 + side * W * 0.95, y: H * rand(0.05, 0.3), z: -K0 * 7, vx: 0, vy: 0, vz: 0, hx, hy, yaw: rand(0, 6), spin: 0.55 * side, turn: STILL.slice(), whirl: [0, 1, 0, 0], held: 0, k: 0, t: 0, hitT: -9, step: 0, touch: 0, jolt: 0, hot: 0, wait: 0, beat: rand(0, 6), way: side };
  sfx.swish(0.45);
}
// seen from behind the hand would hide it, so there it is bigger and lies further up, in the bend of the fingers
const BIG = 0.38, radius = () => thing.q.r * thing.big * (1 + BIG * back), high = () => 2.45 + (thing.q.long ? 0.6 : 0.8) * back, middle = () => [0.05, high(), radius() + 0.36];
function floating() { const T = thing, tip = T.id === "ghadi" ? 0.12 : 0.34; return after(T.turn, facing(T.id === "ghadi" ? Math.sin(T.yaw) * 0.55 : T.yaw, tip, Math.sin(T.t * 0.9) * 0.08)); }
/** How it lies in the hand: long things across it, all others as they came. */
function lying() { const [h, y, n] = palmAxes(), m = n.map((v) => -v), T = thing; if (T.q.long === "z") return turning(cross(m, h), m, h); if (T.q.long === "x") return turning(h, m, cross(h, m)); return after(turning(h, y, cross(h, y)), T.rel || STILL); }
function grab() {
  const T = thing, [h, y] = palmAxes(); T.held = 1; T.k = 0; T.from = { x: T.x, y: T.y, z: T.z, Q: T.Q || floating() }; T.rel = after(undo(turning(h, y, cross(h, y))), T.from.Q); T.loose = 0; sfx.clunk(0.45); sfx.servo(0.55, 0.9, 0.13); buzz(14); if (T.id === "ghadi" && !T.rang) { T.rang = true; sfx.trring(0.8); T.jolt = 0.5; }
}
function letGo(vx = 0, vy = 0) { const T = thing; T.held = 0; T.vx = vx * 0.5; T.vy = vy * 0.5; T.vz = 0; T.turn = STILL.slice(); T.t = Math.max(T.t, 1); }
const HARD = { can: 1.5, tarbuj: 0.8, gullak: 1.1, nariyal: 0.85, barf: 1.35, ghadi: 1.2, eent: 0.72, patthar: 0.55, koyla: 0.9 }, DIRT = { gullak: 0xc87a4c, nariyal: 0x8a6238, barf: 0xe8f6ff, eent: 0xb9573c, patthar: 0x9a948a, koyla: 0x2c2c30 };
/** Drops, chips and sparks that start all around a thing of radius r. */
function spray(x, y, r, count, speed, rgb, { life = 0.8, size = 3, kind = 0, g = 900, drag = 1.4, up = 0, push = [0, 0] } = {}) {
  count = Math.round(count * Math.min(1.4, quality.parts)); for (let i = 0; i < count; i++) { const a = rand(0, 6.283), q = r * Math.sqrt(Math.random()), v = speed * rand(0.25, 1); part(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.cos(a) * v + push[0], Math.sin(a) * v - up + push[1], life * rand(0.5, 1.2), size * rand(0.6, 1.4), Array.isArray(rgb) ? any(rgb) : rgb, kind, g, drag); }
}
/** One more crack: a dry blow, dust and chips. */
function chip(v = 1) {
  const T = thing, [x, y] = scr([T.x, T.y, T.z]), r = T.q.r * T.big * size1, d = DIRT[T.id]; T.open = Math.min(1, T.open + (T.q.blows > 2 || T.id === "koyla" ? 0.34 : 0.5)); T.jolt = 0.16; sfx.crack(0.8 * v, HARD[T.id]); buzz(18); quake = Math.max(quake, 0.25 * v);
  if (d !== undefined) { burst(x, y, 12 * v, 330 * U, d, { kind: DUST, life: 0.7, size: 3.4 * U, g: 700 }); for (let i = 0; i < 3; i++) { const a = rand(0, 6.3); puff(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, Math.cos(a) * 60 * U, Math.sin(a) * 60 * U, 9 * U, 34 * U, rand(0.4, 0.8), 0.34, d, d, { up: 10 }); } }
  if (T.id === "koyla") burst(x, y, 14, 420 * U, [0xffd27a, 0xff8a2a, 0xff5a10], { life: 0.6, size: 2.2 * U, g: 500 });
}
/** It bursts. vx, vy: the blow that did it. */
function crush(vx = 0, vy = 0) {
  const T = thing, k = T.scale, c = [T.x, T.y, T.z], [x, y] = scr(c), Q = T.Q, all = [], n = T.q.n, held = T.held; hold.shut = held && frozen ? 1 : 0; slow = 0.14; quake = 1; bits = bits.filter((b) => b.t < 1).slice(-10);
  const throwBit = (part, v0, p, dye, more) => { const m = M.parts[part].mid, a = unit([rand(-1, 1), rand(-1, 1), rand(-1, 1)]); all.push({ part, x: p[0], y: p[1], z: p[2], m, v: v0, Q, a, w: rand(4, 13), size: k, t: 0, dye, ...more }); };
  if (T.id === "can") throwBit("can4", [vx * 0.6 + rand(-120, 120) * U, -520 * U + Math.min(0, vy * 0.4), 320 * U], c, T.dye);
  for (let i = 0; i < n; i++) { const name = T.id + i, r = rotate(Q, M.parts[name].mid).map((v) => v * k), d = unit(r), s = K0 * rand(4.5, 9.5) * (T.id === "ghadi" ? 0.9 : 1); throwBit(name, [d[0] * s + vx * 0.55, -d[1] * s - K0 * rand(1, 4) + vy * 0.4, d[2] * s * 0.8 + K0 * rand(0, 5)], [c[0] + r[0], c[1] - r[1], c[2] + r[2]], T.dye, T.id === "koyla" ? { hot: 1 } : null); }
  if (T.id === "gullak") for (let i = 0; i < 15; i++) { const a = rand(-1.1, 1.1); all.push({ part: "sikka", x: c[0] + rand(-0.4, 0.4) * k, y: c[1] + rand(-0.3, 0.3) * k, z: c[2] + rand(-0.4, 0.4) * k, m: [0, 0, 0], v: [Math.sin(a) * K0 * rand(4, 9) + vx * 0.3, -K0 * rand(6, 13), K0 * rand(-2, 6)], Q: facing(rand(0, 6), rand(0, 3)), a: unit([rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)]), w: rand(9, 20), size: k * 1.15, t: 0 }); }
  bits.push(...all); const kind = T.id, r = T.q.r * T.big * size1 * 0.8, push = [vx * 0.3, vy * 0.3], dust = (rgb, m, a = 0.5) => { for (let i = 0; i < m; i++) { const q = rand(0, 6.3), s = rand(50, 210) * U; puff(x + Math.cos(q) * r * 0.6, y + Math.sin(q) * r * 0.6, Math.cos(q) * s, Math.sin(q) * s, rand(12, 20) * U, rand(50, 90) * U, rand(0.6, 1.2), a, rgb, rgb, { up: 16 }); } };
  if (kind === "can") { const j = T.dye.paint; sfx.crumple(1.2); sfx.phuss(); spray(x, y, r, 34, 640 * U, [j, T.dye.paint2, 0xffffff], { kind: DROP, life: 0.8, size: 3.4 * U, up: 180 * U, push }); dust(0xffffff, 5, 0.3); }
  else if (kind === "tarbuj") { sfx.thud(1); sfx.splat(1.4); sfx.splat(0.7); spray(x, y, r, 60, 760 * U, [0xe8182c, 0xff3b45, 0xc40d20], { kind: DROP, life: 0.95, size: 4.6 * U, up: 130 * U, push }); spray(x, y, r, 9, 420 * U, 0x1a1210, { kind: DUST, life: 1, size: 3.2 * U }); dust(0xff6a70, 6, 0.32); }
  else if (kind === "gullak") { sfx.crack(1.1, 0.95); sfx.shatter(0.55); for (let i = 0; i < 7; i++) soon(0.07 + i * 0.075 + rand(0, 0.03), () => sfx.ting(i % 4)); spray(x, y, r, 24, 420 * U, DIRT.gullak, { kind: DUST, size: 3.4 * U }); spray(x, y, r, 16, 560 * U, [0xffe08a, 0xffc83c], { life: 0.7, size: 2 * U, up: 120 * U }); dust(DIRT.gullak, 6, 0.4); }
  else if (kind === "nariyal") { sfx.crack(1.4, 0.62); sfx.splat(0.7); spray(x, y, r, 34, 600 * U, [0xf4fbff, 0xdfeef5], { kind: DROP, life: 0.8, size: 3.8 * U, up: 120 * U }); spray(x, y, r, 16, 380 * U, [0x7a5530, 0x9a7446], { kind: SHRED, life: 1, size: 4 * U, g: 500 }); }
  else if (kind === "barf") { sfx.shatter(1.2); spray(x, y, r, 40, 640 * U, [0xffffff, 0xcdeeff], { kind: DUST, life: 0.8, size: 3 * U }); dust(0xe8f6ff, 9, 0.45); }
  else if (kind === "ghadi") { sfx.smash(0.6); sfx.boing(1); soon(0.1, () => sfx.clank(1)); soon(0.19, () => sfx.clank(0.8)); soon(0.3, () => sfx.clank(0.6)); spray(x, y, r, 26, 620 * U, [0xffffff, 0xffe08a], { life: 0.6, size: 2 * U }); }
  else if (kind === "eent") { sfx.crack(1.5, 0.5); boom(0.35, 0.4); sfx.crumble(1.2); spray(x, y, r, 34, 520 * U, [0xb9573c, 0x9c452e], { kind: DUST, life: 0.9, size: 4 * U }); dust(0xc06a4e, 11, 0.6); }
  else if (kind === "patthar") { const g = T.dye.agate; sfx.crack(1.6, 0.42); boom(0.6, 0.55); sfx.crumble(1.4); soon(0.08, () => sfx.glint(0.6)); soon(0.16, () => sfx.glint(1)); spray(x, y, r, 30, 540 * U, DIRT.patthar, { kind: DUST, life: 0.9, size: 4 * U }); spray(x, y, r, 30, 620 * U, [0xffffff, g], { life: 0.9, size: 2.4 * U, g: 500 }); dust(DIRT.patthar, 12, 0.6); }
  buzz(kind === "koyla" ? [30, 30, 90] : 40); thing = null; hold.to = 0;
  if (kind === "koyla") { sfx.jewel(); flash = { x, y, t: 0 }; spray(x, y, r, 46, 760 * U, [0xffffff, 0xffe6b0, 0xffb050], { life: 0.9, size: 2.6 * U, g: 420 }); dust(0x3a3a40, 9, 0.5); gem = { t: 0, x: c[0], y: c[1], z: c[2], drink: STONES[heere % STONES.length], own: !pilot }; return; }
  if (!pilot && T.big === 1) { const i = job.want.findIndex(([id]) => id === kind); if (i >= 0) { lv.got(i, x, y, T.dye?.agate ?? T.dye?.paint ?? { tarbuj: 0xff3b45, nariyal: 0xfff4e0, barf: 0xcdeeff, eent: 0xe07a52 }[kind] ?? 0xffd24a); bump = 1; } rapid = time - lastOne < 4.5 ? rapid + 1 : 1; lastOne = time; if (rapid >= 3 && turbo <= 0 && turbos < 1 + (lv.n > 20) && lv.playing && job.want.reduce((q, _, j) => q + lv.need(j), 0) > 1) charge(); else if (turbo > 0) { boom(0.3, 0.3); quake = 1.3; } }
  soon(pilot ? 1 : turbo > 0 ? 0.16 : 0.55, () => !thing && !gem && bring());
}
/** Three broken quickly one after the other: for six seconds the glove runs at full power, everything breaks at the first touch, and the time waits. */
let aura = null, turbo = 0, turbos = 0, rapid = 0, lastOne = -9, hiss = 0;
function charge() { turbos++; turbo = 6; rapid = 0; hiss = 0; sfx.servo(1, 1.4, 0.35); sfx.phuss(); soon(0.16, () => sfx.servo(1, 1.9, 0.3)); buzz([30, 40, 30, 40, 60]); }
/** The room gets darker and the air around the hot glove glows. */
function fire() { box(0, 0, W, H, 0.42 * aura[3], 0x0a0604); for (const [k, rgb, a] of [[6, 0xc8300a, 0.8], [4, 0xff7a1a, 0.75], [2.6, 0xffc45a, 0.6]]) draw(pic.dot, aura[0], aura[1], aura[2] * k * 0.9, aura[2] * k * 1.15, 0, a * aura[3] * shown, rgb); }
/** Steam comes out of the glove's sides while it lasts. */
function runs(dt) {
  wear.hot += ((turbo > 0 ? 0.8 + 0.2 * Math.sin(time * 15) : 0) - wear.hot) * Math.min(1, dt * 9); if (wear.hot > 0.05 && pose.on) { const [x, y] = scr(place(0, 0.4, 0)); aura = [x, y, pose.palm.K * 2.7 * (1 + 0.06 * Math.sin(time * 15)), wear.hot]; } else aura = null;
  if (turbo <= 0) return; turbo -= dt; if (turbo <= 0) return sfx.phuss(); if (!lv.playing) turbo = Math.min(turbo, 0.3); if (!pose.on || (hiss -= dt) > 0) return; hiss = 0.07; const K = pose.palm.K;
  for (const s of [-1, 1]) { const [x, y] = scr(place(s * 0.62, rand(-0.5, 0.4), 0)), [x1, y1] = scr(place(s * 1.6, -0.1, 0)), l = Math.hypot(x1 - x, y1 - y) || 1, v = rand(240, 420) * U; puff(x, y, ((x1 - x) / l) * v, ((y1 - y) / l) * v, K * 0.14, K * rand(0.9, 1.5), rand(0.45, 0.75), 0.85, 0xffffff, 0xc8d4de, { up: 90 }); }
}
/** The hand hits it. */
function blow(vx, vy) {
  const T = thing, v = Math.hypot(vx, vy) || 1; T.hitT = time; const [x, y] = scr([T.x, T.y, T.z]);
  if (T.big > 1) {                                                             // a giant takes many blows, and every one is counted
    const a = Math.atan2(-vy, -vx), r = T.q.r * T.big * size1 * 0.8, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; sfx.thud(1.1); sfx.crack(1, HARD[T.id] * 0.8); buzz(35); quake = Math.max(quake, 0.6); burst(px, py, 20, 620 * U, [DIRT[T.id] ?? 0xff3b45, 0xffffff], { kind: DUST, life: 0.7, size: 4 * U, g: 900 }); T.vx += (vx / v) * K0 * 5; T.vy += (vy / v) * K0 * 5; T.whirl = [...unit([-vy / v, vx / v, 0.3]), 4]; T.jolt = 0.18;
    if (!pilot) { lv.got(0, px, py, DIRT[T.id] ?? 0xff3b45); T.p += 1 / job.blows; bump = 1; } T.open = Math.min(1, pilot ? 0.3 : T.p); if (T.p > 0.99) crush(vx * 0.8, vy * 0.8); return;
  }
  if (T.q.blows && (T.p += turbo > 0 ? 1 : 1 / T.q.blows) > 0.99) { sfx.thud(1); return crush(vx * 0.8, vy * 0.8); }
  T.vx += (vx / v) * K0 * 13; T.vy += (vy / v) * K0 * 13; T.whirl = [...unit([-vy / v, vx / v, 0.3]), 11]; sfx.thud(0.9); if (T.id === "koyla") { sfx.crack(0.6, 1.2); burst(x, y, 12, 380 * U, [0x2c2c30, 0x77777c], { kind: DUST }); } else chip(1);
}
/** The fist presses. */
function press(dt, how) {
  const T = thing, q = T.q, a = T.p; T.p += (dt / q.time) * how * (turbo > 0 && T.id !== "koyla" ? 4 : 1); const marks = q.time < 0.6 ? [0.5] : q.time < 1 ? [0.3, 0.66] : T.id === "koyla" ? [0.12, 0.34, 0.56, 0.78] : [0.22, 0.5, 0.78]; if (q.n && T.id !== "ghadi") for (const m of marks) if (a < m && T.p >= m) chip(0.6 + 0.4 * T.p); if (T.id === "can" && ((a * 4) | 0) !== ((T.p * 4) | 0) && T.p < 1) sfx.crumple(0.5); if (T.id === "ghadi" && a < 0.5 && T.p >= 0.5) { sfx.clank(1); sfx.crack(0.6, 1.4); T.open = 0.5; }
  if (T.id === "koyla") { const [x, y] = scr([T.x, T.y, T.z]); if (Math.random() < dt * 40 * T.p) { const s = rand(0, 6.3); part(x + Math.cos(s) * size1 * 0.7, y + Math.sin(s) * size1 * 0.7, Math.cos(s) * 120 * U, -rand(80, 260) * U, 0.6, 1.8 * U, 0xffa040, 0, 200, 1); } }
  if (T.p >= 1) crush(worn.on ? worn.vx * 0.3 : 0, worn.on ? worn.vy * 0.3 : 0);
}

/* ---------- a robot's hand shows how it goes, while nobody is there ---------- */
function showHow(dt) {
  const s = view.facing === "user" ? 0 : 1; if (!pilot) { pilot = { t: 0, x: W * 0.72, y: H * 1.35, shut: 0, a: 0 }; wear.t = 99; wear.grown = 1; wear.power = 1; }
  const P = pilot, T = thing, K = K0 * 1.02; P.t += dt;
  if (T?.big > 1) { P.a = Math.min(1, P.a + dt * 5); const a = Math.sin(P.t * 3.1), gx = T.x + a * K * 3.6, gy = T.y + K * 2.2 - Math.abs(a) * K * 0.4, v = (gx - P.x) / Math.max(dt, 0.01), f = 1 - Math.exp(-dt * 14); P.x += (gx - P.x) * f; P.y += (gy - P.y) * f; if (T.t > 1 && Math.abs(P.x - T.x) < K * 0.8 && time - T.hitT > 0.6) blow(Math.sign(v) * K * 14, -K * 2); stand({ x: P.x, y: P.y, K, back: !!s, side: 1, shut: (P.shut += (1 - P.shut) * 0.2), yaw: 0, roll: a * 0.5 }); return; } P.a = Math.min(1, P.a + dt * 5); let gx = W * 0.6, gy = H * 0.72, shut = 0;
  if (T) { const k = seen(0, 0, T.z)[2], y = high() - 1.9; if (T.t > 0.75 || T.held) { gx = T.held ? P.x : T.x; gy = T.held ? P.y : T.y + y * K * k; } if (!T.held && T.t > 0.9 && Math.hypot(P.x - gx, P.y - gy) < K * 0.35) { P.wait = (P.wait || 0) + dt; if (P.wait > 0.12) { P.wait = 0; grab(); } } if (T.held) shut = 1; } else shut = P.after > 0 ? 1 : 0;
  P.after = T?.held ? 0.3 : Math.max(0, (P.after || 0) - dt); const f = 1 - Math.exp(-dt * 6); P.x += (gx - P.x) * f; P.y += (gy - P.y) * f; P.shut += (shut - P.shut) * (1 - Math.exp(-dt * 16)); stand({ x: P.x, y: P.y, K, back: !!s, side: 1, shut: P.shut, yaw: Math.sin(time * 0.8) * 0.12, roll: -0.12 + Math.sin(time * 0.6) * 0.05 });
}

/* ---------- every picture ---------- */
const lock = (name, x, y) => {
  if (name === "wrist") { sfx.clunk(0.5); sfx.servo(0.5, 0.8, 0.14); } else if (name === "cuff") sfx.clunk(0.7); else if (name === "palm") sfx.clank(1); else if (name === "back") sfx.clunk(0.9); else if (name === "piston") sfx.servo(0.7, 1.3, 0.16); else sfx.clank(name === "turn" ? 0.35 : 0.5 + 0.12 * +name.slice(4));
  if (name !== "turn") burst(x, y, name === "back" || name === "cuff" ? 7 : 3, 240 * U, [0xffffff, 0xffd9a0], { life: 0.35, size: 1.7 * U, g: 500 });
};
function hands(now, dt) {
  const real = worn.on && fit.k > 0; if (real) {
    if (pilot) { pilot = null; hold.a = hold.shut = 0; if (thing?.held) letGo(); pose.on = false; shown = 0; dressed = false; }
    if (!dressed) { dressed = true; wear.t = 0; wear.power = 0; } else if (away > 4) wear.t = 0.75; away = 0; frozen = 0; hold.shut = 0; follow(worn, dt); const v = Math.hypot(worn.vx, worn.vy) / pose.palm.K; last.closed = pose.closed; last.v = v; const c = scr(place(0, 1.9, 0)); last.x = c[0]; last.y = c[1];
  } else {
    away += dt; const T = thing;
    // a fist that is seen from behind is often lost: what was close to an open hand that stood still is now in it
    const inside = last.x > W * 0.07 && last.x < W * 0.93 && last.y > H * 0.07 && last.y < H * 0.95 && last.v < 7;
    if (!frozen && pose.on && !pilot && inside && away < 0.25 && T && (T.held ? last.closed > 0.22 : T.t > 0.6 && last.near < T.q.r + 0.75 && last.v < 5 && wear.t > DRESSED * 0.6 && !stuck)) { if (!T.held) grab(); frozen = 0.01; patience = Math.min(2.4, T.q.time * (1 - T.p) + 0.5); }
    if (frozen) { frozen += dt; hold.shut = Math.min(1, hold.shut + dt * 9); if (frozen > (T?.held ? patience : 0.35)) { frozen = 0; if (T?.held) letGo(); } }
    if (!frozen && !pilot && away > 0.12) { if (T?.held) letGo(); pose.on = pose.on && shown > 0.02; }
    if (!alive || frozen || !M) return; if (away > (told ? 5 : 1.7) || pilot) showHow(dt);
  }
}
function things(dt) {
  const T = thing; if (T?.fall) { T.vy += 2600 * U * dt; T.x += T.vx * dt; T.y += T.vy * dt; T.yaw += dt * 3; T.Q = floating(); if (T.y > H + T.q.r * T.big * size1 * 2) thing = null; return; } back += ((pose.on ? pose.front < 0 : view.facing !== "user") ? 1 - back : -back) * (1 - Math.exp(-dt * 8)); if (!T) return; T.t += dt; const real = pose.on && (away < 0.3 || frozen || pilot), K = pose.palm.K; size1 += ((real ? clamp(K, K0 * 0.7, K0 * 1.7) : K0) - size1) * (1 - Math.exp(-dt * 6)); T.jolt = Math.max(0, T.jolt - dt); T.gap += (T.open - T.gap) * (1 - Math.exp(-dt * 30)); T.hot += ((T.id === "koyla" ? T.p : 0) - T.hot) * (1 - Math.exp(-dt * 5));
  const m = middle(), G = real ? place(...m) : null, g = G && scr(G), s = scr([T.x, T.y, T.z]), closed = frozen || pilot ? (T.held ? 1 : 0) : pose.closed; near = g ? Math.hypot(g[0] - s[0], g[1] - s[1]) / K : 9; last.near = near;
  // a blow counts as soon as the edge of the hand meets the edge of the thing
  // a fast hand jumps from one picture to the next, so its whole way counts
  const f = real && !pilot && scr(place(0, closed > 0.5 ? 1.7 : 2.4, 0)); let gap = 9, hop = 0, bx = worn.vx, by = worn.vy; if (f) { const p = away < 0.05 && last.fist ? last.fist : f, dx = f[0] - p[0], dy = f[1] - p[1], u = clamp(((s[0] - p[0]) * dx + (s[1] - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); gap = (Math.hypot(p[0] + dx * u - s[0], p[1] + dy * u - s[1]) - T.q.r * T.big * size1 * (1 + BIG * back)) / K; const t = Math.max(dt, 0.03), h = Math.hypot(dx, dy) / t / K; if (h > last.v) { const w = Math.min(1, 30 / h) / t; hop = h; bx = dx * w; by = dy * w; } } last.fist = f || null; last.gap = gap; fist = closed > 0.5 ? fist + dt : 0;
  if (!T.held) {
    let hx = T.hx, hy = T.hy, hz = T.big > 1 ? 0 : G ? G[2] : (1 - 2 * back) * (radius() + 0.36) * K0; if (job.sway && !pilot) { const w = job.sway * (1 - ease((T.wait - 0.3) / 0.8)); hx = clamp(hx + Math.sin(T.t * (0.8 + 0.8 * job.sway) * T.way + T.beat) * W * 0.24 * w, W * 0.16, W * 0.84); hy += Math.sin(T.t * 1.5 + T.beat * 2) * H * 0.055 * w; } if (T.big === 1 && real && !pilot && closed < 0.4 && near < T.q.r + 1.9 && last.v < 7) { const w = 0.62 * ease((T.q.r + 1.9 - near) / 1.4); hx += (g[0] - hx) * w; hy += (g[1] - hy) * w; } hy += Math.sin(T.t * 1.7) * K0 * 0.09;
    if (T.big === 1 && real && !pilot && closed < 0.4 && last.v < 5) { T.wait += dt; const w = 1 - Math.exp(-dt * 2.2 * ease((T.wait - 0.9) / 1.4)); T.hx += (g[0] - T.hx) * w; T.hy += (g[1] - T.hy) * w; } else T.wait = Math.min(T.wait, 0.9);
    T.vx += ((hx - T.x) * 22 - T.vx * 6.2) * dt; T.vy += ((hy - T.y) * 22 - T.vy * 6.2) * dt; T.vz += ((hz - T.z) * 26 - T.vz * 7.4) * dt; T.x += T.vx * dt; T.y += T.vy * dt; T.z += T.vz * dt; T.yaw += T.spin * dt; const w = T.whirl; if (Math.abs(w[3]) > 0.05) { T.turn = after(about(w[0], w[1], w[2], w[3] * dt), T.turn); w[3] *= Math.exp(-dt * 2.6); } T.turn = between(T.turn, STILL, 1 - Math.exp(-dt * (Math.abs(w[3]) > 1 ? 0.2 : 2.2))); T.Q = floating();
    if (real && !pilot && T.t > 0.45 && wear.t > DRESSED * 0.6) {
      const free = closed < 0.3, v = Math.max(last.v, hop * 0.8); if (free) T.open_ = time; if (stuck && closed < 0.25) stuck = false;
      if (T.big === 1 && !stuck && closed > 0.28 && near < T.q.r + 0.8 && v < 14 && time - (T.open_ ?? -9) < 0.7) grab();
      else if (time - T.hitT > 0.35 && v > (closed > 0.5 ? 8 : 15) && gap < (closed > 0.5 ? 1.0 : 0.9)) { stuck = closed > 0.5; blow(bx, by); }
      else if (T.big === 1 && closed > 0.5 && near < T.q.r + 0.45 && v < 5) { T.touch += dt; if (T.touch > 0.3) { T.touch = 0; grab(); } } else T.touch = 0;
      // who can't or won't make a fist only lets the open hand rest on it: the steel palm knocks and knocks until it breaks, more slowly than a fist
      if (T === thing && !T.held && T.big === 1 && closed < 0.45 && v < 4 && near < T.q.r * 0.6 + 0.4) { T.rest = Math.min(1, (T.rest || 0) + dt); if (T.rest > 0.45) { if (time - (T.knock ?? -9) > 0.24) { T.knock = time; sfx.thud(0.42); buzz(8); T.jolt = Math.max(T.jolt, 0.08); T.vx += rand(-1, 1) * K * 2.2; T.vy += rand(-1, 1) * K * 2.2; } press(dt, 0.5); if (T !== thing) return; } } else if (!T.held) T.rest = Math.max(0, (T.rest || 0) - dt * 2);
    }
  } else {
    T.k = Math.min(1, T.k + dt / 0.13); const w = ease(T.k), sh = T.jolt > 0 ? K * 0.05 : T.p * K * 0.022, f = T.from; T.x = f.x + (G[0] - f.x) * w + Math.sin(time * 97) * sh; T.y = f.y + (G[1] - f.y) * w + Math.cos(time * 83) * sh; T.z = f.z + (G[2] - f.z) * w; T.Q = between(f.Q, lying(), w); T.vx = T.vy = 0;
    if (!pilot && !frozen && closed < 0.18) { T.loose += dt; if (T.loose > 0.14) return letGo(worn.vx, worn.vy); } else T.loose = 0;
    if (T.k > 0.75) press(dt, pilot || frozen ? 1 : clamp((closed - 0.42) / 0.2, 0, 1));
  }
}
function gripping(dt) {
  const T = thing, on = T?.held ? 1 : 0; hold.a += (on - hold.a) * (1 - Math.exp(-dt * (on ? 26 : 20))); if (hold.a < 0.01 && !on) hold.a = 0; if (T) { const [x, y, v] = middle(), r = radius() * (T.id === "can" ? 1 - 0.6 * T.p : 1 - 0.07 * T.p); hold.x = x; hold.y = y; hold.r = r; hold.v = T.id === "can" ? r + 0.36 : v; hold.long = !!T.q.long; if (on) grasp(); } else if (hold.a > 0 || hold.shut > 0) grasp();
}
function flying(dt) {
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.v[1] += 1750 * U * dt; const d = Math.exp(-dt * 0.5); for (let c = 0; c < 3; c++) { b.v[c] *= d; } b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z = Math.min(stage.H * 0.75, b.z + b.v[2] * dt); b.Q = after(about(b.a[0], b.a[1], b.a[2], b.w * dt), b.Q); if (b.hot) b.hot = Math.max(0, b.hot - dt * 1.6); if (b.y > H + K0 * 2.4 || b.t > 3) bits.splice(i, 1); }
}
function jewel(dt) {
  const g = gem; if (!g) return; g.t += dt; const hx = W / 2, hy = H * 0.38, rest = 0.5, stay = g.own ? 1.25 : 2.1, fly = 0.5; if (g.t < stay) { const w = out(g.t / rest); g.sx = g.x + (hx - g.x) * w; g.sy = g.y + (hy - g.y) * w + Math.sin(g.t * 2) * 4 * U; g.sz = g.z + (K0 * 2.4 - g.z) * w; g.size = K0 * 1.75 * (0.25 + 0.75 * over(g.t / 0.5)); }
  else { const w = ease((g.t - stay) / fly); if (!g.off) { g.off = true; sfx.swish(0.7); if (g.own) lv.got(0, g.sx, g.sy, 0xe8f2ff); } const [cx, cy] = spot(); g.sx = hx + (cx - hx) * w; g.sy = hy + (cy - hy) * w - Math.sin(w * PI) * 30 * U; g.sz = K0 * 2.4 * (1 - w); g.size = K0 * 1.75 + (17 * U - K0 * 1.75) * w; }
  if (Math.random() < dt * 14 && g.t < stay) { const a = rand(0, 6.3), r = g.size * rand(0.3, 0.75); part(g.sx + Math.cos(a) * r, g.sy + Math.sin(a) * r * 0.8, 0, 0, 0.45, 2.4 * U, 0xffffff, 0, 0, 0); if (Math.random() < 0.3) sfx.glint(Math.random()); }
  if (g.t > stay + fly) { const own = g.own; gem = null; if (own) { heere++; try { localStorage.setItem(KEY, heere); } catch {} bump = 2; } soon(own ? 0.2 : 1.1, () => !thing && bring()); }
}
/** Where the diamonds go: to what is still to be done, or to the ones that are kept. */
const spot = () => { const q = gem?.own && lv.goal[0]; return q ? [q.x, q.y] : [31, 160]; };
function change() { recolour(wear.look + 1); try { localStorage.setItem(LOOK, wear.look); } catch {} paint(); }
let button = null; const paint = () => button?.style.setProperty("--dot", "#" + COLOURS[wear.look].dye.paint.toString(16).padStart(6, "0"));

function scene(list, tint) {
  const T = thing; if (T && M) {
    const grow = out(T.t / 0.5), k = (T.scale = T.q.size * T.big * (T.held ? pose.palm.K : size1) * (1 + BIG * back) * (0.35 + 0.65 * grow)), base = { m: M, x: T.x, y: T.y, z: T.z, size: k, Q: T.Q, dye: T.dye, tint, casts: near < 3 }, fire = T.hot ? { fire: 0.4 + 3 * T.hot } : undefined, heat = T.hot > 0.02 ? [1, 0.28, 0.03, T.hot * T.hot * 1.5] : undefined;
    if (T.id === "can") list.push({ ...base, part: "can" + Math.min(4, Math.floor(T.p * 4.6)) });
    else if (T.gap < 0.01 && !T.q.always) list.push({ ...base, part: T.id, heat });
    else for (let i = 0; i < T.q.n; i++) { const part = T.id + i, m = M.parts[part].mid, s = i % 2 ? 1 : -1, a = (T.id === "ghadi" ? 0.12 : 0.045) * T.gap * s, Q = after(T.Q, about(m[1] + 0.2, m[2] - 0.1, m[0], a)), far = rotate(T.Q, m.map((c) => c * (1 + (T.id === "ghadi" ? 0.05 : 0.075) * T.gap))), own = rotate(Q, m); list.push({ ...base, part, Q, x: T.x + (far[0] - own[0]) * k, y: T.y - (far[1] - own[1]) * k, z: T.z + (far[2] - own[2]) * k, glow: fire, heat }); }
  }
  for (const b of bits) { const o = rotate(b.Q, b.m); list.push({ m: M, part: b.part, x: b.x - o[0] * b.size, y: b.y + o[1] * b.size, z: b.z - o[2] * b.size, size: b.size, Q: b.Q, dye: b.dye, tint, casts: b.t < 0.12, far: b.t > 0.12, glow: b.hot ? { fire: 3.2 * b.hot } : undefined, heat: b.hot ? [1, 0.28, 0.03, b.hot * 1.3] : undefined }); }
  if (gem?.size) list.push({ m: M, part: "heera", x: gem.sx, y: gem.sy, z: gem.sz, size: gem.size, Q: facing(gem.t * 1.3, 0.5 + 0.12 * Math.sin(gem.t * 1.7), 0.06), drink: gem.drink || undefined, far: true });
}
function panel(list) { if (heere && M) list.push({ m: M, part: "heera", x: 29, y: 160, z: 0, size: 15 * (1 + 0.35 * Math.max(0, bump - 1)), Q: facing(time * 0.9, 0.55), far: true }); }
export async function open() { try { told = localStorage.getItem("shahzad.knows.robohaath") === "1"; } catch {}
  alive = true; ready = false; layout(); time = 0; job = null; icons = []; thing = gem = flash = pilot = null; bits = []; later = []; away = 9; dressed = false; shown = frozen = fist = bump = quake = 0; slow = 1; stuck = false; size1 = K0; back = view.facing === "user" ? 0 : 1; Object.assign(hold, { a: 0, shut: 0 }); let kept = 0; try { heere = +localStorage.getItem(KEY) || 0; kept = +localStorage.getItem(LOOK) || 0; } catch {}
  Object.assign(wear, { look: kept % COLOURS.length, old: kept % COLOURS.length, lamps: 0, power: 0, t: 0, turn: 9, grown: 0 }); openMirror(false, true); openScore(); readySmoke();
  const box = el("div.sets"); button = el("button.round.drop", { label: "Rang", html: "<i></i>", point: true, air: change }, box); paint();
  net = await loadNet(); if (!alive) return; openOutline(net); const [m] = await Promise.all([loadModel("todo"), openGlove(net), openEdge()]); if (!alive) return dropModel(m); M = m; await lv.open(); ready = alive;
}
export function close() { alive = ready = false; lv.close(); closeMirror(); closeOutline(); closeNet(); if (M) dropModel(M); M = null; closeGlove(); closeScore(); clearParts(); clearSmoke(); dropSmoke(); hush(); clearHud(); button = null; thing = gem = null; bits = []; later = []; pose.on = false; canvas.style.transform = ""; }
export const resize = () => { layout(); lv.resize(); };
export function frame(now, dt) {
  layout(); begin(now); const pic = mirror(now, dt); if (!ready || !pic) { end(); return; } const pass = dt; if (lv.paused) dt = 0; time += dt; slow += (1 - slow) * (1 - Math.exp(-dt * 7)); const sd = dt * (slow < 0.97 ? slow : 1);
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later[i][1]; later.splice(i, 1); f(); }
  outline(worn, now, pass); hands(now, pass); lv.hold = !!gem || turbo > 0 || (dressed && !pilot && wear.t < DRESSED * 0.6); { const all = job.want.reduce((q, w) => q + w[1], 0), on = Math.floor((5 * (all - lv.goal.reduce((q, w) => q + w.left, 0))) / all + 0.01); if (on !== wear.lamps) wear.lamps = on; } if (pose.on && !pilot) { dress(dt, lock); wear.power = clamp((wear.t - 1.75) * 4, 0, 1) * (1 + (thing?.held ? 0.7 * thing.p : 0) + Math.max(0, bump) * 0.5) * (turbo > 0 ? 2 + 0.7 * Math.sin(time * 19) : 1); } bump = Math.max(0, bump - dt * 2.2); if (!lv.paused) { things(dt); runs(dt); } if (pose.on) gripping(dt); flying(sd); jewel(dt); moveParts(sd); moveSmoke(sd);
  const vis = worn.on || frozen ? 1 : pilot ? pilot.a : 0; shown += (vis - shown) * (1 - Math.exp(-dt * (vis ? 14 : 12))); if (worn.on && fit.k) light += (Math.min(1, 0.1 + 0.9 * fit.lamp) - light) * (1 - Math.exp(-dt * 6)); const l = pilot ? 1 : light, tint = l < 0.985 ? [0, 0, 0, (1 - l * l) * 0.8] : null;
  const shut = pose.on && !pilot && pose.closed > 0.5; if (shut !== wasShut) { wasShut = shut; if (wear.t > DRESSED && !thing?.held) sfx.servo(0.3, shut ? 1.15 : 0.85, 0.11); }
  if (aura) fire();
  drawSmoke(false); const list = [], hand = pose.on && shown > 0.02; if (hand) parts(list, shown < 0.98 ? { tint, alpha: shown } : { tint }); scene(list, tint); panel(list); models(list, now, { among: hand ? rubber(shown, l) : null }); if (hand) gleam(shown);
  if (thing?.hot > 0.05) { const [x, y] = scr([thing.x, thing.y, thing.z]); glow(x, y, size1 * (1.4 + thing.hot), 0xff7a1a, 0.5 * thing.hot); } if (gem?.size) glow(gem.sx, gem.sy, gem.size * 1.5, 0xdcecff, 0.35 * Math.min(1, gem.t * 2)); if (flash) { flash.t += dt; const a = 1 - flash.t / 0.4; if (a <= 0) flash = null; else glow(flash.x, flash.y, H * (0.35 + 0.5 * (1 - a)), 0xfff2d8, a * a * 1.2); }
  drawSmoke(true); drawParts(); if (heere) number(heere, 46 + 6.5 * String(heere).length, 161, 30, 1, 0); icons.length = 0; lv.frame(pass); if (icons.length) models(icons, now);
  end(); quake = Math.max(0, quake - dt * 5); const q = quake * quake * 7 * U; canvas.style.transform = q > 0.2 ? `translate(${(Math.sin(time * 91) * q).toFixed(1)}px,${(Math.cos(time * 77) * q).toFixed(1)}px) scale(1.02)` : "";
}
export const test = { last, bring: (id) => bring(id), press: (p) => { thing.p = p; }, open: (v) => { thing.open = v; }, crush: () => crush(), blow: (x, y) => blow(x, y), lv, plan, get job() { return job; }, heere: (n) => { heere = n; }, dressed: () => { wear.t = 99; dressed = true; }, look: (n) => { wear.look = n; }, wear, hold, pose, thing: () => thing, still: (f) => (stuck = f), stand, now: () => ({ x: thing?.x, y: thing?.y }) };
export const debug = () => ({ turbo: +Math.max(0, turbo).toFixed(1), ready, loaded: !!M, on: worn.on, away: +away.toFixed(2), pilot: !!pilot, frozen: +frozen.toFixed(2), thing: thing && { id: thing.id, x: Math.round(thing.x), y: Math.round(thing.y), z: Math.round(thing.z), held: thing.held, big: thing.big, fall: !!thing.fall, p: +thing.p.toFixed(2), t: +thing.t.toFixed(2), calm: thing.t > 1 && Math.hypot(thing.vx, thing.vy) < 30 }, near: +near.toFixed(2), closed: +pose.closed.toFixed(2), grip: pose.on && thing ? scr(place(...middle())).slice(0, 2).map(Math.round) : null, K: Math.round(pose.palm.K), lit: wear.lamps, heere, lv: lv.debug(), bits: bits.length, gem: !!gem, late: late(), glove: gloveDebug() });

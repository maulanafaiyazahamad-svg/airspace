// Patthar Kaagaz Kainchi against a robot. Its hand comes down from above into the player's room, swings three times and shows
// its sign, and the player's own hand answers. Then a real stone, a sheet of paper and scissors fly out of the hands and fight.
// The robot has made its choice before the count begins, it never looks at the player's hand first. But just before the third
// beat its fingers twitch towards what they are going to show. Who watches them can win every time. Every level is another
// robot: faster, with a smaller twitch, later on it sometimes pretends, and some have a habit that can be found out.
// Every fifth one is big and takes more hits. Who wins twice running hits twice as hard. The stars are the player's own lamps that are left.
import { stage, begin, end, room, glow } from "../engine/gl.js";
import { models, loadModel, dropModel, closeModels, facing, about, after, rotate, seen } from "../engine/model.js";
import { levels } from "../engine/levels.js";
import { ptr } from "../engine/pointer.js";
import { straight } from "../engine/signs.js";
import { part, burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { puff, moveSmoke, drawSmoke, readySmoke, dropSmoke, clearSmoke } from "../engine/smoke.js";
import { demoSign, loadDemo, dropDemo } from "../engine/demo.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import * as sfx from "../engine/sfx.js";
import { buzz, hand, view } from "../core.js";
import { loadHand, POSES } from "./haath.js";

const PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0], out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, over = (t) => { t = clamp(t, 0, 1) - 1; return 1 + 2.3 * t * t * t + 1.3 * t * t; };
const STONE = 0, PAPER = 1, SCISSORS = 2, POSE = ["fist", "open", "v"], NAMES = ["patthar", "kaagaz", "kainchi"], beats = (a, b) => (a - b + 3) % 3 === 1, KNOWS = "shahzad.knows.patthar";
//              seconds of one beat, the twitch before the third: how long and how far, how often it pretends first
const ROBOTS = [[0.7, 0.34, 0.46, 0], [0.64, 0.3, 0.43, 0], [0.59, 0.27, 0.4, 0], [0.55, 0.24, 0.37, 0.2], [0.51, 0.21, 0.35, 0.3], [0.48, 0.19, 0.33, 0.4], [0.45, 0.17, 0.31, 0.45], [0.42, 0.155, 0.29, 0.5], [0.4, 0.145, 0.27, 0.55]];
// what they like to play: anything, one after the other, one of them most of the time, everything twice
const HABIT = [null, () => (last.length ? (last[0] + 1) % 3 : 0), () => (Math.random() < 0.55 ? lv.n % 3 : (Math.random() * 3) | 0), () => (last.length % 2 ? last[0] : ((last[0] ?? 0) + 1 + ((Math.random() * 2) | 0)) % 3)];
/** The same number is always the same robot. lives: how many hits it takes. */
function plan(n) { const big = n % 5 === 0, q = 8 * (1 - Math.exp((1 - n) / 13)); return { big, lives: n === 1 ? 2 : big ? (n % 10 ? 4 : 5) : n < 6 ? 3 : 4, q, habit: n < 3 ? 0 : [0, 1, 2, 0, 3][n % 5] }; }
const PAINTS = [[0xe5262c, 0x24272e], [0xffbd12, 0x17181c], [0xf1f4f8, 0x1664ff], [0x16a656, 0xf4ead2], [0x17191f, 0xe0aa35], [0xff6a13, 0xf4f6fa], [0x2b63f0, 0xffd21c], [0xc4ccd6, 0xe5262c], [0x7b2fd6, 0xc8f03c], [0xf4f6fa, 0x17191f]];
const LIFE = [0x2a2d33, 0xff3b30, 0xffb21c, 0x3dff8a, 0x2f74ff, 0xc23dff], OFF = 0x2a2d33, HOT = [0xffffff, 0xffe28a, 0xffb13a], ROCK = { seat: 0xa39a8c }, PAGE = { white: 0xf7f5ee, paint: 0x9db8e0, tail: 0xe06a6a }, STEEL = 0xe4e9f0;
// what the hand that shows the game plays: its sign, the robot's sign
const SHOW = [[PAPER, STONE], [SCISSORS, PAPER], [STONE, SCISSORS]];

let H = null, C = null, alive = false, W = 0, HH = 0, U = 1, SZ = 200, time = 0, slow = 0;
let phase = "wait", t = 0, u = 0, beat = 0, spoken = 0, choice = 0, last = [], fake = 0, seenAs = [], mine = 0, fight = null, things = [], later = [], flash = [];
let job = null, robot = { n: 0, lives: 3 }, lives = 3, shows = true, pilot = false, round = 0, here = 0, away = 9, called = 0, told = [0, 0, 0], ties = 0, row = 0, smokeT = 0, sparkT = 0, next = null, shake = 0;
const me = { x: 0, y: 0, a: 0 }, ghost = { a: 0, x: 0, y: 0, pose: "fist" };
// how the robot's arm moves: springs that swing a little too far, like heavy metal does
const spring = (k, z = 0.62) => ({ x: 0, v: 0, to: 0, k, z }), B = { x: spring(60), y: spring(70, 0.6), yaw: spring(50), tip: spring(90, 0.5), lean: spring(80, 0.5), bend: spring(160, 0.5), side: spring(150, 0.55), roll: spring(40, 0.9) };
function layout() { W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); SZ = 205 * U; if (H) { H.at.size = Math.min(HH * 0.36, W * 0.84) * (job?.big ? 1.14 : 1); H.floor = HH + 160 * U; } }
const lv = levels("patthar", { name: "Patthar Kaagaz", begin: setUp, quiet: true });
/** Its speed and its twitch, between two of the robots above. Who loses again and again gets an easier one. */
const level = () => { const q = clamp(job.q - 0.8 * lv.fails, 0, ROBOTS.length - 1), i = Math.min(ROBOTS.length - 2, q | 0), a = ROBOTS[i], b = ROBOTS[i + 1]; return a.map((v, j) => mix(v, b[j], q - i)); };
function setUp(n) {
  job = plan(n); robot = { n: n - 1, lives: Math.max(2, job.lives - (lv.fails > 1 ? 1 : 0)) }; job.lives = robot.lives; lives = 3; row = 0; pilot = false; later = []; things = []; fight = null; hush(); lv.keep(); lv.fill(0); layout(); enter(); tell(n > 1 ? "new" : "hello", 1.5);
}
const restY = () => HH * 0.128, tell = (id, delay = 0) => later.push([delay, id]);

/* ---------- the robot ---------- */
function dress() {
  const [a, b] = job.big ? [[0x17191f, 0xe0aa35], [0xc4ccd6, 0xe5262c], [0x7b2fd6, 0xffc21c]][(lv.n / 5 - 1) % 3 | 0] : PAINTS[robot.n % PAINTS.length]; H.dye = { paint: a, paint2: b }; lamps();
}
/** One lamp for every life. All that are left have the colour that says how many, also when there are more than three. */
function lamps() { const n = robot.lives, c = LIFE[n]; H.dye = { ...H.dye, amber: n > 0 ? c : OFF, tail: n > 1 ? c : OFF, lamp: n > 2 ? c : OFF }; H.glow = { amber: n > 0 ? 2.4 : 0, tail: n > 1 ? 2.4 : 0, lamp: n > 2 ? 2.4 : 0 }; }
function enter() {
  phase = "enter"; t = beat = 0; H.whole(); dress(); H.pose("relax", 200); for (const k in B) Object.assign(B[k], { x: 0, v: 0, to: 0 }); B.y.x = -HH * 0.128 - H.at.size * 1.15; B.yaw.x = B.yaw.to = 0.36; B.roll.x = -PI * 2; last = []; ties = 0; sfx.servo(1, 0.7, 0.42);
}
/** Its hand while nothing happens: the fingers drum, and now and then it calls. */
function idles() {
  const p = POSES.relax.map((f) => f.slice()), on = (time % 3.4) < 1.5 ? 1 : 0.12; for (let f = 0; f < 4; f++) { const s = Math.max(0, Math.sin(time * 11 - f * 0.95)); p[f][0] += 20 * s * on - 8; p[f][1] -= 10 * s * on; } H.wants(p, 420);
  B.y.to = Math.sin(time * 1.25) * 5 * U; B.lean.to = Math.sin(time * 0.83) * 0.035; B.yaw.to = 0.36 + Math.sin(time * 0.6) * 0.09; B.tip.to = Math.sin(time * 1.05) * 0.04; B.bend.to = 0.1 + Math.sin(time * 0.9) * 0.05; B.side.to = 0;
}
/** What it will show, chosen before the count. Never the same three times running. */
/** In the first two levels it often takes what loses to the player's last sign: small children like to show the same one again, and the first win has to come soon. */
let before = -1;
function pick() { let c = lv.n < 3 && before >= 0 && Math.random() < 0.5 ? (before + 2) % 3 : (HABIT[job.habit] || (() => (Math.random() * 3) | 0))(); if (last.length > 1 && last[0] === c && last[1] === c) c = (c + 1 + ((Math.random() * 2) | 0)) % 3; last.unshift(c); return c; }
function count() { phase = "count"; t = u = 0; beat = 0; spoken = 0; choice = next ?? (pilot ? SHOW[round % 3][1] : pick()); next = null; fake = Math.random() < level()[3] ? (choice + 1 + ((Math.random() * 2) | 0)) % 3 : -1; H.pose("fist", 520); sfx.servo(0.7, 1.1, 0.14); seenAs = []; Object.assign(B.lean, { to: 0 }); B.side.to = 0; B.bend.to = 0; B.yaw.to = 0.3; B.tip.to = 0; B.y.to = HH * 0.05; }
const LEAD = 0.32;
/** The three swings: up slowly, down hard. */
function counts(dt) {
  const [len, long, far] = level(), b = pilot ? 0.72 : len; t += dt; if (t < LEAD) return 0; u += dt / b; const k = Math.floor(u), f = u - k, lift = f < 0.52 ? Math.sin((f / 0.52) * PI * 0.5) : 1 - ((f - 0.52) / 0.48) ** 2.4;
  if (spoken === k && f > 0.74 && k < 3) { say((b < 0.53 ? "b" : "a") + (k + 1)); spoken = k + 1; }
  if (k > beat) { beat = k; B.y.v += 420 * U; B.bend.v -= 5; sfx.thud(0.55); sfx.servo(0.55, 1 + k * 0.12, 0.13); buzz(12); if (beat === 3) { shows_(); return 0; } }
  if (k === 2) {                                                                     // the twitch that gives it away
    const at = (f * b - 0.1 * b) / long, two = fake >= 0; if (at > 0 && at < 1) { const c = two && at < 0.5 ? fake : choice; if (c === STONE) { H.pose("fist", 700); B.side.x += Math.sin(time * 95) * 0.02 * far * 2; } else H.pose(POSE[c], 700, "fist", far * (two ? 0.85 : 1)); } else H.pose("fist", 600);
  }
  return lift;
}
function shows_() { phase = "read"; t = 0; H.pose(POSE[choice], 1500); B.y.v += 260 * U; B.bend.to = choice === PAPER ? -0.12 : 0; sfx.snap(); buzz(20); }

/* ---------- the player's sign ---------- */
/** Which of the three signs it is, and how surely (0 to 1). One finger alone counts as scissors too: the tracker sometimes misses the second one, and small children leave it out. */
function sign() { const s = straight(hand.raw, hand.world), a = (s[0] + s[1]) / 2, m = Math.max(s[0], s[1]), b = 0.6 * s[2] + 0.4 * s[3], d = [a + b, 2 - a - b, 1 - m + b]; let k = 0; for (let i = 1; i < 3; i++) if (d[i] < d[k]) k = i; return [k, 1 - d[k]]; }
/** Looks at the hand after the third beat, until its sign is certain. A fist only counts after a moment, because it may still be opening. */
function reads(dt) {
  t += dt; if (pilot) return t > 0.1 ? decide(SHOW[round % 3][0]) : 0; const n = seenAs.length, a = seenAs[n - 1], b = seenAs[n - 2], wait = 0.46 + Math.min(0.28, ptr.every * 1.6);
  if (ptr.on && a && b && a[2] > -0.1 && a[0] === b[0] && a[1] > 0.42 && b[1] > 0.42 && (a[0] !== STONE || t > wait) && t > 0.06) return decide(a[0]);
  if (!ptr.on && t > 0.72) { const inside = me.x > W * 0.06 && me.x < W * 0.94 && me.y < HH * 0.97; if (inside && away < 2.6 && (!a || a[0] === STONE)) return decide(STONE); if (t > 1.05) return unclear(); }      // the tracker often loses a fist
  if (t > 1.3) { const c = [0, 0, 0]; for (const [k, q, at] of seenAs) if (at > 0.1) c[k] += q; const k = c.indexOf(Math.max(...c)); return c[k] > 0.5 ? decide(k) : unclear(); }
}
function looks() { if (!ptr.fresh || !ptr.on) return; const [k, q] = sign(); seenAs.push([k, q, phase === "read" ? t : -9]); if (seenAs.length > 24) seenAs.shift(); }
/** No sign to be seen: the robot shakes its finger, and once more. */
function unclear() { phase = "again"; t = 0; H.pose("point", 500); tell(ptr.on ? "again" : "haath", 0.15); sfx.servo(0.6, 1.4, 0.2); }

/* ---------- stone, paper, scissors ---------- */
/** Things that fly about. free = nobody leads them any more, they fall. */
function thing(p, o = {}) { const q = { m: C, part: p, x: 0, y: 0, z: 0, size: 1, Q: [0, 0, 0, 1], dye: p === "stone" ? ROCK : p.startsWith("blade") ? { paint: 0xe5322d, steel: STEEL } : PAGE, free: null, hide: false, ...o }; things.push(q); return q; }
function letGo(q, vx, vy, vz = 0, w = 6, ax = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], g = 1700, drag = 0) { if (!q.free) q.free = { vx, vy, vz, w, ax, g, drag, t: 0 }; }
function falls(dt) {
  for (const q of things) { const f = q.free; if (!f) continue; f.t += dt; f.vy += f.g * U * dt; const k = Math.exp(-f.drag * dt); f.vx *= k; f.vy *= k; f.vz *= k; q.x += (f.vx + (f.drag ? Math.sin(f.t * 5 + f.w) * 90 * U : 0)) * dt; q.y += f.vy * dt; q.z += f.vz * dt; q.Q = after(about(...f.ax, f.w * dt), q.Q); if (f.drag && q.bend) q.bend = [q.bend[0], Math.sin(f.t * 7) * 0.6, Math.sin(f.t * 5) * 0.5]; }
  if (things.some((q) => q.free && q.y > HH + 240 * U)) things = things.filter((q) => !q.free || q.y <= HH + 240 * U);
}
/** Scissors as one thing: middle, size, how they lie, how far open. */
function pair(o) { const a = thing("bladeA"), b = thing("bladeB"); if (o.dye) a.dye = b.dye = { ...a.dye, paint: o.dye }; return { a, b, set(x, y, z, size, lean, open, yaw = 0.35, tip = 0.1) { const Q = facing(yaw, tip, lean); for (const [q, s] of [[a, 1], [b, -1]]) { q.x = x; q.y = y; q.z = z; q.size = size; q.Q = after(Q, about(0, 1, 0, s * open)); } }, all: [a, b] }; }
const single = (p, o) => { const a = thing(p, o); return { a, set(x, y, z, size, lean, yaw = 0.3, tip = 0.15, bend) { Object.assign(a, { x, y, z, size, Q: facing(yaw, tip, lean) }); if (bend) a.bend = bend; }, all: [a] }; };
const middle = () => H.point(3, [0, 0, 0.42]), make = (k, bot) => (k === SCISSORS ? pair({ dye: bot ? H.dye.paint === 0x17191f ? H.dye.paint2 : H.dye.paint : 0x1f7bff }) : single(k === STONE ? "stone" : "sheet"));
function decide(k) {
  mine = k; phase = "fight"; t = 0; const p = middle(), q = [me.x, clamp(me.y, HH * 0.5, HH * 0.9)], c = [mix(W / 2, q[0], 0.2), clamp(mix(p[1], q[1], 0.6), HH * 0.55, HH * 0.6)]; B.y.to = -HH * (choice === STONE ? 0.035 : 0.085); if (!pilot && shows) { shows = false; try { localStorage.setItem(KNOWS, "1"); } catch {} }
  if (!pilot) before = k; fight = { mine: k, bot: choice, win: k === choice ? 0 : beats(k, choice) ? 1 : -1, c, home: [q, p], A: make(k, false), B: make(choice, true), hit: false, done: 0, spin: rand(0, 6), step: 0 }; sfx.swish(0.8);
}
/** The first moment: both fly out of the hands to their places. side 1 = the player's, below, -1 = the robot's, above. */
function flies(T, side, x, y, z = 0) { const h = fight.home[side > 0 ? 0 : 1], e = over(T / 0.42), k = ease(T / 0.3); return [mix(h[0], x, e), mix(h[1], y, e) , mix(0, z, e) + Math.sin(Math.min(1, T / 0.42) * PI) * 90 * U, SZ * mix(0.25, 1, k)]; }
function sparks(x, y, n = 40, v = 720, rgb = HOT) { burst(x, y, n, v * U, rgb, { life: 0.5, size: 2.6 * U, g: 700 * U }); flash.push({ x, y, t: 0, r: 150 * U, rgb: rgb[rgb.length - 1] }); }
const FIGHTS = {
  /** the stone breaks the scissors */
  0(T, F, dt, s, win, los) {
    const [x, y] = F.c, at = 0.66, spin = F.spin + T * 2.4;
    if (T < at) { const q = flies(T, -s, x, y - s * 62 * U), a = 0.34 + 0.26 * Math.cos(clamp((T - 0.16) / 0.4, 0, 1) * PI * 4); los.set(q[0], q[1], q[2], q[3], s > 0 ? PI + 0.12 : 0.12, a); const p = flies(T, s, x, y + s * 104 * U), g = clamp((T - 0.42) / 0.24, 0, 1), back = g < 0.5 ? -Math.sin(g * PI) * 26 * U : mix(-26 * U, 104 * U, ((g - 0.5) / 0.5) ** 2); win.set(p[0], p[1] - s * back, p[2], p[3], spin); if (T > 0.3 && F.step < 1) { F.step = 1; sfx.snip(0.7); } }
    else { if (!F.hit) { F.hit = true; slow = 0.1; sfx.smash(); buzz(60); sparks(x, y - s * 6 * U); los.all.forEach((q, i) => letGo(q, (i ? 1 : -1) * rand(300, 420) * U, -s * rand(330, 470) * U - 160 * U, rand(-100, 260) * U, (i ? 1 : -1) * rand(8, 13), [rand(-0.4, 0.4), rand(-0.4, 0.4), 1])); rule(); } const g = T - at; win.set(x, y + s * Math.exp(-g * 7) * Math.cos(g * 21) * 12 * U, 30 * U, SZ * (1 + 0.14 * Math.exp(-g * 6)), spin); }
    return at + 0.55;
  },
  /** paper wraps the stone */
  1(T, F, dt, s, win, los) {
    const [x, y] = F.c, a0 = 0.44, a1 = 0.82, q = flies(T, -s, x, y), e = ease((T - a0) / (a1 - a0));
    if (T < a1) { los.set(q[0], q[1], q[2], q[3], F.spin + Math.min(T, a0) * 3, 0.4, 0.2); const p = flies(T, s, x, y + s * 112 * U, 60 * U), g = out((T - a0) / 0.2), w = Math.sin(T * 17) * 0.35 * (1 - e); win.set(p[0], mix(p[1], y, g), mix(p[2], 96 * U, g), p[3] * mix(1, 0.86, e), mix(0.1 * s, 0.35, e), mix(0.3, 0.1, g), 0.1, [mix(w, 2.7, e), mix(-w * 0.6, 2.2, e), w]); if (e > 0.05 && F.step < 1) { F.step = 1; sfx.scrunch(); } }
    else { if (!F.hit) { F.hit = true; buzz(25); los.all[0].hide = win.all[0].hide = true; F.ball = single("ball"); sfx.thud(0.6); for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), v = rand(160, 380) * U; part(x + Math.cos(a) * 74 * U, y + Math.sin(a) * 66 * U, Math.cos(a) * v, Math.sin(a) * v - 60 * U, rand(0.4, 0.8), rand(2.4, 4) * U, any([0xffffff, 0xf0ede2, 0xcfdcf2]), SHRED, 700 * U, 2.4); } rule(); } const g = T - a1, j = Math.exp(-g * 3.4) * Math.sin(g * 38); F.ball.set(x + j * 7 * U, y, 40 * U, SZ * (1 + 0.16 * Math.exp(-g * 9) + 0.03 * j), 0.35 + j * 0.16, 0.3 + g * 0.8); }
    return a1 + 0.55;
  },
  /** scissors cut the paper in two */
  2(T, F, dt, s, win, los) {
    const [x, y] = F.c, a0 = 0.46, a1 = 1.02, half = 0.43 * SZ, from = y + s * (half + 92 * U), to = y - s * 6 * U, n = 3, g = clamp((T - a0) / (a1 - a0), 0, 1), st = Math.min(n - 0.001, g * n), k = Math.floor(st), f = st - k, open = T < a0 ? 0.36 : T < a1 ? 0.36 * (1 - ease(f / 0.55)) + 0.36 * ease((f - 0.6) / 0.4) * (k < n - 1 ? 1 : 0) : 0.32 * Math.max(0, Math.sin((T - a1) * 15)) * Math.exp(-(T - a1) * 3), run = (k + ease((f - 0.35) / 0.65)) / n, p = flies(T, s, x, from + s * 14 * U);
    win.set(p[0], T < a0 ? p[1] : mix(from, to, run), p[2] * 0.4 + 46 * U, p[3] * 0.98, s > 0 ? 0 : PI, open, 0.2); while (F.step < n && T > a0 + ((F.step + 0.12) / n) * (a1 - a0)) { F.step++; sfx.snip(); buzz(12); burst(x, mix(from, to, run) - s * 90 * U, 5, 240 * U, [0xffffff, 0xf0ede2], { life: 0.5, size: 2.4 * U, kind: SHRED, g: 800 * U, drag: 2 }); }
    const q = flies(T, -s, x, y), w = Math.sin(T * 15) * 0.4 * (1 - ease((T - 0.3) / 0.25));
    if (T < a0 + 0.06) los.set(q[0], q[1], q[2], q[3], 0.03, 0.12, 0.08, [w, -w, w * 0.6]);
    else { if (!F.L) { los.all[0].hide = true; F.L = single("sheetL"); F.R = single("sheetR"); } const cut = clamp(run * 1.12, 0, 1); if (T < a1) for (const [h, d] of [[F.L, -1], [F.R, 1]]) { const a = d * cut * 0.15 * s, py = -s * half; h.set(x + Math.sin(a) * -py * -1, y + py - Math.cos(a) * py, 0, SZ, 0.03 - a * 1, 0.12, 0.08, [0, d * 0, d * cut * 0.9 * s]); } else if (!F.hit) { F.hit = true; rule(); for (const [h, d] of [[F.L, -1], [F.R, 1]]) letGo(h.a, d * rand(210, 300) * U, -rand(60, 160) * U, 0, d * rand(1.4, 2.4), [rand(-0.5, 0.5), 0.4, d], 620, 1.5); } }
    return a1 + 0.5;
  },
  /** the same twice */
  tie(T, F, dt) {
    const [x, y] = F.c, k = F.mine, at = 0.6, d = k === STONE ? 118 : 128, g = clamp((T - 0.4) / 0.2, 0, 1) ** 2, near = k === STONE ? 56 : k === PAPER ? 6 : 34;
    if (T < at) for (const [q, s] of [[F.A, 1], [F.B, -1]]) { const p = flies(T, s, x, y + s * d * U), yy = p[1] - s * g * (d - near) * U; if (k === SCISSORS) q.set(p[0], yy, p[2] + s * 12 * U, p[3] * 0.92, (s > 0 ? 0 : PI) + 0.3, 0.36 + 0.2 * Math.cos(T * 26)); else q.set(p[0], yy, p[2] + (k === PAPER ? s * 14 * U : 0), p[3] * 0.94, k === STONE ? F.spin * s + T * 3 : 0.12 * s, 0.3, 0.15, k === PAPER ? [Math.sin(T * 16) * 0.4 * (1 - g), 0, 0.2] : null); }
    else if (!F.hit) {
      F.hit = true; slow = 0.06; buzz(30); if (k === STONE) { sfx.knock(1, 0.6); sfx.thud(1); sparks(x, y, 22, 560); } else if (k === SCISSORS) { sfx.khanak(1, 1); sfx.clank(1); sparks(x, y, 26, 620); } else { sfx.catchPaper(); burst(x, y, 10, 300 * U, [0xffffff, 0xf0ede2], { life: 0.5, size: 3 * U, kind: SHRED, g: 700 * U, drag: 2 }); }
      for (const [q, s] of [[F.A, 1], [F.B, -1]]) q.all.forEach((e, i) => (k === PAPER ? letGo(e, s * rand(120, 200) * U, -rand(80, 200) * U, 0, s * 2, [rand(-0.5, 0.5), 0.5, 1], 620, 1.5) : letGo(e, s * rand(170, 260) * U, s * 240 * U - 330 * U, rand(-60, 200) * U, s * (5 + i * 0.01), [0.2, 0.2, 1]))); ties++; tell(ties > 1 ? "same2" : "same1", 0.08);
    }
    return at + 0.75;
  },
};
/** Says who beats whom, but not every time. */
function rule() { const F = fight, w = F.win > 0 ? F.mine : F.bot; ties = 0; if (pilot || told[w] < 2 || Math.random() < 0.18) { told[w]++; tell(["t_pk", "t_kp", "t_kk"][w], 0.1); F.said = true; } }
function fights(dt) {
  const F = fight; t += dt; if (F.done) return strikes(dt); const s = F.win > 0 ? 1 : -1, stop = F.win ? FIGHTS[F.win > 0 ? F.mine : F.bot](t, F, dt, s, s > 0 ? F.A : F.B, s > 0 ? F.B : F.A) : FIGHTS.tie(t, F, dt);
  if (t > stop) { if (!F.win) { fight = null; pause(0.15); return; } F.done = 1; F.t = 0; F.w = F.ball || (s > 0 ? F.A : F.B); F.from = F.w.all.map((q) => [q.x, q.y, q.z, q.size, q.Q]); sfx.swish(1); }
}
/** The winner flies on and hits the loser: the robot's hand, or one of the player's lamps. */
function strikes(dt) {
  const F = fight; F.t += dt; const e = clamp(F.t / 0.26, 0, 1), k = e * e, up = F.win > 0, p = up ? middle() : lampAt(lives - 1), kind = up ? F.mine : F.bot, turn = kind === SCISSORS ? 0 : (up ? -1 : 1) * k * 2.2;
  F.w.all.forEach((q, i) => { const f = F.from[i]; q.x = mix(f[0], p[0], k); q.y = mix(f[1], p[1] + (up ? 40 : -30) * U, k); q.z = mix(f[2], up ? 60 * U : 40 * U, k); q.size = f[3] * mix(1, up ? 0.9 : 0.62, k); q.Q = after(about(0, 0, 1, turn), f[4]); });
  if (e < 1) return; const q = F.w.all[0]; F.w.all.forEach((h, i) => letGo(h, (up ? rand(-1, 1) : any([-1, 1])) * rand(180, 330) * U, (up ? 260 : -520) * U, 240 * U, rand(4, 8) * (i ? -1 : 1), [0.3, 0.3, 1])); fight = null; if (up) hurt(q.x, q.y); else ouch(q.x, q.y);
}

/* ---------- who was hit ---------- */
const FINGERS = ["f1", "f2", "f3", "thumb"], HAND = [...FINGERS, "palm", "back"];
/** The robot loses a life: its hand flies apart and comes together again, some of its armour stays away. The third time it breaks for good. */
function hurt(x, y) {
  slow = 0.13; sparks(x, y, 54, 900); buzz(90); B.y.v -= 1500 * U; B.tip.v += 5; B.lean.v += rand(-1, 1) * 3; B.side.v += rand(-1, 1) * 6; H.pose("open", 300); t = 0;
  if (pilot) { sfx.smash(0.8); H.burst([x, y], 520, 0.42, FINGERS); phase = "mend"; round++; return; }
  row++; const twice = row > 1 && lv.n > 1 && robot.lives > 1; robot.lives -= twice ? 2 : 1; if (row > 1) lv.combo(x, clamp(y, HH * 0.3, HH * 0.6), row); if (twice) { slow = 0.2; shake = 0.6; sparks(x, y, 40, 1200, [0xffffff, 0xffd24a, 0xff9a1c]); sfx.hitBig(); flash.push({ x, y, t: 0, r: 260 * U, rgb: 0xffc24a }); } lv.fill((job.lives - robot.lives) / job.lives); lamps(); sfx.lampOut(); sfx.smash(robot.lives ? 1 : 1.15); if (robot.lives >= 2) { H.burst([x, y], 560, 0.42, twice ? HAND : FINGERS); if (robot.lives === 2) H.shed([x, y], 420, "shellL"); phase = "mend"; if (!told.some((n) => n === 1)) tell(any(["shab", "waah"]), 0.5); }
  else if (robot.lives === 1) { H.burst([x, y], 640, 0.55, HAND); H.shed([x, y], 460, "shellR"); phase = "mend"; smoke(x, y, 8); if (Math.random() < 0.6) tell(any(["shab", "waah"]), 0.45); }
  else { const c = middle(); H.burst(c, 760, 0, HAND); H.shed(c, 560, "shellR", "shellL"); smoke(x, y, 18); phase = "dead"; flash.push({ x, y, t: 0, r: 330 * U, rgb: 0xffd9a0 }); tell(any(["jeet1", "jeet2"]), 0.55); lv.win(1.9, lives); }
}
function smoke(x, y, n) { for (let i = 0; i < n; i++) puff(x + rand(-30, 30) * U, y + rand(-40, 30) * U, rand(-120, 120) * U, rand(-140, 20) * U, rand(12, 22) * U, rand(40, 80) * U, rand(0.8, 1.5), 0.5, 0x6b6e75, 0x9a9da3, { up: 60 * U }); }
/** The player loses a life: one of the lamps goes out. */
function ouch(x, y) { t = 0; sparks(x, y, 30, 560, [0xffffff, 0xff9a7a, 0xff4a30]); sfx.lampOut(); sfx.thud(0.9); buzz([60, 40, 60]); shake = 1; if (pilot) { phase = "mend"; round++; return; } lives--; row = 0; lv.slip(); phase = "joy"; if (lives > 0) { if (Math.random() < 0.55) tell("are", 0.25); } else tell("haar", 0.45); }
/** Its little dance after a point: the fist goes up twice. */
function joys(dt) { t += dt; const n = lives > 0 ? 2 : 3; if (t < 0.12) H.pose(lives > 0 ? "fist" : "up", 420); const k = clamp((t - 0.1) / (0.24 * n), 0, 1), l = Math.abs(Math.sin(k * PI * n)); if (((k * n) | 0) !== beat && k > 0 && k < 1) { beat = (k * n) | 0; sfx.servo(0.5, 1.3, 0.1); } if (lives <= 0) { B.lean.to = -1.42; B.side.to = -0.1; B.yaw.to = 0.3; B.x.to = W * 0.29; B.y.to = HH * 0.13; } if (t > (lives > 0 ? 0.62 : 1.7)) { beat = 0; if (lives > 0) pause(0.1); else { phase = "over"; t = 0; leaves(); sfx.servo(0.9, 0.8, 0.4); lv.lose(0.8); tell("phir", 1); } } return l * 0.5; }
/** Out of the picture, and after a moment the next one comes. */
function leaves() { B.y.to = -HH * 0.128 - H.at.size * 1.6; B.y.k = 34; }
function pause(s) { phase = "idle"; t = -s; }

/* ---------- one frame ---------- */
/** One of the player's lamps on the screen, 0 to 2. */
const lampAt = (i) => { const q = panel(), v = rotate(q.Q, [[-0.105, 0, 0.105][clamp(i, 0, 2)], -0.08, 0]); return [q.x + v[0] * q.size, q.y - v[1] * q.size, q.z + v[2] * q.size]; };
const panel = () => ({ m: H.m, part: "panel", x: W / 2 + Math.sin(time * 60) * shake * 5 * U, y: HH - 58 * U + Math.sin(time * 47) * shake * 4 * U, z: 0, size: 330 * U, Q: facing(0, 0.12, Math.sin(time * 38) * shake * 0.05) });
function players(dt) {
  if (ptr.on) { here += dt; away = 0; } else { away += dt; if (away > 0.7) here = 0; }
  if (pilot && here > 0.12) stopShow(); else if (!pilot && !ptr.on && away > (shows ? 1 : 8) && phase === "idle" && t > 0 && lv.ready && lives === 3 && robot.lives === job.lives) { pilot = true; round = 0; }
  const x = pilot ? ghost.x : ptr.on ? ptr.cx : me.x, y = pilot ? ghost.y : ptr.on ? ptr.cy : me.y; me.x = x; me.y = y; me.a += ((ptr.on || pilot ? 1 : 0) - me.a) * Math.min(1, dt * 7);
}
function stopShow() { pilot = false; things = []; fight = null; later = []; hush(); H.whole(); told = [0, 0, 0]; pause(0.35); }
/** The hand that shows the game swings with the robot's. */
function shadowHand(dt, lift) { ghost.a += ((pilot ? 1 : 0) - ghost.a) * Math.min(1, dt * 6); const busy = phase === "fight" || phase === "read" || phase === "mend"; ghost.pose = pilot && busy ? POSE[SHOW[round % 3][0]] : "fist"; if (phase === "mend") ghost.pose = "fist"; ghost.x = W * 0.5; ghost.y = HH * 0.79 - lift * 58 * U; }
export function frame(now, real) {
  if (!alive || !H || !job) { begin(now); room(0.3, []); end(); return; } const d = Math.min(real, 0.05); real = lv.paused ? 0 : d; layout(); time += real; let dt = real; if (slow > 0) { slow -= real; dt = real * 0.22; }
  players(real); looks(); let lift = 0;
  if (phase === "enter") { t += dt; B.y.to = 0; B.y.k = 60; if (t > 0.45) B.roll.to = 0; else B.roll.to = B.roll.x; if (t > 0.5 && !beat) { beat = 1; H.pose("open", 260); sfx.servo(0.8, 1.2, 0.3); } if (t > 0.72 && beat === 1) { beat = 2; sfx.clunk(0.7); buzz(20); } if (t > 1.25) { beat = 0; pause(0.1); } }
  else if (phase === "idle") { t += dt; idles(); const go = pilot ? t > 0.5 : here > 0.4 && t > 0 && lv.ready; if (go && !H.apart) count(); else if (!pilot && !ptr.on && away > 4 && time - called > 14) { called = time; tell("haath", 0); } }
  else if (phase === "count") lift = counts(dt);
  else if (phase === "read") reads(dt);
  else if (phase === "again") { t += dt; B.side.to = Math.sin(t * 20) * 0.3 * (t < 0.75 ? 1 : 0); if (t > 1.1) pause(0); }
  else if (phase === "fight") fights(dt * tempo());
  else if (phase === "mend") { t += dt * tempo(); if (t > 0.5) H.pose("relax", 200); if (t > 0.6 && !H.apart) { sfx.clunk(0.6); pause(robot.n > 3 ? 0 : 0.12); } }
  else if (phase === "joy") lift = joys(dt);
  else if (phase === "dead") { t += dt; if (t > 0.9) leaves(); }
  for (const k in B) { const s = B[k]; for (let q = dt; q > 0; q -= 0.008) { const h = Math.min(q, 0.008); s.v += ((s.to - s.x) * s.k - s.v * 2 * Math.sqrt(s.k) * s.z) * h; s.x += s.v * h; } }
  Object.assign(H.at, { x: W / 2 + B.x.x, y: restY() + B.y.x - lift * HH * 0.13, yaw: B.yaw.x, tip: B.tip.x - lift * 0.3, lean: B.lean.x, bend: B.bend.x + lift * 0.42, side: B.side.x, roll: B.roll.x }); H.move(dt); falls(dt); moveParts(dt); moveSmoke(dt); shadowHand(real, phase === "count" ? lift : 0); shake = Math.max(0, shake - real * 2.6);
  for (const l of [...later]) if ((l[0] -= real) <= 0) { later.splice(later.indexOf(l), 1); say(l[1]); }
  wounds(dt); picture(now, real, d);
}
/** Later robots lose no time. */
const tempo = () => (pilot ? 1 : 1.08 + 0.3 * Math.min(1, (lv.n - 1) / 9));
/** What is broken smokes and sparks. */
function wounds(dt) {
  if (phase === "dead" || robot.lives < 2) { smokeT -= dt; if (smokeT <= 0) { smokeT = phase === "dead" ? 0.05 : 0.16; const p = H.point(0, [rand(-0.1, 0.1), -0.05, rand(-0.5, -0.24)]); if (p[1] > -60 * U) puff(p[0], p[1], rand(-16, 16) * U, rand(-40, -10) * U, 9 * U, 44 * U, 1.2, phase === "dead" ? 0.45 : 0.28, 0x55585f, 0x9a9da3, { up: 60 * U }); } }
  if (robot.lives < 3 && robot.lives > 0 && !pilot) { sparkT -= dt; if (sparkT <= 0) { sparkT = rand(0.5, 1.5) * robot.lives; const p = H.point(0, [rand(-0.09, 0.09), -0.1, -0.32]); if (p[1] > 0) burst(p[0], p[1], 7, 260 * U, HOT, { life: 0.35, size: 1.8 * U, g: 800 * U }); } }
}
/** A soft light around a lamp that is on and looks at the player. */
function halo(p, n, rgb, r, a) { if (n < 0.15) return; const [x, y, k] = seen(...p); glow(x, y, r * k, rgb, a * n); glow(x, y, r * 0.42 * k, 0xffffff, a * n * 0.5); }
function picture(now, dt, d) {
  begin(now); room(0.5, [[me.x, me.y, 205 * U, 0xfff0da, 0.85 * me.a], [W / 2, HH * 0.3, 270 * U, 0xc6dcff, 0.5], [W / 2, HH * 0.98, 150 * U, LIFE[lives], 0.2]]);
  if (ghost.a > 0.02) demoSign(ghost.pose, ghost.x, ghost.y - 14 * U, Math.min(W * 0.31, 128 * U), view.facing === "user", ghost.a * 0.98);
  drawSmoke(false); const list = H.list([]), P = panel(), n = lives, c = LIFE[n]; P.dye = { paint: 0x1f6fe0, amber: n > 0 ? c : OFF, tail: n > 1 ? c : OFF, lamp: n > 2 ? c : OFF }; P.glow = { amber: n > 0 ? 2.4 : 0, tail: n > 1 ? 2.4 : 0, lamp: n > 2 ? 2.4 : 0 }; list.push(P); for (const q of things) if (!q.hide) list.push(q); models(list, now); drawSmoke(true);
  const back = H.spot[4], look = rotate(back.Q, [0, -1, 0])[2]; if (!H.apart && look > 0.2) [-0.066, 0, 0.066].forEach((x, i) => { if (robot.lives > i) halo(H.point(4, [x, -0.105, 0.108]), look, LIFE[robot.lives], 26 * U, 0.55); }); for (let i = 0; i < lives; i++) halo(lampAt(i), 1, c, 30 * U, 0.5);
  for (const f of flash) { f.t += dt; const k = f.t / 0.28; if (k < 1) { glow(f.x, f.y, f.r * (0.5 + k * 0.7), f.rgb, (1 - k) * 0.9); glow(f.x, f.y, f.r * 0.4, 0xffffff, (1 - k) ** 2); } } if (flash.length && flash[0].t > 0.28) flash.shift(); drawParts();
  lv.frame(d); end();
}

/* ---------- open and close ---------- */
export async function open() {
  alive = true; H = C = null; time = slow = shake = 0; phase = "wait"; t = 0; things = []; later = []; flash = []; fight = null; seenAs = []; told = [0, 0, 0]; pilot = false; here = 0; away = 0; called = 0; ghost.a = me.a = 0; next = null; clearParts(); clearSmoke(); shows = true; job = null; lives = 3; layout(); me.x = W / 2; me.y = HH * 0.75;
  try { shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadVoice("patthar"); readySmoke();
  const [h, c] = await Promise.all([loadHand(), loadModel("cheez"), loadDemo()]); if (!alive) { h.drop(); dropModel(c); return; } H = h; C = c; H.click = () => sfx.clank(0.55); await lv.open();
}
export function close() { alive = false; lv.close(); hush(); H?.drop(); dropModel(C); dropDemo(); H = C = job = null; things = []; closeModels(); dropSmoke(); clearParts(); }
export function resize() { if (H) { layout(); lv.resize(); } }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!H && !!job && phase !== "wait", lv: lv.debug(), phase, t: +t.toFixed(2), beat, pilot, robot: { ...robot, choice: NAMES[choice] }, lives, mine: NAMES[mine], win: fight?.win ?? null, things: things.length, sight: seenAs.slice(-1)[0] || null, apart: !!H?.apart });
export const test = { lv, plan, level: () => level(), get H() { return H; }, POSES, choose: (k) => (next = k), lives: (p, r) => { if (p != null) lives = p; if (r != null) { robot.lives = r; lamps(); } }, begin: () => { pilot = false; shows = false; pause(0); }, start: () => { pilot = false; shows = false; things = []; fight = null; later = []; lives = 3; robot.lives = job.lives; row = 0; H.whole(); lamps(); count(); }, play: (k, c) => { pilot = false; shows = false; things = []; choice = c; H.pose(POSE[c], 900); me.x = W / 2; me.y = HH * 0.78; decide(k); }, get B() { return B; }, get things() { return things; }, sign };

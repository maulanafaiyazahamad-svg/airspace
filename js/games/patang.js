// Patang: kites over the roofs of an old city. The player's own hand holds the string and the kite follows it. Where two
// strings cross they rub, and the faster one cuts. A cut kite sails down and can be caught by hand. From the third level on
// there are black kites that come to cut the player's own. In every tenth level a giant one hangs on several strings, and
// in the fifth ones between them it rains cut kites. Every level has its time of day.
import { stage, begin, end, draw, glow, drop, region, pic, part as piece, paint, strip } from "../engine/gl.js";
import { levels } from "../engine/levels.js";
import { read } from "../engine/progress.js";
import { ptr, hit, near, easyReach } from "../engine/pointer.js";
import { part, burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { bytes } from "../engine/assets.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { quality } from "../engine/quality.js";
import { camWindow } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { openKites, closeKites, kite, drawKites, light, dor, hang, crossing, DESIGNS } from "./kites.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0];
const KNOWS = "shahzad.knows.patang", M = 14, N = 11, GOLD = 0xffd24a;
// where the pictures lie: left, right, top, bottom, in parts of the screen's height, 0 = the middle and the upper edge (tools/patang/pack.py prints this)
const SKY = [-0.35, 0.35, -0.06, 0.86], CITY = [-0.35, 0.35, 0.63588, 1.06], ROOF = [-0.35, 0.35, 0.83176, 1.06], TIMES = ["din", "shaam", "raat"];
// hands of the people on the roofs, that is where the other strings begin; the last two are beyond the edges
const HOME = [[-0.053, 0.826], [-0.088, 0.848], [0.012, 0.797], [0.04, 0.807], [0.066, 0.843], [-0.28, 0.87], [0.28, 0.85]];
// day: 0 day, 1 evening, 2 night. others: how many other kites, foes: how many of them come to cut at the same time. any, black, gold: what is asked for. Every cut kite counts, and once more when it is caught.
// time: how long the bar lasts. rain: seconds between two cut kites that sail down. boss: on so many strings hangs the giant one
const FIRST = [{ day: 0, others: 2, any: 8, time: 50 }, { day: 0, others: 3, any: 14, time: 55 }, { day: 0, others: 3, foes: 1, any: 12, black: 2, time: 55 }, { day: 1, others: 3, foes: 1, any: 14, black: 3, time: 58 }, { day: 1, rain: 1.05, any: 15, time: 50 }, { day: 2, others: 3, foes: 1, any: 14, black: 2, gold: 1, time: 60 }, { day: 0, others: 4, foes: 2, black: 7, time: 55 }, { day: 1, others: 4, foes: 1, any: 22, black: 3, time: 62 }, { day: 2, others: 4, foes: 2, any: 14, black: 5, gold: 1, time: 62 }, { day: 2, boss: 3 }];
const KIND = ["any", "black", "gold"];
/** The same number is always the same level. */
function plan(n) {
  let l = FIRST[n - 1]; const k = 1 - Math.exp((1 - n) / 11), d = (m) => ((n * 7919 + m * 104729) % 1009) / 1009, day = (n + ((n / 5) | 0)) % 3;
  if (!l) {
    const w = n % 5, others = 3 + Math.round(d(1) + k), any = [0, 18 + 8 * k, 0, 12 + 6 * k, 15 + 7 * k][w], black = [0, 3, 6 + 3 * k, 3 + 3 * k, 4 + 3 * k][w], gold = w === 3 || d(2) < 0.35 ? 1 : 0;
    l = n % 10 === 0 ? { boss: Math.min(5, 2 + ((n / 10) | 0)), others: 1, foes: 1 } : w === 0 ? { rain: 1 - 0.42 * k, any: 16 + 16 * k, time: 46 } : { others, foes: w === 2 || d(3) < k ? 2 : 1, any, black, gold, time: 58 }; l.day = day;
  }
  const o = { others: 0, foes: 0, any: 0, black: 0, gold: 0, ...l, k }, more = Math.min(1, (n - 1) / 4); o.any *= (1 + 0.4 * more) * (1 + 0.3 * k); o.black *= (1 + 0.25 * more) * (1 + 0.2 * k); if (o.time) o.time *= (1 - 0.3 * more) * (1 - 0.3 * k); for (const q of KIND) o[q] = Math.round(o[q]); return o;      // the robot players won every level with three stars and most of the time left
}
const DYES = [[0xff2458, 0xffd21c, 0x1fa8ff], [0xffc400, 0xe8174b, 0xffffff], [0x18b86a, 0xfff2c2, 0xff6a00], [0x2f6bff, 0xffffff, 0xff2f62], [0xff6f0f, 0xffffff, 0x12924f], [0xff4fa0, 0xfff36b, 0x7a35ff], [0x8a3cff, 0xffe14a, 0xff4f9a], [0x00b7c2, 0xff3d57, 0xfff0a8], [0xffffff, 0xff2f55, 0x2b62ff], [0xe81e2e, 0xffffff, 0xffc21c], [0xc8f03c, 0xff3f8e, 0x1b46d8]];
const FOE = [0x16161c, 0xf2f2f2, 0xf0142a], AT = (n) => DESIGNS.indexOf(n);
const STRING = { din: [0xffffff, 0xff2f7e], shaam: [0x5b2436, 0xd81860], raat: [0xc9dcff, 0xff7ab4] };

let A = null, alive = false, W = 0, H = 0, U = 1, Z = 1, time = 0, real = 0, slow = 0;
let job = null, S = null, asks = [], made = 0, losses = 0, big = null, dropT = 0, caughtAt = -9, shows = true, pilot = false, away = 9, said = -9, later = [], flights = [], rings = [], wait = 0, streak = 0, streakT = 0, gilt = 0;
let others = [], falls = [], far = [], bangs = [], K = null, born = 0, gone = 0;
let was = null, now_ = null, blendT = 1, busy = null;                    // the time of day before and now, and how far it has changed
const G = { on: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, a: 0 }, P = new Float32Array(M * 2), T = new Float32Array(M * 2), LOOSE = new Float32Array(M * 2), sag = [0, 0], eye = [0, 0];
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); Z = Math.max(H, (W + 130 * U) / 0.7); }
const lv = levels("patang", { name: "Patang", begin: setUp, all() { if (!job.boss) lv.win(1); }, over() { say("p_phir", 0.5); lv.lose(); } });
/** speed: of the others. self: how fast strings part by themselves. takes: seconds until they have cut mine. swing: how much a fast string cuts. safe: how fast mine has to move so that they can't cut it. */
function setUp(n) {
  job = plan(n); const k = clamp(job.k - 0.09 * lv.fails, 0, 1); S = { speed: mix(0.62, 1.6, k), self: mix(0.34, 0.04, Math.sqrt(k)), takes: mix(3, 1.35, k), swing: mix(5, 2.8, k), safe: mix(230, 800, k * k) };
  pilot = false; flights = []; later = []; streak = 0; gone = 0.2; wait = 0.7; dropT = 0.3; big = null; others = others.filter((o) => !o.rope); others.forEach((o, i) => { o.mine = o.theirs = 0; if (i > 1 || o.foe || !job.others || job.boss) goes(o); }); if (job.rain && K && K.state !== "home") { K.state = "home"; K.t = 0; }
  if (now_ && now_.name !== TIMES[job.day] && job.day) later.push([2.1, job.day === 1 ? "p_shaam" : "p_raat"]); toTime(TIMES[job.day]);
  made = losses = 0; asks = job.boss ? [] : KIND.filter((q) => job[q]); if (job.boss) { lv.keep(); lv.goals([{ n: job.boss, icon: (x, y, s) => small(x, y, s, BLACK) }]); newBig(); } else { lv.time(job.time); lv.goals(asks.map((q) => ({ n: job[q], icon: (x, y, s) => small(x, y, s, ICON[q]) }))); }
}
/** Which of the goals a kite helps, -1: none that is still open. */
const asked = (q) => { const i = asks.indexOf(q); return i >= 0 && lv.need(i) - flights.filter((f) => f.i === i).length > 0 ? i : -1; };
/** A small kite for the row at the top. */
function small(x, y, s, l) { kite({ x, y: y + 1 * U, r: s * 0.52, turn: Math.sin(time * 2.2 + x * 0.04) * 0.12, yaw: 0, pitch: 0.2, phase: time * 6 + x, flutter: 1, design: l.design, dyes: l.dyes, foil: l.foil || 0, lamp: dayNow("raat") * 0.9 }); drawKites(); }
/** A place of the city on the screen; depth: how much it moves against the sky. */
const DEEP = { sky: 8, city: 22, roof: 52 }, cx = (u, d) => W / 2 + u * Z - eye[0] * DEEP[d] * U, cy = (v, d) => H - (1 - v) * Z - eye[1] * DEEP[d] * U;

/* ---------- kites ---------- */
/** A point of the kite itself, x to its right and y to its nose, on the screen. */
const on = (k, x, y, out = [0, 0]) => { const c = Math.cos(k.turn), s = Math.sin(k.turn); x *= Math.cos(k.yaw); y *= Math.cos(k.pitch); out[0] = k.x + (x * c + y * s) * k.r; out[1] = k.y - (y * c - x * s) * k.r; return out; };
const BLACK = { design: AT("aankh"), dyes: FOE }, SUN = { design: AT("suraj"), dyes: [0xff5a1f, 0xffd21c, 0xffffff] }, GOLDEN = { design: AT("suraj"), dyes: [0xffb81c, 0xffe07a, 0xffffff], foil: 1 }, FIRSTKITE = { design: AT("tara"), dyes: DYES[0] }, ICON = { any: SUN, black: BLACK, gold: GOLDEN };
const look = () => { const d = (Math.random() * 9) | 0; return { design: d === AT("aankh") ? AT("teer") : d, dyes: any(DYES) }; };
const fresh = (x, y, r, o) => ({ x, y, vx: 0, vy: 0, r, turn: 0, tv: 0, yaw: 0, pitch: 0.35, phase: rand(0, 6), flutter: 1, foil: 0, lamp: 0, bulge: 1, way: (Math.random() * 4) | 0, ...o });
/** How a flying kite leans and shakes: its nose goes where it flies, and it is never quite still. */
function leans(k, dt, lively = 1) {
  const v = Math.hypot(k.vx, k.vy), want = clamp(Math.atan2(k.vx, 330 * U - k.vy * 0.55), -1.9, 1.9) + Math.sin(time * 1.9 + k.phase) * 0.07 + Math.sin(time * 3.7 + k.phase * 2.3) * 0.035;
  for (let i = 0; i < 2; i++) { k.tv += ((want - k.turn) * 150 * lively - k.tv * 13) * dt * 0.5; k.turn += k.tv * dt * 0.5; }
  k.phase += dt * (7 + Math.min(16, v / (42 * U))); k.flutter += (1 + Math.min(2.2, v / (330 * U)) - k.flutter) * Math.min(1, dt * 6); k.yaw = clamp(k.tv * 0.09, -0.6, 0.6) + Math.sin(time * 1.3 + k.phase * 0.1) * 0.1; k.pitch = 0.32 + clamp(k.vy / (1500 * U), -0.25, 0.4);
}
function newKite() { const l = born++ ? look() : FIRSTKITE; K = fresh(G.x, G.y - 30 * U, 57 * U, { ...l, full: 57 * U, state: "rise", t: 0, bx: G.x, by: G.y, pbx: G.x, pby: G.y, hurt: 0, tails: [-1, 1].map((s) => ({ s, p: Array.from({ length: 11 }, () => [G.x, G.y, G.x, G.y]) })) }); sfx.swish(0.7); }
/** My kite is where the hand is, only higher up. */
function myKite(dt) {
  if (!K) { if (!job.rain && G.a > 0.5 && (gone -= dt) <= 0) newKite(); return; }
  K.t += dt; const e = K.state === "rise" ? ease(K.t / 0.85) : K.state === "home" ? 1 - ease(K.t / 0.6) : 1; if (K.state === "rise" && K.t > 0.85) K.state = "fly"; if (K.state === "home" && K.t > 0.6) { K = null; return; } K.r = K.full * (0.25 + 0.75 * e);
  const tx = clamp(W / 2 + (G.x - W / 2) * 1.25, 0.13 * W, 0.87 * W) + Math.sin(time * 0.9) * 5 * U, ty = mix(G.y - 60 * U, clamp(0.84 * G.y - 0.3 * H, 0.1 * H, 0.56 * H), e) + Math.sin(time * 1.27) * 4 * U, tug = clamp(G.vy / (900 * U), 0, 1.6) * 1500 * U;      // a tug makes it leap up first
  for (let i = 0; i < 3; i++) { const h = dt / 3; K.vx += ((tx - K.x) * 95 - K.vx * 15) * h; K.vy += ((ty - K.y) * 95 - K.vy * 15 - tug) * h; K.x += K.vx * h; K.y += K.vy * h; }
  leans(K, dt, 1.15); K.pbx = K.bx; K.pby = K.by; bridle(K, G.x, G.y); const lit = dayNow("raat"); K.lamp = lit * 0.9;
  for (const q of K.tails) ribbon(K, q, dt);
}
/** The place where the string is tied: a little in front of the kite, on the side of the one who holds it. */
function bridle(k, x, y) { const c = on(k, 0, 0.16, B0), dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy) || 1, f = Math.min(k.r * 0.3, l * 0.4); k.bx = c[0] + (dx / l) * f; k.by = c[1] + (dy / l) * f; }
const B0 = [0, 0], B1 = [0, 0], B2 = [0, 0];
function ribbon(k, q, dt) {
  const L = 11.5 * U * (k.r / k.full), a = on(k, 0.13 * q.s, -0.93, B0), p = q.p; for (let i = 1; i < p.length; i++) { const o = p[i], vx = clamp((o[0] - o[2]) * 0.94, -40 * U, 40 * U), vy = clamp((o[1] - o[3]) * 0.94, -40 * U, 40 * U); o[2] = o[0]; o[3] = o[1]; o[0] += vx + Math.sin(time * 5.2 - i * 0.75 + q.s) * 330 * U * dt * dt * i * 0.3; o[1] += vy + 620 * U * dt * dt; }
  p[0][0] = a[0]; p[0][1] = a[1]; for (let i = 1; i < p.length; i++) { const c = p[i - 1], o = p[i], dx = o[0] - c[0], dy = o[1] - c[1], l = Math.hypot(dx, dy) || 1; o[0] = c[0] + (dx / l) * L; o[1] = c[1] + (dy / l) * L; }
}
/** Everybody else's kite. */
function newOther(o = {}) {
  const used = others.map((q) => q.home), free = HOME.filter((h) => !used.includes(h)), home = o.home || any(free.length ? free : HOME), foe = o.foe ?? (lv.playing && others.filter((q) => q.foe && !q.rope).length < job.foes && (asked("black") >= 0 || lv.n > 8) && (made > 0 || !job.any)), gold = o.gold ?? (!foe && !pilot && made > 2 && !others.some((q) => q.gold) && Math.random() < (asked("gold") >= 0 ? 0.5 : lv.n > 1 ? 0.07 : 0)), odd = !foe && !gold && lv.n > 2 && Math.random() < 0.3;
  const l = foe ? BLACK : gold ? GOLDEN : odd ? { design: 9 + ((Math.random() * 3) | 0), dyes: any(DYES) } : look(), r = (gold ? 40 : foe ? 45 : rand(37, 44)) * U, x = cx(home[0], "city"), y = cy(home[1], "city");
  const k = fresh(x, y, r, { ...l, full: r, home, foe, gold, state: "rise", t: 0, mine: 0, theirs: 0, tx: 0, ty: 0, next: 0, anger: rand(2.5, 5), touch: 0, p: new Float32Array(N * 2), sx: 0, sy: 0, bx: x, by: y }); wander(k); k.x = x + (k.tx - x) * 0.12; k.y = y - 40 * U; others.push(k); made++; return k;
}
/** Its owner pulls it down again. */
function goes(o) { if (o.state !== "home") { o.state = "home"; o.t = 0; } }
function wander(o) { const side = o.home[0] > 0 ? -1 : 1; o.tx = clamp(W / 2 + side * rand(-0.12, 0.42) * W, 0.11 * W, 0.89 * W); o.ty = rand(0.29, 0.52) * H; o.next = rand(1.7, 3.6) / S.speed; }
function fly(o, dt) {
  if (o.rope) { onRope(o, dt); return; } o.t += dt; const e = o.state === "rise" ? ease(o.t / 1.5) : o.state === "home" ? 1 - ease(o.t / 1.4) : 1; if (o.state === "rise" && o.t > 1.5) o.state = "fly"; o.r = o.full * (0.22 + 0.78 * e);
  if ((o.next -= dt) <= 0) wander(o); let tx = o.tx, ty = o.ty, k = S.speed * (o.gold ? 1.45 : 1); if (o.state === "home") { tx = cx(o.home[0], "city"); ty = cy(o.home[1], "city"); k = 2.2; }
  if (o.foe && o.state === "fly" && K && K.state === "fly" && G.on && lv.ready) { o.anger -= dt; if (o.anger < 0) { const side = o.home[0] > P[M] / Z - W / 2 / Z ? -1 : 1; tx = clamp(K.x + side * 74 * U, 0.08 * W, 0.92 * W); ty = K.y - 26 * U + Math.sin(time * 2) * 12 * U; k *= 1.5; if (o.anger < -7) o.anger = rand(2, 4) / S.speed; } }
  if (K && !o.foe && o.state === "fly") { const dx = tx - K.x, dy = ty - K.y, d = Math.hypot(dx, dy); if (d < 84 * U) { ty = K.y + (dy < 0 ? -1 : 1) * 90 * U; } }
  const f = 5.5 * k, v = 230 * U * k; let ax = clamp((tx - o.x) * 1.7, -v, v), ay = clamp((ty - o.y) * 1.7, -v, v); o.vx += (ax - o.vx) * Math.min(1, dt * f * 0.6); o.vy += (ay - o.vy) * Math.min(1, dt * f * 0.6); o.x += o.vx * dt; o.y += o.vy * dt;
  leans(o, dt, 0.7); o.lamp = dayNow("raat") * (o.gold ? 0.3 : 0.8); const hx = cx(o.home[0], "city"), hy = cy(o.home[1], "city"); bridle(o, hx, hy); tied(o, hx, hy, dt);
}
function tied(o, hx, hy, dt) {
  const len = Math.hypot(o.bx - hx, o.by - hy); o.sx += (-o.vx * 0.12 - o.sx) * Math.min(1, dt * 5); o.sy += (len * 0.05 - o.vy * 0.05 - o.sy) * Math.min(1, dt * 5); hang(o.p, N, hx, hy, o.bx, o.by, o.sx, o.sy);
}

/* ---------- the giant one ---------- */
// it hangs on several strings, one for every roof. What is rubbed through stays so, the string gets thinner. Only when all of them are cut does it come down
const ROPES = [[-0.2, 0.862, -0.5, 0.14], [0.2, 0.85, 0.5, 0.14], [0.012, 0.797, 0, -0.2], [-0.1, 0.848, -0.24, 0.3], [0.1, 0.843, 0.24, 0.3]];
function newBig() {
  const r = 104 * U; big = fresh(W / 2, cy(0.84, "city"), r, { ...BLACK, full: r, state: "rise", t: 0, tx: W / 2, ty: 0.32 * H, next: 1.5, anger: 5, bx: W / 2, by: H, way: 1 });
  for (const [u, v, x, y] of ROPES.slice(0, job.boss)) others.push({ rope: true, foe: true, home: [u, v], knot: [x, y], state: "rise", t: 0, mine: 0, theirs: 0, touch: 0, anger: 1, vx: 0, vy: 0, x: 0, y: 0, sx: 0, sy: 0, bx: 0, by: 0, p: new Float32Array(N * 2) });
}
function moveBig(dt) {
  const o = big; o.t += dt; const e = o.state === "rise" ? ease(o.t / 2.4) : 1; if (o.state === "rise" && o.t > 2.4) { o.state = "fly"; for (const q of others) if (q.rope) q.state = "fly"; } o.r = o.full * (0.16 + 0.84 * e);
  if ((o.next -= dt) <= 0) { o.tx = rand(0.36, 0.64) * W; o.ty = rand(0.25, 0.4) * H; o.next = rand(1.8, 3.2) / S.speed; } let tx = o.tx, ty = o.ty, k = S.speed;
  if (o.state === "fly" && K && K.state === "fly" && G.on && lv.ready) { o.anger -= dt; if (o.anger < 0) { tx = clamp(K.x + (K.x < W / 2 ? 1 : -1) * 70 * U, 0.2 * W, 0.8 * W); ty = clamp(K.y, 0.22 * H, 0.42 * H); k *= 1.35; if (o.anger < -4.5) o.anger = rand(2.5, 4) / S.speed; } }
  const v = 200 * U * k, f = Math.min(1, dt * 3 * k); o.vx += (clamp((tx - o.x) * 1.6, -v, v) - o.vx) * f; o.vy += (clamp((ty - o.y) * 1.6, -v, v) - o.vy) * f; o.x += o.vx * dt; o.y += o.vy * dt; leans(o, dt, 0.5); o.lamp = dayNow("raat") * 0.8;
}
/** One of the strings of the giant one. */
function onRope(o, dt) { if (!big) return; o.t += dt; o.anger = big.anger; on(big, o.knot[0], o.knot[1], B0); o.bx = o.x = B0[0]; o.by = o.y = B0[1]; o.vx = big.vx; o.vy = big.vy; tied(o, cx(o.home[0], "city"), cy(o.home[1], "city"), dt); }
/** One of them is through: it jerks and pulls away. With the last one it comes down. */
function snapped(o, x, y) {
  const n = others.filter((q) => q.rope).length, side = o.knot[0] < 0 ? 1 : -1; if (pilot || !lv.playing) return; lv.got(0, x, y, 0xffc04a); lv.fill((job.boss - n) / job.boss); sfx.smash(0.5); buzz(60);
  if (n) { big.tv += side * 13; big.vx += side * 420 * U; big.vy -= 260 * U; big.anger = 1.2; tell(any(["p_kaata", "p_kaatdi"]), 0.12); return; }
  const k = big; big = null; slow = 0.42; k.bx = k.x; k.by = k.y; drift(k, k.x, k.y + 60 * U); k.giant = true; k.tv += side * 9; flash(k.x, k.y, 2.2); burst(k.x, k.y, 46, 760 * U, [0x16161c, 0xf2f2f2, 0xf0142a, 0xffc04a], { life: 1.5, size: 5.2 * U, kind: SHRED, g: 420 * U, drag: 2.2 }); sfx.hitBig(); buzz(140); tell("p_kaipo", 0.25, true); for (let i = 0; i < 6; i++) later.push([0.5 + i * 0.32, "bang"]); lv.win(2.1, lv.stars);
}

/* ---------- strings that cross ---------- */
function rub(dt) {
  if (!K || K.state !== "fly" || !G.on || !(pilot || lv.ready)) { for (const o of others) { o.touch = 0; if (!o.rope) o.mine = Math.max(0, o.mine - dt * 0.4); o.theirs = Math.max(0, o.theirs - dt * 0.7); } if (K) K.hurt *= Math.exp(-dt * 6); return; } const wide = near(); let hurt = 0;
  const way = Math.max(Math.hypot(G.x - G.px, G.y - G.py), Math.hypot(K.bx - K.pbx, K.by - K.pby)), n = Math.min(6, 1 + Math.floor(way / (24 * U)));
  for (const o of [...others]) {
    if (o.state !== "fly") continue; let c = null; for (let j = n; j > 0 && !c; j--) { const t = j / n; if (t < 1) hang(T, M, mix(G.px, G.x, t), mix(G.py, G.y, t), mix(K.pbx, K.bx, t), mix(K.pby, K.by, t), sag[0], sag[1]); const q = crossing(t < 1 ? T : P, M, o.p, N); if (q && q[2] > 0.04) c = [...q]; }
    if (!c) { o.touch = 0; if (!o.rope) o.mine = Math.max(0, o.mine - dt * 0.3); o.theirs = Math.max(0, o.theirs - dt * 0.7); continue; }
    const [x, y, s, u] = c, v = Math.hypot(mix(G.vx, K.vx, s) - o.vx * u, mix(G.vy, K.vy, s) - o.vy * u) / (U * wide); if (!o.touch) sfx.zip(0.35, 1); o.touch += dt; o.hx = x; o.hy = y;
    o.mine += dt * (gilt > 0 ? 9 : S.self + S.swing * clamp((v - 60) / 520, 0, 2.4)) * (o.rope ? 0.15 : o.foe ? 0.6 : 1); if (gilt > 0) o.theirs = 0; else if (o.foe) o.theirs += (dt / (S.takes * (o.rope ? 0.7 : 1))) * (1 - clamp((v - 60) / (S.safe + (o.rope ? 250 : 0)), 0, 1)); else if (job.foes) o.theirs += (dt / (S.takes * 3)) * (1 - clamp((v - 40) / 160, 0, 1)); hurt = Math.max(hurt, o.theirs);
    const bad = o.theirs > o.mine && o.theirs > 0.12, heat = Math.max(o.mine, o.theirs); sparks(x, y, v, heat, bad, dt); if ((v > 1050 && (!o.rope || o.mine > 0.6)) || o.mine >= 1) { cut(o, x, y); continue; } if (o.theirs >= 1) { lose(o, x, y); return; }
  }
  K.hurt += (hurt - K.hurt) * Math.min(1, dt * 8);
}
let sparkT = 0, zipT = 0;
function sparks(x, y, v, heat, bad, dt) {
  sparkT += dt * (26 + v * 0.05); while (sparkT > 1) { sparkT--; const a = rand(0, 6.28), q = rand(90, 330) * U; part(x, y, Math.cos(a) * q, Math.sin(a) * q - 60 * U, rand(0.16, 0.4), rand(1.1, 2.1) * U, bad ? any([0xff3a1c, 0xff7a3a]) : any([0xffe9a8, 0xffc04a, 0xffffff]), 0, 500 * U, 1.5); }
  zipT -= dt; if (zipT <= 0) { zipT = 0.075; sfx.zip(0.25 + 0.5 * heat, bad ? 0.62 : 0.9 + heat * 0.7); if (bad) buzz(16); }
}
const learnt = () => { shows = false; try { localStorage.setItem(KNOWS, "1"); } catch {} };
/** Three strings cut quickly one after the other: for five seconds the player's own string is golden. It cuts at a touch, nobody can cut it, others come at once, and the time waits. */
function gild() { gilt = 5; wait = 0; for (const o of others) o.theirs = 0; flash(G.x, G.y, 1.3, 0xffd24a); sfx.servo?.(1, 1.6, 0.35); buzz([30, 30, 60]); }
/** The other string is through. */
function cut(o, x, y) {
  others.splice(others.indexOf(o), 1); slow = 0.2; flash(x, y, 1); sfx.kaata(); buzz(45); const hx = cx(o.home[0], "city"), hy = cy(o.home[1], "city"); bits(o.p, N, x, y, hx, hy); if (o.rope) { snapped(o, x, y); return; } drift(o, x, y); wait = Math.max(wait, 0.5);
  if (pilot || !lv.playing) return; if (!job.boss) { let i = asked(o.foe ? "black" : o.gold ? "gold" : "any"); if (i < 0) i = asked("any"); flights.push({ x, y, t: 0, i }); } streak = streakT > 0 ? streak + 1 : 1; streakT = 4.5; if (shows) learnt(); if (streak >= 3 && gilt <= 0 && !job.boss && !job.rain && !pilot) gild();
  tell(o.gold ? "p_sona" : streak > 2 ? "p_kaipo" : any(["p_kaata", "p_kaatdi", "p_wokati", "p_kaata"]), 0.12);
}
/** My own string is through. As long as the kite sails down it can be caught by hand, then nothing is lost. */
function lose(o, x, y) { slow = 0.16; flash(x, y, 0.8, 0xff5a3a); sfx.kaata(0.75); buzz(130); const k = K; K = null; o.theirs = o.mine = 0; o.anger = rand(3, 5); bits(P, M, x, y, G.x, G.y); Object.assign(k, { own: true }); drift(k, x, y); if (pilot) { gone = 1; return; } gone = !job.boss || lv.stars > falls.filter((f) => f.own).length ? 1.3 : 99; wait = Math.max(wait, 1.4); tell("p_gayi", 0.1, true); streak = 0; }
/** My cut kite is gone for good: that costs time, and a star against the giant one. */
function goneForGood() { if (pilot || !lv.playing) return; losses++; buzz(60); gone = Math.min(gone, 0.35); if (!job.boss) { lv.more(-5); return; } if (!lv.slip()) { gone = 99; say("p_phir", 0.5); lv.lose(); } }
function flash(x, y, k, rgb = 0xfff2c8) { rings.push({ x, y, t: 0, r: 76 * U * k, rgb }); burst(x, y, 30 * k, 620 * U, rgb === 0xfff2c8 ? [0xffffff, 0xffe28a, 0xffb13a] : [0xffffff, 0xff8a5a, 0xff3a1c], { life: 0.55, size: 2.5 * U, g: 520 * U }); }
/** The lower end of the cut string falls. */
function bits(p, m, x, y, hx, hy) { const q = []; for (let i = 0; i < 8; i++) { const t = i / 7; q.push([mix(hx, x, t), mix(hy, y, t), rand(-20, 20) * U, -rand(20, 130) * U * t]); } loose.push({ q, t: 0 }); }
const loose = [];
/** From now on the kite sails down like a leaf, with the rest of its string. */
function drift(k, x, y) { const s = Math.random() < 0.5 ? -1 : 1; Object.assign(k, { state: "fall", t: 0, x0: k.x, side: s, q0: s > 0 ? 0 : Math.PI, fx: k.own ? (k.x > W / 2 ? -1 : 1) * rand(120, 150) * U : k.vx * 0.5 + s * 30 * U, fy: -60 * U, turn0: k.turn, w: rand(2.2, 2.8), string: Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = mix(k.bx, x, t), b = mix(k.by, y, t); return [a, b, a, b]; }), L: clamp(Math.hypot(k.bx - x, k.by - y) / 8, 7 * U, 17 * U) }); falls.push(k); }
function sail(k, dt) {
  k.t += dt; const g = Math.min(1, k.t * 1.3), a = k.t * k.w + k.q0, L = k.own ? 0.17 : 0.2; k.fy += (172 * U * (0.9 + 0.25 * Math.cos(a * 2)) * (k.fast || 1) - k.fy) * Math.min(1, dt * 2.3); k.fx *= Math.exp(-dt * 0.7); k.x0 += k.fx * dt + (clamp(k.x0, L * W, (1 - L) * W) - k.x0) * Math.min(1, dt * (k.own ? 3 : 0.6));
  const nx = k.x0 + Math.sin(a) * (k.own ? 34 : 62) * U * g; k.vx = (nx - k.x) / Math.max(dt, 0.001); k.x = nx; k.y += k.fy * dt; k.turn = mix(k.turn0, Math.sin(a + 0.6) * 1.05 + (k.side * k.t) * 0.25, g); k.yaw = Math.sin(a * 0.8 + 1) * 0.85 * g; k.pitch = 0.35 + Math.sin(a * 1.4) * 0.5 * g; k.phase += dt * 15; k.flutter = 1.8; k.lamp *= 1; bridle(k, k.x, k.y + 200 * U);
  const s = k.string; for (let i = 1; i < s.length; i++) { const o = s[i], vx = (o[0] - o[2]) * 0.95, vy = (o[1] - o[3]) * 0.95; o[2] = o[0]; o[3] = o[1]; o[0] += vx; o[1] += vy + 500 * U * dt * dt; } s[0][0] = k.bx; s[0][1] = k.by; for (let i = 1; i < s.length; i++) { const c = s[i - 1], o = s[i], dx = o[0] - c[0], dy = o[1] - c[1], l = Math.hypot(dx, dy) || 1; if (l > k.L) { o[0] = c[0] + (dx / l) * k.L; o[1] = c[1] + (dy / l) * k.L; } }
  if (k.tails) for (const q of k.tails) ribbon(k, q, dt);
}
function grabs(k) { if (k.t < 0.28 || k.y < 0.12 * H || k.giant || !(pilot || lv.ready)) return false; if (pilot) return Math.hypot(G.x - k.x, G.y - k.y) < k.r * 0.8 + 16 * U; return ptr.on && (Math.hypot(G.x - k.x, G.y - k.y) < k.r * 0.72 + (job.rain ? 62 : 34) * U || !!hit(k.x, k.y, k.r * 0.72)); }
function caught(k) {
  falls.splice(falls.indexOf(k), 1); caughtAt = time; sfx.catchPaper(); buzz(28); burst(k.x, k.y, 16, 360 * U, [0xffffff, ...k.dyes], { life: 0.6, size: 3 * U, g: 420 * U }); rings.push({ x: k.x, y: k.y, t: 0, r: 64 * U, rgb: 0xffffff }); if (pilot) return;
  if (k.own) { gone = Math.min(gone, 0.35); tell("p_bach", 0.05, true); return; } streak = streakT > 0 ? streak + 1 : 1; streakT = 2.4; if (!job.boss) flights.push({ k, x: k.x, y: k.y, r: k.r, t: 0, i: asked("any") }); if (job.rain && shows) learnt(); tell(k.gold ? "p_sona" : streak > 3 ? "p_kaipo" : any(["p_pakad", "p_pakad", "p_shabash"]), 0.05);
}

/* ---------- points, rain, time of day ---------- */
/** A light or a caught kite has reached the top. */
function arrives(f) { if (!lv.playing) return; const q = lv.goal[f.i]; if (q) lv.got(f.i, q.x, q.y, f.k?.dyes[0] ?? GOLD, -0.5); if (f.i < 0 || (job.rain && f.k.gold)) lv.more(f.k?.gold ? 3 : 0.7); }
function tell(id, delay, must) { if (!must && time - said < 1.15) return; said = time; later.push([delay, id]); }
/** Cut kites sail down from somewhere above. */
function rains(dt) {
  if (!(pilot || (lv.ready && ptr.on)) || (dropT -= dt) > 0) return; dropT = job.rain * rand(0.72, 1.28); const gold = !pilot && Math.random() < 0.09, r = (gold ? 40 : rand(40, 47)) * U, x = rand(0.17, 0.83) * W, k = fresh(x, -1.3 * r, r, { ...(gold ? GOLDEN : look()), full: r, gold, vx: rand(-90, 90) * U }); bridle(k, x, 200 * U); drift(k, x + rand(-30, 30) * U, k.y + 120 * U); k.fast = mix(1, 1.9, job.k); k.fy = 190 * U; k.lamp = dayNow("raat") * 0.8;
}
async function shot(name) {
  const m = await createImageBitmap(new Blob([await bytes(`khel/${name}.webp`)], { type: "image/webp" }), { premultiplyAlpha: "premultiply" }), k = quality.level < 2 ? 0.6 : 1, r = region(k === 1 ? m : paint(Math.round(m.width * k), Math.round(m.height * k), (c, w, h) => { c.imageSmoothingQuality = "high"; c.drawImage(m, 0, 0, w, h); }), { mip: true }); m.close?.(); return r;
}
async function loadTime(name) { const [a, b, c] = await Promise.all(["a", "b", "c"].map((l) => shot(`${name}_${l}`))); return { name, a, b, c }; }
const dropTime = (s) => { if (s) for (const l of ["a", "b", "c"]) drop(s[l]); };
async function toTime(name) {
  if (busy || !now_ || now_.name === name) return; busy = name; try { const s = await loadTime(name); if (!alive || !A) dropTime(s); else { dropTime(was); was = now_; now_ = s; blendT = 0; } } catch {} busy = null; if (alive && A && TIMES[job.day] !== now_.name) toTime(TIMES[job.day]);
}
/** How much of it is this time of day, 0 to 1. */
const dayNow = (name) => { const e = ease(blendT); return (now_?.name === name ? e : 0) + (was && was.name === name ? 1 - e : 0); };
const tint = (i) => { const a = STRING[(was || now_).name][i], b = STRING[now_.name][i], t = ease(blendT); let o = 0; for (const s of [16, 8, 0]) o |= Math.round(mix((a >> s) & 255, (b >> s) & 255, t)) << s; return o; };

/* ---------- one frame ---------- */
/** Without a hand the app shows once what to do: the string goes across the other one, and the cut kite is caught. */
const show = { x: 0, y: 0, vx: 0, t: 0 };
function pilotHand(dt) {
  show.t += dt; const f = falls.find((k) => !k.own && k.y > 0.3 * H), o = others.filter((q) => q.state === "fly").sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0]; let tx = W / 2, ty = 0.74 * H;
  if (f) { tx = f.x + clamp(f.vx, -80 * U, 80 * U) * 0.2; ty = clamp(f.y + 24 * U, 0.55 * H, 0.86 * H); } else if (o && show.t > 1.6) { const side = Math.sin(show.t * 1.5); tx = W / 2 + side * 0.3 * W; ty = 0.74 * H + Math.cos(show.t * 1.5) * 10 * U; }
  const v = 400 * U, k = Math.min(1, dt * 6); show.x += clamp((tx - show.x) * k, -v * dt, v * dt); show.y += clamp((ty - show.y) * k, -v * dt, v * dt); return show;
}
const palm = [0, 0];
function theHand(dt) {
  if (ptr.on) { away = 0; } else away += real; G.px = G.x; G.py = G.y; const was_ = G.on; if (pilot && ptr.on) { pilot = false; clearRound(); }
  else if (!pilot && !ptr.on && lv.ready && !job.boss && away > (shows ? 1 : 7) && !flights.length && lv.goal.every((q, i) => q.left === job[asks[i]]) && !falls.some((k) => k.own)) { pilot = true; clearRound(); show.x = W * 0.62; show.y = H * 0.8; show.t = 0; }
  const q = pilot ? pilotHand(dt) : ptr.on ? (easyReach(palm), { x: palm[0], y: palm[1] }) : null; G.on = !!q; G.a += ((G.on ? 1 : 0) - G.a) * Math.min(1, real * 9); if (!q) { G.vx *= 0.8; G.vy *= 0.8; return; }
  if (!was_ && G.a < 0.1) { G.x = G.px = q.x; G.y = G.py = q.y; } const k = was_ ? 1 : Math.min(1, dt * 12); G.x += (q.x - G.x) * k; G.y += (q.y - G.y) * k; const d = Math.max(dt, 0.004); G.vx += (clamp((G.x - G.px) / d, -5000 * U, 5000 * U) - G.vx) * 0.45; G.vy += (clamp((G.y - G.py) / d, -5000 * U, 5000 * U) - G.vy) * 0.45;
}
function clearRound() { gilt = 0; K = null; falls = []; gone = 0; others = []; wait = 0.15; dropT = 0.2; flights = []; }
function move(dt) {
  theHand(dt); myKite(dt); if (K) { const len = Math.hypot(K.bx - G.x, K.by - G.y), mx = (G.vx + K.vx) / 2, my = (G.vy + K.vy) / 2; sag[0] += (-clamp(mx, -1800 * U, 1800 * U) * 0.05 - sag[0]) * Math.min(1, dt * 9); sag[1] += (len * 0.045 - clamp(my, -1800 * U, 1800 * U) * 0.03 - sag[1]) * Math.min(1, dt * 9); hang(P, M, G.x, G.y, K.bx, K.by, sag[0], sag[1]); }
  if (big) moveBig(dt); for (const o of others) fly(o, dt); if (others.some((o) => o.state === "home" && o.t > 1.4)) others = others.filter((o) => o.state !== "home" || o.t <= 1.4); rub(dt); for (let i = falls.length - 1; i >= 0; i--) { const k = falls[i]; sail(k, dt); if (grabs(k)) caught(k); else if (k.y > H + k.r * 1.3) { falls.splice(i, 1); if (k.own) goneForGood(); } }
  streakT -= dt; if (gilt > 0) { gilt -= dt; if (!lv.playing) gilt = 0; else if (others.length < job.others + 1) wait = Math.min(wait, 0.35); } lv.hold = gilt > 0; if (job.rain) rains(dt); const want = pilot || lv.playing ? job.others : job.rain ? 0 : 2; if (others.filter((o) => !o.rope && o.state !== "home").length < want && (wait -= dt) <= 0 && (G.a > 0.4 || others.length < 1)) { newOther(pilot ? { foe: false } : {}); wait = rand(0.7, 1.6); }
}
export function frame(t, dt) {
  const d = Math.min(dt, 0.05); real = lv.paused ? 0 : d; time += real; begin(t); if (!A || !job) { end(); return; }
  slow = Math.max(0, slow - real); move(real * (slow > 0 ? 0.14 : 1)); moveParts(real * (slow > 0 ? 0.4 : 1));
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { const id = later[i][1]; later.splice(i, 1); if (id === "bang") rocket(); else say(id); }
  if (blendT < 1) { blendT = Math.min(1, blendT + real / 4.5); if (blendT >= 1) { dropTime(was); was = null; } }
  const ex = K ? clamp((K.x - W / 2) / (W / 2), -1, 1) : 0, ey = K ? clamp((K.y - 0.3 * H) / (0.3 * H), -1, 1) : 0; eye[0] += (ex - eye[0]) * Math.min(1, real * 2.2); eye[1] += (ey - eye[1]) * Math.min(1, real * 2.2); light((was || now_).name, now_.name, ease(blendT));
  layer("a", SKY, "sky"); distant(); layer("b", CITY, "city"); fireworks();
  if (big) { if (big.anger < 0) glow(big.x, big.y, big.r * 1.9, 0xff2a1a, 0.3); kite(big); } for (const o of others) if (!o.rope) kite(o); drawKites(); for (const o of others) theirString(o); layer("c", ROOF, "roof");
  if (K) mine(); for (const k of falls) { if (k.tails) tails(k); kite(k); } drawKites(); for (const k of falls) leftover(k); ends(); flying(); hot(); drawParts();
  hand(); lv.frame(d); end();
}
function layer(l, R, d) { const x = cx((R[0] + R[1]) / 2, d), y = cy((R[2] + R[3]) / 2, d), w = (R[1] - R[0]) * Z, h = (R[3] - R[2]) * Z, e = ease(blendT); if (was) draw(was[l], x, y, w, h); draw(now_[l], x, y, w, h, 0, was ? e : 1); }
/** Many small kites far away. */
function distant() {
  const c = tint(0), e = dayNow("raat"); for (const k of far) { k.x = cx(k.u + Math.sin(time * k.f + k.phase0) * 0.018, "sky"); k.y = cy(k.v + Math.cos(time * k.f * 1.3 + k.phase0) * 0.012, "sky"); k.turn = Math.sin(time * k.f * 2.1 + k.phase0) * 0.5; k.phase = time * 8 + k.phase0; k.lamp = e; if (k.v < 0.8) dorTo(k, cx(k.u + k.lean, "sky"), cy(0.8, "sky"), c); kite(k, 1, k.haze * (1 - 0.6 * e)); } drawKites(); if (e > 0.05) for (const k of far) glow(k.x, k.y, k.r * 2.4, k.dyes[0], 0.35 * e);
}
const D = new Float32Array(10); function dorTo(k, x, y, c) { hang(D, 5, x, y, k.x, k.y + k.r * 0.3, 0, 12 * U); dor(D, 5, 0.6 * U, 0.6 * U, c, 0.1, 0.34); }
function threads(k, c, a) { const s = on(k, 0, 0.5, B1), e = on(k, 0, -0.3, B2), w = Math.max(0.55 * U, k.r * 0.013); D[0] = s[0]; D[1] = s[1]; D[2] = k.bx; D[3] = k.by; D[4] = e[0]; D[5] = e[1]; dor(D, 3, w, w, c, a, a); }
function theirString(o) { const c = o.foe ? 0xf0142a : o.gold ? 0xffc63a : tint(0), a = o.foe || o.gold ? 0.95 : 0.8; if (!o.rope) threads(o, c, a * 0.8); if (o.foe && o.anger < 0) dor(o.p, N, 4 * U, 3.4 * U, 0xff2a1a, 0.22, 0.3, 1); dor(o.p, N, (o.rope ? 2 - 1.1 * o.mine : 1.05) * U, (o.rope ? 1.8 - 1.1 * o.mine : 0.9) * U, c, a * 0.8, a); if (dayNow("raat") > 0.05) lanterns(o); }
/** At night paper lanterns hang on the strings. */
function lanterns(o) { const e = dayNow("raat"), n = o.foe ? 0 : 3; for (let i = 0; i < n; i++) { const t = 0.9 - i * 0.13, q = t * (N - 1), j = q | 0, f = q - j, x = mix(o.p[j * 2], o.p[j * 2 + 2], f), y = mix(o.p[j * 2 + 1], o.p[j * 2 + 3], f), s = (13 - i) * U; lamp(x, y, s, e, i + o.home[0] * 40); } }
function lamp(x, y, s, e, q = 0) { glow(x, y + s * 0.8, s * 2.7, 0xff9a2e, 0.55 * e * (0.9 + 0.1 * Math.sin(time * 9 + q * 3))); draw(A.lamp, x, y + s * 0.85, s * 1.25, s * 1.9, Math.sin(time * 2 + q) * 0.16, e); }
const R = new Float32Array(72);
function tails(k) {
  for (const q of k.tails) {
    const p = q.p, m = p.length, z = quality.level < 2 ? 2 : 3, n = (m - 1) * z + 1; for (let i = 0; i < n; i++) { const j = Math.min(m - 2, (i / z) | 0), t = i / z - j, a = p[Math.max(0, j - 1)], b = p[j], c = p[j + 1], d = p[Math.min(m - 1, j + 2)]; for (const h of [0, 1]) R[i * 2 + h] = 0.5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t * t * t); }
    const c = k.dyes[q.s > 0 ? 1 : 0], size = U * (k.r / k.full), B = A.band; let x0 = 0, y0 = 0, nx0 = 0, ny0 = 0; for (let i = 0; i < n; i++) {
      const e = i / (n - 1), i0 = Math.max(0, i - 1) * 2, i1 = Math.min(n - 1, i + 1) * 2, dx = R[i1] - R[i0], dy = R[i1 + 1] - R[i0 + 1], d = Math.hypot(dx, dy) || 1, f = Math.cos(time * 3.1 - e * 6.4 + q.s), w = (5.2 - 2.2 * e) * size * (0.3 + 0.7 * Math.abs(f)), nx = (-dy / d) * w, ny = (dx / d) * w, x = R[i * 2], y = R[i * 2 + 1];
      if (i) strip(B, x0 + nx0, y0 + ny0, x + nx, y + ny, x0 - nx0, y0 - ny0, x - nx, y - ny, 0.98, 0.98, shadeOf(c, (f < 0 ? 0.5 : 0.66) + 0.36 * Math.abs(f)), 0, B.um, B.v0, B.um, B.v1); x0 = x; y0 = y; nx0 = nx; ny0 = ny;
    }
  }
}
const shadeOf = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
/** My kite, its tails and my string, which reddens where it is about to part. */
function mine() {
  const k = K, e = dayNow("raat"), c = tint(1); if (e > 0.05) glow(k.x, k.y, k.r * 2.1, k.dyes[0], 0.34 * e); if (gilt > 0) glow(k.x, k.y, k.r * 2.4, 0xffc62e, 0.5 * Math.min(1, gilt * 2)); tails(k); kite(k); drawKites(); threads(k, c, 0.95); const a = 0.35 + 0.65 * G.a, bad = k.hurt > 0.15 ? 0.5 + 0.5 * Math.sin(time * 26) : 0, col = gilt > 0 ? 0xffc62e : bad ? 0xff2a14 : c; if (gilt > 0) { const f = Math.min(1, gilt * 2) * (0.75 + 0.25 * Math.sin(time * 14)); dor(P, M, 15 * U, 9 * U, 0xffa21a, 0.3 * f, 0.3 * f, 1); for (let i = 0; i < 2; i++) { const j = Math.floor(rand(1, M - 1)) * 2; part(P[j], P[j + 1], rand(-40, 40) * U, rand(-20, 60) * U, 0.5, rand(1.5, 2.8) * U, 0xffe08a, 0, 200 * U, 1); } }
  hang(LOOSE, M, G.x, G.y, G.x + 26 * U - G.vx * 0.02, H + 14 * U, 20 * U + sag[0] * 0.4, 0); if (pilot) dor(LOOSE, M, 1.35 * U, 1.7 * U, c, a * 0.9, a * 0.9); dor(P, M, 4.6 * U, 2.4 * U, col, 0.16 * a, 0.16 * a, 1); dor(P, M, 1.45 * U, 0.95 * U, col, a, a); if (e > 0.05) for (let i = 0; i < 3; i++) { const t = 0.86 - i * 0.13, q = t * (M - 1), j = q | 0, f = q - j; lamp(mix(P[j * 2], P[j * 2 + 2], f), mix(P[j * 2 + 1], P[j * 2 + 3], f), (16 - i) * U, e, i); }
}
function leftover(k) { const s = k.string, m = s.length; for (let i = 0; i < m; i++) { T[i * 2] = s[i][0]; T[i * 2 + 1] = s[i][1]; } threads(k, k.own ? tint(1) : tint(0), 0.8); dor(T, m, 0.9 * U, 0.8 * U, k.own ? tint(1) : k.foe ? 0xf0142a : tint(0), 0.9, 0.5); }
function ends() { for (let i = loose.length - 1; i >= 0; i--) { const o = loose[i]; o.t += real; if (o.t > 0.9) { loose.splice(i, 1); continue; } o.q.forEach((p, j) => { p[3] += 900 * U * real; p[0] += p[2] * real; p[1] += p[3] * real * (j / 7); T[j * 2] = p[0]; T[j * 2 + 1] = p[1]; }); dor(T, 8, 1 * U, 1 * U, tint(0), 0.8 * (1 - o.t / 0.9), 0.8 * (1 - o.t / 0.9)); } }
/** Where strings rub it glows, and where one was cut there is a flash. */
function hot() {
  for (const o of others) if (o.touch > 0) { const h = Math.max(o.mine, o.theirs), bad = o.theirs > o.mine && o.theirs > 0.12, f = 0.8 + 0.2 * Math.sin(time * 60); glow(o.hx, o.hy, (15 + 32 * h) * U * f, bad ? 0xff3a1c : 0xffb23a, 0.55 + 0.45 * h); glow(o.hx, o.hy, (5 + 7 * h) * U, 0xffffff, 0.95); }
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.34; if (q.t >= 1) { rings.splice(i, 1); continue; } const s = q.r * (0.3 + 1.0 * (1 - (1 - q.t) ** 3)); draw(A.ring, q.x, q.y, s * 2, s * 2, 0, 0.62 * (1 - q.t), q.rgb, 0.7); glow(q.x, q.y, q.r * (1 - q.t) * 0.7, q.rgb, 1 - q.t); }
}
/** Points on their way up: a light, or the caught kite itself. */
function flying() {
  for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i], q = lv.goal[f.i]; f.t += real / (f.k ? 0.62 : 0.5); const e = ease(f.t), tx = q ? q.x : W / 2, ty = q ? q.y : lv.y - 40, x = mix(f.x, tx, e) + Math.sin(e * Math.PI) * (f.x < W / 2 ? -46 : 46) * U, y = mix(f.y, ty, e); if (f.k) { Object.assign(f.k, { x, y, r: mix(f.r, 13 * U, e), turn: f.k.turn + real * 7 }); kite(f.k, 1 - 0.3 * e); drawKites(); } part(x, y, rand(-30, 30) * U, rand(-30, 30) * U, 0.35, 2.2 * U, GOLD, 0, 0, 2); glow(x, y, 20 * U, GOLD, 0.8); if (f.t >= 1) { flights.splice(i, 1); arrives(f); } }
}
/** Rockets far away over the city, at night. */
let bangT = 4; function rocket() { bangs.push({ x: rand(0.12, 0.88) * W, y: rand(0.36, 0.6) * H, t: 0, up: 0.8, rgb: any([0xff4a5a, 0xffc53a, 0x5affa0, 0x5ab4ff, 0xff7ae0]), n: 16 + ((Math.random() * 8) | 0), r: rand(34, 64) * U }); }
function fireworks() {
  if (dayNow("raat") > 0.9 && (bangT -= real) <= 0) { bangT = rand(2.6, 6); rocket(); }
  for (let i = bangs.length - 1; i >= 0; i--) { const b = bangs[i]; b.t += real; if (b.t < b.up) { const e = 1 - (1 - b.t / b.up) ** 2, y = mix(cy(0.76, "sky"), b.y, e); glow(b.x, y, 5 * U, 0xffd9a0, 0.9); glow(b.x, y + 7 * U, 3 * U, 0xff9a4a, 0.6); continue; } const q = (b.t - b.up) / 1.5; if (q >= 1) { bangs.splice(i, 1); continue; } const r = b.r * (1 - (1 - q) ** 3), a = (1 - q) ** 1.4; if (q < 0.12) glow(b.x, b.y, b.r * 1.6, 0xffffff, 0.8 * (1 - q / 0.12)); for (let j = 0; j < b.n; j++) { const g = (j / b.n) * 6.283 + b.n, s = 0.62 + 0.38 * ((j * 7) % 5) / 4, x = b.x + Math.cos(g) * r * s, y = b.y + Math.sin(g) * r * s + 26 * U * q * q; glow(x, y, (4.4 - 2 * q) * U, j % 3 ? b.rgb : 0xffffff, a * (q > 0.5 && (j + ((time * 20) | 0)) % 2 ? 0.4 : 1)); } }
}
/** No drawn hand: the wooden reel with the string is where the player's own hand is. */
let reel = null, net = null, spun = 0;
/** The wooden reel as a picture, also for the home screen (tools/tiles.js). */
export const reelPicture = () => region(paint(440, 180, (c) => {
  const wood = (x0, x1, y0, y1, r) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#8a4f1f"); g.addColorStop(0.28, "#f0b978"); g.addColorStop(0.6, "#c07f3e"); g.addColorStop(1, "#5c3010"); c.fillStyle = g; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, r); c.fill(); };
  wood(4, 436, 76, 104, 13); wood(0, 60, 68, 112, 18); wood(380, 440, 68, 112, 18); const g = c.createLinearGradient(0, 24, 0, 156); g.addColorStop(0, "#a30f4c"); g.addColorStop(0.3, "#ff6fa6"); g.addColorStop(0.55, "#f02a74"); g.addColorStop(1, "#7a0636"); c.fillStyle = g; c.beginPath(); c.moveTo(112, 46); c.quadraticCurveTo(220, 8, 328, 46); c.lineTo(328, 134); c.quadraticCurveTo(220, 172, 112, 134); c.fill();
  c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 1.6; for (let x = 118; x < 326; x += 7) { const k = Math.sin(((x - 112) / 216) * Math.PI) * 19; c.beginPath(); c.moveTo(x, 46 - k + 2); c.quadraticCurveTo(x + 9, 90, x + 3, 134 + k - 2); c.stroke(); } wood(92, 118, 14, 166, 12); wood(322, 348, 14, 166, 12); }), { mip: true });
function firki(a, rgb) {
  reel ||= reelPicture();
  spun += (Math.hypot(G.vx, G.vy) / U) * real * 0.02; const w = 168 * U, tilt = clamp(G.vx / (3800 * U), -0.24, 0.24) + 0.012 * Math.sin(spun * 9); draw(pic.dot, G.x, G.y + 46 * U, 200 * U, 60 * U, 0, 0.3 * a, 0); draw(reel, G.x, G.y + 26 * U, w, (w * 180) / 440, tilt, a, rgb);
}
/** In a rain of cut kites nobody holds a string: a hoop with a net catches them. */
function jaal(a, rgb) {
  net ||= region(paint(300, 420, (c) => {
    c.save(); c.beginPath(); c.ellipse(150, 150, 132, 132, 0, 0, 7); c.clip(); c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(0, 0, 300, 300); c.strokeStyle = "rgba(255,255,255,.72)"; c.lineWidth = 2.6; for (let i = -12; i < 24; i++) { c.beginPath(); c.moveTo(i * 24, 0); c.quadraticCurveTo(i * 24 + 120, 170, i * 24 + 300, 300); c.stroke(); c.beginPath(); c.moveTo(300 - i * 24, 0); c.quadraticCurveTo(180 - i * 24, 170, -i * 24, 300); c.stroke(); } c.restore();
    const wood = (w, k) => { const g = c.createLinearGradient(18, 0, 282, 300); g.addColorStop(0, "#f0b978"); g.addColorStop(0.5, "#a9662c"); g.addColorStop(1, "#5c3010"); c.strokeStyle = k ? "rgba(255,232,190,.5)" : g; c.lineWidth = w; }; wood(20); c.beginPath(); c.ellipse(150, 150, 134, 134, 0, 0, 7); c.stroke(); wood(4, 1); c.beginPath(); c.ellipse(150, 150, 139, 139, 0, 3.6, 5.4); c.stroke();
    const g = c.createLinearGradient(132, 0, 168, 0); g.addColorStop(0, "#7c451a"); g.addColorStop(0.35, "#f0b978"); g.addColorStop(1, "#5c3010"); c.fillStyle = g; c.beginPath(); c.roundRect(134, 282, 32, 132, 14); c.fill(); c.fillStyle = "#e8286e"; c.fillRect(132, 292, 36, 16); c.fillStyle = "#ffcf3a"; c.fillRect(132, 308, 36, 6); }), { mip: true });
  const w = 150 * U, tilt = clamp(G.vx / (2600 * U), -0.4, 0.4); draw(net, G.x - Math.sin(tilt) * 30 * U, G.y + 30 * U, w, w * 1.4, tilt, a, rgb);
}
/** The light of the time of day on what the player holds. At night it stays a little brighter than the city, or nobody finds it. */
const LIT = { din: 0xffffff, shaam: 0xffd9b4, raat: 0xaeb4dc }, mixedRgb = (a, b, t) => [16, 8, 0].reduce((c, k) => c | (Math.round(mix((a >> k) & 255, (b >> k) & 255, t)) << k), 0);
function hand() {
  if (pilot) { demoHand(G.x, G.y, !job.rain || time - caughtAt < 0.35, G.a * 0.97); return; }
  const a = clamp(G.a * 1.4, 0, 1), rgb = mixedRgb(LIT[(was || now_).name], LIT[now_.name], ease(blendT)); if (a > 0.02) job.rain ? jaal(a, rgb) : firki(a, rgb);
}
/* ---------- screen ---------- */
function pictures(o) {
  const s = region(paint(256, 160, (c) => {
    let g = c.createRadialGradient(64, 64, 46, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.6, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    g = c.createLinearGradient(0, 0, 0, 32); for (const [t, a] of [[0, 0], [0.12, 1], [0.88, 1], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(136, 0, 24, 32);
    c.save(); c.translate(208, 0); g = c.createRadialGradient(0, 70, 4, 0, 66, 54); g.addColorStop(0, "#fffbe0"); g.addColorStop(0.35, "#ffd36a"); g.addColorStop(0.8, "#ff8a1e"); g.addColorStop(1, "#d9500a"); c.fillStyle = g; c.beginPath(); c.moveTo(-22, 20); c.lineTo(22, 20); c.quadraticCurveTo(40, 58, 25, 112); c.lineTo(-25, 112); c.quadraticCurveTo(-40, 58, -22, 20); c.fill();
    c.strokeStyle = "rgba(150,50,0,.55)"; c.lineWidth = 2; for (const x of [-14, 0, 14]) { c.beginPath(); c.moveTo(x * 0.9, 20); c.quadraticCurveTo(x * 1.9, 60, x, 112); c.stroke(); } c.fillStyle = "#7a2a08"; c.fillRect(-24, 14, 48, 7); c.fillRect(-26, 110, 52, 7); c.strokeStyle = "#ffb04a"; c.lineWidth = 2.4; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 6, 117); c.lineTo(i * 6.6, 140 - Math.abs(i) * 3); c.stroke(); } c.restore();
  }), { mip: true }); o.sheet = s; o.ring = piece(s, 0, 0, 128, 128); o.band = piece(s, 136, 0, 24, 32); o.band.um = (o.band.u0 + o.band.u1) / 2; o.lamp = piece(s, 160, 8, 96, 144);
}
function scatter() { far = Array.from({ length: [7, 10, 14, 18, 20][quality.level] }, (_, i) => { const d = Math.random(), u = rand(-0.3, 0.3); return { u, v: rand(0.2, 0.68), lean: rand(-0.07, 0.07), f: rand(0.3, 0.7), phase0: rand(0, 6), phase: 0, r: mix(5, 12.5, d * d) * U, haze: mix(0.62, 0.28, d), turn: 0, yaw: 0, pitch: 0.3, flutter: 1, bulge: 1, design: i % 9, dyes: any(DYES) }; }); }
export async function open() {
  camWindow(true); alive = true; time = slow = 0; others = []; falls = []; bangs = []; rings = []; flights = []; later = []; loose.length = 0; K = big = job = null; born = 0; gone = 0.3; wait = 0.2; away = 9; pilot = false; shows = true; said = caughtAt = -9; blendT = 1; was = now_ = null; busy = null; clearParts(); Object.assign(G, { on: false, a: 0, vx: 0, vy: 0 });
  try { shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadDemo(); loadVoice("patang"); layout(); G.x = G.px = W / 2; G.y = G.py = H * 0.75;
  const first = TIMES[plan(read("patang").at).day], s = await loadTime(first); if (!alive) { dropTime(s); return; } now_ = s; const o = {}; pictures(o); openKites(); scatter(); A = o; for (const t of TIMES) if (t !== first) for (const l of ["a", "b", "c"]) setTimeout(() => { if (alive) bytes(`khel/${t}_${l}.webp`).catch(() => {}); }, 4000);
  await lv.open();
}
export function close() { camWindow(false); alive = false; lv.close(); hush(); clearParts(); drop(reel); drop(net); reel = net = null; if (A) { drop(A.sheet); dropTime(now_); dropTime(was); now_ = was = null; closeKites(); A = null; } job = big = null; dropDemo(); others = []; falls = []; later = []; K = null; }
export function resize() { if (A) { layout(); scatter(); lv.resize(); } }
export { looks as look };
const looks = { dim: 0 };
export const debug = () => ({ gilt: +gilt.toFixed(1), ready: !!A && !!job, lv: lv.debug(), gone: losses, pilot, time: now_?.name, blend: +blendT.toFixed(2), kite: K && { x: Math.round(K.x), y: Math.round(K.y), state: K.state, hurt: +K.hurt.toFixed(2), turn: +K.turn.toFixed(2) }, big: big && { x: Math.round(big.x), y: Math.round(big.y), state: big.state, ropes: others.filter((o) => o.rope).length }, hand: [Math.round(G.x), Math.round(G.y)], others: others.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), state: o.state, foe: !!o.foe, gold: !!o.gold, rope: !!o.rope, mine: +o.mine.toFixed(2), theirs: +o.theirs.toFixed(2), home: [Math.round(o.p[0]), Math.round(o.p[1])] })), falls: falls.map((k) => ({ x: Math.round(k.x), y: Math.round(k.y), own: !!k.own, gold: !!k.gold })) });
export const test = {
  lv, plan, gild, play() { shows = false; pilot = false; }, finish() { lv.goal.forEach((q, i) => { for (let j = lv.need(i); j > 0; j--) lv.got(i, W / 2, H / 2, GOLD, j * 0.04); }); }, alone(keep = []) { others = []; falls = keep; flights = []; wait = 1e9; }, other(o = {}) { const k = newOther({ foe: false, gold: false, ...o }); k.state = "fly"; k.t = 9; k.r = k.full; if (o.x != null) { k.x = k.tx = o.x; k.y = k.ty = o.y; k.next = 1e9; } if (o.foe) k.anger = o.anger ?? 0; return k; },
  time(name) { return toTime(name); }, done() { blendT = 1; }, cut(i = 0) { const o = others[i]; if (o) cut(o, mix(o.p[0], o.bx, 0.6), mix(o.p[1], o.by, 0.6)); }, wait(s) { wait = s; }, get mine() { return K; }, get others() { return others; }, get falls() { return falls; }, rocket,
};

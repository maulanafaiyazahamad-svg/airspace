// Patang: kites over the roofs of an old city. The player's own hand holds the string and the kite follows it. Where two
// strings cross they rub, and the faster one cuts. A cut kite sails down and can be caught by hand. Later in the game
// there are kites that come to cut the player's own. Day, sunset and night follow each other with the points.
import { stage, begin, end, draw, glow, shade, drop, pic, region, part as piece, paint, strip } from "../engine/gl.js";
import { openScore, closeScore, number, crownAt, trophy, GOLDEN, AZURE } from "../engine/score.js";
import { ptr, hit, near } from "../engine/pointer.js";
import { openOwn, closeOwn, ownHand, drawOwn, own } from "../engine/own.js";
import { part, burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { bytes } from "../engine/assets.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { quality } from "../engine/quality.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { openKites, closeKites, kite, drawKites, light, dor, hang, crossing, DESIGNS } from "./kites.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0];
const KEY = "shahzad.best.patang", KNOWS = "shahzad.knows.patang", M = 14, N = 11, GOLD = 0xffd24a, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff];
// where the pictures lie: left, right, top, bottom, in parts of the screen's height, 0 = the middle and the upper edge (tools/patang/pack.py prints this)
const SKY = [-0.35, 0.35, -0.06, 0.86], CITY = [-0.35, 0.35, 0.63588, 1.06], ROOF = [-0.35, 0.35, 0.83176, 1.06], TIMES = ["din", "shaam", "raat"];
// hands of the people on the roofs, that is where the other strings begin; the last two are beyond the edges
const HOME = [[-0.053, 0.826], [-0.088, 0.848], [0.012, 0.797], [0.04, 0.807], [0.066, 0.843], [-0.28, 0.87], [0.28, 0.85]];
//        from how many points, time of day, how many others, how fast they are, how many come to cut, how fast strings part by themselves, seconds until they have cut mine, how much a swing cuts, how fast my string has to move to be safe from them
const STAGES = [[0, 0, 2, 0.62, 0, 0.34, 9, 5, 260], [5, 0, 3, 0.8, 1, 0.2, 2.8, 4.4, 260], [12, 1, 3, 1, 1, 0.14, 2.5, 4, 320], [25, 2, 4, 1.12, 1, 0.1, 2.2, 3.6, 420], [40, 0, 4, 1.25, 2, 0.08, 2, 3.3, 520], [60, 1, 5, 1.4, 2, 0.06, 1.7, 3, 640], [85, 2, 5, 1.55, 2, 0.05, 1.4, 2.8, 780]];
const DYES = [[0xff2458, 0xffd21c, 0x1fa8ff], [0xffc400, 0xe8174b, 0xffffff], [0x18b86a, 0xfff2c2, 0xff6a00], [0x2f6bff, 0xffffff, 0xff2f62], [0xff6f0f, 0xffffff, 0x12924f], [0xff4fa0, 0xfff36b, 0x7a35ff], [0x8a3cff, 0xffe14a, 0xff4f9a], [0x00b7c2, 0xff3d57, 0xfff0a8], [0xffffff, 0xff2f55, 0x2b62ff], [0xe81e2e, 0xffffff, 0xffc21c], [0xc8f03c, 0xff3f8e, 0x1b46d8]];
const FOE = [0x16161c, 0xf2f2f2, 0xf0142a], AT = (n) => DESIGNS.indexOf(n);
const STRING = { din: [0xffffff, 0xff2f7e], shaam: [0x5b2436, 0xd81860], raat: [0xc9dcff, 0xff7ab4] };

let A = null, alive = false, W = 0, H = 0, U = 1, Z = 1, time = 0, real = 0, slow = 0;
let score = 0, shown = 0, pulse = 0, lives = 3, best = 0, phase = "play", result = null, shows = true, pilot = false, away = 9, quiet = 0, said = -9, later = [], flights = [], rings = [], wait = 0, streak = 0, streakT = 0;
let others = [], falls = [], far = [], bangs = [], K = null, born = 0, gone = 0;
let was = null, now_ = null, blendT = 1, busy = null;                    // the time of day before and now, and how far it has changed
const G = { on: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, a: 0 }, P = new Float32Array(M * 2), T = new Float32Array(M * 2), LOOSE = new Float32Array(M * 2), sag = [0, 0], eye = [0, 0];
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); Z = Math.max(H, (W + 130 * U) / 0.7); }
const stageNow = () => { let s = STAGES[0]; for (const q of STAGES) if (score >= q[0]) s = q; return s; };
/** A place of the city on the screen; depth: how much it moves against the sky. */
const DEEP = { sky: 8, city: 22, roof: 52 }, cx = (u, d) => W / 2 + u * Z - eye[0] * DEEP[d] * U, cy = (v, d) => H - (1 - v) * Z - eye[1] * DEEP[d] * U;

/* ---------- kites ---------- */
/** A point of the kite itself, x to its right and y to its nose, on the screen. */
const on = (k, x, y, out = [0, 0]) => { const c = Math.cos(k.turn), s = Math.sin(k.turn); x *= Math.cos(k.yaw); y *= Math.cos(k.pitch); out[0] = k.x + (x * c + y * s) * k.r; out[1] = k.y - (y * c - x * s) * k.r; return out; };
const look = () => { const d = (Math.random() * 9) | 0; return { design: d === AT("aankh") ? AT("teer") : d, dyes: any(DYES) }; };
const fresh = (x, y, r, o) => ({ x, y, vx: 0, vy: 0, r, turn: 0, tv: 0, yaw: 0, pitch: 0.35, phase: rand(0, 6), flutter: 1, foil: 0, lamp: 0, bulge: 1, way: (Math.random() * 4) | 0, ...o });
/** How a flying kite leans and shakes: its nose goes where it flies, and it is never quite still. */
function leans(k, dt, lively = 1) {
  const v = Math.hypot(k.vx, k.vy), want = clamp(Math.atan2(k.vx, 330 * U - k.vy * 0.55), -1.9, 1.9) + Math.sin(time * 1.9 + k.phase) * 0.07 + Math.sin(time * 3.7 + k.phase * 2.3) * 0.035;
  for (let i = 0; i < 2; i++) { k.tv += ((want - k.turn) * 150 * lively - k.tv * 13) * dt * 0.5; k.turn += k.tv * dt * 0.5; }
  k.phase += dt * (7 + Math.min(16, v / (42 * U))); k.flutter += (1 + Math.min(2.2, v / (330 * U)) - k.flutter) * Math.min(1, dt * 6); k.yaw = clamp(k.tv * 0.09, -0.6, 0.6) + Math.sin(time * 1.3 + k.phase * 0.1) * 0.1; k.pitch = 0.32 + clamp(k.vy / (1500 * U), -0.25, 0.4);
}
function newKite() { const l = born++ ? look() : { design: AT("tara"), dyes: DYES[0] }; K = fresh(G.x, G.y - 30 * U, 57 * U, { ...l, full: 57 * U, state: "rise", t: 0, bx: G.x, by: G.y, pbx: G.x, pby: G.y, hurt: 0, tails: [-1, 1].map((s) => ({ s, p: Array.from({ length: 11 }, () => [G.x, G.y, G.x, G.y]) })) }); sfx.swish(0.7); }
/** My kite is where the hand is, only higher up. */
function myKite(dt) {
  if (!K) { if (phase === "play" && G.a > 0.5 && (gone -= dt) <= 0) newKite(); return; }
  K.t += dt; const e = K.state === "rise" ? ease(K.t / 0.85) : 1; if (K.state === "rise" && K.t > 0.85) K.state = "fly"; K.r = K.full * (0.25 + 0.75 * e);
  const tx = clamp(W / 2 + (G.x - W / 2) * 1.25, 0.1 * W, 0.9 * W) + Math.sin(time * 0.9) * 5 * U, ty = mix(G.y - 60 * U, clamp(0.84 * G.y - 0.3 * H, 0.1 * H, 0.56 * H), e) + Math.sin(time * 1.27) * 4 * U, tug = clamp(G.vy / (900 * U), 0, 1.6) * 1500 * U;      // a tug makes it leap up first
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
  const S = stageNow(), used = others.map((q) => q.home), free = HOME.filter((h) => !used.includes(h)), home = o.home || any(free.length ? free : HOME), foe = o.foe ?? (others.filter((q) => q.foe).length < S[4] && others.length > 0), odd = !foe && score > 9 && Math.random() < 0.3, gold = o.gold ?? (!foe && !odd && score > 7 && Math.random() < 0.09);
  const l = foe ? { design: AT("aankh"), dyes: FOE } : gold ? { design: AT("suraj"), dyes: [0xffb81c, 0xffe07a, 0xffffff], foil: 1 } : odd ? { design: 9 + ((Math.random() * 3) | 0), dyes: any(DYES) } : look(), r = (gold ? 40 : foe ? 45 : rand(37, 44)) * U, x = cx(home[0], "city"), y = cy(home[1], "city");
  const k = fresh(x, y, r, { ...l, full: r, home, foe, gold, state: "rise", t: 0, mine: 0, theirs: 0, tx: 0, ty: 0, next: 0, anger: rand(2.5, 5), touch: 0, p: new Float32Array(N * 2), sx: 0, sy: 0, bx: x, by: y }); wander(k); k.x = x + (k.tx - x) * 0.12; k.y = y - 40 * U; others.push(k); return k;
}
function wander(o) { const side = o.home[0] > 0 ? -1 : 1, S = stageNow(); o.tx = clamp(W / 2 + side * rand(-0.12, 0.42) * W, 0.11 * W, 0.89 * W); o.ty = rand(0.29, 0.52) * H; o.next = rand(1.7, 3.6) / S[3]; }
function fly(o, dt) {
  const S = stageNow(); o.t += dt; const e = o.state === "rise" ? ease(o.t / 1.5) : 1; if (o.state === "rise" && o.t > 1.5) o.state = "fly"; o.r = o.full * (0.22 + 0.78 * e);
  if ((o.next -= dt) <= 0) wander(o); let tx = o.tx, ty = o.ty, k = S[3];
  if (o.foe && o.state === "fly" && K && K.state === "fly" && G.on) { o.anger -= dt; if (o.anger < 0) { const side = o.home[0] > P[M] / Z - W / 2 / Z ? -1 : 1; tx = clamp(K.x + side * 74 * U, 0.08 * W, 0.92 * W); ty = K.y - 26 * U + Math.sin(time * 2) * 12 * U; k *= 1.5; if (o.anger < -7) o.anger = rand(2, 4) / S[3]; } }
  if (K && !o.foe) { const dx = tx - K.x, dy = ty - K.y, d = Math.hypot(dx, dy); if (d < 84 * U) { ty = K.y + (dy < 0 ? -1 : 1) * 90 * U; } }
  const f = 5.5 * k, v = 230 * U * k; let ax = clamp((tx - o.x) * 1.7, -v, v), ay = clamp((ty - o.y) * 1.7, -v, v); o.vx += (ax - o.vx) * Math.min(1, dt * f * 0.6); o.vy += (ay - o.vy) * Math.min(1, dt * f * 0.6); o.x += o.vx * dt; o.y += o.vy * dt;
  leans(o, dt, 0.7); o.lamp = dayNow("raat") * (o.gold ? 0.3 : 0.8); const hx = cx(o.home[0], "city"), hy = cy(o.home[1], "city"); bridle(o, hx, hy); const len = Math.hypot(o.bx - hx, o.by - hy); o.sx += (-o.vx * 0.12 - o.sx) * Math.min(1, dt * 5); o.sy += (len * 0.05 - o.vy * 0.05 - o.sy) * Math.min(1, dt * 5); hang(o.p, N, hx, hy, o.bx, o.by, o.sx, o.sy);
}

/* ---------- strings that cross ---------- */
function rub(dt) {
  if (!K || K.state !== "fly" || !G.on) { for (const o of others) o.mine = Math.max(0, o.mine - dt * 0.4); return; } const S = stageNow(), big = near(); let hurt = 0;
  const way = Math.max(Math.hypot(G.x - G.px, G.y - G.py), Math.hypot(K.bx - K.pbx, K.by - K.pby)), n = Math.min(6, 1 + Math.floor(way / (24 * U)));
  for (const o of [...others]) {
    if (o.state !== "fly") continue; let c = null; for (let j = n; j > 0 && !c; j--) { const t = j / n; if (t < 1) hang(T, M, mix(G.px, G.x, t), mix(G.py, G.y, t), mix(K.pbx, K.bx, t), mix(K.pby, K.by, t), sag[0], sag[1]); const q = crossing(t < 1 ? T : P, M, o.p, N); if (q && q[2] > 0.04) c = [...q]; }
    if (!c) { o.touch = 0; o.mine = Math.max(0, o.mine - dt * 0.3); o.theirs = Math.max(0, o.theirs - dt * 0.7); continue; }
    const [x, y, s, u] = c, v = Math.hypot(mix(G.vx, K.vx, s) - o.vx * u, mix(G.vy, K.vy, s) - o.vy * u) / (U * big); if (!o.touch) sfx.zip(0.35, 1); o.touch += dt; o.hx = x; o.hy = y;
    o.mine += dt * (S[5] + S[7] * clamp((v - 60) / 520, 0, 2.4)); if (o.foe) o.theirs += (dt / S[6]) * (1 - clamp((v - 60) / S[8], 0, 1)); else if (S[4]) o.theirs += (dt / (S[6] * 3)) * (1 - clamp((v - 40) / 160, 0, 1)); hurt = Math.max(hurt, o.theirs);
    const bad = o.theirs > o.mine && o.theirs > 0.12, heat = Math.max(o.mine, o.theirs); sparks(x, y, v, heat, bad, dt); if (v > 1050 || o.mine >= 1) { cut(o, x, y); continue; } if (o.theirs >= 1) { lose(o, x, y); return; }
  }
  K.hurt += (hurt - K.hurt) * Math.min(1, dt * 8);
}
let sparkT = 0, zipT = 0;
function sparks(x, y, v, heat, bad, dt) {
  sparkT += dt * (26 + v * 0.05); while (sparkT > 1) { sparkT--; const a = rand(0, 6.28), q = rand(90, 330) * U; part(x, y, Math.cos(a) * q, Math.sin(a) * q - 60 * U, rand(0.16, 0.4), rand(1.1, 2.1) * U, bad ? any([0xff3a1c, 0xff7a3a]) : any([0xffe9a8, 0xffc04a, 0xffffff]), 0, 500 * U, 1.5); }
  zipT -= dt; if (zipT <= 0) { zipT = 0.075; sfx.zip(0.25 + 0.5 * heat, bad ? 0.62 : 0.9 + heat * 0.7); if (bad) buzz(16); }
}
/** The other string is through. */
function cut(o, x, y) {
  others.splice(others.indexOf(o), 1); slow = 0.2; flash(x, y, 1); sfx.kaata(); buzz(45); const hx = cx(o.home[0], "city"), hy = cy(o.home[1], "city"); bits(o.p, N, x, y, hx, hy); drift(o, x, y); quiet = 0; wait = Math.max(wait, 0.5);
  if (pilot) return; point(o.gold ? 3 : 1, x, y); streak = streakT > 0 ? streak + 1 : 1; streakT = 4.5; if (shows) { shows = false; try { localStorage.setItem(KNOWS, "1"); } catch {} }
  tell(o.gold ? "p_sona" : streak > 2 ? "p_kaipo" : any(["p_kaata", "p_kaatdi", "p_wokati", "p_kaata"]), 0.12);
}
/** My own string is through. The kite can still be caught by hand, then nothing is lost. */
function lose(o, x, y) { slow = 0.16; flash(x, y, 0.8, 0xff5a3a); sfx.kaata(0.75); buzz(130); const k = K; K = null; o.theirs = o.mine = 0; o.anger = rand(3, 5); bits(P, M, x, y, G.x, G.y); Object.assign(k, { own: true }); drift(k, x, y); if (pilot) { gone = 1; return; } lives--; gone = lives > 0 ? 1.3 : 99; wait = Math.max(wait, 1.4); tell("p_gayi", 0.1, true); streak = 0; }
function flash(x, y, k, rgb = 0xfff2c8) { rings.push({ x, y, t: 0, r: 76 * U * k, rgb }); burst(x, y, 30 * k, 620 * U, rgb === 0xfff2c8 ? [0xffffff, 0xffe28a, 0xffb13a] : [0xffffff, 0xff8a5a, 0xff3a1c], { life: 0.55, size: 2.5 * U, g: 520 * U }); }
/** The lower end of the cut string falls. */
function bits(p, m, x, y, hx, hy) { const q = []; for (let i = 0; i < 8; i++) { const t = i / 7; q.push([mix(hx, x, t), mix(hy, y, t), rand(-20, 20) * U, -rand(20, 130) * U * t]); } loose.push({ q, t: 0 }); }
const loose = [];
/** From now on the kite sails down like a leaf, with the rest of its string. */
function drift(k, x, y) { const s = Math.random() < 0.5 ? -1 : 1; Object.assign(k, { state: "fall", t: 0, x0: k.x, side: s, q0: s > 0 ? 0 : Math.PI, fx: k.own ? (k.x > W / 2 ? -1 : 1) * rand(120, 150) * U : k.vx * 0.5 + s * 30 * U, fy: -60 * U, turn0: k.turn, w: rand(2.2, 2.8), string: Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = mix(k.bx, x, t), b = mix(k.by, y, t); return [a, b, a, b]; }), L: clamp(Math.hypot(k.bx - x, k.by - y) / 8, 7 * U, 17 * U) }); falls.push(k); }
function sail(k, dt) {
  k.t += dt; const g = Math.min(1, k.t * 1.3), a = k.t * k.w + k.q0, L = k.own ? 0.17 : 0.2; k.fy += (172 * U * (0.9 + 0.25 * Math.cos(a * 2)) - k.fy) * Math.min(1, dt * 2.3); k.fx *= Math.exp(-dt * 0.7); k.x0 += k.fx * dt + (clamp(k.x0, L * W, (1 - L) * W) - k.x0) * Math.min(1, dt * (k.own ? 3 : 0.6));
  const nx = k.x0 + Math.sin(a) * (k.own ? 34 : 62) * U * g; k.vx = (nx - k.x) / Math.max(dt, 0.001); k.x = nx; k.y += k.fy * dt; k.turn = mix(k.turn0, Math.sin(a + 0.6) * 1.05 + (k.side * k.t) * 0.25, g); k.yaw = Math.sin(a * 0.8 + 1) * 0.85 * g; k.pitch = 0.35 + Math.sin(a * 1.4) * 0.5 * g; k.phase += dt * 15; k.flutter = 1.8; k.lamp *= 1; bridle(k, k.x, k.y + 200 * U);
  const s = k.string; for (let i = 1; i < s.length; i++) { const o = s[i], vx = (o[0] - o[2]) * 0.95, vy = (o[1] - o[3]) * 0.95; o[2] = o[0]; o[3] = o[1]; o[0] += vx; o[1] += vy + 500 * U * dt * dt; } s[0][0] = k.bx; s[0][1] = k.by; for (let i = 1; i < s.length; i++) { const c = s[i - 1], o = s[i], dx = o[0] - c[0], dy = o[1] - c[1], l = Math.hypot(dx, dy) || 1; if (l > k.L) { o[0] = c[0] + (dx / l) * k.L; o[1] = c[1] + (dy / l) * k.L; } }
  if (k.tails) for (const q of k.tails) ribbon(k, q, dt);
}
function grabs(k) { if (k.t < 0.28 || k.y < 0.12 * H) return false; if (pilot) return Math.hypot(G.x - k.x, G.y - k.y) < k.r * 0.8 + 16 * U; return ptr.on && !!hit(k.x, k.y, k.r * 0.72); }
function caught(k) {
  falls.splice(falls.indexOf(k), 1); sfx.catchPaper(); buzz(28); burst(k.x, k.y, 16, 360 * U, [0xffffff, ...k.dyes], { life: 0.6, size: 3 * U, g: 420 * U }); rings.push({ x: k.x, y: k.y, t: 0, r: 64 * U, rgb: 0xffffff }); if (pilot) return;
  if (k.own) { if (phase === "play") { lives++; gone = Math.min(gone, 0.35); } tell("p_bach", 0.05, true); return; } flights.push({ k, x: k.x, y: k.y, r: k.r, t: 0, n: k.gold ? 5 : 1 }); tell(any(["p_pakad", "p_pakad", "p_shabash"]), 0.05);
}

/* ---------- points, rounds, time of day ---------- */
function point(n, x, y) { flights.push({ x, y, t: 0, n }); }
function arrives(n) { const old = score; score += n; shown = score; pulse = 1; sfx.ding(Math.min(12, score % 13)); if (((score / 5) | 0) > ((old / 5) | 0) && score < 101) later.push([0.75, "n" + (((score / 5) | 0) * 5)]); const S = stageNow()[1]; const day = STAGES.find((q) => q[0] > old && q[0] <= score && q[1] !== (STAGES.filter((z) => z[0] <= old).pop() || STAGES[0])[1]); if (day && day[1]) later.push([2.2, day[1] === 1 ? "p_shaam" : "p_raat"]); toTime(TIMES[S]); if (day && day[1] === 2) for (let i = 0; i < 5; i++) later.push([1 + i * 0.6, "bang"]); }
function tell(id, delay, must) { if (!must && time - said < 1.15) return; said = time; later.push([delay, id]); }
function finish() {
  const gold = score > best && score > 4; result = { n: score, t: 0, gold, r: trophy(String(score), ...(gold ? GOLDEN : AZURE)) }; if (score > best) { best = score; try { localStorage.setItem(KEY, String(best)); } catch {} } phase = "over"; wait = 3.7;
  if (gold) { sfx.hitBig(); say("p_naya", 0.25); burst(W / 2, H * 0.36, 60, 700 * U, PARTY, { life: 1.8, size: 4.6 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 220 * U }); } else say("p_phir", 0.5);
}
function round() { drop(result?.r); result = null; score = shown = 0; lives = 3; phase = "play"; streak = 0; gone = 0.2; wait = 0.8; flights = []; others = others.slice(0, 2); for (const o of others) { o.foe = false; o.mine = o.theirs = 0; if (o.design === AT("aankh")) Object.assign(o, look()); } toTime("din"); }
async function shot(name) {
  const m = await createImageBitmap(new Blob([await bytes(`khel/${name}.webp`)], { type: "image/webp" }), { premultiplyAlpha: "premultiply" }), k = quality.level < 2 ? 0.6 : 1, r = region(k === 1 ? m : paint(Math.round(m.width * k), Math.round(m.height * k), (c, w, h) => { c.imageSmoothingQuality = "high"; c.drawImage(m, 0, 0, w, h); }), { mip: true }); m.close?.(); return r;
}
async function loadTime(name) { const [a, b, c] = await Promise.all(["a", "b", "c"].map((l) => shot(`${name}_${l}`))); return { name, a, b, c }; }
const dropTime = (s) => { if (s) for (const l of ["a", "b", "c"]) drop(s[l]); };
async function toTime(name) {
  if (busy || !now_ || now_.name === name) return; busy = name; try { const s = await loadTime(name); if (!alive || !A) dropTime(s); else { dropTime(was); was = now_; now_ = s; blendT = 0; } } catch {} busy = null; if (alive && A && phase === "play" && TIMES[stageNow()[1]] !== now_.name) toTime(TIMES[stageNow()[1]]);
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
/** Where the string is in the player's hand: between thumb and finger, or over the first finger while the hand is open or closed. */
const HOLD = { x: 0, y: 0, k: 0 };
function held() { const p = own.pts; HOLD.k += ((ptr.pinch > 0.62 && !ptr.fist ? 1 : 0) - HOLD.k) * Math.min(1, real * 10); const k = ease(HOLD.k); HOLD.x = mix(p[6][0] * 0.7 + p[5][0] * 0.3, (p[4][0] + p[8][0]) / 2, k); HOLD.y = mix(p[6][1] * 0.7 + p[5][1] * 0.3, (p[4][1] + p[8][1]) / 2, k); return HOLD; }
function theHand(dt) {
  if (ptr.on) { away = 0; } else away += real; G.px = G.x; G.py = G.y; const was_ = G.on; if (pilot && ptr.on) { pilot = false; clearRound(); }
  else if (!pilot && !ptr.on && phase === "play" && away > (shows ? 1 : 7) && !score && lives === 3) { pilot = true; clearRound(); show.x = W * 0.62; show.y = H * 0.8; show.t = 0; }
  ownHand(real); const q = pilot ? pilotHand(dt) : own.on ? held() : ptr.on ? { x: ptr.gx, y: ptr.gy } : null; G.on = !!q; G.a += ((G.on ? 1 : 0) - G.a) * Math.min(1, real * 9); if (!q) { G.vx *= 0.8; G.vy *= 0.8; return; }
  if (!was_ && G.a < 0.1) { G.x = G.px = q.x; G.y = G.py = q.y; } const k = was_ ? 1 : Math.min(1, dt * 12); G.x += (q.x - G.x) * k; G.y += (q.y - G.y) * k; const d = Math.max(dt, 0.004); G.vx += (clamp((G.x - G.px) / d, -5000 * U, 5000 * U) - G.vx) * 0.45; G.vy += (clamp((G.y - G.py) / d, -5000 * U, 5000 * U) - G.vy) * 0.45;
}
function clearRound() { K = null; falls = []; gone = 0; others = []; wait = 0.15; score = shown = 0; lives = 3; flights = []; }
function move(dt) {
  theHand(dt); myKite(dt); if (K) { const len = Math.hypot(K.bx - G.x, K.by - G.y), mx = (G.vx + K.vx) / 2, my = (G.vy + K.vy) / 2; sag[0] += (-clamp(mx, -1800 * U, 1800 * U) * 0.05 - sag[0]) * Math.min(1, dt * 9); sag[1] += (len * 0.045 - clamp(my, -1800 * U, 1800 * U) * 0.03 - sag[1]) * Math.min(1, dt * 9); hang(P, M, G.x, G.y, K.bx, K.by, sag[0], sag[1]); }
  for (const o of others) fly(o, dt); rub(dt); for (let i = falls.length - 1; i >= 0; i--) { const k = falls[i]; sail(k, dt); if (grabs(k)) caught(k); else if (k.y > H + k.r * 1.3) falls.splice(i, 1); }
  streakT -= dt; const want = phase === "play" ? stageNow()[2] : 2; if (others.length < want && (wait -= dt) <= 0 && (G.a > 0.4 || others.length < 1)) { newOther(pilot ? { foe: false } : {}); wait = rand(0.7, 1.6); }
  if (phase === "play" && lives <= 0 && !falls.some((k) => k.own && k.y < 0.93 * H)) finish(); else if (phase === "over" && (wait -= dt) <= 0) round();
}
export function frame(t, dt) {
  real = Math.min(dt, 0.05); time += real; begin(t); if (!A) { end(); return; }
  slow = Math.max(0, slow - real); if (phase === "over") result.t += real; move(real * (slow > 0 ? 0.14 : 1)); moveParts(real * (slow > 0 ? 0.4 : 1));
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { const id = later[i][1]; later.splice(i, 1); if (id === "bang") rocket(); else say(id); }
  if (blendT < 1) { blendT = Math.min(1, blendT + real / 4.5); if (blendT >= 1) { dropTime(was); was = null; } }
  const ex = K ? clamp((K.x - W / 2) / (W / 2), -1, 1) : 0, ey = K ? clamp((K.y - 0.3 * H) / (0.3 * H), -1, 1) : 0; eye[0] += (ex - eye[0]) * Math.min(1, real * 2.2); eye[1] += (ey - eye[1]) * Math.min(1, real * 2.2); light((was || now_).name, now_.name, ease(blendT));
  layer("a", SKY, "sky"); distant(); tally(); layer("b", CITY, "city"); fireworks();
  for (const o of others) kite(o); drawKites(); for (const o of others) theirString(o); layer("c", ROOF, "roof");
  if (K) mine(); for (const k of falls) { if (k.tails) tails(k); kite(k); } drawKites(); for (const k of falls) leftover(k); ends(); flying(); hot(); drawParts();
  hand(); verdict(); end();
}
function layer(l, R, d) { const x = cx((R[0] + R[1]) / 2, d), y = cy((R[2] + R[3]) / 2, d), w = (R[1] - R[0]) * Z, h = (R[3] - R[2]) * Z, e = ease(blendT); if (was) draw(was[l], x, y, w, h); draw(now_[l], x, y, w, h, 0, was ? e : 1); }
/** Many small kites far away. */
function distant() {
  const c = tint(0), e = dayNow("raat"); for (const k of far) { k.x = cx(k.u + Math.sin(time * k.f + k.phase0) * 0.018, "sky"); k.y = cy(k.v + Math.cos(time * k.f * 1.3 + k.phase0) * 0.012, "sky"); k.turn = Math.sin(time * k.f * 2.1 + k.phase0) * 0.5; k.phase = time * 8 + k.phase0; k.lamp = e; if (k.v < 0.8) dorTo(k, cx(k.u + k.lean, "sky"), cy(0.8, "sky"), c); kite(k, 1, k.haze * (1 - 0.6 * e)); } drawKites(); if (e > 0.05) for (const k of far) glow(k.x, k.y, k.r * 2.4, k.dyes[0], 0.35 * e);
}
const D = new Float32Array(10); function dorTo(k, x, y, c) { hang(D, 5, x, y, k.x, k.y + k.r * 0.3, 0, 12 * U); dor(D, 5, 0.6 * U, 0.6 * U, c, 0.1, 0.34); }
/** The points stand in the sky, under them the kites that are left. */
function tally() {
  if (pilot || phase === "over") return; pulse = Math.max(0, pulse - real * 2.8); const y = 0.128 * H; number(shown, W / 2, y, (shown > 99 ? 80 : 94) * U * (1 + 0.24 * Math.sin(pulse * 3.1416)), 0.95, 0, pulse > 0 ? 0xfff0b8 : 0xffffff);
  for (let i = 0; i < 3; i++) { const left = i < lives; kite({ x: W / 2 + (i - 1) * 26 * U, y: y + 50 * U, r: 12 * U, turn: left ? Math.sin(time * 2.2 + i) * 0.12 : 0, yaw: 0, pitch: 0.2, phase: time * 6 + i, flutter: left ? 1 : 0, design: K ? K.design : 0, dyes: left ? (K ? K.dyes : DYES[0]) : [0x2a3040, 0x2a3040, 0x2a3040], lamp: dayNow("raat") * (left ? 0.9 : 0) }, left ? 1 : 0.34); } drawKites();
}
function threads(k, c, a) { const s = on(k, 0, 0.5, B1), e = on(k, 0, -0.3, B2), w = Math.max(0.55 * U, k.r * 0.013); D[0] = s[0]; D[1] = s[1]; D[2] = k.bx; D[3] = k.by; D[4] = e[0]; D[5] = e[1]; dor(D, 3, w, w, c, a, a); }
function theirString(o) { const c = o.foe ? 0xf0142a : o.gold ? 0xffc63a : tint(0), a = o.foe || o.gold ? 0.95 : 0.8; threads(o, c, a * 0.8); if (o.foe && o.anger < 0) dor(o.p, N, 4 * U, 3.4 * U, 0xff2a1a, 0.22, 0.3, 1); dor(o.p, N, 1.05 * U, 0.9 * U, c, a * 0.8, a); if (dayNow("raat") > 0.05) lanterns(o); }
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
  const k = K, e = dayNow("raat"), c = tint(1); if (e > 0.05) glow(k.x, k.y, k.r * 2.1, k.dyes[0], 0.34 * e); tails(k); kite(k); drawKites(); threads(k, c, 0.95); const a = 0.35 + 0.65 * G.a, bad = k.hurt > 0.15 ? 0.5 + 0.5 * Math.sin(time * 26) : 0, col = bad ? 0xff2a14 : c;
  hang(LOOSE, M, G.x, G.y, G.x + 26 * U - G.vx * 0.02, H + 14 * U, 20 * U + sag[0] * 0.4, 0); dor(LOOSE, M, 1.35 * U, 1.7 * U, c, a * 0.9, a * 0.9); dor(P, M, 4.6 * U, 2.4 * U, col, 0.16 * a, 0.16 * a, 1); dor(P, M, 1.45 * U, 0.95 * U, col, a, a); if (e > 0.05) for (let i = 0; i < 3; i++) { const t = 0.86 - i * 0.13, q = t * (M - 1), j = q | 0, f = q - j; lamp(mix(P[j * 2], P[j * 2 + 2], f), mix(P[j * 2 + 1], P[j * 2 + 3], f), (16 - i) * U, e, i); }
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
  for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i]; f.t += real / (f.k ? 0.62 : 0.5); const e = ease(f.t), tx = W / 2, ty = 0.135 * H, x = mix(f.x, tx, e) + Math.sin(e * Math.PI) * (f.x < W / 2 ? -46 : 46) * U, y = mix(f.y, ty, e); if (f.k) { Object.assign(f.k, { x, y, r: mix(f.r, 13 * U, e), turn: f.k.turn + real * 7 }); kite(f.k, 1 - 0.3 * e); drawKites(); } part(x, y, rand(-30, 30) * U, rand(-30, 30) * U, 0.35, 2.2 * U, GOLD, 0, 0, 2); glow(x, y, 20 * U, GOLD, 0.8); if (f.t >= 1) { flights.splice(i, 1); if (phase === "play") arrives(f.n); } }
}
/** Rockets far away over the city, at night. */
let bangT = 4; function rocket() { bangs.push({ x: rand(0.12, 0.88) * W, y: rand(0.36, 0.6) * H, t: 0, up: 0.8, rgb: any([0xff4a5a, 0xffc53a, 0x5affa0, 0x5ab4ff, 0xff7ae0]), n: 16 + ((Math.random() * 8) | 0), r: rand(34, 64) * U }); }
function fireworks() {
  if (dayNow("raat") > 0.9 && (bangT -= real) <= 0) { bangT = rand(2.6, 6); rocket(); }
  for (let i = bangs.length - 1; i >= 0; i--) { const b = bangs[i]; b.t += real; if (b.t < b.up) { const e = 1 - (1 - b.t / b.up) ** 2, y = mix(cy(0.76, "sky"), b.y, e); glow(b.x, y, 5 * U, 0xffd9a0, 0.9); glow(b.x, y + 7 * U, 3 * U, 0xff9a4a, 0.6); continue; } const q = (b.t - b.up) / 1.5; if (q >= 1) { bangs.splice(i, 1); continue; } const r = b.r * (1 - (1 - q) ** 3), a = (1 - q) ** 1.4; if (q < 0.12) glow(b.x, b.y, b.r * 1.6, 0xffffff, 0.8 * (1 - q / 0.12)); for (let j = 0; j < b.n; j++) { const g = (j / b.n) * 6.283 + b.n, s = 0.62 + 0.38 * ((j * 7) % 5) / 4, x = b.x + Math.cos(g) * r * s, y = b.y + Math.sin(g) * r * s + 26 * U * q * q; glow(x, y, (4.4 - 2 * q) * U, j % 3 ? b.rgb : 0xffffff, a * (q > 0.5 && (j + ((time * 20) | 0)) % 2 ? 0.4 : 1)); } }
}
/** The player's own hand in front of the city, in the light of the time of day. */
const LIT = { din: [1.06, 1.03, 0.98], shaam: [1.02, 0.86, 0.74], raat: [0.6, 0.6, 0.78] }, lit = [1, 1, 1];
function hand() {
  if (pilot) { demoHand(G.x, G.y, true, G.a * 0.97); return; } const a = LIT[(was || now_).name], b = LIT[now_.name], t = ease(blendT); for (let i = 0; i < 3; i++) lit[i] = mix(a[i], b[i], t);
  if (own.off) { if (ptr.on) demoHand(G.x, G.y, true, G.a * 0.96); } else drawOwn(lit);
}
function verdict() {
  if (!result) return; const m = result, k = 1 - Math.exp(-m.t * 9) * Math.cos(m.t * 13), a = clamp((3.6 - m.t) * 3, 0, 1), y = H * 0.4; if (a <= 0) return; shade(W / 2, y + 20 * U, 250 * U * k, 190 * U * k, 0.5 * a); glow(W / 2, y, 210 * U * k, m.gold ? 0xffb21c : 0x3a7bff, 0.5 * a); if (m.gold) crownAt(W / 2, y - 112 * U, 128 * U * k, 0, a); const h = 210 * U * k, w = (h * m.r.w) / m.r.h, z = Math.min(1, (W * 0.84) / (w || 1)); draw(m.r, W / 2, y + 26 * U, w * z, h * z, 0, a);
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
  alive = true; time = slow = pulse = 0; others = []; falls = []; bangs = []; rings = []; flights = []; later = []; loose.length = 0; K = null; born = 0; gone = 0.3; wait = 0.2; away = 9; pilot = false; score = shown = 0; lives = 3; phase = "play"; result = null; best = 0; shows = true; said = -9; blendT = 1; was = now_ = null; busy = null; clearParts(); Object.assign(G, { on: false, a: 0, vx: 0, vy: 0 });
  try { best = +localStorage.getItem(KEY) || 0; shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadDemo(); loadVoice("patang"); layout(); G.x = G.px = W / 2; G.y = G.py = H * 0.75;
  const s = await loadTime("din"); if (!alive) { dropTime(s); return; } now_ = s; const o = {}; pictures(o); openOwn(); openKites(); openScore(); scatter(); A = o; for (const t of ["shaam", "raat"]) for (const l of ["a", "b", "c"]) setTimeout(() => { if (alive) bytes(`khel/${t}_${l}.webp`).catch(() => {}); }, 4000);
}
export function close() { alive = false; hush(); clearParts(); if (A) { drop(A.sheet); drop(result?.r); result = null; dropTime(now_); dropTime(was); now_ = was = null; closeKites(); closeOwn(); closeScore(); A = null; } dropDemo(); others = []; falls = []; later = []; K = null; }
export function resize() { if (A) { layout(); scatter(); } }
export { looks as look };
const looks = { dim: 0 };
export const debug = () => ({ ready: !!A, phase, pilot, score, shown, lives, best, time: now_?.name, blend: +blendT.toFixed(2), kite: K && { x: Math.round(K.x), y: Math.round(K.y), state: K.state, hurt: +K.hurt.toFixed(2), turn: +K.turn.toFixed(2) }, hand: [Math.round(G.x), Math.round(G.y)], others: others.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), state: o.state, foe: !!o.foe, gold: !!o.gold, mine: +o.mine.toFixed(2), theirs: +o.theirs.toFixed(2), home: [Math.round(o.p[0]), Math.round(o.p[1])] })), falls: falls.map((k) => ({ x: Math.round(k.x), y: Math.round(k.y), own: !!k.own })) });
export const test = {
  play() { shows = false; pilot = false; }, alone(keep = []) { others = []; falls = keep; flights = []; wait = 1e9; }, other(o = {}) { const k = newOther({ foe: false, gold: false, ...o }); k.state = "fly"; k.t = 9; k.r = k.full; if (o.x != null) { k.x = k.tx = o.x; k.y = k.ty = o.y; k.next = 1e9; } if (o.foe) k.anger = o.anger ?? 0; return k; },
  score(n) { score = shown = n; toTime(TIMES[stageNow()[1]]); }, lives(n) { lives = n; }, time(name) { return toTime(name); }, done() { blendT = 1; }, cut(i = 0) { const o = others[i]; if (o) cut(o, mix(o.p[0], o.bx, 0.6), mix(o.p[1], o.by, 0.6)); }, wait(s) { wait = s; }, get mine() { return K; }, get others() { return others; }, get falls() { return falls; }, rocket,
};

// Cricket: a ground at night, seen from behind the batsman. The bat is in the hand (in 3D, with a batting glove) that goes where the player's goes, a machine bowls, and a swing
// sends the ball along the ground or into the stands. Every level asks for so many runs from so many balls, with three wickets.
// Everything flies in metres (X to the right, Y up, Z away from the player); sx and sy lay it on the screen.
import { stage, begin, end, room, draw, quad, strip, glow, shade, drop, pic, region, paint } from "../engine/gl.js";
import { openScore, closeScore, number, wide, trophy, GOLDEN, AZURE } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { ptr, easyReach, near } from "../engine/pointer.js";
import { newHand, loadGlove, handReady, holding, reach, hands, POSES, STICK } from "../engine/hand3d.js";
import { openMine, sideNow } from "../engine/myhand.js";
import { loadModel, dropModel, models, closeModels } from "../engine/model.js";
import { round, workshop, skins, dropSkins, dropSolids, solids, solidsEnd, solid, turned, spin } from "../engine/solid.js";
import { burst, moveParts, drawParts, clearParts, SHRED, DUST } from "../engine/parts.js";
import { picture, sheet } from "../engine/assets.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { camWindow } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const HY = 0.3, LENS = 0.8, EYE = 1.55;                               // the view: the same numbers as in tools/art/maidan.py
const FROM = 17.6, MEET = 2.35, LINE = 1.93, BALL = 0.095, FALL = 9.8, TALL = 0.52, ROPE = 49.6, STAND = 57;      // metres
const HOLD = 0.16, ASPECT = 0.176;                                    // the bat: where it is held, as part of its length from the end of the handle
const GOLD = 0xffd24a, BLUE = 0x62d2ff, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], KNOWS = "shahzad.knows.cricket";
const palm = [0, 0];
let A = null, alive = false, W = 0, H = 0, U = 1, time = 0, real = 0;
let ball = null, phase = "wait", gap = 0, total = 0, shown = 0, lost = 0, over = [], job = null, call = null, slow = 0, seen = 1, away = 9, idle = 0, shows = true, pilot = false, later = [], red = 0, wall = null, blink = [], pulse = 0, rings = [];
const per = (z) => (LENS * H) / z, sx = (x, z) => W / 2 + x * per(z), sy = (y, z) => HY * H + (EYE - y) * per(z);
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); }

/* ---------- the levels ---------- */
// balls: so many are bowled. k: how fast and how clever, 0 to 1. big: large slow balls that all fly far
/** The same number is always the same level: the runs for one, two and three stars are a share of what is possible. */
function plan(n) {
  const e = Math.min(1, (n - 1) / 28), big = n % 10 === 5, fast = n % 10 === 0, balls = big ? 6 : n < 4 ? 6 : n < 9 ? 8 : n < 20 ? 10 : 12, most = balls * 6, q = big ? [0.28, 0.5, 0.72] : [mix(0.17, 0.36, e), mix(0.33, 0.53, e), mix(0.47, 0.69, e)];
  return { balls, big, k: big ? 0 : clamp(mix(0, 0.66, Math.min(1, (n - 1) / 28)) + (fast ? 0.1 : 0), 0, 1), marks: q.map((f) => Math.round(f * most * (fast ? 0.76 - 0.005 * Math.min(40, n) : 1))) };
}
const lv = levels("cricket", { name: "Cricket", begin: setUp });
function setUp(n) { job = plan(n); total = shown = lost = 0; over = []; call = null; later = []; ball = null; pilot = false; flown = -1; risen = 0; red = 0; idle = 0; run = 0; rest(0.35); lv.earn(job.marks); }
/** The runs arrive on the board and in the bar. */
function give() { const d = total - shown; shown = total; if (d > 0) { pulse = 1; sfx.ding(d); lv.add(d); } }
const level = () => clamp((job.k - 0.07 * lv.fails + 0.012 * over.length) * (1 - 0.45 * lv.late), 0, 1);

/** On the screen; far away it is drawn bigger than it is, so that it can be followed. */
const size = (b) => Math.max(BALL * (b.fat || 1) * per(b.z), (b.hit != null ? 5 : 3.6) * U);

/* ---------- the ball comes ---------- */
// run: fours and sixes right after one another. After two of them the next ball burns, and its runs count twice
let run = 0; const FLAME = [0xfff0a0, 0xffb02a, 0xff5a14];
function bowl(show = false) {
  const big = !show && job.big, k = show ? 0 : level(), v = mix(8.4, 15, k) * rand(0.94, 1.06) * (big ? 0.86 : 1), deep = k > 0.35 && Math.random() < 0.2, zb = show ? 5.4 : deep ? rand(3.3, 3.8) : rand(4.7, 6.6), v2 = v * 0.92, T1 = (FROM - zb) / v, T2 = (zb - MEET) / v2;
  const straight = !show && Math.random() < 0.3 + 0.26 * k, xa = show ? -0.06 : straight ? rand(-0.09, 0.09) : (Math.random() < 0.5 ? -1 : 1) * rand(0.17, 0.3), ya = show || big ? 0.62 : deep ? rand(0.16, 0.3) : straight ? rand(0.3, 0.5) : rand(0.4, 0.78);
  const x0 = -0.72, turn = k > 0.2 && Math.random() < 0.6 ? rand(-0.34, 0.34) * k : 0, xb = mix(x0, xa, T1 / (T1 + T2)) - turn, y0 = 1.2;
  ball = { t: 0, x: x0, y: y0, z: FROM, x0, y0, xb, zb, xa, ya, v, v2, T1, T2, u1: (BALL - y0) / T1 + (FALL * T1) / 2, u2: (ya - BALL) / T2 + (FALL * T2) / 2, k: mix(0.42, 0.86, k) * (1 - 0.4 * lv.late), bounced: false, hit: null, passed: false, R: turned(), w: [rand(5, 9), rand(-2, 2), rand(-2, 2)], path: [], a: 1, fat: big ? 1.75 : 1 };
  if (!show && run > 1) { ball.fire = true; run = 0; sfx.swish(1); later.push([0.1, "", () => sfx.swish(0.6)]); burst(sx(x0, FROM), sy(y0, FROM), 26, 240 * U, FLAME, { life: 0.6, size: 2.6 * U }); }
  phase = "come"; sfx.thup(); burst(sx(x0, FROM), sy(y0, FROM), 5, 120 * U, [0xffffff, 0xffc890], { life: 0.3, size: 1.6 * U });
}
function comes(b, dt) {
  if (b.touch) return; const rate = b.z > 5 ? 1 : mix(b.k, 1, Math.max(ease((b.z - 3.7) / 1.3), ease((2 - b.z) / 0.3))); b.t += dt * rate * seen;
  if (b.t < b.T1) { const t = b.t; b.z = FROM - b.v * t; b.x = mix(b.x0, b.xb, t / b.T1); b.y = b.y0 + b.u1 * t - (FALL * t * t) / 2; }
  else {
    const t = b.t - b.T1; if (!b.bounced) { b.bounced = true; sfx.tap("leather", 0.5); burst(sx(b.xb, b.zb), sy(0, b.zb), 7, 90 * U, [0xd9c08c, 0xbfa273], { life: 0.5, size: 7 * U, kind: DUST, g: -40 * U, up: 30 * U }); }
    b.z = b.zb - b.v2 * t; b.x = mix(b.xb, b.xa, t / b.T2); b.y = Math.max(BALL, BALL + b.u2 * t - (FALL * t * t) / 2);
  }
  if (!b.passed && b.z <= LINE) { b.passed = true; if (Math.abs(b.x) < 0.085 + 0.02 + BALL * 0.7 && b.y < TALL + BALL * 0.6 && !pilot) bowled(b); else if (!pilot) missed(); }
  if (b.z < 0.75) { ball = null; if (phase === "come") rest(0.7); }
}
function rest(s) { phase = "rest"; gap = s; }
function missed() { run = 0; over.push(0); phase = "gone"; gap = 1.1; }

/* ---------- the bat hits it ---------- */
function strike(b, f, vx, vy, px, py) {
  const v = Math.hypot(vx, vy) || 1, sweet = 1.12 - Math.abs(f - 0.74) * 1.1, p = (v / (1000 * U * near())) * clamp(sweet, 0.6, 1.12) * (b.fat > 1 ? 1.4 : 1), down = vy > 0.62 * v;
  const n = p < 0.24 ? 0 : p < 0.34 ? 1 : p < 0.44 ? 2 : p < 0.52 ? 3 : p < 0.95 || down ? 4 : 6, side = clamp((vx / v) * 0.2 + rand(-0.06, 0.06) + b.x * 0.1, -0.24, 0.24), big = n > 3; let vz, u, rub = 0.1;
  if (n === 6) { const T = rand(1.85, 2.15), high = p > 1.9 ? rand(23, 27) : rand(4.5, 13.5); vz = (STAND - b.z) / T; u = (high - b.y) / T + (FALL * T) / 2; } else if (n === 4) { vz = rand(25, 29); u = rand(1.4, 3.4); } else { vz = [2.4, 9, 13, 17][n]; u = [0.5, 1.6, 2, 2.4][n]; rub = [2.4, 0.95, 0.85, 0.75][n]; }
  Object.assign(b, { hit: n, vz, vy: u, vx: vz * side, rub, age: 0, w: [-14 - 10 * p, rand(-6, 6), rand(-6, 6)], path: [] }); phase = "gone"; gap = big ? 2.5 : n ? 1.7 : 1.1; slow = big ? 0.07 : 0;
  sfx.bat(); if (big) sfx.swish(0.9); buzz(big ? 45 : 18); rings.push({ x: px, y: py, r: (big ? 74 : 44) * U, t: 0 });
  burst(px, py, big ? 22 : 8, (big ? 760 : 320) * U, [0xffffff, 0xffe9b0, 0xffc04a], { life: 0.4, size: 2.6 * U, g: 500 * U, dir: Math.atan2(vy, vx), spread: big ? 3 : 6.28 });
  if (pilot) return; give(); over.push(n); const all = b.fire ? n * 2 : n; run = b.fire ? 0 : n > 3 ? run + 1 : 0; total += all; if (n) { call = { n, t: 0, twice: b.fire }; const mark = total >= 100 && total - all < 100 ? "c_100" : total >= 50 && total - all < 50 ? "c_50" : null; later.push([big ? 0.28 : 0.2, "c" + n]); if (mark) later.push([1.75, mark]); else if (big && Math.random() < 0.22) later.push([1.7, "c_vah"]); }
  if (n && shows) { shows = false; try { localStorage.setItem(KNOWS, "1"); } catch {} }
}
function flies(b, dt) {
  b.age += dt; b.vy -= FALL * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < BALL && b.vy < 0) { b.y = BALL; if (b.vy < -1.4) { if (b.z < 25) sfx.tap("leather", clamp(-b.vy / 14, 0.08, 0.4)); b.vy *= -0.42; } else b.vy = 0; }
  if (b.y <= BALL + 0.01) { const k = Math.exp(-b.rub * dt); b.vx *= k; b.vz *= k; }
  if (b.hit === 4 && b.z >= ROPE) { land(b, 0.6); wall = { t: 0, rgb: BLUE }; } else if (b.hit === 6 && b.z >= STAND) { land(b, 1); wall = { t: 0, rgb: GOLD }; }
}
/** The ball is over the rope or in the stands: the people take pictures, paper flies. */
function land(b, k) {
  const x = clamp(sx(b.x, b.z), 20, W - 20), y = clamp(sy(b.y, b.z), 0.02 * H, HY * H); ball = null; burst(x, y, 16 * k, 260 * U, [0xffffff, GOLD], { life: 0.5, size: 2.2 * U, g: 200 * U }); if (pilot) return;
  for (let i = 0; i < 26 * k; i++) blink.push({ x: rand(0, W), y: rand(0.125, 0.285) * H, t: -rand(0, 1.3), s: rand(0.7, 1.3) }); if (k < 1) return;
  sfx.hitBig(); for (const q of [-1, 1]) burst(W / 2 + q * W * 0.36, HY * H, 26, 620 * U, PARTY, { life: 1.7, size: 4.2 * U, kind: SHRED, g: 420 * U, drag: 1.9, dir: -1.57 - q * 0.25, spread: 1 });
}

/* ---------- out ---------- */
const post = [-1, 0, 1].map((i) => ({ i, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0 })), bail = [-0.5, 0.5].map((i) => ({ i, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0 })); let flown = -1, risen = 1;
function bowled(b) {
  lost++; run = 0; over.push("W"); phase = "gone"; gap = lost > 2 ? 1.5 : 2.4; flown = 0; red = 1; sfx.wicket(); buzz(120); const s = clamp(b.x / 0.1, -1, 1), px = sx(b.x, LINE), py = sy(b.y, LINE);
  for (const q of post) { const near = 1 - Math.min(1, Math.abs(q.i - s) * 0.6); Object.assign(q, { x: 0, y: 0, a: 0, vx: (q.i * 150 + (q.i - s) * 120 + rand(-50, 50)) * U, vy: -(260 + 420 * near) * U, w: (q.i - s * 0.4) * rand(2.5, 4.5) + rand(-1, 1) }); }
  for (const q of bail) Object.assign(q, { x: 0, y: 0, a: 0, vx: (q.i * 420 + rand(-120, 120)) * U, vy: -rand(720, 980) * U, w: rand(-14, 14) }); ball = null;
  burst(px, py, 20, 620 * U, [0xffffff, 0xff6a4a, 0xffc04a], { life: 0.5, size: 2.8 * U, g: 700 * U }); burst(px, py, 9, 330 * U, [0xe3b878, 0xc99a5a], { life: 0.9, size: 3.4 * U, kind: SHRED, g: 1100 * U, up: 120 * U }); later.push([0.22, "c_out"]);
}
/* ---------- the bat follows the hand ---------- */
const bat = { x: 0, y: 0, a: 1.4, L: 300, have: 0, old: [], px: 0, py: 0, pa: 1.4, vx: 0, vy: 0, cut: true };
const turn = (a, b) => { let d = (b - a) % 6.28318; return d > 3.14159 ? d - 6.28318 : d < -3.14159 ? d + 6.28318 : d; };
const along = (q, f, L = bat.L) => [q.x + Math.cos(q.a) * (f - HOLD) * L, q.y + Math.sin(q.a) * (f - HOLD) * L];
/** Where the bat belongs: through the palm, leaning to the side of the thumb as a held handle does. */
function wanted() {
  if (pilot) return pilotPose();
  if (ptr.on) {
    const P = ptr.pts, s = ptr.size, ax = Math.cos(ptr.angle), ay = Math.sin(ptr.angle), dx = ax + ((P[5][0] - P[17][0]) / s) * 0.85, dy = ay + ((P[5][1] - P[17][1]) / s) * 0.85, f = ptr._f || 0;
    const ox = (P[5][0] - P[17][0]) * 0.12, oy = (P[5][1] - P[17][1]) * 0.12;
    easyReach(palm); const ex = palm[0] - ptr.cx, ey = palm[1] - ptr.cy; return { x: mix(ptr.cx + ax * s * 0.1, ptr.gx, f * 0.5) + ox + ex, y: mix(ptr.cy + ay * s * 0.1, ptr.gy, f * 0.5) + oy + ey, a: Math.atan2(dy, dx), L: clamp(s * 2.2, 256 * U, 350 * U) };
  }
  if (away < 0.45) return null; const L = 268 * U, a = 1.46; return { x: sx(0.27, LINE) - Math.cos(a) * L * (1 - HOLD), y: sy(0, LINE) + 4 * U - Math.sin(a) * L * (1 - HOLD), a, L, rests: true };
}
function pose(dt) {
  const q = wanted(); bat.px = bat.x; bat.py = bat.y; bat.pa = bat.a; if (!q) return; const held = !q.rests;
  bat.have = clamp(bat.have + (held ? dt / 0.16 : -dt / 0.3), 0, 1); const k = held ? (bat.have >= 1 ? 1 : 1 - Math.exp(-dt * 22)) : 1 - Math.exp(-dt * 9), ka = held && bat.have >= 1 ? 1 - Math.exp(-dt / 0.028) : k;
  bat.x += (q.x - bat.x) * k; bat.y += (q.y - bat.y) * k; bat.a += turn(bat.a, q.a) * ka; bat.L += (q.L - bat.L) * Math.min(1, dt * 9);
  const o = bat.old; for (const p of o) p.t += dt; while (o.length && o[0].t > 0.17) o.shift(); if (held) o.push({ x: bat.x, y: bat.y, a: bat.a, t: 0 }); else o.length = 0;
}
/** How fast the place f of the bat moves: over the last moment on the screen, or as the camera really saw the hand. */
function speedAt(f) {
  const o = bat.old, n = along(bat, f); let vx = 0, vy = 0, m = 0; for (const p of o) if (p.t > 0.028 && p.t < 0.13) { const q = along(p, f), x = (n[0] - q[0]) / p.t, y = (n[1] - q[1]) / p.t, v = Math.hypot(x, y); if (v > m) { m = v; vx = x; vy = y; } }
  if (!pilot) { const s = Math.hypot(ptr.svx, ptr.svy) * 0.9; if (s > m && ptr.slap > 0) { vx = ptr.svx * 0.9; vy = ptr.svy * 0.9; } } return [vx, vy];
}
/** A swing is often still getting faster when the bat reaches the ball. The ball rides on the bat for a moment, and the fastest of it counts. */
function rides(b) {
  const q = b.touch, [vx, vy] = speedAt(q.f), v = Math.hypot(vx, vy), p = along(bat, q.f); q.t += real; if (v > q.v) Object.assign(q, { v, vx, vy }); if (ptr.on || pilot) { b.x = (p[0] + q.dx - W / 2) / per(b.z); b.y = Math.max(BALL, EYE - (p[1] + q.dy - HY * H) / per(b.z)); }
  if (q.t > 0.1 || q.v > 1000 * U * near() || v < q.v * 0.75) { b.touch = null; strike(b, q.f, q.vx, q.vy, q.px + p[0] - q.x, q.py + p[1] - q.y); }
}
function meets(b) {
  if (b.touch) { rides(b); return; }
  if (b.hit != null || b.passed || b.z > 4 || b.z < LINE || (!ptr.on && !pilot) || bat.have < 0.6) return; const x = sx(b.x, b.z), y = sy(b.y, b.z), r = BALL * per(b.z), fat = (bat.L * ASPECT) / 2 + r + 13 * U;
  const n = Math.min(14, 1 + Math.ceil((Math.hypot(bat.x - bat.px, bat.y - bat.py) + Math.abs(turn(bat.pa, bat.a)) * bat.L) / (fat * 0.5))), q = { x: 0, y: 0, a: 0 };
  for (let i = 1; i <= n; i++) {
    const t = i / n; q.x = mix(bat.px, bat.x, t); q.y = mix(bat.py, bat.y, t); q.a = bat.pa + turn(bat.pa, bat.a) * t; const c = Math.cos(q.a), s = Math.sin(q.a), f = clamp(((x - q.x) * c + (y - q.y) * s) / bat.L + HOLD, 0.03, 1), p = along(q, f);
    if (Math.hypot(x - p[0], y - p[1]) < fat) { const [vx, vy] = speedAt(f); if (b.z > 2.5 && Math.hypot(vx, vy) < 300 * U * near()) return; const l = Math.hypot(x - p[0], y - p[1]) || 1, e = along(bat, f); b.touch = { t: 0, f, v: Math.hypot(vx, vy), vx, vy, x: e[0], y: e[1], dx: x - p[0], dy: y - p[1], px: x - ((x - p[0]) / l) * r * 0.8 + e[0] - p[0], py: y - ((y - p[1]) / l) * r * 0.8 + e[1] - p[1] }; if (b.touch.v > 1000 * U * near()) rides(b); return; }
  }
}
/** Without a hand the app shows once what to do: a hand takes the bat and hits. */
function pilotPose() {
  const b = ball, left = b && b.hit == null ? (b.t < b.T1 ? 9 : (b.T1 + b.T2 - b.t) / b.k) : b ? -b.age - 0.01 : 9, k = ease((0.24 - left) / 0.34), back = b && b.hit != null ? ease((b.age - 0.7) / 0.6) : 0, s = k * (1 - back);
  return { x: W * mix(0.70, 0.55, s), y: H * mix(0.82, 0.74, s) + Math.sin(time * 1.7) * 3 * U, a: mix(-1.38, -2.6, s), L: 290 * U, held: true };
}

/* ---------- one frame ---------- */
const lights = [];
function play(dt) {
  idle += real; if (ptr.on) { away = 0; idle = 0; } else away += real; seen += ((ptr.on || pilot ? 1 : 0) - seen) * Math.min(1, real * 12);
  if (pilot && ptr.on) { pilot = false; ball = null; bat.old.length = 0; rest(0.9); } else if (!pilot && !ptr.on && lv.ready && away > (shows ? 1 : 7) && !over.length) { pilot = true; ball = null; rest(0.5); }
  if (!pilot && away > 2.5 && ball && ball.hit == null) { ball.a -= dt * 3; if (ball.a <= 0) { ball = null; rest(0.6); } }
  pose(real); const b = ball; if (b) { if (b.hit != null) flies(b, dt); else { comes(b, dt); if (ball === b) meets(b); } }
  if (ball) { const o = ball, p = o.path, x = sx(o.x, o.z), y = sy(o.y, o.z); spin(o.R, o.w[0], o.w[1], o.w[2], dt); for (const q of p) q[3] += real; while (p.length && p[0][3] > (o.hit != null ? 0.34 : 0.2)) p.shift(); p.push([x, y, size(o), 0]); }
  if (phase !== "come" && lv.ready) { gap -= real; const out = lost > 2 || over.length >= job.balls; if (out) { if (gap <= 0.3 && !call) lv.done(0.5); } else if (gap <= 0 && (pilot || (ptr.on && ptr.seen > 0.5 && bat.have >= 1 && lost < 3))) { if (ball && ball.hit != null && ball.z < 40 && ball.hit < 4) ball = null; if (!ball) bowl(pilot); } }
  if (flown >= 0) { flown += real; for (const q of [...post, ...bail]) { q.vy += 1700 * U * real; q.x += q.vx * real; q.y += q.vy * real; q.a += q.w * real; } if (flown > 1.75 && lost < 3 && lv.playing) { flown = -1; risen = 0; sfx.knock(0.5, 0.9); } } else risen = Math.min(1, risen + real / 0.34);
}
export function frame(t, dt) {
  const d = Math.min(dt, 0.05); real = lv.paused ? 0 : d; time += real; begin(t); if (!A || !job) { end(); return; }
  slow = Math.max(0, slow - real); play(real * (slow > 0 ? 0.12 : 1)); moveParts(real);
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { const [, id, f] = later[i]; later.splice(i, 1); if (f) f(); else say(id); }
  red = Math.max(0, red - real * 1.1); lights.length = 0; lights.push([W / 2, H * 0.1, H * 0.6, 0xdfeaff, 0.4]); if (red) lights.push([W / 2, H * 0.85, H * 0.5, 0xff2a1a, 0.9 * red]); room(0.44, lights);
  ground(); if (lv.up === 1) board(); const b = ball; if (b && b.z >= LINE) ballAt(b); if (b && b.hit == null && !b.passed) aim(b); wicket(); if (b && b.z < LINE) ballAt(b);
  theBat(t); sparks(); drawParts(); shout(); if (lv.up < 1) board(); lv.frame(d); end();
}
/** The ground, the stands, the lights and the machine that bowls. */
function ground() {
  const w = Math.max(W, 0.62 * H), h = 0.9 * H, lamp = [W * 0.245, W * 0.755], th = 0.17 * H, tw = (th * A.pics.khamba.w) / A.pics.khamba.h; for (const x of lamp) draw(A.pics.khamba, x, 0.045 * H + th / 2 - 0.02 * H, tw, th);
  draw(A.ground, W / 2, H - h / 2, w, h); for (const x of lamp) { glow(x, 0.05 * H, 92 * U, 0xdcebff, 0.55); glow(x, 0.05 * H, 34 * U, 0xffffff, 0.6); }
  if (wall) { wall.t += real; const a = Math.max(0, 1 - wall.t / 0.9) * (0.65 + 0.35 * Math.sin(wall.t * 40)), y = sy(0.6, 53.5), hh = 34 * U; if (wall.t > 0.9) wall = null; else { quad(pic.dot, -W * 0.4, y - hh, W * 1.4, y - hh, -W * 0.4, y + hh, W * 1.4, y + hh, a, wall.rgb, 1); quad(pic.dot, -W * 0.4, y - hh * 0.3, W * 1.4, y - hh * 0.3, -W * 0.4, y + hh * 0.3, W * 1.4, y + hh * 0.3, a, 0xffffff, 1); } }
  for (let i = blink.length - 1; i >= 0; i--) { const q = blink[i]; q.t += real; if (q.t > 0.14) blink.splice(i, 1); else if (q.t > 0) { const a = 1 - Math.abs(q.t / 0.07 - 1); glow(q.x, q.y, 15 * U * q.s, 0xffffff, a); glow(q.x, q.y, 5 * U, 0xffffff, a); } }
  const z = 18.3, k = per(z), far = TALL * 1.35; for (const i of [-1, 0, 1]) draw(A.pics.stump, sx(i * 0.12, z), sy(far / 2, z), 0.075 * k, far * k); const mh = 1.75, mw = (mh * A.pics.machine.w) / A.pics.machine.h, ready = phase !== "come" && gap < 0.7 && gap > -0.1 && phase !== "over" ? 1 - Math.abs(gap - 0.2) / 0.6 : 0;
  shade(sx(-0.72, z), sy(0, z), mw * k * 0.7, 4 * U, 0.5); draw(A.pics.machine, sx(-0.72, z), sy(mh / 2, z), mw * k, mh * k); if (ready > 0) glow(sx(-0.72, z), sy(1.2, z), 22 * U, 0xffb14a, ready);
}
function ballAt(b) {
  const p = b.path, n = p.length; if (n > 2) for (let i = 1; i < n; i++) { const a = p[i - 1], c = p[i], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, k = i / (n - 1), ka = (i - 1) / (n - 1), w0 = a[2] * 0.85 * ka, w1 = c[2] * 0.85 * k, ux = -dy / l, uy = dx / l; if (l > 0.3) quad(pic.white, a[0] + ux * w0, a[1] + uy * w0, c[0] + ux * w1, c[1] + uy * w1, a[0] - ux * w0, a[1] - uy * w0, c[0] - ux * w1, c[1] - uy * w1, (b.fire ? 0.6 : b.hit != null ? 0.42 : 0.1) * k * k * b.a, b.fire ? 0xff8a2a : b.hit === 6 ? 0xffd98a : b.hit === 4 ? 0x9fe2ff : 0xffffff, 1); }
  const x = sx(b.x, b.z), y = sy(b.y, b.z), r = size(b), h = Math.max(0, b.y - BALL); if (b.z < ROPE) shade(sx(b.x, b.z), sy(0, b.z), r * (1.25 + h * 0.25), r * 0.36, (0.62 / (1 + h * 0.9)) * b.a); if (b.fire) {
    // flames: on the bright ground light alone can't be seen, so they are drawn in their own colour first
    const q = p[Math.max(0, n - 5)] || [x, y], dx = q[0] - x, dy = q[1] - y - r * 1.6, l = Math.hypot(dx, dy) || 1, far = r * 3 + Math.min(l, r * 2.6); for (let i = 7; i >= 0; i--) { const k = i / 7, w = Math.sin(time * 23 + i * 1.7) * r * 0.34 * k, g = r * mix(5, 1.7, k) * (1 + 0.12 * Math.sin(time * 37 + i * 2.3)); draw(pic.dot, x + (dx / l) * far * k - (dy / l) * w, y + (dy / l) * far * k + (dx / l) * w, g, g, 0, (1 - 0.45 * k) * b.a, i > 4 ? 0xe02a08 : i > 2 ? 0xff5a10 : 0xff8a1c); }
    glow(x, y, r * 2.6, 0xffb02a, 0.7 * b.a); if (real) burst(x + (dx / l) * r + rand(-0.5, 0.5) * r, y + (dy / l) * r, 2, (50 + r * 2) * U, FLAME, { life: 0.45, size: Math.max(1.6, r * 0.14), g: -300 * U, dir: -1.57, spread: 1.8 });
  } else if (b.z > 7) glow(x, y, r * 2.6, 0xffffff, 0.35 * b.a);
  solids(A.set); solid(A.thing, 0, x, y, r, b.R, [0.4, 0.22, 1], b.a, null, b.fire ? 0xff9a4a : 0xffffff); solidsEnd(); if (b.fire) glow(x, y, r * 1.7, 0xff9a3a, 0.5 * b.a);
}
/** A ring closes on the place where the ball will be, at the moment it can be hit. */
function aim(b) {
  const T = b.T1 + b.T2, k = clamp((b.t / T - 0.34) / 0.66, 0, 1); if (k <= 0) return; const x = sx(b.xa, MEET), y = sy(b.ya, MEET), r = BALL * per(MEET), s = r * mix(4.2, 1.35, Math.min(1, k * k * 0.4 + k * 0.6)), hot = b.z < 4; const a = Math.min(1, k * 3) * 0.85 * b.a * clamp((b.z - LINE) * 4, 0, 1);
  draw(A.ring, x, y, s * 2, s * 2, 0, a, hot ? GOLD : 0xffffff, 0.6); draw(A.ring, x, y, r * 2.5, r * 2.5, 0, a * 0.45, 0xffffff, 0.6);
}
function wicket() {
  const k = per(LINE), h = TALL * k, w = (h * A.pics.stump.w) / A.pics.stump.h * 0.86, y = sy(0, LINE), g = 0.085 * k; if (flown > 1.7) return; const e = 1 - risen, up = flown < 0 ? 1 - e * e * e * (1 + 2.2 * risen) : 1;
  if (flown < 0) shade(W / 2, y, g * 2.1, 9 * U, 0.5);
  for (const q of post) { const f = flown >= 0; draw(A.pics.stump, W / 2 + q.i * g + (f ? q.x : 0), y - (h / 2) * up + (f ? q.y : 0), w, h * up, f ? q.a : 0, f ? clamp((1.7 - flown) * 3, 0, 1) : 1); }
  for (const q of bail) { const f = flown >= 0; draw(A.pics.gilli, W / 2 + q.i * g + (f ? q.x : 0), y - h * up - 2 * U + (f ? q.y : 0), g * 0.98, null, f ? q.a : 0, f ? clamp((1.7 - flown) * 3, 0, 1) : 1); }
}
const mine = newHand(1), LOOK = { paint: 0x12235e, paint2: 0xf2551f, rubber: 0x1746c8 }, GLOVE = [[0.93, 0.93, 0.9], [0.1, 0.3, 0.78], [0.98, 0.55, 0.12], [0.87, 0.85, 0.79]], SHIRT = [0.09, 0.28, 0.74], still = { twist: 0, lean: 0 };
mine.pose = POSES.grip; mine.glove = GLOVE; mine.dye = SHIRT;
/** Bat and hand for the picture on the home screen: held at x, y, L long, pointing to a. */
export async function stillBat() { const [m] = await Promise.all([loadModel("balla"), loadGlove()]); return (x, y, L, a, way, t) => { const b = { m, part: "bat", dye: LOOK }; laid(b, x, y, L, a, 0.05, 0); mine.side = 1; Object.assign(mine, { x, y, z: 0, K: L / 4.4, a: 1 }); holding(mine, b.dir, 0.12); reach(mine, ...way, STICK.at, 1.05); models([b], t, { among: hands([mine]) }); }; }
/** Lays the bat: held at x, y, L long, pointing to the angle a on the screen, lean: into the depth, twist: around itself. */
function laid(b, x, y, L, a, lean, twist) {
  const c = Math.cos(a), s = Math.sin(a), e = Math.cos(lean), dir = (b.dir = [c * e, -s * e, -Math.sin(lean)]), z = dir.map((q) => -q), l = Math.hypot(z[0], z[1]) || 1, x0 = [-z[1] / l, z[0] / l, 0], y0 = [z[1] * x0[2] - z[2] * x0[1], z[2] * x0[0] - z[0] * x0[2], z[0] * x0[1] - z[1] * x0[0]], C = Math.cos(twist), S = Math.sin(twist), f = (0.5 - HOLD) * L;
  b.Q = [...x0.map((q, i) => q * C + y0[i] * S), ...y0.map((q, i) => q * C - x0[i] * S), ...z]; b.x = x + dir[0] * f; b.y = y - dir[1] * f; b.z = dir[2] * f; b.size = L; return dir;
}
function theBat(t) {
  const o = bat.old, L = bat.L, v = speedAt(1), fast = clamp((Math.hypot(v[0], v[1]) / U - 500) / 1400, 0, 1); if (o.length > 3 && fast > 0) for (let i = 1; i < o.length; i++) { const a = along(o[i - 1], 1.12), b = along(o[i], 1.12), c = along(o[i - 1], 0.3), d = along(o[i], 0.3), k = i / (o.length - 1), j = (i - 1) / (o.length - 1); strip(pic.dot, a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1], 0.3 * j * j * fast, 0.3 * k * k * fast, 0xe4f1ff, 1, 0.5, 0.02, 0.5, 0.98); }
  if (bat.have < 0.5 && !ptr.on) shade(sx(0.27, LINE), sy(0, LINE), 26 * U, 7 * U, 0.45);
  // a swing takes the end of the bat a little into the depth, and turns its face the way it goes
  const c = Math.cos(bat.a), s = Math.sin(bat.a), across = (v[0] * -s + v[1] * c) / (1600 * U), k = 1 - Math.exp(-real / 0.05); still.twist += (clamp(across, -1, 1) * 0.5 * bat.have - still.twist) * k; still.lean += (0.05 + 0.22 * fast * bat.have - still.lean) * k;
  const dir = laid(A.bat, bat.x, bat.y, L, bat.a, still.lean, still.twist), held = bat.have > 0.02 && handReady(); if (held) { mine.side = pilot ? 1 : sideNow(); Object.assign(mine, { x: bat.x, y: bat.y, z: 0, K: L / 4.4, a: bat.have }); holding(mine, dir, 0.12 + still.twist * 0.6); reach(mine, W * (0.5 + 0.34 * mine.side), H * 1.3, H * 0.16, STICK.at, 1.05); }
  models([A.bat], t, held ? { among: hands([mine]) } : {});
}
function sparks() {
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.26; if (q.t >= 1) { rings.splice(i, 1); continue; } const s = q.r * (0.4 + 1.1 * (1 - (1 - q.t) ** 2)); draw(A.ring, q.x, q.y, s * 2, s * 2, 0, 0.8 * (1 - q.t), 0xffffff, 1); }
}
/** The big screen of the ground: runs and how many are needed, the wickets that are left, every ball of the level. When a level begins it stands big in the middle. */
function board() {
  const e = lv.up, z = U * mix(1.42, 1, e), x = W / 2, y = mix(0.53, 0.158, e) * H, w = 232 * z, h = 96 * z; pulse = Math.max(0, pulse - real * 3); draw(A.board, x, y, w * 1.06, h * 1.14);
  const need = "/" + job.marks[0], s1 = 80 * z, s2 = 35 * z, w1 = wide(shown, s1), w2 = wide(need, s2), x0 = x - 32 * z - (w1 + w2) / 2, there = shown >= job.marks[0]; number(shown, x0 + w1 / 2, y - 11 * z, s1 * (1 + 0.22 * pulse), 1, 0, pulse > 0 ? 0xfff0b8 : GOLD); number(need, x0 + w1 + w2 / 2 + 1 * z, y + 2 * z, s2, 1, 0, there ? 0x62e08a : 0xc9d4e6);
  for (let i = 0; i < 3; i++) { const left = i < 3 - lost; draw(A.pics.stump, x + (62 + i * 17) * z, y - 12 * z, 8.4 * z, 50 * z, 0, left ? 1 : 0.28, left ? 0xffffff : 0xff5a4a); }
  const N = job.balls, step = Math.min(23, 212 / N) * z, r = Math.min(17, (212 / N) * 0.84) * z; for (let i = 0; i < N; i++) { const q = over[i], cx = x + (i - (N - 1) / 2) * step, cy = y + 31 * z; draw(A.disc, cx, cy, r, r, 0, q == null ? 0.2 : 0.95, q == null ? 0xffffff : q === "W" ? 0xe5392b : q === 6 ? 0xf0a012 : q === 4 ? 0x2a8bff : 0x4a5566); if (q) number(q, cx, cy, r * (q === "W" ? 0.7 : 0.91), 1); else if (q === 0) draw(A.disc, cx, cy, r * 0.24, r * 0.24, 0, 0.9); }
}
/** The runs of this ball, big, then they fly up to the board. */
function shout() {
  if (call) { const c = call; c.t += real; const big = c.n > 3, a0 = big ? 0.16 : 0.05, t = c.t - a0, stay = big ? 1.05 : 0.7, fly = ease((t - stay) / 0.26), s = (c.n === 6 ? 250 : c.n === 4 ? 215 : 130) * U, k = t < 0 ? 0 : 1 - Math.exp(-t * 11) * Math.cos(t * 17), x = mix(W / 2, W / 2 - 34 * U, fly), y = mix(H * 0.43, 0.15 * H, fly); if (t > 0) { if (big) { const r = c.n === 6 ? A.six : A.four, z = s * 1.02 * k * mix(1, 0.34, fly); glow(x, y, s * 0.95 * k * (1 - fly), c.n === 6 ? 0xffa01c : 0x2a8bff, 0.6 * (1 - fly)); draw(r, x, y, (z * r.w) / r.h, z, Math.sin(t * 9) * 0.05 * Math.exp(-t * 3), 1 - fly * 0.4); } else number(c.n, x, y, s * k * mix(1, 0.5, fly), 1 - fly * 0.4); if (c.twice && t > 0.22) { const q = t - 0.22, j = 1 - Math.exp(-q * 12) * Math.cos(q * 17); number("×2", mix(W / 2 + s * 0.42, x, fly), mix(H * 0.43 + s * 0.36, y, fly), 92 * U * j * (1 - 0.6 * fly), 1 - fly, -0.1, 0xff6a2a); } } if (fly >= 1) { call = null; give(); } }
}

/* ---------- screen ---------- */
const orb = round((x, y, z) => [x, y, z], { nu: 40, nv: 22 });
export async function loadBall() { const s = await skins("khel/cric3d"), shop = workshop(s.at, s.w, s.h), thing = shop.add(orb, "safed", null); return { skins: s, thing, set: shop.done(s) }; }
async function load() {
  const [ground, pics, b, m] = await Promise.all([picture("khel/maidan2.webp"), sheet("khel/cric"), loadBall(), loadModel("balla"), loadGlove()]), o = { ground, pics, ...b, bat: { m, part: "bat", x: 0, y: 0, z: 0, size: 100, Q: null, dye: LOOK } }; if (alive) return o; drop(ground); drop(pics.all); dropSkins(b.skins); dropSolids(b.set); dropModel(m); return null;
}
function pictures(o) {
  o.ring = region(paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 48, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.55, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), { mip: true });
  o.six = trophy("6", ...GOLDEN); o.four = trophy("4", ...AZURE);
  o.disc = region(paint(64, 64, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); }), { mip: true });
  o.board = region(paint(492, 219, (c, w, h) => {
    const R = (x, y, a, b, r) => { c.beginPath(); c.roundRect(x, y, a, b, r); }; c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 14; const g = c.createLinearGradient(0, 14, 0, h - 14); g.addColorStop(0, "#8b95a6"); g.addColorStop(0.5, "#4a5262"); g.addColorStop(1, "#2a303c"); c.fillStyle = g; R(14, 14, w - 28, h - 28, 20); c.fill(); c.shadowBlur = 0;
    const q = c.createLinearGradient(0, 24, 0, h - 24); q.addColorStop(0, "#0c1424"); q.addColorStop(1, "#04070e"); c.fillStyle = q; R(23, 23, w - 46, h - 46, 13); c.fill(); c.save(); c.clip(); c.fillStyle = "rgba(120,170,255,.075)"; for (let y = 27; y < h - 24; y += 6) for (let x = 27; x < w - 24; x += 6) c.fillRect(x, y, 3, 3); c.restore();
  }), { mip: true });
}
export async function open() {
  camWindow(true); alive = true; time = slow = red = pulse = idle = 0; later = []; blink = []; rings = []; wall = null; ball = null; flown = -1; risen = 1; away = 9; seen = 1; pilot = false; job = null; clearParts(); shows = true; phase = "wait"; gap = 1; Object.assign(bat, { have: 0, old: [], a: 1.46 });
  try { shows = localStorage.getItem(KNOWS) !== "1"; } catch {} loadVoice("cricket");
  const o = await load(); if (!o) return; pictures(o); layout(); openScore(); openMine(); const q = wanted() || { x: W * 0.7, y: H * 0.7, a: 1.46, L: 268 * U }; Object.assign(bat, { x: q.x, y: q.y, a: q.a, L: q.L }); A = o; await lv.open();
}
export function close() { camWindow(false); alive = false; lv.close(); hush(); clearParts(); if (A) { for (const r of [A.ground, A.pics.all, A.ring, A.disc, A.board, A.six, A.four]) drop(r); job = null; dropSkins(A.skins); dropSolids(A.set); dropModel(A.bat.m); closeModels(); closeScore(); A = null; } later = []; blink = []; rings = []; ball = null; }
export function resize() { if (A) { layout(); lv.resize(); } }
export const look = { dim: 0 };
export const debug = () => ({ ready: !!A, phase, fire: !!ball?.fire, total, lost, over: over.join(""), lv: lv.debug(), pilot, gap: +gap.toFixed(2), ball: ball && { x: Math.round(sx(ball.x, ball.z)), y: Math.round(sy(ball.y, ball.z)), z: +ball.z.toFixed(2), at: [Math.round(sx(ball.xa, MEET)), Math.round(sy(ball.ya, MEET))], hit: ball.hit, left: +((ball.T1 + ball.T2 - ball.t)).toFixed(2) }, bat: [Math.round(bat.x), Math.round(bat.y), +bat.a.toFixed(2), +bat.have.toFixed(2)] });
export const test = {
  bowl(o = {}) { shows = false; pilot = false; ball = null; bowl(); if (ball) { if (o.x != null) { const b = ball; b.xa = o.x; b.xb = mix(b.x0, b.xa, b.T1 / (b.T1 + b.T2)); } if (o.y != null) { ball.ya = o.y; ball.u2 = (o.y - BALL) / ball.T2 + (FALL * ball.T2) / 2; } } return ball; },
  lv, plan, score(n, w = 0) { total = shown = n; lost = w; }, strike(vx, vy, f = 0.74) { if (!ball) bowl(); const b = ball; b.z = 2.5; b.y = 0.55; b.x = 0; strike(b, f, vx * U, vy * U, sx(b.x, b.z), sy(b.y, b.z)); return b.hit; }, out() { if (!ball) bowl(); ball.z = LINE; ball.x = 0.02; ball.y = 0.4; ball.passed = true; bowled(ball); }, hold(s) { gap = s; }, get bat() { return bat; },
};

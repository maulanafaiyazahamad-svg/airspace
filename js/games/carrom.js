// Carrom on a real wooden board that hangs in the room. The striker is pinched, slid along its line, pulled back like a
// slingshot and let go, or really flicked: a finger that springs off the thumb lets go too. A thin line shows where the shot goes.
// Levels (nishana.js): some pieces have to be pocketed with so many shots, the queen's shot is free. In every fifth one the robot's hand
// plays along: black counts 1, white 2, the queen 5, and who has more than half of all points first wins. Or two people play a whole board in turns.
import { stage, begin, end, room, draw, drop, glow, filling, shade, under, cord, part as cut } from "../engine/gl.js";
import { models, closeModels, rotate } from "../engine/model.js";
import { openScore, closeScore, number, crownAt, trophy, GOLDEN, AZURE } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { ptr, linger, release } from "../engine/pointer.js";
import { openMirror, closeMirror, mirror, worn, lag, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline } from "../engine/outline.js";
import { openEdge, cutHand } from "../engine/edge.js";
import { burst, moveParts, drawParts, clearParts, SHRED, DUST } from "../engine/parts.js";
import { picture as load, sheet, json } from "../engine/assets.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { el, ui } from "../engine/ui.js";
import { quality } from "../engine/quality.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { loadHand, POSES, robotFace } from "./haath.js";
import * as T from "./takhta.js";
import { level, lay } from "./nishana.js";

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), over = (t) => { t = clamp(t, 0, 1) - 1; return 1 + 2.3 * t * t * t + 1.3 * t * t; }, any = (l) => l[(Math.random() * l.length) | 0], { seat, eye, below, LINE, HALF } = T;
const HALFWAY = 17, REST = 46, FULL = 150, STEP = 1 / 600, KNOWS = "shahzad.knows.carrom", SKIN = ["striker", "kaali", "safed", "rani"], MINE = 0xffc93c, YOURS = 0x6cc0ff, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff];
// how well the robot chooses, how exactly it shoots (radians). It pockets something in 30 to 70 of 100 shots, tried out in thousands of them
const LEVELS = [[0, 0.12], [0, 0.085], [0.1, 0.062], [0.25, 0.044], [0.4, 0.032], [0.6, 0.022], [1, 0.015]];
const PAINTS = [[0xe5262c, 0x24272e], [0xffbd12, 0x17181c], [0xf1f4f8, 0x1664ff], [0x16a656, 0xf4ead2], [0x17191f, 0xe0aa35], [0xff6a13, 0xf4f6fa], [0x2b63f0, 0xffd21c], [0x7b2fd6, 0xc8f03c]];
// the first finger bent behind the thumb, and sprung off it
const READY = [[38, 98, 58, 2], [82, 92, 50, -1], [84, 94, 52, -3], [84, 92, 52, -6], [50, 12, 76, 26, 30]], GONE = [[2, 6, 5, 2], [78, 90, 50, -1], [82, 92, 52, -3], [82, 90, 52, -6], [30, 44, 50, 12, 14]];

let alive = false, pic = null, P = null, edge = null, G = null, H = null, box = null, W = 0, HH = 0, U = 1, time = 0;
let L = [], s = null, phase = "set", t = 0, turn = 0, duo = false, points = [0, 0], job = null, decided = 0, face = null, trays = [[], []], falls = [], home = [], gains = [], foul = false, shots = 0, result = null, later = [];
let resting = 0, hold = null, pilot = false, here = 0, away = 9, idle = 0, grabbed = 0, glide = null, trail = [], knock = 0, brain = null, plan = null, idea = null, muse = null, left = 0, hop = 0, lit = 0, fall = 0, streak = 0, last = null;
const arm = { y: 1, x: 0, tx: 0, ty: 0, lean: 0, on: 0, gone: 0 }, fake = { on: true, grab: false, gx: 0, gy: 0, vx: 0, vy: 0, every: 0.03, a: 0, t: 0 };

function layout() { W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); seat.w = Math.min(W, HH * 0.575); seat.x = (W - seat.w) / 2; seat.y = Math.max(HH * 0.172, 126); if (H) { H.at.size = seat.w * 0.42; H.floor = HH * 2; } }
const knows = () => localStorage.getItem(KNOWS), rival = () => !duo && !!job && !job.coins, tell = (id, delay = 0) => later.push([delay, id]), lot = () => L.reduce((n, b) => n + (b.on && b.k ? 1 : 0), 0), foot = () => eye(0, -LINE)[1];

/* ---------- a level ---------- */
const lv = levels("carrom", { name: "Carrom", begin: setUp, quiet: true });
const coin = (x, y, z) => { for (const [r, dy] of [[G.kaali, 0.15], [G.safed, -0.13]]) draw(r, x, y + dy * z, z * 1.05, (z * 1.05 * r.h) / r.w); }, goti = (x, y, z) => draw(G.striker, x, y, z * 1.18, (z * 1.18 * G.striker.h) / G.striker.w), other = (x, y, z) => draw(face, x, y, z, z);
/** Some pieces and so many shots, or the robot sits on the other side and both need the same number of points. Who loses again and again gets a few shots more, a phone that sees the hand late gives one more. */
let chain = 0;                                         // pieces pocketed without a shot that missed in between
function setUp(n) { chain = 0;
  job = level(n); duo = pilot = false; hush(); later = [];
  if (job.coins) { const all = job.shots + Math.min(3, lv.fails) + Math.round(lv.late); lv.count(all, job.three, job.two); lv.goals([{ n: job.coins.length, icon: coin }, { n: all, stock: true, icon: goti }]); }
  else { lv.keep(); lv.fill(0); lv.goals([{ n: job.need, icon: coin }, { n: job.need, rival: true, icon: other }]); }
  deal();
}
/** How well the robot chooses and how exactly it shoots. */
const skilled = () => { const q = 6 * clamp(job.robot - 0.12 * lv.fails, 0, 1), i = Math.min(LEVELS.length - 2, q | 0); return [0, 1].map((j) => mix(LEVELS[i][j], LEVELS[i + 1][j], q - i)); };

/* ---------- a new board ---------- */
function deal() { L = duo ? T.rack() : lay(job); decided = 0; idea = muse = null; s = null; trays = [[], []]; falls = []; home = []; points = [0, 0]; phase = "set"; t = 0; hop = 0; shots = 0; hold = null; brain = plan = null; drop(result?.r); result = null; if (H) { H.whole(); H.pose("relax", 200); dress(); } arm.gone = 0; }
function dress() { const [a, b] = PAINTS[((lv.n / 5) | 0) % PAINTS.length]; H.dye = { paint: a, paint2: b, amber: 0xffb21c, tail: 0xffb21c, lamp: 0xffb21c }; H.glow = { amber: 1.6, tail: 1.6, lamp: 1.6 }; }
/** Whose turn it is. The striker goes to that side, always to a free place. Two people both play from the near side. */
function next(who, same = false) {
  streak = same ? streak + 1 : 0; turn = who; const far = who === 1 && !duo, y = far ? LINE : -LINE, from = s ? [s.x, s.y, 0] : [0, y * 1.7, 14]; s = T.piece(T.GOTI, T.spot(L, 0, y), y); glide = { from, t: 0 }; hold = null; idle = 0; grabbed = 0; phase = far ? "robot" : "mine"; t = 0; brain = plan = idea = muse = null; left = 0; trail = [];
  if (pilot) { fake.t = 0; return; } if (duo && !same && shots) tell(who ? "c_doosra" : "c_pehla", 0.1); else if (!far && !same && shots && rival() && Math.random() < 0.4) tell(any(["c_baari", "c_khelo"]), 0.1);
}

/* ---------- the player's hand ---------- */
/** Pinching near the line takes the striker. Beside the line it slides, further down it is pulled back and aims. */
function takes(p, dt) {
  const base = foot(); resting = 0; if (p === lag) { ptr.keen = !hold; if (!hold) { const [x, y] = eye(s.x, s.y), over = !ui.busy && glide.t > 0.2 && p.on && !p.grab && [[p.gx, p.gy], ...(ptr.sign === "point" ? [[p.pts[8][0], p.pts[8][1]]] : [[p.cx, p.cy]])].some((q) => Math.hypot(q[0] - x, q[1] - y) < 40 * U); resting = linger(over ? "striker" : null, dt, 0.4); if (resting >= 1) { p.grab = p.down = true; resting = 0; } } }
  grabbed = p.grab ? grabbed + dt : 0;
  if (!hold) { if (p.on && p.grab && (p.down || grabbed > 0.3) && !ui.busy && glide.t > 0.2) { const n = p === lag ? clamp(lag.size / (Math.min(W, HH) * 0.25), 0.8, 1.3) : 1, dy = p.gy - base; if (dy > -80 * U && dy < 210 * U * n) { hold = { place: true, t: 0, n, y: p.down ? clamp(p.gy, base - 40 * U, base + 150 * U * n) : base, x: null, raw: PI / 2, ang: PI / 2, pow: 0, still: 0, log: [], way: [], lost: 0, tick: 0 }; sfx.pick(); buzz(10); idle = 0; } } return; }
  hold.t += dt; if (!p.on) { hold.lost += dt; if (hold.lost > 0.7) hold = null; return; } hold.lost = 0; if (!p.grab) return lets(p);
  if (p === lag && ptr.soft) {                                                       // taken by resting: pulled back and held still it flies by itself, and a hand that goes away upwards leaves it
    if (hold.place && p.gy - hold.y < -150 * U * hold.n) { release(); hold = null; return; }
    hold.still = !hold.place && hold.pow > 0.06 && Math.hypot(p.vx, p.vy) < 75 * U * hold.n ? hold.still + dt : Math.max(0, hold.still - dt * 4); if (hold.still > 0.75) { release(); p.grab = false; return lets(p); }
  }
  const rest = REST * U * hold.n, off = Math.max(0, hold.y - base), full = Math.min(FULL * U * hold.n, HH - base - off - rest - 50 * U), dy = p.gy - hold.y, want = clamp(below(p.gx, base)[0], -T.SIDE, T.SIDE);
  const way = hold.way, at = p === lag ? worn.at / 1000 : time; if (!way.length || at > way[way.length - 1][0]) { way.push([at, want, p.gx, p.gy]); if (way.length > 60) way.shift(); }          // only new pictures of the camera: in a dim room one stays for several frames, and the hand would seem to rest in it
  if (hold.place) {                                                                  // it slides with the hand. Where the hand began to go down, there it stays: a pull to the side would drag it along
    if (Math.abs(p.vx) > 1.6 * Math.abs(p.vy) || dy < 0) hold.y += (clamp(p.gy, base - 40 * U, base + 150 * U * hold.n) - hold.y) * Math.min(1, dt * 7); const from = T.began(way, 30 * U, U); if (from !== null) hold.x = from; else if (dy < rest * 0.22 || hold.x === null) hold.x = want;
    s.x += ((from ?? want) - s.x) * Math.min(1, dt * 15 * (from === null ? 1 - ease((dy / rest - 0.2) / 0.6) : 1)); if (dy > rest) { hold.place = false; hold.x = T.spot(L, hold.x, -LINE); hold.fresh = true; }
  } else { s.x += (hold.x - s.x) * Math.min(1, dt * 20); if (dy < rest * 0.45) { hold.place = true; hold.pow = 0; } }
  if (!hold.place) {
    const q = below(p.gx, p.gy), at = eye(s.x, s.y), d = Math.hypot(p.gx - at[0], p.gy - at[1]), v = Math.hypot(p.vx, p.vy) / (U * hold.n), k = 1 - Math.exp(-dt * clamp(3.5 + v / 13, 3.5, 40)), a = clamp(Math.atan2(s.y - q[1], s.x - q[0]), 0.24, PI - 0.24), pow = clamp((d - off - rest) / full, 0, 1);
    if (hold.fresh) { hold.raw = a; hold.fresh = false; } hold.raw += (a - hold.raw) * k; hold.pow += (pow - hold.pow) * Math.min(1, dt * 14); hold.ang = T.magnet(L, s.x, s.y, hold.raw);
    const n = Math.floor(hold.pow * 9); if (n > hold.tick) { sfx.soft(); buzz(4); } hold.tick = n;
  }
  hold.log.push([time, hold.place ? null : hold.ang, hold.pow]); if (hold.log.length > 60) hold.log.shift();
}
/** The fingers open. What counts is where they held it a moment before, because opening them moves the hand. */
function lets(p) { const log = hold.log, at = time - 0.06 - 0.8 * Math.min(0.15, p.every); let q = log[0]; for (const e of log) if (e[0] <= at) q = e; hold = null; if (pilot && idea) { s.x = idea.x; shoot(idea.a, idea.v); return; } if (!q || q[1] === null || q[2] < 0.04) { sfx.soft(); return; } shoot(q[1], 115 + 420 * q[2] ** 1.3); }
function shoot(a, v) { last = { x: +s.x.toFixed(1), a: +((a * 180) / PI).toFixed(1), v: Math.round(v) }; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; L.push(s); phase = "roll"; t = 0; fall = 0; gains = []; foul = false; knock = 0; trail = []; if (!pilot) { shots++; if (!duo && turn === 0) { if (job.coins) lv.use(1); if (!knows()) localStorage.setItem(KNOWS, 1); } } sfx.flick(0.5 + v / 900); buzz(v > 330 ? 28 : 14); }

/* ---------- everything rolls ---------- */
function ear(what, v, a, b) {
  if (what === "tak") { const k = clamp(v / 300, 0, 1); if (v > 6) sfx.tick(0.12 + 0.95 * k ** 0.8); if (v > 230) { const [x, y] = eye((a.x + b.x) / 2, (a.y + b.y) / 2, 0.5); burst(x, y, quality.level > 1 ? 9 : 5, 170 * U * k, [0xffffff, 0xf4ead6], { life: 0.35, size: 1.7 * U, kind: DUST, drag: 5 }); if (time - lit > 0.15) { lit = time; buzz(18); } } }
  else if (what === "wall") { if (v > 14) sfx.tick(0.1 + 0.6 * clamp(v / 320, 0, 1), true); }
  else { falls.push({ k: a.k, x: a.x, y: a.y, hole: b, t: 0 }); sfx.pocket(a.k ? 1 : 0.8); buzz(a.k ? 24 : 40); if (a.k) { gains.push(a.k); won(a.k, b); } else foul = true; }
}
/** A piece belongs to whose turn it is: out of the pocket and onto the frame on their side. */
function won(k, i) { points[turn] += T.WORTH[k]; const x = (i & 1 ? 1 : -1) * T.CORNER, y = (i & 2 ? 1 : -1) * T.CORNER, [sx, sy] = eye(x, y, 1); trays[turn].push({ k, x, y, z: 0, t: -0.32, from: [x, y, 0] }); knock = 1; scores(k, sx, sy); burst(sx, sy, k === 3 ? 34 : 14, (k === 3 ? 420 : 260) * U, k === 3 ? [0xffe28a, 0xffc21c, 0xff5a4a] : [0xffe9b0, 0xffffff, 0xffc21c], { life: 0.6, size: 2.6 * U, g: 500 * U, up: 90 * U }); }
/** The lights that fly to the plates at the top, and whether that was the end. */
function scores(k, x, y) {
  if (pilot || duo || decided) return; const me = turn === 0, rgb = me ? 0xffd24a : YOURS; if (job.coins) lv.got(0, x, y, rgb); else for (let i = 0; i < T.WORTH[k]; i++) lv.got(me ? 0 : 1, x, y, rgb, i * 0.09);
  if (me && ++chain > 1) lv.combo(x, y, chain);
  if (!job.coins) { if (me) lv.fill(points[0] / job.need); else while (lv.stars > 1 && points[1] >= job.need * (lv.stars === 3 ? 0.34 : 0.67)) lv.slip(); }
  if ((job.coins ? !L.some((b) => b.on && b.k) && !home.length : points[turn] >= job.need) && safe()) ends(turn);
}
/** Does the striker stay on the board until it lies still? Played through in the head, so that the last piece can be the win at once. */
function safe() { const M = T.copy(L).filter((b) => b.on), q = M.find((b) => !b.k); if (!q || foul) return false; for (let n = 0; n < 1200 && (q.vx || q.vy); n++) T.step(M, 1 / 300); return q.on; }
/** The level is decided. The robot's hand falls to pieces, or it wags its thumb. */
function ends(w) {
  if (decided || !lv.playing) return; decided = 1; if (job.coins) { if (w === 0) { lv.win(1.3); tell(any(["wah1", "wah2", "wah3", "wah4", "wah5"]), 0.3); } else lv.lose(0.7); return; }
  if (w === 0) { lv.win(1.9); buzz(90); if (H) { const c = H.point(3, [0, 0, 0.4]); H.burst(c, 620, 0, null); sfx.smash(0.9); arm.gone = 1; } tell(any(["c_jeet1", "c_jeet2"]), 0.4); }
  else { lv.lose(2.2); H?.pose("up", 300); sfx.servo(0.9, 1.2, 0.3); tell("c_haar1", 0.3); }
}
function rolls(dt) {
  fall += Math.min(dt, 0.05); while (fall >= STEP) { fall -= STEP; T.step(L, STEP, ear); } if (s.on && !foul) { trail.push(s.x, s.y); if (trail.length > 28) trail.splice(0, 2); }
  if (T.still(L) || t > 9) { if (!falls.length) settle(); }
}
/** Everything lies still: who goes on, what comes back, is it over? */
function settle() {
  if (turn === 0 && (foul || !gains.length)) chain = 0;
  L = L.filter((b) => b.on && b.k); const got = gains.length > 0, me = turn === 0 || duo, tray = trays[turn]; trail = [];
  if (pilot) { points = [0, 0]; if (++left > 2 || lot() < (duo ? 6 : 1)) { left = 0; deal(); } else { const n = left; next(0); left = n; } return; }
  if (decided) { phase = "end"; t = 0; return; } const alone = !duo && !!job.coins; if (alone && got && !foul && (gains.includes(3) || chain > 2)) { lv.back(1); if (chain > 2) sfx.glint(0.9); } else if (alone) lv.spend();
  if (foul && (alone ? got : tray.length)) { const c = tray.pop();          // in a level without the robot only this shot is lost, nothing that was pocketed before
     points[turn] -= T.WORTH[c.k]; if (!duo) { lv.back(turn, alone ? 1 : T.WORTH[c.k]); if (rival() && turn === 0) lv.fill(points[0] / job.need); } home.push({ k: c.k, x: c.x, y: c.y, z: c.z, t: -0.3, from: [c.x, c.y, 2.2], to: T.centre([...L, ...home.map((h) => ({ on: true, r: T.COIN, x: h.to[0], y: h.to[1] }))]) }); if (me) tell(any(["c_foul1", "c_foul2"]), 0.15); }
  else if (foul) { if (me) tell("c_foul1", 0.1); } else if (got && me) { if (gains.includes(3)) tell(any(["c_rani1", "c_rani2"]), 0.1); else { tell("n" + (alone ? tray.length : points[turn]), 0.1); if (gains.length > 1) tell(any(["wah1", "wah2", "wah3", "wah4", "wah5"]), 0.9); } }
  else if (!got && me && L.some((b) => b.hot && Math.hypot(Math.abs(b.x) - T.CORNER, Math.abs(b.y) - T.CORNER) < T.POCKET + 1.9) && Math.random() < 0.5) tell("c_paas", 0.05);
  s = { ...s, on: true }; if (foul) { s.x = 0; s.y = -LINE * 1.7; } phase = "after"; t = 0;
}
function afters() { if (t < 0.35 || home.length || trays.some((q) => q.some((c) => c.t < 0.5))) return; const same = gains.length > 0 && !foul;
  if (!duo) { phase = "end"; if (job.coins) { if (!lot()) return ends(0); if (!lv.goal[1]?.left) return ends(1); return next(0, same); } if (Math.max(...points) >= job.need || !lot()) return ends(points[0] >= points[1] ? 0 : 1); }
  else if (points[0] >= HALFWAY || points[1] >= HALFWAY || !lot()) return finish(); next(same ? turn : 1 - turn, same); }
/** Two people: somebody has more than half of the points. */
function finish() {
  const w = points[0] >= points[1] ? 0 : 1; phase = "end"; t = 0; hold = null; s = null; result = { w, r: trophy(String(points[w]), ...(w ? AZURE : GOLDEN)) }; sfx.hitBig(); burst(W / 2, HH * 0.42, 70, 760 * U, PARTY, { life: 1.8, size: 4.4 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 220 * U }); tell(w ? "c_jeet_b" : "c_jeet_a", 0.4);
}

/* ---------- the robot's turn ---------- */
const bell = () => { let q = 0; for (let i = 0; i < 6; i++) q += Math.random(); return (q - 3) * 1.41; };
function robots(dt) {
  const [skill, err] = skilled(); if (!plan) { brain ||= T.thinks(L, LINE, skill); const r = brain.next(); if (r.done) { plan = r.value || { x: 0, a: -PI / 2, v: 300 }; plan.step = 0; plan.t = 0; plan.from = s.x; const lead = points[1] - points[0]; plan.aim = plan.a + bell() * err * (1 + 0.5 * streak) * (lead > 4 ? 1.4 : lead < -6 ? 0.7 : 1); } return; }         // one idea in every picture: two of them took a slow phone as long as the whole rest
  plan.t += dt; const p = plan;
  if (p.step === 0) { if (t < 0.75) { p.t = 0; return; } const long = 0.25 + Math.abs(p.x - p.from) / 60; s.x = mix(p.from, p.x, ease(p.t / long)); if (p.t > long) { p.step = 1; p.t = 0; sfx.servo(0.35, 1.3, 0.12); } }
  else if (p.step === 1) { if (p.t > 0.62) { p.step = 2; p.t = 0; H?.wants(GONE, 5200); sfx.servo(0.5, 1.7, 0.05); } }
  else if (p.t > 0.035) shoot(p.aim, p.v);
}
/** The robot's hand: beside the board it drums its fingers, in its turn the tip of its first finger is right behind the striker. */
function reaches(dt) {
  if (!H) return; if (arm.gone) { H.move(dt); return; } const act = phase === "robot" || (phase === "roll" && turn === 1 && !duo && t < 0.28), show = rival() && !(phase === "set" && t < 0.5);
  if (act && s) { if (!plan || plan.step < 2) H.wants(READY, 420); const a = plan ? plan.a : -PI / 2, k = plan ? (plan.step ? 1 : 0) : 0, q = phase === "robot" ? [s.x, s.y] : [plan ? plan.x : 0, LINE], [x, y] = eye(q[0], q[1], 0.8); arm.tx = x; arm.ty = y; arm.to = (a + PI / 2) * k * 0.95; }
  else if (phase !== "end") { const p = POSES.relax.map((f) => f.slice()), on = (time % 3.4) < 1.5 ? 1 : 0.1; for (let f = 0; f < 4; f++) { const h = Math.max(0, Math.sin(time * 11 - f * 0.95)); p[f][0] += 18 * h * on - 6; p[f][1] -= 9 * h * on; } H.wants(p, 420); const [x, y] = eye(13, HALF - 1, 2.4); arm.tx = x; arm.ty = y + (show ? 0 : -300 * U) + Math.sin(time * 1.2) * 2 * U; arm.to = 0.1; }
  else if (!rival()) arm.ty = -300 * U; else { const [x, y] = eye(-17, 0, 2); arm.tx = x + 24 * U * Math.max(0, Math.sin((t - 0.7) * 7)) * (t > 0.7 && t < 2.5 ? 1 : 0); arm.ty = y + 26 * U; arm.to = -PI / 2; if (t > 4) arm.tx = W * 1.9; }
  const g = Math.min(1, dt * (act ? 11 : 6)); arm.x += (arm.tx - arm.x) * g; arm.y += (arm.ty - arm.y) * g; arm.lean += ((arm.to || 0) - arm.lean) * Math.min(1, dt * 9);
  Object.assign(H.at, { x: 0, y: 0, z: 0, yaw: 0.1, tip: 0.5, lean: arm.lean, bend: 0.12, side: 0, roll: 0 }); H.move(dt);
  const f = H.spot[5], l = H.m.long, d = rotate(H.spot[3].Q, [0.02, 0, (l[0] + l[1] + l[2] * 0.75) * f.s]); H.at.x = arm.x - f.x - d[0]; H.at.y = arm.y - f.y + d[1]; H.move(0);                     // where the tip would be if the finger were straight
}

/* ---------- who is there ---------- */
function players(dt) {
  if (ptr.on) { here += dt; away = 0; } else { away += dt; if (away > 0.7) here = 0; }
  if (pilot && here > 0.12) { pilot = false; hush(); later = []; left = 0; deal(); } else if (!pilot && !ptr.on && !shots && away > (knows() ? 6 : 1.2) && phase === "mine" && !hold && (duo || lv.ready)) { pilot = true; left = 0; next(0); }
  if (phase === "mine" && !hold && !pilot) idle += dt; else if (hold) idle = 0;
}
/** The hand that shows how: it takes the striker, slides it, pulls it back and lets go. It knows a good shot, and shows one to somebody who waits for long, too. */
function shows(dt) {
  const help = !pilot && phase === "mine" && !hold && idle > (shots ? 9 : 5), on = ((pilot && phase === "mine") || help) && thinks(); fake.a += ((on ? 1 : 0) - fake.a) * Math.min(1, dt * 6); if (!on) { fake.pull = null; if (!pilot) fake.t = 0; if (phase === "roll") { fake.gy += 40 * U * dt; } fake.grab = false; return; }
  if (!fake.t) fake.from = s.x; fake.t += dt; const q = help ? fake.t % 3.4 : fake.t, e = help && fake.t > 3.4 ? 1 : ease((q - 0.75) / 0.5), d = ease((q - 1.35) / 0.8), come = 1 - ease(q / 0.55), px = fake.gx, py = fake.gy, c = Math.cos(idea.a), n = Math.sin(idea.a), a = eye(fake.from, -LINE), b = eye(idea.x, -LINE), o = eye(idea.x - 8 * c, -LINE - 8 * n), l = Math.hypot(o[0] - b[0], o[1] - b[1]) || 1, far = (6 + REST) * U + idea.pow * Math.min(FULL * U, HH - b[1] - (REST + 56) * U);
  fake.gx = mix(a[0], b[0], e) + ((o[0] - b[0]) / l) * far * d + come * 70 * U; fake.gy = b[1] + 6 * U * (1 - d) + ((o[1] - b[1]) / l) * far * d + come * 110 * U; fake.vx = (fake.gx - px) / Math.max(dt, 0.001); fake.vy = (fake.gy - py) / Math.max(dt, 0.001); const g = fake.grab; fake.grab = q > 0.62 && q < 2.65; fake.down = fake.grab && !g; if (help && q > 2.9) fake.a *= 0.86;
  if (help && fake.grab) { s.x = mix(fake.from, idea.x, e); fake.pull = { lost: 0, place: d <= 0, pow: idea.pow * d, ang: idea.a }; } else fake.pull = null;
}
/** One idea in every picture, until the best shot is found. */
function thinks() {
  if (idea) return true; muse ||= T.thinks(L.map((b) => ({ ...b, y: -b.y })), LINE, 1); const r = muse.next(); if (!r.done) return false; const w = r.value || { x: 0, a: -PI / 2, v: 330 }; muse = null; idea = { x: w.x, a: -w.a, v: w.v, pow: clamp((Math.max(0, w.v - 115) / 420) ** (1 / 1.3), 0.12, 1) }; return true;
}

/* ---------- one frame ---------- */
export function frame(now, real) {
  begin(now); pic = mirror(now, real, true); if (!alive || !P || !G) { under(() => { room(0.3, []); behind(); }); end(); return; } const dt = lv.paused ? 0 : Math.min(real, 0.05); outline(worn, now, real); layout(); if (phase === "set" && lv.up <= 0) t = Math.min(t, 0.05); time += dt; t += dt; players(dt); shows(dt); if (glide) glide.t += dt;
  if (phase === "set") { const n = Math.floor((t - 0.25) / 0.032); if (n > hop && hop < 19) { hop = Math.min(19, n); sfx.tick(0.3); } if (t > 1.15) next(0); }
  else if (phase === "mine") takes(pilot ? fake : lag, dt); else if (phase === "robot") robots(dt); else if (phase === "roll") rolls(dt); else if (phase === "after") afters(); else if (phase === "end" && result && t > 4.6) deal();
  if (phase === "roll") for (const b of L) if (b.k && (b.vx || b.vy)) b.hot = true; if (phase === "mine" || phase === "robot") for (const b of L) b.hot = false;
  reaches(dt); moves(dt); moveParts(dt); knock = Math.max(0, knock - dt * 1.8); for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); say(l[1]); }
  picture(now, dt, Math.min(real, 0.05));
}
/** Where piece i of n lies on the frame of a side. The robot's begin on the left, because its hand rests on the right. */
function shelf(p, i, n) { const gap = Math.min(4, 54 / Math.max(1, n - 1)); return [p && !duo ? i * gap - 27 : (i - (n - 1) / 2) * gap, (p ? 1 : -1) * (HALF + 2.3), 2.15]; }
function moves(dt) {
  for (const f of falls) f.t += dt; falls = falls.filter((f) => f.t < 0.24);
  trays.forEach((q, p) => q.forEach((c, i) => { c.t += dt; const to = shelf(p, i, q.length), e = c.t / 0.55; if (e < 0) return; if (e < 1) { const k = ease(e); c.x = mix(c.from[0], to[0], k); c.y = mix(c.from[1], to[1], k); c.z = mix(0, to[2], k) + Math.sin(k * PI) * 13; } else { if (!c.down) { c.down = true; sfx.tick(0.4); } const k = Math.min(1, dt * 10); c.x += (to[0] - c.x) * k; c.y += (to[1] - c.y) * k; c.z = to[2]; } }));
  for (const h of [...home]) { h.t += dt; const e = ease(h.t / 0.6); h.x = mix(h.from[0], h.to[0], e); h.y = mix(h.from[1], h.to[1], e); h.z = mix(h.from[2], 0, e) + Math.sin(e * PI) * 15; if (h.t > 0.6) { home.splice(home.indexOf(h), 1); L.push(T.piece(h.k, h.to[0], h.to[1])); sfx.tick(0.6); } }
}

/* ---------- the picture ---------- */
const grey = (v) => { const c = Math.round(255 * clamp(v, 0, 1)); return (c << 16) | (c << 8) | c; };
function disc(k, x, y, z = 0, a = 1, dark = 1, size = 1) { const r = G[SKIN[k]], [X, Y, q] = eye(x, y, z + (k ? 0.45 : 0.5)), w = 2 * (k ? T.COIN : T.STRIKER) * q * size; draw(r, X, Y, w, (w * r.h) / r.w, 0, a, grey(dark)); }
function shadow(k, x, y, z = 0, on = 0, a = 1) { const h = z - on, [X, Y, q] = eye(x + 0.5 + h * 0.6, y - 0.3 - h * 0.35, on), w = 2.26 * (k ? T.COIN : T.STRIKER) * q * (1 + h * 0.03); draw(G.chhaya, X, Y, w, (w * G.chhaya.h) / G.chhaya.w, 0, (0.55 * a) / (1 + h * 0.16)); }
/** A line on the board, bright with a dark rim. */
function ray(x0, y0, x1, y1, w, a, rgb) { const p = eye(x0, y0), q = eye(x1, y1); cord(p[0], p[1], q[0], q[1], w + 2.4 * U, a * 0.32, 0); cord(p[0], p[1], q[0], q[1], w, a, rgb); }
function guide(a, rgb, k = 1) {
  const R = T.trace(L, s.x, s.y, a), p = R.path; for (let i = 1; i < p.length; i++) { let [x0, y0] = p[i - 1]; const [x1, y1] = p[i]; if (i === 1) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, q = Math.min(1, (T.STRIKER + 0.4) / l); x0 += (x1 - x0) * q; y0 += (y1 - y0) * q; } ray(x0, y0, x1, y1, 2 * U, 0.95 * k, rgb); }
  if (!R.hit) return; const [X, Y, q] = eye(R.x, R.y), w = 2.36 * T.STRIKER * q; draw(G.chakra, X, Y, w * 1.04, (w * 1.04 * G.chakra.h) / G.chakra.w, 0, 0.3 * k, 0); draw(G.chakra, X, Y, w, (w * G.chakra.h) / G.chakra.w, 0, 0.95 * k, rgb);
  // the way of the piece that is hit; if it goes into a pocket, all the way and golden
  const c = R.hit; let far = 6 + 9 * R.power, into = -1; for (let i = 0; i < 4; i++) { const ex = (i & 1 ? 1 : -1) * T.CORNER - c.x, ey = (i & 2 ? 1 : -1) * T.CORNER - c.y, al = ex * R.nx + ey * R.ny, off = Math.abs(ex * R.ny - ey * R.nx); if (al > 0 && off < T.POCKET * 0.8) { const w2 = T.trace(L.filter((b) => b !== c), c.x, c.y, Math.atan2(R.ny, R.nx), 0); if (!w2.hit || Math.hypot(w2.x - c.x, w2.y - c.y) > al - 1) { into = i; far = al; } } }
  ray(c.x + R.nx * (T.COIN + 0.2), c.y + R.ny * (T.COIN + 0.2), c.x + R.nx * far, c.y + R.ny * far, 2.4 * U, 0.95 * k, into >= 0 ? 0xffd21c : 0xffffff); if (into >= 0) { const [x, y, z] = eye((into & 1 ? 1 : -1) * T.CORNER, (into & 2 ? 1 : -1) * T.CORNER), w3 = T.POCKET * 2.5 * z * (1 + 0.05 * Math.sin(time * 9)); draw(G.chakra, x, y, w3, (w3 * G.chakra.h) / G.chakra.w, 0, 0.95 * k, 0xffd21c); }
}
function handTop() { let y = HH; for (const i of [4, 8, 12, 16, 20]) y = Math.min(y, lag.pts[i][1]); return y; }
/** The camera's picture, a moment late: then the hand in it is exactly where it is known to be, and nothing slips. */
const behind = () => { if (pic) draw(pic, stage.W / 2, stage.H / 2, stage.W, stage.H); };
function picture(now, dt, real) {
  const w = seat.w, h = w * seat.tall, cx = W / 2, bottom = seat.y + h; shade(cx, seat.y + h * 0.54, w * 0.64, h * 0.68, 0.55); draw(P, cx, seat.y + h / 2, w, h);
  const act = hold && !hold.place && hold.pow > 0.02, far = phase === "robot" && plan?.step >= 1; if (act) guide(hold.ang, 0xffffff, clamp(hold.pow * 6, 0, 1)); if (far) guide(plan.a, 0xffffff, 0.55 * ease(plan.t / 0.2)); if (!hold && fake.pull?.pow > 0.02 && s && phase === "mine") guide(fake.pull.ang, 0xffffff, 0.8 * fake.a * clamp(fake.pull.pow * 6, 0, 1));
  // the striker's trace, then all shadows, then all pieces from far to near
  for (let i = 2; i < trail.length; i += 2) { const p = eye(trail[i - 2], trail[i - 1], 0.3), q = eye(trail[i], trail[i + 1], 0.3), k = i / trail.length; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5 * U) cord(p[0], p[1], q[0], q[1], 13 * U * k, 0.3 * k * k, 0xffffff); }
  const set = phase === "set", all = []; L.forEach((b, i) => { if (!b.on) return; if (set) { const e = (t - 0.12 - i * 0.032) / 0.3; if (e <= 0) return; const z = (1 - Math.min(1, e)) ** 2 * 26; all.push([b.k, b.x, b.y, z, Math.min(1, e * 2.5)]); } else all.push([b.k, b.x, b.y, 0, 1]); });
  if (s && phase !== "roll" && !(phase === "after" && foul)) { const e = glide ? ease(glide.t / 0.34) : 1, f = glide?.from, x = e < 1 ? mix(f[0], s.x, e) : s.x, y = e < 1 ? mix(f[1], s.y, e) : s.y, z = e < 1 ? mix(f[2], 0, e) + Math.sin(e * PI) * 4 : 0; all.push([0, x, y, hold ? 0.25 : z, 1]); }
  for (const c of home) all.push([c.k, c.x, c.y, c.z, 1]); for (const c of trays[1]) if (c.t >= 0) all.push([c.k, c.x, c.y, c.z, 1, c.t < 0.5 ? 0 : 2.15]); all.sort((p, q) => q[2] - p[2]); for (const [k, x, y, z, a, on = 0] of all) shadow(k, x, y, z, on, a);
  if (phase === "mine" && s && !hold && glide?.t > 0.4) { const [x, y, q] = eye(s.x, s.y), k = 0.5 + 0.5 * Math.sin(time * 5), r = T.STRIKER * q * (2.7 + 0.5 * k); draw(G.chakra, x, y, r * 1.05, (r * 1.05 * G.chakra.h) / G.chakra.w, 0, 0.3, 0); draw(G.chakra, x, y, r, (r * G.chakra.h) / G.chakra.w, 0, 0.95 - 0.35 * k, turn ? YOURS : MINE); }
  for (const f of falls) { const k = f.t / 0.24, x = (f.hole & 1 ? 1 : -1) * T.CORNER, y = (f.hole & 2 ? 1 : -1) * T.CORNER; disc(f.k, mix(f.x, x, k), mix(f.y, y, k), -5 * k * k, 1 - ease((k - 0.6) / 0.4), 1 - 0.85 * k, 1 - 0.14 * k); }
  for (const [k, x, y, z, a] of all) disc(k, x, y, z, a); draw(edge, cx, seat.y + (h * (739 + 39)) / 817, w, (h * 78) / 817);                        // the near side of the frame hides what lies behind it
  for (const c of trays[0]) if (c.t >= 0) { shadow(c.k, c.x, c.y, c.z, c.t < 0.5 ? 0 : 2.15, 0.8); } for (const c of trays[0]) if (c.t >= 0) disc(c.k, c.x, c.y, c.z);
  if (H && !(!rival() && arm.y < -100 * U)) { const p = H.point(3, [0, 0, 0.3]); if (!arm.gone && p[1] > -40 * U) shade(p[0] + 16 * U, p[1] + 34 * U, 74 * U, 62 * U, 0.34); if (!H.apart || H.flying) models(H.list([]), now); }
  const help = lag.on && !pilot && fake.a > 0.02; drawParts(); if (help) demoHand(fake.gx, fake.gy, fake.grab, 0.8 * fake.a); if (lag.on && !pilot && (help || handTop() < bottom + 24 * U)) cutHand(); under(() => { room(0.42, [[lag.on ? lag.cx : cx, lag.on ? lag.cy : HH * 0.74, 210 * U, 0xfff0da, 0.8], [cx, seat.y, 260 * U, 0xcfe2ff, 0.35]]); behind(); });
  if (s && phase === "mine" && !pilot && (resting || hold?.still > 0.1)) { const [x, y] = eye(s.x, s.y); filling(x, y, 34 * U, resting || (hold.still - 0.1) / 0.65, 6 * U); } if (hold && s) band(pilot ? fake : lag); else if (fake.pull && s && phase === "mine") band(fake, fake.pull, 0.8 * fake.a); counts(bottom); if (!help && fake.a > 0.02) demoHand(fake.gx, fake.gy, fake.grab, (pilot ? 0.96 : 0.8) * fake.a); if (result) prize(); lv.frame(real); end();
}
/** The rubber between the fingers and the striker: the further, the hotter. */
function band(p, h = hold, a = 1) {
  if (h.lost > 0.2) return; const [x, y, q] = eye(s.x, s.y, 0.5), k = h.place ? 0 : h.pow, rgb = k < 0.5 ? blend(0xffffff, 0xffd21c, k * 2) : blend(0xffd21c, 0xff3b1c, k * 2 - 1), dx = p.gx - x, dy = p.gy - y, d = Math.hypot(dx, dy) || 1, r = T.STRIKER * q, nx = (-dy / d) * r * 0.92, ny = (dx / d) * r * 0.8;
  const thin = 1 - 0.3 * k; for (const e of [1, -1]) { cord(x + nx * e, y + ny * e, p.gx, p.gy, 5 * U * thin, 0.4 * a, 0x100800); cord(x + nx * e, y + ny * e, p.gx, p.gy, 3.3 * U * thin, a, blend(rgb, 0, 0.22)); cord(x + nx * e - 0.5 * U, y + ny * e, p.gx - 0.5 * U, p.gy, 1.3 * U * thin, 0.9 * a, blend(rgb, 0xffffff, 0.45)); } glow(p.gx, p.gy, (14 + 16 * k) * U, rgb, 0.7 * a); glow(x, y, r * (1.5 + k), rgb, 0.35 * k * a);
}
const blend = (a, b, t) => { let o = 0; for (const h of [16, 8, 0]) o |= Math.round(mix((a >> h) & 255, (b >> h) & 255, clamp(t, 0, 1))) << h; return o; };
/** The points: the player's below the board, the other one's above it. The one whose turn it is stands out. */
function counts(bottom) {
  if (pilot || result || !duo) return; const big = (p) => (turn === p && phase !== "set" ? 1 : 0.8) * (1 + (turn === p ? 0.45 * knock * knock : 0)), y0 = bottom + 38 * U, y1 = seat.y - 24 * U; if (points[0] || shots) number(points[0], 46 * U, y0, 60 * U * big(0), turn === 0 ? 1 : 0.75, 0, MINE); if (points[1] || shots) number(points[1], W - 46 * U, y1, 60 * U * big(1), turn === 1 ? 1 : 0.75, 0, YOURS);
}
function prize() { const r = result, e = over(t / 0.45), a = clamp((4.5 - t) / 0.35, 0, 1), h = Math.min(HH * 0.27, W * 0.6) * e, w = (h * r.r.w) / r.r.h, y = HH * 0.42; glow(W / 2, y, h * 0.95, r.w ? 0x4aa8ff : 0xffb52e, 0.4 * a); crownAt(W / 2, y - h * 0.56, h * 0.52, 0, a); draw(r.r, W / 2, y, w, h, 0, a); }

/* ---------- opening and closing ---------- */
const ONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.8"/><path d="M4.8 20c.4-4.2 3.2-6.4 7.2-6.4s6.8 2.2 7.2 6.4"/></svg>', TWO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8.2" r="3.4"/><path d="M1.8 19.6c.3-3.7 2.7-5.8 6.2-5.8s5.9 2.1 6.2 5.8"/><path d="M15.2 4.9a3.4 3.4 0 0 1 .6 6.7M17.3 14c2.8.5 4.6 2.5 4.9 5.6"/></svg>';
function against(two) { if (duo === two) return; hush(); later = []; pilot = false; here = 0; sfx.snap(); duo = two; box.firstChild.innerHTML = two ? ONE : TWO; if (two) { lv.rest(true); deal(); } else lv.rest(false); }
export async function open() { ptr.keep = true;
  alive = true; time = 0; duo = false; later = []; pilot = false; here = 0; away = 9; idle = 0; hold = null; s = null; Object.assign(arm, { x: stage.W * 0.6, y: -300, lean: 0, gone: 0 });
  box = el("div.sets"); el("button.round", { label: "Do log", html: TWO, point: true, air: () => against(!duo) }, box);
  openMirror(false, true); openScore(); loadDemo(); for (const v of ["carrom", "gino", "wah"]) loadVoice(v); const [a, b, c, n] = await Promise.all([load("khel/carrom.webp"), sheet("khel/goti"), loadHand(), json("hand/naap.json"), openEdge()]); if (!alive) { drop(a); drop(b.all); c.drop(); return; } openOutline(n, false); P = a; G = b; H = c; edge = cut(P, 0, 739, 1000, 78); face = robotFace(); layout(); await lv.open();
}
export function resize() { layout(); lv.resize(); }
export function close() { alive = false; lv.close(); pic = null; closeMirror(); closeOutline(); hush(); H?.drop(); closeModels(); drop(P); drop(G?.all); drop(face); drop(result?.r); P = G = H = face = result = job = null; box = null; closeScore(); dropDemo(); clearParts(); }
export const debug = () => ({ ready: !!(P && G && H), phase, turn, duo, pilot, t: +t.toFixed(2), points: [...points], left: lot(), trays: trays.map((q) => q.length), s: s && { x: +s.x.toFixed(2), y: +s.y.toFixed(2), at: eye(s.x, s.y).map((v) => Math.round(v)) }, last, hold: hold && { place: hold.place, raw: +((hold.raw * 180) / PI).toFixed(1), pow: +hold.pow.toFixed(2), ang: +hold.ang.toFixed(3) }, robot: job?.robot ?? null, need: job?.need ?? null, shots, help: +fake.a.toFixed(2), base: Math.round(foot()), late: late(), lv: lv.debug() });
/** For the tests: lay the pieces as wanted, shoot, and look at everything. */
export const test = { get L() { return L; }, set(list) { L = list.map((q) => T.piece(...q)); }, aim: (x) => { s.x = x; }, shoot: (a, v) => shoot(a, v), next, deal, points: (a, b) => { points = [a, b]; }, against, T, lv, job: () => job, skilled, plan: () => plan, hold: () => hold, still(f) { alive = !f; }, H: () => H };

// Matka: a potter's wheel turns, and wet clay takes the shape a fingertip gives it. The finger lies at the side of the clay and leads the wall along the shining line, in or out,
// low or high; what is right turns to gold and stays. Then a finger on the turning pot paints rings, leaves and flowers all the way round. The fire hardens it, and every pot
// does something of its own: tea steams, coins fall into the money box, flowers come. It moves to the front of the table, where the last five are kept.
// Levels (mitti.js), or making whatever one likes, with a brush and a fire of one's own. The things on the table are drawn by engine/lathe.js.
import { stage, canvas, begin, end, room, draw, drop, glow, under, region, paint, cord, pic as pics } from "../engine/gl.js";
import { quality } from "../engine/quality.js";
import { models, closeModels, dropKept } from "../engine/model.js";
import { turning, outlineOf, plateOf, discOf, leaning, inRoom, onScreen, turnedThings, openLathe, closeLathe, patternOn, STONE, WOOD, GOLD, FILL, GLASS } from "../engine/lathe.js";
import { openScore, closeScore } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { ptr } from "../engine/pointer.js";
import { openMirror, closeMirror, mirror, worn, lag, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline } from "../engine/outline.js";
import { openEdge, cutHand } from "../engine/edge.js";
import { burst, part, moveParts, drawParts, clearParts, SPARK, DROP, DUST } from "../engine/parts.js";
import { puff, moveSmoke, drawSmoke, clearSmoke, readySmoke, dropSmoke } from "../engine/smoke.js";
import { json, bitmap } from "../engine/assets.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { el, ui } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { N, POTS, IDS, DYES, ROWS, curve, at, plan, lump, press, begun, settle, open_, dressed, rowAt, packed, unpacked } from "./mitti.js";

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), over = (t, k = 1.4) => { t = clamp(t, 0, 1) - 1; return 1 + (k + 1) * t * t * t + k * t * t; };
const KEY = "shahzad.matka", KNOWS = "shahzad.knows.matka", TIP = 0.30, COS = Math.cos(TIP), FAST = 2 * PI * 1.15, KEEP = 5, GOLDEN = 0xffc93c, LINE = 0xbfe6ff, MUD = [0x9a6a48, 0x7c5238, 0xb58460];
const NEAR = 0.24, FAR = 0.42, FLIGHT = 0.75, BURN = 1.35, COOL = 0.75;          // so near to the wall the clay is taken, so far away it is lost (1 = 200 px); seconds to the table's front, in the fire, until it is cool
let shownHow = false;                                       // somebody has been shown already how it goes (js/kaise.js)
let alive = false, ready = false, pic = null, box = null, W = 0, H = 0, U = 1, S = 200, X = 0, Y = 0, Q = null, time = 0, t = 0, phase = "wait", turn = 0, spin = FAST, shake = 0, later = [], icons = {}, shape = "";
let job = null, which = 0, pot = null, clay = null, bands = [], hold = null, wait = 0, brush = null, idle = 0, last = -1, rung = 0, wet = 1, fire = null, shelf = [], flier = null, flowers = [], fill = 0, coins = [], lid = 9, puffT = 0, spot = 0;
let free = false, mode = "shape", tool = 0, made = 0, away = 9, here = 0, pilot = false, met = false, told = {}, side = 1, showLine = 1;
const P = {}, fake = { a: 0, x: 0, y: 0, y0: 0, dir: 1 }, base = { x: 0, y: 0, z: 0, size: 1, Q: null }, shown = { r: new Float32Array(N), h: 1, up: 0, wall: 0.06, closed: false };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ shelf: shelf.map((s) => s.k), free, tool, made })); } catch {} }, tell = (id, delay = 0) => later.push([delay, () => say(id)]), after = (s, f) => later.push([s, f]);
const place = (x, y, z, k = 1) => { const q = inRoom(base, x, y, z); return { x: q[0], y: q[1], z: q[2], size: S * k, Q }; };

function layout() {
  W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); S = 200 * U; X = W / 2; Y = H * 0.625; Object.assign(base, { x: X, y: Y, z: 0, size: S, Q }); const key = W + "x" + H; if (key !== shape) { shape = key; trace(); }
}
/** The line that is to be followed, as places on the screen: left and right. */
let track = [[], []]; function trace() { track = [[], []]; if (!clay?.T) return; if (P.ghost) outlineOf(P.ghost, clay.T, clay.h, { wall: 0.03, closed: !!pot.closed }); for (let i = 0; i < N; i++) for (const s of [0, 1]) track[s].push(onScreen(base, (s ? 1 : -1) * clay.T[i], (i / (N - 1)) * clay.h, 0)); }
/** Where a place of the screen lies on the wheel: how high above it, and how far beside its middle. */
function onWheel(px, py) { let h = (Y - py) / (S * COS), q; for (let i = 0; i < 3; i++) { q = onScreen(base, 0, h, 0); h += (q[1] - py) / (S * COS * q[2]); } q = onScreen(base, 0, h, 0); return { y: h, x: (px - q[0]) / (S * q[2]) }; }

/** Where a place of the screen lies on the front of the pot, where a brush would touch it. */
function onPot(px, py) { const f = onWheel(px, py); for (let i = 0; i < 6; i++) { const r = at(clay.r, f.y / clay.h), q = onScreen(base, f.x, f.y, Math.sqrt(Math.max(0, r * r - f.x * f.x))); f.y += ((q[1] - py) / (S * COS * q[2])) * 0.8; f.x = (px - base.x) / (S * q[2]); } return f; }

/* ---------- a level ---------- */
const lv = levels("matka", { name: "Matka", begin: setUp, quiet: true, left: 66, over: flop });
function setUp(n) {
  layout(); job = plan(n); which = 0; quiet(); lv.time(job.seconds); const rows = job.pots.reduce((a, p) => a + dressed(p.r, p.h, p.dress, p.dye, p.rows).length, 0);
  drop(icons.pot); icons.pot = potIcon(job.pots[0]); lv.goals([{ n: job.pots.length, icon: icon("pot") }, ...(rows ? [{ n: rows, icon: icon("brush") }] : [])]); fresh();
}
const quiet = () => { later = []; hush(); }, icon = (n) => (x, y, z) => { const r = icons[n]; if (r) draw(r, x, y, z * 1.14, (z * 1.14 * r.h) / r.w); };
/** A new lump of clay falls on the wheel. What was finished before goes to the front of the table. */
function fresh() {
  if (pot?.done && !pilot) toShelf(); pot = free ? { id: "", h: 1.02, r: curve([0.36, 0.36]), from: 0.36, dye: made % DYES.length, rows: 0, closed: false } : job.pots[which]; clay = lump(pot, free); bands = []; hold = brush = null; wait = idle = rung = 0; fire = null; wet = 1; fill = 0; coins = []; lid = 9; flowers = []; last = -1; shake = 0; spin = FAST; showLine = 1;
  if (!free) bands = dressed(pot.r, pot.h, pot.dress, pot.dye, pot.rows).map((b) => ({ ...b, done: 0, from: 0 })); phase = "lump"; t = 0; trace(); fake.a = 0; lv.hold = !free; after(0.36, () => { sfx.splat(0.8); sfx.thud(0.5); buzz(20); shake = 0.02; splash(9); });
}
function splash(m) { const q = onScreen(base, 0, 0.1, 0.3); for (let i = 0; i < m; i++) { const a = -PI / 2 + (Math.random() - 0.5) * 2.6, v = (160 + Math.random() * 260) * U; part(q[0] + (Math.random() - 0.5) * 120 * U, q[1], Math.cos(a) * v, Math.sin(a) * v, 0.5, (1.6 + Math.random() * 2) * U, MUD[i % 3], DROP, 900 * U, 0.8); } }
/** The time is up: the clay sinks into itself. */
function flop() { if (phase === "flop") return; phase = "flop"; t = 0; hold = brush = null; sfx.splat(1); sfx.slurp(); buzz(80); splash(16); lv.lose(1.2); }

/* ---------- the hand ---------- */
/** Who plays: the player's hand, or nobody. Then a drawn hand shows it, and what it made doesn't count. */
function players(dt) {
  if (lag.on) { here += dt; away = 0; } else { away += dt; if (away > 0.4) here = 0; }
  if (pilot && here > 0.15) { pilot = false; met = true; if (phase !== "lump" || t > 0.5) fresh(); }
  if (!pilot && !met && away > (shownHow ? 5 : 1.6) && lv.ready && !free && phase === "shape") { pilot = true; fake.y = 0; fake.dir = 1; }
  if (!pilot && !met && lag.on && here > 0.5) met = true;
}
/** Where the finger is and what it does there. Everything it needs is one fingertip, whatever the rest of the hand does. */
function fingers(dt) {
  const on = pilot ? fake.a > 0.9 : lag.on && !ui.busy, x = pilot ? fake.x : lag.pts[8][0], y = pilot ? fake.y0 : lag.pts[8][1], paints = phase === "paint" || (phase === "free" && mode === "paint");
  const before = clay.n; if (!on || (phase !== "shape" && phase !== "paint" && phase !== "free")) { hold = brush = null; wait = 0; } else if (paints) { hold = null; painting(onPot(x, y), dt); } else { brush = null; shaping(onWheel(x, y), dt); }
  idle = hold && clay.n > before ? 0 : brush ? 0 : idle + dt;
}
function shaping(f, dt) {
  const y = f.y / clay.h, r = at(clay.r, y), d = Math.abs(f.x) - r, fits = y > -0.04 && f.y < clay.h + (free ? 0.3 : 0.08);
  if (!hold) { wait = fits && Math.abs(d) < NEAR ? wait + dt : 0; if (wait > 0.09) { hold = { y, x: f.x, t: 0, moved: 0, wide: 0 }; sfx.splat(0.22); side = f.x < 0 ? -1 : 1; } if (free) squash(f, dt); return; }
  if (!fits || Math.abs(d) > FAR || f.x * side < 0) { hold = null; wait = 0; return; } const h = hold, v = Math.hypot((f.x - h.x) * 1, (f.y - h.y * clay.h)) / Math.max(dt, 0.008); h.t += dt; h.x = f.x;
  // the finger's way since the last picture: a slow phone sees it only at a few places
  const steps = clamp(Math.ceil((Math.abs(y - h.y) * clay.h) / 0.045), 1, 12), y0 = h.y; let m = 0; const o = free ? { help: 0, soft: 1.5 } : { help: Math.max(job.help, pilot ? 0.2 : 0), soft: job.soft }; for (let i = 1; i <= steps; i++) { const q = mix(y0, y, i / steps); m += Math.abs(press(clay, q, Math.abs(f.x), dt / steps, o)); const c = settle(clay, job && !free ? job.tol : 0.03, dt / steps, q); if (c) locked(c, q); }
  h.y = y; h.moved += m; shake = Math.min(0.035, shake + (v > 2.6 ? 0.05 * dt : 0) + m * 0.05); if (free) { if (h.moved > 0.02) remake(); if (f.y > clay.h * 0.985) grow(f.y + 0.02, dt); }
  if (h.moved > 0.05) { h.moved = 0; const q = onScreen(base, f.x, f.y, 0); for (let i = 0; i < 2; i++) part(q[0], q[1], side * (30 + Math.random() * 150) * U, (Math.random() - 0.7) * 160 * U, 0.45, (1.2 + Math.random() * 1.6) * U, MUD[i], DROP, 800 * U, 1); if (Math.random() < 0.35) sfx.drip(Math.random() * 0.4); }
}
/** Making freely: a finger that goes up at the rim pulls the clay with it, one that comes from above presses it down. What it gains in height it loses in width. */
function grow(to, dt) { const h = clamp(clay.h + clamp(to - clay.h, -0.8 * dt, 0.8 * dt), 0.42, 1.6), k = Math.sqrt(clay.h / h); if (Math.abs(h - clay.h) < 1e-4) return; for (let i = 0; i < N; i++) clay.r[i] = clamp(clay.r[i] * k, 0.09, 0.66); clay.h = h; shake = Math.min(0.03, shake + 0.04 * dt); remake(); }
function squash(f, dt) { const d = f.y - clay.h; if (Math.abs(f.x) < at(clay.r, 1) * 0.8 && d > -0.3 && d < 0.02) grow(f.y, dt); }
const remake = () => { for (const b of bands) Object.assign(b, rowAt(clay.r, clay.h, b.y, [b.kind, b.high, b.kind ? ROWS[b.kind - 1][2] : 1], b.c)); };
/** Parts of the line are right now: they shine, and there is a sound that gets higher. */
function locked(c, y) {
  rung += c; if (rung >= 3) { rung = 0; sfx.ting((clay.n / N) * 3.4); buzz(8); } const [px, py] = onScreen(base, side * at(clay.r, y), y * clay.h, 0); burst(px, py, 2 + c, 130 * U, [0xffe9a8, GOLDEN], { life: 0.4, size: 1.7 * U, g: 60 * U });
  if (clay.n >= N - 1) shaped();
}
function shaped() {
  clay.done.fill(1); clay.n = N; hold = null; knows(1); sfx.jewel(); buzz(45); const [x, y] = onScreen(base, 0, clay.h * 0.5, 0); for (const s of [0, 1]) for (let i = 0; i < N; i += 3) { const q = track[s][i]; burst(q[0], q[1], 3, 240 * U, [0xfff4c8, GOLDEN], { life: 0.6, size: 2.2 * U, g: 200 * U }); } glow(x, y, 200 * U, 0xffd98a, 0.5);
  t = 0; if (bands.length) { phase = "paint"; if (!told.rang && !pilot) { told.rang = true; tell("mt_rang", 0.35); } } else phase = "dry"; if (!pilot) lv.got(0, x, y, GOLDEN, 0);
}
const knows = (k) => { if (k && !pilot) try { localStorage.setItem(KNOWS, "1"); } catch {} return localStorage.getItem(KNOWS); };
/** A finger on the turning pot: the row at that height runs once round it. */
function painting(f, dt) {
  const r = at(clay.r, f.y / clay.h), inside = f.y > -0.02 && f.y < clay.h + 0.02 && Math.abs(f.x) < r + 0.14; if (!inside) { brush = null; return; }
  if (!brush || (brush.done >= 1 && phase === "paint") || Math.abs(f.y - brush.y) > brush.high / 2 + 0.05) {
    const old = brush; brush = null;
    if (phase === "paint") { let far = 9; for (const b of bands) if (b.done < 1) { const d = Math.max(0, Math.abs(f.y - b.y) - b.high / 2); if (d < 0.055 && d < far) { far = d; brush = b; } } }
    else { hold1 = old ? 0.2 : hold1 + dt; if (hold1 > 0.18) { hold1 = 0; const [k, c] = TOOLS[tool], b = { ...rowAt(clay.r, clay.h, f.y, k ? ROWS[k - 1] : [0, 0.05, 1], DYES[pot.dye][2][c]), done: 0, from: 0 }; bands = bands.filter((q) => q.done >= 1 || q.done > 0.1).slice(-7); bands.push(b); brush = b; } }
    if (brush && !brush.done) { const x = clamp(f.x / r, -0.98, 0.98); brush.from = Math.atan2(Math.sqrt(1 - x * x), x) - turn; sfx.soft(); } if (!brush) return;
  }
  const b = brush, was = b.done; b.done = Math.min(1, b.done + (spin * dt) / (2 * PI)); b.x = f.x; if (((b.done * 6) | 0) !== ((was * 6) | 0)) { const q = onScreen(base, f.x, b.y, Math.sqrt(Math.max(0, r * r - f.x * f.x))); burst(q[0], q[1], 3, 150 * U, b.c, { life: 0.45, size: 2 * U, kind: DROP, g: 500 * U }); sfx.drip(0.2 + b.done * 0.8); }
  if (b.done >= 1 && was < 1) { const [x, y] = onScreen(base, 0, b.y, r); sfx.ding(bands.filter((q) => q.done >= 1).length * 2); buzz(25); burst(x, y, 16, 260 * U, [b.c, 0xffffff], { life: 0.6, size: 2.4 * U, g: 300 * U }); if (phase === "paint") { if (!pilot) lv.got(1, x, y, b.c, 0); if (bands.every((q) => q.done >= 1)) { t = 0; phase = "dry"; brush = null; } } }
}
let hold1 = 0; const TOOLS = [[0, 0], [1, 0], [4, 1], [2, 0], [3, 1], [6, 3], [5, 0], [8, 1], [7, 2], [0, 1]];

/* ---------- fire, and what every pot does then ---------- */
function burns() { phase = "fire"; t = 0; lv.hold = true; hold = brush = null; fire = [-0.2, 1, 0.75]; sfx.ignite(); buzz(40); spin = FAST; }
function finished() {
  phase = "show"; t = 0; pot.done = true; pot.end ||= freeEnd(); if (!pilot && pot.id) tell("mt_" + pot.id, 0.1); sfx.sizzle(); const e = pot.end;
  if (e === "phool" || e === "paudha") flowers = bouquet(e); if (e === "sikke") coins = [0.55, 0.85, 1.12, 1.36, 1.58].map((a, i) => ({ t: -a, x: [0.5, -0.4, 0.2, -0.6, 0.35][i] })); if (e === "dhakkan") lid = 1.1; spot = 0;
}
const freeEnd = () => { const top = at(clay.r, 1); return top < 0.27 ? "phool" : clay.h < 0.7 ? "paani" : top < 0.42 ? "bhaap" : "paudha"; }, SHOW = { chai: 2.3, paudha: 2.2, paani: 2.1, sikke: 2.5, phool: 2.2, bhaap: 2.1, dhakkan: 1.9 };
/** Flowers of the app's own, each one a card with its foot in the pot: which picture, how high, how it leans. */
function bouquet(e) { const top = at(clay.r, 1), m = e === "paudha" ? 5 : 5, all = ["phool", "genda", "genda2", "mogra"], k = (Math.random() * 4) | 0; return Array.from({ length: m }, (_, i) => { const q = m === 1 ? 0 : (i / (m - 1)) * 2 - 1, u = Math.sin(i * 2.7) * 0.5; return { pic: icons[all[(k + i) % 4]], lean: q * (e === "paudha" ? 0.62 : 0.5) + u * 0.08, tall: (e === "paudha" ? 0.92 : 0.84) * (1 - 0.22 * q * q + 0.12 * u), x: q * top * 0.45, z: -0.05 + 0.03 * i, at: 0.15 + 0.1 * Math.abs(i - 2), wob: i * 1.7 }; }); }
function shows(dt) {
  const top = at(clay.r, 1), e = pot.end, t = clock(); puffT -= dt;
  if (e === "chai" || e === "paani" || e === "bhaap") fill = Math.min(1, fill + dt / 0.9); if (e === "paani" && t > 0.2 && t < 1 && puffT < 0) { puffT = 0.12; sfx.drip(fill); }
  if ((e === "chai" && t > 0.8) || e === "bhaap") if (puffT < 0) { puffT = 0.09; const [x, y] = onScreen(base, (Math.random() - 0.5) * top * 1.1, clay.h * 0.94, 0); puff(x, y, (Math.random() - 0.5) * 30 * U, -62 * U, 13 * U, 34 * U, 1.8, 0.62, 0xffffff, 0xeef2f7, { up: 40 * U, drag: 0.7 }); }
  if (e === "sikke") for (const c of coins) { const was = c.t; c.t += dt; if (was < 0.26 && c.t >= 0.26) { sfx.clinkGlass(); sfx.ting(coins.indexOf(c) * 0.7); const [x, y] = onScreen(base, 0, clay.h * SLOT, at(clay.r, SLOT)); burst(x, y, 6, 190 * U, [0xffe08a, 0xffffff], { life: 0.4, size: 1.8 * U, g: 300 * U }); } }
  if (e === "dhakkan") { const was = lid; lid = Math.max(0, lid - dt * (1.2 + (1.1 - lid) * 6)); if (was > 0 && lid <= 0) { sfx.knock(0.9); sfx.clinkGlass(); buzz(20); } }
  if ((e === "phool" || e === "paudha") && spot < flowers.length && t > flowers[spot].at) { sfx.pop(1 + spot * 0.08); spot++; }
}

/* ---------- the clay's phases ---------- */
function phases(dt) {
  if (phase === "lump") { if (t > 1.2 && (free || lv.ready || !lv.playing)) { t = 0; phase = free ? "free" : "shape"; idle = 0; if (!free) { begun(clay, job.tol); lv.hold = job.blind && !pilot; if (lv.hold) tell("mt_yaad"); else if (!knows() && !pilot && !told.ungli) { told.ungli = true; tell("mt_ungli"); } } } }
  else if (phase === "shape") { if (job.blind && lv.hold && t > 3) { lv.hold = false; sfx.swish(0.5); } }
  else if (phase === "dry") { if (t > (free ? 0.15 : 0.45)) burns(); }
  else if (phase === "fire") { fire[0] = mix(-0.2, 1.25, t / BURN); fire[1] = t < BURN ? 1 : Math.max(0, 1 - (t - BURN) / COOL); if (Math.random() < dt * 34 * fire[1]) { const a = Math.random() * 6.28, y = clamp(fire[0], 0, 1) * clay.h, r = at(clay.r, clamp(fire[0], 0, 1)), q = onScreen(base, Math.cos(a) * r, y, Math.abs(Math.sin(a)) * r); part(q[0], q[1], (Math.random() - 0.5) * 90 * U, -(90 + Math.random() * 240) * U, 0.9, (1.2 + Math.random() * 1.8) * U, [0xffb03a, 0xff7a1e, 0xffe2a0][(Math.random() * 3) | 0], SPARK, -120 * U, 0.9); } if (t > BURN + COOL * 0.55 && !pot.done) finished(); }
  else if (phase === "show") {
    if (fire) { fire[1] = Math.max(0, fire[1] - dt / COOL); fire[0] = 2; } shows(dt); spin = pot.end === "sikke" ? Math.max(0, spin - dt * 9) : mix(spin, 1.5, Math.min(1, dt * 2.5)); if (pot.end === "sikke" && spin < 2.6) { const g = Math.round(turn / PI) * PI; spin = 0; turn += (g - turn) * Math.min(1, dt * 7); }
    if (t > SHOW[pot.end]) { phase = "end"; t = 0; if (pilot) { pot.done = false; fresh(); fake.y = 0; } else if (free) { made++; fresh(); } else if (which < job.pots.length - 1) { which++; fresh(); } else { phase = "won"; lv.win(0.9); } }
  } else if (phase === "won") { shows(dt); spin = pot.end === "sikke" ? 0 : 1.2; }
  settle(clay, 0, dt);                      // what is right already goes on to the line by itself, even when the finger has left
  if (phase === "show" || phase === "won") { if (!lv.hold) lv.hold = true; }
  wet = phase === "dry" ? 1 - ease(t / 0.45) * 0.6 : phase === "fire" ? 0.4 * (1 - ease(t / 0.4)) : phase === "show" || phase === "won" ? 0 : 1; shake *= Math.exp(-dt * 2.6); showLine += ((job?.blind && !pilot && !lv.hold && idle < 4 ? 0 : 1) - showLine) * Math.min(1, dt * 5);
}
/** The clay as it looks now: while it falls and rises, and when it sinks into itself. */
function looks() {
  const c = clay, o = shown; o.up = 0; o.closed = !!pot.closed; const open = phase === "fire" ? ease(t / 0.8) : phase === "show" || phase === "won" ? 1 : 0; o.wall = mix(0.075, 0.042, open);
  if (phase === "lump") { const g = ease((t - 0.55) / 0.62), fall = 1 - clamp(t / 0.36, 0, 1) ** 2, k = 1 + 0.35 * Math.exp(-Math.max(0, t - 0.36) * 12) * (t > 0.36 ? 1 : 0); o.up = fall * 2.2; o.h = mix(0.34 / k, c.h, g); for (let i = 0; i < N; i++) { const q = i / (N - 1); o.r[i] = mix(0.44 * k * Math.sqrt(Math.max(0.02, 1 - q ** 2.6)) * (0.9 + 0.1 * Math.min(1, q * 9)), c.r[i], g); } o.wall = mix(2, 0.075, ease((t - 0.8) / 0.4)); if (g < 0.35) o.closed = true; }
  else if (phase === "flop") { const g = ease(t / 0.55), b = Math.exp(-t * 5) * Math.sin(t * 22) * 0.1; o.h = mix(c.h, 0.24, g) * (1 + b); for (let i = 0; i < N; i++) { const q = i / (N - 1); o.r[i] = mix(c.r[i], 0.60 * Math.sqrt(1 - q * q * 0.72) * (1 + 0.05 * Math.sin(q * 9)), g) * (1 - b * 0.4); } o.wall = mix(0.075, 0.3, g); }
  else { o.h = c.h; o.r.set(c.r); }
}

/* ---------- the shelf ---------- */
const slotX = (i, n) => (i - (n - 1) / 2) * 0.36, SMALL = 0.27, FRONT = 1.42, LOW = -0.24;
function stand(k, x = 0) { const p = unpacked(k); return p && { k, x, p: outlineOf(turning(), p.r, p.h, { wall: 0.05, closed: p.closed }), rows: p.rows, dye: DYES[p.dye][0], gloss: DYES[p.dye][1], turn: Math.random() * 6 }; }
function toShelf() { const s = stand(packed({ id: pot.id, h: clay.h, r: clay.r, dye: pot.dye, closed: pot.closed, rows: bands.filter((b) => b.done >= 1) })); pot.done = false; if (!s) return; s.turn = turn; s.fly = 0; shelf.push(s); if (shelf.length > KEEP) shelf.shift(); store(); sfx.swish(0.7); }
function shelfMoves(dt) { shelf.forEach((s, i) => { const x = slotX(i, shelf.length); if (s.fly !== undefined && s.fly < 1) { s.fly = Math.min(1, s.fly + dt / FLIGHT); s.x = x; if (s.fly >= 1) { sfx.knock(0.45, 1.3); s.hop = 1; } } else s.x += (x - s.x) * Math.min(1, dt * 7); if (s.hop) s.hop = Math.max(0, s.hop - dt * 4); }); }
function shelfThings() {
  return shelf.map((s) => { const f = s.fly === undefined ? 1 : ease(s.fly), k = mix(1, SMALL, f), o = place(mix(0, s.x, f), mix(0, LOW, f) + Math.sin(f * PI) * 0.55 + (s.hop ? Math.sin(s.hop * PI) * 0.03 : 0), mix(0, FRONT, f), k); return { p: s.p, ...o, small: f > 0.5, rows: s.rows, dye: s.dye, gloss: s.gloss, fire: [2, 0, 0], turn: s.turn }; });
}

/** The table with all shadows on it. Nothing on it moves, so it is worked out once and kept, until another pot stands there. */
const table = { t: null, key: null, is: "" }; function tableTop(now) {
  const feet = shelf.map((s, i) => ((s.fly ?? 1) > 0.9 ? [slotX(i, shelf.length), FRONT, 0.115, 0.34] : null)).filter(Boolean), is = [W, H, canvas.width, canvas.height, quality.level > 1, feet.map((f) => f[0].toFixed(2))].join(); if (is !== table.is) { table.is = is; models([], now, { keep: table, among: turnedThings([{ p: P.table, ...place(0, LOW - 0.1, 0), kind: WOOD, dye: TABLE, stand: [[0, 0, 0.80, 0.34], ...feet] }]) }); } draw(table, table.x, table.y, table.dw, table.dh);
}

/* ---------- the picture ---------- */
const WHEEL = [0.115, 0.105, 0.10], TABLE = [0.155, 0.070, 0.031], TEA = [0.33, 0.135, 0.040], WATER = [0.05, 0.13, 0.17], EARTH = [0.055, 0.032, 0.02];
function things() {
  looks(); const o = shown, e = pot?.end, list = [], dye = DYES[pot.dye]; outlineOf(P.pot, o.r, o.h, { wall: o.wall, closed: o.closed });
  const tilt = [Math.cos(turn) * shake, Math.sin(turn) * shake], rows = []; if (phase !== "lump" && phase !== "flop") for (const b of bands) { if (b.done < 1 && !free && (phase === "paint" || phase === "shape")) { if (phase === "paint") rows.push({ ...b, done: -(0.20 + 0.16 * Math.sin(time * 5 + b.y * 9)) }); } if (b.done > 0) rows.push(b); }
  const f = phase === "shape" || phase === "free" ? (hold ? inRoom(base, hold.x, hold.y * clay.h, 0) : null) : null;
  list.push({ p: P.wheel, ...place(0, -0.1, 0), kind: STONE, dye: WHEEL, turn, wet: 1, cast: { p: P.pot, y: 0.1 - o.up } }, ...shelfThings());
  if (!pot.gone) list.push({ p: P.pot, ...place(0, o.up, 0), turn, wet, dye: dye[0], gloss: dye[1], rows, fire: fire || [-1, 0, 0], off: tilt, slot: pot.closed && (phase === "fire" || phase === "show" || phase === "won") ? SLOT : 0, touch: f && [f[0], f[1], f[2], 0.15 * S] });
  if (fill > 0 && e) { const y = o.h * mix(0.2, 0.86, ease(fill)), r = at(o.r, y / o.h) - o.wall - 0.004; if (r > 0.03) list.push({ p: P.disc, ...place(0, y, 0, r), kind: FILL, raw: [0, e === "chai" ? 1 : 0, 0], dye: e === "chai" ? TEA : e === "bhaap" ? [0.45, 0.24, 0.05] : WATER, gloss: 1 - fill * 0.6, small: true, turn }); }
  if ((e === "paudha" || e === "phool") && (phase === "show" || phase === "won")) { if (e === "paudha") { const y = o.h * 0.88, r = at(o.r, 0.88) - o.wall; list.push({ p: P.disc, ...place(0, y, 0, r), kind: FILL, raw: [1, 0, 0], dye: EARTH, small: true, turn }); } for (const w of flowers) { const g = over(clamp((clock() - w.at) / 0.55, 0, 1), 1.6); if (g <= 0.02) continue; const q = place(w.x, o.h * 0.86, w.z), h = w.tall * S * g; list.push({ flat: w.pic, x: q.x, y: q.y, z: q.z, w: h * 0.5, h, turn: w.lean * g + Math.sin(time * 1.7 + w.wob) * 0.035 }); } }
  // a coin flies in a bow, turning over, and lies flat when it goes through the slot
  for (const c of coins) if (c.t > -0.22 && c.t < 0.42) { const g = clamp((c.t + 0.22) / 0.48, 0, 1), y = clay.h * SLOT, r = at(clay.r, SLOT), k = 1 - g, q = place(c.x * k, y + 1.25 * k - 0.35 * k * k, r + 0.09 + 0.42 * k - Math.max(0, c.t - 0.26) * 1.7); list.push({ p: P.coin, ...q, kind: GOLD, dye: [1, 0.60, 0.13], Q: leaning(TIP + 0.12 + k * 5.2, k * c.x), small: true, turn: c.t * 5 }); }
  if (lid < 9 && (phase === "show" || phase === "won")) { const r = at(o.r, 1) * 1.1; list.push({ p: P.lid, ...place(0, o.h + 0.012 + lid + (lid > 0 ? 0 : 0.03 * Math.exp(-clock() * 5) * Math.abs(Math.sin(clock() * 14))), 0, r / 0.36), dye: dye[0], gloss: dye[1], fire: [2, 0, 0], small: true, turn, rows: LIDROW(dye) }); }
  if (clay.T && showLine > 0.03 && phase === "shape" && !job.near) list.push({ p: P.ghost, ...place(0, 0, 0), kind: GLASS, dye: [0.55, 0.80, 1], alpha: 0.34 * showLine * ease(t / 0.4) });
  return list;
}
const SLOT = 0.80, clock = () => (phase === "won" ? SHOW[pot.end] + t : t), LIDROW = (d) => [{ a: 0.30, b: 0.55, c: d[2][1], kind: 0 }];
/** The line of the target: dashes that run upwards where there is still work, gold where it is right. */
function line() {
  if (!clay.T || phase !== "shape" || !track[0].length) return; const a = ease(t / 0.35), y = hold ? hold.y : lag.on && !pilot ? onWheel(lag.pts[8][0], lag.pts[8][1]).y / clay.h : 0.5, run = (time * 26 * U) % (17 * U);
  for (const s of [0, 1]) {
    const L = track[s]; let far = 0; for (let i = 0; i < N - 1; i++) {
      const p = L[i], q = L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (clay.done[i] && clay.done[i + 1]) { cord(p[0], p[1], q[0], q[1], 3.6 * U, a, GOLDEN, 0); if (i % 2 === 0) glow(p[0], p[1], 13 * U, 0xffb52e, 0.20 * a); far += l; continue; }
      const see = a * showLine * (job.near && !pilot ? 0.10 + 0.9 * Math.exp(-((((i / N - y) * clay.h) / 0.17) ** 2)) : 1); if (see > 0.03) for (let u = -((far - run + 1700 * U) % (17 * U)); u < l; u += 17 * U) { const u0 = clamp(u, 0, l) / l, u1 = clamp(u + 10 * U, 0, l) / l; if (u1 > u0) { cord(mix(p[0], q[0], u0), mix(p[1], q[1], u0), mix(p[0], q[0], u1), mix(p[1], q[1], u1), 6.4 * U, 0.5 * see, 0x0a1624, 0); cord(mix(p[0], q[0], u0), mix(p[1], q[1], u0), mix(p[0], q[0], u1), mix(p[1], q[1], u1), 3.4 * U, see, LINE, 0); } } far += l;
    }
  }
}
/** The drawn hand: it follows the line, then it paints. While a real hand is there it only points to the next place, when nothing has happened for a while. */
function helper(dt) {
  const help = !pilot && lag.on && !free && idle > 5 && (phase === "shape" || phase === "paint") && lv.ready, on = pilot ? phase === "shape" || phase === "paint" : help; fake.a += ((on ? 1 : 0) - fake.a) * Math.min(1, dt * (on ? 5 : 8)); if (fake.a < 0.02) { if (!on) fake.y = 0; return; }
  let q; if (phase === "paint" || phase === "free") { const b = bands.find((v) => v.done < 1) || bands[0]; if (!b) return; q = onScreen(base, 0.10, b.y, at(clay.r, b.y / clay.h)); }
  else { const g = open_(clay, fake.y); if (g >= 0 && (!help || Math.abs(g - fake.y) > 0.02)) fake.y += clamp(g - fake.y, -0.5 * dt, 0.5 * dt); if (help) { const c = open_(clay, fake.y); if (c < 0) return; const r = mix(at(clay.r, c), at(clay.T, c), 0.5 - 0.5 * Math.cos(time * 3)); q = onScreen(base, r, c * clay.h, 0); } else q = onScreen(base, at(clay.T, fake.y), fake.y * clay.h, 0); }
  const k = Math.min(1, dt * (pilot ? 14 : 9)); if (fake.a < 0.1) { fake.x = q[0]; fake.y0 = q[1]; } else { fake.x += (q[0] - fake.x) * k; fake.y0 += (q[1] - fake.y0) * k; }
}
function picture(now, dt, real) {
  tableTop(now); models([], now, { among: turnedThings(things()) }); if (fire && fire[1] > 0.02) { const [x, y] = onScreen(base, 0, clay.h * clamp(fire[0], 0.1, 0.9), 0); glow(x, y, 190 * U, 0xff7a1e, 0.34 * fire[1] * (0.9 + 0.1 * Math.sin(time * 21))); } line(); drawSmoke(true); if (phase === "won" || (phase === "show" && t > 0.25)) { const [x, y] = onScreen(base, 0, clay.h * 0.6, 0); glow(x, y, 230 * U, 0xffe2a8, 0.10); }
  if (lag.on && !pilot) { cutHand(); if (brush) { const [x, y] = lag.pts[8]; draw(pics.dot, x, y, 26 * U, 26 * U, 0, 0.75, brush.c, 0); } } if (fake.a > 0.02) demoPoint(fake.x, fake.y0, (pilot ? 0.96 : 0.82) * fake.a); drawParts(); lv.frame(real);
  under(() => { room(0.30, [[X, H * 0.40, 250 * U, 0xffe4c0, 0.42 + (fire ? 0.5 * fire[1] : 0)], [lag.on ? lag.cx : W * 0.7, lag.on ? lag.cy : H * 0.6, 200 * U, 0xfff0da, 0.55]]); if (pic) draw(pic, W / 2, H / 2, W, H); }); end();
}
export function frame(now, real) {
  begin(now); pic = mirror(now, real, true); if (!alive || !ready) { under(() => { room(0.3, []); if (pic) draw(pic, stage.W / 2, stage.H / 2, stage.W, stage.H); }); end(); return; } const dt = lv.paused ? 0 : Math.min(real, 0.05); outline(worn, now, real); layout(); time += dt; t += dt; turn += spin * dt;
  players(dt); helper(dt); fingers(dt); phases(dt); shelfMoves(dt); moveParts(dt); moveSmoke(dt); for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); l[1](); } picture(now, dt, Math.min(real, 0.05));
}

/* ---------- opening and closing ---------- */
const svg = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`, STAR = svg('<path d="M12 3.4l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.7l6-.8z" fill="currentColor"/>'), POT = svg('<path d="M8.6 3.6h6.8M9.6 3.8c0 3-5.6 4.4-5.6 9.2 0 3.6 2.6 5.8 4.4 7.4h7.2c1.8-1.6 4.4-3.8 4.4-7.4 0-4.8-5.6-6.2-5.6-9.2"/>'), HAND = svg('<path d="M9.2 12.600V5.200a1.600 1.600 0 0 1 3.200 0v5.300l4.700 1a2.400 2.400 0 0 1 1.900 2.700l-.600 3.800a3.600 3.600 0 0 1-3.500 3h-3.200a3.800 3.800 0 0 1-3-1.500l-3.300-4.400a1.500 1.500 0 0 1 2.300-1.900z"/>'), FLAME = `<svg viewBox="0 0 24 24"><path d="M13.200 1.800c.500 3.400 3 4.700 4.600 7.100 1.300 1.900 1.700 4 1.200 6.200-.800 3.700-3.700 6.200-7.200 6.200-4 0-7.200-3-7.200-6.900 0-2.600 1.200-4.500 2.500-6 .200 1.500.700 2.500 1.700 3.100C9 7.800 10.200 4.300 13.200 1.800z" fill="#ff7a1a"/><path d="M12.200 10.400c.300 2 2.900 3 2.900 5.800a3.300 3.300 0 0 1-3.300 3.400c-1.900 0-3.300-1.400-3.300-3.200 0-1.300.6-2.200 1.400-2.900.2.700.5 1.100 1 1.400-.1-1.700.2-3.300 1.300-4.500z" fill="#ffe27a"/></svg>`;
/** The silhouette of a pot, for the plate at the top. */
function potIcon(p) { return region(paint(104, 104, (c) => { let w = 0; for (const v of p.r) w = Math.max(w, v); const k = Math.min(84 / p.h, 88 / (2 * w)), y = (i) => 52 + (p.h * k) / 2 - (i / (N - 1)) * p.h * k + 3, g = c.createLinearGradient(52 - w * k, 0, 52 + w * k, 0); g.addColorStop(0, "#8f4322"); g.addColorStop(0.3, "#ee9a5e"); g.addColorStop(0.62, "#c4622f"); g.addColorStop(1, "#6e2f16"); c.beginPath(); for (let i = 0; i < N; i++) c.lineTo(52 - p.r[i] * k, y(i)); for (let i = N - 1; i >= 0; i--) c.lineTo(52 + p.r[i] * k, y(i)); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.lineJoin = "round"; c.strokeStyle = "rgba(255,226,196,.55)"; c.stroke(); if (!p.closed) { c.beginPath(); c.ellipse(52, y(N - 1), p.r[N - 1] * k, p.r[N - 1] * k * 0.26 + 1, 0, 0, 7); c.fillStyle = "#4a1f0e"; c.fill(); c.stroke(); } }), { mip: true }); }
const brushIcon = () => region(paint(104, 104, (c) => { c.translate(52, 52); c.rotate(0.7); const r = (x, y, w, h, q, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, q); c.fill(); }; r(-6, -50, 12, 58, 6, "#c9793a"); r(-9, 2, 18, 16, 3, "#dfe5ea"); c.fillStyle = "#ff3f5e"; c.beginPath(); c.moveTo(-10, 17); c.bezierCurveTo(-15, 32, -6, 40, 0, 52); c.bezierCurveTo(6, 40, 15, 32, 10, 17); c.fill(); }), { mip: true });
/** A flower with its stem and two leaves, 1 : 2, from the app's own pictures. */
async function flower(name, leaf) { const b = await bitmap(`things/${name}.webp`); const r = region(paint(192, 384, (c) => { c.lineCap = "round"; for (const [w, f] of [[9, "#1f5a22"], [5, "#4f9a35"]]) { c.lineWidth = w; c.strokeStyle = f; c.beginPath(); c.moveTo(96, 384); c.quadraticCurveTo(84, 260, 96, 96); c.stroke(); } for (const [x, y, a, s] of [[91, 272, -0.7, 86], [90, 208, Math.PI + 0.62, 74]]) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(leaf, 0, (-s * leaf.height) / leaf.width / 2, s, (s * leaf.height) / leaf.width); c.restore(); } const k = 168 / Math.max(b.width, b.height); c.drawImage(b, 96 - (b.width * k) / 2, 90 - (b.height * k) / 2, b.width * k, b.height * k); }), { mip: true }); b.close?.(); return r; }
const marks = () => { if (!box) return; const [a, h, b, c] = box.children; a.innerHTML = free ? STAR : POT; for (const q of [h, b, c]) q.style.display = free ? "" : "none"; h.innerHTML = HAND; c.innerHTML = FLAME; b.innerHTML = `<img src="${tag(tool)}" alt="" style="width:40px;height:40px;margin-top:-4px;border-radius:50%">`; h.classList.toggle("on", mode === "shape"); b.classList.toggle("on", mode === "paint"); };
const tags = {}, tag = (i) => (tags[i] ||= paint(80, 80, (c) => { const [k, q] = TOOLS[i], f = "#" + DYES[0][2][q].toString(16).padStart(6, "0"); c.beginPath(); c.arc(40, 40, 40, 0, 7); c.fillStyle = "#b4562c"; c.fill(); c.clip(); if (!k) { c.fillStyle = f; c.fillRect(0, 28, 80, 24); } else { c.save(); c.translate(-2, 10); c.scale(0.47, 0.47); for (const x of [0, 128]) { c.save(); c.translate(x, 0); patternOn(c, k, f, "#ffffff"); c.restore(); } c.restore(); } }).toDataURL());
function change(to) { quiet(); sfx.snap(); free = to; pilot = false; store(); marks(); if (pot) pot.done = false; if (free) { lv.rest(true); fresh(); } else lv.rest(false); }
export async function open() { try { shownHow = localStorage.getItem("shahzad.knows.matka") === "1"; } catch {}
  alive = true; ready = false; time = turn = 0; later = []; pilot = met = false; here = 0; away = 9; idle = 0; fake.a = 0; told = {}; free = false; pot = null; clay = null; shelf = []; phase = "wait"; shape = ""; Q = leaning(TIP); made = 0; tool = 1;
  try { const k = JSON.parse(localStorage.getItem(KEY) || "{}"); shelf = (k.shelf || []).slice(-KEEP).map((s) => stand(s)).filter(Boolean); shelf.forEach((s, i) => { s.x = slotX(i, shelf.length); }); made = k.made | 0; tool = (k.tool | 0) % TOOLS.length; free = !!k.free; } catch {}
  box = el("div.sets"); box.style.cssText = "flex-direction:row;gap:6px"; el("button.round", { label: "Levels ya apna matka", point: true, air: () => change(!free) }, box); el("button.round", { label: "Aakaar", point: true, air: () => { mode = "shape"; marks(); sfx.snap(); } }, box);
  el("button.round", { label: "Rang", point: true, air: () => { if (mode === "paint") tool = (tool + 1) % TOOLS.length; mode = "paint"; store(); marks(); sfx.pick(); } }, box); el("button.round", { label: "Aag", point: true, air: () => { if (phase === "free") { t = 0; phase = "dry"; hold = brush = null; } } }, box); marks();
  openMirror(false, true); openScore(); loadPoint(); loadVoice("matka"); loadVoice("wah"); const leaf = await bitmap("things/patta.webp"), names = ["phool", "genda", "genda2", "mogra"], [n, , ...pics_] = await Promise.all([json("hand/naap.json"), openEdge(), ...names.map((q) => flower(q, leaf))]); leaf.close?.(); if (!alive) { pics_.forEach(drop); return; } names.forEach((q, i) => { icons[q] = pics_[i]; });
  Object.assign(P, { pot: turning(), ghost: turning(), wheel: plateOf(turning(), 0.80, 0.10), table: plateOf(turning(), 2.1, 0.10), disc: discOf(turning()), coin: plateOf(turning(), 0.085, 0.018), lid: outlineOf(turning(), curve([0.34, 0.36, 0.33, 0.24, 0.10, 0.045, 0.075, 0.06]), 0.20, { closed: true }) });
  icons.brush = brushIcon(); openOutline(n, false); openLathe(); readySmoke(); ready = true; const own = free; await lv.open(); if (alive && own) { lv.rest(true); fresh(); }
}
export function resize() { layout(); lv.resize(); }
export function close() { alive = ready = false; lv.close(); pic = null; closeMirror(); closeOutline(); quiet(); closeLathe(); dropKept(table); table.is = ""; closeModels(); Object.values(icons).forEach(drop); icons = {}; shelf = []; pot = clay = job = null; bands = []; box = null; closeScore(); dropDemo(); clearParts(); clearSmoke(); dropSmoke(); }
export const debug = () => ({ ready, phase, t: +t.toFixed(2), which, id: pot?.id || "", n: clay?.n ?? 0, h: +(clay?.h || 0).toFixed(3), hold: !!hold, brush: brush ? bands.indexOf(brush) : -1, bands: bands.map((b) => +b.done.toFixed(2)), pilot, free, mode, tool, blind: !!job?.blind, still: !!lv.hold, at: lag.on ? [Math.round(lag.pts[8][0]), Math.round(lag.pts[8][1])] : null, shelf: shelf.length, help: +fake.a.toFixed(2), end: pot?.end || "", wet: +wet.toFixed(2), late: late(), lv: lv.debug() });
/** For the tests: where the line lies at a height from 0 to 1, where a row is painted, and so on. */
export const test = { lv, plan, line: (y, s = 1) => onScreen(base, s * at(clay.T || clay.r, y), y * clay.h, 0).slice(0, 2).map(Math.round), wall: (y, s = 1) => onScreen(base, s * at(clay.r, y), y * clay.h, 0).slice(0, 2).map(Math.round), row: (i) => { const b = bands[i]; return b && onScreen(base, 0.05, b.y, at(clay.r, b.y / clay.h)).slice(0, 2).map(Math.round); }, open: (y) => open_(clay, y), rows: () => bands, clay: () => clay, shape: () => { clay.r.set(clay.T); shaped(); }, paint: () => { bands.forEach((b) => { b.done = 1; }); phase = "dry"; t = 0; }, make(id, dye = 0, dress = 0, rows = 4) { coins = []; flowers = []; fill = 0; lid = 9; pot = { ...POTS[id], id, r: curve(POTS[id].r), dye, dress, rows }; clay = lump(pot); clay.r.set(clay.T); clay.done.fill(1); clay.n = N; bands = dressed(pot.r, pot.h, dress, dye, rows).map((b) => ({ ...b, done: 1, from: 0 })); trace(); }, phase(p, at_ = 0) { phase = p; t = at_; }, finish: () => { fire = [2, 0, 0]; finished(); }, burn: () => burns(), change, IDS, still(f) { alive = !f; }, shelf: () => shelf };

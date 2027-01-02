// Jodo: the pieces of a car, a rocket or a helicopter float in the air. The hand takes them, near its place a piece snaps in.
// When the last one sits, the thing comes to life (vahan.js) and then the pieces of the next one arrive.
// Levels: something half built within the time. Later the pieces drift about, the thing turns by itself, and its empty places aren't shown. Every fifth
// level is a workshop: one broken thing rolls in after the other. The buttons with the car, the rocket and the helicopter are for building without a clock.
import { picture } from "../engine/assets.js"; import { stage, begin, end, room, draw, glow, filling, drop, pic, region, paint, part as cut } from "../engine/gl.js";
import { openFront, closeFront, front, cutHand, back as behind } from "../engine/front.js";
import { loadModel, dropModel, closeModels, models, facing, about, after, between, rotate, seen, lens } from "../engine/model.js";
import { ptr, linger, release, marks, grip, near } from "../engine/pointer.js";
import { quality } from "../engine/quality.js";
import { el, ui } from "../engine/ui.js";
import { levels } from "../engine/levels.js";
import { read } from "../engine/progress.js";
import { burst, moveParts, drawParts, clearParts } from "../engine/parts.js";
import { moveSmoke, drawSmoke, dropSmoke, clearSmoke, readySmoke } from "../engine/smoke.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { buzz } from "../core.js";
import { THINGS, start, warm, dropVahan } from "./vahan.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), go = (dt, k) => 1 - Math.exp(-dt * k), wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const LINE = Object.keys(THINGS), KEY = "shahzad.jodo", HOMES = [[0.21, 0.70], [0.79, 0.71], [0.5, 0.845]], NOTHING = [0, 0, 0, 0];
/** What is to be built, one after the other: [thing, how many of its pieces are missing]. */
const FIRST = [[["gaadi", 4]], [["rocket", 4]], [["heli", 4]], [["gaadi", 8]], [["gaadi", 2], ["rocket", 2], ["heli", 2]], [["rocket", 9]], [["heli", 7]], [["gaadi", 8]], [["rocket", 9]], [["heli", 3], ["gaadi", 3], ["rocket", 3]]];
const ICON = {
  levels: '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 4.2l3.5 7.6 8.3 1-6.1 5.7 1.6 8.2L16 22.6l-7.3 4.1 1.6-8.2-6.1-5.7 8.3-1z"/></svg>',
  gaadi: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M3 20v-5l4-1 3-6h11l1 6 6 1.5V20"/><path d="M12.5 20h7M10 14h12M16 8v6"/><circle cx="8.5" cy="21.5" r="3.7"/><circle cx="23" cy="21.5" r="3.7"/></svg>',
  rocket: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M16 3c4 4 5 8 5 12v7H11v-7c0-4 1-8 5-12z"/><circle cx="16" cy="12.5" r="2"/><path d="M11 16l-4 5v4l4-3M21 16l4 5v4l-4-3M14 25.5v3.5M18 25.5v3.5"/></svg>',
  heli: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M4 7h22M15 7v4"/><path d="M8 17c0-4 3-6 7-6h3c2 0 3 1 3.5 3l8.5-1.5V17l-8 1.5c-1 2.5-3 3.5-6 3.5h-3c-3 0-5-2-5-5z"/><path d="M8.5 16.5H14V11.5M7 26h15M11 22.5v3.5M18 22.5v3.5"/></svg>',
};
let W = 0, H = 0, U = 1, alive = false, m = null, K = null, name = "", dye = null, places = [], pieces = [], queue = [], held = null, live = null, A = null, S = null, turning = null;
let time = 0, since = 0, wait = 0, noGrab = 0, done = 0, ended = -1, asked = 0, knows = false, idle = 0, demo = null, buttons = {}, fade = 0, cheer = 0;
let free = false, ready = false, job = null, step = 0, lost = false, small_ = null; const shelf = new Map();

/* ---------- one thing after the other ---------- */
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); if (K && A && !live) { A.size = K.size * U; A.x = W / 2; A.y = K.cy * H; } }
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...o })); } catch {} };
/** The model of a thing. What will be needed soon is loaded before, so that nobody waits. */
const load = (id) => { if (!shelf.has(id)) { const p = loadModel(id); shelf.set(id, p); p.then((n) => { p.done = n; }, () => shelf.delete(id)); } return shelf.get(id); };
function clear(keep_) { for (const [id, p] of shelf) if (!keep_.includes(id)) { shelf.delete(id); p.then((n) => { if (n !== m) dropModel(n); }, () => {}); } }
async function bring(id, { tell = true, miss = 99, look = null } = {}) {
  const me = ++asked, p = load(id); let n = p.done; if (!n) { try { n = await p; } catch { if (me === asked && alive) setTimeout(() => alive && me === asked && bring(id, { tell, miss, look }), 2500); return; } } if (!alive || me !== asked) return;
  if (m && m !== n && ![...shelf.values()].some((q) => q.done === m)) dropModel(m); m = n; name = id; K = THINGS[id]; const count = (saved().made || {})[id] || 0; dye = K.dyes[(look ?? count) % K.dyes.length]; live = null; ended = -1; done = 0; held = null; since = 0; wait = 0; clearSmoke(); fade = 0; idle = 0; demo = null; cheer = 0; turning = null; lost = false;
  A = { x: W / 2, y: K.cy * H, size: K.size * U, yaw: K.yaw + 1.1, want: K.yaw, tip: K.tip, ox: 0, oy: 0, vx: 0, vy: 0, roll: 0, vr: 0, Q: facing(K.yaw, K.tip) }; S = { m, K, A, dye, W, H, U };
  places = K.places.map(([part, at, view, word, more]) => ({ kind: part, part: K.shape?.[part] || part, at, view, word, more, full: false, flash: 0 })); pieces = []; const there = Math.max(0, K.order.length - miss); for (const kind of K.order.slice(0, there)) { places.find((q) => q.kind === kind && !q.full).full = true; done++; } queue = K.order.slice(there); if (tell) say(K.next, 0.35);
}

/* ---------- the levels ---------- */
/** The same number is always the same level. sway: how far the pieces drift, turn: how fast the thing turns by itself, dark: its empty places are only seen while a piece is held. */
function plan(n) {
  const k = Math.min(1, (n - 1) / 30), shop = n % 5 === 0; let list = FIRST[n - 1];
  if (!list) list = shop ? [0, 1, 2].map((i) => [LINE[(n / 5 + i) % 3], 3 + Math.round(k * 1.6)]) : [[LINE[(n + Math.floor(n / 5)) % 3], 99]]; const things = list.map(([id, q]) => ({ id, n: Math.min(q, THINGS[id].order.length) })), all = things.reduce((s, q) => s + q.n, 0);
  return { n, things, shop, sway: n < 7 ? 0 : 0.35 + 0.65 * k, turn: n > 7 && n % 2 === 0 ? 0.3 + 0.5 * k : 0, dark: n > 11 && n % 3 === 0, seconds: Math.round((n < 5 ? 9 - n : 4) + all * (6.8 - 2.2 * k) + (things.length - 1) * 2) };
}
const lv = levels("jodo", { name: "Jodo", quiet: true, begin: setUp, all() {}, over() { lost = true; held = null; turning = null; demo = null; for (const p of pieces) if (p.mode !== "fly") { p.mode = "fall"; p.vx = rand(-160, 160) * U; p.vy = rand(-420, -160) * U; } sfx.lampOut(0.6); lv.lose(1.1); } });
function setUp(n) {
  job = plan(n); step = 0; hush(); const next = plan(n + 1).things.map((q) => q.id); clear([...job.things.map((q) => q.id), ...next]); lv.time(job.seconds); lv.goals(job.things.map(({ id, n: q }) => ({ n: q, icon: (x, y, s) => draw(small_[id], x, y, s * 1.08) })));
  bring(job.things[0].id, { miss: job.things[0].n, look: n - 1 }); for (const q of job.things) load(q.id); setTimeout(() => { if (alive && job?.n === n) next.forEach(load); }, 2500);
}
/** Is there another broken thing waiting? */
const more = () => !free && step < job.things.length - 1;
/** Building without levels and without a clock, or back to the levels. */
function choose(id) {
  if (!ready) return; if (id === "levels") { if (!free) return; free = false; mark(); keep({ free: 0 }); lv.rest(false); return; } if (free && id === name && !live) return; if (!free) { free = true; keep({ free: 1 }); lv.rest(true); } sfx.soft(); job = null; clear([id, name]); keep({ next: id }); mark(id); bring(id);
}
const mark = (id = name) => { for (const k in buttons) buttons[k].classList.toggle("on", free ? k === id : k === "levels"); };
/** The icons of the buttons as pictures, for what is still to be done. */
function drawIcons() {
  const all = region(paint(384, 128, (c) => { c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 2.5; c.lineJoin = c.lineCap = "round"; LINE.forEach((id, i) => { c.save(); c.translate(i * 128 + 4, 4); c.scale(3.75, 3.75); for (const [, d] of ICON[id].matchAll(/<path d="([^"]+)"/g)) c.stroke(new Path2D(d)); for (const [, x, y, r] of ICON[id].matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) { c.beginPath(); c.arc(+x, +y, +r, 0, 7); c.stroke(); } c.restore(); }); }), { mip: true });
  small_ = { all }; LINE.forEach((id, i) => (small_[id] = cut(all, i * 128, 0, 128, 128)));
}
const upcoming = () => LINE[(LINE.indexOf(name) + 1) % LINE.length];
export async function open() { ptr.keep = true; picture("level/star.webp").then((r) => { if (alive) starPic = r; else drop(r); }, () => {});
  alive = true; ready = false; time = 0; job = null; step = 0; m = K = live = null; shelf.clear(); const old = saved(); knows = !!old.knows; free = !!old.free; layout(); clearParts(); readySmoke(); openFront(); warm(); drawIcons(); loadVoice("jodo"); loadVoice("wah"); if (!knows) loadDemo();
  const box = el("div.sets"); buttons = {}; for (const id of ["levels", ...LINE]) buttons[id] = el("button.round", { label: id, html: ICON[id], point: true, air: () => choose(id) }, box);
  const first = free && THINGS[old.next] ? old.next : plan(read("jodo").at).things[0].id; await load(first).catch(() => {}); if (!alive) return; await lv.open(); if (!alive) return; if (free) { lv.rest(true); job = null; mark(first); await bring(first, { tell: false }); } mark(first); ready = alive;
}
export function close() { alive = ready = false; asked++; closeFront(); drop(starPic); starPic = null; stars = []; lv.close(); hush(); clearParts(); dropSmoke(); dropDemo(); dropVahan(); const now = m; m = live = K = null; for (const p of shelf.values()) p.then((n) => n !== now && dropModel(n), () => {}); shelf.clear(); dropModel(now); if (small_) drop(small_.all); small_ = null; pieces = []; places = []; held = null; closeModels(); }
export const resize = () => { layout(); lv.resize(); };
export const look = { dim: 0 };

/* ---------- where things are ---------- */
const mid = (p) => m.parts[p].mid;
/** where the middle of this part belongs right now: in the room, and how it is turned */
function home(pl) { const Q = after(A.Q, about(0, 0, 1, pl.at[3])), c = rotate(about(0, 0, 1, pl.at[3]), mid(pl.part)), q = rotate(A.Q, [pl.at[0] + c[0] - K.mid[0], pl.at[1] + c[1] - K.mid[1], pl.at[2] + c[2] - K.mid[2]]), s = A.size; return { x: A.x + A.ox + q[0] * s, y: A.y + A.oy - q[1] * s, z: q[2] * s, Q }; }
const onScreen = (pl) => { const h = home(pl); return seen(h.x, h.y, h.z); };
/** a piece that is seen at x, y, k times as big as at the glass */
function put(out, part, x, y, k, Q, extra) { const D = lens.far, z = D * (1 - 1 / k), s = A.size, c = rotate(Q, mid(part)); out.push({ m, part, x: W / 2 + (x - W / 2) / k - c[0] * s, y: H / 2 + (y - H / 2) / k + c[1] * s, z: z - c[2] * s, size: s, Q, dye, ...extra }); }
const radius = (part) => m.parts[part].r * A.size, small = (part) => clamp(radius(part), 41 * U, 64 * U) / radius(part);
const bigness = (p) => radius(p.part) * p.k;

/* ---------- pieces in the air ---------- */
function supply() {
  if (pieces.length >= 3 || !queue.length || ended >= 0) return; const slot = [0, 1, 2].find((i) => !pieces.some((p) => p.slot === i)); if (slot === undefined) return;
  const kind = queue.shift(), part = K.shape?.[kind] || kind; pieces.push({ kind, part, more: K.places.find((p) => p[0] === kind)[4], slot, x: W * (0.5 + (HOMES[slot][0] - 0.5) * 0.3), y: H * 0.42, k: 0.05, vx: 0, vy: 0, Q: facing(rand(0, 6), rand(-0.5, 0.5)), yaw: rand(0, 6), ph: rand(0, 6), mode: "float", age: 0, spin: 0, vs: 0, a: 0 });
}
const fits = (p) => places.filter((q) => q.kind === p.kind && !q.full && !q.coming);
function take(p) { held = p; p.mode = "held"; grip(Math.min(2 * bigness(p), 108 * U), G, true); p.ox = p.x - G[0]; p.oy = p.y - G[1]; p.t = 0; sfx.pick(); buzz(12); idle = 0; demo = null;
  // the thing turns so that a free place for this piece looks at us
  const free = fits(p); if (free.length && !free.some((q) => q.view == null || Math.abs(wrap(q.view - A.want)) < 0.3)) A.want += wrap(free[0].view - A.want); }
const G = [0, 0];
// A place on the side that is turned away never counts while another one can be seen: the wheel was led to the glow behind the car, and nothing ever happened there.
function target(p) { let best = null, bd = 1e9; const free = fits(p); for (const q of free) { const s = onScreen(q), away = q.view != null && Math.abs(wrap(q.view - A.yaw)) > 0.9 ? 2000 * U : 0, d = Math.hypot(s[0] - p.x, s[1] - p.y) + away; if (d < bd) { bd = d; best = q; } } return [best, bd]; }
function fly(p, q) { if (held === p) held = null; noGrab = 0.35; p.mode = "fly"; p.t = 0; p.to = q; q.coming = true; p.x0 = p.x; p.y0 = p.y; p.k0 = p.k; p.Q0 = p.Q; sfx.swish(0.35); }
function attach(p) {
  const q = p.to; q.full = true; q.coming = false; q.flash = 1; q.spin = p.spin; q.vs = p.vs; pieces.splice(pieces.indexOf(p), 1); wait = 0.3; done++; idle = 0; const s = onScreen(q), r = radius(q.part), heavy = clamp(r / (150 * U), 0.35, 1);
  A.vx += clamp((p.x0 - s[0]) * -3, -260 * U, 260 * U); A.vy += (90 + 170 * heavy) * U * (s[1] < A.y ? 1 : -0.6); A.vr += clamp((s[0] - A.x) / (130 * U), -1, 1) * 0.9 * heavy;
  if (q.part === "wheel") sfx.ratchet(); sfx.clunk(0.45 + 0.55 * heavy); buzz([30, 30, 18]); say(q.word, 0.22);
  burst(s[0], s[1], 20, 520 * U, [0xffd98a, 0xffffff, 0xffb347], { size: 2.6 * U, life: 0.5 }); for (let i = 0; i < 4; i++) { const a = rand(0, 6.28); burst(s[0] + Math.cos(a) * r * 0.55, s[1] + Math.sin(a) * r * 0.4, 5, 330 * U, [0xffd98a, 0xffffff], { size: 2.1 * U, life: 0.42 }); }
  if (!knows) { knows = true; keep({ knows: 1 }); } if (!free) lv.got(step, s[0], s[1], 0xffd98a); if (!lost && places.every((e) => e.full)) { ended = 0; A.want += wrap(K.yaw - A.want); if (free) { const c = saved().made || {}; keep({ made: { ...c, [name]: (c[name] || 0) + 1 }, next: upcoming() }); } else if (!more()) lv.win({ gaadi: 9, rocket: 17, heli: 9 }[name] + 1); }
}
/* ---------- the ride: six golden stars wait for the finished car or helicopter ---------- */
let stars = [], starPic = null;
function spread() { stars = name === "rocket" ? [] : Array.from({ length: 6 }, (_, i) => { const fly = name === "heli", a = (i / 6) * 6.283 + 0.5; return { x: W * (0.5 + (fly ? 0.33 : 0.3) * Math.cos(a)), y: H * ((fly ? 0.4 : 0.66) + (fly ? 0.17 : 0.07) * Math.sin(a)), t: -0.5 - i * 0.14, got: 0 }; }); }
function ride(v, dt) {
  if (!starPic || live.over) return; let left = 0;
  for (const s of stars) {
    s.t += dt; if (s.t < 0) { left++; continue; } const grow = Math.min(1, s.t / 0.35), size = 46 * U * grow * (1 + 0.5 * s.got) * (1 + 0.06 * Math.sin(time * 4 + s.x));
    if (s.got) { s.got += dt * 3; if (s.got < 2) draw(starPic, s.x, s.y - s.got * 40 * U, size * Math.cos(s.got * 7), size, 0, 2 - s.got); continue; } left++;
    glow(s.x, s.y, 42 * U * grow, 0xffc62e, 0.35); draw(starPic, s.x, s.y + Math.sin(time * 2.6 + s.y) * 4 * U, size * (0.82 + 0.18 * Math.cos(time * 3 + s.x)), size);
    if (s.t > 0.3 && Math.hypot(v.x - s.x, (v.y - s.y) * 0.8) < 50 * U) { s.got = 0.01; const n = stars.filter((q) => q.got).length; sfx.pop(0.9 + n * 0.12); buzz(18); burst(s.x, s.y, 16, 420 * U, [0xffd76a, 0xffffff, 0xffb347], { size: 2.6 * U, life: 0.55 }); if (n === stars.length) { for (let i = 0; i < 4; i++) burst(rand(0.2, 0.8) * W, rand(0.25, 0.5) * H, 20, 520 * U, [0xffd76a, 0xffffff, 0xff7a5a, 0x6ad0ff], { size: 3 * U, life: 0.9, up: 120 * U }); say("wah" + (1 + ((Math.random() * 5) | 0)), 0.1); } }
  }
}
let resting = 0, over_ = null;
function movePieces(dt) {
  wait -= dt; noGrab -= dt; if (wait <= 0 && since > 0.5) { if (pieces.length < 3 && queue.length) { supply(); wait = pieces.length < 3 ? 0.28 : 0; } }
  const free = pieces.filter((p) => p.mode === "float");
  // a hand that rests on a piece takes it, without closing the fingers
  resting = 0; ptr.keen = false; let under = null; if (!held && !ptr.grab && ptr.on && noGrab <= 0 && !live && !lost && !ui.panel && !ui.busy) { let bd = 1e9; for (const p of free) if (p.age > 0.35) for (const [x, y] of marks()) { const d = Math.hypot(p.x - x, p.y - y); if (d < bigness(p) + 14 * U && d < bd) { bd = d; under = p; } } } ptr.keen = !!under; resting = linger(under, dt); over_ = under;
  if (held && ptr.soft) { const [q, d] = target(held); if (q && d < 36 * U + 0.33 * radius(held.part)) release(); }
  if (resting >= 1 && over_) take(over_); else if (ptr.grab && !held && noGrab <= 0 && !live && !lost && !ui.panel) { let best = null, bd = 1e9; for (const p of free) { const d = Math.hypot(p.x - ptr.gx, p.y - ptr.gy), far = ptr.held < 0.28 ? bigness(p) + 34 * U * Math.max(1, near()) : bigness(p) * 0.8; if (d < far && d < bd && p.age > 0.35) { bd = d; best = p; } } if (best) take(best);
    // an empty hand on the thing itself turns it round
    else if (ptr.down && !turning && ended < 0 && Math.abs(ptr.gx - A.x) < 165 * U && Math.abs(ptr.gy - A.y) < 135 * U) { turning = { x: ptr.gx, yaw: A.yaw }; sfx.soft(); demo = null; idle = 0; } }
  if (turning) { if (ptr.grab) A.want = turning.yaw + (ptr.gx - turning.x) / (80 * U); else { A.want += clamp(ptr.fx / (80 * U), -7, 7) * 0.22; turning = null; } }
  if (held && ptr.up) { const p = held, [q, d] = target(p); if (q && d < (46 * U + 0.35 * radius(p.part)) * 1.7) fly(p, q); else { held = null; p.mode = "float"; p.vx = clamp(ptr.fx, -1500 * U, 1500 * U); p.vy = clamp(ptr.fy, -1500 * U, 1500 * U); if (Math.hypot(p.vx, p.vy) > 700 * U) sfx.swish(0.5); } }
  for (const p of [...pieces]) {
    p.age += dt; p.a = Math.min(1, p.a + dt * 3);
    if (p.mode === "float") {
      const [hx, hy] = HOMES[p.slot], drift = free || !job ? 0 : job.sway, tx = hx * W + Math.sin(time * 0.9 + p.ph) * 7 * U + Math.sin(time * (0.45 + 0.4 * drift) + p.slot * 2.1) * 0.15 * W * drift, ty = hy * H + Math.sin(time * 1.3 + p.ph * 2) * 8 * U + Math.sin(time * 0.8 + p.slot * 1.7) * 0.035 * H * drift; p.vx += ((tx - p.x) * 26 - p.vx * 6.4) * dt; p.vy += ((ty - p.y) * 26 - p.vy * 6.4) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.k += (small(p.part) - p.k) * go(dt, 4.2);
      if (p.x < 30 * U || p.x > W - 30 * U) { p.vx *= -0.5; p.x = clamp(p.x, 30 * U, W - 30 * U); } p.yaw += dt * (0.55 + Math.min(4, Math.abs(p.vx) * 0.004)); p.Q = between(p.Q, facing(p.yaw, 0.28 + 0.22 * Math.sin(time * 0.7 + p.ph), 0.16 * Math.sin(time * 0.6 + p.ph)), go(dt, 7)); p.spin += p.vs * dt; p.vs *= Math.exp(-dt * 0.7);
    } else if (p.mode === "held") {
      p.t += dt; const f = Math.exp(-dt * 10), px = p.x, py = p.y; p.ox *= f; p.oy *= f; grip(Math.min(2 * bigness(p), 108 * U), G, true); p.x = G[0] + p.ox; p.y = G[1] + p.oy; p.k += (1.09 - p.k) * go(dt, 9);
      const [q, d] = target(p); if (q && d > 2000 * U && !turning && Math.abs(wrap(q.view - A.want)) > 0.3) A.want += wrap(q.view - A.want); const snap = 36 * U + 0.33 * radius(p.part); p.aim = q; const vx = (p.x - px) / Math.max(dt, 0.004), vy = (p.y - py) / Math.max(dt, 0.004); p.sw = (p.sw || 0) + (clamp(-vx * 0.00035 / U, -0.4, 0.4) - (p.sw || 0)) * go(dt, 7); if (p.part === "wheel") { p.vs += (vx * 0.018 / U - p.vs * 0.6) * go(dt, 5); p.spin += p.vs * dt; }
      if (q) { const h = home(q); p.Q = between(p.Q, after(about(0, 0, 1, p.sw), h.Q), go(dt, 8)); if (d < snap * 2.2) { const s = onScreen(q), pull = (1 - d / (snap * 2.2)) * 0.45; p.x += (s[0] - p.x) * pull; p.y += (s[1] - p.y) * pull; } p.near = d < snap * 2.2 && Math.hypot(vx, vy) < 130 * U ? (p.near || 0) + dt : 0; if ((d < snap && p.t > 0.12) || p.near > 0.6) fly(p, q); }
    } else if (p.mode === "fall") { p.vy += 2400 * U * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.yaw += dt * 4; p.Q = facing(p.yaw, 0.4); }
    else {
      p.t += dt / 0.17; const h = home(p.to), s = seen(h.x, h.y, h.z), e = Math.min(1, p.t) ** 2; p.x = p.x0 + (s[0] - p.x0) * e; p.y = p.y0 + (s[1] - p.y0) * e; p.k = p.k0 + (s[2] - p.k0) * e; p.Q = between(p.Q0, h.Q, Math.min(1, p.t * 1.3)); if (p.t >= 1) attach(p);
    }
  }
}
function moveThing(dt) {
  if (job?.turn && !free && ended < 0 && !turning) A.want += job.turn * dt * (held ? 0.35 : 1); if (step && !free) A.x = W / 2 - (1 - ease(since / 0.6)) * W; if (more() && ended > 1) { const a = (ended - 1) ** 2; if (name === "gaadi") A.x = W / 2 + a * 2600 * U; else { A.y = K.cy * H - a * 3000 * U; if (name === "heli") A.x = W / 2 + a * 1200 * U; } }          // in the workshop the next one is waiting
  A.vx += (-A.ox * 190 - A.vx * 11) * dt; A.ox += A.vx * dt; A.vy += ((Math.sin(time * 1.1) * 5 * U - A.oy) * 190 - A.vy * 11) * dt; A.oy += A.vy * dt; A.vr += (-A.roll * 150 - A.vr * 9) * dt; A.roll += A.vr * dt;
  A.yaw += (A.want + (held || turning ? 0 : 0.13 * Math.sin(time * 0.55)) - A.yaw) * go(dt, turning ? 18 : 4.2); A.Q = facing(A.yaw, A.tip, 0); if (A.roll) A.Q = after(about(0, 0, 1, A.roll), A.Q); for (const q of places) { if (q.flash > 0) q.flash = Math.max(0, q.flash - dt * 3.2); if (q.vs) { q.spin += q.vs * dt; q.vs *= Math.exp(-dt * 1.2); } }
}

/* ---------- the drawn hand shows it once ---------- */
function showHow(dt) {
  if (held || turning || live || ended >= 0 || lost || (!free && !lv.ready)) { demo = null; idle = 0; return; } idle += dt; if (!demo && idle > (knows ? 13 : 2.2) && pieces.some((p) => p.mode === "float" && p.age > 1.2) && (!knows || !ptr.on)) { loadDemo(); demo = { t: 0, p: pieces.find((p) => p.mode === "float") }; }
  if (demo) { demo.t += dt; if (demo.t > 3.6 || !pieces.includes(demo.p)) { demo = null; idle = knows ? 0 : 0.6; } }
}
function demoAt() { const p = demo.p, t = demo.t, turned = (q) => (q.view == null ? 0 : Math.abs(wrap(q.view - A.yaw))), q = fits(p).sort((a, b) => turned(a) - turned(b))[0]; if (!q) return null; const s = onScreen(q), a = ease(t / 0.7), b = ease((t - 1.05) / 1.25), x = p.x + (s[0] - p.x) * b, y = p.y + (s[1] - p.y) * b; return { x: x + (1 - a) * 60 * U, y: y + (1 - a) * 190 * U, px: x, py: y, b, closed: t > 0.85 && t < 2.45, a: Math.min(1, t * 3) * clamp((3.2 - t) * 3, 0, 1), q }; }

/* ---------- every picture ---------- */
export function frame(now, dt) {
  if (!m || !K) { begin(now); front(now, dt); cutHand(); if (ready) lv.frame(dt); behind(() => room(0.42, [])); end(); return; } const pass = dt; if (lv.paused) dt = 0; time += dt; since += dt; S.W = W; S.H = H; S.U = U; S.bye = !free && ui.panel; if (!free) lv.hold = since < 0.6 || ended >= 0;
  if (!live) { moveThing(dt); movePieces(dt); showHow(dt); if (ended >= 0) { ended += dt; if (cheer === 0 && ended > 0.55) { cheer = 1; sfx.hitBig(); if (more()) say("wah" + (1 + ((Math.random() * 5) | 0)), 0.1); else say(K.ready, 0.1); for (let i = 0; i < 5; i++) burst(A.x + rand(-130, 130) * U, A.y + rand(-90, 90) * U, 12, 420 * U, [0xffd76a, 0xffffff, 0xff9a3c], { size: 2.8 * U, life: 0.8 }); } if (ended > 0.95 && cheer === 1 && more()) { cheer = 2; (name === "gaadi" ? sfx.vroom : sfx.swish)(0.8); } if (ended > 1.75) { if (more()) { step++; bring(job.things[step].id, { miss: job.things[step].n, look: job.n + step }); } else { A.ox = A.oy = 0; A.roll = 0; A.Q = facing(A.yaw, A.tip); held = null; live = start(S); spread(); if (free) load(upcoming()); } } } }
  else if (fade < 1) { live.move(dt); if (live.over) { fade += dt * 2; if (fade >= 1 && free) { const id = upcoming(); clear([id]); mark(id); bring(id); return; } } }
  moveSmoke(dt); moveParts(dt);
  begin(now); front(now, pass); const dark = live ? live.dim : 0.4, lights = live ? live.lights : [[A.x, A.y, 250 * U, 0xcfe2ff, 0.32 + 0.5 * (ended >= 0 ? ease(ended * 2) : 0)]];
  const list = [], d = demo && demoAt();
  if (live && fade >= 1) {} else if (live) { live.under(); drawSmoke(false); live.list(list); models(list, now, { alpha: 1 - Math.min(1, fade), floor: live.floor, discs: live.discs }); drawSmoke(true); live.lamps(); if (list[0]) ride(list[0], dt); }
  else {
    const s = A.size, o = rotate(A.Q, K.mid), ax = A.x + A.ox, ay = A.y + A.oy, base = { m, x: ax - o[0] * s, y: ay + o[1] * s, z: -o[2] * s, size: s, dye }, come = ease(since / 0.8), pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    draw(pic.dot, ax, ay, 420 * U, 340 * U, 0, 0.3 * come, 0);
    const sit = (part, at, extra, spin) => { const q = rotate(A.Q, [at[0] - K.mid[0], at[1] - K.mid[1], at[2] - K.mid[2]]); let Q = at[3] ? after(A.Q, about(0, 0, 1, at[3])) : A.Q; if (spin) Q = after(Q, about(1, 0, 0, spin)); list.push({ ...base, part, x: ax + q[0] * s, y: ay - q[1] * s, z: q[2] * s, Q, ...extra }); };
    for (const g of K.given) sit(g, NOTHING, { alpha: come });
    for (const q of places) {
      if (q.full) { const e = { tint: q.flash > 0 ? [1, 0.97, 0.88, q.flash * q.flash * 0.6] : null }; sit(q.part, q.at, e, q.spin); q.more?.forEach((x) => sit(x, q.at, e)); }
      else { const mine = held && held.kind === q.kind, near_ = mine && held.aim === q, k = d?.q === q ? 0.9 : mine ? (near_ ? 0.75 + 0.35 * pulse : 0.45 + 0.2 * pulse) : held ? 0.07 : !free && job?.dark ? 0 : 0.17 + 0.05 * Math.sin(time * 1.7), e = { ghost: [...(mine || d?.q === q ? [0.55, 0.88, 1] : [0.42, 0.62, 0.95]), k * come] }; if (k > 0 && (mine || quality.level > 0)) { sit(q.part, q.at, e); q.more?.forEach((x) => sit(x, q.at, e)); } }
    }
    for (const p of pieces) { const Q = p.spin ? after(p.Q, about(1, 0, 0, p.spin)) : p.Q, e = { alpha: p.a, far: p.mode === "float" }; put(list, p.part, p.x, p.y, p.k, Q, e); if (p.more) { const l = list[list.length - 1]; p.more.forEach((x) => list.push({ ...l, part: x })); } }
    if (d && d.closed !== undefined && demo.t > 0.85) { const h = home(d.q), k = small(demo.p.part); put(list, demo.p.part, d.px, d.py, k + (1.02 - k) * d.b, between(demo.p.Q, h.Q, d.b), { alpha: 0.8 * d.a, far: true }); }
    drawSmoke(false); models(list, now, { sweep: ended > 0.35 ? [((ended - 0.35) / 0.75 - 0.5) * W * 1.5, 70 * U, 1.5] : null }); drawSmoke(true);
    if (d) demoHand(d.x, d.y, d.closed, 0.92 * d.a); cutHand();
    if (resting > 0 && resting < 1 && over_) filling(over_.x, over_.y, bigness(over_) * 1.05, resting, 6 * U);
  }
  drawParts(); lv.frame(pass); behind(() => room(dark, lights)); end();
}

/* ---------- for the tests ---------- */
export const test = { lv, plan, choose, get job() { return job; }, get pieces() { return pieces.map((p) => ({ kind: p.kind, x: p.x, y: p.y, r: bigness(p), mode: p.mode, age: p.age })); }, get near() { if (!held) return null; const [q, d] = target(held); return { d, near: held.near, t: held.t, snap: 36 * U + 0.33 * radius(held.part), x: held.x, y: held.y, q: q && onScreen(q), noGrab }; }, get aim() { const t = held && target(held)[0]; return t ? onScreen(t) : null; }, get A() { return A; }, get live() { return live; }, get places() { return places; }, bring: (id) => bring(id), fill(n = 99) { let i = 0; for (const q of places) if (!q.full && i++ < n) { q.full = true; done++; } pieces = []; queue = places.filter((q) => !q.full).map((q) => q.kind); if (!queue.length) ended = 0; }, get model() { return m; } };
export const debug = () => ({ ready: ready && !!m, free, step, lost, lv: lv.debug(), name, done, total: places.length, held: held?.kind || null, turning: !!turning, floating: pieces.filter((p) => p.mode === "float").length, live: !!live, spots: stars.filter((s) => !s.got && s.t > 0.3).map((s) => [Math.round(s.x), Math.round(s.y)]), stars: stars.filter((s) => !s.got).length, over: !!live?.over, ended, demo: !!demo, yaw: A?.want });

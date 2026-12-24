// Jodo: the pieces of a car, a rocket or a helicopter float in the air. The hand takes them, near its place a piece snaps in.
// When the last one sits, the thing comes to life (vahan.js) and then the pieces of the next one arrive.
import { stage, begin, end, room, draw, glow, pic, fingers, openFingers } from "../engine/gl.js";
import { loadModel, dropModel, closeModels, models, facing, about, after, between, rotate, seen, lens } from "../engine/model.js";
import { ptr, holding, grip, near } from "../engine/pointer.js";
import { quality } from "../engine/quality.js";
import { el } from "../engine/ui.js";
import { burst, moveParts, drawParts, clearParts } from "../engine/parts.js";
import { moveSmoke, drawSmoke, dropSmoke, clearSmoke, readySmoke } from "../engine/smoke.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { buzz } from "../core.js";
import { THINGS, start, warm, dropVahan } from "./vahan.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), go = (dt, k) => 1 - Math.exp(-dt * k), wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const LINE = Object.keys(THINGS), KEY = "shahzad.jodo", HOMES = [[0.21, 0.70], [0.79, 0.71], [0.5, 0.845]], NOTHING = [0, 0, 0, 0];
const ICON = {
  gaadi: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M3 20v-5l4-1 3-6h11l1 6 6 1.5V20"/><path d="M12.5 20h7M10 14h12M16 8v6"/><circle cx="8.5" cy="21.5" r="3.7"/><circle cx="23" cy="21.5" r="3.7"/></svg>',
  rocket: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M16 3c4 4 5 8 5 12v7H11v-7c0-4 1-8 5-12z"/><circle cx="16" cy="12.5" r="2"/><path d="M11 16l-4 5v4l4-3M21 16l4 5v4l-4-3M14 25.5v3.5M18 25.5v3.5"/></svg>',
  heli: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M4 7h22M15 7v4"/><path d="M8 17c0-4 3-6 7-6h3c2 0 3 1 3.5 3l8.5-1.5V17l-8 1.5c-1 2.5-3 3.5-6 3.5h-3c-3 0-5-2-5-5z"/><path d="M8.5 16.5H14V11.5M7 26h15M11 22.5v3.5M18 22.5v3.5"/></svg>',
};
let W = 0, H = 0, U = 1, alive = false, m = null, K = null, name = "", dye = null, places = [], pieces = [], queue = [], held = null, live = null, A = null, S = null, turning = null;
let time = 0, since = 0, wait = 0, noGrab = 0, done = 0, ended = -1, asked = 0, knows = false, idle = 0, demo = null, buttons = {}, spare = null, fade = 0, cheer = 0;

/* ---------- one thing after the other ---------- */
function layout() { W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); if (K && A && !live) { A.size = K.size * U; A.x = W / 2; A.y = K.cy * H; } }
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...o })); } catch {} };
async function bring(id, tell = true) {
  const me = ++asked; for (const k in buttons) buttons[k].classList.toggle("on", k === id); keep({ next: id }); let n;
  if (spare?.name === id) { n = spare; spare = null; } else { try { n = await loadModel(id); } catch { if (me === asked && alive && !m) setTimeout(() => alive && me === asked && bring(id, tell), 2500); return; } }
  if (!alive || me !== asked) { dropModel(n); return; } if (m && m !== n) dropModel(m); m = n; name = id; K = THINGS[id];
  const count = (saved().made || {})[id] || 0; dye = K.dyes[count % K.dyes.length]; live = null; ended = -1; done = 0; held = null; since = 0; wait = 0; clearSmoke(); fade = 0; idle = 0; demo = null; cheer = 0; turning = null;
  A = { x: W / 2, y: K.cy * H, size: K.size * U, yaw: K.yaw + 1.1, want: K.yaw, tip: K.tip, ox: 0, oy: 0, vx: 0, vy: 0, roll: 0, vr: 0, Q: facing(K.yaw, K.tip) }; S = { m, K, A, dye, W, H, U };
  places = K.places.map(([part, at, view, word, more]) => ({ kind: part, part: K.shape?.[part] || part, at, view, word, more, full: false, flash: 0 })); pieces = []; queue = [...K.order]; if (tell) say(K.next, 0.35);
}
const upcoming = () => LINE[(LINE.indexOf(name) + 1) % LINE.length];
export async function open() {
  alive = true; time = 0; knows = !!saved().knows; layout(); clearParts(); readySmoke(); openFingers(); warm(); loadVoice("jodo"); loadVoice("wah"); if (!knows) loadDemo();
  const box = el("div.sets"); buttons = {}; for (const id of LINE) buttons[id] = el("button.round", { label: id, html: ICON[id], point: true, air: () => { if (id !== name || live) { sfx.soft(); bring(id); } } }, box);
  const first = saved().next; await bring(THINGS[first] ? first : LINE[0], false);
}
export function close() { alive = false; asked++; hush(); clearParts(); dropSmoke(); dropDemo(); dropVahan(); dropModel(m); dropModel(spare); m = spare = live = K = null; pieces = []; places = []; held = null; closeModels(); }
export const resize = () => layout();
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
function take(p) { held = p; p.mode = "held"; grip(Math.min(2 * bigness(p), 108 * U), G); p.ox = p.x - G[0]; p.oy = p.y - G[1]; p.t = 0; sfx.pick(); buzz(12); idle = 0; demo = null;
  // the thing turns so that a free place for this piece looks at us
  const free = fits(p); if (free.length && !free.some((q) => q.view == null || Math.abs(wrap(q.view - A.want)) < 0.3)) A.want += wrap(free[0].view - A.want); }
const G = [0, 0];
function target(p) { let best = null, bd = 1e9; const free = fits(p); for (const q of free) { const s = onScreen(q), away = q.view != null && Math.abs(wrap(q.view - A.yaw)) > 0.9 ? 90 * U : 0, d = Math.hypot(s[0] - p.x, s[1] - p.y) + away; if (d < bd) { bd = d; best = q; } } return [best, bd]; }
function fly(p, q) { if (held === p) held = null; noGrab = 0.35; p.mode = "fly"; p.t = 0; p.to = q; q.coming = true; p.x0 = p.x; p.y0 = p.y; p.k0 = p.k; p.Q0 = p.Q; sfx.swish(0.35); }
function attach(p) {
  const q = p.to; q.full = true; q.coming = false; q.flash = 1; q.spin = p.spin; q.vs = p.vs; pieces.splice(pieces.indexOf(p), 1); wait = 0.3; done++; idle = 0; const s = onScreen(q), r = radius(q.part), heavy = clamp(r / (150 * U), 0.35, 1);
  A.vx += clamp((p.x0 - s[0]) * -3, -260 * U, 260 * U); A.vy += (90 + 170 * heavy) * U * (s[1] < A.y ? 1 : -0.6); A.vr += clamp((s[0] - A.x) / (130 * U), -1, 1) * 0.9 * heavy;
  if (q.part === "wheel") sfx.ratchet(); sfx.clunk(0.45 + 0.55 * heavy); buzz([30, 30, 18]); say(q.word, 0.22);
  burst(s[0], s[1], 20, 520 * U, [0xffd98a, 0xffffff, 0xffb347], { size: 2.6 * U, life: 0.5 }); for (let i = 0; i < 4; i++) { const a = rand(0, 6.28); burst(s[0] + Math.cos(a) * r * 0.55, s[1] + Math.sin(a) * r * 0.4, 5, 330 * U, [0xffd98a, 0xffffff], { size: 2.1 * U, life: 0.42 }); }
  if (!knows) { knows = true; keep({ knows: 1 }); } if (places.every((e) => e.full)) { ended = 0; A.want += wrap(K.yaw - A.want); const c = saved().made || {}; keep({ made: { ...c, [name]: (c[name] || 0) + 1 }, next: upcoming() }); }
}
function movePieces(dt) {
  wait -= dt; noGrab -= dt; if (wait <= 0 && since > 0.5) { if (pieces.length < 3 && queue.length) { supply(); wait = pieces.length < 3 ? 0.28 : 0; } }
  const free = pieces.filter((p) => p.mode === "float");
  if (ptr.grab && !held && noGrab <= 0 && !live) { let best = null, bd = 1e9; for (const p of free) { const d = Math.hypot(p.x - ptr.gx, p.y - ptr.gy), far = ptr.down ? bigness(p) + 30 * U * near() : bigness(p) * 0.8; if (d < far && d < bd && p.age > 0.35) { bd = d; best = p; } } if (best) take(best);
    // an empty hand on the thing itself turns it round
    else if (ptr.down && !turning && ended < 0 && Math.abs(ptr.gx - A.x) < 165 * U && Math.abs(ptr.gy - A.y) < 135 * U) { turning = { x: ptr.gx, yaw: A.yaw }; sfx.soft(); demo = null; idle = 0; } }
  if (turning) { if (ptr.grab) A.want = turning.yaw + (ptr.gx - turning.x) / (80 * U); else { A.want += clamp(ptr.fx / (80 * U), -7, 7) * 0.22; turning = null; } }
  if (held && ptr.up) { const p = held, [q, d] = target(p); if (q && d < (46 * U + 0.35 * radius(p.part)) * 1.35) fly(p, q); else { held = null; p.mode = "float"; p.vx = clamp(ptr.fx, -1500 * U, 1500 * U); p.vy = clamp(ptr.fy, -1500 * U, 1500 * U); if (Math.hypot(p.vx, p.vy) > 700 * U) sfx.swish(0.5); } }
  for (const p of [...pieces]) {
    p.age += dt; p.a = Math.min(1, p.a + dt * 3);
    if (p.mode === "float") {
      const [hx, hy] = HOMES[p.slot], tx = hx * W + Math.sin(time * 0.9 + p.ph) * 7 * U, ty = hy * H + Math.sin(time * 1.3 + p.ph * 2) * 8 * U; p.vx += ((tx - p.x) * 26 - p.vx * 6.4) * dt; p.vy += ((ty - p.y) * 26 - p.vy * 6.4) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.k += (small(p.part) - p.k) * go(dt, 4.2);
      if (p.x < 30 * U || p.x > W - 30 * U) { p.vx *= -0.5; p.x = clamp(p.x, 30 * U, W - 30 * U); } p.yaw += dt * (0.55 + Math.min(4, Math.abs(p.vx) * 0.004)); p.Q = between(p.Q, facing(p.yaw, 0.28 + 0.22 * Math.sin(time * 0.7 + p.ph), 0.16 * Math.sin(time * 0.6 + p.ph)), go(dt, 7)); p.spin += p.vs * dt; p.vs *= Math.exp(-dt * 0.7);
    } else if (p.mode === "held") {
      p.t += dt; const f = Math.exp(-dt * 10), px = p.x, py = p.y; p.ox *= f; p.oy *= f; grip(Math.min(2 * bigness(p), 108 * U), G); p.x = G[0] + p.ox; p.y = G[1] + p.oy; p.k += (1.09 - p.k) * go(dt, 9);
      const [q, d] = target(p), snap = 30 * U + 0.27 * radius(p.part); p.aim = q; const vx = (p.x - px) / Math.max(dt, 0.004), vy = (p.y - py) / Math.max(dt, 0.004); p.sw = (p.sw || 0) + (clamp(-vx * 0.00035 / U, -0.4, 0.4) - (p.sw || 0)) * go(dt, 7); if (p.part === "wheel") { p.vs += (vx * 0.018 / U - p.vs * 0.6) * go(dt, 5); p.spin += p.vs * dt; }
      if (q) { const h = home(q); p.Q = between(p.Q, after(about(0, 0, 1, p.sw), h.Q), go(dt, 8)); if (d < snap * 2.2) { const s = onScreen(q), pull = (1 - d / (snap * 2.2)) * 0.45; p.x += (s[0] - p.x) * pull; p.y += (s[1] - p.y) * pull; } if (d < snap && p.t > 0.12) fly(p, q); }
    } else {
      p.t += dt / 0.17; const h = home(p.to), s = seen(h.x, h.y, h.z), e = Math.min(1, p.t) ** 2; p.x = p.x0 + (s[0] - p.x0) * e; p.y = p.y0 + (s[1] - p.y0) * e; p.k = p.k0 + (s[2] - p.k0) * e; p.Q = between(p.Q0, h.Q, Math.min(1, p.t * 1.3)); if (p.t >= 1) attach(p);
    }
  }
}
function moveThing(dt) {
  A.vx += (-A.ox * 190 - A.vx * 11) * dt; A.ox += A.vx * dt; A.vy += ((Math.sin(time * 1.1) * 5 * U - A.oy) * 190 - A.vy * 11) * dt; A.oy += A.vy * dt; A.vr += (-A.roll * 150 - A.vr * 9) * dt; A.roll += A.vr * dt;
  A.yaw += (A.want + (held || turning ? 0 : 0.13 * Math.sin(time * 0.55)) - A.yaw) * go(dt, turning ? 18 : 4.2); A.Q = facing(A.yaw, A.tip, 0); if (A.roll) A.Q = after(about(0, 0, 1, A.roll), A.Q); for (const q of places) { if (q.flash > 0) q.flash = Math.max(0, q.flash - dt * 3.2); if (q.vs) { q.spin += q.vs * dt; q.vs *= Math.exp(-dt * 1.2); } }
}

/* ---------- the drawn hand shows it once ---------- */
function showHow(dt) {
  if (held || turning || live || ended >= 0) { demo = null; idle = 0; return; } idle += dt; if (!demo && idle > (knows ? 13 : 2.2) && pieces.some((p) => p.mode === "float" && p.age > 1.2) && (!knows || !ptr.on)) { loadDemo(); demo = { t: 0, p: pieces.find((p) => p.mode === "float") }; }
  if (demo) { demo.t += dt; if (demo.t > 3.6 || !pieces.includes(demo.p)) { demo = null; idle = knows ? 0 : 0.6; } }
}
function demoAt() { const p = demo.p, t = demo.t, turned = (q) => (q.view == null ? 0 : Math.abs(wrap(q.view - A.yaw))), q = fits(p).sort((a, b) => turned(a) - turned(b))[0]; if (!q) return null; const s = onScreen(q), a = ease(t / 0.7), b = ease((t - 1.05) / 1.25), x = p.x + (s[0] - p.x) * b, y = p.y + (s[1] - p.y) * b; return { x: x + (1 - a) * 60 * U, y: y + (1 - a) * 190 * U, px: x, py: y, b, closed: t > 0.85 && t < 2.45, a: Math.min(1, t * 3) * clamp((3.2 - t) * 3, 0, 1), q }; }

/* ---------- every picture ---------- */
export function frame(now, dt) {
  if (!m || !K) { begin(now); room(0.42, []); end(); return; } time += dt; since += dt; S.W = W; S.H = H; S.U = U;
  if (!live) { moveThing(dt); movePieces(dt); showHow(dt); if (ended >= 0) { ended += dt; if (cheer === 0 && ended > 0.55) { cheer = 1; sfx.hitBig(); say(K.ready, 0.1); for (let i = 0; i < 5; i++) burst(A.x + rand(-130, 130) * U, A.y + rand(-90, 90) * U, 12, 420 * U, [0xffd76a, 0xffffff, 0xff9a3c], { size: 2.8 * U, life: 0.8 }); } if (ended > 1.75) { A.ox = A.oy = 0; A.roll = 0; A.Q = facing(A.yaw, A.tip); held = null; live = start(S); getNext(); } } }
  else { live.move(dt); if (live.over) { fade += dt * 2; if (fade >= 1) { bring(upcoming()); return; } } }
  moveSmoke(dt); moveParts(dt);
  begin(now); const lights = live ? live.lights : [[A.x, A.y, 250 * U, 0xcfe2ff, 0.32 + 0.5 * (ended >= 0 ? ease(ended * 2) : 0)]]; room(live ? live.dim : 0.4, lights);
  const list = [], d = demo && demoAt();
  if (live) { live.under(); drawSmoke(false); live.list(list); models(list, now, { alpha: 1 - Math.min(1, fade), floor: live.floor, discs: live.discs }); drawSmoke(true); live.lamps(); }
  else {
    const s = A.size, o = rotate(A.Q, K.mid), ax = A.x + A.ox, ay = A.y + A.oy, base = { m, x: ax - o[0] * s, y: ay + o[1] * s, z: -o[2] * s, size: s, dye }, come = ease(since / 0.8), pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    draw(pic.dot, ax, ay, 420 * U, 340 * U, 0, 0.3 * come, 0);
    const sit = (part, at, extra, spin) => { const q = rotate(A.Q, [at[0] - K.mid[0], at[1] - K.mid[1], at[2] - K.mid[2]]); let Q = at[3] ? after(A.Q, about(0, 0, 1, at[3])) : A.Q; if (spin) Q = after(Q, about(1, 0, 0, spin)); list.push({ ...base, part, x: ax + q[0] * s, y: ay - q[1] * s, z: q[2] * s, Q, ...extra }); };
    for (const g of K.given) sit(g, NOTHING, { alpha: come });
    for (const q of places) {
      if (q.full) { const e = { tint: q.flash > 0 ? [1, 0.97, 0.88, q.flash * q.flash * 0.6] : null }; sit(q.part, q.at, e, q.spin); q.more?.forEach((x) => sit(x, q.at, e)); }
      else { const mine = held && held.kind === q.kind, near_ = mine && held.aim === q, k = d?.q === q ? 0.9 : mine ? (near_ ? 0.75 + 0.35 * pulse : 0.45 + 0.2 * pulse) : held ? 0.07 : 0.17 + 0.05 * Math.sin(time * 1.7), e = { ghost: [...(mine || d?.q === q ? [0.55, 0.88, 1] : [0.42, 0.62, 0.95]), k * come] }; if (mine || quality.level > 0) { sit(q.part, q.at, e); q.more?.forEach((x) => sit(x, q.at, e)); } }
    }
    for (const p of pieces) { const Q = p.spin ? after(p.Q, about(1, 0, 0, p.spin)) : p.Q, e = { alpha: p.a, far: p.mode === "float" }; put(list, p.part, p.x, p.y, p.k, Q, e); if (p.more) { const l = list[list.length - 1]; p.more.forEach((x) => list.push({ ...l, part: x })); } }
    if (d && d.closed !== undefined && demo.t > 0.85) { const h = home(d.q), k = small(demo.p.part); put(list, demo.p.part, d.px, d.py, k + (1.02 - k) * d.b, between(demo.p.Q, h.Q, d.b), { alpha: 0.8 * d.a, far: true }); }
    drawSmoke(false); models(list, now, { sweep: ended > 0.35 ? [((ended - 0.35) / 0.75 - 0.5) * W * 1.5, 70 * U, 1.5] : null }); drawSmoke(true);
    if (held) { const r = Math.min(bigness(held), 130 * U); fingers(holding(), [held.x, held.y, r * 1.35]); }
  }
  drawParts(); if (d) demoHand(d.x, d.y, d.closed, 0.92 * d.a); end();
}
async function getNext() { const id = upcoming(); if (spare?.name === id) return; dropModel(spare); spare = null; try { const n = await loadModel(id); if (alive && !spare && name !== id) spare = n; else dropModel(n); } catch {} }

/* ---------- for the tests ---------- */
export const test = { get pieces() { return pieces.map((p) => ({ kind: p.kind, x: p.x, y: p.y, r: bigness(p), mode: p.mode, age: p.age })); }, get aim() { const t = held && target(held)[0]; return t ? onScreen(t) : null; }, get A() { return A; }, get live() { return live; }, get places() { return places; }, bring, fill(n = 99) { let i = 0; for (const q of places) if (!q.full && i++ < n) { q.full = true; done++; } pieces = []; queue = places.filter((q) => !q.full).map((q) => q.kind); if (!queue.length) ended = 0; }, get model() { return m; } };
export const debug = () => ({ ready: !!m, name, done, total: places.length, held: held?.kind || null, turning: !!turning, floating: pieces.filter((p) => p.mode === "float").length, live: !!live, over: !!live?.over, ended, demo: !!demo, yaw: A?.want });

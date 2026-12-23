// Writing in the air. A letter hangs in the room as an empty glass tube. The finger runs along it and it
// catches light, stroke by stroke, in the order children learn. A finished letter stays exactly where it
// is until it is thrown away or wiped off; then the next one comes. Nothing here can go wrong or be lost.
import { stage, begin, end, shine, glow, draw, pic, room, flush, fingers, drop } from "../engine/gl.js";
import { mesh, drawMesh, dropMesh, even, calm, curve } from "../engine/ink.js";
import { ptr, holding, near } from "../engine/pointer.js";
import { part, burst, moveParts, drawParts, clearParts, SPARK } from "../engine/parts.js";
import { json, picture } from "../engine/assets.js";
import { el, ui, hud, layoutChanged } from "../engine/ui.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { SETS } from "./words.js";

const COLOURS = [[0x18d2ff, 0x3b82ff], [0xff2f7d, 0xff7438], [0x36ff8e, 0x10d8c8], [0xffc31c, 0xff7a18], [0xa66bff, 0xff4fd2], [0xff4438, 0xff2f9a], [0x4df0ff, 0x36ff8e], [0xffe14a, 0xffa01e]];
const rand = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let glyphs = null, set = null, setName = "", at = 0, L = null, phase = "", t0 = 0, time = 0, idle = 0, moved = 0, helped = false, hintPic = null, hintAt = null, things = [], pics = new Map(), strip = null, nextBtn = null, doneSet = new Set(), alive = false, last = { x: 0, y: 0, on: false }, streak = 0;

/* ---------- building a letter ---------- */
function shape(keys) {                                      // letters side by side, as lines of points
  const out = []; let x = 0;
  for (const k of keys) {
    const g = glyphs[k].map((s) => { const p = []; for (let i = 0; i < s.length; i += 2) p.push([s[i], s[i + 1]]); return p; }); let a = 1e9, b = -1e9;
    for (const s of g) for (const p of s) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); }
    for (const s of g) out.push(s.map((p) => [p[0] - a + x, p[1]])); x += b - a + 26;
  }
  return out;
}
function build(i) {
  free(); at = (i + set.items.length) % set.items.length; const it = set.items[at], raw = shape(it.keys), W = stage.W, H = stage.H;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of raw) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = Math.min(W * 0.72, 460), bh = Math.min(H * 0.40, 470), k = Math.min(bw / Math.max(x1 - x0, 20), bh / Math.max(y1 - y0, 20), (bh / 100) * 1.2), R = clamp(5.2 * k, 9, 20), cx = W / 2, cy = H * 0.385;
  const ox = cx - ((x0 + x1) / 2) * k, oy = cy - ((y0 + y1) / 2) * k, [c0, c1] = COLOURS[at % COLOURS.length];
  L = { it, R, cx, cy, w: (x1 - x0) * k, h: (y1 - y0) * k, c0, c1, dx: 0, dy: 0, vx: 0, vy: 0, held: false, a: 0, n: 0, flash: 0, strokes: raw.map((s) => {
    let p = s.map(([x, y]) => [ox + x * k, oy + y * k]); const dot = p.length === 1; if (dot) p = [p[0], [p[0][0] + 0.5, p[0][1]]]; else p = calm(even(curve(p), 5), Math.round(2 * (R * 0.8 / 5) ** 2));
    return line(p, dot, R);
  }) };
  phase = "in"; t0 = time; idle = 0; moved = 0; things = []; paintStrip(); nextBtn.classList.remove("show");
  want(it); want(set.items[(at + 1) % set.items.length]);
}
function line(p, dot, R) { const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, cum, len: cum[cum.length - 1], dot, prog: 0, lit: 0, done: false, tick: 0, flick: 0, m: mesh([p], R) }; }
function free() { if (!L) return; L.strokes.forEach((s) => dropMesh(s.m)); L = null; }
function want(it) { if (it.pic && !pics.has(it.pic)) { pics.set(it.pic, null); picture(`things/${it.pic}.webp`).then((r) => { if (alive) pics.set(it.pic, r); else drop(r); }).catch(() => pics.delete(it.pic)); } }
const pointAt = (s, d) => { d = clamp(d, 0, s.len); let i = 1; while (i < s.cum.length - 1 && s.cum[i] < d) i++; const a = s.p[i - 1], b = s.p[i], f = (d - s.cum[i - 1]) / (s.cum[i] - s.cum[i - 1] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };

/* ---------- the finger on the glass ---------- */
function trace(dt) {
  const s = L.strokes[L.n]; if (!s) return;
  const help = Math.min(1, Math.max(0, idle - 5) / 8), tol = Math.max(30, L.R * 2.9) * near() * (1 + help * 0.7), look = Math.max(80, L.R * 6) * (1 + help);
  if (!ptr.on || ui.busy || ptr.sign === "fist") { idle += dt; last.on = false; return; }
  const fx = last.on ? last.x : ptr.x, fy = last.on ? last.y : ptr.y, n = Math.min(24, Math.ceil(Math.hypot(ptr.x - fx, ptr.y - fy) / 9) || 1), before = s.prog;
  for (let q = 1; q <= n; q++) {
    const x = fx + ((ptr.x - fx) * q) / n, y = fy + ((ptr.y - fy) * q) / n;
    if (s.dot) { if (Math.hypot(x - s.p[0][0], y - s.p[0][1]) < tol * 1.1) s.prog = s.len; continue; }
    let best = tol, bs = -1; for (let i = 0; i < s.p.length; i++) { const c = s.cum[i]; if (c < s.prog - 12) continue; if (c > s.prog + look) break; const d = Math.hypot(x - s.p[i][0], y - s.p[i][1]) + Math.abs(c - s.prog) * 0.12; if (d < best) { best = d; bs = c; } }
    // a ring may be drawn either way round
    if (bs < s.prog + 4 && s.prog < s.len * 0.06 && Math.hypot(s.p[0][0] - s.p[s.p.length - 1][0], s.p[0][1] - s.p[s.p.length - 1][1]) < L.R * 2) for (let i = 0; i < s.p.length; i++) { const c = s.len - s.cum[i]; if (c > 26 && c < look && Math.hypot(x - s.p[i][0], y - s.p[i][1]) < tol * 0.6) { flip(s); break; } }
    if (bs > s.prog) s.prog = bs;
  }
  last = { x: ptr.x, y: ptr.y, on: true };
  if (s.prog > before + 0.5) {
    idle = 0; moved += s.prog - before; if (moved > 60) helped = true;
    s.tick += s.prog - before; if (s.tick > 34) { s.tick = 0; sfx.glint(s.prog / s.len); }
    const [x, y] = pointAt(s, s.prog); for (let i = 0; i < 1 + (s.prog - before) * 0.28; i++) part(x, y, rand(-1, 1) * 300, rand(-360, 90), rand(0.25, 0.8), rand(1.5, 3.4), Math.random() < 0.5 ? L.c0 : 0xfff0c0, SPARK, 1100, 1.4);
  } else idle += dt;
  if (s.prog >= s.len - Math.max(10, L.R * 0.9)) { s.done = true; s.prog = s.len; L.n++; idle = 0; s.flick = 0.26; sfx.ignite(); buzz?.(12); if (L.n >= L.strokes.length) complete(); }
}
function flip(s) { const p = s.p.slice().reverse(); dropMesh(s.m); Object.assign(s, line(p, false, L.R)); s.prog = 5; }
function complete() {
  phase = "done"; t0 = time; L.flash = 1; streak++; sfx.hitBig(); buzz?.(45);
  for (const s of L.strokes) for (let i = 0; i < 16; i++) { const [x, y] = pointAt(s, rand(0, s.len)), a = Math.atan2(y - L.cy, x - L.cx) + rand(-0.5, 0.5), v = rand(200, 780); part(x, y, Math.cos(a) * v, Math.sin(a) * v - 120, rand(0.5, 1.2), rand(1.5, 3.4), Math.random() < 0.6 ? L.c0 : 0xffffff, SPARK, 700, 1.5); }
  doneSet.add(at); try { localStorage.setItem("shahzad.likho." + setName, [...doneSet].join(",")); } catch {}
  const v = say(L.it.say, 0.35); if (doneSet.size === set.items.length || streak % 5 === 0) setTimeout(() => alive && phase === "done" && say("wah" + (1 + ((Math.random() * 5) | 0))), (v + 0.9) * 1000);
  paintStrip(); setTimeout(() => alive && phase === "done" && nextBtn.classList.add("show"), 1300);
}

/* ---------- the thing that goes with the letter: it can be picked up and thrown ---------- */
function bring() {
  const it = L.it, r = pics.get(it.pic); if (!r || things.length) return;
  const W = stage.W, H = stage.H, n = it.count || 1, room_ = Math.min(H * 0.205, 210), y = H * 0.745;
  if (n === 1) { things.push(thing(r, W / 2, y, room_, 0)); return; }
  const cols = n <= 3 ? n : n <= 6 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 7, rows = Math.ceil(n / cols), c = Math.min((W * 0.88) / cols, (H * 0.24) / rows);
  for (let i = 0; i < n; i++) { const row = (i / cols) | 0, inRow = Math.min(cols, n - row * cols); things.push(thing(r, W / 2 + ((i % cols) - (inRow - 1) / 2) * c, y + (row - (rows - 1) / 2) * c, c * 0.9, 0.25 + i * (n > 10 ? 0.12 : 0.3), i)); }
}
const thing = (r, x, y, size, wait, i = 0) => { const k = size / Math.max(r.w, r.h); return { r, x, y, hx: x, hy: y, w: r.w * k, h: r.h * k, size, wait, i, t: -1, vx: 0, vy: 0, rot: 0, vr: 0, held: false, loose: false, sx: 0 }; };
let carried = null;
function moveThings(dt) {
  if (ptr.down && !ui.busy) { let b = null, bd = 1e9; for (const o of things) if (o.t > 0.1) { const d = Math.hypot(o.x - ptr.gx, o.y - ptr.gy); if (d < Math.max(o.size * 0.62, 46 * near()) && d < bd) { b = o; bd = d; } } if (b) { carried = b; b.held = true; b.loose = false; b.ox = b.x - ptr.gx; b.oy = b.y - ptr.gy; sfx.pop(0.7); buzz?.(8); } }
  if (carried && !ptr.grab) { const o = carried; carried = null; o.held = false; o.loose = true; o.vx = ptr.fx; o.vy = ptr.fy; o.vr = clamp(ptr.fx * 0.006, -9, 9); if (Math.hypot(o.vx, o.vy) > 500) sfx.swish(0.8); }
  for (const o of things) {
    if (o.t < 0) { o.wait -= dt; if (o.wait <= 0) { o.t = 0; if (L.it.count > 1) sfx.ding(o.i); else sfx.pop(); burst(o.x, o.y, 10, 260, [0xffffff, L.c0], { life: 0.45, size: 2 }); } continue; }
    o.t += dt; const px = o.x;
    if (o.held) { o.ox *= Math.exp(-dt * 9); o.oy *= Math.exp(-dt * 9); o.x = ptr.gx + o.ox; o.y = ptr.gy + o.oy; o.rot += (clamp((o.x - px) / Math.max(dt, 0.001) * 0.0007, -0.6, 0.6) - o.rot) * Math.min(1, dt * 9); }
    else if (o.loose) { o.vy += 1900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; if (o.x < o.size * 0.4 && o.vx < 0 || o.x > stage.W - o.size * 0.4 && o.vx > 0) { o.vx *= -0.6; o.vr *= -0.6; sfx.thud(0.5); } if (o.y > stage.H + o.size) { o.loose = false; o.t = -1; o.wait = 0.5; o.x = o.hx; o.y = o.hy; o.rot = 0; } }
  }
}

/* ---------- one frame ---------- */
const lights = [];
export function frame(now, dt) {
  time += dt; const W = stage.W, H = stage.H; moveParts(dt);
  if (L && phase === "in") { L.a = Math.min(1, (time - t0) / 0.45); if (L.a >= 1) { phase = "write"; if (at === 0 || !helped) idle = 1.2; } }
  if (phase === "write") trace(dt); else last.on = false;
  if (phase === "done") {
    if (time - t0 > 0.55) bring();
    if (L.held) { if (ptr.grab) { L.dx = ptr.gx - L.gx; L.dy = ptr.gy - L.gy; } else away(ptr.fx, ptr.fy); }
    else if (time - t0 > 0.8 && ptr.on && !ui.busy && !carried) {
      const inside = (x, y, m) => Math.abs(x - L.cx) < L.w / 2 + m && Math.abs(y - L.cy) < L.h / 2 + m;
      if (ptr.down && inside(ptr.gx, ptr.gy, 26)) { L.held = true; L.gx = ptr.gx; L.gy = ptr.gy; sfx.clinkGlass(); buzz?.(10); }
      else if (!ptr.grab && Math.hypot(ptr.cvx, ptr.cvy) > Math.max(900, W * 2.3) && ptr.seen > 0.25 && inside(ptr.cx, ptr.cy, 60)) away(ptr.cvx, ptr.cvy);
    }
  }
  if (L) moveThings(dt);
  if (phase === "out") { L.vy += 900 * dt; L.dx += L.vx * dt; L.dy += L.vy * dt; L.a = Math.max(0, 1 - (time - t0) / 0.75); if (Math.random() < 0.9) for (let i = 0; i < 3; i++) { const s = L.strokes[(Math.random() * L.strokes.length) | 0], [x, y] = pointAt(s, rand(0, s.len)); part(x + L.dx, y + L.dy, L.vx * 0.3 + rand(-120, 120), L.vy * 0.3 + rand(-160, 60), rand(0.3, 0.8), rand(1.2, 2.8), L.c0, SPARK, 600, 1); } if (L.a <= 0) build(at + 1); }

  /* light in the room: the camera picture is darker away from the glowing glass */
  lights.length = 0; const S = L ? L.strokes : []; let total = 0; for (const s of S) { s.lit += (s.prog - s.lit) * Math.min(1, dt * 22); if (s.flick > 0) s.flick -= dt; total += s.len; }
  const off = (s) => s.flick > 0 && ((s.flick * 23) | 0) % 2 === 1;
  if (L) { L.flash = Math.max(0, L.flash - dt * 1.9); for (const s of S) if (s.lit > 8 && !off(s)) for (let d = Math.min(60, s.lit / 2); d < s.lit; d += 130) { const [x, y] = pointAt(s, d); lights.push([x + L.dx, y + L.dy, 210, L.c0, (0.34 + L.flash * 0.7) * L.a * Math.min(1, s.lit / 90)]); } }
  const writing = phase === "write" && ptr.on && !ui.busy && ptr.sign !== "fist", hot = writing && idle < 0.12;
  if (writing) lights.push([ptr.x, ptr.y, hot ? 190 : 120, L.c0, hot ? 0.75 : 0.3]);
  begin(now); room(0.60 - 0.12 * (L ? L.flash : 0), lights);

  if (L) {
    const lamp = writing ? [ptr.x, ptr.y, hot ? 1 : 0.65] : [0, 0, 0], o = { c0: L.c0, c1: L.c1, x: L.dx, y: L.dy, a: L.a, lamp };
    for (const s of S) drawMesh(s.m, { ...o, lit: off(s) ? 0 : s.lit > s.len - 1 ? 1e9 : s.lit > 1 ? s.lit : -9 });
    shine(() => { for (const s of S) if (s.lit > 1 && !off(s)) drawMesh(s.m, { ...o, lit: s.lit > s.len - 1 ? 1e9 : s.lit, glowing: true, a: L.a * (0.8 + L.flash * 0.9) }); if (hot) glow(ptr.x, ptr.y, 34, L.c0, 1); }, 1.35 + L.flash);
    if (phase === "write") guide(dt);
  }
  for (const o of things) if (o.t >= 0) { const k = pop(o.t), a = Math.min(1, o.t * 8); if (!o.loose && !o.held) draw(pic.dot, o.x, o.y + o.h * 0.56, o.w * 1.05 * k, o.h * 0.2, 0, 0.42 * a, 0); draw(o.r, o.x, o.y, o.w * k, o.h * k, o.rot, a); }
  drawParts();
  if (carried) fingers(holding(), [carried.x, carried.y, carried.size * 0.6]);
  if (ptr.on && phase !== "in") tip(hot, writing);
  end();
}
const pop = (t) => (t > 0.5 ? 1 : 1 - Math.exp(-t * 11) * Math.cos(t * 17));
function tip(hot, writing) {                               // the light on the fingertip
  const f = 0.85 + 0.15 * Math.sin(stage.t * 0.05) * Math.sin(stage.t * 0.031), c = L ? L.c0 : 0xffffff, k = hot ? 1.5 : writing ? 1 : 0.7;
  glow(ptr.x, ptr.y, 30 * k * f, c, 0.75); glow(ptr.x, ptr.y, 9 * k, 0xffffff, 1);
  if (hot) for (const r of [0.6, 2.2]) draw(pic.dot, ptr.x, ptr.y, 130 * f, 5, r + stage.t * 0.0007, 0.9, 0xffffff, 1);
}
/** Shows without words where to begin and which way to go: a spark runs along the glass, at first with a hand. */
function guide() {
  const s = L.strokes[L.n]; if (!s || idle < 0.7) return;
  const T = Math.max(0.9, s.len / 420) + 0.75, u = ((idle - 0.7) % T) / (T - 0.75), start = Math.max(0, s.prog), [sx, sy] = pointAt(s, start), beat = 0.5 + 0.5 * Math.sin(stage.t * 0.006);
  glow(sx, sy, L.R * (1.9 + beat * 0.9), 0xffffff, 0.55); glow(sx, sy, L.R * 0.75, 0xffffff, 1);
  if (u > 1.05 || s.dot && u > 1) return;
  const e = u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u), d = s.dot ? 0 : start + (s.len - start) * e, fade = Math.min(1, u * 8, (1.05 - u) * 14);
  if (!s.dot) for (let i = 0; i < 12; i++) { const q = d - i * 9; if (q < start) break; const [x, y] = pointAt(s, q); glow(x, y, L.R * (1 - i / 14), i < 3 ? 0xffffff : L.c0, fade * (1 - i / 12) * 0.8); }
  if (!helped && hintPic) { const [x, y] = pointAt(s, d), k = Math.min(stage.W * 0.62, 300) / hintPic.w; draw(hintPic, x + (0.5 - hintAt[0]) * hintPic.w * k, y + (0.5 - hintAt[1]) * hintPic.h * k, hintPic.w * k, hintPic.h * k, 0, fade * 0.92); glow(x, y, 16, 0xffffff, fade); }
}
function away(vx, vy) { L.held = false; phase = "out"; t0 = time; const v = Math.hypot(vx, vy); if (v < 260) { vx = rand(-60, 60); vy = -120; } else { const k = Math.min(1, 2200 / v); vx *= k; vy *= k; } L.vx = vx; L.vy = vy; L.flash = 0.6; sfx.swish(); carried = null; hush(); things.forEach((o) => { o.loose = true; o.held = false; o.vx = vx * 0.4 + rand(-80, 80); o.vy = Math.min(-200, vy * 0.3); o.vr = rand(-4, 4); }); nextBtn.classList.remove("show"); }

/* ---------- screen ---------- */
function jump(i) { hush(); carried = null; clearParts(); build(i); }
function paintStrip() { if (!strip) return; [...strip.children].forEach((c, i) => { c.classList.toggle("on", i === at); c.classList.toggle("done", doneSet.has(i)); }); const c = strip.children[at]; if (c) strip.scrollTo({ left: c.offsetLeft - strip.clientWidth / 2 + c.offsetWidth / 2, behavior: "smooth" }); }
export async function open(opt) {
  alive = true; setName = opt.set; set = SETS[opt.set]; time = 0; streak = 0; helped = false; clearParts(); doneSet = new Set();
  try { const d = localStorage.getItem("shahzad.likho." + setName); if (d) doneSet = new Set(d.split(",").map(Number)); } catch {}
  strip = el("div.strip"); set.items.forEach((it, i) => { const b = el("button.chip", { text: it.g, label: it.g }, strip); b.type = "button"; b.addEventListener("click", () => jump(i)); });
  nextBtn = el("button.round.next", { air: () => (phase === "done" ? away(rand(-1, 1) > 0 ? 900 : -900, -300) : jump(at + 1)), label: "Agla", html: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' });
  loadVoice(set.voice); loadVoice("wah");
  if (!hintPic || !hintPic.t) { picture("hand/point.webp").then((r) => { if (alive) hintPic = r; else drop(r); }).catch(() => {}); hintAt = [(0.437 * 600 - 199) / 193, (0.0883 * 600 - 32) / 399]; }
  glyphs ||= await json("letters.json"); if (!alive) return;
  let first = 0; while (first < set.items.length - 1 && doneSet.has(first)) first++; if (doneSet.size >= set.items.length) first = 0;
  build(first);
}
export function close() { alive = false; hush(); free(); pics.forEach(drop); pics.clear(); things = []; carried = null; strip = nextBtn = null; phase = ""; if (hintPic) { drop(hintPic); hintPic = null; } }
export function resize() { if (L) build(at); }
export const look = { dim: 0 };
/** For the tests. */
export const finish = () => { for (const s of L.strokes) { s.prog = s.len; s.done = true; } L.n = L.strokes.length; complete(); };
export const show = (i) => jump(i);
export const debug = () => ({ phase, at, letter: L?.it.g, stroke: L?.n, strokes: L?.strokes.map((s) => ({ prog: s.prog / s.len, path: s.p.filter((_, i) => i % 6 === 0 || i === s.p.length - 1) })), things: things.map((o) => [o.x, o.y, o.t]), box: L && [L.cx, L.cy, L.w, L.h], done: [...doneSet] });

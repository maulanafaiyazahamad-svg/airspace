// Gubbare: balloons with letters rise, a neon sign shows one of them and a voice asks "A, kahan hai?". A touch bursts the right
// balloon and its letter flies up into the sign. A wrong one loses its air and whizzes off, that is all. Five right ones, and the
// thing that goes with the letter comes by, hanging from balloons. For a number as many balloons come as it says.
// The buttons below change between ABC, Hindi letters and numbers.
import { stage, begin, end, room, draw, glow, shine, line, flush, forget, drop, region, paint, part as cut, openShine } from "../engine/gl.js";
import { round, stalk, workshop, solids, solidsEnd, solid, dropSolids, spin } from "../engine/solid.js";
import { mesh, drawMesh, dropMesh, openInk } from "../engine/ink.js";
import { ptr } from "../engine/pointer.js";
import { part, burst, moveParts, drawParts, clearParts, SHRED, RAG, DUST } from "../engine/parts.js";
import { picture } from "../engine/assets.js";
import { quality } from "../engine/quality.js";
import { el, ui } from "../engine/ui.js";
import { loadVoice, say, sayAll, canSay, talking, hush } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { SETS } from "./words.js";
import { COLOURS, loadGlyphs, fitted } from "./glyphs.js";
import { DYES, KNOT, dropAt, sway, thread, squeezed } from "./balloon.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0];
const PLAY = {
  abc: { items: SETS.abc.items, packs: ["naam_abc", "abc"], face: "A" },
  hindi: { items: [...SETS.swar.items, ...SETS.vyanjan.items], packs: ["naam_hindi", "hindi"], face: "अ" },
  ginti: { items: SETS.ginti.items, packs: ["naam_ginti", "ginti"], face: "1" },
};
// letters that look alike: left out at first, mixed in when it goes well
const ALIKE = ["O Q C G D", "E F L H T", "M N W V Z", "I J L T", "P R B D", "U V Y W", "X K Y Z", "S G C", "अ आ ओ औ अं अः", "इ ई ह ड झ", "उ ऊ", "ए ऐ", "घ ध छ", "ब व क", "भ म झ", "प ष य फ", "न त ल त्र", "ट ठ ढ द ड ङ", "ख र व स", "च ज ञ", "ग म भ ण न", "थ य", "1 7 4 11", "6 9 16 19", "3 8 13 18", "2 12 20 5", "5 15 3", "10 20 1", "14 4 17"].map((s) => s.split(" "));
const NEED = 5, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], KEY = "shahzad.gubbare", GLOSS = [0.95, 0.34, 0], LAMP = [1.5, 0.42];
let alive = false, ready = false, W = 0, H = 0, U = 1, time = 0, real = 0, S = null, plate = null, ring = null, pics = new Map(), buttons = {};
let name = "abc", places = {}, items = [], at = 0, mates = [], skill = 0.1, phase = "", t0 = 0, sign = null, lamps = [], flyers = [], rings = [], all = [], wait = 0, dry = 0, quiet = 0, away = 9, wrongT = 0, later = [], bunch = null, won = 0, wrongs = 0, knows = false, demo = null;

function layout() { const w0 = W, h0 = H; W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); if (w0) for (const o of all) { o.x *= W / w0; o.lane *= W / w0; o.y *= H / h0; } }
const signY = () => Math.max(104 * U, H * 0.15), size0 = () => mix(53, 45, skill) * U * Math.min(1.12, H / (760 * U));

/* ---------- the skins: eight pictures in one sheet, painted when a letter is needed ---------- */
const COLS = 4, ROWS = 2, SW = 256, SH = 320, FRONT = 0.92;                   // a picture covers so many radians to each side of the front
const front = round((x, y, z) => dropAt(-x, -y, z), { nu: 40, nv: 24 });       // turned round, so that the seam is at the back
front.uv = (u, v) => { const up = (0.5 - v) * 2, side = (u - 0.5) * 6.2832 * Math.cos(up * 1.5708); return [clamp(0.5 + side / (2 * FRONT), 0, 1), 0.5 - 0.5 * (1.45 * up - 0.45 * up ** 3)]; };
function sheetOpen() {
  const gl = stage.gl, k = quality.level < 2 ? 0.5 : 1, w = SW * k, h = SH * k, at = {}, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w * COLS, h * ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); forget();
  for (let i = 0; i < COLS * ROWS; i++) at["s" + i] = [(i % COLS) * w, ((i / COLS) | 0) * h, w, h]; at.knot = [w * 0.5, h - 6, 3, 3];
  const shop = workshop(at, w * COLS, h * ROWS), things = Array.from({ length: COLS * ROWS }, (_, i) => shop.add(front, "s" + i, null, { parts: [stalk(KNOT, 0.045, "knot", 2.6)] }));
  const pad = document.createElement("canvas"); pad.width = w; pad.height = h; S = { t, w, h, at, pad, things, set: shop.done({ t }), who: new Array(COLS * ROWS).fill(null) }; skin(0, "");
}
/** Paints a letter onto the skin of slot i. The letter is a hole in the paint: there the balloon stays white, whatever its colour. */
function skin(i, str) {
  const { w, h, pad } = S, c = pad.getContext("2d"), g = c.createLinearGradient(0, 0, 0, h); c.globalCompositeOperation = "source-over";
  g.addColorStop(0, "#d2d2d2"); g.addColorStop(0.14, "#fff"); g.addColorStop(0.7, "#fff"); g.addColorStop(0.9, "#c4c4c4"); g.addColorStop(1, "#8c8c8c"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (str) {
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.font = '700 200px Baloo, Geist, sans-serif'; const m = c.measureText(str), tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min((w * 0.74) / tw, (h * 0.47) / th);
    c.save(); c.translate(w / 2, h * 0.475); c.scale(k, k); c.translate((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = (h * 0.045) / k; c.strokeText(str, 0, 0); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.fillText(str, 0, 0); c.restore();
  }
  const gl = stage.gl, q = S.at["s" + i]; flush(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, q[0], q[1], gl.RGBA, gl.UNSIGNED_BYTE, pad); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); forget();
  S.who[i] = str;
}
function slotFor(str) {
  let i = S.who.indexOf(str); if (i > 0) return i; const used = new Set(all.map((o) => o.slot));
  i = S.who.findIndex((w, k) => k && w == null); if (i < 0) i = S.who.findIndex((w, k) => k && !used.has(k)); if (i < 0) return -1; skin(i, str); return i;
}

/* ---------- a round: one letter is looked for ---------- */
function light(i) {
  if (sign) dropMesh(sign.m); const f = fitted(items[i].keys, 150 * U, 80 * U, 0, 0, { min: 3.6 * U, max: 6.4 * U, step: 2 }), [c0, c1] = COLOURS[i % COLOURS.length];
  sign = { m: mesh(f.strokes.map((s) => s.p), f.R), R: f.R, w: f.w, h: f.h, c0, c1, x: W / 2, y: -90 * U, vy: 0, k: 1, a: 1, on: 0, flash: 0, big: 0 };
}
/** "A" alone, or the whole line "kha se kharbuja" for a letter that nobody would understand alone. */
const nameOf = (g) => (canSay("=" + g) ? "=" + g : g), question = () => [nameOf(items[at].say), "?"];
function ask(i, delay = 0.5) {
  at = ((i % items.length) + items.length) % items.length; places[name] = at; try { localStorage.setItem(KEY, JSON.stringify({ name, places, knows })); } catch {}
  light(at); lamps = []; flyers = []; bunch = null; phase = "play"; t0 = time; dry = 0; wait = 0.05; mates = others(2 + Math.round(skill * 3)); later = [[delay, question]]; quiet = 0; want(items[at]); want(items[(at + 1) % items.length]);
}
function others(n) {
  const me = items[at].g, twins = new Set(ALIKE.filter((l) => l.includes(me)).flat()), list = items.filter((w) => w.g !== me), hard = list.filter((w) => twins.has(w.g)), easy = list.filter((w) => !twins.has(w.g)), out = [];
  while (out.length < n && (hard.length || easy.length)) { const l = hard.length && (Math.random() < skill * 0.9 || !easy.length) ? hard : easy; out.push(l.splice((Math.random() * l.length) | 0, 1)[0].g); } return out;
}
function want(it) { if (it.pic && !it.count && !pics.has(it.pic)) { pics.set(it.pic, null); picture(`things/${it.pic}.webp`).then((r) => { if (alive) pics.set(it.pic, r); else drop(r); }).catch(() => pics.delete(it.pic)); } }

/* ---------- balloons ---------- */
const make = (g, x, y, size) => ({ g, slot: 0, right: false, free: false, x, y, vx: 0, vy: 0, lane: x, size, base: size, speed: 0, t: 0, ph: rand(0, 6.28), beat: rand(0.8, 1.3), tilt: 0, vt: 0, yaw: rand(-0.3, 0.3), turn: 0, sq: 0, vs: 0, dx: 0, dy: 1, dye: any(DYES), R: new Float32Array(9), string: null, whizz: 0, fuse: 0, dead: false, touch: 0 });
function rise(g) {
  const slot = slotFor(g); if (slot < 0) return false; const size = size0() * rand(0.95, 1.06), low = all.filter((o) => o.y > H * 0.55); let x = W / 2, far = -1;
  for (let k = 0; k < 7; k++) { const q = rand(size + 10 * U, W - size - 10 * U), d = low.reduce((m, o) => Math.min(m, Math.abs(o.x - q)), W); if (d > far) { far = d; x = q; } }
  const o = make(g, x, H + size * 1.5, size); o.slot = slot; o.right = g === items[at].g; o.speed = mix(74, 178, skill) * U * (H / (760 * U)) * rand(0.92, 1.1); o.vy = -o.speed * mix(3.6, 1.9, skill) * (time - t0 < 2.2 ? 1.8 : 1); const last = all[all.length - 1]; if (last && last.dye === o.dye) o.dye = any(DYES); all.push(o); return true;
}
function spawn(dt) {
  if (phase !== "play" || (wait -= dt) > 0) return; const up = all.filter((o) => !o.whizz && !o.dead), most = 6 + Math.round(skill * 1.6); if (up.length >= most) return;
  const right = up.filter((o) => o.right && o.y > H * 0.26).length, g = right < 1 || (right < 3 && Math.random() < (right < 2 ? 0.55 : 0.22)) ? items[at].g : any(mates.filter((m) => !up.some((o) => o.g === m && o.y > H * 0.4)).concat(any(mates))); rise(g); wait = time - t0 < 2.2 ? 0.26 : rand(0.4, 0.75);
}
/** The hand burst it, or its fuse did. */
function bang(o, loud = 1) {
  o.dead = true; const r = o.size; if (loud >= 1) sfx.burstPop(); else sfx.pop(rand(0.8, 1.5));
  burst(o.x, o.y, 9 + 9 * loud, 760 * U, o.dye, { life: 0.7, size: Math.max(2.6, r * 0.13), kind: RAG, g: 900 * U, drag: 2.6 }); if (r > 30 * U) burst(o.x, o.y, 9, 620 * U, o.dye, { life: 0.8, size: r * 0.25, kind: RAG, g: 1100 * U, drag: 3 }); burst(o.x, o.y, 5 + 9 * loud, 780 * U, [0xffffff, 0xfff0b0], { life: 0.34, size: 2.2 * U }); rings.push({ x: o.x, y: o.y, r: r * 1.9, t: 0, c: 0xffffff }); if (rings.length > 8) rings.shift();
}
function hit(o, vx, vy, bySelf = false) {
  if (o.dead || o.whizz) return;
  if (o.free) { bang(o, o.size > 30 * U ? 1 : 0.4); buzz(12); return; }
  if (phase !== "play") return;
  if (!o.right) {                                                              // the air goes out of it
    if (time - wrongT < 0.45) { o.vx += vx * 0.25; o.lane += clamp(vx * 0.2, -70 * U, 70 * U); return; } wrongT = time; wrongs++; o.whizz = 1.15; o.dir = Math.atan2(-1, clamp(vx / (600 * U), -1.4, 1.4)) + rand(-0.4, 0.4); o.bend = rand(5, 9) * (Math.random() < 0.5 ? -1 : 1); o.bendT = 0.16; sfx.whizz(1.15); buzz(18);
    skill = Math.max(0, skill - 0.07); later = [[1.2, () => [nameOf(o.g), ...question()]]]; quiet = 0; return;
  }
  bang(o); buzz(22); dry = 0; quiet = 0; flyers.push({ x: o.x, y: o.y, t: 0, side: o.x < W / 2 ? 1 : -1, dye: o.dye, count: !bySelf }); later = []; { const n = "=" + items[at].say; if (canSay(n)) say(n, 0.09); else if (!talking()) say(items[at].say, 0.09); }
  if (!bySelf) { won++; skill = Math.min(1, skill + 0.028); if (!knows) { knows = true; try { localStorage.setItem(KEY, JSON.stringify({ name, places, knows })); } catch {} } }
}
function arrive(f) {
  sign.flash = 1; burst(sign.x, sign.y, 14, 420 * U, [sign.c0, 0xffffff], { life: 0.5, size: 2.4 * U }); if (!f.count || phase !== "play") { sfx.ding(0); return; }
  lamps.push({ dye: f.dye, t: 0 }); sfx.ding([0, 2, 4, 5, 7][lamps.length - 1]); if (lamps.length === NEED) party();
}
/** All five lamps are on. */
function party() {
  phase = "party"; t0 = time; const o = all.filter((b) => !b.dead).sort((a, b) => a.y - b.y); o.forEach((b, i) => { b.fuse = 0.12 + i * 0.09; }); later = []; sfx.hitBig(); buzz(45); const it = items[at];
  burst(sign.x, sign.y, 40, 760 * U, PARTY, { life: 1.6, size: 4.4 * U, kind: SHRED, g: 420 * U, drag: 2.4, up: 60 * U }); bunch = { state: 0, x: W / 2, y: H + 240 * U, vy: 0, r: null, n: it.count || 0, spoke: 0, leave: 1e9, off: 0, rot: 0 };
}
function partyStep(dt) {
  const t = time - t0, b = bunch, it = items[at]; sign.big += ((t > 0.3 ? 1 : 0) - sign.big) * Math.min(1, dt * 7);
  if (b.state === 0 && t > 0.5 && (b.n || pics.get(it.pic) || !pics.has(it.pic) || t > 2.6)) {
    b.state = 1; b.from = t; b.r = (!b.n && pics.get(it.pic)) || null; if (b.n) { const n = b.n, cols = n <= 3 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), c = Math.min((W * 0.86) / cols, (H * 0.36) / rows, 118 * U); for (let i = 0; i < n; i++) { const row = (i / cols) | 0, inRow = Math.min(cols, n - row * cols), o = make("", W / 2 + ((i % cols) - (inRow - 1) / 2) * c, H + 80 * U, c * 0.37); Object.assign(o, { free: true, tx: o.x, ty: H * 0.69 + (row - (rows - 1) / 2) * c, hold: 0.1 + i * (n > 10 ? 0.11 : 0.24), i, dye: DYES[(i + row) % DYES.length], counted: false }); all.push(o); } b.wait = 0.1 + n * (n > 10 ? 0.11 : 0.24) + 0.5; }
    else if (b.r) { [[-46, -132], [46, -128], [0, -176]].forEach(([x, y], i) => { const o = make("", W / 2, H + 300 * U, 36 * U); Object.assign(o, { free: true, ox: x * U, oy: y * U, tie: true, dye: DYES[(at + i * 2) % DYES.length] }); o.x = b.x + o.ox; o.y = b.y + o.oy; all.push(o); }); b.wait = 0; }
    else b.wait = 0;
  }
  if (b.state === 1 && !b.spoke && t > b.from + 0.3 + b.wait) { b.spoke = 1; const n = say(it.say) || 1.3, more = won % (NEED * 5) === 0; b.leave = t + n + 0.8 + (more ? 0.9 : 0); if (more) later.push([n + 0.25, ["wah" + (1 + ((Math.random() * 5) | 0))]]); sign.flash = 0.45; }
  if (b.state && b.r) {                                                          // the thing hangs from three balloons; without them it falls
    const up = all.filter((o) => o.tie && !o.dead).length; if (!up && b.y < H * 1.2) { b.vy += 1700 * U * dt; b.rot += 2.2 * dt; } else { const to = b.off > 0 ? -300 * U : H * 0.7 + (3 - up) * 40 * U + Math.sin(time * 1.6) * 5 * U; b.vy += ((to - b.y) * (b.off > 0 ? 5 : 22) - b.vy * (b.off > 0 ? 3 : 7.5)) * dt; } b.y += b.vy * dt;
  }
  if (t > b.leave) { if (!b.off) { sfx.swish(0.7); all.filter((o) => o.free && !o.tie && !o.dead).forEach((o, i) => { o.fuse = 0.05 + i * 0.06; }); } b.off += dt; if (b.off > (b.n > 10 ? 1.4 : 0.85)) { all = all.filter((o) => !o.free); if (at === items.length - 1) sfx.hitBig(); ask(at + 1); } }
}

/* ---------- the hand ---------- */
const now = Array.from({ length: 6 }, () => [0, 0]), was = { on: false, lost: 9, p: Array.from({ length: 6 }, () => [0, 0]) }, TIPS = [4, 8, 12, 16, 20];
/** A moving hand bursts what it touches. A hand that rests pushes the balloons softly aside, so nothing happens by itself. */
function hands(dt) {
  if (!ptr.on || ui.busy) { if (was.on) { was.on = false; was.lost = 0; } was.lost += dt; away += dt; return; } away = 0;
  const P = ptr.pts, q = now; q[0][0] = ptr.cx; q[0][1] = ptr.cy; TIPS.forEach((i, k) => { q[k + 1][0] = P[i][0]; q[k + 1][1] = P[i][1]; }); const back = !was.on && was.lost < 0.35 && Math.hypot(q[0][0] - was.p[0][0], q[0][1] - was.p[0][1]) < W;
  if (!was.on && !back) for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; } const span = back ? Math.max(0.05, was.lost) : dt || 0.016, one = ptr.sign === "point", from = one ? 2 : 0, to = one ? 3 : 6;
  for (const o of all) {
    if (o.dead || o.whizz || o.y > H + o.size * 0.4 || o.hold > 0) continue; const r = o.size;
    for (let i = from; i < to; i++) {
      const ax = was.p[i][0], ay = was.p[i][1], bx = q[i][0], by = q[i][1], vx = (bx - ax) / span, vy = (by - ay) / span, v = Math.hypot(vx, vy), dx = bx - ax, dy = by - ay, t = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = ax + dx * t, py = ay + dy * t, fat = ptr.size * (i ? 0.08 : 0.4), ex = o.x - px, ey = (o.y - py) * 0.9, d = Math.hypot(ex, ey), deep = r + fat - d; if (deep <= 0) continue;
      o.touch += dt * 2; if (v > (one ? 90 : 150) * U || (one && o.touch > 0.3) || (v > 45 * U && deep > r * 0.75)) { hit(o, vx, vy); break; }
      const l = d || 1, nx = d > 1 ? ex / l : rand(-1, 1), ny = ey / l, f = Math.min(1, deep / (r * 0.5)); o.vx += nx * 900 * U * f * dt; o.vy += ny * 500 * U * f * dt; o.lane += nx * 60 * U * f * dt; o.dx = nx; o.dy = ny; o.sq += (-0.16 * f - o.sq) * Math.min(1, dt * 14); break;
    }
  }
  for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; } was.on = true;
}

/* ---------- everything moves ---------- */
function aim(o, tilt, yaw, nod) { const c = Math.cos(tilt), s = Math.sin(tilt), a = Math.cos(yaw), b = Math.sin(yaw), R = o.R; R[0] = c * a; R[1] = s * a; R[2] = b; R[3] = c * b; R[4] = s * b; R[5] = -a; R[6] = -s; R[7] = c; R[8] = 0; if (nod) spin(R, nod, 0, 0, 1); }
function move(o, dt) {
  o.t += dt; o.touch = Math.max(0, o.touch - dt); if (o.fuse > 0 && (o.fuse -= dt) <= 0) { bang(o, o.free ? 0.4 : 0.7); return; }
  if (o.whizz) {
    o.whizz -= dt; const q = 1 - o.whizz / 1.15; if (q >= 1) { o.dead = true; return; } if ((o.bendT -= dt) < 0) { o.bendT = rand(0.12, 0.3); o.bend = rand(4, 13) * (Math.random() < 0.5 ? -1 : 1); } o.dir += o.bend * dt; const v = mix(1000, 560, q) * U, vx = Math.cos(o.dir) * v, vy = Math.sin(o.dir) * v;
    o.x += vx * dt; o.y += vy * dt; if ((o.x < o.size && vx < 0) || (o.x > W - o.size && vx > 0)) o.dir = Math.PI - o.dir; if ((o.y < H * 0.2 && vy < 0) || (o.y > H * 0.92 && vy > 0)) o.dir = -o.dir; o.size = o.base * mix(1, 0.26, q ** 0.8); o.yaw += 15 * dt; aim(o, Math.atan2(-Math.cos(o.dir), -Math.sin(o.dir)), o.yaw, 0);
    part(o.x - Math.cos(o.dir) * o.size * 1.4, o.y - Math.sin(o.dir) * o.size * 1.4, -vx * 0.25 + rand(-60, 60), -vy * 0.25 + rand(-60, 60), 0.34, o.size * 0.16, 0xffffff, DUST, 0, 3); sway(o, o.size, U, time, dt); return;
  }
  if (o.free) {
    if (o.hold > 0) { o.hold -= dt; return; } if (o.i != null && !o.counted && o.y < o.ty + 14 * U) { o.counted = true; sfx.ding(o.i % 13); }
    const tx = o.tie ? bunch.x + o.ox : o.tx, ty = o.tie ? bunch.y + o.oy : o.ty; if (o.tie) { o.x = tx + Math.sin(time * 1.3 + o.ph) * 4 * U; o.y = ty; o.vx = 0; } else { o.vx += ((tx - o.x) * 40 - o.vx * 8) * dt; o.vy += ((ty - o.y) * 40 - o.vy * 8) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
    o.tilt = o.tie ? clamp((o.ox / U) * -0.0042, -0.25, 0.25) + Math.sin(time * 1.3 + o.ph) * 0.03 : Math.sin(time * 1.7 + o.ph) * 0.06;
  } else {
    o.ph += o.beat * dt; o.vx += ((o.lane + Math.sin(o.ph) * 13 * U - o.x) * 2.6 - o.vx * 1.9) * dt; o.vy += (-o.speed - o.vy) * Math.min(1, dt * 1.7) - (o.still ? o.vy : 0); o.x += o.vx * dt; o.y += o.vy * dt; const w = o.size * 1.03; if (o.x < w) { o.x = w; o.vx = Math.abs(o.vx) * 0.4; o.lane = Math.max(o.lane, w + 8 * U); } else if (o.x > W - w) { o.x = W - w; o.vx = -Math.abs(o.vx) * 0.4; o.lane = Math.min(o.lane, W - w - 8 * U); }
    o.vt += (-o.tilt * 24 - o.vt * 2.6 + (o.vx / U) * 0.03) * dt; o.tilt = clamp(o.tilt + o.vt * dt, -0.6, 0.6); if (o.y < -o.size * 2) { o.dead = true; if (o.right && phase === "play" && away < 3) skill = Math.max(0, skill - 0.02); }
  }
  o.vs += (-o.sq * 700 - o.vs * 14) * dt; o.sq = clamp(o.sq + o.vs * dt, -0.3, 0.25); aim(o, o.tilt, o.free ? 0 : Math.sin(o.ph * 0.8 + o.yaw * 9) * 0.2, 0.16); if (!o.free) sway(o, o.size, U, time, dt);
}
/** Balloons keep out of each other's way, so that every letter can be read. */
function apart(dt) {
  for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.whizz || a.free) continue; for (let j = i + 1; j < all.length; j++) { const b = all[j]; if (b.whizz || b.free) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 0.84, d = Math.hypot(dx, dy) || 1, need = (a.size + b.size) * 1.05; if (d >= need) continue; const f = (need - d) / need, nx = dx / d, ny = dy / d, p = 1900 * U * f * dt; a.vx -= nx * p; b.vx += nx * p; a.vy -= ny * p; b.vy += ny * p; a.lane -= nx * f * 130 * U * dt; b.lane += nx * f * 130 * U * dt; } }
}
function signStep(dt) {
  const s = sign, Y = signY(); s.vy += ((Y - s.y) * 90 - s.vy * 11) * dt; s.y += s.vy * dt; const before = s.on; s.on += dt; if (before < 0.42 && s.on >= 0.42) sfx.ignite(); s.flash = Math.max(0, s.flash - dt * 2.2); if (phase !== "party") s.big += (0 - s.big) * Math.min(1, dt * 7);
}

/* ---------- drawing ---------- */
const lights = [], PLUGS = [0.42, 0.47, 0.53, 0.6];
const lit = () => sign.on > 0.66 || PLUGS.some((p) => Math.abs(sign.on - p) < 0.018);
function wires() { const w = plateW() / 2 - 20 * U; for (const x of [W / 2 - w, W / 2 + w]) line(x, 0, x, sign.y - 48 * U, 1.6 * U, 0.8, 0x9aa3b0); }
const plateW = () => Math.max(126 * U, sign.w + 58 * U);
function drawSign() {
  const s = sign, y = s.y, w = plateW(), h = 112 * U, a = 1 - s.big, e = 34 * U; if (a > 0.02) { wires(); draw(plate[0], W / 2 - w / 2 + e / 2, y, e, h, 0, a); draw(plate[1], W / 2, y, w - 2 * e + 0.6, h, 0, a); draw(plate[2], W / 2 + w / 2 - e / 2, y, e, h, 0, a); }
  const k = 1 + 1.25 * ease(s.big), X = W / 2, Yb = mix(y, H * 0.33, ease(s.big)) - (bunch?.off || 0) ** 2 * 900 * U, on = lit(), fade = bunch?.off ? clamp(1.3 - bunch.off * 2.4, 0, 1) : 1, o = { c0: s.c0, c1: s.c1, x: X, y: Yb, k, a: fade }; if (fade <= 0) return;
  drawMesh(s.m, { ...o, lit: on ? 1e9 : -9 }); if (on) shine(() => { drawMesh(s.m, { ...o, lit: 1e9, glowing: true, a: fade * (0.75 + s.flash * 0.9) }); for (const f of flyers) flyer(f, true); }, 1.3 + s.flash);
  for (const f of flyers) flyer(f, false);
}
function flyer(f, glowing) { const t = ease(f.t), u = 1 - t, cx = f.x + f.side * 70 * U, cy = Math.min(f.y, sign.y) - 10 * U, x = u * u * f.x + 2 * u * t * cx + t * t * (W / 2), y = u * u * f.y + 2 * u * t * cy + t * t * sign.y; drawMesh(sign.m, { c0: sign.c0, c1: sign.c1, x, y, k: mix(0.62, 1, t) * (1 + 0.35 * Math.sin(Math.min(1, f.t * 3) * 3.1416)), a: glowing ? 0.9 : 1, lit: 1e9, glowing }); }
function drawLamps() {                                                          // five small places under the sign; each right balloon fills one with its colour
  if (sign.big > 0.6) return; const y = sign.y + 74 * U, a = 1 - sign.big; for (let i = lamps.length; i < NEED; i++) draw(ring, W / 2 + (i - 2) * 27 * U, y, 19 * U, 19 * U, 0, 0.5 * a, 0xffffff);
  if (!lamps.length) return; for (let i = 0; i < lamps.length; i++) { const l = lamps[i], k = l.t > 0.6 ? 1 : 1 + 0.9 * Math.exp(-l.t * 7) * Math.cos(l.t * 16); glow(W / 2 + (i - 2) * 27 * U, y, 19 * U * k, l.dye, 0.55 * a); }
  solids(S.set); for (let i = 0; i < lamps.length; i++) { const l = lamps[i], k = l.t > 0.6 ? 1 : 1 + 0.9 * Math.exp(-l.t * 7) * Math.cos(l.t * 16); solid(S.things[0], 0, W / 2 + (i - 2) * 27 * U, y - U, 9.5 * U * k, UP, GLOSS, a, null, l.dye, LAMP); } solidsEnd();
}
const UP = new Float32Array([1, 0, 0, 0, 0, -1, 0, 1, 0]);
export function frame(t, dt) {
  real = Math.min(dt, 0.05); time += real; begin(t); if (!ready) { room(0.45, []); end(); return; }
  hands(real); spawn(real); for (let left = real; left > 0; left -= 0.02) { const d = Math.min(0.02, left); apart(d); for (const o of all) if (!o.dead) move(o, d); } all = all.filter((o) => !o.dead); signStep(real); moveParts(real);
  for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += real / 0.62; if (f.t >= 1) { flyers.splice(i, 1); arrive(f); } } for (const l of lamps) l.t += real; if (phase === "party") partyStep(real);
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { const [, ids] = later.splice(i, 1)[0]; sayAll(typeof ids === "function" ? ids() : ids); quiet = 0; }
  if (phase === "play") { dry += real; quiet += real; if (quiet > 7.5 && away < 9 && !later.length) { quiet = 0; sayAll(question()); } }
  lights.length = 0; lights.push([W * 0.3, H * 0.5, H * 0.5, 0xfff0d6, 0.34]); if (lit()) lights.push([W / 2, mix(sign.y, H * 0.33, sign.big), mix(170, 260, sign.big) * U, sign.c0, (0.42 + sign.flash * 0.28) * (bunch?.off ? clamp(1.3 - bunch.off * 2.4, 0, 1) : 1)]); room(0.46, lights);
  const help = phase === "play" && dry > 7 ? 0.5 + 0.5 * Math.sin(time * 5) : 0; if (help) for (const o of all) if (o.right && !o.whizz) glow(o.x, o.y, o.size * 2.1, 0xffffff, 0.2 + 0.4 * help);
  if (bunch?.r && bunch.state) for (const o of all) if (o.tie) { const k = o.size * 1.34; line(o.x - o.R[6] * k, o.y + o.R[7] * k, bunch.x, bunch.y - 56 * U, 1.6 * U, 0.85, 0xf4efe4); }
  for (const o of all) if (o.string) thread(o.string, U);
  solids(S.set); for (const o of all) if (!(o.hold > 0)) solid(S.things[o.slot], 0, o.x, o.y, o.size * (help && o.right ? 1 + 0.05 * help : 1), squeezed(o), GLOSS, 1, null, o.dye, LAMP); solidsEnd();
  if (bunch?.r && bunch.state) { const r = bunch.r, k = (128 * U) / Math.max(r.w, r.h); draw(r, bunch.x, bunch.y, r.w * k, r.h * k, bunch.rot + Math.sin(time * 1.6) * 0.04); }
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.26; if (q.t >= 1) { rings.splice(i, 1); continue; } const s = q.r * (0.5 + 1.1 * (1 - (1 - q.t) ** 2)); draw(ring, q.x, q.y, s * 2, s * 2, 0, 0.8 * (1 - q.t), q.c, 1); }
  drawSign(); drawLamps(); drawParts(); teach(real); if (ptr.on && !ui.busy) tip(); end();
}
function tip() { const P = ptr.pts; for (const i of ptr.sign === "point" ? [8] : TIPS) { glow(P[i][0], P[i][1], 17 * U, sign.c0, 0.55); glow(P[i][0], P[i][1], 6 * U, 0xffffff, 0.9); } }
/** Without a hand a drawn one shows what to do: it goes to the right balloon and taps it. That doesn't count. */
function teach(dt) {
  if (phase !== "play" || away < (knows ? 7 : 0.8)) { demo = null; return; }
  if (!demo) { const o = all.filter((b) => b.right && !b.whizz && b.y < H * 0.8 && b.y > H * 0.36).sort((a, b) => b.y - a.y)[0]; if (o && (time - t0 > 1)) demo = { o, t: 0, gone: 0, x: 0, y: 0 }; return; }
  const d = demo; d.t += dt; if (!d.o.dead) { const k = ease((d.t - 0.1) / 0.75); d.x = d.o.x + 6 * U; d.y = d.o.y + d.o.size * 0.45 + mix(170 * U, 26 * U, k); if (d.t > 0.95) d.y -= ease((d.t - 0.95) / 0.12) * 26 * U; if (d.t > 1.07) hit(d.o, 0, -200, true); } else d.gone += dt;
  demoPoint(d.x, d.y + d.gone * 90 * U, clamp(d.t * 5, 0, 1) * clamp(1 - (d.gone - 0.3) * 3, 0, 1)); if (d.gone > 1.5) demo = null;
}

/* ---------- screen ---------- */
function pictures() {
  ring = region(paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 40, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.72, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), { mip: true });
  const sheet = region(paint(320, 224, (c) => {                                  // dark glass, the letter hangs in front of it
    const box = (m, r) => { c.beginPath(); c.roundRect(m, m, 320 - 2 * m, 224 - 2 * m, r); }; box(3, 40); c.fillStyle = "rgba(8,11,18,.74)"; c.fill(); const g = c.createLinearGradient(0, 0, 0, 224); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.5, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,.26)"); c.lineWidth = 3; c.strokeStyle = g; box(4.5, 38.5); c.stroke();
    const s = c.createLinearGradient(0, 6, 0, 80); s.addColorStop(0, "rgba(255,255,255,.12)"); s.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = s; box(8, 35); c.fill();
    for (const x of [40, 280]) { const q = c.createRadialGradient(x - 2, 16, 1, x, 18, 7); q.addColorStop(0, "#fff"); q.addColorStop(0.5, "#aab3c0"); q.addColorStop(1, "#4a5260"); c.fillStyle = q; c.beginPath(); c.arc(x, 18, 6, 0, 7); c.fill(); }
  }), { mip: true }); plate = [cut(sheet, 0, 0, 68, 224), cut(sheet, 68, 0, 184, 224), cut(sheet, 252, 0, 68, 224)]; plate.all = sheet;
}
function choose(n) {
  if (!ready) return; if (n === name && phase === "play") { quiet = 0; later = []; sayAll(question()); return; } hush(); name = n; items = PLAY[n].items; PLAY[n].packs.forEach(loadVoice); for (const k in buttons) buttons[k].classList.toggle("on", k === n);
  for (const o of all) if (!o.whizz) { if (o.free) o.dead = true; else o.fuse = rand(0.02, 0.3); } skill = Math.max(0.1, skill * 0.6); ask(places[n] || 0, 0.7);
}
export async function open() {
  alive = true; ready = false; W = 0; layout(); time = 0; skill = 0.1; all = []; flyers = []; rings = []; lamps = []; later = []; bunch = demo = null; phase = ""; won = 0; away = 9; clearParts(); name = "abc"; places = {}; knows = false;
  try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (PLAY[s.name]) name = s.name; places = s.places || {}; knows = !!s.knows; } catch {} items = PLAY[name].items;
  const box = el("div.sets"); buttons = {}; for (const k in PLAY) buttons[k] = el("button.round" + (k === name ? ".on" : ""), { air: () => choose(k), text: PLAY[k].face, label: PLAY[k].face }, box);
  const voices = Promise.all(PLAY[name].packs.map(loadVoice)); loadVoice("wah"); loadPoint(); want(items[(places[name] || 0) % items.length]); await Promise.all([loadGlyphs(), document.fonts.load('700 100px Baloo', "Aअ1")]); if (!alive) return;
  openInk(); openShine(); pictures(); sheetOpen(); await Promise.race([voices, new Promise((r) => setTimeout(r, 1500))]); if (!alive) return; ask(places[name] || 0, 0.65); ready = true;
}
export function close() {
  alive = ready = false; hush(); dropDemo(); clearParts(); if (sign) dropMesh(sign.m); sign = null; pics.forEach(drop); pics.clear(); drop(ring); if (plate) drop(plate.all); ring = plate = null; if (S) { stage.gl.deleteTexture(S.t); dropSolids(S.set); S = null; } all = []; flyers = []; buttons = {}; phase = "";
}
export function resize() { layout(); if (sign) { const { on, y, big } = sign; light(at); Object.assign(sign, { on, y, big }); } }
export const look = { dim: 0 };
/** Balloons that stand still, for the picture on the home screen: [letter, x, y, size, colour, tilt] each. */
export function still(list) {
  U = 1; W = stage.W; H = stage.H; if (!S) { flush(); sheetOpen(); } const l = list.map(([g, x, y, size, dye, tilt]) => { const o = make(g, x, y, size); o.dye = dye; o.slot = slotFor(g); aim(o, tilt, 0, 0.16); for (let i = 0; i < 90; i++) sway(o, size, 1, i / 60 + x, 1 / 60); return o; });
  for (const o of l) thread(o.string, 1.3); solids(S.set); for (const o of l) solid(S.things[o.slot], 0, o.x, o.y, o.size, o.R, GLOSS, 1, null, o.dye, LAMP); solidsEnd();
}
/** For the tests. */
export const test = { ask: (i) => ask(i), place: (l) => { wait = 1e9; all = []; for (const [x, y, right] of l) { const g = typeof right === "string" ? right : right ? items[at].g : mates[0], slot = slotFor(g); all.push(Object.assign(make(g, x * W, y * H, size0()), { slot, right: g === items[at].g, still: true })); } }, choose, skill: (k) => { skill = k; }, win: () => { while (lamps.length < NEED) { lamps.push({ dye: any(DYES), t: 0 }); } won = NEED; party(); }, whizz: () => { const o = all.find((b) => !b.right && !b.whizz && !b.free); if (o) hit(o, 100, -300); }, hit: () => { const o = all.find((b) => b.right && !b.whizz); if (o) hit(o, 0, -300); } };
export const debug = () => ({ ready, phase, set: name, at, letter: items[at]?.g, lamps: lamps.length, wrongs, won, skill: +skill.toFixed(3), away: +away.toFixed(1), demo: !!demo, knows, sign: sign && [sign.x, +sign.y.toFixed(1), +sign.big.toFixed(2)], all: all.map((o) => ({ g: o.g, right: o.right, free: o.free, x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.size), whizz: o.whizz > 0 })) });

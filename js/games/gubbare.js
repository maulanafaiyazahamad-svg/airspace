// Gubbare: balloons with letters rise, a neon sign shows one of them and a voice asks "A, kahan hai?". A touch bursts the right
// balloon and its letter flies up into the sign. A wrong one loses its air and whizzes off, which costs a few seconds. When all
// lamps under the sign are lit, the thing that goes with the letter comes by, hanging from balloons, or as many balloons as a number says.
// Levels: a letter each; every fifth mixes the last ones; every tenth is a shower in which everything counts. After the last
// letter come whole words, letter by letter, and after the numbers come sums. The buttons change between ABC, Hindi letters and
// numbers, and each of the three has its own levels.
import { stage, begin, end, room, draw, glow, shine, line, flush, forget, drop, region, paint, part as cut, openShine } from "../engine/gl.js";
import { round, stalk, workshop, solids, solidsEnd, solid, dropSolids, spin } from "../engine/solid.js";
import { mesh, drawMesh, dropMesh, openInk } from "../engine/ink.js";
import { ptr } from "../engine/pointer.js";
import { openHandLight, closeHandLight, handLight } from "../engine/handlight.js";
import { part, burst, moveParts, drawParts, clearParts, SHRED, RAG, DUST } from "../engine/parts.js";
import { picture } from "../engine/assets.js";
import { levels } from "../engine/levels.js";
import { read, put } from "../engine/progress.js";
import { quality } from "../engine/quality.js";
import { el, ui } from "../engine/ui.js";
import { loadVoice, say, sayAll, canSay, talking, hush } from "../engine/voice.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { SETS } from "./words.js";
import { COLOURS, loadGlyphs, fitted, linesOf } from "./glyphs.js";
import { DYES, KNOT, dropAt, sway, thread, squeezed } from "./balloon.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), any = (l) => l[(Math.random() * l.length) | 0];
const PLAY = {
  abc: { id: "gubbare", items: SETS.abc.items, packs: ["naam_abc", "abc"], face: "A" },
  hindi: { id: "gubbare.hindi", items: [...SETS.swar.items, ...SETS.vyanjan.items], packs: ["naam_hindi", "hindi"], face: "अ" },
  ginti: { id: "gubbare.ginti", items: SETS.ginti.items, packs: ["naam_ginti", "ginti"], face: "1" },
};
// after the last letter: words whose thing has a picture ("word picture"), short ones first
const WORDS = Object.fromEntries(Object.entries({ abc: "JUG|ZIP|BALL|CAKE|DUCK|KITE|NEST|SHIP|VASE|YOYO|GIFT|STAR tara|LION sher|TREE vriksh|APPLE|HORSE|LEMON|MANGO|ROBOT|CROWN|ORANGE|PENCIL|TOMATO|ROCKET|FLOWER phool", hindi: "जग jug|ऊन oon|एक ek|ईख eekh|कमल kamal|मटर matar|ऐनक ainak" }).map(([k, l]) => [k, l.split("|").map((w) => { const [g, pic = g.toLowerCase()] = w.split(" "); return { g, pic, say: "w_" + g }; })]));
// letters that look alike: left out at first, mixed in when it goes well
const ALIKE = ["O Q C G D", "E F L H T", "M N W V Z", "I J L T", "P R B D", "U V Y W", "X K Y Z", "S G C", "अ आ ओ औ अं अः", "इ ई ह ड झ", "उ ऊ", "ए ऐ", "घ ध छ", "ब व क", "भ म झ", "प ष य फ", "न त ल त्र", "ट ठ ढ द ड ङ", "ख र व स", "च ज ञ", "ग म भ ण न", "थ य", "1 7 4 11", "6 9 16 19", "3 8 13 18", "2 12 20 5", "5 15 3", "10 20 1", "14 4 17"].map((s) => s.split(" "));
const PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], KEY = "shahzad.gubbare", GLOSS = [0.95, 0.34, 0], LAMP = [1.5, 0.42];
let alive = false, ready = false, W = 0, H = 0, U = 1, time = 0, real = 0, S = null, plate = null, ring = null, pics = new Map(), buttons = {};
let name = "abc", items = [], job = null, step = 0, stepT = 0, mates = [], skill = 0.1, phase = "", t0 = 0, sign = null, meshes = [], lamps = [], flyers = [], rings = [], all = [], wait = 0, boomT = 1e9, dry = 0, quiet = 0, away = 9, wrongT = 0, goldT = 0, turning = false, shown = null, later = [], bunch = null, won = 0, wrongs = 0, knows = false, demo = null;

function layout() { const w0 = W, h0 = H; W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); if (w0) for (const o of all) { o.x *= W / w0; o.lane *= W / w0; o.y *= H / h0; } }
const signY = () => Math.max(lv.y + 50 * U, H * 0.15), size0 = () => mix(53, 45, skill) * U * Math.min(1.12, H / (760 * U));

/* ---------- the skins: twelve pictures in one sheet, painted when a letter is needed ---------- */
const COLS = 4, ROWS = 3, SW = 256, SH = 320, FRONT = 0.92;                   // a picture covers so many radians to each side of the front
const STAR = "*", BOOM = "#";                                                   // the golden balloon, and the one in all colours that takes the right ones with it
/** All colours, one after the other. */
const colours = (t) => { const f = (k) => { const x = (((t * 0.35 + k) % 1) + 1) % 1, v = clamp(Math.abs(x * 6 - 3) - 1, 0, 1); return Math.round(255 * (0.12 + 0.88 * v)); }; return (f(0) << 16) | (f(2 / 3) << 8) | f(1 / 3); };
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
  if (str === STAR) { c.globalCompositeOperation = "destination-out"; c.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 0.115 : 0.25) * h, q = (k * Math.PI) / 5; c.lineTo(w / 2 + Math.sin(q) * r, h * 0.49 - Math.cos(q) * r); } c.closePath(); c.lineJoin = "round"; c.lineWidth = h * 0.03; c.fill(); c.stroke(); }
  else if (str === BOOM) { c.globalCompositeOperation = "destination-out"; c.beginPath(); for (let k = 0; k < 24; k++) { const r = (k % 2 ? 0.14 : k % 4 ? 0.2 : 0.27) * h, q = (k * Math.PI) / 12; c.lineTo(w / 2 + Math.sin(q) * r, h * 0.49 - Math.cos(q) * r); } c.closePath(); c.fill(); }
  else if (str) {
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

/* ---------- the levels ---------- */
/** The same number is always the same level: letter after letter, every fifth level the last ones mixed, every tenth a shower. steps: what is to be burst, one after the other; signs: what the sign shows meanwhile. */
function plan(n) {
  let q = n * 9301 + 49297; const dice = () => (q = (q * 9301 + 49297) % 233280) / 233280, L = PLAY[name].items, nth = n - Math.floor(n / 5) - 1, k = Math.min(1, (n - 1) / 30), known = Math.min(L.length, nth + 1), signs = [], steps = [];
  const sign = (o, list) => { signs.push(o); for (const g of list) steps.push({ g, s: signs.length - 1 }); }, one = (it, times) => sign({ keys: [it.keys], say: it.say, end: it }, Array(times).fill(it.g)), job = { n, k, skill: 0.08 + 0.72 * k, signs, steps };
  if (n % 10 === 0) return { ...job, rain: Math.round(20 + 14 * k), letters: L.slice(Math.max(0, known - 9), known).map((it) => it.g), end: L[known - 1], seconds: Math.round(28 + 2 * k) };
  if (n % 5 === 0) { const from = L.slice(Math.max(0, known - 8), known); let last = null; for (let i = 0; i < 7 + Math.round(3 * k); i++) { let it; do it = from[Math.floor((dice() < 0.6 ? 1 - dice() * 0.5 : dice()) * from.length * 0.999)]; while (it === last); one((last = it), 1); } job.mix = true; }
  else if (nth < L.length) one(L[nth], n < 3 ? 5 : n < 5 ? 7 : n < 9 ? 9 : 10);
  else if (WORDS[name]) { const l = WORDS[name], m = nth - L.length; let i = (m * 2) % l.length, sum = 0; do { const w = l[i++ % l.length]; sign({ keys: [...w.g].map((c) => [c]), word: w, end: w }, [...w.g]); sum += w.g.length; } while (sum < 8); }
  else { const top = Math.min(20, 5 + Math.floor((nth - L.length) * 0.8)); let last = ""; for (let i = 0; i < 6 + Math.round(2 * k); ) { const less = nth % 4 === 3 ? true : nth % 4 === 1 ? dice() < 0.5 : false, r = 2 + Math.floor(dice() * (top - 1)), a = 1 + Math.floor(dice() * (r - 1)), s = less ? `${r}-${a}` : `${a}+${r - a}`; if (s === last) continue; last = s; i++; const [x, y] = less ? [r, a] : [a, r - a], out = String(less ? r - a : r); sign({ keys: [[...s]], sum: less ? ["=" + x, "-a", "=" + y, "-b", "-q"] : ["=" + x, "+a", "=" + y, "+q"], end: L[out - 1] }, [out]); } job.mix = true; }
  return { ...job, end: signs[signs.length - 1].end, seconds: Math.round((11 + steps.length * (job.mix ? mix(4.4, 3.8, k) : signs[0].word ? 3.6 : mix(3.4, 2.7, k))) * mix(1, 0.8, k)) };
}
const lv = levels(() => PLAY[name].id, { name: "Gubbare", quiet: true, begin: setUp, all: party, over() { phase = "over"; if (sign) sign.off = true; sfx.lampOut(); later = []; demo = null; hush(); lv.lose(1.1); } });
/** One letter after the other, or any at all: then a whole lot may burst at once. */
const chains = () => job.n > 3 && (!!job.rain || (job.signs.length === 1 && !job.signs[0].word && !job.signs[0].sum));
const goal = () => job.steps[step], good = (g) => !!job.rain || g === goal()?.g;
function setUp(n) {
  job = plan(n); step = 0; stepT = -9; skill = job.skill; lamps = []; flyers = []; demo = shown = null; turning = false; phase = "play"; t0 = time; dry = quiet = 0; wait = 0.5; goldT = rand(6, 9); boomT = chains() ? rand(3.5, 5.5) : 1e9; wrongT = -9; if (bunch) bunch.off ||= 0.001;
  for (const o of all) if (!o.whizz && !o.free) o.fuse = rand(0.02, 0.35); dropSigns(); lv.time(job.seconds); if (job.rain || !job.signs[0].say) loadVoice("shabd");
  if (job.rain) { const o = { R: new Float32Array(9) }; aim(o, 0.12, 0, 0.16); lv.goals([{ n: job.rain, icon: (x, y, s) => { solids(S.set); solid(S.things[0], 0, x, y - s * 0.06, s * 0.4, o.R, GLOSS, 1, null, DYES[0], LAMP); solidsEnd(); } }]); mates = job.letters; later = [[0.95, ["g_sab"]]]; want(job.end); }
  else { show(0); mates = others(3 + Math.round(skill * 3)); later = [[0.95, question]]; for (const s of job.signs) want(s.end); }
}
function dropSigns() { for (const g of meshes) g?.forEach((p) => dropMesh(p.m)); meshes = []; sign = null; }
/** The sign of one letter, word or sum. A word is made of single letters: one after the other lights up. */
function show(i) {
  const s = job.signs[i], word = !!s.word, c = (word ? i + job.n : items.indexOf(s.end)) % COLOURS.length; let g = meshes[i];
  if (!g) {
    const f = fitted(s.keys.flat(), (s.sum || word ? 196 : 150) * U, (word && s.keys.length > 4 ? 64 : 80) * U, 0, 0, { min: 3.6 * U, max: 6.4 * U, step: 2 }); let at = 0;
    g = meshes[i] = s.keys.map((keys) => { const l = f.strokes.slice(at, (at += keys.reduce((a, k) => a + linesOf(k), 0))); let x0 = 1e9, x1 = -1e9; for (const q of l) for (const p of q.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); } const dx = (x0 + x1) / 2; return { m: mesh(l.map((q) => q.p.map(([x, y]) => [x - dx, y])), f.R), dx }; }); g.w = f.w; g.h = f.h;
  }
  const had = sign; turning = false; stepT = time; sign = { i, g, w: g.w, h: g.h, word, c0: COLOURS[c][0], c1: COLOURS[c][1], x: W / 2, y: had ? had.y : -90 * U, vy: had ? had.vy : 0, on: had ? 0.3 : 0, flash: 0, big: 0, off: false, lit: word ? 0 : 99, fade: 1, plate: had ? had.plate : plateFor(g.w) };
}
/** "A" alone, or the whole line "kha se kharbuja" for a letter that nobody would understand alone. */
const nameOf = (g) => (canSay("=" + g) ? "=" + g : g), question = () => { if (job.rain || !goal()) return []; const s = job.signs[goal().s]; return s.sum || [nameOf(goal().g), "?"]; };
function others(n) {
  const mine = new Set(job.steps.map((q) => q.g)), sums = !!job.signs[0].sum, known = job.mix && !sums ? items.slice(0, Math.max(6, job.n - Math.floor(job.n / 5))) : items;
  if (sums) { const near = new Set(); for (const g of mine) for (const d of [-2, -1, 1, 2]) if (+g + d > 0 && +g + d < 21) near.add(String(+g + d)); return [...near].sort(() => Math.random() - 0.5).slice(0, n + 2); }
  const twins = new Set(ALIKE.filter((l) => l.some((g) => mine.has(g))).flat()), list = known.filter((w) => !mine.has(w.g)), hard = list.filter((w) => twins.has(w.g)), easy = list.filter((w) => !twins.has(w.g)), out = [];
  while (out.length < n && (hard.length || easy.length)) { const l = hard.length && (Math.random() < skill * 0.9 || !easy.length) ? hard : easy; out.push(l.splice((Math.random() * l.length) | 0, 1)[0].g); } return job.mix || job.signs[0].word ? [...new Set([...mine, ...out])].slice(0, 9) : out;
}
function want(it) { if (it.pic && !it.count && !pics.has(it.pic)) { pics.set(it.pic, null); picture(`things/${it.pic}.webp`).then((r) => { if (alive) pics.set(it.pic, r); else drop(r); }).catch(() => pics.delete(it.pic)); } }

/* ---------- balloons ---------- */
const make = (g, x, y, size) => ({ g, slot: 0, right: false, free: false, x, y, vx: 0, vy: 0, lane: x, size, base: size, speed: 0, t: 0, ph: rand(0, 6.28), beat: rand(0.8, 1.3), tilt: 0, vt: 0, yaw: rand(-0.3, 0.3), turn: 0, sq: 0, vs: 0, dx: 0, dy: 1, dye: any(DYES), R: new Float32Array(9), string: null, whizz: 0, fuse: 0, dead: false, touch: 0 });
function rise(g) {
  const slot = slotFor(g); if (slot < 0) return false; const size = size0() * rand(0.95, 1.06), low = all.filter((o) => o.y > H * 0.55); let x = W / 2, far = -1;
  for (let k = 0; k < 7; k++) { const q = rand(size + 10 * U, W - size - 10 * U), d = low.reduce((m, o) => Math.min(m, Math.abs(o.x - q)), W); if (d > far) { far = d; x = q; } }
  const o = make(g, x, H + size * 1.5, size); o.slot = slot; o.right = good(g); o.speed = mix(74, 178, skill) * U * (H / (760 * U)) * rand(0.92, 1.1); o.vy = -o.speed * mix(3.6, 1.9, skill) * (time - t0 < 2.2 ? 1.8 : 1); const last = all[all.length - 1]; if (last && last.dye === o.dye) o.dye = any(DYES); all.push(o); return true;
}
function spawn(dt) {
  if (phase !== "play" || !lv.playing || (wait -= dt) > 0) return; const up = all.filter((o) => !o.whizz && !o.dead && !o.free && !(o.fuse > 0)), early = time - t0 < 2.6;
  if (goldT <= 0 && job.n > 2 && lv.left < job.seconds * 0.8 && !up.some((o) => o.gold)) { if (rise(STAR)) { const o = all[all.length - 1]; o.gold = true; o.right = false; o.dye = 0xffc21c; sfx.glint(0.7); } goldT = rand(10, 15); wait = 0.4; return; }                 // it gives time
  if (boomT <= 0 && !up.some((o) => o.boom)) { if (rise(BOOM)) { const o = all[all.length - 1]; o.boom = true; o.right = false; o.size = o.base = o.size * 1.06; sfx.glint(0.4); } boomT = rand(13, 18); wait = 0.4; return; }
  if (job.rain) { if (up.length >= 9 || lv.need(0) <= 0) return; rise(job.letters[(won + up.length) % job.letters.length]); wait = early ? 0.2 : mix(0.42, 0.3, job.k); return; }
  if (up.filter((o) => o.y > H * 0.24).length >= 6 + Math.round(skill * 1.6) || up.length > 10) return; const g0 = goal()?.g; if (!g0) return; const right = up.filter((o) => o.right && o.y > H * 0.3).length, g = right < 2 || (right < 3 && Math.random() < 0.4) ? g0 : any(mates.filter((m) => !up.some((o) => o.g === m && o.y > H * 0.4)).concat(any(mates))); rise(g); wait = early ? 0.24 : rand(0.4, 0.75);
}
/** The hand burst it, or its fuse did. */
function bang(o, loud = 1) {
  o.dead = true; const r = o.size; if (loud >= 1) sfx.burstPop(); else sfx.pop(rand(0.8, 1.5));
  burst(o.x, o.y, 9 + 9 * loud, 760 * U, o.dye, { life: 0.7, size: Math.max(2.6, r * 0.13), kind: RAG, g: 900 * U, drag: 2.6 }); if (r > 30 * U) burst(o.x, o.y, 9, 620 * U, o.dye, { life: 0.8, size: r * 0.25, kind: RAG, g: 1100 * U, drag: 3 }); burst(o.x, o.y, 5 + 9 * loud, 780 * U, [0xffffff, 0xfff0b0], { life: 0.34, size: 2.2 * U }); rings.push({ x: o.x, y: o.y, r: r * 1.9, t: 0, c: 0xffffff }); if (rings.length > 8) rings.shift();
}
function hit(o, vx, vy, bySelf = false) {
  if (o.dead || o.whizz || o.fuse > 0) return;
  if (o.free) { bang(o, o.size > 30 * U ? 1 : 0.4); buzz(12); return; }
  if (phase !== "play" || !lv.ready || lv.hold || turning) { o.vx += vx * 0.1; return; }
  if (o.gold) { bang(o); sfx.star(1); buzz(30); lv.more(5); burst(o.x, o.y, 30, 640 * U, [0xffd24a, 0xfff4c8, 0xffffff], { life: 0.8, size: 3 * U, g: 420 * U }); return; }
  if (o.boom) { chain(o); return; }
  if (!o.right) {                                                              // the air goes out of it
    if (time - wrongT < 0.45 || time - stepT < 0.4) { o.vx += vx * 0.25; o.lane += clamp(vx * 0.2, -70 * U, 70 * U); return; } wrongT = time; wrongs++; o.whizz = 1.15; o.dir = Math.atan2(-1, clamp(vx / (600 * U), -1.4, 1.4)) + rand(-0.4, 0.4); o.bend = rand(5, 9) * (Math.random() < 0.5 ? -1 : 1); o.bendT = 0.16; sfx.whizz(1.15); buzz(18);
    if (!bySelf) lv.more(-3); const g = o.g; later = [[1.2, () => [nameOf(g), ...question()]]]; quiet = 0; return;
  }
  bang(o); buzz(22); if (!bySelf && !job.rain) lv.combo(o.x, o.y); dry = 0; quiet = 0; later = []; if (!bySelf) { won++; if (!knows) { knows = true; try { localStorage.setItem(KEY, JSON.stringify({ name, knows })); } catch {} } }
  if (job.rain) { if (!bySelf) { lv.got(0, o.x, o.y, o.dye); if (lv.need(0) <= 0) lv.hold = true; } if (!talking() && canSay("=" + o.g)) say("=" + o.g, 0.05); return; }
  const now = goal(), s = sign, part = s.word ? s.g[job.steps.slice(0, step).filter((q) => q.s === now.s).length] : s.g[0]; flyers.push({ x: o.x, y: o.y, t: 0, side: o.x < W / 2 ? 1 : -1, dye: o.dye, count: !bySelf, part, s, last: false });
  { const n = "=" + o.g; if (canSay(n)) say(n, 0.09); else if (!talking()) say(o.g, 0.09); } if (bySelf) return;
  step++; const next = goal(), f = flyers[flyers.length - 1]; if (!next) { f.last = true; lv.hold = true; return; } if (next.s !== now.s) { f.turn = next.s; turning = true; } for (const b of all) if (!b.free && !b.gold && !b.boom) b.right = good(b.g); if (s.word && next.s === now.s) later = [[0.95, () => [nameOf(next.g)]]];
}
/** The one in all colours: three or more balloons turn into right ones, and all of them go off one after the other, the nearest first. */
function chain(o) {
  bang(o); sfx.star(1); sfx.hitBig(); buzz(60); for (let i = 0; i < 3; i++) rings.push({ x: o.x, y: o.y, r: o.size * (3 + i * 2.2), t: -i * 0.12, c: colours(i / 3) }); burst(o.x, o.y, 46, 900 * U, PARTY, { life: 1, size: 3.4 * U, g: 380 * U });
  const up = all.filter((b) => !b.dead && !b.whizz && !b.free && !b.gold && !b.boom && !(b.fuse > 0) && b.y > H * 0.1 && b.y < H).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)), g = goal()?.g; let n = up.filter((b) => b.right).length;
  const most = job.rain ? 99 : Math.min(4, Math.max(1, job.steps.length - step - 1)); if (g && !job.rain) for (const b of up) if (!b.right && n < most) { const slot = slotFor(g); if (slot < 0) break; b.slot = slot; b.g = g; b.right = true; b.sq = 0.2; n++; } let i = 0; for (const b of up) if (b.right && i < most) b.zap = 0.3 + 0.15 * i++; wait = 0.6;
}
/** A letter has reached the sign. */
function arrive(f) {
  if (f.s !== sign) return; sign.flash = 1; burst(sign.x + f.part.dx, sign.y, 14, 420 * U, [sign.c0, 0xffffff], { life: 0.5, size: 2.4 * U }); if (!f.count || phase !== "play") { sfx.ding(0); return; }
  if (sign.word) sign.lit++; lamps.push({ dye: f.dye, t: 0 }); sfx.ding([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17][lamps.length - 1] ?? 12); if (f.last) { party(); return; } if (f.turn == null) return;
  const w = job.signs[sign.i].word; if (!w) { show(f.turn); later = [[0.12, question]]; return; }
  sfx.star(0); buzz(30); burst(sign.x, sign.y, 34, 700 * U, [sign.c0, sign.c1, 0xffffff], { life: 0.9, size: 3 * U, g: 300 * U }); sign.flash = 1.6; lv.hold = true; shown = { r: pics.get(w.pic) || null, t: 0 }; const n = say(w.say, 0.1) || 1.1; later = [[Math.max(1.5, n + 0.3), () => { show(f.turn); lv.hold = false; return question(); }]];
}
/** All lamps are on, or the shower is over. */
function party() {
  if (phase !== "play") return; phase = "party"; t0 = time; const it = job.end, n = it.count || 0, page = n ? 1.5 + n * (n > 10 ? 0.1 : 0.17) + 1.5 : 3.1; lv.win(page); const o = all.filter((b) => !b.dead).sort((a, b) => a.y - b.y); o.forEach((b, i) => { b.fuse = 0.12 + i * 0.09; }); later = [];
  if (sign) burst(sign.x, sign.y, 40, 760 * U, PARTY, { life: 1.6, size: 4.4 * U, kind: SHRED, g: 420 * U, drag: 2.4, up: 60 * U }); bunch = { it, state: 0, x: W / 2, y: H + 240 * U, vy: 0, r: null, n, spoke: 0, off: 0, rot: 0, page };
}
/** The thing hangs from its balloons until the next level begins. */
function partyStep(dt) {
  const b = bunch, it = b.it, t = time - t0; if (phase === "party" && sign) { sign.big += ((t > 0.3 ? 1 : 0) - sign.big) * Math.min(1, dt * 7); if (t > b.page - 0.1) sign.fade = Math.max(0, sign.fade - dt * 3.2); }
  if (b.state === 0 && t > 0.5 && !b.off && (b.n || pics.get(it.pic) || !pics.has(it.pic) || t > 2.6)) {
    b.state = 1; b.from = t; b.r = (!b.n && pics.get(it.pic)) || null; if (b.n) { const n = b.n, cols = n <= 3 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), c = Math.min((W * 0.86) / cols, (H * 0.36) / rows, 118 * U), pace = n > 10 ? 0.1 : 0.17; for (let i = 0; i < n; i++) { const row = (i / cols) | 0, inRow = Math.min(cols, n - row * cols), o = make("", W / 2 + ((i % cols) - (inRow - 1) / 2) * c, H + 80 * U, c * 0.37); Object.assign(o, { free: true, tx: o.x, ty: H * 0.69 + (row - (rows - 1) / 2) * c, hold: 0.1 + i * pace, i, dye: DYES[(i + row) % DYES.length], counted: false }); all.push(o); } b.wait = 0.1 + n * pace + 0.4; }
    else if (b.r) { [[-46, -132], [46, -128], [0, -176]].forEach(([x, y], i) => { const o = make("", W / 2, H + 300 * U, 36 * U); Object.assign(o, { free: true, ox: x * U, oy: y * U, tie: true, dye: DYES[(job.n + i * 2) % DYES.length] }); o.x = b.x + o.ox; o.y = b.y + o.oy; all.push(o); }); b.wait = 0; }
    else b.wait = 0;
  }
  if (b.state === 1 && !b.spoke && !b.off && t > b.from + 0.3 + b.wait) { b.spoke = 1; say(it.say); if (sign) sign.flash = 0.45; }
  if (b.state && b.r) {                                                          // the thing hangs from three balloons; without them it falls
    const up = all.filter((o) => o.tie && !o.dead).length; if (!up && b.y < H * 1.2) { b.vy += 1700 * U * dt; b.rot += 2.2 * dt; } else { const to = b.off > 0 ? -300 * U : H * 0.78 + (3 - up) * 40 * U + Math.sin(time * 1.6) * 5 * U; b.vy += ((to - b.y) * (b.off > 0 ? 5 : 22) - b.vy * (b.off > 0 ? 3 : 7.5)) * dt; } b.y += b.vy * dt;
  }
  if (b.off) { if (b.off < 0.01) { sfx.swish(0.7); all.filter((o) => o.free && !o.tie && !o.dead).forEach((o, i) => { o.fuse = 0.05 + i * 0.04; }); } b.off += dt; if (b.off > 0.95) { all = all.filter((o) => !o.free); bunch = null; } }
}

/* ---------- the hand ---------- */
const now = Array.from({ length: 6 }, () => [0, 0]), was = { on: false, at: -9e9, p: Array.from({ length: 6 }, () => [0, 0]) }, TIPS = [4, 8, 12, 16, 20];
/** A moving hand bursts what it touches. A hand that rests pushes the balloons softly aside, so nothing happens by itself. A wrong one counts only when it was meant: a finger on its way to another balloon just brushes it aside, and one that rises against a resting finger slides past it. */
function hands(dt) {
  if (!ptr.on || ui.busy) { if (was.on) { was.on = false; was.at = stage.t; } away += dt; return; } away = 0;
  const P = ptr.pts, q = now; q[0][0] = ptr.cx; q[0][1] = ptr.cy; TIPS.forEach((i, k) => { q[k + 1][0] = P[i][0]; q[k + 1][1] = P[i][1]; }); const lost = (stage.t - was.at) / 1000, back = !was.on && lost < 0.35 && Math.hypot(q[0][0] - was.p[0][0], q[0][1] - was.p[0][1]) < W;
  if (!was.on && !back) for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; } const span = back ? Math.max(0.05, lost) : dt || 0.016, one = ptr.sign === "point", from = one ? 2 : 0, to = one ? 3 : 6;
  for (const o of all) {
    if (o.dead || o.whizz || o.y > H + o.size * 0.4 || o.hold > 0) continue; const r = o.size;
    for (let i = from; i < to; i++) {
      const ax = was.p[i][0], ay = was.p[i][1], bx = q[i][0], by = q[i][1], vx = (bx - ax) / span, vy = (by - ay) / span, v = Math.hypot(vx, vy), dx = bx - ax, dy = by - ay, t = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = ax + dx * t, py = ay + dy * t, fat = ptr.size * (i ? 0.08 : 0.4), ex = o.x - px, ey = (o.y - py) * 0.9, d = Math.hypot(ex, ey), deep = r + fat - d; if (deep <= 0) continue;
      if (o.touch <= 0) o.came = v > 120 * U; o.touch += dt * 2; if (v > (one ? 90 : 150) * U || (one && o.touch > 0.3) || (v > 45 * U && deep > r * 0.75)) { if (o.right || o.gold || o.boom || o.free || (o.came && (v < 270 * U || o.touch > 0.24))) { hit(o, vx, vy); break; } o.vx += clamp(vx, -700 * U, 700 * U) * dt * 2.2; o.vy += clamp(vy, -700 * U, 500 * U) * dt * 1.4; o.vt += clamp(vx / U, -500, 500) * dt * 0.04; }
      const l = d || 1, nx = d > 1 ? ex / l : rand(-1, 1), ny = ey / l, f = Math.min(1, deep / (r * 0.5)); o.vx += nx * 900 * U * f * dt; o.vy += ny * 500 * U * f * dt; o.lane += nx * 60 * U * f * dt; o.dx = nx; o.dy = ny; o.sq += (-0.16 * f - o.sq) * Math.min(1, dt * 14); break;
    }
  }
  for (let i = 0; i < 6; i++) { was.p[i][0] = q[i][0]; was.p[i][1] = q[i][1]; } was.on = true;
}

/* ---------- everything moves ---------- */
function aim(o, tilt, yaw, nod) { const c = Math.cos(tilt), s = Math.sin(tilt), a = Math.cos(yaw), b = Math.sin(yaw), R = o.R; R[0] = c * a; R[1] = s * a; R[2] = b; R[3] = c * b; R[4] = s * b; R[5] = -a; R[6] = -s; R[7] = c; R[8] = 0; if (nod) spin(R, nod, 0, 0, 1); }
function move(o, dt) {
  o.t += dt; o.touch = Math.max(0, o.touch - dt); if (o.boom) o.dye = colours(time + o.x / W); if (o.zap && (o.zap -= dt) <= 0) { o.zap = 0; hit(o, 0, 0); if (o.dead) return; } if (o.fuse > 0 && (o.fuse -= dt) <= 0) { bang(o, o.free ? 0.4 : 0.7); return; }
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
    o.vt += (-o.tilt * 24 - o.vt * 2.6 + (o.vx / U) * 0.03) * dt; o.tilt = clamp(o.tilt + o.vt * dt, -0.6, 0.6); if (o.y < -o.size * 2) o.dead = true;
  }
  o.vs += (-o.sq * 700 - o.vs * 14) * dt; o.sq = clamp(o.sq + o.vs * dt, -0.3, 0.25); aim(o, o.tilt, o.free ? 0 : Math.sin(o.ph * 0.8 + o.yaw * 9) * 0.2, 0.16); if (!o.free) sway(o, o.size, U, time, dt);
}
/** Balloons keep out of each other's way, so that every letter can be read. */
function apart(dt) {
  for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.whizz || a.free) continue; for (let j = i + 1; j < all.length; j++) { const b = all[j]; if (b.whizz || b.free) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 0.84, d = Math.hypot(dx, dy) || 1, need = (a.size + b.size) * 1.05; if (d >= need) continue; const f = (need - d) / need, nx = dx / d, ny = dy / d, p = 1900 * U * f * dt; a.vx -= nx * p; b.vx += nx * p; a.vy -= ny * p; b.vy += ny * p; a.lane -= nx * f * 130 * U * dt; b.lane += nx * f * 130 * U * dt; } }
}
function signStep(dt) {
  if (shown && (shown.t += dt) > 1.6) shown = null; const s = sign; if (!s) return; const Y = signY(), to = plateFor(s.w); s.plate += (to - s.plate) * Math.min(1, dt * 11); s.vy += ((Y - s.y) * 90 - s.vy * 11) * dt; s.y += s.vy * dt; const before = s.on; s.on += dt; if (before < 0.42 && s.on >= 0.42) sfx.ignite(); s.flash = Math.max(0, s.flash - dt * 2.2); if (phase !== "party") s.big += (0 - s.big) * Math.min(1, dt * 7);
}

/* ---------- drawing ---------- */
const lights = [], PLUGS = [0.42, 0.47, 0.53, 0.6];
const lit = () => sign && !sign.off && (sign.on > 0.66 || PLUGS.some((p) => Math.abs(sign.on - p) < 0.018)), plateFor = (w) => Math.max(126 * U, w + 58 * U);
function wires() { const w = sign.plate / 2 - 20 * U; for (const x of [W / 2 - w, W / 2 + w]) line(x, 0, x, sign.y - 48 * U, 1.6 * U, 0.8, 0x9aa3b0); }
function drawSign() {
  const s = sign; if (!s || s.fade <= 0) return; const y = s.y, w = s.plate, h = 112 * U, a = 1 - s.big, e = 34 * U; if (a > 0.02) { wires(); draw(plate[0], W / 2 - w / 2 + e / 2, y, e, h, 0, a); draw(plate[1], W / 2, y, w - 2 * e + 0.6, h, 0, a); draw(plate[2], W / 2 + w / 2 - e / 2, y, e, h, 0, a); }
  const k = mix(1, Math.min(2.25, (W * 0.84) / s.w), ease(s.big)), Y = mix(y, H * 0.33, ease(s.big)), on = lit(), next = s.word && on && phase === "play" && !turning ? s.lit : -1, wink = 0.36 + 0.26 * Math.sin(time * 5.5), o = s.g.map((p) => ({ c0: s.c0, c1: s.c1, x: W / 2 + p.dx * k, y: Y, k, a: s.fade }));
  s.g.forEach((p, i) => { drawMesh(p.m, { ...o[i], lit: on && i < s.lit ? 1e9 : -9 }); if (i === next) drawMesh(p.m, { ...o[i], lit: 1e9, a: wink }); });
  if (on) shine(() => { s.g.forEach((p, i) => { if (i < s.lit || i === next) drawMesh(p.m, { ...o[i], lit: 1e9, glowing: true, a: i === next ? wink : (0.75 + s.flash * 0.9) * s.fade }); }); for (const f of flyers) flyer(f, true); }, 1.3 + s.flash);
  for (const f of flyers) flyer(f, false);
}
function flyer(f, glowing) { const t = ease(f.t), u = 1 - t, X = W / 2 + f.part.dx, cx = f.x + f.side * 70 * U, cy = Math.min(f.y, sign.y) - 10 * U, x = u * u * f.x + 2 * u * t * cx + t * t * X, y = u * u * f.y + 2 * u * t * cy + t * t * sign.y; drawMesh(f.part.m, { c0: f.s.c0, c1: f.s.c1, x, y, k: mix(0.62, 1, t) * (1 + 0.35 * Math.sin(Math.min(1, f.t * 3) * 3.1416)), a: glowing ? 0.9 : 1, lit: 1e9, glowing }); }
function drawLamps() {                                                          // small places under the sign, as many as there is to find; each right balloon fills one with its colour
  if (!sign || sign.big > 0.6) return; const n = job.steps.length, d = Math.min(27, 262 / n) * U, r = Math.min(1, (d / U) / 24), y = sign.y + 74 * U, a = 1 - sign.big, at = (i) => W / 2 + (i - (n - 1) / 2) * d, big = (l) => r * (l.t > 0.6 ? 1 : 1 + 0.9 * Math.exp(-l.t * 7) * Math.cos(l.t * 16)); for (let i = lamps.length; i < n; i++) draw(ring, at(i), y, 19 * U * r, 19 * U * r, 0, 0.5 * a, 0xffffff);
  if (!lamps.length) return; lamps.forEach((l, i) => glow(at(i), y, 19 * U * big(l), l.dye, 0.55 * a)); solids(S.set); lamps.forEach((l, i) => solid(S.things[0], 0, at(i), y - U, 9.5 * U * big(l), UP, GLOSS, a, null, l.dye, LAMP)); solidsEnd();
}
/** The thing of a word that has just been finished: it pops up under the sign and is gone again. */
function drawShown() { const q = shown, r = q?.r; if (!r) return; const k = ((132 * U) / Math.max(r.w, r.h)) * (q.t < 0.45 ? 1 + 0.6 * Math.exp(-q.t * 9) * Math.sin(q.t * 22 - 1.57) : 1) * ease(q.t / 0.12) * ease((1.6 - q.t) / 0.25); glow(W / 2, sign.y + 178 * U, 130 * U * ease((1.6 - q.t) / 0.4), 0xfff4d8, 0.26); draw(r, W / 2, sign.y + 178 * U, r.w * k, r.h * k, Math.sin(q.t * 7) * 0.05); }
const UP = new Float32Array([1, 0, 0, 0, 0, -1, 0, 1, 0]);
export function frame(t, dt) {
  const pass = Math.min(dt, 0.05); real = lv.paused ? 0 : pass; time += real; begin(t); if (!ready) { room(0.45, []); end(); return; }
  if (!lv.paused) hands(real); if (lv.ready && ptr.on) { goldT -= real; boomT -= real; } spawn(real); for (let left = real; left > 0; left -= 0.02) { const d = Math.min(0.02, left); apart(d); for (const o of all) if (!o.dead) move(o, d); } all = all.filter((o) => !o.dead); signStep(real); moveParts(real);
  for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += real / 0.62; if (f.t >= 1) { flyers.splice(i, 1); arrive(f); } } for (const l of lamps) l.t += real; if (bunch) partyStep(real);
  for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= real) <= 0) { const [, ids] = later.splice(i, 1)[0]; sayAll(typeof ids === "function" ? ids() : ids); quiet = 0; }
  if (phase === "play" && lv.ready && !lv.hold) { dry += real; quiet += real; if (quiet > 7.5 && away < 9 && !later.length) { quiet = 0; sayAll(question()); } }
  lights.length = 0; lights.push([W * 0.3, H * 0.5, H * 0.5, 0xfff0d6, 0.34]); if (lit()) lights.push([W / 2, mix(sign.y, H * 0.33, sign.big), mix(170, 260, sign.big) * U, sign.c0, (0.42 + sign.flash * 0.28) * sign.fade]); room(0.46, lights); handLight();
  const help = phase === "play" && !job.rain && dry > 7 ? 0.5 + 0.5 * Math.sin(time * 5) : 0; if (help) for (const o of all) if (o.right && !o.whizz) glow(o.x, o.y, o.size * 2.1, 0xffffff, 0.2 + 0.4 * help);
  if (bunch?.r && bunch.state) for (const o of all) if (o.tie) { const k = o.size * 1.34; line(o.x - o.R[6] * k, o.y + o.R[7] * k, bunch.x, bunch.y - 56 * U, 1.6 * U, 0.85, 0xf4efe4); }
  for (const o of all) if (o.string) thread(o.string, U);
  solids(S.set); for (const o of all) if (!(o.hold > 0)) solid(S.things[o.slot], 0, o.x, o.y, o.size * (help && o.right ? 1 + 0.05 * help : 1), squeezed(o), GLOSS, 1, null, o.dye, LAMP); solidsEnd();
  if (bunch?.r && bunch.state) { const r = bunch.r, k = (128 * U) / Math.max(r.w, r.h); draw(r, bunch.x, bunch.y, r.w * k, r.h * k, bunch.rot + Math.sin(time * 1.6) * 0.04); }
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += real / 0.26; if (q.t >= 1) { rings.splice(i, 1); continue; } if (q.t < 0) continue; const s = q.r * (0.5 + 1.1 * (1 - (1 - q.t) ** 2)); draw(ring, q.x, q.y, s * 2, s * 2, 0, 0.8 * (1 - q.t), q.c, 1); }
  drawSign(); drawLamps(); drawShown(); drawParts(); teach(real); if (ptr.on && !ui.busy) tip(); lv.frame(pass); end();
}
function tip() { const P = ptr.pts, c = sign ? sign.c0 : 0xffc21c; for (const i of ptr.sign === "point" ? [8] : TIPS) { glow(P[i][0], P[i][1], 17 * U, c, 0.55); glow(P[i][0], P[i][1], 6 * U, 0xffffff, 0.9); } }
/** Without a hand a drawn one shows what to do: it goes to the right balloon and taps it. That doesn't count. */
function teach(dt) {
  if (phase !== "play" || !lv.ready || away < (knows ? 7 : 0.8)) { demo = null; return; }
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
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ name, knows })); } catch {} };
function choose(n) {
  if (!ready) return; if (n === name) { if (phase === "play" && lv.ready && !lv.hold) { quiet = 0; later = []; sayAll(question()); } return; }
  hush(); name = n; items = PLAY[n].items; PLAY[n].packs.forEach(loadVoice); for (const k in buttons) buttons[k].classList.toggle("on", k === n); remember(); lv.start(1e9);
}
export async function open() {
  alive = true; ready = false; W = 0; layout(); time = 0; all = []; flyers = []; rings = []; lamps = []; later = []; meshes = []; sign = bunch = demo = null; phase = ""; won = wrongs = 0; away = 9; clearParts(); name = "abc"; knows = false;
  try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (PLAY[s.name]) name = s.name; knows = !!s.knows; if (s.places) { for (const k in PLAY) { const i = s.places[k]; if (i > 0 && read(PLAY[k].id).at === 1) put(PLAY[k].id, i + 1 + Math.floor(i / 4)); } remember(); } } catch {} items = PLAY[name].items;        // who had got as far as M before there were levels goes on there
  const box = el("div.sets"); buttons = {}; for (const k in PLAY) buttons[k] = el("button.round" + (k === name ? ".on" : ""), { point: true, air: () => choose(k), text: PLAY[k].face, label: PLAY[k].face }, box);
  const voices = Promise.all(PLAY[name].packs.map(loadVoice)); loadPoint(); for (const s of plan(read(PLAY[name].id).at).signs) want(s.end); await Promise.all([loadGlyphs(), document.fonts.load('700 100px Baloo', "Aअ1")]); if (!alive) return;
  openInk(); openShine(); openHandLight(); pictures(); sheetOpen(); await Promise.race([voices, new Promise((r) => setTimeout(r, 1500))]); if (!alive) return; await lv.open(); ready = alive;
}
export function close() {
  alive = ready = false; closeHandLight(); lv.close(); hush(); dropDemo(); clearParts(); dropSigns(); pics.forEach(drop); pics.clear(); drop(ring); if (plate) drop(plate.all); ring = plate = shown = null; if (S) { stage.gl.deleteTexture(S.t); dropSolids(S.set); S = null; } all = []; flyers = []; buttons = {}; phase = "";
}
export function resize() { layout(); if (!ready) return; lv.resize(); if (sign) { const { i, on, y, big, lit, off } = sign, t = turning; dropSigns(); show(i); Object.assign(sign, { on, y, big, lit, off }); turning = t; for (const f of flyers) { f.t = 1; f.s = sign; f.part = sign.g[Math.min(sign.g.length - 1, sign.lit)] || sign.g[0]; } } }
export const look = { dim: 0 };
/** Balloons that stand still, for the picture on the home screen: [letter, x, y, size, colour, tilt] each. */
export function still(list) {
  U = 1; W = stage.W; H = stage.H; if (!S) { flush(); sheetOpen(); } const l = list.map(([g, x, y, size, dye, tilt]) => { const o = make(g, x, y, size); o.dye = dye; o.slot = slotFor(g); aim(o, tilt, 0, 0.16); for (let i = 0; i < 90; i++) sway(o, size, 1, i / 60 + x, 1 / 60); return o; });
  for (const o of l) thread(o.string, 1.3); solids(S.set); for (const o of l) solid(S.things[o.slot], 0, o.x, o.y, o.size, o.R, GLOSS, 1, null, o.dye, LAMP); solidsEnd();
}
/** For the tests. place: balloons that stand still, [x, y, a letter or whether it is the right one]. */
export const test = {
  lv, plan, choose, get job() { return job; }, skill: (k) => { skill = k; }, gold: () => { goldT = 0; }, win: () => { step = job.steps.length; party(); },
  place: (l) => { wait = 1e9; all = []; for (const [x, y, right] of l) { const g = typeof right === "string" ? right : right ? goal().g : mates.find((m) => !good(m)), slot = slotFor(g); all.push(Object.assign(make(g, x * W, y * H, size0()), { slot, right: good(g) && g !== STAR && g !== BOOM, gold: g === STAR, boom: g === BOOM, still: true })); } },
  whizz: () => { const o = all.find((b) => !b.right && !b.whizz && !b.free && !b.gold); if (o) hit(o, 100, -300); }, hit: () => { const o = all.find((b) => b.right && !b.whizz); if (o) hit(o, 0, -300); },
};
export const debug = () => ({ ready, phase, set: name, letter: job && goal()?.g, step, steps: job?.steps.length, lamps: lamps.length, wrongs, won, turning, skill: +skill.toFixed(3), away: +away.toFixed(1), demo: !!demo, knows, sign: sign && { x: sign.x, y: +sign.y.toFixed(1), big: +sign.big.toFixed(2), i: sign.i, lit: sign.lit }, lv: lv.debug(), all: all.map((o) => ({ g: o.g, right: o.right, gold: !!o.gold, boom: !!o.boom, free: o.free, x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.size), whizz: o.whizz > 0 })) });

// Jodi Milao, finding pairs: thick cards of enamel and gold float in the room. A finger that rests on one for a moment, or a
// pinch, turns it over, and it comes forward, in front of the hand. Two that belong together clap against each other and fly to
// the player's pile. Others turn back. Levels (yaad.js): all pairs with so many wrong looks; sometimes the cards don't show themselves at
// the beginning, sometimes two of them change places; in every fifth level the robot's hand plays along and remembers better every time.
// Or two people in turns, without levels. Four sets: pictures, A with an apple, a Hindi letter with its picture, a number with as many things.
import { stage, begin, end, room, draw, drop, glow, shade, under, region, paint } from "../engine/gl.js";
import { closeModels, about, after, lens, seen } from "../engine/model.js";
import { openScore, closeScore, number, crownAt, trophy, GOLDEN, AZURE } from "../engine/score.js";
import { levels } from "../engine/levels.js";
import { ptr } from "../engine/pointer.js";
import { openMirror, closeMirror, mirror, worn, lag, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline } from "../engine/outline.js";
import { openEdge, cutHand } from "../engine/edge.js";
import { burst, moveParts, drawParts, clearParts, SHRED } from "../engine/parts.js";
import { json } from "../engine/assets.js";
import { demoPoint, loadPoint, dropDemo } from "../engine/demo.js";
import { loadVoice, say, canSay, hush } from "../engine/voice.js";
import { el, ui } from "../engine/ui.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";
import { loadHand, POSES, robotFace } from "./haath.js";
import { SETS } from "./words.js";
import { THICK, openCards, closeCards, fronts, drawCards } from "./patte.js";
import { LEVELS, TALL, wall, memory, shuffled, level, misses } from "./yaad.js";

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), over = (t, k = 1.4) => { t = clamp(t, 0, 1) - 1; return 1 + (k + 1) * t * t * t + k * t * t; }, any = (l) => l[(Math.random() * l.length) | 0];
const KEY = "shahzad.jodi", KNOWS = "shahzad.knows.jodi", MINE = 0xffc93c, YOURS = 0x6cc0ff, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff], rgb = (c, k) => [(((c >> 16) & 255) / 255) ** 2, (((c >> 8) & 255) / 255) ** 2, ((c & 255) / 255) ** 2, k], LIGHT = [rgb(MINE, 1), rgb(YOURS, 1)];
// the enamel of the cards and the paint of the robot, another one for every level
const DYES = [[0.02, 0.33, 0.62], [0.62, 0.04, 0.14], [0, 0.42, 0.3], [0.34, 0.1, 0.56], [0, 0.42, 0.46], [0.72, 0.14, 0.36], [0.78, 0.3, 0.02], [0.06, 0.07, 0.11]], PAINTS = [[0xe5262c, 0x24272e], [0x1664ff, 0xf1f4f8], [0xffbd12, 0x17181c], [0xf1f4f8, 0x16a656], [0xff6a13, 0xf4f6fa], [0x17191f, 0xe0aa35], [0x2b63f0, 0xffd21c], [0xf1f4f8, 0xe5262c]];
const TURN = 0.44, HOLD = 0.36, SWAP = 0.95, look = () => (rival() ? 1.5 - 0.42 * Math.min(1, lv.n / 40) : 1.35);       // how long a card takes to turn, how long the finger rests on it, how long two take to change places, how long two that don't belong together stay
/* ---------- what is on the cards ---------- */
const THINGS = "mango elephant umbrella watermelon duck kite grapes rocket icecream football gift horse crown phool xylophone apple nest cake kamal lattu ship pencil lemon oon bhutta jug yoyo ball ghadi nariyal anar orange tomato gamla vase tara dil dhanush matar auzar".split(" ");
const ALIKE = ["apple tomato anar", "mango orange lemon", "phool kamal", "football ball yoyo lattu", "jug vase gamla nariyal", "tara crown"].map((s) => s.split(" ")), HINDI = [...SETS.swar.items, ...SETS.vyanjan.items].filter((w) => w.pic);
const WORD = {}; for (const w of [...SETS.abc.items, ...HINDI]) WORD[w.pic] = w.say;                                // the line that names a picture: "aa se aam"
const PLAY = { pics: { packs: ["hindi", "abc"], most: 15 }, abc: { packs: ["abc", "naam_abc"], most: 15 }, hindi: { packs: ["hindi", "naam_hindi"], most: 15 }, ginti: { packs: ["ginti", "naam_ginti"], most: 9 } }, NAMES = Object.keys(PLAY);
let deck = [], at = { abc: 0, hindi: 0 };
/** What the next n pairs show: [[first card, second card, what is said when they are found, what is said when the first one turns over], …] */
function chosen(set, n) {
  if (set === "abc" || set === "hindi") { const all = set === "abc" ? SETS.abc.items : HINDI; return Array.from({ length: n }, (_, i) => { const k = (at[set] + i) % all.length, w = all[k]; return [{ big: w.g, hue: (k * 47 + 205) % 360, sat: 70 }, { pic: w.pic, mark: w.g }, w.say, "=" + w.g]; }); }
  if (set === "ginti") return Array.from({ length: n }, (_, i) => { const w = SETS.ginti.items[i]; return [{ big: w.g, hue: (i * 67 + 205) % 360, sat: 70 }, { pic: w.pic, many: w.count }, w.g, "=" + w.g]; });
  const out = [], put = [], strict = n < 10; while (out.length < n) { if (!deck.length) deck = shuffled(THINGS.filter((k) => !out.includes(k))); const k = deck.pop(), like = ALIKE.find((g) => g.includes(k)); if (strict && like && out.some((o) => like.includes(o))) { put.push(k); if (put.length > 30) break; continue; } out.push(k); } deck.unshift(...put);
  return out.map((k) => [{ pic: k }, null, WORD[k], null]);
}

let alive = false, ready = false, pic = null, H = null, box = null, W = 0, HH = 0, U = 1, time = 0, round = 0, size = 100, place = [], shape = "";
let cards = [], picked = [], joins = [], piles = [[], []], points = [0, 0], shown = [0, 0], bump = [0, 0], phase = "wait", t = 0, turn = 0, duo = false, set = "pics", job = null, wrong = 0, decided = 0, icons = {}, games = 0, tries = 0, streak = 0, result = null, later = [], mind = null, plan = null, pairs = 3, dye = DYES[0];
let pilot = false, met = false, touched = false, here = 0, away = 9, idle = 0, tip = null, spent = null, spentT = 0;
const arm = { x: 0, y: -200, x0: 0, y0: 0, tx: 0, ty: 0, t: 1, len: 0.4, up: 1, size: 200, lean: 0, gone: 0, joy: 0, pose: "" }, fake = { a: 0, x: 0, y: 0, x0: 0, y0: 0, t: 0, to: null, step: 0, n: 0 };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ set, at })); } catch {} }, tell = (id, delay = 0) => later.push([delay, id]), knows = () => localStorage.getItem(KNOWS), rival = () => !duo && !!job?.robot, solo = () => !duo && !pilot && !!job && !job.robot, flat = () => phase === "deal" || (decided === 2 && !rival()), robot = () => turn === 1 && !duo, shut = (c) => c.to === 0 && c.open < 0.05;

function layout() {
  W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); const key = W + "x" + HH + "x" + pairs; if (key === shape) return; shape = key; const r = wall(pairs * 2, W, HH); size = r.size; place = r.at;
  cards.forEach((c) => { [c.x, c.y] = place[c.i]; c.go = null; }); if (H) H.floor = HH * 2;
}

/* ---------- a level ---------- */
const lv = levels("jodi", { name: "Jodi Milao", begin: setUp, quiet: true, left: 124 }), icon = (n, k = 1) => (x, y, z) => draw(icons[n], x, y, z * k, (z * k * icons[n].h) / icons[n].w);
/** So many wrong looks, or the robot sits on the other side and whoever has more than half of the pairs first wins. Never cards that are too small for a finger. */
let chain = 0;                                         // pairs found without a wrong look in between
function setUp(n) { chain = peekT = 0; seenAll = [];
  W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); job = level(n, PLAY[set].most); const less = job.robot ? 2 : 1; while (job.pairs > 3 && wall(job.pairs * 2, W, HH).size < 54) job.pairs -= less;
  duo = pilot = false; hush(); later = []; if (job.robot) { job.need = (job.pairs + 1) / 2; lv.keep(); lv.fill(0); lv.goals([{ n: job.need, icon: icon("pair", 1.22) }, { n: job.need, rival: true, icon: icon("face") }]); }
  else { const [all, three, two] = misses(job.pairs, job.kind), more = 2 * Math.min(3, lv.fails); lv.count(all + more, three + 1, two + 1); lv.goals([{ n: job.pairs, icon: icon("pair", 1.22) }, { n: all + more, stock: true, icon: icon("finger", 0.92) }]); } deal();
}
/** Three pairs without a wrong look: all cards show themselves for a moment. */
let seenAll = [], peekT = 0;
function peek() { seenAll = cards.filter((c) => shut(c)); peekT = 1.5; for (const c of seenAll) { c.peek = true; c.to = 1; c.t = 0; c.dir = 1; c.p = 0; } sfx.palat(1); sfx.glint(0.8); }
function peeks(dt) { if (peekT <= 0 || (peekT -= dt) > 0) return; for (const c of seenAll) if (!picked.includes(c) && cards.includes(c) && c.to) shutAgain(c); seenAll = []; sfx.palat(0.6); }
/** A pair has clapped together: the light that flies to its plate, and whether that was the last one. */
function scores(j) {
  if (pilot || duo || decided) return; const [x, y] = middle(j), me = j.who === 0; lv.got(me ? 0 : 1, x, y, me ? 0xffd24a : YOURS, 0.25); if (me && ++chain > 1) { lv.combo(x, y, chain); if (chain % 3 === 0 && cards.length > 3) peek(); }
  if (job.robot) { if (me) lv.fill(points[0] / job.need); else while (lv.stars > 1 && points[1] >= job.need * (lv.stars === 3 ? 0.34 : 0.67)) lv.slip(); if (points[j.who] >= job.need) ends(j.who === 0); } else if (!cards.length) ends(true);
}
/** Two that don't belong together: one look less. In some levels two cards change places after every second one. True: now something else happens than the next look. */
function misses_() { wrong++; chain = 0; lv.use(1); lv.spend(); if (!lv.goal[1].left) { ends(false); return true; } return job.kind === "swap" && wrong % 2 === 0 && swaps(); }
function swaps() {
  const l = shuffled(cards.filter(shut)); if (l.length < 3) return false; const a = l[0], b = l.slice(1).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[(Math.random() * Math.min(4, l.length - 1)) | 0];
  [a.i, b.i] = [b.i, a.i]; a.go = { x: a.x, y: a.y, t: 0, s: 1 }; b.go = { x: b.x, y: b.y, t: 0, s: -1 }; phase = "swap"; t = 0; sfx.palat(0.8); return true;
}
/** The level is decided. The robot's hand falls to pieces, or it wags its thumb; without a robot the cards that are left show what was where. */
function ends(won) {
  if (decided || !lv.playing) return; picked = won ? picked : []; decided = won ? 1 : 2; phase = "end"; t = 0; plan = null; if (won && (set === "abc" || set === "hindi")) { at[set] += job.pairs; store(); }
  if (!job.robot) { if (won) { lv.win(1.35); tell(any(["wah1", "wah2", "wah3", "wah4", "wah5"]), 1.2); } else { lv.lose(1.9); for (const c of cards) if (!c.to) { c.to = 1; c.t = -0.04 * c.i; } sfx.palat(1); } return; }
  if (won) { lv.win(1.9); buzz(90); if (H) { H.burst(H.point(3, [0, 0, 0.4]), 620, 0, null); sfx.smash(0.9); arm.gone = 1; } tell(any(["c_jeet1", "c_jeet2"]), 0.6); } else { lv.lose(2.4); goes(W * 0.5, HH * 0.42, 0.55); sfx.servo(0.9, 1.2, 0.3); tell("c_haar1", 0.3); }
}

/* ---------- a new round ---------- */
async function deal() {
  const my = ++round; phase = "wait"; cards = []; picked = []; joins = []; piles = [[], []]; points = [0, 0]; shown = [0, 0]; bump = [0, 0]; tries = streak = wrong = decided = 0; plan = null; tip = spent = null; drop(result?.r); result = null;
  const l = duo ? LEVELS[Math.min(1 + games, LEVELS.length - 1)] : [job.pairs, ...(job.robot || [1, 1, 0])], q = (lv.n / 5) | 0; W = stage.W; HH = stage.H; U = Math.min(W / 412, HH / 760); pairs = Math.min(l[0], PLAY[set].most); while (duo && pairs > 3 && wall(pairs * 2, W, HH).size < 54) pairs -= 2;       // never too small for a finger
  dye = DYES[(duo ? games + 4 : lv.n - 1) % DYES.length]; mind = memory(l[1] * (1 - 0.12 * Math.min(4, lv.fails)), l[2]); if (H) { H.whole(); arm.pose = ""; const [a, b] = PAINTS[q % PAINTS.length]; H.dye = { paint: a, paint2: b, amber: 0xffb21c, tail: 0xffb21c, lamp: 0xffb21c }; H.glow = { amber: 1.6, tail: 1.6, lamp: 1.6 }; } arm.gone = 0;
  const all = chosen(set, pairs), faces = [], made = []; all.forEach(([a, b, both, first], p) => { faces.push(a); const i = faces.length - 1; if (b) faces.push(b); made.push({ pair: p, face: i, both, says: first, hue: a.hue }, { pair: p, face: b ? i + 1 : i, both, says: b ? null : first }); });
  for (const n of PLAY[set].packs) loadVoice(n); await fronts(faces); if (!alive || my !== round) return; shape = ""; const order = shuffled(made); cards = order.map((c, i) => ({ ...c, id: i, i, x: 0, y: 0, to: 0, open: 0, t: 1, dir: 1, p: 0, yaw: 0, vy: 0, pitch: 0, vp: 0, z: 0, vz: 0, no: 0, dx: 0, dy: 0, at: 0, wob: Math.random() * 9 })); layout();
  const known = shuffled(cards).slice(0, Math.round(l[3])); for (const c of known) mind.known.set(c.id, c.pair); phase = "deal"; t = 0;
}
const dealt = () => 0.35 + cards.length * 0.045 + 0.5, blind = () => !duo && job?.kind === "blind", looked = () => dealt() + (blind() ? -0.2 : Math.min(3.4, 1.2 + 0.14 * cards.length));
function next(who, same = false) { if (who === 1) chain = 0;
  turn = who; phase = robot() ? "robot" : "mine"; t = 0; plan = null; picked = []; idle = 0; spent = tip && over_(tip[0], tip[1]); spentT = 0; if (!same) { streak = 0; mind.sleep(); }
  if (pilot) return; if (duo && !same && tries && tries < 5) tell(who ? "c_doosra" : "c_pehla", 0.1); else if (rival() && !who && !same && tries && Math.random() < 0.3) tell(any(["c_baari", "c_khelo"]), 0.1);
}

/* ---------- turning cards over ---------- */
function flip(c, dir = 1) { c.peek = false; c.to = 1; c.t = 0; c.dir = dir; c.p = 0; picked.push(c); sfx.palat(1); buzz(12); idle = 0; touched = true; mind.see(c.id, c.pair); if (c.says && canSay(c.says) && !pilot) say(c.says, 0.22); if (picked.length === 2) { phase = "look"; t = 0; if (!pilot) { tries++; if (!knows()) localStorage.setItem(KNOWS, 1); } } }
function shutAgain(c) { c.to = 0; c.t = 0; c.dir = -c.dir; }
/** Two are open: do they belong together? */
function looks() {
  const [a, b] = picked; if (a.pair === b.pair) { if (t > TURN + 0.12) join(a, b); return; }
  if (t > TURN + 0.1 && !a.no && !a.shaken) { a.shaken = true; a.no = b.no = 1; sfx.knock(0.28, 0.62); } if (t > TURN + look() && a.to) { a.shaken = false; shutAgain(a); shutAgain(b); sfx.palat(0.6); } if (!a.to && t > TURN + look() + 0.35 && !(solo() && misses_())) next(pilot || solo() ? 0 : 1 - turn);
}
function join(a, b) {
  const [ax, ay, , as] = where(a), [bx, by, , bs] = where(b), left = ax <= bx; joins.push({ a, b, t: 0, who: turn, A: [ax, ay, as], B: [bx, by, bs], side: left ? 1 : -1, hit: false, slot: piles[turn].length }); cards = cards.filter((c) => c !== a && c !== b); mind.forget(a.id); mind.forget(b.id); points[turn]++; streak++;
  if (cards.length) next(turn, true); else { phase = "last"; t = 0; }
}
/** The two fly to each other, clap together, show themselves and go to the pile. */
const MEET = 0.3, STAY = 0.95, HOME = 1.4;
function joinsMove(dt) {
  for (const j of [...joins]) {
    j.t += dt; if (j.t > MEET && !j.hit) { j.hit = true; const [x, y] = middle(j); burst(x, y, 30, 430 * U, [0xffe9a8, 0xffffff, 0xffc21c], { life: 0.6, size: 2.6 * U, g: 420 * U }); sfx.taali(1); buzz(34); scores(j); if (!pilot) { if (j.a.both && canSay(j.a.both)) say(j.a.both, 0.12); if (streak > 1 && !decided && j.who === turn && !robot() && Math.random() < 0.6) tell(any(["wah1", "wah2", "wah3", "wah4", "wah5"]), 1.45); } }
    if (j.t > HOME) { joins.splice(joins.indexOf(j), 1); piles[j.who].push({ face: j.a.face }); shown[j.who]++; bump[j.who] = 1; sfx.tick(0.5); }
  }
}
const middle = (j) => { const w = big() * 1.05; return [clamp(mix((j.A[0] + j.B[0]) / 2, W / 2, 0.5), w, W - w), clamp(mix((j.A[1] + j.B[1]) / 2, HH * 0.45, 0.5), 138 + w * 0.6, HH - w)]; };
/** Where card i of a pile lies, small, in the corner of its player. */
const pileSize = () => 40 * U; function slot(p, i, n) { const s = pileSize(), from = 92 * U, room_ = W / 2 - from - s * 0.6, gap = Math.min(17 * U, room_ / Math.max(1, n - 1)), x = from + i * gap; return [p ? W - x : x, HH - 50 * U]; }

/* ---------- the player's finger ---------- */
const big = () => clamp(Math.max(size * 1.2, Math.min(150 * U, W * 0.33)), size, size * 1.75);
/** The card at x, y that is face down, or null. */
function over_(x, y, more = 5 * U) { let b = null, d0 = 1e9; for (const c of cards) { if (!shut(c) || c.go) continue; const [cx, cy, k] = seen(c.x, c.y, c.z), w = (size * k) / 2 + more, h = (size * TALL * k) / 2 + more; if (Math.abs(x - cx) < w && Math.abs(y - cy) < h) { const d = Math.hypot(x - cx, y - cy); if (d < d0) { d0 = d; b = c; } } } return b; }
function touches(on, x, y, down, dt, take = true) {
  let hit = null; if (on) {
    const was = tip, g = Math.min(1, dt / 0.1); tip = was ? [x, y, was[2] + (x - was[2]) * g, was[3] + (y - was[3]) * g] : [x, y, x, y + 90 * U]; const moves = Math.hypot(x - tip[2], y - tip[3]) / U;      // how far it is ahead of a point that follows it slowly: a finger that trembles rests, one that passes by doesn't
    if (was && dt > 0) wind(x, y, (x - was[0]) / dt, (y - was[1]) / dt, dt); hit = !ui.busy && over_(x, y); if (hit !== spent) spent = null; else if (spent && (spentT += dt) > 0.75) spent = null;                       // a finger that was still lying there from the turn before has to mean it
    if (hit && take) { const [cx, cy, k] = seen(hit.x, hit.y, hit.z), ox = clamp((x - cx) / (size * k * 0.5), -1, 1), oy = clamp((y - cy) / (size * k * TALL * 0.5), -1, 1), push = hit.p * dt; hit.vy += ox * 60 * push; hit.vp += oy * 60 * push; hit.vz -= 1500 * U * push; if (hit !== spent) hit.p += (dt / HOLD) * (moves < 14 ? 1 : moves < 34 ? 0.3 : 0) * (ptr.sign === "open" ? 0.5 : 1); if (down || hit.p >= 1) { flip(hit, ox < 0 ? 1 : -1); hit = null; } }
  } else tip = null;
  for (const c of cards) if (c !== hit || !take) c.p = Math.max(0, c.p - dt * 4);
}
/** The hand moves the air: cards near it sway. */
function wind(x, y, vx, vy, dt) { const v = Math.hypot(vx, vy) / U; if (v < 160) return; const R = size * 1.5; for (const c of cards) { const dx = c.x - x, dy = c.y - y, q = (dx * dx + dy * dy) / (R * R); if (q > 1 || c.to) continue; const k = (1 - q) * dt * Math.min(1, 900 / v) / U; c.vy += clamp(vx, -900 * U, 900 * U) * k * 0.05; c.vp += clamp(vy, -900 * U, 900 * U) * k * 0.035; } }

/* ---------- the robot's turn ---------- */
function goes(x, y, len) { arm.x0 = arm.x; arm.y0 = arm.y; arm.tx = x; arm.ty = y; arm.t = 0; arm.len = len; }
function robots(dt) {
  const ids = () => cards.filter(shut).map((c) => c.id), of = (id) => cards.find((c) => c.id === id);
  if (!plan) { if (t < (streak ? 0.75 : 0.35)) return; const c = of(mind.first(ids())); plan = { c, t: 0, step: 0 }; reachFor(c); }
  plan.t += dt; const c = plan.c; if (plan.step === 0) { [arm.tx, arm.ty] = seen(c.x, c.y, c.z); if (arm.t >= 1) { plan.step = 1; plan.t = 0; } }
  else if (plan.step === 1) { arm.up = Math.max(0, 1 - plan.t / 0.13); c.p = 1 - arm.up; c.vz -= 900 * U * c.p * dt; if (plan.t > 0.17) { plan.step = 2; plan.t = 0; flip(c, Math.random() < 0.5 ? 1 : -1); goes(arm.x, arm.y - size * 0.35, 0.3); } }
  else { arm.up = Math.min(1, plan.t / 0.2); if (plan.t > TURN + 0.18 && picked.length === 1) { const d = of(mind.second(ids(), c.pair)); plan = { c: d, t: 0, step: 0 }; reachFor(d); } }
}
function reachFor(c) { const [x, y] = seen(c.x, c.y, c.z), far = Math.hypot(x - arm.x, y - arm.y); goes(x, y, clamp(0.26 + far / (1500 * U), 0.32, 0.62)); sfx.servo(0.4, 1.25, 0.12); }
/** The robot's hand: it waits at the top with moving fingers, in its turn the tip of its first finger goes to the cards. */
function reaches(dt) {
  if (!H) return; if (arm.gone) { H.move(dt); return; } const act = robot() && (phase === "robot" || phase === "look") && plan, joy = phase === "end" && decided === 2 && rival(), pose = (n, k) => { if (arm.pose !== n) { arm.pose = n; H.pose(n, k); } };
  if (act) pose("point", 380); else if (joy) { pose("up", 300); if (t > 3.9 && arm.tx < W) goes(W * 1.9, HH * 0.42, 0.5); }
  else if (phase !== "end") { const p = POSES.relax.map((f) => f.slice()), on = time % 3.6 < 1.4 ? 1 : 0.1; for (let f = 0; f < 4; f++) { const h = Math.max(0, Math.sin(time * 11 - f * 0.95)); p[f][0] += 18 * h * on - 6; p[f][1] -= 9 * h * on; } arm.pose = "relax"; H.wants(p, 420); const y = !rival() || phase === "wait" ? -260 * U : 84 + Math.sin(time * 1.2) * 2 * U, x = W * 0.7; if (Math.abs(arm.tx - x) + Math.abs(arm.ty - y) > 6 * U) goes(x, y, 0.55); arm.up = Math.min(1, arm.up + dt * 4); }
  arm.t = Math.min(1, arm.t + dt / arm.len); const e = ease(arm.t), lift = Math.sin(e * PI) * 30 * U; arm.x = mix(arm.x0, arm.tx, e); arm.y = mix(arm.y0, arm.ty, e) - lift * 0.5;
  const want = joy ? 235 * U : clamp((arm.y + 24) / 2.45, 172 * U, 330 * U); arm.size += (want - arm.size) * Math.min(1, dt * 9); arm.lean += ((joy ? -PI / 2 : clamp((arm.x - W * 0.62) / W, -0.5, 0.5) * 0.5) - arm.lean) * Math.min(1, dt * 8); arm.joy += ((joy ? 1 : 0) - arm.joy) * Math.min(1, dt * 7);
  Object.assign(H.at, { x: 0, y: 0, z: 0, size: arm.size, yaw: 0.1, tip: 0.42, lean: arm.lean, bend: 0.1, side: 0, roll: 0 }); H.move(dt);
  const f = act ? H.point(7, [0, 0, 0.13]) : H.point(10, [0, 0, 0.13]).map((v) => v * (1 - arm.joy)), nod = joy && t > 0.75 && t < 2.6 ? 26 * U * Math.max(0, Math.sin((t - 0.75) * 7)) : 0, z = (THICK * size) / 2 + 6 * U + arm.up * 46 * U, k = lens.far / (lens.far - z), cx = W / 2, cy = HH / 2; H.at.x = cx + (arm.x + nod - cx) / k - f[0]; H.at.y = cy + (arm.y - cy) / k - f[1]; H.at.z = z - f[2]; H.move(0);
}

/* ---------- who is there ---------- */
function players(dt) {
  if (ptr.on) { here += dt; away = 0; } else { away += dt; if (away > 0.7) here = 0; }
  // whoever is still thinking which card to take must not lose what they have just looked at: the show begins only when nobody has come, or after a long while, and cards are dealt anew only when it has turned some
  if (here > 0.12) { met = true; if (pilot) { pilot = false; fake.to = null; if (touched) { hush(); later = []; deal(); } } } else if (!pilot && !ptr.on && !tries && !picked.length && phase === "mine" && t > (met ? 15 : knows() ? 6 : 1.6) && away > 1.6) { pilot = true; met = touched = false; fake.n = 0; fake.to = null; }
  if (phase === "mine" && !pilot) idle += dt; else if (pilot) idle = 0;
}
/** The hand that shows how: it touches a card, then the one that belongs to it. */
function shows(dt) {
  const help = !pilot && phase === "mine" && idle > (tries ? 12 : 7), on = pilot ? phase === "mine" || phase === "look" : help; fake.a += ((on ? 1 : 0) - fake.a) * Math.min(1, dt * 6); if (!on) { if (fake.a < 0.03) fake.to = null; if (fake.to && !pilot) fake.to = null; return; }
  const list = cards.filter(shut); if (!list.length) return;
  if (!fake.to || !cards.includes(fake.to) || (pilot && fake.to.to && phase === "mine")) { const one = picked[0]; let c; if (pilot && one) c = fake.n % 3 === 1 ? any(list.filter((q) => q.pair !== one.pair)) || list[0] : list.find((q) => q.pair === one.pair) || any(list); else c = pilot || !fake.to ? any(list) : fake.to; if (pilot && phase === "look") return; fake.x0 = fake.to ? fake.x : W * 0.62; fake.y0 = fake.to ? fake.y : HH * 1.02; fake.to = c; fake.t = 0; }
  const c = fake.to; fake.t += dt; const [cx, cy] = seen(c.x, c.y, c.z), e = ease(fake.t / 0.62), ty = cy + size * 0.12; fake.x = mix(fake.x0, cx, e); fake.y = mix(fake.y0, ty, e) - Math.sin(e * PI) * 14 * U;
  if (pilot) { if (phase === "mine") { if (fake.t > 0.62) { c.p = Math.min(1, c.p + dt / HOLD); if (c.p >= 1) { flip(c, 1); if (picked.length === 2) fake.n++; } } } }
  else { const q = fake.t % 3.2; if (q > 0.7 && q < 1.35) { c.p = Math.min(0.8, c.p + dt * 2.6); } if (fake.t > 3.2) { fake.t = 0; fake.x0 = fake.x; fake.y0 = fake.y + 60 * U; } if (q > 2.4) fake.a *= 0.88; }
}

/* ---------- one frame ---------- */
export function frame(now, real) {
  begin(now); pic = mirror(now, real, true); if (!alive || !ready) { under(() => { room(0.3, []); behind(); }); end(); return; } const dt = lv.paused ? 0 : Math.min(real, 0.05); outline(worn, now, real); layout(); time += dt; t += dt; if (phase === "deal" && lv.up <= 0) t = 0; players(dt); shows(dt); peeks(dt);
  if (phase === "deal") deals(); else if (phase === "mine") { if (!pilot) { const P = lag.pts[8], g = lag.on && lag.down && !ptr.fist; touches(lag.on && !(ptr.fist && lag.grab), g ? lag.gx : P[0], g ? lag.gy : P[1], g, dt); } } else if (phase === "robot") robots(dt); else if (phase === "look") looks(); else if (phase === "swap" && t > SWAP + 0.1) next(0); else if (phase === "last" && !joins.length && t > 0.4 && (duo || pilot)) finish(); else if (phase === "end" && result && t > 4.6) deal();
  if (phase === "robot" && lag.on) touches(true, lag.pts[8][0], lag.pts[8][1], false, dt, false); else if (phase === "look" && robot()) robots(dt);
  reaches(dt); moves(dt); joinsMove(dt); moveParts(dt); for (let i = 0; i < 2; i++) bump[i] = Math.max(0, bump[i] - dt * 2); for (const l of [...later]) if ((l[0] -= dt) <= 0) { later.splice(later.indexOf(l), 1); say(l[1]); }
  picture(now, dt, Math.min(real, 0.05));
}
/** At the beginning all cards come out of one pile and show themselves, then a wave turns them over. */
function deals() {
  const n = cards.length, a = looked(); for (const c of cards) { const s = 0.35 + c.i * 0.045; c.at = clamp((t - s) / 0.5, 0, 1); if (t > s + 0.12 && !c.to && t < a && !blind()) { c.to = 1; c.t = 0; c.dir = c.i % 2 ? 1 : -1; sfx.tick(0.28, true); } if (t > a + c.i * 0.035 && c.to) { shutAgain(c); if (c.i % 3 === 0) sfx.palat(0.35); } }
  if (t > a + n * 0.035 + TURN) next(duo && games % 2 ? 1 : 0, true);
}
function moves(dt) {
  for (const c of cards) {
    if (c.go) { const g = c.go, [x, y] = place[c.i], e = ease((g.t += dt / SWAP)), l = Math.hypot(x - g.x, y - g.y) || 1, w = Math.sin(e * PI) * g.s * Math.min(size * 0.7, l * 0.4); c.x = mix(g.x, x, e) + ((y - g.y) / l) * w; c.y = mix(g.y, y, e) - ((x - g.x) / l) * w; c.vz += (g.s > 0 ? 1900 : -500) * U * dt * Math.sin(e * PI); if (g.t >= 1) { [c.x, c.y] = place[c.i]; c.go = null; } }
    c.t = Math.min(1, c.t + dt / TURN); c.open = c.to ? over(c.t, 1.1) : 1 - ease(c.t); c.no = Math.max(0, c.no - dt * 2.2);
    for (let h = dt; h > 0; h -= 0.012) { const s = Math.min(h, 0.012); c.vy += (-150 * c.yaw - 9 * c.vy) * s; c.vp += (-150 * c.pitch - 9 * c.vp) * s; c.vz += (-190 * c.z - 13 * c.vz) * s; c.yaw += c.vy * s; c.pitch += c.vp * s; c.z += c.vz * s; } c.yaw = clamp(c.yaw, -0.7, 0.7); c.pitch = clamp(c.pitch, -0.6, 0.6); c.z = clamp(c.z, -40 * U, 40 * U);
  }
  // open ones are larger: they keep clear of each other and of the edges
  const b = big(), k = lens.far / (lens.far - 60 * U), hw = b * 0.54, hh = b * TALL * 0.54, x0 = W / 2 + (5 - W / 2) / k + hw, x1 = W - x0, y0 = HH / 2 + (134 - HH / 2) / k + hh, y1 = HH / 2 + (HH / 2 - 34 * U) / k - hh, to = picked.map((c) => [clamp(c.x, x0, x1), clamp(c.y, y0, y1)]);
  if (to.length === 2) { const [p, q] = to, dx = q[0] - p[0], dy = q[1] - p[1], nx = b * 1.1 - Math.abs(dx), ny = b * TALL * 1.08 - Math.abs(dy); if (nx > 0 && ny > 0) { const i = nx <= ny || W > HH ? 0 : 1, m = i ? ny : nx, s = ((i ? dy : dx) || 1) < 0 ? -1 : 1, lo = i ? y0 : x0, hi = i ? y1 : x1; p[i] -= (s * m) / 2; q[i] += (s * m) / 2; const off = Math.max(0, lo - Math.min(p[i], q[i])) - Math.max(0, Math.max(p[i], q[i]) - hi); p[i] += off; q[i] += off; } }
  for (const c of cards) { const i = picked.indexOf(c), g = Math.min(1, dt * 11), [x, y] = i >= 0 && !flat() ? to[i] : [c.x, c.y]; c.dx += (x - c.x - c.dx) * g; c.dy += (y - c.y - c.dy) * g; }
}

/* ---------- the picture ---------- */
/** Place and size of a card: [x, y, z, width, how much it is turned] */
function where(c) {
  const o = c.open, l = Math.sin(clamp(c.t, 0, 1) * PI), deal_ = flat() || c.peek, s0 = deal_ ? size : mix(size, big(), clamp(o, 0, 1.1)), i = c.i; let x = c.x + c.dx * clamp(o, 0, 1), y = c.y + c.dy * clamp(o, 0, 1), z = c.z - 12 * U * c.p + 7 * U * Math.sin(time * 0.9 + c.wob) + l * 46 * U + (deal_ ? 0 : 60 * U * clamp(o, 0, 1)), s = s0;
  if (deal_ && c.at < 1) { const e = ease(c.at), pop = over(clamp(t / 0.3, 0, 1)); x = mix(W / 2 + (i - cards.length / 2) * 0.7, x, e); y = mix(HH * 0.45 - (i - cards.length / 2) * 0.9, y, e) - Math.sin(e * PI) * 40 * U; z += (1 - e) * (30 + (cards.length - i) * 3) * U + Math.sin(e * PI) * 70 * U; s = size * pop; }
  if (c.no) x += Math.sin(c.no * 22) * 7 * U * c.no; return [x, y, z, s];
}
const around = (yaw, pitch, roll = 0) => after(about(1, 0, 0, pitch), after(about(0, 1, 0, yaw), about(0, 0, 1, roll)));
function posed(c) {
  const [x, y, z, s] = where(c), o = clamp(c.open, -0.1, 1.1), b = 1 - 0.75 * clamp(o, 0, 1), yaw = c.dir * PI * (1 - o) + c.yaw + b * 0.085 * Math.sin(time * 0.7 + c.wob * 2) + ((W / 2 - x) / W) * 0.34, pitch = c.pitch + b * 0.07 * Math.sin(time * 0.83 + c.wob * 3) + ((y - HH * 0.45) / HH) * 0.22, k = c.p * 0.9, l = LIGHT[turn === 1 || robot() ? 1 : 0];
  return { x, y, z, size: s, Q: around(yaw, pitch, 0.02 * Math.sin(time * 0.6 + c.wob)), face: c.face, dye, light: k > 0.01 ? [l[0], l[1], l[2], k] : null };
}
/** The two cards of a pair on their way: [first, second] */
function joined(j) {
  const [mx, my] = middle(j), b = big() * 1.12, e = ease(j.t / MEET), hit = clamp((j.t - MEET) / 0.12, 0, 1), fly = ease((j.t - STAY) / (HOME - STAY)), [px, py] = slot(j.who, j.slot, Math.max(j.slot + 1, piles[j.who].length)), out = [], hop = j.hit ? 1 + 0.16 * Math.exp(-(j.t - MEET) * 9) * Math.cos((j.t - MEET) * 24) : 1;
  [[j.a, j.A, -j.side], [j.b, j.B, j.side]].forEach(([c, from, s], i) => {
    const gap = b * mix(0.62, i ? 0.035 : 0, ease(hit)) * (hit < 1 || i ? 1 : 0), x0 = mx + s * (hit < 1 ? mix(b * 0.62, 0, ease(hit)) : 0) + (hit >= 1 && i ? gap : 0), y0 = my + (hit >= 1 && i ? -gap : 0); let x = mix(from[0], x0, e), y = mix(from[1], y0, e) - Math.sin(e * PI) * 20 * U, z = mix(60 * U, 110 * U, e) - i * THICK * b * 1.05 * hit, s_ = mix(from[2], b, e) * hop;
    x = mix(x, px, fly); y = mix(y, py, fly) - Math.sin(fly * PI) * 60 * U; z = mix(z, 20 * U - i * 3 * U, fly); s_ = mix(s_, pileSize(), fly); const yaw = -s * 0.55 * (1 - hit) * e + (1 - fly) * 0.1 * Math.sin(time * 2.4) + ((W / 2 - x) / W) * 0.3 * (1 - fly), roll = (i ? 0.09 : -0.03) * hit * (1 - fly);
    out.push({ x, y, z, size: s_, Q: around(yaw, 0.06 * Math.sin(time * 2) * (1 - fly), roll), face: c.face, dye, light: j.hit ? [1, 0.72, 0.22, 0.9 * Math.exp(-(j.t - MEET) * 4)] : null });
  }); return out;
}
/** The fingers and the palm as lines, for the shadow they throw. */
function lines() { const P = lag.pts, w = lag.size * 0.105, l = (a, b, r, s) => [P[a][0], P[a][1], P[b][0], P[b][1], w * r, w * s]; return [l(5, 6, 1.05, 1), l(6, 8, 1, 0.8), l(9, 10, 1.05, 1), l(10, 12, 1, 0.8), l(13, 14, 1, 0.95), l(14, 16, 0.95, 0.75), l(17, 18, 0.9, 0.85), l(18, 20, 0.85, 0.7), l(1, 2, 1.5, 1.2), l(2, 4, 1.2, 0.9), l(0, 9, 3.4, 4)]; }
/** The camera's picture, a moment late: then the hand in it is exactly where it is known to be, and nothing slips. */
const behind = () => { if (pic) draw(pic, stage.W / 2, stage.H / 2, stage.W, stage.H); }, dim = (c, a) => { const [x, y, k] = seen(c.x, c.y, c.z), s = c.size * k, up = Math.max(0, c.z) * 0.35; shade(x + s * 0.09 + up * 0.5, y + s * 0.17 + up, s * 0.72, s * 0.88, a); }, far = (p, q) => p.z - q.z;
function picture(now, dt, real) {
  const down = [], front = [], hand = lag.on && !pilot; for (const c of cards) (c.open > 0.5 && !flat() && !c.peek ? front : down).push(posed(c)); piles.forEach((p, w) => p.forEach((c, i) => { const [x, y] = slot(w, i, p.length + joins.filter((j) => j.who === w).length); down.push({ x, y, z: i * 1.6 * U, size: pileSize(), Q: around(w ? -0.16 : 0.16, 0.05, (w ? -1 : 1) * 0.05), face: c.face, dye }); }));
  if (phase === "deal" && t < 0.35 + cards.length * 0.045 + 0.5) down.sort(far); for (const j of joins) front.push(...joined(j)); for (const c of down) dim(c, 0.5);
  drawCards(down, now, { things: H && !(!rival() && arm.y < -200 * U) && (!H.apart || H.flying) ? H.list([]) : [], hand: hand ? lines() : null, move: [15 * U, 24 * U], soft: 13 * U });
  if (hand && fake.a > 0.02) demoPoint(fake.x, fake.y, 0.8 * fake.a, true); if (hand) cutHand(); if (front.length) { front.sort(far); for (const c of front) dim(c, 0.42); drawCards(front, now); }
  counts(); if (!hand && fake.a > 0.02) demoPoint(fake.x, fake.y, (pilot ? 0.96 : 0.8) * fake.a, true); drawParts(); if (result) prize(); lv.frame(real);
  under(() => { room(0.46, [[lag.on ? lag.cx : W / 2, lag.on ? lag.cy : HH * 0.74, 210 * U, 0xfff0da, 0.7], [W / 2, HH * 0.4, 280 * U, turn && phase !== "deal" ? 0xbfe0ff : 0xffe9c8, 0.35]]); behind(); }); end();
}
/** The pairs everybody has: the player's on the left, the other one's on the right. The one whose turn it is stands out. */
function counts() { if (pilot || result || !duo || (!tries && phase !== "look")) return; for (let p = 0; p < 2; p++) { const me = turn === p && phase !== "deal"; number(shown[p], p ? W - 44 * U : 44 * U, HH - 52 * U, 58 * U * (me ? 1 : 0.8) * (1 + 0.4 * bump[p] * bump[p]), me ? 1 : 0.75, 0, p ? YOURS : MINE); } }

/* ---------- two people: the end of a round ---------- */
function finish() {
  phase = "end"; t = 0; if (pilot) { deal(); return; } const w = points[0] >= points[1] ? 0 : 1; if (set === "abc" || set === "hindi") at[set] += pairs; games++; store();
  result = { w, r: trophy(String(points[w]), ...(w ? AZURE : GOLDEN)) }; sfx.hitBig(); burst(W / 2, HH * 0.4, 70, 760 * U, PARTY, { life: 1.8, size: 4.4 * U, kind: SHRED, g: 420 * U, drag: 2.2, up: 220 * U }); tell(w ? "c_jeet_b" : "c_jeet_a", 0.4);
}
function prize() { const r = result, e = over(t / 0.45), a = clamp((4.5 - t) / 0.35, 0, 1), h = Math.min(HH * 0.27, W * 0.6) * e, w = (h * r.r.w) / r.r.h, y = HH * 0.42; glow(W / 2, y, h * 0.95, r.w ? 0x4aa8ff : 0xffb52e, 0.4 * a); crownAt(W / 2, y - h * 0.56, h * 0.52, 0, a); draw(r.r, W / 2, y, w, h, 0, a); }

/* ---------- opening and closing ---------- */
const svg = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`, ONE = svg('<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20c.4-4.2 3.2-6.4 7.2-6.4s6.8 2.2 7.2 6.4"/>'), TWO = svg('<circle cx="8" cy="8.2" r="3.4"/><path d="M1.8 19.6c.3-3.7 2.7-5.8 6.2-5.8s5.9 2.1 6.2 5.8"/><path d="M15.2 4.9a3.4 3.4 0 0 1 .6 6.7M17.3 14c2.8.5 4.6 2.5 4.9 5.6"/>'), PICS = svg('<rect x="3.2" y="4.6" width="10.2" height="13.4" rx="2" transform="rotate(-8 8 11)"/><path d="M15.4 6.2l3.8.7a2 2 0 0 1 1.6 2.3l-1.7 9.6a2 2 0 0 1-2.3 1.6l-5.2-.9"/><circle cx="8.3" cy="11.4" r="2.3" fill="currentColor" stroke="none"/>');
/** What is painted for the plates at the top: two cards, and a finger that touches. */
const paints = () => ({
  face: robotFace(),
  pair: region(paint(110, 96, (c) => { for (const [x, y, a, f] of [[38, 50, -0.2, "#0b5fae"], [70, 46, 0.16, "#1a86e0"]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-25, -33, 50, 66, 9); c.fillStyle = "#ffd36a"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#8a5a10"; c.stroke(); c.beginPath(); c.roundRect(-19, -27, 38, 54, 5); c.fillStyle = f; c.fill(); c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fillStyle = "#ffd36a"; c.fill(); c.restore(); } }), { mip: true }),
  finger: region(paint(96, 96, (c) => { c.scale(4, 4); c.lineJoin = c.lineCap = "round"; const p = new Path2D("M9 11.4V4.2a1.75 1.75 0 0 1 3.5 0v5.3a1.7 1.7 0 0 1 3.3.5a1.7 1.7 0 0 1 3.2.9v4.4a6.2 6.2 0 0 1-6.2 6.2h-1.2a6.2 6.2 0 0 1-4.9-2.4L3.6 15.2a1.7 1.7 0 0 1 2.5-2.3L9 15z"); c.lineWidth = 2.6; c.strokeStyle = "#3a2411"; c.stroke(p); c.fillStyle = "#ffd9b8"; c.fill(p); c.lineWidth = 1; c.strokeStyle = "#c98f63"; c.beginPath(); c.moveTo(12.5, 10); c.lineTo(12.5, 13); c.moveTo(15.8, 10.8); c.lineTo(15.8, 13.2); c.stroke(); }), { mip: true }),
});
const FACES = { pics: { html: PICS }, abc: { text: "A" }, hindi: { text: "क" }, ginti: { text: "1" } };
/** One button changes what is on the cards, the other one whether two people play. */
function marks() { const [a, b] = box.children, f = FACES[set]; if (f.html) a.innerHTML = f.html; else a.textContent = f.text; b.innerHTML = duo ? ONE : TWO; }
function change(two) { hush(); later = []; pilot = false; here = 0; sfx.snap(); if (two) { duo = !duo; games = 0; } else set = NAMES[(NAMES.indexOf(set) + 1) % NAMES.length]; store(); marks(); if (duo) { if (two) lv.rest(true); deal(); } else if (two) lv.rest(false); else lv.start(lv.n); }
export async function open() {
  alive = true; ready = false; time = 0; duo = false; games = 0; later = []; pilot = met = false; here = 0; away = 9; idle = 0; fake.a = 0; fake.to = null; cards = []; joins = []; piles = [[], []]; phase = "wait"; shape = ""; Object.assign(arm, { x: stage.W * 0.7, y: -260, x0: stage.W * 0.7, y0: -260, tx: stage.W * 0.7, ty: -260, t: 1, gone: 0, joy: 0, pose: "", lean: 0 });
  try { const k = JSON.parse(localStorage.getItem(KEY) || "{}"); if (PLAY[k.set]) set = k.set; at = { abc: (k.at?.abc | 0) % 26, hindi: (k.at?.hindi | 0) % HINDI.length }; } catch {}
  box = el("div.sets"); box.style.cssText = "flex-direction:row;gap:6px"; el("button.round", { label: "Tasveer, A B C, क ख ग, 1 2 3", point: true, air: () => change(false) }, box); el("button.round", { label: "Do log", point: true, air: () => change(true) }, box); marks();
  openMirror(false, true); openScore(); loadPoint(); for (const v of ["carrom", "wah"]) loadVoice(v); const [c, n] = await Promise.all([loadHand(), json("hand/naap.json"), openEdge(), document.fonts?.load("700 40px Baloo", "Aक1").catch(() => {})]); if (!alive) { c.drop(); return; } H = c; H.floor = stage.H * 2; openOutline(n, false); await openCards(); icons = paints(); ready = true; await lv.open();
}
export function resize() { layout(); lv.resize(); }
export function close() { alive = ready = false; round++; lv.close(); pic = null; closeMirror(); closeOutline(); hush(); H?.drop(); closeCards(); closeModels(); drop(result?.r); Object.values(icons).forEach(drop); icons = {}; H = result = job = null; box = null; cards = []; picked = []; joins = []; closeScore(); dropDemo(); clearParts(); }
export const debug = () => ({ peek: +Math.max(0, peekT).toFixed(1), ready, phase, t: +t.toFixed(2), turn, duo, set, pairs, kind: job?.kind || null, robot: !!job?.robot, wrong, pilot, points: [...points], left: cards.length, tries, open: picked.map((c) => c.id), size: Math.round(size), help: +fake.a.toFixed(2), late: late(), lv: lv.debug() });
/** For the tests: where every card hangs and which one belongs to it. */
export const test = { cards: () => cards.map((c) => ({ id: c.id, pair: c.pair, x: Math.round(seen(c.x, c.y, c.z)[0]), y: Math.round(seen(c.x, c.y, c.z)[1]), shut: shut(c), p: +c.p.toFixed(2) })), flip: (id) => { const c = cards.find((q) => q.id === id); if (c && shut(c) && picked.length < 2) flip(c); }, mind: () => mind, plan: () => plan, lv, job: () => job, swap: () => swaps(), duo: (l) => { duo = true; games = l - 1; lv.rest(true); return deal(); }, leave: (n, a, b) => { picked = []; for (const c of cards) if (c.to) shutAgain(c); while (cards.length > n * 2) { const p = cards[0].pair; cards = cards.filter((c) => c.pair !== p); } points = [a, b]; shown = [a, b]; }, next, apart: () => cards.forEach((c) => { c.pair = c.id; }), shut: () => { for (const c of cards) if (c.to) shutAgain(c); next(0, true); }, H: () => H, still(f) { alive = !f; } };

// Gives every phone the best picture it can draw smoothly. It starts from a guess about the phone and watches the real
// frame times: a phone that falls behind gets a lighter picture at once. A richer one it only gets the next time a game
// opens, because the change can be seen. What fits is remembered for every game. Smoothness always wins over looks.
import { tracker, lens } from "../core.js";

const LEVELS = [
  { name: "halka", scale: 0.8, parts: 0.35, bloom: 1, fingers: false, gap: 45 },
  { name: "thik", scale: 1, parts: 0.55, bloom: 1, fingers: true, gap: 33 },
  { name: "achha", scale: 1.3, parts: 0.8, bloom: 2, fingers: true, gap: 28 },
  { name: "tez", scale: 1.7, parts: 1.2, bloom: 2, fingers: true, gap: 16 },
  { name: "sabse tez", scale: 2.3, parts: 1.8, bloom: 2, fingers: true, gap: 0 },
];
const FIXED = "shahzad.fixed", KEY = "shahzad.sharp", TOP = LEVELS.length - 1;
export const quality = { level: 2, fixed: false, scale: 1, parts: 1, bloom: 2, fingers: true, frame: 16.7, refresh: 16.7, listeners: new Set() };       // refresh: ms from one picture of the screen to the next

function guess() {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (/iPhone|iPad/.test(navigator.userAgent)) return 3;
  if (mem <= 2 || cores <= 4) return 1;
  if (mem >= 8 && cores >= 8) return 3;
  return 2;
}
export function setLevel(n) {
  n = Math.max(0, Math.min(TOP, n));
  const l = LEVELS[n], dpr = devicePixelRatio || 1;
  Object.assign(quality, { level: n, parts: l.parts, bloom: l.bloom, fingers: l.fingers, scale: Math.min(dpr, l.scale) });
  tracker.gap = l.gap;
  quality.listeners.forEach((f) => f());
}
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let known = {}, game = "", calm = 0, slow = 0, pinned = false;
export function startQuality() {
  try { known = JSON.parse(read(KEY)) || {}; } catch {} const s = read(FIXED); pinned = s !== null; setLevel(pinned ? +s : guess()); rest();       // FIXED is for tests and tools: one level for everything
  lens.long = (navigator.deviceMemory || 4) <= 2 ? 640 : guess() < 2 ? 960 : 1280;          // every picture of the camera has to go to the graphics chip: on a weak phone a smaller one makes more difference than anything we draw
}
/** What fits a game that has never been played on this phone: what the others have needed, or a slow phone stutters for some seconds in every new game. */
function like() { const l = Object.keys(known).filter((k) => !(k[0] === "x" && k.slice(1) in known)).map((k) => known[k]).filter((v) => v >= 0 && v <= TOP).sort((a, b) => a - b); return l.length < 2 ? guess() : Math.min(l[(l.length - 1) >> 1], guess() + 1); }
/** A game opens. */
export function enter(id) { game = id; calm = slow = 0; if (!pinned && !quality.fixed) setLevel(known[id] ?? like()); rest(2500); }
/** It closes: what did we learn? */
export function leave() {
  if (!game || pinned || quality.fixed) return; const n = quality.level, up = !slow && calm > 12 && n < TOP && LEVELS[n].scale < (devicePixelRatio || 1) && n + 1 !== known["x" + game];      // at least ten seconds without one slow moment
  known[game] = up ? n + 1 : n; if (slow) known["x" + game] = n + 1; try { localStorage.setItem(KEY, JSON.stringify(known)); } catch {} game = "";
}

/** What could be left out if even the lowest levels are too much: functions that give true when they have saved something. */
export const spare = new Set();

// ---- watching the clock ----
// A picture that stays on the screen for longer than one and a half beats was late. One late picture in five can be seen, so a phone gets less to draw.
let times = [], skip = 0;
/** Forget what was measured, for example while something is loading. */
export function rest(ms = 1500) { times = []; skip = performance.now() + ms; }
export function tick(now, gap) {
  if (quality.fixed || now < skip || gap > 400) return;      // a long gap means the app was in the background
  times.push(gap); if (times.length < 45) return;
  const r = quality.refresh, beat = r < 9.5 ? r * 2 : Math.min(17, r), late = times.filter((g) => g > beat * 1.5).length / times.length, mid = times.sort((a, b) => a - b)[22]; times = [];
  quality.frame = mid;
  if (late < 0.2) { calm++; return; }
  slow++; calm = 0; const floor = beat < 13 && mid < 24 ? 1 : 0;       // a cheap phone with a fast screen: 45 pictures a second look better than a blurred one with 90
  if (quality.level <= 1) for (const f of spare) if (f()) { skip = now + 700; return; }
  if (quality.level > floor) { setLevel(Math.max(floor, quality.level - (late > 0.6 ? 2 : 1))); skip = now + 700; }
}
/** Only every second picture of a very fast screen is drawn. That is smooth enough, and the phone stays cool. */
export const twice = () => quality.refresh < 9.5;
/** How often does the screen show a new picture? Measured once while nothing moves. */
export function watchScreen() { let n = 0, last = 0; const all = [], f = (t) => { if (last) all.push(t - last); last = t; if (++n < 40) requestAnimationFrame(f); else quality.refresh = Math.max(6, all.sort((a, b) => a - b)[12]); }; requestAnimationFrame(f); }

// Gives every phone the best picture it can draw smoothly. It starts from a guess about the phone,
// then watches the real frame times: a phone that falls behind gets a lighter picture, one with
// room to spare gets a richer one. Smoothness always wins over looks.
import { tracker } from "../core.js";

const LEVELS = [
  { name: "halka", scale: 0.62, parts: 0.3, bloom: 1, fingers: false, gap: 55 },
  { name: "thik", scale: 0.85, parts: 0.55, bloom: 1, fingers: true, gap: 42 },
  { name: "achha", scale: 1.15, parts: 0.8, bloom: 2, fingers: true, gap: 30 },
  { name: "tez", scale: 1.6, parts: 1.2, bloom: 2, fingers: true, gap: 16 },
  { name: "sabse tez", scale: 2.2, parts: 1.8, bloom: 2, fingers: true, gap: 0 },
];
const KEY = "shahzad.quality";
export const quality = { level: 2, fixed: false, scale: 1, parts: 1, bloom: 2, fingers: true, frame: 16.7, listeners: new Set() };

function guess() {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (/iPhone|iPad/.test(navigator.userAgent)) return 3;
  if (mem <= 2 || cores <= 4) return 1;
  if (mem >= 8 && cores >= 8) return 3;
  return 2;
}
export function setLevel(n, keep = true) {
  n = Math.max(0, Math.min(LEVELS.length - 1, n));
  const l = LEVELS[n], dpr = devicePixelRatio || 1;
  Object.assign(quality, { level: n, parts: l.parts, bloom: l.bloom, fingers: l.fingers, scale: Math.min(dpr, l.scale) });
  tracker.gap = l.gap;
  if (keep) try { localStorage.setItem(KEY, n); } catch {}
  quality.listeners.forEach((f) => f());
}
export function startQuality() {
  let n = guess();
  try { const s = localStorage.getItem(KEY); if (s !== null) n = +s; } catch {}
  setLevel(n, false); rest();
}

// ---- watching the clock ----
let times = [], skip = 0, calm = 0, ceiling = LEVELS.length, ceilingT = 0;
/** Forget what was measured, for example while something is loading. */
export function rest(ms = 1500) { times = []; calm = 0; skip = performance.now() + ms; }
export function tick(now, gap) {
  if (quality.fixed || now < skip || gap > 400) return;      // a long gap means the app was in the background
  times.push(gap); if (times.length < 80) return;
  const sorted = times.sort((a, b) => a - b), mid = sorted[40], slow = sorted[68]; times = [];
  quality.frame = mid;
  if (ceiling <= LEVELS.length && now - ceilingT > 90000) ceiling = LEVELS.length;
  if (mid > 21 || slow > 36) {
    if (quality.level > 0) { ceiling = quality.level; ceilingT = now; setLevel(quality.level - 1); }
    calm = 0; skip = now + 900;
  } else if (mid < 17.6 && slow < 21) {
    if (++calm >= 4 && quality.level + 1 < ceiling && LEVELS[quality.level].scale < (devicePixelRatio || 1)) { setLevel(quality.level + 1); calm = 0; skip = now + 900; }
  } else calm = 0;
}

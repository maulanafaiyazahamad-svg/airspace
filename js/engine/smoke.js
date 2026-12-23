// Smoke, steam and fire: soft clouds that roll, grow and thin out. One picture, one draw call. Fixed memory.
import { draw, drop, paint, region, part as cut } from "./gl.js";
import { quality } from "./quality.js";
const MAX = 150, F = 13, d = new Float32Array(MAX * F), a0 = new Uint32Array(MAX), a1 = new Uint32Array(MAX); let n = 0, pic = null;
export function clearSmoke() { n = 0; }
export const smokeCount = () => n;
const rand = (a, b) => a + Math.random() * (b - a), mix = (a, b, t) => ((((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t) << 16) | ((((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t) << 8) | ((a & 255) * (1 - t) + (b & 255) * t);
/** x y, speed, size when it appears and how much it grows per second, seconds, how thick (0..1), colour when young and when old; up = how it rises (px/s²), z: under 0 it is drawn behind the thing */
export function puff(x, y, vx, vy, r, grow, life, a, young = 0xffffff, old = young, { up = 40, drag = 1.8, z = 1 } = {}) {
  if (n >= Math.min(MAX, 20 + 75 * quality.parts)) return; const o = n * F;
  d.set([x, y, vx, vy, r, grow, life, life, a, rand(0, 6.28), rand(-0.7, 0.7), up, drag + (z < 0 ? 100 : 0)], o); a0[n] = young; a1[n] = old; n++;
}
export function moveSmoke(dt) {
  for (let i = 0; i < n; i++) { const o = i * F; d[o + 6] -= dt; if (d[o + 6] <= 0) { n--; if (i !== n) { d.copyWithin(o, n * F, n * F + F); a0[i] = a0[n]; a1[i] = a1[n]; } i--; continue; } const k = Math.exp(-(d[o + 12] % 100) * dt); d[o + 2] *= k; d[o + 3] = d[o + 3] * k - d[o + 11] * dt; d[o] += d[o + 2] * dt; d[o + 1] += d[o + 3] * dt; d[o + 4] += d[o + 5] * dt; d[o + 5] *= Math.exp(-dt * 1.1); d[o + 9] += d[o + 10] * dt; }
}
/** front: the clouds before the thing, else those behind it */
export function drawSmoke(front) {
  if (!n) return; const p = pictures();
  for (let i = 0; i < n; i++) { const o = i * F, behind = d[o + 12] >= 100; if (behind === front) continue; const q = 1 - d[o + 6] / d[o + 7], a = d[o + 8] * Math.min(1, q * 9) * (1 - q) ** 1.25, s = d[o + 4] * 2.5; draw(p[i & 3], d[o], d[o + 1], s, s, d[o + 9], a, mix(a0[i], a1[i], Math.min(1, q * 2.4))); }
}
export const readySmoke = () => pictures();
export function dropSmoke() { n = 0; if (pic) { drop(pic.all); pic = null; } }
function pictures() {
  if (pic) return pic; let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, S = 128;
  const all = region(paint(S * 2, S * 2, (c) => { for (let k = 0; k < 4; k++) { c.save(); c.translate((k & 1) * S + S / 2, (k >> 1) * S + S / 2); const balls = Array.from({ length: 34 }, () => { const a = R() * 6.28, r = Math.sqrt(R()) * 34; return [Math.cos(a) * r, Math.sin(a) * r * 0.92, 11 + R() * 12]; }).sort((a, b) => b[1] - a[1]);
    for (const [x, y, r] of balls) { const v = Math.round(205 - (y + 34) * 0.85 - (x + 34) * 0.35 + R() * 28), g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r); for (let i = 0; i <= 6; i++) { const t = i / 6; g.addColorStop(t, `rgba(${v + 45 - 40 * t | 0},${v + 45 - 40 * t | 0},${v + 45 - 38 * t | 0},${0.42 * (1 - t) ** 1.5})`); } c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.restore(); } }), { mip: true });
  return (pic = Object.assign([0, 1, 2, 3].map((k) => cut(all, (k & 1) * S, (k >> 1) * S, S, S)), { all }));
}

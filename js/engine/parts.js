// Sparks, dust, juice, petals: many small things that fly for a moment. Fixed memory, one draw call per picture.
import { draw, quad, pic, stage } from "./gl.js";
import { quality } from "./quality.js";
const MAX = 700, F = 12, d = new Float32Array(MAX * F), col = new Uint32Array(MAX), look = new Uint8Array(MAX); let n = 0;
export const SPARK = 0, DUST = 1, DROP = 2, SHRED = 3;
export function clearParts() { n = 0; }
export const partCount = () => n;
/** x y, speed vx vy, life in seconds, size, colour, look, gravity, drag */
export function part(x, y, vx, vy, life, size, rgb, kind = SPARK, g = 900, drag = 1.2) {
  if (n >= Math.min(MAX, 330 * quality.parts + 60)) { if (Math.random() < 0.6) return; n--; }
  const o = n * F; d[o] = x; d[o + 1] = y; d[o + 2] = vx; d[o + 3] = vy; d[o + 4] = d[o + 5] = life; d[o + 6] = size; d[o + 7] = g; d[o + 8] = drag; d[o + 9] = Math.random() * 6.28; d[o + 10] = (Math.random() - 0.5) * 14; col[n] = rgb; look[n] = kind; n++;
}
/** A burst: count sparks from x, y at up to `speed`. */
export function burst(x, y, count, speed, rgb, { life = 0.7, size = 3, kind = SPARK, g = 900, drag = 1.6, up = 0, spread = 6.283, dir = 0 } = {}) {
  count = Math.max(1, Math.round(count * Math.min(1.4, quality.parts)));
  for (let i = 0; i < count; i++) { const a = dir + (Math.random() - 0.5) * spread, s = speed * (0.25 + 0.75 * Math.random()); part(x, y, Math.cos(a) * s, Math.sin(a) * s - up, life * (0.5 + Math.random() * 0.7), size * (0.6 + Math.random() * 0.8), Array.isArray(rgb) ? rgb[(Math.random() * rgb.length) | 0] : rgb, kind, g, drag); }
}
export function moveParts(dt) {
  for (let i = 0; i < n; i++) {
    const o = i * F; d[o + 4] -= dt;
    if (d[o + 4] <= 0 || d[o + 1] > stage.H + 80) { n--; if (i !== n) { d.copyWithin(o, n * F, n * F + F); col[i] = col[n]; look[i] = look[n]; } i--; continue; }
    const k = Math.exp(-d[o + 8] * dt); d[o + 2] *= k; d[o + 3] = d[o + 3] * k + d[o + 7] * dt; d[o] += d[o + 2] * dt; d[o + 1] += d[o + 3] * dt; d[o + 9] += d[o + 10] * dt;
  }
}
export function drawParts() {
  for (let i = 0; i < n; i++) {
    const o = i * F, x = d[o], y = d[o + 1], vx = d[o + 2], vy = d[o + 3], q = d[o + 4] / d[o + 5], s = d[o + 6], c = col[i];
    if (look[i] === SPARK) {                                 // a streak of light along its path, white hot while young
      const v = Math.hypot(vx, vy) || 1, L = Math.min(46, v * 0.028) + s, ux = vx / v, uy = vy / v, w = s * (0.5 + 0.5 * q), a = Math.min(1, q * 1.6);
      const ax = x + ux * s, ay = y + uy * s, bx = x - ux * L, by = y - uy * L, px = -uy * w, py = ux * w;
      quad(pic.dot, ax + px, ay + py, bx + px, by + py, ax - px, ay - py, bx - px, by - py, a, c, 1);
      if (q > 0.45) { const k = 0.45; quad(pic.dot, ax + px * k, ay + py * k, bx + px * k, by + py * k, ax - px * k, ay - py * k, bx - px * k, by - py * k, a, 0xffffff, 1); }
    } else if (look[i] === DUST) draw(pic.dot, x, y, s * 2 * (2 - q), s * 2 * (2 - q), 0, q * 0.5, c, 0);
    else if (look[i] === DROP) { const v = Math.hypot(vx, vy), st = 1 + Math.min(1.4, v * 0.0011); draw(blob(), x, y, s * 2 * st, (s * 2) / st, Math.atan2(vy, vx), Math.min(1, q * 2.5), c, 0); draw(pic.dot, x - s * 0.25, y - s * 0.3, s * 0.8, s * 0.8, 0, 0.5 * Math.min(1, q * 2), 0xffffff, 1); }
    else { const f = Math.cos(d[o + 9]); draw(pic.white, x, y, s * 2, s * 2.6 * Math.max(0.15, Math.abs(f)), d[o + 9] * 0.6, Math.min(1, q * 3), f > 0 ? c : ((c >> 1) & 0x7f7f7f), 0); }
  }
}
import { region, paint } from "./gl.js";
let disc = null; const blob = () => (disc ||= region(paint(64, 64, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(32, 32, 29, 0, 7); c.fill(); }), { mip: true }));

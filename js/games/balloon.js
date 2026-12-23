// The balloon of Ball Uchhalo and Gubbare: its shape, its colours, and the thread that hangs from it.
import { line } from "../engine/gl.js";
export const DYES = [0xff2338, 0x2a8bff, 0xffb400, 0x22c65b, 0xff4fa8, 0x9b4dff];
/** A place on the unit ball becomes a place on the balloon, which gets narrow towards its knot. */
export const dropAt = (x, y, z) => { const t = Math.max(0, -z), k = 1 - 0.16 * t ** 1.5 - 0.10 * t ** 4; return [x * k, y * k, z < 0 ? z * (1 + 0.24 * t) : z * 0.98]; };
export const KNOT = [[0, 0, -1.2], [0, 0, -1.26], [0, 0, -1.36]];
const L = 13;
/** The thread hangs from the knot of o (x, y, R) and swings. r = the balloon's size, floor = where it lies down. */
export function sway(o, r, U, time, dt, floor = 1e9) {
  const R = o.R, k = 1.34 * r, ax = o.x - R[6] * k, ay = o.y + R[7] * k; let s = o.string; if (!s) s = o.string = Array.from({ length: 8 }, (_, i) => [ax, ay + i * L * U, ax, ay + i * L * U]);
  for (let i = 1; i < 8; i++) { const p = s[i], vx = (p[0] - p[2]) * 0.965, vy = (p[1] - p[3]) * 0.965; p[2] = p[0]; p[3] = p[1]; p[0] += vx + Math.sin(time * 2.1 + i) * 0.05 * U; p[1] += vy + 900 * U * dt * dt; }
  s[0][0] = ax; s[0][1] = ay; for (let n = 0; n < 3; n++) for (let i = 1; i < 8; i++) { const a = s[i - 1], b = s[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (d - L * U) / d; if (i === 1) { b[0] -= dx * e; b[1] -= dy * e; } else { a[0] += dx * e * 0.5; a[1] += dy * e * 0.5; b[0] -= dx * e * 0.5; b[1] -= dy * e * 0.5; } if (b[1] > floor) b[1] = floor; }
  for (let i = 2; i < 8; i++) { const a = s[i - 2], b = s[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (1.7 * L * U - d) / d; if (e > 0) { b[0] += dx * e * 0.35; b[1] += dy * e * 0.35; } }      // it does not fold sharply
}
export function thread(s, U, alpha = 0.85) { let x = s[0][0], y = s[0][1]; for (let i = 1; i < 8; i++) { const a = s[i], b = s[Math.min(7, i + 1)], ex = i < 7 ? (a[0] + b[0]) / 2 : a[0], ey = i < 7 ? (a[1] + b[1]) / 2 : a[1], x0 = x, y0 = y; for (let k = 1; k <= 3; k++) { const t = k / 3, u = 1 - t, nx = u * u * x0 + 2 * u * t * a[0] + t * t * ex, ny = u * u * y0 + 2 * u * t * a[1] + t * t * ey; line(x, y, nx, ny, 1.7 * U, alpha, 0xf4efe4); x = nx; y = ny; } } }
const M = new Float32Array(9);
/** The turn R of a soft thing while it is squeezed: o.sq < 0 along (o.dx, o.dy) on the screen. */
export function squeezed(o) { if (Math.abs(o.sq) < 0.004) return o.R; const s = 1 + o.sq, p = 1 / Math.sqrt(s), x = o.dx, y = -o.dy; for (let i = 0; i < 9; i += 3) { const d = (o.R[i] * x + o.R[i + 1] * y) * (s - p); M[i] = o.R[i] * p + x * d; M[i + 1] = o.R[i + 1] * p + y * d; M[i + 2] = o.R[i + 2] * p; } return M; }

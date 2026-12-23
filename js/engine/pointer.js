// The hand as games use it. The tracker sees the hand 10 to 60 times a second; this keeps every
// point moving smoothly on every drawn frame in between, and hides the small jump when a new
// measurement arrives. It also turns "pinch" and "fist" into one thing a small child can do: grab.
import { hand, view } from "../core.js";

const N = 21, P = Array.from({ length: N }, () => [0, 0]), err = Array.from({ length: N }, () => [0, 0]), prev = Array.from({ length: N }, () => [0, 0]), q = [0, 0];
let det = 0, was = false, grabN = 0, trail = [], lastDet = 0;
export const ptr = {
  on: false, pts: P, seen: 0,              // seen: seconds since the hand came
  x: 0, y: 0,                              // tip of the first finger
  gx: 0, gy: 0, vx: 0, vy: 0,              // where the hand grabs, and how fast that moves (px/s)
  fx: 0, fy: 0,                            // how fast something flies when the hand lets go of it now
  cx: 0, cy: 0, cvx: 0, cvy: 0,            // middle of the palm
  size: 100,                               // wrist to middle knuckle, px
  angle: -Math.PI / 2,                     // where the fingers point
  sign: "none", pinch: 0, open: 2,
  grab: false, down: false, up: false,     // down / up are true for one frame
  fist: false,
  every: 0.05, fresh: false, sure: true,   // seconds between two sightings; a new one came in this frame; its sign is certain
  tipV: 0,                                 // speed of the fingertip
  key: false,
};
const PALM = [0, 5, 9, 13, 17];
/** The last places where the tracker saw the fingertip, oldest first: [x, y, time, the sign it looked like]. */
export const tips = [];
/** Where the tracker last saw point i, without any guessing ahead. */
export const sighted = (i) => hand.pts[i];
export function resetPointer() { ptr.on = ptr.grab = ptr.down = ptr.up = false; was = false; det = 0; trail = []; }

export function track(now, dt) {
  ptr.down = ptr.up = false;
  if (!hand.present) {
    if (ptr.on) { ptr.on = false; ptr.seen = 0; if (ptr.grab) { ptr.grab = false; ptr.up = true; } ptr.sign = "none"; trail = []; tips.length = 0; }
    was = false; return ptr;
  }
  const fresh = !was, moved = hand.detT !== det, k = Math.exp(-dt / 0.042), max = hand.palm * 1.1;
  for (let i = 0; i < N; i++) {
    hand.at(i, now, q); const p = P[i], e = err[i], b = prev[i];
    if (fresh) { e[0] = e[1] = 0; }
    else if (moved) { e[0] = p[0] + b[0] * dt - q[0]; e[1] = p[1] + b[1] * dt - q[1]; if (Math.hypot(e[0], e[1]) > max) e[0] = e[1] = 0; }
    e[0] *= k; e[1] *= k;
    const x = q[0] + e[0], y = q[1] + e[1];
    if (!fresh && dt > 0) { b[0] += ((x - p[0]) / dt - b[0]) * 0.5; b[1] += ((y - p[1]) / dt - b[1]) * 0.5; } else b[0] = b[1] = 0;
    p[0] = x; p[1] = y;
  }
  det = hand.detT; was = true;
  ptr.on = true; ptr.seen = fresh ? 0 : ptr.seen + dt;
  ptr.x = P[8][0]; ptr.y = P[8][1]; ptr.tipV = Math.hypot(prev[8][0], prev[8][1]);
  let cx = 0, cy = 0, cvx = 0, cvy = 0; for (const i of PALM) { cx += P[i][0]; cy += P[i][1]; cvx += prev[i][0]; cvy += prev[i][1]; }
  ptr.cx = cx / 5; ptr.cy = cy / 5; ptr.cvx = cvx / 5; ptr.cvy = cvy / 5;
  const dx = P[9][0] - P[0][0], dy = P[9][1] - P[0][1], size = Math.hypot(dx, dy) || 1;
  ptr.size = fresh ? size : ptr.size + (size - ptr.size) * Math.min(1, dt * 10); ptr.angle = Math.atan2(dy, dx);
  ptr.sign = hand.sign; ptr.pinch = hand.pinch; ptr.open = hand.open;

  // grab: a pinch, or the whole hand closed
  // Pointing or an open hand can look like a pinch for a moment, so those must be seen more than once.
  const fist = hand.sign === "fist" && hand.open < 1.36, want = fist || hand.pinch > (ptr.grab ? 0.72 : 0.96); ptr.fist = fist;
  if (moved || fresh) { if (want === ptr.grab) grabN = 0; else if (++grabN >= (!want ? 1 : hand.sign === "point" ? 4 : hand.sign === "open" ? 2 : 1)) { ptr.grab = want; ptr[want ? "down" : "up"] = true; grabN = 0; } }
  if (moved) { const g = Math.min(0.3, (hand.detT - lastDet) / 1000); if (lastDet && g > 0) ptr.every += (g - ptr.every) * 0.12; lastDet = hand.detT; } ptr.fresh = moved || fresh; ptr.sure = hand._signCand === hand.sign;
  if (ptr.fresh) { tips.push([hand.pts[8][0], hand.pts[8][1], now, hand._signCand || hand.sign]); if (tips.length > 12) tips.shift(); }
  // a closed hand also counts as pinched, so the fist decides
  const fistK = fist ? 1 : 0; ptr._f = (ptr._f || 0) + (fistK - (ptr._f || 0)) * Math.min(1, dt * 12);
  const px = (P[4][0] + P[8][0]) / 2, py = (P[4][1] + P[8][1]) / 2, kx = (P[5][0] + P[9][0] + P[13][0] + P[17][0]) / 4, ky = (P[5][1] + P[9][1] + P[13][1] + P[17][1]) / 4;
  ptr.gx = px + (kx - px) * ptr._f; ptr.gy = py + (ky - py) * ptr._f;
  trail.push(now, ptr.gx, ptr.gy); while (trail.length > 6 && now - trail[0] > 90) trail.splice(0, 3);
  const span = (now - trail[0]) / 1000; if (span > 0.02) { ptr.vx = (ptr.gx - trail[1]) / span; ptr.vy = (ptr.gy - trail[2]) / span; } else ptr.vx = ptr.vy = 0;
  // a throw: the hand opens a little after its fastest moment, so the fastest moment is remembered for a while
  const fade = Math.exp(-dt / 0.16); ptr.fx *= fade; ptr.fy *= fade; if (fresh) ptr.fx = ptr.fy = 0; else if (Math.hypot(ptr.vx, ptr.vy) > Math.hypot(ptr.fx, ptr.fy)) { ptr.fx = ptr.vx; ptr.fy = ptr.vy; }
  return ptr;
}

/* ---------- shapes of the hand, for touching and hiding things ---------- */
const W = 0.105;                                      // half a finger's width, as part of ptr.size
const bone = (a, b, r0 = 1, r1 = 1) => [P[a][0], P[a][1], P[b][0], P[b][1], W * ptr.size * r0, W * ptr.size * r1];
/** The two fingers that hold something: thumb and first finger, a little past their tips. */
export function holding() {
  const over = (a, b, k) => { const s = bone(a, b, 1.05, 0.95); s[2] += (s[2] - s[0]) * k; s[3] += (s[3] - s[1]) * k; return s; };
  return ptr._f > 0.5 ? [bone(5, 6, 1.1), bone(6, 7), over(7, 8, 0.1), bone(9, 10, 1.1), bone(10, 11), over(11, 12, 0.1), bone(13, 14, 1.1), bone(14, 15), over(15, 16, 0.1), bone(17, 18), bone(18, 19), over(19, 20, 0.1), bone(2, 3, 1.2), over(3, 4, 0.2)]
    : [bone(6, 7), over(7, 8, 0.32), bone(2, 3, 1.25, 1.1), over(3, 4, 0.3)];
}
export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20], [0, 5], [0, 9], [0, 13], [0, 17], [5, 9], [9, 13], [13, 17]];
/** How far a circle is inside the hand: {d, nx, ny, vx, vy} of the nearest bone, or null. */
export function hit(x, y, r) {
  let best = null, bd = 0;
  for (const [a, b] of BONES) {
    const A = P[a], B = P[b], dx = B[0] - A[0], dy = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1)));
    const ex = x - (A[0] + dx * t), ey = y - (A[1] + dy * t), d = Math.hypot(ex, ey), fat = a === 0 || (a === 5 && b === 9) || (a === 9 && b === 13) || a === 13 && b === 17 ? 2.1 : 1, pen = r + W * ptr.size * fat - d;
    if (pen > bd) { bd = pen; best = { d: pen, nx: ex / (d || 1), ny: ey / (d || 1), vx: prev[a][0] + (prev[b][0] - prev[a][0]) * t, vy: prev[a][1] + (prev[b][1] - prev[a][1]) * t }; }
  }
  return best;
}
export const speedOf = (i) => Math.hypot(prev[i][0], prev[i][1]);
export const velOf = (i) => prev[i];
/** 1 on a normal phone held at arm's length; bigger when the hand is close to the camera. */
export const near = () => Math.max(0.7, Math.min(1.6, ptr.size / (Math.min(view.W, view.H) * 0.25)));

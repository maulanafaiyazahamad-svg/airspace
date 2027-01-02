// The hand as games use it. The tracker sees the hand 10 to 60 times a second; this keeps every
// point moving smoothly on every drawn frame in between, and hides the small jump when a new
// measurement arrives. It also turns "pinch" and "fist" into one thing a small child can do: grab.
import { hand, view, video } from "../core.js";

const N = 21, P = Array.from({ length: N }, () => [0, 0]), err = Array.from({ length: N }, () => [0, 0]), prev = Array.from({ length: N }, () => [0, 0]), q = [0, 0];
const LOOSE = 1.8;                                    // so much open hand lets go: two sightings of a hand that is wide open, four of one that has hardly opened (tried out on the real tracker with hands that move, 2 January 2027)
let spots = [], quick = [], palmAt = null, lastV = 0, det = 0, was = false, grabN = 0, loose = 0, trail = [], lastDet = 0;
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
  keep: false,                             // a game in which things are held sets it when it opens: then a hand that the camera loses for a moment still holds
  held: 9,                                 // for how many seconds the hand has been closed
  soft: false, keen: false,                // soft: held because the hand rested on it, the fingers needn't close. keen: a game says that something lies under the hand, then a loose pinch is enough
  fist: false,
  every: 0.05, fresh: false, sure: true,   // seconds between two sightings; a new one came in this frame; its sign is certain
  tipV: 0,                                 // speed of the fingertip
  slap: 0, svx: 0, svy: 0,                 // speed of the whole hand as really seen: high only if it was fast in two sightings in a row
  key: false,
  palm: 1,                                 // which side of the hand the camera sees: 1 the palm, -1 the back, in between while it turns
};
const PALM = [0, 5, 9, 13, 17];
// The tracker loses a closed hand now and then, above all one seen from behind, and sometimes misreads a single picture. Whoever holds something must not lose it for that:
// KEEP: so many seconds a held thing stays where it is when the hand is not seen. What counts as letting go is an open hand in two sightings, or one that is surely open.
const TIP = 0.085, KEEP = 0.9, rest = { id: null, t: 0 }; let gone = 0, back = 0, closed = -1e9, fling = null, shutFor = 0, openFor = 0;
/** Holding without closing the fingers: call it in every frame with the thing that lies under the hand (or null). Says how much of the time is over, 0 to 1; at 1 the hand holds it (grab, down and soft are set). A hand that only passes by takes nothing. */
export function linger(id, dt, wait = 0.34) {
  if (!ptr.on || ptr.grab || gone || performance.now() - closed < 700) { rest.id = null; rest.t = 0; return 0; } if (id !== rest.id) { rest.t = id && rest.id ? rest.t * 0.5 : 0; rest.id = id; } if (!id) return 0;
  const v = Math.hypot(ptr.cvx, ptr.cvy) / (ptr.size || 1); rest.t = Math.max(0, rest.t + dt * (v < 1.6 ? 1 : v < 3 ? 0.35 : -2)); if (rest.t < wait) return rest.t / wait;
  rest.id = null; rest.t = 0; ptr.grab = ptr.down = ptr.soft = true; shutFor = openFor = 0; return 1;
}
/** Where a hand means to take something: between thumb and finger, at the tip of a pointing finger, or in the middle of the palm. */
export const marks = () => (ptr.sign === "point" ? [[ptr.x, ptr.y], [ptr.gx, ptr.gy]] : [[ptr.gx, ptr.gy], [ptr.cx, ptr.cy]]);
/** Lets go of what is held this way, when it is where it belongs. */
export function release() { ptr.soft = ptr.grab = false; ptr.up = true; ptr.fx = ptr.fy = 0; grabN = 0; }
/** The last places where the tracker saw the fingertip, oldest first: [x, y, time, the sign it looked like]. */
export const tips = [];
/** The very end of the first finger, where lines come out and walls are touched. The tracker puts its point into the middle of the last pad, 7 to 14 of 100 too far back (palm = 100, measured with tools/khiladi/asli.mjs). P: the 21 points. */
export function tipOf(P, size, out) { const [a, b] = [P[7], P[8]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, far = Math.min(l, TIP * size) / l; out[0] = b[0] + dx * far; out[1] = b[1] + dy * far; return out; }
const end = [0, 0];
/** Where the tracker last saw point i, without any guessing ahead. */
export const sighted = (i) => hand.pts[i];
/** For games that show the camera a moment late and put the player's hand in front of things (front.js): f(now, dt) gives the hand of the picture that is shown, and ptr is that hand, so that what is held sits exactly between
 *  the fingers that are seen. Without it (null) ptr is guessed ahead of the tracker, for games that show the live camera. */
let own = null, ownAt = 0;
export function handOf(f) { const k = ptr.keep; own = f; ownAt = 0; resetPointer(); ptr.keep = k; }      // a game has said before that what is held stays
export function resetPointer() { tone = null; gone = back = shutFor = openFor = 0; rest.id = null; rest.t = 0; ptr.keep = ptr.soft = ptr.keen = ptr.on = ptr.grab = ptr.down = ptr.up = false; was = false; det = 0; trail = []; spots = []; quick = []; }

export function track(now, dt) {
  ptr.down = ptr.up = false; const late = own ? own(now, dt) : null;
  if (late ? !late.on : !hand.present) {
    if (ptr.on && ptr.grab && ptr.keep && (gone += dt) < KEEP) { ptr.vx = ptr.vy = ptr.cvx = ptr.cvy = ptr.fx = ptr.fy = ptr.slap = ptr.svx = ptr.svy = ptr.tipV = 0; ptr.fresh = false; for (const b of prev) b[0] = b[1] = 0; back = 1; return ptr; }
    gone = back = 0; ptr.soft = false;
    if (ptr.on) { ptr.on = false; ptr.seen = 0; if (ptr.grab) { ptr.grab = false; ptr.up = true; } ptr.sign = "none"; ptr.slap = 0; palmAt = null; trail = []; spots = []; quick = []; tips.length = 0; }
    was = false; return ptr;
  }
  gone = 0; const again = back; back = 0; if (again) { trail = []; quick = []; spots = []; }
  const fresh = !was, moved = hand.detT !== det, k = Math.exp(-dt / 0.042), max = hand.palm * 1.1, gap = late ? (late.at - ownAt) / 1000 : dt; ownAt = late ? late.at : 0;      // gap 0: the same picture as before is still shown
  for (let i = 0; i < N; i++) {
    const p = P[i], e = err[i], b = prev[i]; if (late) { q[0] = late.pts[i][0]; q[1] = late.pts[i][1]; } else hand.at(i, now, q);
    if (again && late) { e[0] = p[0] - q[0]; e[1] = p[1] - q[1]; } else if (fresh || late && !(Math.abs(e[0]) + Math.abs(e[1]) > 0.5)) { e[0] = e[1] = 0; }
    else if (moved) { e[0] = p[0] + b[0] * dt - q[0]; e[1] = p[1] + b[1] * dt - q[1]; if (Math.hypot(e[0], e[1]) > max && !again) e[0] = e[1] = 0; }
    e[0] *= k; e[1] *= k;
    const x = q[0] + e[0], y = q[1] + e[1];
    if (fresh || !(dt > 0)) b[0] = b[1] = 0; else if (gap > 0) { b[0] += ((x - p[0]) / gap - b[0]) * 0.5; b[1] += ((y - p[1]) / gap - b[1]) * 0.5; }
    p[0] = x; p[1] = y;
  }
  det = hand.detT; was = true;
  ptr.on = true; ptr.seen = fresh ? 0 : ptr.seen + dt;
  tipOf(P, ptr.size || 0, end); ptr.x = end[0]; ptr.y = end[1]; ptr.tipV = Math.hypot(prev[8][0], prev[8][1]);
  let cx = 0, cy = 0, cvx = 0, cvy = 0; for (const i of PALM) { cx += P[i][0]; cy += P[i][1]; cvx += prev[i][0]; cvy += prev[i][1]; }
  ptr.cx = cx / 5; ptr.cy = cy / 5; ptr.cvx = cvx / 5; ptr.cvy = cvy / 5;
  const dx = P[9][0] - P[0][0], dy = P[9][1] - P[0][1], size = Math.hypot(dx, dy) || 1;
  ptr.size = fresh ? size : ptr.size + (size - ptr.size) * Math.min(1, dt * 10); ptr.angle = Math.atan2(dy, dx);
  ptr.sign = hand.sign; ptr.pinch = hand.pinch; ptr.open = hand.open;
  const turn = ((P[5][0] - P[0][0]) * (P[17][1] - P[0][1]) - (P[5][1] - P[0][1]) * (P[17][0] - P[0][0])) / (size * size), seenAs = hand.side ? Math.max(-1, Math.min(1, turn * 4 * (hand.side === "Right" ? -1 : 1) * (view.facing === "user" ? -1 : 1))) : 1;
  ptr.palm = fresh ? seenAs : ptr.palm + (seenAs - ptr.palm) * Math.min(1, dt * 7);

  // grab: a pinch, or the whole hand closed
  // Pointing or an open hand can look like a pinch for a moment, so those must be seen more than once.
  const fist = hand.sign === "fist" && hand.open < 1.36, want = fist || hand.pinch > (ptr.grab ? 0.66 : ptr.keen ? 0.8 : 0.94); ptr.fist = fist;
  if (moved || fresh) {
    const g = Math.min(0.3, ptr.every || 0.05); shutFor = want ? shutFor + g : 0; openFor = want ? 0 : openFor + g;
    if (ptr.soft) { if (shutFor > 0.28) { ptr.soft = false; grabN = 0; } }               // the fingers have really closed around it: from now on it is held like that
    else if (ptr.grab) {
      // A hand that moves is blurred in the camera's picture, and for up to three sightings its closed fingers look open. So every open look only adds to a sum, the more the wider it is, and a closed one takes some of it away again.
      if (want) { loose = Math.max(0, loose - 0.35); if (loose < 0.5) fling = null; } else if ((loose += Math.sqrt(1 - Math.min(0.66, hand.pinch) / 0.66) * Math.max(0.7, Math.min(1.7, (ptr.every || 0.05) / 0.048))) >= LOOSE) { ptr.grab = false; ptr.up = true; grabN = 0; loose = 0; }
    } else if (!want) grabN = 0;
    else if (++grabN >= (hand.sign === "point" ? 4 : hand.sign === "open" ? 2 : 1)) { ptr.grab = ptr.down = true; grabN = 0; loose = 0; fling = null; }
    if (!want && ptr.grab && !fling) fling = [ptr.fx, ptr.fy]; if (want) ptr.wasFist = fist;
  }
  if (moved) { const g = Math.min(0.3, (hand.detT - lastDet) / 1000); if (lastDet && g > 0) ptr.every += (g - ptr.every) * 0.12; lastDet = hand.detT; } ptr.fresh = moved || fresh; ptr.sure = hand._signCand === hand.sign;
  if (ptr.fresh) { const [a, b] = tipOf(hand.pts, ptr.size, []); tips.push([a, b, now, hand._signCand || hand.sign]); if (tips.length > 12) tips.shift(); }
  if (ptr.fresh) {
    let sx = 0, sy = 0; for (const i of PALM) { sx += hand.pts[i][0] / 5; sy += hand.pts[i][1] / 5; } const g = palmAt ? (hand.detT - palmAt[2]) / 1000 : 0;
    if (fresh || g <= 0 || g > 0.4) { ptr.slap = lastV = ptr.svx = ptr.svy = 0; } else { ptr.svx = (sx - palmAt[0]) / g; ptr.svy = (sy - palmAt[1]) / g; const v = Math.hypot(ptr.svx, ptr.svy); ptr.slap = Math.min(v, lastV); lastV = v; }
    palmAt = [sx, sy, hand.detT];
  }
  // a closed hand also counts as pinched, so the fist decides
  if (ptr.grab) { closed = now; ptr.held = ptr.down ? 0 : ptr.held + dt; } const fistK = fist || ptr.soft && hand.sign !== "point" || ptr.wasFist && now - closed < 260 ? 1 : 0;    // a fist that opens hasn't moved: for a moment the knuckles still say where it is and how fast, or the thing would be flung to the side by the thumb
  ptr._f = (ptr._f || 0) + (fistK - (ptr._f || 0)) * Math.min(1, dt * 12);
  const px = (P[4][0] + P[8][0]) / 2, py = (P[4][1] + P[8][1]) / 2, kx = (P[5][0] + P[9][0] + P[13][0] + P[17][0]) / 4, ky = (P[5][1] + P[9][1] + P[13][1] + P[17][1]) / 4;
  ptr.gx = px + (kx - px) * ptr._f; ptr.gy = py + (ky - py) * ptr._f;
  const at = late ? late.at : now; if (!late || gap > 0 || fresh) trail.push(at, ptr.gx, ptr.gy); while (trail.length > 6 && at - trail[0] > 90) trail.splice(0, 3);
  const span = (at - trail[0]) / 1000; if (span > 0.02) { ptr.vx = (ptr.gx - trail[1]) / span; ptr.vy = (ptr.gy - trail[2]) / span; } else ptr.vx = ptr.vy = 0;
  measure(now);
  // a throw: the hand opens a little after its fastest moment, so the fastest moment is remembered for a while
  if (ptr.fresh) pace();
  const fade = Math.exp(-Math.min(0.5, (now - paced) / 1000) / 0.16); paced = now; ptr.fx *= fade; ptr.fy *= fade; if (fresh) ptr.fx = ptr.fy = 0; else if (Math.hypot(ptr.vx, ptr.vy) > Math.hypot(ptr.fx, ptr.fy)) { ptr.fx = ptr.vx; ptr.fy = ptr.vy; }
  if (late && ptr.fresh && !fresh && quick.length) { const [, , x, y] = quick[quick.length - 1]; if (Math.hypot(x, y) > Math.hypot(ptr.fx, ptr.fy)) { ptr.fx = x; ptr.fy = y; } }      // the shown hand is a moment behind, a throw is as fast as the hand is now
  let top = 0; for (const [v, t] of quick) if (now - t < 260 && v > top) top = v; const f = Math.hypot(ptr.fx, ptr.fy); if (f > top * 1.2) { ptr.fx *= top * 1.2 / f; ptr.fy *= top * 1.2 / f; }
  if (ptr.up && fling && !ptr.soft && Math.hypot(fling[0], fling[1]) > Math.hypot(ptr.fx, ptr.fy)) { ptr.fx = fling[0]; ptr.fy = fling[1]; } if (!ptr.grab) fling = null;      // the hand began to open one sighting earlier: as fast as it was then, the thing flies
  return ptr;
}
let paced = 0;                                        // dt is cut off when a phone stutters, but a rested hand must not throw then either
// Between two sightings the hand is guessed ahead, and when it starts to move that guess runs up to three times as fast as the hand.
// Nothing may fly off faster than the hand was really seen to move: the way between two sightings at least 45 ms apart.
function pace() {
  const H = hand.pts; spots.push([(H[4][0] + H[8][0]) / 2, (H[4][1] + H[8][1]) / 2, (H[5][0] + H[9][0] + H[13][0] + H[17][0]) / 4, (H[5][1] + H[9][1] + H[13][1] + H[17][1]) / 4, hand.detT]); if (spots.length > 12) spots.shift();
  const n = spots[spots.length - 1]; for (let i = spots.length - 2; i >= 0; i--) { const o = spots[i], g = (n[4] - o[4]) / 1000; if (g < 0.045 && i) continue; if (g > 0) { const j = ptr._f > 0.5 ? 2 : 0; quick.push([Math.max(Math.hypot(n[0] - o[0], n[1] - o[1]), Math.hypot(n[2] - o[2], n[3] - o[3])) / g, hand.detT, (n[j] - o[j]) / g, (n[j + 1] - o[j + 1]) / g]); } break; } if (quick.length > 12) quick.shift();
}

/* ---------- shapes of the hand, for touching and hiding things ---------- */
const W = 0.105;                                      // half a finger's width, as part of ptr.size
const bone = (a, b, r0 = 1, r1 = 1, h = ptr) => [h.pts[a][0], h.pts[a][1], h.pts[b][0], h.pts[b][1], W * h.size * r0, W * h.size * r1];
const skin = new Float32Array(10);                    // five places in the middle of the hand, where its colour is taken from
function skinAt(h = ptr) { const c = [h.cx, h.cy], to = (n, i, k) => { skin[n] = c[0] + (h.pts[i][0] - c[0]) * k; skin[n + 1] = c[1] + (h.pts[i][1] - c[1]) * k; }; to(0, 0, 0); to(2, 9, 0.5); to(4, 5, 0.45); to(6, 17, 0.45); to(8, 0, 0.4); return skin; }
// The colour of the player's hand, measured while it is still. A fast hand is never exactly where it was seen, and then the
// five places lie on the wall behind it. Only measured while a game shows the hand in front of something.
const pad = document.createElement("canvas"), PW = 36, PH = 64; pad.width = PW; pad.height = PH; let ink = null, tone = null, toneT = 0, asked = 0;
function measure(now) {
  if (now < toneT || now - asked > 3000 || ptr.seen < 0.2 || Math.hypot(ptr.cvx, ptr.cvy) > view.W * 0.35 || !video.videoWidth) return; toneT = now + 400;
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(view.W / vw, view.H / vh), w = view.W / k, h = view.H / k; let d;
  try { ink ||= pad.getContext("2d", { willReadFrequently: true }); ink.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, PW, PH); d = ink.getImageData(0, 0, PW, PH).data; } catch { return; }
  const at = skinAt(), c = [0, 0, 0], all = []; for (let i = 0; i < 10; i += 2) { let x = Math.floor((at[i] / view.W) * PW); const y = Math.floor((at[i + 1] / view.H) * PH); if (view.facing === "user") x = PW - 1 - x; if (x < 0 || y < 0 || x >= PW || y >= PH) return; const o = (y * PW + x) * 4, q = [d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]; all.push(q); for (let j = 0; j < 3; j++) c[j] += q[j] / 5; }
  const hue = (q) => { const n = q[0] + q[1] + q[2] + 0.03; return [q[0] / n, q[1] / n]; }, m = hue(c); for (const q of all) { const p = hue(q); if (Math.hypot(p[0] - m[0], p[1] - m[1]) > 0.06) return; }      // not all of them on the hand
  tone = tone ? tone.map((v, j) => v + (c[j] - v) * 0.5) : c; toneT = now + 2200;
}
/** The colour of the player's hand [r, g, b], or null while it is not known. */
export const skinTone = () => { asked = performance.now(); return tone; };
/** The fingers that hold something: thumb and first finger, a little past their tips, or all of them for a fist. */
export function holding() {
  const over = (a, b, k) => { const s = bone(a, b, 1.4, 1.3); s[2] += (s[2] - s[0]) * k; s[3] += (s[3] - s[1]) * k; return s; };
  const all = ptr._f > 0.5 ? [bone(5, 6, 1.4, 1.4), bone(6, 7, 1.4, 1.4), over(7, 8, 0.1), bone(9, 10, 1.4, 1.4), bone(10, 11, 1.4, 1.4), over(11, 12, 0.1), bone(13, 14, 1.4, 1.4), bone(14, 15, 1.4, 1.4), over(15, 16, 0.1), bone(17, 18, 1.3, 1.3), bone(18, 19, 1.3, 1.3), over(19, 20, 0.1), bone(2, 3, 1.5, 1.4), over(3, 4, 0.2)]
    : [bone(6, 7, 1.4, 1.4), over(7, 8, 0.32), bone(2, 3, 1.5, 1.4), over(3, 4, 0.3)];
  asked = performance.now(); all.tone = tone; all.skin = skinAt(); all.a = Math.max(0, Math.min(1, 1.7 - Math.hypot(ptr.vx, ptr.vy) / (view.W * 2.4))); return all;    // a hand that rushes by is not where it was seen
}
/** The whole hand, to show it in front of a picture that covers the room. h = another hand than ptr: lag of mirror.js, whose places are exact. */
export function whole(plain = false, h = ptr) {
  const P = h.pts, all = [], b1 = (a, b, r0, r1) => all.push(bone(a, b, r0, r1, h)); for (const [a, b] of BONES) a === 0 || (a >= 5 && b >= 9 && b - a === 4) ? (plain ? b1(a, b, 1.4, 1.35) : b1(a, b, 2.5, 2.3)) : plain ? b1(a, b, 1.04, 0.96) : b1(a, b, 1.35, 1.25);
  if (plain) b1(1, 5, 1.3, 1.1); const x = P[0][0] - P[9][0], y = P[0][1] - P[9][1]; all.push([P[0][0], P[0][1], P[0][0] + x * 0.5, P[0][1] + y * 0.5, W * h.size * 2.4, W * h.size * 2.3]);
  const v = Math.hypot(h.cvx, h.cvy) / view.W; asked = performance.now(); all.tone = tone; all.skin = skinAt(h); all.core = h.exact ? 1 : Math.max(0, 1 - v * 2); all.a = h.exact ? 1 : Math.max(0, Math.min(1, 1.7 - v / 2.4)); return all;
}
/** Where the middle of a held thing of this height belongs: beyond the fingertips, so that they cover only its edge. front: the whole hand is in front of it (front.js), so it has to stick out further. */
export function grip(h, out = [0, 0], front = false) { const dx = ptr.gx - ptr.cx, dy = ptr.gy - ptr.cy, d = Math.hypot(dx, dy) || 1, f = ptr._f || 0, k = (h * (front ? 0.44 + 0.18 * f : 0.21 + 0.2 * f)) / d; out[0] = ptr.gx + dx * k; out[1] = ptr.gy + dy * k; return out; }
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
/** Painted worlds (Patang, Cricket) don't show the player's hand where the camera sees it. So a hand that is far away, as with the phone standing on a table, needn't go all the way to the edges: its way counts up to half as much again. Gives [x, y] of the middle of the palm. */
let far_ = 1;
export function easyReach(out = [0, 0]) { const want = Math.max(1, Math.min(1.5, (Math.min(view.W, view.H) * 0.22) / ptr.size)); far_ += (want - far_) * 0.06; out[0] = view.W / 2 + (ptr.cx - view.W / 2) * far_; out[1] = view.H * 0.58 + (ptr.cy - view.H * 0.58) * far_; return out; }
export const near = () => Math.max(0.7, Math.min(1.6, ptr.size / (Math.min(view.W, view.H) * 0.25)));

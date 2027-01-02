// The robot's hand that the player wears. Every bone of the real hand gets a part of its own (tools/jodo/dastana.py), stretched to the length and the
// width of that bone. Where the bones lie on the screen is measured (engine/outline.js), how far they lean towards the viewer comes from the length they
// are seen with and from the tracker. So the parts follow the real fingers, also into a fist.
import { stage, program, HEAD, glow } from "../engine/gl.js";
import { loadModel, dropModel, closeModels, lens, rotate, about, seen, rehearseAmong } from "../engine/model.js";
import { fit, armWide } from "../engine/outline.js";
import { view } from "../core.js";
import { FING, nailOf, sub, cross, dot, unit, mix, clamp, ease } from "./nakhun.js";

const HALF = [27, 26, 24.4, 21.6, 27.5], ROOT = [0, 5, 9, 13, 17], UNIT = 100, X0 = 490, Y0 = 650;       // half the width of the fingers on the template; the palm's own measure: hundreds of the template's units, from the wrist
let T = null, m = null, alive = false, inv = null, calm = 1;
/** Where everything lies now. J: the joints in space [x, y down, z to the viewer]. palm: its axes to the thumb, to the fingers and out of the back of the hand. */
export const pose = { on: false, J: Array.from({ length: 21 }, () => [0, 0, 0]), palm: { o: [0, 0, 0], A: [1, 0, 0], B: [0, 1, 0], N: [0, 0, 1], K: 1 }, arm: { o: [0, 0, 0], Y: [0, 1, 0], N: [0, 0, 1], X: [1, 0, 0], k: 1 }, fingers: FING.map(() => ({ lean: [0, 0, 0], Y: [[0, 1, 0], [0, 1, 0], [0, 1, 0]], Z: [[0, 0, 1], [0, 0, 1], [0, 0, 1]], len: [1, 1, 1], r: 1, bent: 0 })), closed: 0, front: 0, k: 1, wide: [1, 1, 1, 1, 1], armK: 1, armD: [0, 1], P: null };
export async function openGlove(template) {
  T = template; alive = true; pose.on = false; const q = await loadModel("dastana"); if (!alive) return dropModel(q); m = q; rubberP ||= program(RVS, RFS); rehearseAmong(rubberP);
  // the palm's measure from five points: least squares, worked out once
  const D = ROOT.map((i) => [1, (T.p[i][0] - X0) / UNIT, (Y0 - T.p[i][1]) / UNIT]), S = [0, 1, 2].map((a) => [0, 1, 2].map((b) => D.reduce((s, d) => s + d[a] * d[b], 0))), c = [cross(S[1], S[2]), cross(S[2], S[0]), cross(S[0], S[1])], det = dot(S[0], c[0]);
  inv = [0, 1, 2].map((a) => D.map((d) => (c[0][a] * d[0] + c[1][a] * d[1] + c[2][a] * d[2]) / det));
}
export function closeGlove() { alive = false; if (m) dropModel(m); m = null; closeModels(); }
export const glove = () => m;

const world = (W, mx, i) => [mx * W[i][0], -W[i][1], -W[i][2]], long = (a, b) => Math.hypot(T.p[a][0] - T.p[b][0], T.p[a][1] - T.p[b][1]);
/** How much something leans to the viewer: as the tracker says, but never more than the length it is seen with allows. */
const leaning = (sp, seen) => { const a = Math.asin(clamp(sp, -1, 1)); return Math.sign(a) * Math.min(Math.abs(a), Math.acos(Math.min(1, seen * 0.97)) + 0.1); };
/** The place in space that is seen at x, y when it is z in front of the glass. */
const back = (x, y, z) => { const k = (lens.far - z) / lens.far; return [stage.W / 2 + (x - stage.W / 2) * k, stage.H / 2 + (y - stage.H / 2) * k, z]; };
/** Something in the hand: the robot's fingers stop at it, while the player's own go on into a fist.
 *  a: 0 to 1, how much they do. x, y, v: its middle, seen from the wrist: to the thumb, to the fingers, out of the inside of the hand. r: how big. All in the palm's measure.
 *  long: it lies across the hand like a can. shut: 0 to 1, the fingers close by themselves, for a fist that the tracker has lost. */
export const hold = { a: 0, x: 0.05, y: 2.5, v: 1.6, r: 1.2, long: false, shut: 0 };
const FULL = [1.5, 3.05, 4.1], raw = FING.map(() => ({ phi: [0, 0, 0], side: [0, 0, 0], len: [1, 1, 1], Y: [[0, 1, 0], [0, 1, 0], [0, 1, 0]], Z: [[0, 0, 1], [0, 0, 1], [0, 0, 1]], root: [0, 0, 0], r: 1 })), PI = Math.PI;
const axes = () => { const pa = pose.palm, h = unit(pa.A), al = unit(mix(unit(pa.B), 1, h, -dot(unit(pa.B), h))); return [h, al, pa.N, pa.K, pa.o]; };
/** Where a place seen from the wrist (to the thumb, to the fingers, out of the inside) is in the room. */
export function place(x, y, v) { const [h, al, N, K, o] = axes(); return [0, 1, 2].map((i) => o[i] + (h[i] * x + al[i] * y - N[i] * v) * K * (i === 1 ? -1 : 1)); }
/** Remembers how the fingers were measured, before anything in the hand changes them. */
function remember() {
  const [h, al, N] = axes(); for (let f = 0; f < 5; f++) { const F = pose.fingers[f], q = raw[f]; q.r = F.r; q.root = pose.J[FING[f][0]].slice(); let last = 0; for (let i = 0; i < 3; i++) { const Y = F.Y[i]; q.Y[i] = Y; q.Z[i] = F.Z[i]; q.len[i] = F.len[i]; q.side[i] = dot(Y, h); let a = Math.atan2(-dot(Y, N), dot(Y, al)); while (a < last - 1.4) a += 2 * PI; while (a > last + 4.6) a -= 2 * PI; q.phi[i] = last = a; } }
}
/** Lays the fingers around the thing in the hand. */
export function grasp() {
  if (hold.a < 0.01 && hold.shut < 0.01) return; const [h, al, N, K, o] = axes(), J = pose.J, w = hold.a, c = place(hold.x, hold.y, hold.v), step = (p, Y, l) => [p[0] + Y[0] * l, p[1] - Y[1] * l, p[2] + Y[2] * l];
  for (let f = 0; f < 4; f++) {
    const F = pose.fingers[f], q = raw[f], g = FING[f], d = [q.root[0] - o[0], o[1] - q.root[1], q.root[2] - o[2]], x = dot(d, h) / K; let u = dot(d, al) / K, v = -dot(d, N) / K, last = -0.3, at = q.root; J[g[0]] = at;
    const R = (hold.long ? hold.r : Math.sqrt(Math.max(hold.r ** 2 - (x - hold.x) ** 2, (hold.r * 0.5) ** 2))) + (q.r / K) * 1.15;
    for (let i = 0; i < 3; i++) {
      const L = q.len[i] / K, dx = hold.y - u, dv = hold.v - v, D = Math.hypot(dx, dv); let t = Math.atan2(dv, dx); if (t < -PI / 2) t += 2 * PI;
      const reach = Math.sqrt(Math.max(0, D * D - R * R)), most = D <= R ? t - PI / 2 : L >= reach ? t - Math.asin(R / D) : t - Math.acos(clamp((L * L + D * D - R * R) / (2 * L * D), -1, 1)), real = q.phi[i] + Math.max(0, FULL[i] - q.phi[i]) * hold.shut, a = Math.max(last - 0.15, Math.min(real, most + (1 - w) * 4)); last = a;
      const co = Math.cos(a), si = Math.sin(a), s = clamp(q.side[i], -0.3, 0.3) * Math.max(0, co), Y = unit([0, 1, 2].map((k) => al[k] * co - N[k] * si + h[k] * s)), Z0 = [0, 1, 2].map((k) => N[k] * co + al[k] * si); F.Y[i] = Y; F.Z[i] = unit(mix(Z0, 1, Y, -dot(Z0, Y))); F.len[i] = q.len[i]; at = step(at, Y, q.len[i]); J[g[i + 1]] = at; u += co * L; v += si * L;
    }
  }
  // the thumb comes from the other side
  const F = pose.fingers[4], q = raw[4], R = (hold.r + (q.r / K) * 1.1) * K, on = (d) => { const l = Math.hypot(...d); return step(c, [0, 1, 2].map((k) => (h[k] * d[0] + al[k] * d[1] - N[k] * d[2]) / l), R); }, goals = [null, on([0.66, -0.62, 0.42]), on([0.24, -0.46, 0.86])]; let at = q.root;
  for (let i = 0; i < 3; i++) { let Y = q.Y[i], Z = q.Z[i]; if (goals[i] && w > 0.01) { const d = [goals[i][0] - at[0], at[1] - goals[i][1], goals[i][2] - at[2]]; Y = unit(mix(Y, 1 - w, unit(d), w)); const m = step(at, Y, q.len[i] / 2), away = unit([m[0] - c[0], c[1] - m[1], m[2] - c[2]]); Z = mix(Z, 1 - w, away, w); Z = unit(mix(Z, 1, Y, -dot(Z, Y))); } F.Y[i] = Y; F.Z[i] = Z; F.len[i] = q.len[i]; at = step(at, Y, q.len[i]); J[FING[4][i + 1]] = at; }
}
/** A hand that isn't there: for showing how it goes, and for pictures. at: the middle of the palm, K: size, yaw/tip/roll: turned, back: seen from the back, side: 1 right, -1 left hand, shut: 0 open, 1 fist. */
export function stand({ x, y, z = 0, K = 70, yaw = 0, tip = 0, roll = 0, back: b = false, side = 1, shut = 0, spread = 1 }) {
  const turn = (v) => { let [a, c, d] = v; [a, d] = [a * Math.cos(yaw) + d * Math.sin(yaw), d * Math.cos(yaw) - a * Math.sin(yaw)]; [c, d] = [c * Math.cos(tip) + d * Math.sin(tip), d * Math.cos(tip) - c * Math.sin(tip)]; return [a * Math.cos(roll) + c * Math.sin(roll), c * Math.cos(roll) - a * Math.sin(roll), d]; };
  const h = turn([b ? -side : side, 0, 0]), al = turn([0, 1, 0]), N = turn([0, 0, b ? 1 : -1]), pa = pose.palm, k = K / UNIT, J = pose.J; pa.A = times(h, K); pa.B = times(al, K); pa.N = N; pa.K = K; pa.o = [0, 1, 2].map((i) => [x, y, z][i] - (al[i] * 1.9 * K) * (i === 1 ? -1 : 1)); pose.front = -N[2]; J[0] = pa.o.slice();
  for (let f = 0; f < 5; f++) {
    const g = FING[f], F = pose.fingers[f]; F.r = HALF[f] * k; let at = place((T.p[g[0]][0] - X0) / UNIT, (Y0 - T.p[g[0]][1]) / UNIT, f === 4 ? 0.16 : 0); J[g[0]] = at;
    for (let i = 0; i < 3; i++) {
      const p = T.p[g[i]], q = T.p[g[i + 1]], L = long(g[i], g[i + 1]) * k, flat = unit([(q[0] - p[0]) / UNIT, (p[1] - q[1]) / UNIT, 0]); let Y, Z;
      if (f < 4) { const a = [0.12, 0.26, 0.36][i] * (1 - shut) + [1.42, 3.0, 4.0][i] * shut, co = Math.cos(a), si = Math.sin(a), s = flat[0] * spread * Math.max(0, co); Y = unit([0, 1, 2].map((c) => al[c] * co - N[c] * si + h[c] * s)); Z = [0, 1, 2].map((c) => N[c] * co + al[c] * si); }
      else { const e = [[flat[0], flat[1], 0.25], [flat[0], flat[1], 0.3], [flat[0], flat[1], 0.28]][i], t = [[0.72, 0.5, 0.75], [-0.35, 0.62, 0.72], [-0.92, 0.3, 0.1]][i], v = unit([0, 1, 2].map((c) => e[c] * (1 - shut) + t[c] * shut)); Y = unit([0, 1, 2].map((c) => h[c] * v[0] + al[c] * v[1] - N[c] * v[2])); Z = [0, 1, 2].map((c) => N[c] * (0.55 - 1.3 * shut) + h[c] * (0.85 - 0.5 * shut)); }
      F.Y[i] = Y; F.Z[i] = unit(mix(Z, 1, Y, -dot(Z, Y))); F.len[i] = L; at = [at[0] + Y[0] * L, at[1] - Y[1] * L, at[2] + Y[2] * L]; J[g[i + 1]] = at;
    }
    F.bent = shut;
  }
  const r = pose.arm; r.Y = al; r.N = N; r.X = cross(r.Y, r.N); r.o = pa.o.slice(); r.k = r.K = K; Object.assign(pose, { on: true, k, wide: ONE, armK: 1, armD: [-al[0], al[1]], P: null, closed: shut }); remember();
}
const ONE = [1, 1, 1, 1, 1];
/** Call it in every frame with the hand of mirror(), after outline(). */
export function follow(hand, dt) {
  const P = fit.pts, k = fit.k, s = hand.right ? 1 : -1, mx = view.facing === "user" ? -1 : 1, W0 = hand.world, W = W0 ? P.map((_, i) => world(W0, mx, i)) : P.map((q) => [q[0], -q[1], 0]), K = k * UNIT, first = !pose.on, f1 = first ? 1 : 1 - Math.exp(-dt / 0.05), J = pose.J, pa = pose.palm;
  // the palm: a straight map from the template to the screen, its depth from the tracker
  const map = (get) => inv.map((row) => row.reduce((o, w, i) => { const q = get(ROOT[i]); return [o[0] + w * q[0], o[1] + w * q[1], o[2] + w * (q[2] || 0)]; }, [0, 0, 0])), [o, a, b] = map((i) => [P[i][0], -P[i][1], 0]), [, wa, wb] = map((i) => W[i]);
  const deep = (v, w) => { const l = Math.hypot(v[0], v[1]), wl = Math.hypot(...w) || 1, e = leaning(w[2] / wl, l / K), t = Math.sin(e) * clamp(l / Math.max(0.2, Math.cos(e)), K * 0.75, K * 1.2); return [v[0], v[1], t]; };
  const A = deep(a, wa), B = deep(b, wb); for (let i = 0; i < 3; i++) { pa.A[i] = i < 2 ? A[i] : pa.A[i] + (A[i] - pa.A[i]) * f1; pa.B[i] = i < 2 ? B[i] : pa.B[i] + (B[i] - pa.B[i]) * f1; }
  const h = unit(pa.A), al = unit(mix(unit(pa.B), 1, h, -dot(unit(pa.B), h))), wh = unit(sub(W[5], W[17])), wl = unit(sub(W[9], W[0])), n0 = cross(h, al), out = cross(wh, wl).map((v) => v * -s * mx), N = dot(n0, W0 ? out : [0, 0, -1]) < 0 ? n0.map((v) => -v) : n0; pa.N = N; pa.K = K; pa.o = [o[0], -o[1], -(pa.B[2] * 1.5)]; pose.front = -N[2];
  const onPalm = (x, y) => pa.o[2] + pa.A[2] * x + pa.B[2] * y, turnN = dot(cross(h, al), N) < 0 ? -1 : 1;
  // the fingers, bone by bone from the palm
  let shut = 0; for (let f = 0; f < 5; f++) {
    const g = FING[f], F = pose.fingers[f]; F.r = HALF[f] * k * fit.wide[f]; let z = onPalm((T.p[g[0]][0] - X0) / UNIT, (Y0 - T.p[g[0]][1]) / UNIT) - (f === 4 ? 0.16 * K * N[2] : 0); J[g[0]] = back(P[g[0]][0], P[g[0]][1], z);
    const tipW = unit(sub(W[g[3]], W[g[2]]));
    for (let i = 0; i < 3; i++) {
      const p = g[i], q = g[i + 1], L = long(p, q) * k, l = Math.hypot(P[q][0] - P[p][0], P[q][1] - P[p][1]), w = unit(sub(W[q], W[p])), e = leaning(w[2], l / L), up = Math.sin(e) * clamp(l / Math.max(0.05, Math.cos(e)), L * 0.8, L * 1.2);
      F.lean[i] += (up / L - F.lean[i]) * f1; z += F.lean[i] * L; J[q] = back(P[q][0], P[q][1], z); const v = [J[q][0] - J[p][0], -(J[q][1] - J[p][1]), J[q][2] - J[p][2]], len = Math.hypot(...v) || 1, Y = v.map((c) => c / len);
      const no = f < 4 ? cross(h, Y).map((c) => c * turnN) : nailOf(4, i === 2 ? Y : unit(mix(Y, 0.6, tipW, 0.4)), h, al, N, s), Z = unit(mix(no, 1, Y, -dot(no, Y))), Z1 = first ? Z : unit(mix(F.Z[i], 1 - f1, Z, f1)); F.Y[i] = Y; F.Z[i] = unit(mix(Z1, 1, Y, -dot(Z1, Y))); F.len[i] = len;
    }
    F.bent = clamp((1 - dot(F.Y[2], al)) / 1.7, 0, 1); if (f < 4) shut += F.bent / 4;
  }
  pose.closed = shut;
  // the arm
  const r = pose.arm, g = fit.arm, tilt = clamp(pa.B[2] / (Math.hypot(...pa.B) || 1), -0.8, 0.8) * 0.6, co = Math.sqrt(1 - tilt * tilt); r.Y = [-g.dx * co, g.dy * co, tilt]; r.o = back(g.x, g.y, pa.o[2] + pa.B[2] * 0.1); r.N = unit(mix(N, 1, r.Y, -dot(N, r.Y))); r.X = cross(r.Y, r.N); r.k = K * clamp(armWide(110), 0.8, 1.25); r.K = K; Object.assign(pose, { on: true, k, wide: fit.wide, armK: armWide(120), armD: [g.dx, g.dy], P }); remember();
}

/* ---------- colours: the two paints, the lamps, how strong they shine, the pistons ---------- */
const colour = (paint, paint2, lamp, shine, gold = 0xb9bec6) => ({ dye: { paint, paint2, lamp, gold }, off: { paint, paint2, lamp: 0x141416, gold }, lamp, shine });
export const COLOURS = [colour(0xf0a500, 0x1d1e21, 0xff2606, 2.6), colour(0x1b1d21, 0x2c2f35, 0xff1408, 4, 0xc9482c), colour(0xe6eaf0, 0x272b33, 0x1a8cff, 3.2), colour(0xc10f1f, 0x1b1c20, 0xffe2b8, 1.6), colour(0xf08cb4, 0xf4eef0, 0xff3f9a, 2.6, 0xf0a98c), colour(0x3a1f8f, 0x15151c, 0x18f0d0, 2.2, 0x35c9c0)];
// The lamps go on from the left, like the row at the top of the screen. Which end of theirs is on the left depends on the hand and its side, and it changes only when the row clearly points the other way.
let way = 1; const lit = (i) => (way > 0 ? i : 4 - i) < wear.lamps;
/** look: which colours. lamps: how many of the five on the back are lit. power: how bright all of them are. hot: how much the metal itself glows, 0 to 1. t: seconds since the parts began to come. */
export const wear = { look: 0, lamps: 0, power: 0, hot: 0, t: 0, old: 0, turn: 9, grown: 1 };

/* ---------- how the parts come: each at its time, from outside the picture, as if pulled by a magnet ---------- */
const WAY = 0.44, PLAN = Array.from({ length: 33 }, () => ({ at: 0, from: [0, 0, 0], turn: [0, 1, 0, 0], u: 1 }));
export const DRESSED = 2;
{ const set = (i, at, from, turn, part) => Object.assign(PLAN[i], { at, from, turn, part });
  set(2, 0.46, [0, -0.9, 0], [0, 1, 0, 3], "wrist"); set(0, 0.6, [0, -0.2, 0.9], [1, 0, 0, -1.6], "cuff"); set(1, 0.6, [0, -0.2, -0.9], [1, 0, 0, 1.6], ""); set(3, 0.8, [-0.5, -0.1, -0.7], [0, 1, 0, 3], "palm"); set(4, 0.92, [0.4, 0.2, 0.8], [0, 1, 0, -3], "back");
  for (let f = 0; f < 5; f++) { const j = f === 4 ? 4 : 3 - f, side = f === 4 ? 0.5 : (1.5 - f) * 0.3; for (let i = 0; i < 3; i++) set(5 + f * 3 + i, 1.04 + 0.055 * j + 0.15 * i, [side, 0.6 + 0.12 * i, (i + f) % 2 ? 0.5 : -0.5], [0, 1, 0, (i + f) % 2 ? 6.3 : -6.3], "bone" + i); }
  for (let f = 0; f < 4; f++) { set(20 + f, 1.62 + 0.03 * f, [0, 0, 0.5], [1, 0, 0, 2], f ? "" : "piston"); set(24 + f, 1.62 + 0.03 * f, [0, 0, 0.5], [1, 0, 0, 2], ""); } for (let i = 0; i < 5; i++) set(28 + i, 1.72 + 0.045 * i, [0, 0, 0.2], [0, 0, 1, 0], ""); }
/** Goes on with the dressing. onLock(name, x, y) for everything that has just clicked into its place. */
export function dress(dt, onLock) {
  const a = wear.t; wear.t += dt; wear.turn += dt; wear.grown = ease(0, 0.62, wear.t); if (a < DRESSED + 0.2) for (const q of PLAN) if (a < q.at && wear.t >= q.at && q.part && onLock) onLock(q.part, q.x ?? stage.W / 2, q.y ?? stage.H / 2);
  const w = wear.turn; if (w < 1.2) for (const q of PLAN) { const v = q.at * 0.42 + 0.3; if (w - dt < v && w >= v && q.part && onLock) onLock("turn", q.x, q.y); }
}
/** Other colours: every plate lifts, turns over and clicks back in, a wave from the arm to the fingertips. */
export function recolour(n) { wear.old = wear.turn > 0.3 ? wear.look : wear.old; wear.look = (n + COLOURS.length) % COLOURS.length; wear.turn = 0; }

/* ---------- the black glove under the metal ---------- */
// The whole hand as lines with round ends that melt into each other. So the edge is smooth, webs grow between the fingers by themselves, and no skin is seen, however the hand turns.
const LINES = 40, RVS = HEAD + `uniform vec4 view, box; out vec2 q; void main(){ q=mix(box.xy,box.zw,vec2(gl_VertexID&1,gl_VertexID>>1)); gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`,
  RFS = HEAD + `in vec2 q; uniform vec4 L[${LINES}], R[${LINES}]; uniform int many; uniform float al, px, lamp, thick, far; uniform vec2 melt, deep; uniform vec4 grown; out vec4 o;
void main(){ float d=1e5, zz=0.; vec2 g=vec2(0.); for(int i=0;i<many;i++){ float soft=i>21 && i<25 ? melt.y : melt.x; vec2 a=q-L[i].xy, b=L[i].zw-L[i].xy; float u=clamp(dot(a,b)/dot(b,b),0.,1.); vec2 e=a-b*u; float l=length(e), r=mix(R[i].x,R[i].y,u), c=l-r, h=clamp(.5+.5*(d-c)/soft,0.,1.); g=mix(g,e/max(l,.001),h); zz=mix(zz,mix(R[i].z,R[i].w,u)+.3*r,h); d=mix(d,c,h)-soft*h*(1.-h); }
  float a=clamp(.5-d/px,0.,1.), w=grown.z-dot(q,grown.xy)+sin(dot(q,vec2(-grown.y,grown.x))*.09)*grown.w; a*=smoothstep(-1.,1.,w); if(a<=0.) discard; w=1.-smoothstep(0.,grown.w*4.,w); float t=clamp(-d/thick,0.,1.), z=sqrt(t*(2.-t)); vec3 n=normalize(vec3(g*(1.-t),z+.02)); float l=max(dot(n,vec3(-.449,-.719,.53)),0.), r=pow(max(dot(n,normalize(vec3(-.35,-.62,.9))),0.),14.);
  vec3 c=vec3(.052,.054,.060)+vec3(.115,.118,.128)*l*l+vec3(.075,.08,.09)*r*(1.-t*.7); c+=vec3(.16,.17,.19)*w; o=vec4(c*lamp*a*al,a*al); gl_FragDepth=(deep.x/(1.-zz/far)+deep.y)*.5+.5; }`;
let rubberP = null, none = null; const lines = new Float32Array(LINES * 4), wides = new Float32Array(LINES * 4);
// [from, to, how wide there] on the template: the palm with its two balls, and the way to every finger
const PALM = [[494, 640, 560, 392, 92, 41], [480, 610, 500, 344, 92, 37], [462, 590, 436, 368, 88, 34], [440, 560, 379, 408, 83, 34], [446, 520, 390, 440, 92, 53], [612, 470, 585, 372, 38, 32]], WIDE = [[32, 29.5, 27.5, 25], [32, 29.5, 27.5, 25.5], [31, 27.5, 25.5, 23.5], [28.5, 25, 23, 21]];
/** The glove over the player's hand, for the "among" of models(). bright: how much light the room has. */
export function rubber(alpha = 1, bright = Math.min(1, 0.1 + 0.9 * fit.lamp)) {
  if (!pose.on || alpha < 0.01) return null; const k = pose.k, pa = pose.palm, J = pose.J, S = J.map((p) => seen(...p)), wide = pose.wide, over = hold.a > 0.02 && pose.P; let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const line = (a, b, r, s, z0, z1) => { if (n >= LINES) return; lines[n * 4] = a[0]; lines[n * 4 + 1] = a[1]; lines[n * 4 + 2] = b[0] + (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.1 ? 0.1 : 0); lines[n * 4 + 3] = b[1]; wides[n * 4] = r; wides[n * 4 + 1] = s; wides[n * 4 + 2] = z0; wides[n * 4 + 3] = z1; n++; const m = Math.max(r, s) + 4; x0 = Math.min(x0, a[0] - m, b[0] - m); x1 = Math.max(x1, a[0] + m, b[0] + m); y0 = Math.min(y0, a[1] - m, b[1] - m); y1 = Math.max(y1, a[1] + m, b[1] + m); };
  const at = (x, y) => { const X = (x - X0) / UNIT, Y = (Y0 - y) / UNIT; return [pa.o[0] + pa.A[0] * X + pa.B[0] * Y, pa.o[1] - pa.A[1] * X - pa.B[1] * Y, pa.o[2] + pa.A[2] * X + pa.B[2] * Y]; }, flat = k * (0.66 + 0.34 * Math.min(1, Math.hypot(pa.A[0], pa.A[1]) / pa.K)), way = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const end = (a, b, e) => { const l = far(a, b) || 1; return [b[0] + ((b[0] - a[0]) / l) * e, b[1] + ((b[1] - a[1]) / l) * e]; }, short = (f, i) => (over || !pose.P ? Math.hypot(pose.fingers[f].Y[i][0], pose.fingers[f].Y[i][1]) : 1);
  for (let f = 0; f < 4; f++) { const [a, b, c, d] = FING[f], w = k * wide[f], r = WIDE[f], u = pose.P && !over ? Math.min(1, pose.fingers[f].bent) : 0, g = (i) => Math.max(1, S[i][2]); line(S[a], S[b], r[0] * w * (1 + 0.35 * u), r[1] * w * (1 + (f ? 0.12 : 0.4) * u) * g(b), J[a][2], J[b][2]); line(S[b], S[c], r[1] * w * g(b), r[2] * w * g(c), J[b][2], J[c][2]); line(S[c], end(S[c], S[d], (T.tips[f] * w - r[3] * w + (2 + 13 * u) * k) * short(f, 2)), r[2] * w * g(c), r[3] * w * g(d), J[c][2], J[d][2]); }
  const w = k * wide[4]; line(S[1], S[2], 58 * flat, 42 * w, J[1][2], J[2][2]); line(S[2], S[3], 42 * w, 32 * w, J[2][2], J[3][2]); line(S[3], end(S[3], S[4], (T.tips[4] - 24) * w * short(4, 2)), 32 * w, 28 * w, J[3][2], J[4][2]);
  for (const [a, b, c, d, r, s] of PALM) { const p = at(a, b), q = at(c, d); line(p, q, r * flat, s * flat, p[2], q[2]); }
  const e = at(X0, Y0), g = pose.P ? [fit.arm.x, fit.arm.y] : seen(...pa.o), D = pose.armD; line(g, [g[0] + D[0] * 150 * k, g[1] + D[1] * 150 * k], 95 * k * (pose.P ? armWide(0) : 1), 104 * k * pose.armK, e[2], e[2]);
  for (let f = 0; f < 3; f++) { const [a, b] = FING[f], [c, d] = FING[f + 1], p = way(S[a], S[b], 0.27), q = way(S[c], S[d], 0.32), z = (J[a][2] + J[c][2]) / 2; line(way(S[a], S[c], 0.5), way(p, q, 0.5), 26 * flat, Math.max(3 * k, Math.min(far(p, q) * 0.5 - 19 * k, 20 * k)), z, z); }       // the skin between two fingers
  if (over) { const P = pose.P, z = pa.o[2] + pa.B[2] * 2; for (let f = 0; f < 5; f++) { const q = FING[f], w = k * wide[f] * (f ? 1.12 : 1.3), r = f < 4 ? WIDE[f] : [42, 40, 32, 29]; for (let i = f < 4 ? 0 : 1; i < 3; i++) line(P[q[i]], i < 2 ? P[q[i + 1]] : end(P[q[2]], P[q[3]], 16 * k), r[i] * w, r[i + 1] * w, z, z); } }       // the player's own fist, while the robot's fingers are around something bigger
  // the tracker puts the forefinger of a fist seen from inside too far in: a pad on its outer side
  if (pose.P && pose.front > 0) { const u = over ? 1 : Math.min(1, pose.fingers[0].bent), P = over ? pose.P : S, l = Math.hypot(pa.A[0], pa.A[1]) || 1, o = (p, t) => [p[0] + (pa.A[0] / l) * t * pa.K, p[1] - (pa.A[1] / l) * t * pa.K], z = over ? pa.o[2] + pa.B[2] * 2 : J[6][2]; if (u > 0.5) line(o(P[6], 0.3), o(P[5], 0.16), 31 * k * u, 31 * k * u, z, z); }
  const box = [Math.max(0, x0), Math.max(0, y0), Math.min(stage.W, x1), Math.min(stage.H, y1)], many = n; if (box[2] <= box[0] || box[3] <= box[1]) return null;
  return { box, draw(view, deep) {
    const gl = stage.gl; none ||= gl.createVertexArray(); const u = rubberP.u; gl.useProgram(rubberP.p); gl.bindVertexArray(none); gl.uniform4f(u.view, ...view); gl.uniform2f(u.deep, ...deep); gl.uniform1f(u.far, lens.far); gl.uniform4f(u.box, ...box); gl.uniform4fv(u.L, lines); gl.uniform4fv(u.R, wides); gl.uniform1i(u.many, many); gl.uniform1f(u.al, alpha); const b = unit([pa.B[0], -pa.B[1], 0]);
    gl.uniform4f(u.grown, b[0], b[1], wear.grown > 0.999 ? 1e6 : b[0] * pa.o[0] + b[1] * pa.o[1] + k * (-260 + 960 * wear.grown), 4 * k); gl.uniform2f(u.melt, 9 * k, 30 * k); gl.uniform1f(u.px, 1 / stage.S); gl.uniform1f(u.thick, 24 * k); gl.uniform1f(u.lamp, bright); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } };
}
const times = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
/** Lays all parts on the hand. more: what they all get, e.g. a tint. */
export function parts(list, more = {}) {
  if (!m || !pose.on) return list; const C = COLOURS[wear.look], O = COLOURS[wear.old], shines = wear.hot > 0.01 ? { lamp: C.shine * wear.power, paint: 0.55 * wear.hot, paint2: 0.9 * wear.hot, rubber: 0.14 * wear.hot } : { lamp: C.shine * wear.power }, shone = { lamp: O.shine * wear.power }, dark = { lamp: 0 }, J = pose.J, pa = pose.palm, H = stage.H, h = unit(pa.A), al = unit(pa.B), N = times(pa.N, pa.K), a = pose.arm;
  const put = (part, o, X, Y, Z, id, unlit) => {
    const q = PLAN[id]; q.x = o[0]; q.y = o[1]; const u = clamp((wear.t - q.at) / WAY + 1, 0, 1); if (u <= 0) return; let x = o[0], y = o[1], z = o[2], c = C, l = shines;
    if (u < 1) { const w = 1 - u ** 2.3, v = [0, 1, 2].map((i) => (h[i] * q.from[0] + al[i] * q.from[1] + pa.N[i] * q.from[2]) * H * w); x += v[0]; y -= v[1]; z += v[2]; if (q.turn[3]) { const e = [0, 1, 2].map((i) => h[i] * q.turn[0] + al[i] * q.turn[1] + pa.N[i] * q.turn[2]), R = about(e[0], e[1], e[2], q.turn[3] * w); X = rotate(R, X); Y = rotate(R, Y); Z = rotate(R, Z); } }
    const v = (wear.turn - q.at * 0.42) / 0.3; if (v < 1) { if (v < 0.5) { c = O; l = shone; } if (v > 0) { const up = Math.sin(v * Math.PI) * pa.K * 0.34, e = unit(Z), t = ease(0, 1, v) * 6.283, co = Math.cos(t), si = Math.sin(t), lx = Math.hypot(...X), lz = Math.hypot(...Z), ux = times(X, 1 / lx), X1 = X, Z1 = Z; x += e[0] * up; y -= e[1] * up; z += e[2] * up; X = [0, 1, 2].map((i) => (ux[i] * co - e[i] * si) * lx); Z = [0, 1, 2].map((i) => (e[i] * co + ux[i] * si) * lz); if (id > 27) { X = X1; Z = Z1; } } }
    list.push({ m, part, x, y, z, size: 1, Q: [...X, ...Y, ...Z], dye: unlit ? c.off : c.dye, glow: unlit ? dark : l, ...more });
  };
  put("cuffA", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 0); put("cuffB", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 1); put("wrist", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 2);
  put("palm", pa.o, pa.A, pa.B, N, 3); put("back", pa.o, pa.A, pa.B, N, 4);
  for (let f = 0; f < 5; f++) {
    const F = pose.fingers[f], g = FING[f], names = f < 4 ? ["f1", "f2", "f3"] : ["t1", "f2", "f3"];
    for (let i = 0; i < 3; i++) { const Y = F.Y[i], Z = F.Z[i], X = cross(Y, Z), L = m.long[f === 4 && i === 0 ? 3 : i], r = F.r * (f === 4 && i ? 1.04 : 1) * (i === 2 ? 0.97 : 1), len = F.len[i] + (i === 2 ? T.tips[f] * pose.wide[f] * pose.k : 0); put(names[i], J[g[i]], times(X, r), times(Y, len / L), times(Z, r), 5 + f * 3 + i); }
  }
  // pistons from the back of the hand to every finger: the rod comes out when the finger bends
  for (let f = 0; f < 4; f++) {
    const F = pose.fingers[f], [x, y] = m.feet[f], a = [0, 1, 2].map((i) => pa.o[i] + (pa.A[i] * x + pa.B[i] * y + N[i] * 0.8) * (i === 1 ? -1 : 1)), g = J[FING[f][0]], L = (F.len[0] / m.long[0]) * 1.8, b = [0, 1, 2].map((i) => g[i] + (F.Y[0][i] * L + F.Z[0][i] * F.r * 1.62) * (i === 1 ? -1 : 1)), v = [b[0] - a[0], a[1] - b[1], b[2] - a[2]], l = Math.hypot(...v) || 1, Y = v.map((c) => c / l), X = unit(cross(Y, pa.N)), Z = cross(X, Y), w = pa.K * 0.92, H = Math.min(l * 0.86, pa.K * (1.5 - y * 0.12));
    put("nali", a, times(X, w), times(Y, H), times(Z, w), 20 + f); put("dandi", b, times(X, w), times(Y, H), times(Z, w), 24 + f);
  }
  if (pa.A[0] * way < -0.4 * Math.hypot(...pa.A)) way = -way;
  for (let i = 0; i < 5; i++) { const x = -0.32 + 0.16 * i, y = 0.92, z = 0.935; put("led", [0, 1, 2].map((c) => pa.o[c] + (pa.A[c] * x + pa.B[c] * y + N[c] * z) * (c === 1 ? -1 : 1)), pa.A, pa.B, N, 28 + i, !lit(i)); }
  return list;
}
/** The light around the lamps that look at the viewer. Call it after models(). */
export function gleam(alpha = 1) {
  if (!m || !pose.on || wear.t < DRESSED - 0.3) return; const C = COLOURS[wear.look], a = alpha * Math.min(1, wear.power) * 0.5, K = pose.palm.K, pa = pose.palm, on = (p, r, f, s = 1) => { if (f < 0.15) return; const q = seen(...p); glow(q[0], q[1], r * q[2], C.lamp, a * f * s); };
  if (a < 0.02) return; for (let f = 0; f < 5; f++) { const F = pose.fingers[f], g = FING[f]; for (let i = f === 4 ? 1 : 0; i < 2; i++) { const j = pose.J[g[i]], u = i ? 0.53 : 0.55, up = F.r * 1.45, Y = F.Y[i], Z = F.Z[i], L = F.len[i] * u; on([j[0] + Y[0] * L + Z[0] * up, j[1] - Y[1] * L - Z[1] * up, j[2] + Y[2] * L + Z[2] * up], F.r * (i ? 1.5 : 2.3), Z[2] * Math.min(1, F.len[i] / (long(g[i], g[i + 1]) * pose.k))); } }
  for (let i = 0; i < 5; i++) { if (!lit(i)) continue; const x = -0.32 + 0.16 * i; on([0, 1, 2].map((c) => pa.o[c] + (pa.A[c] * x + pa.B[c] * 0.92 + pa.N[c] * K * 0.96) * (c === 1 ? -1 : 1)), K * 0.24, pa.N[2], 1.5); }
}
export const gloveDebug = () => ({ look: wear.look, lamps: wear.lamps, t: +wear.t.toFixed(2), on: pose.on, closed: +pose.closed.toFixed(2), front: +pose.front.toFixed(2), lean: pose.fingers.map((f) => f.lean.map((v) => +v.toFixed(2))), bent: pose.fingers.map((f) => +f.bent.toFixed(2)) });

// The robot's hand that the player wears. Every bone of the real hand gets a part of its own (tools/jodo/dastana.py), stretched to the length and the
// width of that bone. Where the bones lie on the screen is measured (engine/outline.js), how far they lean towards the viewer comes from the length they
// are seen with and from the tracker. So the parts follow the real fingers, also into a fist.
import { stage } from "../engine/gl.js";
import { loadModel, dropModel, closeModels, lens, rotate, about } from "../engine/model.js";
import { fit, armWide } from "../engine/outline.js";
import { view } from "../core.js";
import { FING, nailOf, sub, cross, dot, unit, mix, clamp, ease } from "./nakhun.js";

const HALF = [27, 26, 24.4, 21.6, 27.5], ROOT = [0, 5, 9, 13, 17], UNIT = 100, X0 = 490, Y0 = 650;       // half the width of the fingers on the template; the palm's own measure: hundreds of the template's units, from the wrist
let T = null, m = null, alive = false, inv = null, calm = 1;
/** Where everything lies now. J: the joints in space [x, y down, z to the viewer]. palm: its axes to the thumb, to the fingers and out of the back of the hand. */
export const pose = { on: false, J: Array.from({ length: 21 }, () => [0, 0, 0]), palm: { o: [0, 0, 0], A: [1, 0, 0], B: [0, 1, 0], N: [0, 0, 1], K: 1 }, arm: { o: [0, 0, 0], Y: [0, 1, 0], N: [0, 0, 1], X: [1, 0, 0], k: 1 }, fingers: FING.map(() => ({ lean: [0, 0, 0], Y: [[0, 1, 0], [0, 1, 0], [0, 1, 0]], Z: [[0, 0, 1], [0, 0, 1], [0, 0, 1]], len: [1, 1, 1], r: 1, bent: 0 })), closed: 0, front: 0 };
export async function openGlove(template) {
  T = template; alive = true; pose.on = false; const q = await loadModel("dastana"); if (!alive) return dropModel(q); m = q;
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
  const r = pose.arm, g = fit.arm, tilt = clamp(pa.B[2] / (Math.hypot(...pa.B) || 1), -0.8, 0.8) * 0.6, co = Math.sqrt(1 - tilt * tilt); r.Y = [-g.dx * co, g.dy * co, tilt]; r.o = back(g.x, g.y, pa.o[2] + pa.B[2] * 0.1); r.N = unit(mix(N, 1, r.Y, -dot(N, r.Y))); r.X = cross(r.Y, r.N); r.k = K * clamp(armWide(110), 0.8, 1.25); r.K = K; pose.on = true;
}
const times = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
/** Lays all parts on the hand. each(name, part number) may change one before it is drawn. */
export function parts(list, more = {}) {
  if (!m || !pose.on) return list; const J = pose.J, pa = pose.palm, put = (part, o, X, Y, Z, id, extra) => list.push({ m, part, x: o[0], y: o[1], z: o[2], size: 1, Q: [...X, ...Y, ...Z], id, ...more, ...extra }), N = times(pa.N, pa.K), a = pose.arm;
  put("cuffA", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 0); put("cuffB", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 1); put("wrist", a.o, times(a.X, a.k), times(a.Y, a.K), times(a.N, a.k), 2);
  put("palm", pa.o, pa.A, pa.B, N, 3); put("back", pa.o, pa.A, pa.B, N, 4);
  for (let f = 0; f < 5; f++) {
    const F = pose.fingers[f], g = FING[f], names = f < 4 ? ["f1", "f2", "f3"] : ["t1", "f2", "f3"];
    for (let i = 0; i < 3; i++) { const Y = F.Y[i], Z = F.Z[i], X = cross(Y, Z), L = m.long[f === 4 && i === 0 ? 3 : i], r = F.r * (f === 4 && i ? 1.04 : 1) * (i === 2 ? 0.97 : 1), len = F.len[i] + (i === 2 ? T.tips[f] * fit.wide[f] * fit.k : 0); put(names[i], J[g[i]], times(X, r), times(Y, len / L), times(Z, r), 5 + f * 3 + i); }
  }
  return list;
}
export const gloveDebug = () => ({ on: pose.on, closed: +pose.closed.toFixed(2), front: +pose.front.toFixed(2), lean: pose.fingers.map((f) => f.lean.map((v) => +v.toFixed(2))), bent: pose.fingers.map((f) => +f.bent.toFixed(2)) });

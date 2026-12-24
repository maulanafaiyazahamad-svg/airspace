// Rings on the player's own fingers: real models (tools/jodo/anguthi.py) that sit around the lowest bone of a finger. An unseen finger inside every
// ring hides its far side and carries its shadow. A new set slides on over the fingertips, the old one slides off. Two of them live: a butterfly
// that opens its wings and flies a round when the hand shakes, and a snake that crawls once around the finger.
import { stage, draw, region, paint } from "../engine/gl.js";
import { loadModel, dropModel, closeModels, models, seen as onScreen, rotate, after, about, between } from "../engine/model.js";
import { fit } from "../engine/outline.js";
import { view, buzz } from "../core.js";
import { FING, nailOf, sub, cross, dot, unit, mix, clamp, ease } from "./nakhun.js";
import * as sfx from "../engine/sfx.js";

/* ---------- the sets: which ring sits on which finger (0 first finger ... 3 little finger, 4 thumb) ---------- */
// at: moved along the finger, in finger radii. big: next to the finger. live: what moves by itself. stars: where stones flash, [x, y, z, how far around]
const RED = { paint: 0xc20f2e, paint2: 0x0a7a43 }, LEAF = { paint2: 0x3aa84a }, BLUE = { paint: 0x1f62ff, paint2: 0x36dbe6, black: 0x05060f };
const big = (z, r) => [[0, 0, z, r]], halo = (z, r) => [[0, 0, z, r], [0, 0, z, r * 1.25]], hoop = [[0, 0, 0, 0]];
export const SETS = [
  { file: "angu_heera", on: [[0, "boond", { stars: big(1.4, 0.2) }], [1, "ete", { stars: hoop }], [2, "sol", { stars: big(1.8, 0.62), at: 0.06 }], [3, "ete", { stars: hoop }]] },
  { file: "angu_dulhan", dye: RED, on: [[0, "kun", {}], [1, "phool", { stars: big(1.4, 0.8) }], [2, "kun", {}], [3, "moti", {}], [4, "aarsi", {}]] },
  { file: "angu_titli", dye: LEAF, on: [[0, "bel", {}], [1, "titli", { live: "titli", dye: BLUE }], [2, "boond", { stars: big(1.4, 0.2) }], [3, "gul", { big: 1.02 }]] },
  { file: "angu_ratan", on: [[0, "man", { stars: halo(1.6, 0.5) }], [1, "pan", { stars: halo(1.6, 0.5) }], [2, "nee", { stars: halo(1.6, 0.5) }]] },
  { file: "angu_saanp", dye: { lamp: 0x07b35a }, on: [[0, "dori", {}], [1, "saanp", { live: "saanp", at: 0.16 }], [2, "boond", { stars: big(1.4, 0.2) }], [3, "dori", {}]] },
  { file: "angu_mard", dye: { paint: 0x1fb0ab }, on: [[0, "feroza", {}], [1, "kada", {}], [2, "sang", {}], [3, "aqeeq", {}]] },
  { file: "angu_rani", dye: { paint: 0xb80a2a }, on: [[0, "ete", { stars: hoop }], [1, "taj", { stars: [[0, 0.32, 1.3, 0.4], [0, 0, 1.15, 0.2]] }], [2, "dil", { stars: big(1.25, 0.6) }], [3, "moti", {}]] },
];
const HOME = [0.68, 0.68, 0.68, 0.7, 1.62];            // where a ring rests: number of the bone, and how far along it

/* ---------- how every finger lies in space ---------- */
let T = null, list = [], alive = false, busy = 0, clock = 0, first = true;
const fingers = FING.map(() => ({ on: false, Q: [null, null, null], l: [1, 1, 1], away: 0, fold: 0 }));
/** A turning from three directions at right angles: where the model's x, y and z point. */
function fromAxes(X, Y, Z) {
  const t = X[0] + Y[1] + Z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
  else if (X[0] > Y[1] && X[0] > Z[2]) { const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
  else if (Y[1] > Z[2]) { const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
  else { const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; } return q;
}
/** What was measured on the template at the place v of a finger (bone and how far along it): [how far its middle lies beside the bone, half its width] */
function measured(f, v) {
  const rows = T.scans[f], g = FING[f], pos = (r) => g.indexOf(r[0]) + r[2]; let a = rows[0]; for (const b of rows) { const p = pos(b); if (v <= p) { const q = pos(a), u = b === a ? 0 : clamp((v - q) / (p - q || 1), 0, 1), o = (r) => (r[4] - r[3]) / 2, w = (r) => (r[4] + r[3]) / 2, A = f === 4 && a === rows[0] ? rows[1] : a; return [o(A) * (1 - u) + o(b) * u, w(A) * (1 - u) + w(b) * u]; } a = b; }
  return [(a[4] - a[3]) / 2, (a[4] + a[3]) / 2];
}
/** How wide a finger is. All fingers of a hand are thick or thin together, so one that differs much from the others was measured wrong. */
function wide(f) { const a = [...fit.wide].sort((x, y) => x - y)[2]; return clamp(fit.wide[f], a * 0.93, a * 1.07); }
/** The place v on finger f on the screen: middle of the finger and half its width. */
function placeOn(f, v, o) {
  const P = fit.pts, g = FING[f], i = Math.min(2, Math.floor(v)), t = v - i, a = P[g[i]], b = P[g[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, [off, half] = measured(f, v), w = wide(f) * fit.k;
  o.x = a[0] + dx * t - (fit.m * dy * off * w) / l; o.y = a[1] + dy * t + (fit.m * dx * off * w) / l; o.r = half * w; o.len = l; return o;
}
function lie(hand, dt) {
  const P = fit.pts, s = hand.right ? 1 : -1, mx = view.facing === "user" ? -1 : 1, W = hand.world || P.map((q) => [mx * q[0], q[1], 0]), h = unit(sub(W[5], W[17])), l0 = unit(sub(W[9], W[0])), al = unit(mix(l0, 1, h, -dot(l0, h))), back = cross(h, al).map((v) => v * -s), palm = back[2] > 0.15;
  for (let f = 0; f < 5; f++) {
    const F = fingers[f], g = FING[f], tip = unit(sub(W[g[3]], W[g[2]])), k = first || !F.on ? 1 : 1 - Math.exp(-dt / 0.055);
    for (let i = 0; i < 3; i++) {
      const p = g[i], q = g[i + 1], ax = unit(sub(W[q], W[p])), n0 = nailOf(f, f === 4 ? tip : ax, h, al, back, s), no = unit(mix(n0, 1, ax, -dot(n0, ax))), dx = P[q][0] - P[p][0], dy = P[q][1] - P[p][1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      // the tracker sees flat fingers bent and turned: a bone that looks as long as it is doesn't lean, and small turns only count a little
      const long = l / Math.hypot(T.p[q][0] - T.p[p][0], T.p[q][1] - T.p[p][1]) / fit.k, most = Math.acos(Math.min(1, long * 0.97)) + 0.1, sp0 = -ax[2], lean = Math.sign(sp0) * Math.min(Math.abs(Math.asin(clamp(sp0, -1, 1))), most), sp = Math.sin(lean), cp = Math.max(0.05, Math.cos(lean));
      const wx = mx * ax[0], wy = ax[1], wl = Math.hypot(wx, wy) || 1, co = (wx * ux + wy * uy) / wl, si = (wx * uy - wy * ux) / wl, nx = mx * no[0] * co - no[1] * si, ny = mx * no[0] * si + no[1] * co, nz = -no[2], sp1 = clamp(sp0, -0.998, 0.998), cp1 = Math.sqrt(1 - sp1 * sp1);
      let rho = Math.atan2(-uy * nx + ux * ny, -sp1 * (ux * nx + uy * ny) + cp1 * nz); if (f < 4) { const z = Math.abs(rho) > 1.571 ? Math.sign(rho) * Math.PI : 0, e = rho - z; rho = z + e * ease(0.05, 0.9, Math.abs(e)); }
      const c = Math.cos(rho), d = Math.sin(rho), Y = [ux * cp, -uy * cp, sp], Z = [-uy * d - sp * ux * c, -(ux * d - sp * uy * c), cp * c], Q = fromAxes(cross(Y, Z), Y, Z); F.Q[i] = F.Q[i] && F.on ? between(F.Q[i], Q, k) : Q; F.l[i] = long; if (i === (f === 4 ? 1 : 0)) F.away = -sp;
    }
    // folded over the palm: the ring lies behind the rest of the finger, wherever that is seen over it. The thumb hides it as well
    let over = f < 4 && palm ? ease(0.35, -0.1, fit.face[3 + f * 3]) : 0; if (f < 4 && palm) { const o = placeOn(f, HOME[f], {}); for (const [a, b, from] of [[2, 3, 0], [3, 4, 0], [g[1], g[2], 0.5], [g[2], g[3], 0]]) { const A = P[a], B = P[b], x = B[0] - A[0], y = B[1] - A[1], t = clamp(((o.x - A[0]) * x + (o.y - A[1]) * y) / (x * x + y * y || 1), from, 1); if (Math.hypot(o.x - A[0] - x * t, o.y - A[1] - y * t) < o.r * (a < 5 ? 1.5 : 0.9)) over = 1; } }
    // a finger that points away from the viewer has its ring behind the knuckle. It is asked before anything is smoothed, or the rings would stand on a closed fist for a moment
    F.far = F.away > (F.far ? 0.68 : 0.78); if (F.far) over = 1;
    F.fold += (over - F.fold) * (F.on ? Math.min(1, dt * (over > F.fold ? 45 : 14)) : 1); F.on = true;
  }
  first = false;
}
/** Where a ring is at the place v, and how it is turned there. Between two bones it turns from one to the other. */
function ringAt(f, v, o) {
  const F = fingers[f], i = Math.min(2, Math.floor(v)), t = v - i; placeOn(f, v, o); o.Q = t > 0.75 && i < 2 ? between(F.Q[i], F.Q[i + 1], (t - 0.75) * 2) : t < 0.25 && i > 0 ? between(F.Q[i - 1], F.Q[i], 0.5 + t * 2) : F.Q[i]; return o;
}

/* ---------- putting on and taking off ---------- */
export function openRings(template) { T = template; alive = true; list = []; first = true; fingers.forEach((f) => (f.on = false)); }
export function closeRings() { alive = false; busy++; for (const m of new Set(list.map((r) => r.m))) dropModel(m); list = []; closeModels(); }
export async function wearRings(n, later = 0) {
  const turn = ++busy, s = SETS[n % SETS.length], m = await loadModel(s.file); if (!alive || turn !== busy) return dropModel(m);
  let out = 0; for (const r of list) if (!r.off) r.off = 1 + out++ * 0.06; const wait = later + (out ? 0.22 : 0.1);
  s.on.forEach(([f, part, o], i) => list.push({ set: n, f, part, m, dye: o.dye || s.dye, at: o.at || 0, big: o.big || 1, live: o.live, stars: o.stars, t: -wait - i * 0.13, off: 0, rung: false, seed: i * 1.7 + n, life: null }));
}
export const LAND = 0.62;                             // seconds a ring takes to slide on
const HIDDEN = { x: 0, y: 0, r: 1, Q: null }, spot = { x: 0, y: 0, r: 1, Q: null }, stars = [];
/** Draws all rings. hand = the hand as in mirror.js */
export function drawRings(hand, now, dt) {
  if (!list.length || !fit.k) return; clock += dt; if (hand.on) lie(hand, dt); const l = Math.min(1, 0.1 + 0.9 * fit.lamp), tint = l < 0.985 ? [0, 0, 0, 1 - l * l] : null, things = [], speed = Math.hypot(hand.vx || 0, hand.vy || 0) / fit.k; stars.length = 0;
  for (const r of list) {
    if (hand.on) { r.t += dt; if (r.off) r.off += dt * 3.2; } const F = fingers[r.f], home = HOME[r.f]; if (!F.on || r.t < 0) continue;
    const u = Math.min(1, r.t / LAND), z = (1 - u) ** 3, gone = Math.max(0, r.off - 1), v = home + (3.95 - home) * z + gone * gone * 3.4; if (v > 4.05 || F.fold > 0.5) { if (r.life) r.life.lost = true; continue; }
    ringAt(r.f, home, HIDDEN); const size = HIDDEN.r * 1.01 * r.big; ringAt(r.f, v, spot); const Q = spot.Q, up = rotate(Q, [0, 1, 0]), k = r.at * size * (1 - z), x = spot.x + up[0] * k, y = spot.y - up[1] * k, zz = up[2] * k, o = { x, y, z: zz, size, Q }; r.now = [x, y, size, v];
    if (u >= 1 && !r.rung) { r.rung = true; if (hand.on) { sfx.ting?.(r.f); buzz(6); } }
    const skin = v < 3.2 && { m: r.m, part: "f_" + r.part, x, y, z: zz, size: spot.r, Q, skin: true }; if (skin) things.push(skin);
    if (r.live === "saanp") snake(r, o, things, tint, dt, skin); else { things.push({ m: r.m, part: r.part, ...o, dye: r.dye, tint }); if (r.m.parts[r.part + "_g"]) things.push({ m: r.m, part: r.part + "_g", ...o, tint }); if (r.live === "titli") butterfly(r, o, things, tint, dt, speed); }
    if (r.stars && u >= 1) flash(r, o);
  }
  models(things, now, { alpha: hand.a ?? 1 });
  for (const [x, y, s, a, w] of stars) draw(star(), x, y, s * 2, s * 2, w, a * (hand.a ?? 1) * l, 0xfffdf6, 1);
  const kept = list.filter((r) => r.off < 2.05); if (kept.length < list.length) { const old = list; list = kept; for (const m of new Set(old.map((r) => r.m))) if (!list.some((r) => r.m === m)) dropModel(m); }
}

/* ---------- a stone flashes when one of its sides throws a lamp to the viewer ---------- */
const LAMPS = Array.from({ length: 34 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 34, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; }).filter((d) => d[2] > -0.2);
let flashOf = null; const star = () => (flashOf?.t ? flashOf : (flashOf = region(paint(96, 96, (c) => { const d = c.createImageData(96, 96); for (let i = 0; i < 9216; i++) { const x = Math.abs((i % 96) - 47.5) / 47.5, y = Math.abs(((i / 96) | 0) - 47.5) / 47.5, edge = Math.max(0, 1 - Math.max(x, y)), a = (Math.exp(-x / 0.022 - y / 0.26) + Math.exp(-y / 0.022 - x / 0.26) + 0.9 * Math.exp(-(x * x + y * y) / 0.006) + 0.16 * Math.exp(-Math.hypot(x, y) / 0.16)) * Math.min(1, edge * 4); d.data.set([255, 255, 255, Math.min(255, a * 255)], i * 4); } c.putImageData(d, 0, 0); }), { mip: true })));
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function flash(r, o) {
  for (let j = 0; j < 9; j++) {
    const s = r.stars[j % r.stars.length], a = rnd(j + r.seed * 9) * 6.283, d = s[3] ? s[3] * Math.sqrt(rnd(j * 3 + r.seed)) : 1.1, p = s[3] ? [s[0] + d * Math.cos(a), s[1] + d * Math.sin(a), s[2]] : [d * Math.sin(a), 0, d * Math.cos(a)], b = rnd(j * 7 + 2) * 6.283, e = 0.1 + 0.42 * rnd(j * 5 + 1), n0 = s[3] ? [Math.cos(b) * e, Math.sin(b) * e, 1] : [Math.sin(a) + Math.cos(b) * e * 0.5, Math.sin(b) * e, Math.cos(a)];
    const n = unit(rotate(o.Q, n0)); if (n[2] < 0.3) continue; const m = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1]; let w = 0; for (const L of LAMPS) w = Math.max(w, dot(L, m)); w = ease(0.9925, 0.9995, w); if (w < 0.05) continue;
    const q = rotate(o.Q, p), c = onScreen(o.x + q[0] * o.size, o.y - q[1] * o.size, o.z + q[2] * o.size); stars.push([c[0], c[1], o.size * (0.75 + 0.8 * rnd(j + 4)) * (0.6 + 0.4 * w), w, 0.2 * (rnd(j + 9) - 0.5)]);
  }
}

/* ---------- the butterfly ---------- */
const WING = 1.22, SEAT = [0, 0.02, 1.36], ROUND = 3.6;
function butterfly(r, o, things, tint, dt, speed) {
  const b = (r.life ||= { t: 0, fly: 0, next: 4.5, ax: o.x, ay: o.y, hx: 0, hy: 1, open: 0.6, turn: 1, Q: null }); b.t += dt; if (b.lost) { b.lost = false; b.fly = 0; b.ax = o.x; b.ay = o.y; }
  const g = rotate(o.Q, SEAT), sx = o.x + g[0] * o.size, sy = o.y - g[1] * o.size, sz = o.z + g[2] * o.size, size = o.size * WING; b.next -= dt; if (!b.fly && r.t > 1.5 && (b.next < 0 || speed > 1500)) { b.fly = 1e-3; b.turn = Math.random() < 0.5 ? 1 : -1; b.ax = sx; b.ay = sy; }
  let x = sx, y = sy, z = sz, Q = o.Q, a;
  if (b.fly) {                                        // a round through the air: out, about, and back to the hand
    b.fly = Math.min(1, b.fly + dt / ROUND); const p = ease(0, 1, b.fly) * 0.6 + b.fly * 0.4, near = Math.max(ease(0.16, 0, b.fly), ease(0.72, 1, b.fly)), f = 1 - Math.exp(-dt / (0.42 - 0.38 * near)); b.ax += (sx - b.ax) * f; b.ay += (sy - b.ay) * f;
    const R = Math.min(o.size * 8.5, stage.W * 0.34), at = (p) => { const c = p * 6.2832, e = Math.sin(p * Math.PI); return [b.turn * R * Math.sin(c) * (0.9 + 0.25 * Math.sin(c * 2)), -R * 0.95 * (1 - Math.cos(c)) * 0.72 + R * 0.05 * Math.sin(p * 40) * e, R * 0.75 * e]; }, q = at(p), q2 = at(Math.min(1, p + 0.012)), hx = q2[0] - q[0], hy = -(q2[1] - q[1]), hl = Math.hypot(hx, hy);
    x = b.ax + q[0]; y = b.ay + q[1]; z = sz + q[2]; if (hl > 0.05) { b.hx += (hx / hl - b.hx) * Math.min(1, dt * 9); b.hy += (hy / hl - b.hy) * Math.min(1, dt * 9); }
    const Y = unit([b.hx, b.hy, 0.12]), Z0 = unit([-0.25 * b.hx, 0.55, 0.8]), Z = unit(mix(Z0, 1, Y, -dot(Z0, Y))), F = fromAxes(cross(Y, Z), Y, Z), w = ease(0, 0.1, b.fly) * (1 - ease(0.88, 1, b.fly)); Q = between(o.Q, F, w); a = 0.62 + 0.72 * Math.sin(b.t * 46);
    if (b.fly >= 1) { b.fly = 0; b.next = 7 + Math.random() * 5; }
  } else a = 0.3 + 0.2 * Math.sin(b.t * 1.3) + 0.45 * Math.max(0, Math.sin(b.t * 0.47 + 1) - 0.86) * 7 * (0.5 + 0.5 * Math.sin(b.t * 21));
  b.open += (a - b.open) * Math.min(1, dt * 38); b.at = [x, y]; const c = { m: r.m, x, y, z, size, dye: r.dye, tint, casts: !b.fly };
  things.push({ ...c, part: "tan", Q }, { ...c, part: "pankhR", Q: after(Q, about(0, 1, 0, -b.open)) }, { ...c, part: "pankhL", Q: after(Q, about(0, 1, 0, b.open)) });
}

/* ---------- the snake: turned and moved along like a screw, its body follows its own path around the finger ---------- */
function snake(r, o, things, tint, dt, skin) {
  const s = (r.life ||= { t: 0, way: 0, to: 0, from: 0, p: 1, wait: 3.2, lick: 0, next: 1.6 }), P = r.m.points, pitch = P.pitch[0]; s.t += dt;
  if (s.p < 1) { s.p = Math.min(1, s.p + dt / (s.to ? 3.1 : 3.6)); const e = s.p; s.way = s.from + (s.to - s.from) * (e * e * (3 - 2 * e)); if (s.p >= 1) s.wait = 3.5 + Math.random() * 3; } else if (r.t > LAND + 0.6 && (s.wait -= dt) < 0) { s.from = s.way; s.to = s.to ? 0 : 1; s.p = 0; }
  if ((s.next -= dt) < 0) { s.lick = 0.42; s.next = 1.8 + Math.random() * 3; } s.lick = Math.max(0, s.lick - dt);
  const move = (s.way - 0.5) * pitch, Q = after(o.Q, about(0, 1, 0, s.way * 6.2832)), put = (v, part, q, k = 1) => { const g = rotate(Q, [v[0], v[1] + move, v[2]]); things.push({ m: r.m, part, x: o.x + g[0] * o.size, y: o.y - g[1] * o.size, z: o.z + g[2] * o.size, size: o.size * k, Q: q, dye: r.dye, tint }); };
  put([0, 0, 0], "saanp", Q); if (skin) { const b = things[things.length - 1]; Object.assign(skin, { x: b.x, y: b.y, z: b.z, Q }); }          // the dark places on the finger belong to the coils and go with them
  const d = P.rukh, e = P.sar, z0 = unit([e[0], 0, e[2]]), Z = unit(mix(z0, 1, d, -dot(z0, d))), H = fromAxes(cross(d, Z), d, Z), look = after(H, after(about(0, 0, 1, 0.34 * Math.sin(s.t * 0.9) + 0.12 * Math.sin(s.t * 2.3)), about(1, 0, 0, 0.1 + 0.09 * Math.sin(s.t * 1.4)))), q = after(Q, look);
  put(e, "fan", q); if (s.lick > 0) put(e, "jeebh", after(q, about(1, 0, 0, 0.2 * Math.sin(s.t * 60))));
}

/** On a drawn hand seen from the back, like nailsOn. */
export function ringsOn(h, now, dt, a = 1) { h.pts.forEach((p, i) => { fit.pts[i][0] = p[0]; fit.pts[i][1] = p[1]; }); fit.k = h.k; fit.m = -1; fit.wide.fill(1); fit.face.fill(-1); fit.lamp = 1; const same = view.facing !== "user"; drawRings({ on: true, a, right: same, world: same ? h.world : h.world.map(([x, y, z]) => [-x, y, z]), vx: 0, vy: 0 }, now, dt); }
/** For the pictures of the home screen: rings of several sets, [[set, its number in the set, finger], ...], and a butterfly in the air. */
export async function mixRings(l) { list = []; for (const [n, i, f] of l) { const s = SETS[n], [, part, o] = s.on[i], m = list.find((r) => r.file === s.file)?.m || (await loadModel(s.file)); list.push({ file: s.file, f, part, m, dye: o.dye || s.dye, at: o.at || 0, big: o.big || 1, live: o.live, stars: o.stars, t: 9, off: 0, rung: true, seed: i * 1.7 + n, life: null }); } }
/** For the tests: jump to a moment, make the butterfly fly, move the snake. */
export const ringTime = (t) => { for (const r of list) if (!r.off) { r.t = t; r.rung = true; } };
export const wake = (o) => { for (const r of list) if (r.life) Object.assign(r.life, o); };
export const rings = () => ({ set: list.find((r) => !r.off)?.set ?? -1, n: list.filter((r) => !r.off).length, all: list.length, parts: list.map((r) => r.part), places: list.map((r) => r.now && [r.f, ...r.now.map((v) => +v.toFixed(1))]), hidden: fingers.map((f) => +f.fold.toFixed(2)), lean: fingers.map((f) => f.Q[0] && rotate(f.Q[0], [0, 1, 0]).map((v) => +v.toFixed(2))), up: fingers.map((f) => f.Q[0] && rotate(f.Q[0], [0, 0, 1]).map((v) => +v.toFixed(2))), fly: list.find((r) => r.live === "titli")?.life?.fly || 0, way: list.find((r) => r.live === "saanp")?.life?.way || 0 });

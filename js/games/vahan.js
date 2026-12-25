// What is built in Jodo, and what it does once it is finished: the car drives after the finger, the rocket takes off and
// its capsule comes home, the helicopter flies after the hand.
//
// S = what the game lends to a finished thing: { m: model, K: the entry below, A: where and how it hovers, dye, W, H, U, bye: it is time to leave }.
import { stage, draw, quad, strip, glow, pic, paint, region, drop } from "../engine/gl.js";
import { about, after, rotate, facing, seen, lens } from "../engine/model.js";
import { ptr } from "../engine/pointer.js";
import { quality } from "../engine/quality.js";
import { puff } from "../engine/smoke.js";
import { burst } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { say } from "../engine/voice.js";
import { buzz } from "../core.js";

const PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), wrap = (a) => a - Math.round(a / (2 * PI)) * 2 * PI, go = (dt, k) => 1 - Math.exp(-dt * k);

/* ---------- the things ----------
 * size: pixels per metre on a normal phone; mid: its middle; cy: how high it hovers; yaw, tip: from where we look at it; given: what is there from the start
 * places: [part, place [x, y, z, turn], from where it can be seen, spoken name, more parts that belong to it]; order: in which the pieces come */
const R1 = 2.5, L1 = 2 * PI - 2.5, W4 = [[0.8, 1.18, 0.47, 0], [-0.8, 1.18, 0.47, PI], [0.8, -1.18, 0.47, 0], [-0.8, -1.18, 0.47, PI]], Z = [0, 0, 0, 0];
export const THINGS = {
  gaadi: {
    size: 88, mid: [0, -0.1, 0.98], cy: 0.375, yaw: R1, tip: 0.24, given: ["base"], ready: "j_gaadi", next: "j_ab_gaadi", dyes: [{ paint: 0xb81414, paint2: 0x17181b }, { paint: 0x0a4fb0, paint2: 0xe4e2da }, { paint: 0xf0a000, paint2: 0x17181b }, { paint: 0x1f6a48, paint2: 0xd9cbb0 }, { paint: 0xe05a10, paint2: 0xe9e7e0 }],
    places: [["body", Z, null, "j_body"], ["front", Z, null, "j_bonnet"], ["roof", Z, null, "j_chhat"], ["wheel", W4[0], L1, "j_pahiya"], ["wheel", W4[1], R1, "j_pahiya"], ["wheel", W4[2], L1, "j_pahiya"], ["wheel", W4[3], R1, "j_pahiya"], ["spare", [0, -2.03, 1.0, -PI / 2], 5.62, "j_stepney"]], shape: { spare: "wheel" },
    order: ["wheel", "body", "wheel", "front", "roof", "wheel", "wheel", "spare"],
  },
  rocket: {
    size: 84, mid: [0, 0, 2.62], cy: 0.385, yaw: 0.42, tip: 0.13, given: ["pad", "engine"], ready: "j_rocket", next: "j_ab_rocket", dyes: [{ paint: 0xe8590c, paint2: 0x0c7a35 }, { paint: 0x1553b8, paint2: 0xd8a01a }, { paint: 0xc01522, paint2: 0x1b1c20 }],
    places: [["tank1", Z, null, "j_tanki"], ["tank2", Z, null, "j_tanki2"], ["nose", Z, null, "j_capsule", ["tower"]], ["booster", [0.8, 0, 0, 0], null, "j_booster"], ["booster", [-0.8, 0, 0, PI], null, "j_booster"], ...[0, 1, 2, 3].map((k) => ["fin", [0, 0, 0, PI / 4 + (k * PI) / 2], [0.42 + PI, 0.42 + PI, 0.42, 0.42][k], "j_pankh"])],
    order: ["tank1", "fin", "booster", "tank2", "fin", "nose", "booster", "fin", "fin"],
  },
  heli: {
    size: 70, mid: [0, -0.75, 1.35], cy: 0.36, yaw: 2.55, tip: 0.2, given: ["base"], ready: "j_heli", next: "j_ab_heli", dyes: [{ paint: 0xc8102e, paint2: 0x111111 }, { paint: 0xf2a200, paint2: 0x111111 }, { paint: 0x0b62b8, paint2: 0x111111 }],
    places: [["shell", Z, null, "j_cabin"], ["tail", Z, null, "j_poonch"], ["engine", Z, null, "j_engine"], ["doorR", Z, L1, "j_darwaza"], ["doorL", Z, 2.55, "j_darwaza"], ["rotor", [0, -0.1, 2.6, 0], null, "j_pankha"], ["trotor", [0.2, -4.02, 2.02, 0], 3.9, "j_pankhi"]],
    order: ["shell", "doorL", "tail", "engine", "doorR", "rotor", "trotor"],
  },
};

/* ---------- the ground: metres right and towards the player, seen from a little above ---------- */
const ground = { x: 0, y: 0, tip: 0.24, size: 88, at(X, Y, Z) { const c = Math.cos(this.tip), s = Math.sin(this.tip); return [this.x + X * this.size, this.y - (Y * c - Z * s) * this.size, (Y * s + Z * c) * this.size]; },
  see(X, Y, Z) { return seen(...this.at(X, Y, Z)); },
  /** which place on the ground lies under this point of the screen */
  under(sx, sy) { const D = lens.far, c = Math.cos(this.tip), s = Math.sin(this.tip), ex = stage.W / 2, ey = stage.H / 2, dx = sx - ex, dy = sy - ey, dn = -dy * c - D * s, t = (-(this.y - ey) * c - D * s) / dn; if (dn >= -1 || t <= 0) return [dx * 0.02, -40]; const px = ex + dx * t - this.x, py = ey + dy * t - this.y, pz = D - D * t; return [px / this.size, (py * s + pz * c) / this.size]; } };
/** a soft round patch lying on the ground, dark or light */
function patch(X, Z, ax, az, rx, rz, a, rgb = 0, light = 0) { const p = (i, j) => ground.see(X + ax * rz * i + az * rx * j, 0, Z + az * rz * i - ax * rx * j), [q, r, s, t] = [p(1, -1), p(1, 1), p(-1, -1), p(-1, 1)]; quad(pic.dot, q[0], q[1], r[0], r[1], s[0], s[1], t[0], t[1], a, rgb, light); }
const floorAt = (X, Z, r, a) => { const p = ground.at(X, 0, Z), c = Math.cos(ground.tip), s = Math.sin(ground.tip), k = r * ground.size; return { x: p[0], y: p[1], z: p[2], u: [k, 0, 0], v: [0, -s * k, c * k], a }; };

/* ---------- the car ---------- */
let tread = null;
const treadPicture = () => (tread ||= region(paint(8, 64, (c) => { for (let y = 0; y < 64; y++) { const e = Math.min(1, Math.min(y, 63 - y) / 9), rib = Math.abs(((y - 4) % 14) - 7) < 2 ? 0.55 : 1; c.fillStyle = `rgba(255,255,255,${e * rib})`; c.fillRect(0, y, 8, 1); } }), { mip: true }));
/** the rubber two wheels leave on the ground; it fades after a few seconds */
function drawTrail(q, t) {
  const n = q.length; if (n < 2) return; const pic_ = treadPicture(), w = 0.115; let L = null, R = null, a = 0;
  for (let i = 0; i < n; i++) {
    const p = q[i], b = i && !p[4] ? q[i - 1] : p, c = i < n - 1 && !q[i + 1][4] ? q[i + 1] : p, dx = c[0] - b[0], dz = c[1] - b[1], l = Math.hypot(dx, dz) || 1, l1 = ground.see(p[0] - (dz / l) * w, 0, p[1] + (dx / l) * w), r1 = ground.see(p[0] + (dz / l) * w, 0, p[1] - (dx / l) * w);
    const a1 = p[4] || c === p ? 0 : p[3] * 0.62 * clamp((5.5 - (t - p[2])) / 2.5, 0, 1); if (!p[4] && L) strip(pic_, L[0], L[1], l1[0], l1[1], R[0], R[1], r1[0], r1[1], a, a1, 0x08080a); L = l1; R = r1; a = a1;
  }
}
function carShow(S) {
  const { m, K, A, W, H, U } = S, c = { X: 0, Z: 0, vx: 0, vz: 0, yaw: A.yaw, w: 0, steer: 0, roll: 0, vr: 0, pitch: 0, vp: 0, heave: 0, vh: 0, turn: 0, on: 0, spin: 0 }, o = rotate(A.Q, K.mid), y0 = A.y + o[1] * A.size, trails = [[], []], light = [0, 0, 100, 0xffe6c0, 0];
  let t = 0, landed = false, gone = 0, step = 0, over = false, skid = 0, puffT = 0, brake = 0, leave = false, leaveT = 0, side = 1, rev = 0, marking = false, rest = 3;
  Object.assign(ground, { x: A.x, y: y0, tip: A.tip, size: A.size }); const y1 = H * 0.66, y2 = H * 0.755, path = [[2.6, -4], [2.4, -13], [-2.8, -15], [-2.6, -5], [2.8, -9], [0.4, -1.5], [-3, -10]]; let leg = 0;
  const F = () => [-Math.sin(c.yaw), -Math.cos(c.yaw)], body = () => after(facing(c.yaw, ground.tip), after(about(0, 1, 0, c.roll), about(1, 0, 0, c.pitch)));
  const wheelAt = (i) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), [x, y] = W4[i]; return [c.X + x * k - y * s, c.Z - x * s - y * k]; }, scale = () => ground.size / 88;
  return {
    get over() { return over; }, state: c, get leaving() { return leave; }, dim: 0.4, get lights() { return c.on > 0.5 ? [light] : []; },
    move(dt) {
      t += dt; const fall = clamp(t / 0.42, 0, 1), back = ease((t - 2.25) / 1.3); ground.y = y0 + (y1 - y0) * fall * fall + (y2 - y1) * back; ground.tip = A.tip + 0.05 * fall + 0.05 * back; ground.size = A.size * (1 - 0.46 * back);          // we step back, so that it has room to drive
      if (fall >= 1 && !landed) { landed = true; c.vh = -2.6; sfx.thud(1); sfx.clunk(0.5); buzz(30); for (let i = 0; i < 4; i++) { const [x, z] = wheelAt(i), p = ground.see(x, 0, z); for (let k = 0; k < 4; k++) puff(p[0], p[1], rand(-120, 120) * U, rand(-30, 0) * U, 9 * U, 34 * U, 0.8, 0.4, 0xcbbfae); } }
      if (step === 0 && t > 0.95) { step = 1; sfx.starter(); buzz([20, 40, 20, 40, 60]); } if (step === 1 && t > 1.0) c.on = clamp((t - 1.0) * 6, 0, 1) * (t < 1.22 && Math.sin(t * 90) > 0 ? 0.3 : 1); if (step === 1 && t > 1.75) step = 2;
      // where to
      let tx = 0, tz = 0, drive = false, want = 0; const f = F(), v = c.vx * f[0] + c.vz * f[1];
      if (step === 2 && t < 2.6) rev = 1; else if (step >= 2) {
        rev = 0; if (step === 2) { step = 3; sfx.vroom(1); }
        drive = true; if (ptr.on) gone = 0; else gone += dt;
        if (!leave && (S.bye || (gone > 3.5 && t > 11) || t > 48)) { leave = true; leaveT = 0; side = c.X > 0 ? -1 : 1; sfx.vroom(1); }
        if (leave) { leaveT += dt; tx = side * 0.8; tz = 17; }
        else if (ptr.on) { [tx, tz] = ground.under(ptr.x, ptr.y - 26 * U); tz = clamp(tz, -34, 2.2); const q = ground.see(0, 0, tz), far = W / 2 / (q[2] * ground.size); tx = clamp(tx, 1.4 - far, far - 1.4); }
        else { [tx, tz] = path[leg]; if (Math.hypot(tx - c.X, tz - c.Z) < 2.4) leg = (leg + 1) % path.length; }
      }
      const dx = tx - c.X, dz = tz - c.Z, dist = Math.hypot(dx, dz), turnTo = wrap(Math.atan2(-dx, -dz) - c.yaw), near = ptr.on && !leave ? 1.7 : 0;
      if (drive) { want = dist < near ? 0 : Math.min(leave ? 16 : 12, 1.2 + 2.2 * (dist - near)); if (Math.abs(turnTo) > 0.9) want = Math.min(want, 5); }
      const push = clamp((want - v) * 5, -19, 13); brake = drive && push < -3 && v > 1 ? 1 : 0; c.vx += f[0] * push * dt; c.vz += f[1] * push * dt;
      const aim = drive && want > 0 ? clamp(turnTo * 4.2, -1, 1) * (0.7 + 0.44 * Math.min(6, Math.abs(v))) : 0; c.w += (aim - c.w) * go(dt, 9); c.yaw += c.w * dt; c.steer += (clamp(want > 0 ? turnTo * 0.9 : 0, -0.55, 0.55) - c.steer) * go(dt, 10);
      const f2 = F(), v2 = c.vx * f2[0] + c.vz * f2[1]; let sx = c.vx - f2[0] * v2, sz = c.vz - f2[1] * v2; const slip = Math.hypot(sx, sz), hold = Math.exp(-dt * (Math.abs(c.w) * Math.abs(v2) > 11 ? 2.6 : 7)); sx *= hold; sz *= hold; c.vx = f2[0] * v2 + sx; c.vz = f2[1] * v2 + sz; if (!drive) { const q = Math.exp(-dt * 9); c.vx *= q; c.vz *= q; }
      c.X += c.vx * dt; c.Z += c.vz * dt; c.turn += (v2 * dt) / 0.46; c.spin += rev * 34 * dt + (v2 * dt) / 0.46;
      // springs of the body
      const lean = clamp(c.w * v2 * 0.0085, -0.13, 0.13), nod = clamp(push * 0.0042, -0.075, 0.06) + rev * 0.03; c.vr += ((lean - c.roll) * 170 - c.vr * 13) * dt; c.roll += c.vr * dt; c.vp += ((nod - c.pitch) * 170 - c.vp * 12) * dt; c.pitch += c.vp * dt; c.vh += (-c.heave * 300 - c.vh * 13) * dt; c.heave = clamp(c.heave + c.vh * dt, -0.14, 0.12); if (Math.abs(v2) > 2) c.vh += rand(-1, 1) * 0.35 * Math.min(1, Math.abs(v2) / 8); if (rev || (step === 1 && t > 1.1)) c.vh += rand(-0.6, 0.6);
      // smoke and rubber behind the wheels
      const hot = landed && (rev || slip > 1.7 || (drive && push > 11 && v2 < 5)); puffT -= dt; skid -= dt;
      if (hot && puffT <= 0) { puffT = 0.024; for (const i of [2, 3]) { const [x, z] = wheelAt(i), q = ground.see(x, 0.05, z), k = q[2] * scale(); puff(q[0] + rand(-8, 8) * k, q[1] - 6 * k, (-f2[0] * 210 * (rev ? 1 : 0.4) + rand(-50, 50)) * k, rand(-46, -8) * k, rand(13, 20) * k, 60 * k, rand(0.8, 1.35), rev ? 0.5 : 0.42, 0xf1f1f1, 0xc9ccd2, { up: 46 * k, z: z < c.Z ? -1 : 1 }); } }
      rest -= dt; if (drive && push > 11 && v2 < 1.5 && rest <= 0) { rest = 3; sfx.vroom(0.6); }
      if (hot && skid <= 0 && (rev || slip > 2.2)) { skid = 0.5; sfx.screech(rev ? 1 : clamp(slip / 6, 0.35, 1)); }
      if (hot && !rev) { [2, 3].forEach((i, k) => { const p = wheelAt(i), q = trails[k], l = q[q.length - 1]; if (!marking || !l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.22) q.push([p[0], p[1], t, clamp(0.35 + slip / 5, 0.4, 1), !marking]); }); marking = true; } else marking = false;
      for (const q of trails) while (q.length && (t - q[0][2] > 5.5 || q.length > 110)) q.shift();
      if (step === 1 && t > 1.12 && Math.random() < dt * 26) { const p = m.points.smoke, q = seen(...this.point(p)), k = q[2]; puff(q[0], q[1], -f2[0] * -60 * k + rand(-20, 20), rand(-26, -8), 7 * U * k, 30 * U * k, 0.9, 0.4, 0xd5d8de, 0x9aa0aa, { z: c.yaw > 1.6 && c.yaw < 4.7 ? -1 : 1 }); }
      const g = ground.see(c.X + f2[0] * 4.4, 0, c.Z + f2[1] * 4.4); light[0] = g[0]; light[1] = g[1]; light[2] = 2.6 * ground.size * g[2]; light[4] = 0.75 * c.on;
      if (leave && c.Z > 12) over = true;
    },
    /** a point of the body in the room */
    point(p) { const q = rotate(body(), [p[0], p[1], p[2] + c.heave]), g = ground.at(c.X, 0, c.Z), s = ground.size; return [g[0] + q[0] * s, g[1] - q[1] * s, g[2] + q[2] * s]; },
    list(out) {
      const g = ground.at(c.X, 0, c.Z), B = body(), s = ground.size, up = rotate(B, [0, 0, c.heave]), glowing = { lamp: c.on * 2.6, tail: c.on * (brake ? 2.6 : 0.5), amber: (Math.abs(c.steer) > 0.3 || leave) && Math.sin(t * 21) > 0 ? 1.4 : 0 };
      for (const p of ["base", "body", "front", "roof"]) out.push({ m, part: p, x: g[0] + up[0] * s, y: g[1] - up[1] * s, z: g[2] + up[2] * s, size: s, Q: B, dye: S.dye, glow: glowing });
      const flat = facing(c.yaw, ground.tip); W4.forEach((w, i) => { const q = rotate(flat, w), turn = i < 2 ? c.turn : c.spin; out.push({ m, part: "wheel", x: g[0] + q[0] * s, y: g[1] - q[1] * s, z: g[2] + q[2] * s, size: s, Q: after(after(flat, about(0, 0, 1, w[3] + (i < 2 ? c.steer : 0))), about(1, 0, 0, w[3] ? turn : -turn)), dye: S.dye }); });
      const sp = K.places[7][1], q = this.point(sp); out.push({ m, part: "wheel", x: q[0], y: q[1], z: q[2], size: s, Q: after(B, about(0, 0, 1, sp[3])), dye: S.dye });
    },
    get floor() { return floorAt(c.X, c.Z, 3.6, 0.6 * clamp((t - 0.2) * 4, 0, 1)); },
    under() {
      const f = F(); if (c.on) patch(c.X + f[0] * 4.6, c.Z + f[1] * 4.6, f[0], f[1], 2.0, 3.4, 0.26 * c.on, 0xfff0d0, 1);
      for (const q of trails) drawTrail(q, t); patch(c.X, c.Z, f[0], f[1], 1.35, 2.5, 0.62 * clamp(t * 3, 0, 1));
    },
    lamps() {
      if (!c.on) return; const B = body(), f = rotate(B, [0, 1, 0]), k0 = scale();
      const shineAt = (p, dir, rgb, r, a) => { const q = this.point(p), e = [stage.W / 2 - q[0], q[1] - stage.H / 2, lens.far - q[2]], l = Math.hypot(...e), k = (e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / l * dir; if (k < 0.1) return; const s = seen(...q), v = (k - 0.1) / 0.9; r *= s[2] * k0; glow(s[0], s[1], r * (0.5 + v), rgb, a * v); glow(s[0], s[1], r * 0.35, 0xffffff, a * v); if (v > 0.8) draw(pic.dot, s[0], s[1], r * 9 * v, r * 0.22, 0, a * (v - 0.8) * 3, rgb, 1); };
      for (const n of ["lampL", "lampR"]) shineAt(m.points[n], 1, 0xffe2b0, 40, 0.85 * c.on); shineAt(m.points.roof, 1, 0xfff0d0, 52, 0.5 * c.on); for (const n of ["tailL", "tailR"]) shineAt(m.points[n], -1, 0xff2010, brake ? 34 : 20, brake ? 0.9 : 0.5);
    },
  };
}

/* ---------- the rocket ---------- */
let flame = null;
const flamePicture = () => (flame ||= region(paint(64, 256, (x) => { for (let i = 0; i < 46; i++) { const k = i / 46, y = 8 + k * 236, r = (0.42 + 0.58 * Math.sin(Math.min(1, k * 3.2) * 1.57)) * 27 * (1 - k) ** 0.62 + 2, g = x.createRadialGradient(32, y, 0, 32, y, r); g.addColorStop(0, `rgba(255,255,255,${0.30 * (1 - k) + 0.05})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, y - r, 64, r * 2); } }), { mip: true }));
function fire(x, y, w, h, k) { const r = flamePicture(), j = () => rand(0.9, 1.1); draw(r, x, y + h * 0.5, w * 1.9 * j(), h * j(), 0, 0.75 * k, 0xff6a14, 1); draw(r, x, y + h * 0.40, w * 1.25 * j(), h * 0.8 * j(), 0, 0.9 * k, 0xffb040, 1); draw(r, x, y + h * 0.27, w * 0.8, h * 0.55 * j(), 0, k, 0xfff3d6, 1); }
function rocketShow(S) {
  const { m, K, A, W, H, U } = S, o = rotate(A.Q, K.mid), y0 = A.y + o[1] * A.size, s0 = A.size, s1 = A.size * 0.86, y1 = H * 0.885; let t = 0, h = 0, v = 0, lit = 0, over = false, step = 0, shake = 0, size = s0, py = y0, padA = 1, tilt = 0, gas = 0;
  const cap = { x: W * 0.5, y: -340 * U, on: false, ph: 0, hand: 0, got: false, got2: 0, open: 0, down: false, th: 0 }, drops = [], T0 = 4.55, lights = [[W / 2, y1, 330 * U, 0xff8a30, 0]];
  const Q = () => facing(A.yaw, A.tip), up = (z) => { const q = rotate(Q(), [0, 0, z]); return [A.x + q[0] * size, py - q[1] * size, q[2] * size]; };
  return {
    get over() { return over; }, state: cap, dim: 0.42, lights, get height() { return h; }, get t() { return t; },
    move(dt) {
      t += dt; const q = ease(t / 0.9); size = s0 + (s1 - s0) * q; py = y0 + (y1 - y0) * q + (shake > 0.2 ? rand(-1, 1) * shake * U : 0); A.x = W / 2 + (shake > 0.2 ? rand(-1, 1) * shake * U : 0); if (t > 0.9 && step === 0) { step = 1; sfx.thud(1); buzz(25); }
      const count = [[1.5, "j_teen"], [2.5, "j_do"], [3.5, "j_ek"]]; for (let i = 0; i < 3; i++) if (step === 1 + i && t > count[i][0]) { step = 2 + i; say(count[i][1]); sfx.knock(0.5, 0.7); }
      gas -= dt; if (t > 1 && t < T0 && gas <= 0) { gas = 0.05; const a = up(rand(1.2, 3.4)), side = Math.random() < 0.5 ? -1 : 1, p = seen(...a); puff(p[0] + side * 44 * U, p[1], side * rand(20, 90) * U, rand(5, 40) * U, 5 * U, 26 * U, 1.1, 0.4, 0xffffff, 0xdfe6ee, { up: -50 * U }); }
      if (step === 4 && t > T0 - 0.35) { step = 5; sfx.launch(); buzz([60, 30, 120, 30, 400]); }
      if (step >= 5 && h < 12) {
        lit = Math.min(1, lit + dt * 4); shake = 5 * lit * clamp(1.4 - h * 0.16, 0, 1); if (t > T0 + 0.55) { v += (1.5 + h * 1.25) * dt; h += v * dt; }
        const p = seen(...up(0.1)), near = clamp(1.25 - h * 0.13, 0, 1); gas = 0; for (let i = 0; i < 3 && near > 0 && Math.random() < 0.3 + dt * 34; i++) { const side = Math.random() < 0.5 ? -1 : 1, far = rand(0.15, 1); puff(p[0] + side * rand(0, 60) * U, p[1] + rand(-14, 14) * U, side * far * 640 * U * near, rand(-50, 26) * U, rand(16, 30) * U, 96 * U, rand(1.6, 2.7), 0.62, 0xffc98a, 0xbfc3ca, { up: 34 * U, drag: 1.5, z: Math.random() < 0.4 ? -1 : 1 }); }
        if (h > 0.4 && Math.random() < dt * 40) { const e = seen(...up(h - 0.6)); puff(e[0] + rand(-14, 14) * U, e[1], rand(-26, 26) * U, rand(60, 160) * U, 16 * U, 60 * U, 1.9, 0.5, 0xffd9ab, 0xc9ccd2, { up: 12 * U }); }
        if (h > 11.4 && step < 6) { step = 6; lit = 0; shake = 0; drops.push({ x: W * 0.22, y: -150 * U, a: 1, w: 2.2, v: 60 }, { x: W * 0.80, y: -300 * U, a: 4, w: -1.8, v: 40 }); }
      }
      lights[0][4] = lit * rand(1.5, 2.0) * clamp(1.3 - h * 0.09, 0, 1); lights[0][1] = seen(...up(Math.max(0, h * 0.8)))[1]; if (step >= 6) { padA = Math.max(0, padA - dt * 0.55); shake = 0; }
      for (const d of drops) { d.v += 620 * U * dt; d.y += d.v * dt; d.a += d.w * dt; }
      if (step === 6 && drops.every((d) => d.y > H * 0.6)) { step = 7; cap.on = true; sfx.swish(0.6); }
      if (cap.on) {
        cap.ph += dt; cap.th = 0.17 * Math.sin(cap.ph * 1.5) * (cap.got || cap.down ? 0.15 : 1); if (!cap.got && !cap.down) { cap.y += (cap.y < 0 ? 420 : 122) * U * dt; cap.x = W * 0.5 + Math.sin(cap.ph * 0.75) * W * 0.17; }
        const r = 0.36 * size; if (!cap.got && !cap.down && ptr.on && cap.y > 60 * U && Math.abs(ptr.cx - cap.x) < ptr.size * 0.75 + r && ptr.cy - cap.y > -ptr.size * 0.6 && ptr.cy - cap.y < ptr.size * 0.9 + r) { cap.got = true; cap.dx = cap.x - ptr.cx; cap.dy = cap.y - ptr.cy; sfx.clunk(0.5); sfx.hitBig(); buzz(30); burst(cap.x, cap.y, 26, 420 * U, [0xffd76a, 0xffffff, 0xff9a3c], { size: 3 * U, life: 0.7, up: 90 * U }); say("wah" + (1 + ((Math.random() * 5) | 0)), 0.15); }
        if (cap.got) { cap.got2 += dt; cap.dx *= Math.exp(-dt * 8); cap.dy += (-ptr.size * 0.42 - r * 0.5 - cap.dy) * go(dt, 8); if (ptr.on) { cap.x += (ptr.cx + cap.dx - cap.x) * go(dt, 26); cap.y += (ptr.cy + cap.dy - cap.y) * go(dt, 26); } cap.open = Math.min(1, cap.open + dt * 1.1); if (cap.got2 > 2.4) over = true; }
        if (!cap.got && !cap.down && cap.y > H - 74 * U) { cap.down = true; sfx.thud(0.9); buzz(20); for (let i = 0; i < 9; i++) puff(cap.x, H - 40 * U, rand(-170, 170) * U, rand(-40, 0) * U, 11 * U, 40 * U, 0.9, 0.4, 0xd8cfc0); }
        if (cap.down) { cap.got2 += dt; cap.open = Math.min(1, cap.open + dt * 0.9); if (cap.got2 > 2.2) over = true; }
      }
    },
    list(out) {
      const q = Q(), put = (part, z, at = Z, x = 0) => { const w = after(q, about(0, 0, 1, at[3])), p = rotate(q, [at[0], at[1], at[2] + z]); out.push({ m, part, x: A.x + p[0] * size, y: py - p[1] * size, z: p[2] * size, size, Q: w, dye: S.dye, alpha: part === "pad" ? padA : 1 }); };
      if (padA > 0) put("pad", 0); if (step < 6) { put("engine", h); for (const [part, at, , , more] of K.places) { put(part, h, at); more?.forEach((e) => put(e, h, at)); } }
      for (const d of drops) if (d.y < H + 200 * U) { const w = after(about(0, 0, 1, d.a), facing(d.a * 0.6, 0.3)), c = rotate(w, m.parts.booster.mid); out.push({ m, part: "booster", x: d.x - c[0] * size, y: d.y + c[1] * size, z: -c[2] * size, size, Q: w, dye: S.dye, far: true }); }
      if (cap.on) {
        const s = size * 1.12, w = after(about(0, 0, 1, cap.th), facing(A.yaw + cap.ph * 0.25, 0.12)), c = rotate(w, [0, 0, 4.25]), y = cap.down ? Math.min(cap.y, H - 62 * U) : cap.y; out.push({ m, part: "nose", x: cap.x - c[0] * s, y: y + c[1] * s, z: -c[2] * s, size: s, Q: w, dye: S.dye });
        if (cap.open < 1) { const top = rotate(w, [0, 0, 0.42]), e = ease(cap.open), cw = after(about(0, 0, 1, cap.th * 1.25 + e * 1.9), facing(cap.ph * 0.25, 0.2 - e * 0.5)); out.push({ m, part: "chute", x: cap.x + top[0] * s, y: y - top[1] * s, z: top[2] * s, size: s * (1 - e * 0.55), Q: cw, dye: S.dye, alpha: 1 - e, far: true }); }
      }
    },
    get floor() { return null; },
    under() { if (padA > 0) { const p = seen(A.x, py, 0); draw(pic.dot, p[0], p[1] + 9 * U, size * 4.2, size * 0.95, 0, 0.5 * padA, 0); } if (cap.down) draw(pic.dot, cap.x, H - 32 * U, 130 * U, 26 * U, 0, 0.5, 0); },
    lamps() {
      if (step >= 5 && step < 6 && lit > 0) {
        const k = lit * rand(0.85, 1), len = (1.1 + Math.min(1.7, h * 0.8)) * size, e = seen(...up(h + m.points.fire[2])), q = Q(); glow(e[0], e[1] + 20 * U, 190 * U, 0xff7a20, 0.55 * k); fire(e[0], e[1] - 8 * U, 58 * U, len * 1.15, k);
        for (const [part, at] of K.places) if (part === "booster") { const p = rotate(q, [at[0], at[1], h + m.points.bfire[2]]), b = seen(A.x + p[0] * size, py - p[1] * size, p[2] * size); fire(b[0], b[1] - 5 * U, 34 * U, len * 0.85, k); }
      }
      if (padA > 0 && step < 5) for (let i = 0; i < 4; i++) { const a = A.yaw + PI / 4 + (i * PI) / 2, p = rotate(Q(), [1.17 * Math.cos(a), 1.17 * Math.sin(a), 0.1]), b = seen(A.x + p[0] * size, py - p[1] * size, p[2] * size); if (Math.sin(t * 7 + i * 1.6) > 0) glow(b[0], b[1], 17 * U, 0xff2a18, 0.9); }
    },
  };
}

/* ---------- the helicopter ---------- */
function heliShow(S) {
  const { m, K, A, W, H, U } = S, up = K.mid[2] * Math.cos(A.tip) * A.size, y1 = H * 0.70 - up, y0 = A.y, UPAT = 3.3, c = { x: A.x, y: y0, vx: 0, vy: 0, k: 1, yaw: A.yaw, roll: 0, pitch: 0, turn: 0, w: 0, tw: 0 }; let t = 0, over = false, gone = 0, leave = false, lt = 0, step = 0, ph = 0;
  const Q = () => after(about(0, 0, 1, c.roll), facing(c.yaw, A.tip + c.pitch)), at = () => [W / 2 + (c.x - W / 2) / c.k, H / 2 + (c.y - H / 2) / c.k, lens.far * (1 - 1 / c.k)];
  const place = (p) => { const q = rotate(Q(), [p[0] - K.mid[0], p[1] - K.mid[1], p[2] - K.mid[2]]), a = at(), s = A.size; return [a[0] + q[0] * s, a[1] - q[1] * s, a[2] + q[2] * s]; };
  const o = rotate(facing(A.yaw, A.tip), [-K.mid[0], -K.mid[1], -K.mid[2]]); Object.assign(ground, { x: A.x + o[0] * A.size, y: y1 - o[1] * A.size, tip: A.tip, size: A.size });
  return {
    get over() { return over; }, state: c, dim: 0.4, lights: [], get leaving() { return leave; },
    move(dt) {
      t += dt; const fall = clamp(t / 0.42, 0, 1); c.turn += c.w * dt; c.tw += c.w * 1.7 * dt; if (t > 0.9) c.w += (27 - c.w) * go(dt, 0.95);
      if (step === 0 && fall >= 1) { step = 1; sfx.thud(0.9); buzz(25); } if (step === 1 && t > 0.9) { step = 2; sfx.chopper(); buzz([20, 60, 20, 50, 20, 40, 20, 30, 20]); }
      if (t < UPAT) {
        const j = clamp((t - 1.2) / 2, 0, 1); c.y = y0 + (y1 - y0) * fall * fall; c.roll += (rand(-1, 1) * 0.014 * j - c.roll) * go(dt, 20);
        // the wind of the blades drives dust away from under it, all around
        if (t > 1.7 && Math.random() < dt * 60 * j) { const a = rand(0, 6.28), r = rand(1.2, 2), p = ground.see(Math.cos(a) * r, 0, Math.sin(a) * r), v = rand(150, 330) * U; puff(p[0], p[1], Math.cos(a) * v, Math.sin(a) * v * 0.3, rand(9, 14) * U, 60 * U, rand(0.8, 1.3), 0.3 * j, 0xe9e2d4, 0xcfcac0, { up: 12, z: Math.sin(a) < 0.1 ? -1 : 1 }); } return;
      }
      if (step === 2) { step = 3; sfx.swish(1); } if (ptr.on) gone = 0; else gone += dt; if (!leave && (S.bye || (gone > 3.5 && t > 11) || t > 50)) { leave = true; sfx.swish(1); }
      ph += dt; const rise = ease((t - UPAT) / 1.1); let tx, ty, tk; if (leave) { lt += dt; tx = W * 0.72; ty = H * 0.16; tk = Math.max(0.08, 0.72 - lt * 0.32); if (lt > 3) over = true; } else if (ptr.on) { tx = ptr.x; ty = ptr.y - 58 * U; tk = 0.6 + 0.22 * clamp(ptr.y / H, 0, 1); } else { tx = W * (0.5 + 0.23 * Math.sin(ph * 0.9)); ty = H * (0.38 + 0.12 * Math.sin(ph * 1.8)); tk = 0.7 + 0.08 * Math.cos(ph * 0.9); }
      tk = 1 + (tk - 1) * rise; tx = clamp(tx, W * 0.2, W * 0.8); ty = clamp(ty, H * 0.14, H * 0.84) + Math.sin(ph * 2.3) * 5 * U; const g = 0.25 + 0.75 * rise, ax = clamp((tx - c.x) * 13 - c.vx * 5.2, -2600 * U, 2600 * U) * g, ay = clamp((ty - c.y) * 13 - c.vy * 5.2, -2000 * U, 2000 * U) * g; c.vx += ax * dt; c.vy += ay * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.k += (tk - c.k) * go(dt, leave ? 5 : 3.2);
      const face = leave ? -0.45 + 2 * PI * Math.round((c.yaw + 0.45) / (2 * PI)) : PI + 0.92 * clamp(c.vx / (170 * U), -1, 1); c.yaw += wrap(face - c.yaw) * go(dt, leave ? 2.4 : 3.4) * g; const s = Math.sin(c.yaw - PI);
      c.roll += (clamp(-ax * 0.00017 / U, -0.42, 0.42) * (1 - 0.35 * Math.abs(s)) - c.roll) * go(dt, 7); c.pitch += (clamp((leave ? -0.28 : 0) + ay * 0.00005 / U, -0.3, 0.2) - c.pitch) * go(dt, 6);
    },
    list(out) {
      const a = at(), q = Q(), s = A.size, spin = c.w > 13, o = rotate(q, K.mid), put = (part, p, w) => { const e = p ? place(p) : [a[0] - o[0] * s, a[1] + o[1] * s, a[2] - o[2] * s]; out.push({ m, part, x: e[0], y: e[1], z: e[2], size: s, Q: w || q, dye: S.dye, glow: { lamp: t > 0.5 ? 2.6 : 0, tail: Math.sin(t * 9) > 0.4 ? 3 : 0 } }); };
      for (const p of ["base", "shell", "doorR", "doorL", "engine", "tail"]) put(p); if (!spin) { put("rotor", K.places[5][1], after(q, about(0, 0, 1, c.turn))); put("trotor", K.places[6][1], after(q, about(1, 0, 0, c.tw))); }
    },
    get discs() { if (c.w <= 13) return null; const q = Q(), s = A.size, vec = (v, r) => rotate(q, v).map((e) => e * r * s), p = K.places[5][1], a = place([p[0], p[1], p[2] - 0.03]), b = place(K.places[6][1]), gold = [1, 0.74, 0.28]; return [{ x: b[0], y: b[1], z: b[2], u: vec([0, 1, 0], 0.5), v: vec([0, 0, 1], 0.5), c: gold, a: 0.9, turn: -c.tw * 0.31, n: 4 }, { x: a[0], y: a[1], z: a[2], u: vec([1, 0, 0], 2.62), v: vec([0, 1, 0], 2.62), c: gold, a: 1, turn: c.turn * 0.27, n: 4 }]; },
    get floor() { const a = clamp((t - 0.15) * 4, 0, 1) * (1 - ease((t - UPAT) / 0.8)); return a > 0 ? floorAt(0, 0.4, 4.2, 0.55 * a) : null; }, under() { const a = clamp((t - 0.15) * 4, 0, 1) * (1 - ease((t - UPAT) / 0.5)); if (a > 0) patch(0, 0.3, 1, 0, 1.4, 1.9, 0.42 * a); },
    lamps() { if (t < 0.5) return; const p = seen(...place(m.points.lamp)), f = rotate(Q(), [0, 1, -0.5]), k = clamp(f[2], 0, 1); if (k > 0.1) { glow(p[0], p[1], 60 * U * p[2] * k, 0xfff2d8, 0.8 * k); glow(p[0], p[1], 18 * U * p[2], 0xffffff, k); } if (Math.sin(t * 9) > 0.4) { const b = seen(...place(m.points.blink)); glow(b[0], b[1], 24 * U * b[2], 0xff2414, 0.9); } },
  };
}
export const start = (S) => ({ gaadi: carShow, rocket: rocketShow, heli: heliShow })[S.m.name](S);
export const warm = () => { flamePicture(); treadPicture(); };
export function dropVahan() { drop(flame); drop(tread); flame = tread = null; }

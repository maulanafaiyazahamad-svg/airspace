// The robot's hand: how its fingers bend, how it falls apart and puts itself together again. Used by the games against
// the robot. The model is tools/jodo/haath.py: fingers grow along z, the back of the hand looks to -y, the thumb is at +x.
import { loadModel, dropModel, about, after, rotate, between, facing, lens } from "../engine/model.js";
import { region, paint } from "../engine/gl.js";

const PI = Math.PI, D = PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rand = (a, b) => a + Math.random() * (b - a);
// where the four fingers begin, and how big they are
const ROOT = [[0.165, -0.002, 0.444, 0.96], [0.055, -0.012, 0.462, 1.04], [-0.055, -0.01, 0.448, 0.97], [-0.165, 0.004, 0.408, 0.8]], THUMB = [0.19, 0.026, 0.108], BIG = 1.14;
// a pose = four fingers [first joint, second, third, sideways] and the thumb [forwards, outwards, twist, second joint, third], in degrees
export const POSES = {
  open: [[4, 5, 3, 11], [2, 4, 3, 2], [3, 5, 3, -7], [6, 7, 4, -17], [14, 52, 40, 4, 4]],
  fist: [[84, 100, 58, 1], [86, 102, 58, 0], [86, 102, 58, 0], [84, 100, 56, -1], [58, 20, 78, 36, 42]],
  v: [[3, 4, 3, 12], [3, 4, 3, -9], [84, 100, 58, -1], [86, 102, 58, -3], [62, 4, 84, 38, 40]],
  relax: [[22, 30, 18, 5], [26, 34, 20, 1], [30, 36, 20, -4], [34, 38, 22, -10], [26, 40, 48, 16, 16]],
  point: [[3, 5, 4, 2], [84, 100, 58, 0], [86, 102, 58, -1], [86, 102, 58, -2], [60, 12, 82, 38, 42]],
  up: [[84, 100, 58, 1], [86, 102, 58, 0], [86, 102, 58, 0], [84, 100, 56, -1], [-4, 70, 34, -10, -14]],
  three: [[3, 4, 3, 13], [2, 4, 3, 1], [3, 4, 3, -11], [86, 102, 58, -3], [62, 4, 84, 38, 40]],
  four: [[3, 4, 3, 13], [2, 4, 3, 3], [3, 4, 3, -7], [5, 6, 4, -17], [62, 4, 84, 38, 40]],
  claw: [[-6, 52, 34, 12], [-8, 54, 34, 3], [-6, 54, 34, -7], [-2, 52, 34, -17], [30, 50, 46, 26, 30]],
};
const PARTS = ["arm", "shellR", "shellL", "palm", "back", "f1", "f2", "f3", "f1", "f2", "f3", "f1", "f2", "f3", "f1", "f2", "f3", "thumb", "f2", "f3"];
export const N = PARTS.length;
const ROW = [0, 4, ...PARTS.keys()].filter((v, i, a) => a.indexOf(v) === i);          // the two parts with lamps first, then their colours are sent to the chip only once

/** One hand. at = { x, y, z, size, yaw, tip, lean, bend, side, roll }: place of the wrist on the screen, how the arm is turned, how the wrist is bent. */
export async function loadHand() {
  const m = await loadModel("haath"), L = m.long, now = POSES.relax.map((f) => f.map((v) => v * D)), speed = now.map((f) => f.map(() => 0)); let want = POSES.relax, stiff = 260;
  const spot = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, s: 1, Q: [0, 0, 0, 1] })), loose = Array.from({ length: N }, () => null), gone = new Set();
  const H = {
    m, spot, now, gone, dye: null, glow: null, at: { x: 0, y: 0, z: 0, size: 300, yaw: 0, tip: 0, lean: 0, bend: 0, side: 0, roll: 0 },
    /** The pose the fingers go to. amount < 1: only part of the way from "from". */
    pose(name, k = 260, from = null, amount = 1) { const p = POSES[name], q = from && POSES[from]; want = q ? p.map((f, i) => f.map((v, j) => q[i][j] + (v - q[i][j]) * amount)) : p; stiff = k; },
    wants(p, k = 260) { want = p; stiff = k; },
    get apart() { return loose.some(Boolean); },
    move(dt) {
      for (let t = dt; t > 0; t -= 0.008) { const h = Math.min(t, 0.008), damp = 2 * Math.sqrt(stiff) * 0.72; for (let i = 0; i < 5; i++) for (let j = 0; j < now[i].length; j++) { speed[i][j] += ((want[i][j] * D - now[i][j]) * stiff - speed[i][j] * damp) * h; now[i][j] += speed[i][j] * h; } }
      place(); for (let i = 0; i < N; i++) if (loose[i]) fly(loose[i], spot[i], dt, i);
    },
    /** All parts fly off. from = [x, y] of the blow, v = how hard, back = after how many seconds they come home (0 = never). */
    burst(from, v, back = 0, list = null) {
      const U = H.at.size / 300; for (let i = 0; i < N; i++) { if (gone.has(i) || (list && !list.includes(PARTS[i]))) continue; const s = spot[i], c = middle(i), big = i === 1 || i === 2, dx = c[0] - from[0], dy = c[1] - from[1], d = Math.hypot(dx, dy) || 1, k = v * U * rand(0.6, 1.25);
        loose[i] = { x: c[0], y: c[1], z: c[2], vx: big ? (i === 1 ? 1 : -1) * rand(380, 520) * U : (dx / d) * k + rand(-90, 90) * U, vy: (dy / d) * k * 0.8 - rand(80, 320) * U, vz: (big ? rand(-900, -500) : rand(-200, 420)) * U, Q: s.Q.slice(), ax: [rand(-1, 1), rand(-1, 1), rand(-1, 1)], w: rand(3, 11), t: 0, back: back && back + i * 0.022, e: 0 }; }
    },
    /** Only these parts come off, and they don't come back. */
    shed(from, v, ...names) { H.burst(from, v, 0, names); }, whole() { loose.fill(null); gone.clear(); place(); }, get flying() { let n = 0; for (const q of loose) if (q) n++; return n; },
    list(out, extra = {}) {
      for (const i of ROW) { const p = PARTS[i], q = loose[i]; if (gone.has(i) && !q) continue; let s = spot[i], x = s.x, y = s.y, z = s.z, Q = s.Q; if (q) { const c = rotate(q.Q, m.parts[p].mid), k = s.s; Q = q.Q; x = q.x - c[0] * k; y = q.y + c[1] * k; z = q.z - c[2] * k; } out.push({ m, part: p, x, y, z, size: s.s, Q, dye: H.dye, glow: i === 0 || i === 4 ? H.glow : null, ...extra }); }
      return out;
    },
    /** A place on a part, like a fingertip: [x, y, z] in pixels. */
    point(i, p) { const s = spot[i], q = rotate(s.Q, p); return [s.x + q[0] * s.s, s.y - q[1] * s.s, s.z + q[2] * s.s]; },
    drop() { dropModel(m); },
  };
  const middle = (i) => H.point(i, m.parts[PARTS[i]].mid);
  function put(i, p, s, Q) { const o = spot[i]; o.x = p[0]; o.y = p[1]; o.z = p[2]; o.s = s; o.Q = Q; }
  const along = (p, Q, v, s) => { const q = rotate(Q, v); return [p[0] + q[0] * s, p[1] - q[1] * s, p[2] + q[2] * s]; };
  function place() {
    const a = H.at, s = a.size, o = [a.x, a.y, a.z], A = facing(a.yaw, a.tip, PI + a.lean); put(0, o, s, A); put(1, o, s, A); put(2, o, s, A); const P = after(A, after(about(0, 0, 1, a.roll), after(about(0, 1, 0, a.side), about(1, 0, 0, -a.bend)))); put(3, o, s, P); put(4, o, s, P);
    for (let f = 0; f < 4; f++) { const [x, y, z, k] = ROOT[f], w = now[f], q1 = after(P, after(about(0, 1, 0, w[3]), about(1, 0, 0, -w[0]))), p1 = along(o, P, [x, y, z], s), q2 = after(q1, about(1, 0, 0, -w[1])), p2 = along(p1, q1, [0, 0, L[0] * k], s), q3 = after(q2, about(1, 0, 0, -w[2])), p3 = along(p2, q2, [0, 0, L[1] * k], s), i = 5 + f * 3; put(i, p1, s * k, q1); put(i + 1, p2, s * k, q2); put(i + 2, p3, s * k, q3); }
    const w = now[4], q1 = after(P, after(about(1, 0, 0, -w[0]), after(about(0, 1, 0, w[1]), about(0, 0, 1, w[2])))), p1 = along(o, P, THUMB, s), q2 = after(q1, about(1, 0, 0, -w[3])), p2 = along(p1, q1, [0, 0, L[3]], s), q3 = after(q2, about(1, 0, 0, -w[4])), p3 = along(p2, q2, [0, 0, L[1] * BIG], s); put(17, p1, s, q1); put(18, p2, s * BIG, q2); put(19, p3, s * BIG, q3);
  }
  function fly(q, s, dt, i) {
    const U = H.at.size / 300; q.t += dt; q.vy += 1500 * U * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz *= 1 - Math.min(1, dt * 1.5); q.Q = after(about(...q.ax, q.w * dt), q.Q);
    if (q.back && q.t > q.back) {                                                     // home again, faster and faster, like pulled by a magnet
      if (!q.e) { q.from = [q.x, q.y, q.z]; q.fq = q.Q.slice(); } q.e = Math.min(1, q.e + dt / 0.42); const e = q.e * q.e * (3 - 2 * q.e), c = middle(i); q.vx = q.vy = q.vz = 0; for (let k = 0; k < 3; k++) q[["x", "y", "z"][k]] = q.from[k] + (c[k] - q.from[k]) * e; q.Q = between(q.fq, s.Q, e); if (q.e >= 1) { loose[i] = null; H.click?.(i); }
    } else if (q.y > H.floor) { loose[i] = null; gone.add(i); }
  }
  H.floor = 1e9; place(); return H;
}
/** The robot's face, for a plate at the top of the screen. */
export const robotFace = () => region(paint(96, 96, (c) => { c.scale(4, 4); c.lineWidth = 2.1; c.lineCap = c.lineJoin = "round"; c.strokeStyle = c.fillStyle = "#cfe6ff"; c.beginPath(); c.roundRect(4.5, 8, 15, 11, 3); c.moveTo(12, 8); c.lineTo(12, 4.6); c.moveTo(2.4, 12.4); c.lineTo(2.4, 15.4); c.moveTo(21.6, 12.4); c.lineTo(21.6, 15.4); c.moveTo(9.6, 16.3); c.lineTo(14.4, 16.3); c.stroke(); for (const [x, y, r] of [[12, 3.6, 1.5], [9.2, 12.8, 1.6], [14.8, 12.8, 1.6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }), { mip: true });

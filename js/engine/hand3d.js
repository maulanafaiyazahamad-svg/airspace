// One real hand in 3D for the whole app: it shows how a game goes (demo.js), holds the string of the kite and the bat.
// Net, skin and bones come from tools/hand3d (the hand of the MakeHuman body, CC0). A pose is 25 numbers, so two poses can be mixed and the hand
// moves smoothly from one to the other. What the tracker sees is turned into the same 25 numbers, so the hand can also follow the player's own.
//
// The hand's own room: a right hand, wrist at 0, y to the first joint of the middle finger (1 away), x to the side of the little finger, z out of its back.
import { stage, program, HEAD, warm } from "./gl.js";
import { bytes, picture } from "./assets.js";
import { models, lens, seen } from "./model.js";
import { quality } from "./quality.js";

/* ---------- small sums ---------- */
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], times: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const { add, sub, times, dot, cross, unit } = V, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, RAD = Math.PI / 180;
/** Three axes from two directions: y exactly, z as near as it goes. */
const axes = (y, z) => { const Y = unit(y), X = unit(cross(Y, z)); return [X, Y, cross(X, Y)]; };

/* ---------- poses ---------- */
// four fingers from first to little: how far each joint is bent (degrees); four times how far they are spread; three directions of the thumb
export const POSES = {};
const P = (name, bent, spread, thumb) => (POSES[name] = Float32Array.from([...bent.flat().map((a) => a * RAD), ...spread.map((a) => a * RAD), ...thumb.map(unit).flat()]));
P("open", [[4, 8, 5], [4, 8, 6], [5, 9, 6], [7, 10, 7]], [-9, 0, 9, 19], [[-0.62, 0.66, -0.42], [-0.6, 0.74, -0.3], [-0.55, 0.8, -0.24]]);
P("relax", [[18, 26, 14], [20, 30, 17], [22, 33, 18], [24, 34, 18]], [-6, 0, 6, 13], [[-0.56, 0.66, -0.5], [-0.42, 0.8, -0.42], [-0.32, 0.86, -0.4]]);
P("point", [[5, 8, 5], [78, 98, 52], [82, 98, 54], [84, 94, 52]], [-3, 0, 5, 9], [[-0.3, 0.74, -0.61], [0.52, 0.68, -0.52], [0.94, 0.32, -0.15]]);
P("pinch", [[48, 45, 20], [30, 36, 20], [21, 31, 18], [15, 27, 16]], [-3, 2, 9, 17], [[-0.28, 0.78, -0.56], [0.07, 0.83, -0.55], [0.13, 0.78, -0.61]]);
P("almost", [[30, 34, 15], [24, 30, 17], [18, 28, 16], [13, 25, 15]], [-6, 1, 9, 18], [[-0.42, 0.72, -0.55], [-0.36, 0.8, -0.48], [-0.3, 0.82, -0.49]]);      // a pinch that is open
P("fist", [[80, 98, 52], [84, 100, 54], [86, 98, 54], [88, 94, 52]], [-4, 0, 4, 8], [[-0.32, 0.73, -0.61], [0.5, 0.65, -0.57], [0.99, 0.11, -0.06]]);
P("v", [[4, 7, 5], [4, 7, 5], [82, 100, 54], [84, 94, 52]], [-13, 8, 5, 9], [[-0.16, 0.76, -0.64], [0.64, 0.58, -0.5], [0.99, 0.09, -0.05]]);
P("three", [[4, 7, 5], [4, 7, 5], [5, 8, 6], [84, 94, 52]], [-11, 0, 11, 11], [[-0.07, 0.79, -0.61], [0.74, 0.51, -0.44], [0.96, -0.21, 0.16]]);
P("four", [[4, 7, 5], [4, 7, 5], [5, 8, 6], [7, 9, 7]], [-9, 0, 9, 19], [[-0.11, 0.84, -0.53], [0.71, 0.66, -0.24], [0.95, -0.15, 0.28]]);
P("check", [[56, 52, 24], [58, 60, 32], [60, 64, 34], [60, 62, 34]], [-3, 1, 4, 8], [[-0.33, 0.78, -0.53], [-0.02, 0.74, -0.67], [0.36, 0.57, -0.74]]);
P("grip", [[62, 78, 40], [66, 82, 42], [70, 84, 44], [74, 82, 42]], [-2, 0, 2, 4], [[-0.46, 0.5, -0.74], [0.06, 0.52, -0.86], [0.5, 0.56, -0.66]]);
/** A pose on the way from a to b. */
export function mixed(a, b, k, out = new Float32Array(25)) {
  for (let i = 0; i < 25; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  for (let i = 16; i < 25; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; } return out;
}

/* ---------- loading ---------- */
let M = null, coming = null, skinP = null;
export const handReady = () => !!M;
/** Brings the hand to the phone, once for all games. */
export function loadHand3d() {
  return (coming ||= (async () => {
    const [zipped, skin] = await Promise.all([bytes(`hand3d/${quality.level > 1 ? "hand" : "hand_s"}.bin`), picture("hand3d/skin.webp")]), raw = await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const n = new DataView(raw).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), gl = stage.gl, vao = gl.createVertexArray(), at = 4 + n; gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(raw, at, h.n * 24), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(raw, at + h.n * 24, h.i * 2), gl.STATIC_DRAW);
    [[3, gl.SHORT, true, 0], [2, gl.UNSIGNED_BYTE, true, 6], [4, gl.INT_2_10_10_10_REV, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, true, 20]].forEach(([size, type, norm, from], i) => { gl.enableVertexAttribArray(i); if (i === 4) gl.vertexAttribIPointer(i, size, type, 24, from); else gl.vertexAttribPointer(i, size, type, norm, 24, from); });
    gl.bindVertexArray(null); M = { ...h, vao, skin, rest: restOf(h) }; skinP ||= program(VS, FS); warm(() => { const h = newHand(); Object.assign(h, { x: 1, y: 1, K: 1e-3 }); drawHands([settle(h)], performance.now(), { alpha: 0 }); }); return M;
  })().catch((e) => { coming = null; throw e; }));
}
const FING = [2, 3, 4, 5, 1];
/** How every bone lies in the hand as it was made: its beginning, its axes, its length. */
function restOf(h) {
  const J = h.joints, r = { start: [], T: [], len: [], turn: [], arm: null };
  for (const f of FING) for (let j = 1; j < 4; j++) { const a = J[`f${f}${j}`], b = J[`f${f}${j + 1}`]; r.start.push(a); r.len.push(Math.hypot(...sub(b, a))); r.T.push(axes(sub(b, a), h.up[f - 1])); }
  for (let f = 0; f < 4; f++) { const d = r.T[f * 3][1], s = Math.atan2(d[0], d[1]), up = r.T[f * 3 + 1][2]; r.turn.push(Math.asin(clamp(-(up[0] * Math.cos(s) - up[1] * Math.sin(s)), -0.5, 0.5))); }
  r.arm = axes(times(J.elbow, -1), [0, 0, 1]); r.roll = 0; const d = r.T[14][1], a = nailWay(d), b = r.T[14][2]; r.roll = Math.atan2(dot(cross(a, b), d), dot(a, b)); return r;
}
const REST = unit([0.8, 0.55, -0.25]), E1 = unit([0.55, -0.8, 0]), E2 = [0.205, 0.141, 0.969];
/** Which way the nail of the thumb looks when its last bone points to d (see nakhun.js, where this was measured). */
function nailWay(d) {
  const a = [-d[0], d[1], d[2]], b = 0.7 - 0.8 * ease(0.55, -0.45, a[0]), n0 = add(times(E1, Math.cos(b)), E2, Math.sin(b)), q = dot(a, n0) / Math.max(0.15, 1 + dot(REST, a)), n = unit([0, 1, 2].map((i) => n0[i] - q * (REST[i] + a[i]))), z = unit([-n[0], n[1], n[2]]);
  return unit(add(z, d, -dot(z, d)));
}

/* ---------- a hand ---------- */
const CAPS = 21;
/** side 1: right hand, -1: left. */
export function newHand(side = 1) {
  return { side, pose: Float32Array.from(POSES.relax), x: 0, y: 0, z: 0, K: 90, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], arm: [-0.1, 0.99, 0.1], bone: new Float32Array(17 * 12), capA: new Float32Array(CAPS * 4), capB: new Float32Array(CAPS * 4), J: Array.from({ length: 21 }, () => [0, 0, 0]), box: [0, 0, 0, 0], sleeve: 1, long: 1 };
}
/** Turns a hand: yaw round the way up (0: we see its back, half a turn: its inside), tip away from us, roll on the screen. */
export function turned(h, yaw = 0, tip = 0, roll = 0) {
  const t = (v) => { let [a, b, c] = v; [a, c] = [a * Math.cos(yaw) + c * Math.sin(yaw), c * Math.cos(yaw) - a * Math.sin(yaw)]; [b, c] = [b * Math.cos(tip) + c * Math.sin(tip), c * Math.cos(tip) - b * Math.sin(tip)]; return [a * Math.cos(roll) + b * Math.sin(roll), b * Math.cos(roll) - a * Math.sin(roll), c]; };
  h.R = [t([1, 0, 0]), t([0, 1, 0]), t([0, 0, 1])]; return h;
}
const THICK = [[0.098, 0.09, 0.075], [0.1, 0.09, 0.078], [0.095, 0.086, 0.074], [0.082, 0.072, 0.062], [0.13, 0.105, 0.085]], PALMS = [[[-0.05, 0.12, -0.06], [-0.2, 0.86, -0.03], 0.13], [[0, 0.1, -0.05], [0, 0.88, -0.03], 0.14], [[0.05, 0.1, -0.05], [0.18, 0.82, -0.03], 0.135], [[0.1, 0.1, -0.06], [0.33, 0.72, -0.05], 0.125]];
/** Where everything lies in the pose h.pose, before the hand is put into the room: joints in j, one matrix for every bone in bones. */
const j = Array.from({ length: 21 }, () => [0, 0, 0]), bones = Array.from({ length: 17 }, () => ({ R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], from: [0, 0, 0], to: [0, 0, 0] }));
const across = (T, T0) => [0, 1, 2].map((c) => [0, 1, 2].map((r) => T[0][r] * T0[0][c] + T[1][r] * T0[1][c] + T[2][r] * T0[2][c]));      // columns: where the x, y and z of the hand as it was made go
function shape(h) {
  const r = M.rest, p = h.pose;
  for (let f = 0; f < 5; f++) {
    let at = r.start[f * 3], turnedBy = 0; const tip = f < 4 ? 5 + f * 4 : 1; j[tip] = at;
    const s = f < 4 ? p[12 + f] : 0, X0 = [Math.cos(s), -Math.sin(s), 0], Y0 = [Math.sin(s), Math.cos(s), 0], t = r.turn[f] || 0, X = [X0[0] * Math.cos(t), X0[1] * Math.cos(t), Math.sin(t)], Zt = [-X0[0] * Math.sin(t), -X0[1] * Math.sin(t), Math.cos(t)];
    const nail = f === 4 ? nailWay([p[22], p[23], p[24]]) : null;
    for (let i = 0; i < 3; i++) {
      const b = bones[1 + ((f + 1) % 5) * 3 + i]; let T;
      if (f < 4) { turnedBy += p[f * 3 + i]; const c = Math.cos(turnedBy), e = Math.sin(turnedBy); T = [X, add(times(Y0, c), Zt, -e), add(times(Zt, c), Y0, e)]; }
      else { const d = [p[16 + i * 3], p[17 + i * 3], p[18 + i * 3]], c = Math.cos(r.roll), e = Math.sin(r.roll), last = [p[22], p[23], p[24]], z = add(times(nail, c), cross(last, nail), e); T = axes(d, z); }
      b.R = across(T, r.T[f * 3 + i]); b.from = r.start[f * 3 + i]; b.to = at; at = add(at, T[1], r.len[f * 3 + i]); j[tip + i + 1] = at;
    }
  }
  const a = axes(h.arm, [0, 0, 1]), b = bones[16]; b.R = across(a, r.arm); b.arm = a;
}
/** The 21 joints of a pose in the hand's own room (tools/hand3d). */
export function jointsOf(pose) { shape({ pose, arm: [0, 1, 0.2] }); return j.map((q) => q.slice()); }
/** Works out everything about a hand after its pose or its place has changed. on: this joint (0 to 20, or two of them: the place between) comes to x, y, z instead of the wrist. */
export function settle(h, on = 0) {
  if (!M) return h; shape(h); const { R, K, side } = h, room = (v) => [side * (R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2]) * K, (R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2]) * K, (R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]) * K];
  const spot = Array.isArray(on) ? (on.length === 3 ? on : times(add(j[on[0]], j[on[1]]), 0.5)) : j[on], o = room(spot), O = [h.x - o[0], -h.y - o[1], h.z - o[2]];      // the wrist: x right, y up
  h.O = O; h.at = (v) => { const q = room(v); return [O[0] + q[0], -(O[1] + q[1]), O[2] + q[2]]; };
  bones.forEach((b, i) => { const to = room(sub(b.to, [0, 1, 2].map((k) => b.R[0][k] * b.from[0] + b.R[1][k] * b.from[1] + b.R[2][k] * b.from[2]))), X = room(b.R[0]), Y = room(b.R[1]), Z = room(b.R[2]); for (let k = 0; k < 3; k++) { const n = i * 12 + k * 4; h.bone[n] = X[k]; h.bone[n + 1] = Y[k]; h.bone[n + 2] = Z[k]; h.bone[n + 3] = to[k] + O[k]; } });
  let n = 0; const cap = (a, b, ra, rb) => { const A = room(a), B = room(b); h.capA.set([A[0] + O[0], A[1] + O[1], A[2] + O[2], ra * K], n * 4); h.capB.set([B[0] + O[0], B[1] + O[1], B[2] + O[2], rb * K], n * 4); n++; };
  for (let f = 0; f < 5; f++) { const s = f < 4 ? 5 + f * 4 : 1, t = THICK[f]; for (let i = 0; i < 3; i++) cap(j[s + i], i === 2 ? add(j[s + 3], unit(sub(j[s + 3], j[s + 2])), -t[2]) : j[s + i + 1], t[i], t[Math.min(2, i + 1)]); }
  for (const [a, b, q] of PALMS) cap(a, b, q, q); const a = bones[16].arm[1]; cap([0, 0, -0.04], times(a, -0.75), 0.17, 0.17); cap(times(a, -0.6), times(a, -2.2), h.sleeve ? 0.3 : 0.2, h.sleeve ? 0.36 : 0.24);
  for (let i = 0; i < 21; i++) { const q = room(j[i]); h.J[i][0] = O[0] + q[0]; h.J[i][1] = -(O[1] + q[1]); h.J[i][2] = O[2] + q[2]; }
  const b = h.box; b[0] = b[1] = 1e9; b[2] = b[3] = -1e9; for (let i = 0; i < CAPS; i++) for (const c of [h.capA, h.capB]) { const last = i === CAPS - 1 && c === h.capB, k = last ? h.long : 1, x = last ? h.capA[i * 4] + (c[i * 4] - h.capA[i * 4]) * k : c[i * 4], y = last ? h.capA[i * 4 + 1] + (c[i * 4 + 1] - h.capA[i * 4 + 1]) * k : c[i * 4 + 1], z = last ? h.capA[i * 4 + 2] + (c[i * 4 + 2] - h.capA[i * 4 + 2]) * k : c[i * 4 + 2], q = seen(x, -y, z), e = c[i * 4 + 3] * q[2] * 1.35 + 3; b[0] = Math.min(b[0], q[0] - e); b[1] = Math.min(b[1], q[1] - e); b[2] = Math.max(b[2], q[0] + e); b[3] = Math.max(b[3], q[1] + e); }
  return h;
}

/** Lets the arm come from a place in the room (a shoulder below the screen), as far as the wrist bends that way, and makes the sleeve so long that its end isn't seen. h must be settled; settles it again. */
export function reach(h, x, y, z = 0, on = 0, most = 0.85) {
  const w = h.J[0], d = unit([h.side * (w[0] - x), y - w[1], w[2] - z]), a = unit([dot(d, h.R[0]), dot(d, h.R[1]), dot(d, h.R[2])]), up = [0, 0.97, 0.244], c = Math.acos(clamp(dot(a, up), -1, 1)), k = Math.min(1, most / Math.max(c, 1e-3));
  h.arm = unit(add(times(up, 1 - k), a, k)); settle(h, on);
  const from = h.at(times(h.arm, -1.1)); let n = 1; for (; n < 3.4; n += 0.3) { const e = h.at(times(h.arm, -1.1 - 1.1 * n)); if (seen(...e)[1] > stage.H + 50) break; } h.long = n; h.fade = n >= 3.4 && seen(...from)[1] < stage.H * 0.5 ? 0.6 : 1; return settle(h, on);
}

/* ---------- from the tracker's points ---------- */
/** Turns 21 points in space (x right, y up, z to the viewer; of a right hand) into the numbers of a pose, and the axes of the palm: { pose, R }. */
export function read(W, out = new Float32Array(25)) {
  const y = unit(sub(add(times(W[9], 0.6), W[13], 0.4), W[0])), x0 = sub(W[17], W[5]), z = unit(cross(x0, y)), R = [cross(y, z), y, z], own = (a, b) => { const d = sub(W[b], W[a]); return unit([dot(d, R[0]), dot(d, R[1]), dot(d, R[2])]); };
  for (let f = 0; f < 4; f++) {
    const g = 5 + f * 4, a = own(g, g + 1), b = own(g + 1, g + 2), c = own(g + 2, g + 3), flat = Math.hypot(a[0], a[1]), rest = [-6, 0, 6, 13][f] * RAD, k = ease(0.35, 0.8, flat * Math.sign(a[1])), s = clamp(rest + (Math.atan2(a[0], Math.max(0.05, a[1])) - rest) * k, -0.55, 0.65);
    const bent = (d) => Math.atan2(-d[2], d[0] * Math.sin(s) + d[1] * Math.cos(s)), near = (v, to) => { while (v < to - Math.PI) v += 2 * Math.PI; while (v > to + Math.PI) v -= 2 * Math.PI; return v; }, p = bent(a), q = near(bent(b), p + 0.7), r = near(bent(c), q + 0.4);
    out[f * 3] = clamp(p, -0.5, 1.75); out[f * 3 + 1] = clamp(q - p, -0.1, 2); out[f * 3 + 2] = clamp(r - q, -0.1, 1.3); out[12 + f] = s;
  }
  [[1, 2], [2, 3], [3, 4]].forEach(([a, b], i) => out.set(own(a, b), 16 + i * 3)); return { pose: out, R };
}

/* ---------- drawing ---------- */
// Every corner looks at the bones around it: how much light they take away (open), and whether one of them stands between it and the lamp (sun).
const VS = HEAD + `layout(location=0) in vec3 p; layout(location=1) in vec2 m; layout(location=2) in vec4 n; layout(location=3) in vec2 t; layout(location=4) in uvec4 b; layout(location=5) in vec4 w;
uniform vec4 B[51], ca[${CAPS}], cb[${CAPS}], eye; uniform vec2 deep, cuff; uniform float half_; uniform bool cloth; centroid out vec3 N, E; centroid out vec2 uv; centroid out vec4 k; const vec3 L=vec3(-.449,.719,.530);
void main(){ vec3 q=p*half_, c=vec3(0.), d=vec3(0.); if(cloth && q.y<-1.1) q=vec3(q.x+(q.y+1.1)*(cuff.x-1.)*.0527,-1.1+(q.y+1.1)*cuff.x,q.z+(q.y+1.1)*(cuff.x-1.)*.252);
  for(int i=0;i<4;i++){ float a=w[i]; if(a<=0.) continue; int j=int(b[i])*3; vec4 x=B[j], y=B[j+1], z=B[j+2], s=vec4(q,1.); c+=a*vec3(dot(x,s),dot(y,s),dot(z,s)); d+=a*vec3(dot(x.xyz,n.xyz),dot(y.xyz,n.xyz),dot(z.xyz,n.xyz)); }
  d=normalize(d); float open=1., sun=1.; vec3 o=c+d*half_*.0;
  for(int i=0;i<${CAPS};i++){ vec3 a=ca[i].xyz, e=cb[i].xyz-a, g=c-a; float r2=dot(e,e), h=clamp(dot(g,e)/r2,0.,1.), r=mix(ca[i].w,cb[i].w,h); vec3 v=a+e*h-c; float l=max(length(v),r), f=dot(d,v)/l; if(f>0.) open*=1.-.62*f*r*r/(l*l);
    vec3 u=g; float de=dot(e,L), ge=dot(u,e), gl=dot(u,L), D=r2-de*de, tl=max(0.,D>1e-3 ? (de*ge-r2*gl)/D : -gl), te=clamp((ge+tl*de)/r2,0.,1.); tl=max(0.,dot(a+e*te-c,L)); float far=length(u+L*tl-e*te)/r; if(tl>r*.55) sun*=mix(1.,smoothstep(.62,1.18+.25*min(2.,tl/r/4.),far),smoothstep(.55,1.3,tl/r)); }
  k=vec4(m.x,open,sun,m.y); uv=t; N=d; E=vec3(eye.x-c.x,-c.y-eye.y,eye.z-c.z); float s=(eye.z-c.z)/eye.z; gl_Position=vec4((c.x-eye.x)/eye.x,(-c.y-eye.y)/eye.y,deep.x+deep.y*s,s); }`;
const FS = HEAD + `centroid in vec3 N, E; centroid in vec2 uv; centroid in vec4 k; uniform sampler2D skin; uniform samplerCube sky; uniform bool cloth, fine; uniform vec3 light, dye; uniform vec4 tone; uniform vec2 cuff; uniform float al, size; out vec4 o; const vec3 L=vec3(-.449,.719,.530);
vec3 around(vec3 d, float l){ vec3 c=textureLod(sky,d,l).rgb; return c*c*8.; }
float crease(vec2 u){ float a=u.x*6.2832, y=u.y*cuff.x; return (sin(y*31.+2.6*sin(a+y*7.)+1.3*sin(2.*a+1.))*.55+sin(y*17.-2.*sin(a*2.-y*4.))*.45)*smoothstep(.30,.42,u.y)*exp(-y*.9); }
float high(vec2 u){ return dot(texture(skin,u).rgb,vec3(.3,.6,.1)); }
void main(){ vec3 n=normalize(N), v=normalize(E); float ao=k.x*k.x*k.y, sun=k.z, a=1.; vec3 x;
  if(cloth){ vec3 c=dye*dye; float y=uv.y; if(fine){ vec3 px=dFdx(E), py=dFdy(E); vec2 ux=dFdx(uv), uy=dFdy(uv); if(abs(ux.x)+abs(uy.x)<.3){ float h=crease(uv), hx=crease(uv+ux)-h, hy=crease(uv+uy)-h; vec3 r1=cross(py,n), r2=cross(n,px); float d=dot(px,r1); n=normalize(abs(d)*n-sign(d)*(hx*r1+hy*r2)*tone.w*.055*size); } vec2 q=uv*vec2(320.,640.); c*=1.+.07*sin(q.x)*sin(q.y)*smoothstep(1.8,.6,fwidth(q.y)); }
    float nl=dot(n,L), nv=max(dot(n,v),0.), f=pow(1.-nv,3.); float seam=smoothstep(.010,.004,abs(y-.0)); vec3 lit=mix(vec3(.10,.088,.08),vec3(.30,.345,.42),n.y*.5+.5)*mix(.25,1.,ao)+vec3(2.25,2.12,1.92)*max(nl*.86+.14,0.)*sun*mix(ao,1.,.4)+vec3(.42,.47,.55)*max(dot(n,vec3(.80,.18,.57)),0.)*ao;
    x=c*lit+(c*.6+.05)*f*(.35+.5*ao); a=1.-smoothstep(0.,1.,(y-cuff.y)/(1.001-cuff.y)); }
  else { vec3 c=texture(skin,uv).rgb; float nail=smoothstep(.35,.75,k.w);
    if(fine){ vec3 px=dFdx(E), py=dFdy(E); vec2 ux=dFdx(uv), uy=dFdy(uv); float h=high(uv), hx=high(uv+ux)-h, hy=high(uv+uy)-h; vec3 r1=cross(py,n), r2=cross(n,px); float d=dot(px,r1); vec3 g=sign(d)*(hx*r1+hy*r2); n=normalize(abs(d)*n-g*tone.w*(1.-.7*nail)*sqrt(abs(d))*2.2); }
    c*=c; c=mix(c,c*tone.rgb,1.); float nl=dot(n,L), nv=clamp(dot(n,v),0.,1.), f=1.-nv; f=f*f*f*f*f; vec3 wr=vec3(.34,.16,.10), key=clamp((nl+wr)/(1.+wr),0.,1.); key*=mix(vec3(1.),vec3(sun)*vec3(1.,1.,1.)+(1.-sun)*vec3(.16,.05,.03),1.);
    vec3 lit=mix(vec3(.13,.098,.085),vec3(.31,.345,.41),n.y*.5+.5)*mix(vec3(.38,.20,.16),vec3(1.),ao)+vec3(2.2,2.08,1.90)*key*mix(ao,1.,.55)+(vec3(.42,.46,.53)*max(dot(n,vec3(.80,.18,.57))*.85+.15,0.)+vec3(.5,.55,.62)*max(dot(n,vec3(.25,.45,-.86)),0.))*ao;
    vec3 r=reflect(-v,n), hv=normalize(L+v); float so=clamp(ao*1.5-.3,0.,1.), nh=max(dot(n,hv),0.), sp=pow(nh,22.)*.16+pow(nh,70.)*.10; vec3 gl=around(r,mix(4.6,3.2,nail))*mix(.030,.034,nail)+around(r,mix(5.,3.2,nail))*f*mix(.42,.45,nail);
    x=c*lit+gl*so+vec3(1.,.96,.9)*sp*max(nl,0.)*4.*sun*mix(.55,.40,nail)*max(high(uv)*1.6,.35); if(nail>.5) x+=vec3(1.)*pow(nh,190.)*.30*sun*(nail*2.-1.); }
  x*=light; x=x*(1.06+x*.25)/(1.+x*.72); x=sqrt(clamp(x,0.,1.)); a*=al; o=vec4(x*a,a); }`;
const SUNNY = [1, 1, 1], BLUE = [0.16, 0.25, 0.46];
/** What models() needs to draw hands between other things: models(things, now, { among: hands([h]) }). */
export function hands(list, { light = SUNNY, dye = BLUE, alpha = 1 } = {}) {
  const box = [1e9, 1e9, -1e9, -1e9]; for (const h of list) { box[0] = Math.min(box[0], h.box[0]); box[1] = Math.min(box[1], h.box[1]); box[2] = Math.max(box[2], h.box[2]); box[3] = Math.max(box[3], h.box[3]); }
  return { box, draw(_, deep) {
    const gl = stage.gl, u = skinP.u; gl.useProgram(skinP.p); gl.bindVertexArray(M.vao); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, M.skin.t); gl.uniform1i(u.skin, 4); gl.uniform1i(u.sky, 0); gl.uniform4f(u.eye, stage.W / 2, stage.H / 2, lens.far, 0); gl.uniform2f(u.deep, deep[0], deep[1]); gl.uniform1f(u.half_, M.half);
    gl.uniform1i(u.fine, quality.level > 1 ? 1 : 0); gl.uniform4f(u.tone, 1, 1, 1, 1); gl.enable(gl.CULL_FACE);
    for (const h of list) {
      gl.frontFace(h.side < 0 ? gl.CCW : gl.CW); gl.uniform4fv(u.B, h.bone); gl.uniform4fv(u.ca, h.capA); gl.uniform4fv(u.cb, h.capB); gl.uniform1f(u.al, alpha * (h.a ?? 1)); gl.uniform1f(u.size, h.K); gl.uniform3fv(u.light, h.light || light); gl.uniform3fv(u.dye, h.dye || dye); gl.uniform2f(u.cuff, h.long, h.fade ?? 1);
      gl.uniform1i(u.cloth, 0); gl.drawElements(gl.TRIANGLES, M.parts[0][1], gl.UNSIGNED_SHORT, M.parts[0][0] * 2); if (h.sleeve) { gl.uniform1i(u.cloth, 1); gl.drawElements(gl.TRIANGLES, M.parts[1][1], gl.UNSIGNED_SHORT, M.parts[1][0] * 2); }
    }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  } };
}
/** Draws hands and nothing else. */
export function drawHands(list, now, opt = {}) { if (M && list.length) models([], now, { alpha: opt.alpha ?? 1, among: hands(list, { ...opt, alpha: 1 }) }); }

// Where the hand really ends. The tracker gives the middle of every joint, often a few pixels beside it, and nothing at all
// about the arm. For things that are worn on the hand that is not enough. So the colours on short lines across the fingers,
// the wrist and the arm are read from the camera picture, and the edge of the skin is looked for on them. The graphics
// chip reads, and the answer is collected a moment later, so nothing has to wait for it.
import { light } from "../core.js";
import { quality } from "./quality.js";
import { stage, program, HEAD, FULL, surface, dropSurface, into, forget, warm, pic, cameraPicture } from "./gl.js";

const N = 64, R = 10, TIPS = R * 5, ARMS = TIPS + 5, ROWS = ARMS + 5, N21 = 21;          // points on a line; lines: 10 across every finger, 1 beyond every tip, 5 across the arm
let T = null, prog = null, buf = null, pbo = null, bytes = null, sync = 0, asked = null, age = 0, clean = null, fine = false, worn = true;
/** edge.js can cut the hand out of the shown picture cleanly. Then its edges are looked for on that, and not between colours: light from one side makes a finger half bright and half dark, and the border between the two looks like the edge of the finger. */
export const seeWith = (f) => (clean = f);
/** The hand as it is worn: its points moved to where the skin really is, how wide everything is, how the arm lies. */
export const fit = {
  on: false, k: 1, m: 1,                                 // px per unit of the template hand; 1 or -1: the same side round as the template, or mirrored
  pts: Array.from({ length: N21 }, () => [0, 0]),
  wide: new Float32Array(5).fill(1),                     // first finger ... little finger, thumb: how wide, next to the template
  face: new Float32Array(15).fill(1),                    // which side of every bone is seen: 1 the inside, -1 the back. 0, 1 thumb, 2 to 13 fingers, 14 palm
  arm: { x: 0, y: 0, dx: 0, dy: 1, wide: 1, sure: 0 },   // middle of the wrist, the way to the elbow
  lamp: 1,                                              // how bright the room is, for things that are drawn on the hand
  solid: false,                                          // is it known which side of every finger is seen?
  tone: null,                                            // colour of the skin [r, g, b], in the light it is in now
};
const FING = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20], [1, 2, 3, 4]];
// What has been found so far, in units of the template. A finger: how far its middle lies beside the line between the tracker's points at its root, half way and at its tip (d), how wide it is (w).
// A tip: from the last point to the end of the finger (e). The arm: turned (a) and moved (c) against the hand's own direction, how wide (h).
let fings = [], tips = [], arms = [], arm = null;
const fresh = () => {
  fings = T.scans.map((rows) => ({ rows: rows.map(([a, b, t, l, r], j) => ({ a, b, t, c0: (r - l) / 2, h0: (l + r) / 2, u: j / (R - 1) })), d: [0, 0, 0], w: 1, sure: 0, len: 1 }));
  tips = T.tips.map((e) => ({ e0: e, e, sure: 0 })); arms = T.arms.map((s) => ({ d: s[0], c0: (s[2] - s[1]) / 2, h0: (s[1] + s[2]) / 2, h: (s[1] + s[2]) / 2, sure: 0, trust: 0, got: 0 })); arm = { a: 0, c: 0, h: 1 }; age = 0; fit.tone = null;
};
/** The curve through three places (root, half way, tip). */
const curve = (d, u) => d[0] * (1 - u) * (1 - 2 * u) + d[1] * 4 * u * (1 - u) + d[2] * u * (2 * u - 1);
/** template = haath.json with the places to look at. on: something is worn on the hand. If not (cutHand() alone), nothing has to be measured where edge.js finds the hand by itself. */
export function openOutline(template, on = true) { T = template; worn = on; fresh(); fit.on = false; warm(() => scan(pic.white.t, 0, 0, 0, 0)); }
export function closeOutline() { todo = null; const gl = stage.gl; if (sync) gl.deleteSync(sync); sync = 0; asked = null; dropSurface(buf); buf = null; if (pbo) gl.deleteBuffer(pbo); pbo = null; fit.on = false; }

/* ---------- reading ---------- */
const L = new Float32Array(ROWS * 4);
/** Copies the places L of the camera's picture t into a small one. */
function scan(t, sx, sy, ox, oy, only = null) {
  const gl = stage.gl; prog ||= program(FULL, HEAD + `uniform vec4 l[${ROWS}], cam, box; uniform sampler2D s, h; uniform float on; out vec4 o;
    void main(){ vec4 q=l[int(gl_FragCoord.y)]; vec2 p=q.xy+q.zw*(gl_FragCoord.x/${N / 2}.-1.), a=normalize(vec2(-q.w,q.z))*1.2, m=p*cam.xy+cam.zw; vec3 c=vec3(0.); float w=0.; for(int i=-2;i<=2;i++){ vec2 z=p+a*float(i), u=(z-box.xy)/box.zw; c+=textureLod(s,z*cam.xy+cam.zw,0.).rgb; if(on>.5&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) w+=smoothstep(.32,.62,textureLod(h,u,0.).a); }
      o=vec4(c*.2,m.x>.004&&m.x<.996&&m.y>.004&&m.y<.996?.2+.8*(on>.5?w*.2:1.):0.); }`);        // alpha: 0 not in the picture, 0.2 room ... 1 hand
  buf ||= surface(N, ROWS); if (!pbo) { pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * ROWS * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); bytes = new Uint8Array(N * ROWS * 4); }
  into(buf); gl.disable(gl.BLEND); gl.useProgram(prog.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u.s, 0); gl.uniform1i(prog.u.h, 1); gl.uniform1f(prog.u.on, only ? 1 : 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, only ? only.t : null); gl.activeTexture(gl.TEXTURE0); if (only) gl.uniform4fv(prog.u.box, only.box); gl.uniform4fv(prog.u.l, L); gl.uniform4f(prog.u.cam, sx, sy, ox, oy); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
}
function ask(P, now) {
  const c = cameraPicture(); if (!c) return; const gl = stage.gl, k = fit.k, Q = fit.pts, rows = [];
  const put = (i, x, y, dx, dy, half, info) => { L[i * 4] = x; L[i * 4 + 1] = y; L[i * 4 + 2] = dx * half; L[i * 4 + 3] = dy * half; rows[i] = { half, ...info }; };
  fings.forEach((f, j) => {
    let seen = 0; f.rows.forEach((s, i) => { const p = P[s.a], q = P[s.b], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (fit.m * -(q[1] - p[1])) / l, ny = (fit.m * (q[0] - p[0])) / l, at = s.c0 * f.w + curve(f.d, s.u), o = at * k; seen += l / (Math.hypot(T.p[s.a][0] - T.p[s.b][0], T.p[s.a][1] - T.p[s.b][1]) * k) / R; put(j * R + i, p[0] + (q[0] - p[0]) * s.t + nx * o, p[1] + (q[1] - p[1]) * s.t + ny * o, nx, ny, s.h0 * f.w * k * 2.1, { at }); });
    f.ok = seen > 0.45; const p = Q[FING[j][2]], q = tips[j].x == null ? Q[FING[j][3]] : [tips[j].x, tips[j].y], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, e = tips[j].e0 * f.w * k; put(TIPS + j, q[0] + x * e, q[1] + y * e, x, y, f.rows[R - 1].h0 * f.w * k * 1.7, {});
  });
  const g = fit.arm, nx = fit.m * -g.dy, ny = fit.m * g.dx;              // on the template the arm goes down and its right side is the right
  arms.forEach((s, j) => put(ARMS + j, g.x + g.dx * s.d * k, g.y + g.dy * s.d * k, -nx, -ny, s.h * k * 1.9, {}));
  const only = clean?.(); scan(c.t, c.sx, c.sy, c.ox, c.oy, only);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.readPixels(0, 0, N, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); into(null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); forget(); asked = { rows, k, now, fine: !!only };
}
function collect() {
  const gl = stage.gl, r = gl.clientWaitSync(sync, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return null; gl.deleteSync(sync); sync = 0; const q = asked; asked = null; if (r === gl.WAIT_FAILED) return null;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return q;
}

/* ---------- looking for the edge ---------- */
const F = new Float32Array(N * 3), S = new Float32Array((N + 1) * 3), ok = new Uint8Array(N), inL = new Float32Array(N + 1), inR = new Float32Array(N + 1), C = new Float32Array(N + 1), G = 3, skin = [0, 0, 0], got = { l: 0, r: 0, a: 0, b: 0 };
const LOG = Float32Array.from({ length: 1025 }, (_, i) => Math.log(i / 1024 + 0.06) * 0.55), feel = (r, g, b, o, i) => { const sum = 4.4 / (r + g + b + 0.06); o[i] = (r - g) * 0.707 * sum; o[i + 1] = b * 1.225 * sum; o[i + 2] = LOG[((0.3 * r + 0.6 * g + 0.1 * b) * 1024) | 0]; };            // light counts less than colour. The two numbers for the colour together weigh red, green and blue alike: a yellow wall and fair skin differ most in blue, a curtain and skin in green
const PER = Float64Array.from({ length: 766 }, (_, s) => 4.4 / (s / 255 + 0.06) / 255);             // the same division for every sum of three bytes: load() needs it for ten thousands of points a second
const sat = (s) => (s < 0.05 ? 0 : s > 0.3 ? 1 : (s - 0.05) * 4);
/** Reads a row and says for every place how much it looks like the left (inL) or the right (inR) edge of something with the colour of skin. */
function load(row, L = inL, Rr = inR, at = 0) {
  const known = !!fit.tone, k0 = skin[0], k1 = skin[1], k2 = skin[2];
  for (let i = 0, o = row * N * 4, f = 0; i < N; i++, o += 4, f += 3) {
    const r = bytes[o], g = bytes[o + 1], b = bytes[o + 2], p = PER[r + g + b], x = (r - g) * 0.707 * p, y = b * 1.225 * p, z = LOG[((0.3 * r + 0.6 * g + 0.1 * b) * 4.015686) | 0];
    F[f] = x; F[f + 1] = y; F[f + 2] = z; ok[i] = bytes[o + 3] > 25 ? 1 : 0; C[i + 1] = C[i] + Math.max(0, (bytes[o + 3] / 255 - 0.2) / 0.8); S[f + 3] = S[f] + x; S[f + 4] = S[f + 1] + y; S[f + 5] = S[f + 2] + z;
  }
  for (let e = 0; e <= N; e++) {
    if (e < G || e > N - G || !ok[e - G] || !ok[e + G - 1]) { L[at + e] = Rr[at + e] = 0; continue; } const m = e * 3, a = m - G * 3, b = m + G * 3;
    const l0 = (S[m] - S[a]) / G, l1 = (S[m + 1] - S[a + 1]) / G, l2 = (S[m + 2] - S[a + 2]) / G, r0 = (S[b] - S[m]) / G, r1 = (S[b + 1] - S[m + 1]) / G, r2 = (S[b + 2] - S[m + 2]) / G, x = l0 - r0, y = l1 - r1, z = l2 - r2, s = Math.sqrt(x * x + y * y + z * z); let l = s, r = s;
    if (known) { const dl = (l0 - k0) * (l0 - k0) + (l1 - k1) * (l1 - k1) + (l2 - k2) * (l2 - k2), dr = (r0 - k0) * (r0 - k0) + (r1 - k1) * (r1 - k1) + (r2 - k2) * (r2 - k2); if (dl < dr) l = s * 0.3; else if (dr < dl) r = s * 0.3; }
    if (fine) { const a = (C[e] - C[e - G]) / G, b = (C[e + G] - C[e]) / G, in_ = 0.3 * Math.min(a, b); l = Math.max(0, b - a) + l * in_; r = Math.max(0, a - b) + r * in_; }              // on the clean hand only the step from room to hand counts, and a little what separates two fingers that touch
    L[at + e] = l; Rr[at + e] = r;
  }
}
const finer = (q, e) => { const a = q[e - 1] || 0, b = q[e], c = q[e + 1] || 0, d = a - 2 * b + c; return d < 0 ? e + Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : e; };
/** Both edges of a finger or arm together: strong ones, that lie about as far apart as it is wide (2h) and not far from the middle. */
function pair(c, h, loose, far) {
  let best = -9, l0 = c - h, r0 = c + h; const from = Math.max(G, Math.round(c - h * 2)), to = Math.min(N - G, Math.round(c + h * 2));
  for (let l = from; l < c - h * 0.15; l++) { const a = sat(inL[l]); for (let r = Math.max(Math.ceil(c + h * 0.15), Math.round(l + h * 1.2)); r <= to && r <= l + h * 3; r++) { const w = ((r - l) / 2 / h - 1) / loose, m = ((l + r) / 2 - c) / h / far, j = a + sat(inR[r]) - 0.5 * (w * w + m * m); if (j > best) { best = j; l0 = l; r0 = r; } } }
  l0 = Math.round(l0); r0 = Math.round(r0); got.a = sat(inL[l0] || 0); got.b = sat(inR[r0] || 0); got.l = got.a ? finer(inL, l0) : l0; got.r = got.b ? finer(inR, r0) : r0; return got;
}
let turn = 0;
const own = [0, 0, 0], wall = [0, 0, 0], diff = new Float32Array(N + 1), sum = [0, 0, 0], fl = new Float32Array(R * (N + 1)), fr = new Float32Array(R * (N + 1)), D = 27, STEP = 1.4, cost = new Float32Array(R * D), from = new Int8Array(R * D), path = new Int8Array(R), WIDE = [1, 0.9, 1.1, 0.82, 1.2];
/** One finger as a whole. For every line and every place of its middle: do both edges fit? Then the best way from the root to the tip that doesn't jump. A pattern behind the finger can fool one line, but not ten in a row. */
function finger(f, j, q, dt, quick) {
  for (let i = 0; i < R; i++) load(j * R + i, fl, fr, i * (N + 1));
  const g = (i) => N / 2 / (f.rows[i].h0 * f.w * 2.1), c = N / 2; let best = -1, w = 1;                                    // g = points on the line per unit
  const run = (v) => {
    for (let i = 0; i < R; i++) {
      const s = f.rows[i], G1 = g(i), h = s.h0 * f.w * v * G1, m0 = c + s.c0 * f.w * (v - 1) * G1, o = i * (N + 1);
      for (let d = 0; d < D; d++) { const x = (d - (D >> 1)) * STEP, m = m0 + x * G1, a = Math.round(m - h), b = Math.round(m + h); let u = (a >= 0 && a <= N ? sat(fl[o + a]) : 0) + (b >= 0 && b <= N ? sat(fr[o + b]) : 0) - (x / 26) ** 2, k = 0;
        if (i) { let top = -99; for (let z = Math.max(0, d - 2); z <= Math.min(D - 1, d + 2); z++) { const t = cost[(i - 1) * D + z] - 0.05 * (z - d) ** 2; if (t > top) { top = t; k = z; } } u += top; } cost[i * D + d] = u; from[i * D + d] = k; }
    }
    let e = 0; for (let d = 1; d < D; d++) if (cost[(R - 1) * D + d] > cost[(R - 1) * D + e]) e = d; const val = cost[(R - 1) * D + e] - ((v - 1) / 0.2) ** 2 * 0.8; if (val > best) { best = val; w = v; for (let i = R - 1, d = e; i >= 0; i--) { path[i] = d; d = from[i * D + d]; } } };
  turn++; for (const v of f.sure > 0.6 ? [1, turn & 1 ? 0.9 : 1.1] : WIDE) run(v);
  // now exactly: the edges next to that way, and the smooth curve through them
  const M = [[0.02, 0, 0, 0], [0, 0.02, 0, 0], [0, 0, 0.02, 0]]; let sw = 0, wn = 0, good = 0;
  for (let i = 0; i < R; i++) {
    const s = f.rows[i], G1 = g(i), h = s.h0 * f.w * w * G1, m = c + s.c0 * f.w * (w - 1) * G1 + (path[i] - (D >> 1)) * STEP * G1, o = i * (N + 1); let l = -1, r = -1, a = 0.05, b = 0.05;
    for (let e = Math.round(m - h) - 2; e <= Math.round(m - h) + 2; e++) if (e > 0 && e < N && fl[o + e] > a) { a = fl[o + e]; l = e; } for (let e = Math.round(m + h) - 2; e <= Math.round(m + h) + 2; e++) if (e > 0 && e < N && fr[o + e] > b) { b = fr[o + e]; r = e; }
    const sa = l < 0 ? 0 : sat(a), sb = r < 0 ? 0 : sat(b), le = l < 0 ? m - h : finer(fl.subarray(o, o + N + 1), l), re = r < 0 ? m + h : finer(fr.subarray(o, o + N + 1), r), both = Math.min(sa, sb), t = Math.max(sa, sb);
    const mid = both > 0.25 ? (le + re) / 2 : sa > sb ? le + h : re - h; good += (sa + sb) / 2 / R; if (both > 0.25) { sw += (both * (re - le)) / 2 / G1 / s.h0; wn += both; }
    const y = q.rows[j * R + i].at + (mid - c) / G1 - s.c0 * f.w, B = [(1 - s.u) * (1 - 2 * s.u), 4 * s.u * (1 - s.u), s.u * (2 * s.u - 1)], W = both > 0.25 ? t : t * 0.4; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) M[a][b] += W * B[a] * B[b]; M[a][3] += W * B[a] * y; }
    if (t > 0.3) for (let e = Math.round(mid - h * 0.4); e < mid + h * 0.4; e++) { if (e < 0 || e >= N) continue; const z = ((j * R + i) * N + e) * 4; sum[0] += bytes[z]; sum[1] += bytes[z + 1]; sum[2] += bytes[z + 2]; sum.n++; }
  }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (b !== a) { const z = M[b][a] / M[a][a]; for (let c = a; c < 4; c++) M[b][c] -= z * M[a][c]; }
  f.sure += (good - f.sure) * 0.3; const k = Math.min(1, dt * 13 * quick * Math.max(0, Math.min(1, (good - 0.15) / 0.4))), top = f.rows[5].h0 * 1.1; for (let a = 0; a < 3; a++) f.d[a] += (Math.max(-top, Math.min(top, M[a][3] / M[a][a])) - f.d[a]) * k;
  if (wn > 1) f.w += (Math.max(0.65, Math.min(1.55, sw / wn)) - f.w) * Math.min(1, dt * 5 * quick);
}
/** One step of the work on a reading: 0 to 4 a finger each, 5 the arm. */
function learn(q, dt, part) {
  fine = q.fine;
  const quick = age < 0.6 ? 2.5 : 1, c = N / 2; if (part === 0) sum[0] = sum[1] = sum[2] = sum.n = 0; if (fit.tone) feel(fit.tone[0], fit.tone[1], fit.tone[2], skin, 0);
  if (part < 5) { const j = part, f = fings[j];
    if (!f.ok) { f.sure *= 0.9; tips[j].sure *= 0.9; for (let a = 0; a < 3; a++) f.d[a] *= 0.9; return; } finger(f, j, q, dt, quick); if (f.sure < 0.12) return;
    // the end of the finger. The place is taken where the colours before it are those of the finger and those behind it are those of the wall next to it. How far a colour is on the way from
    // the one to the other is what counts: so a shaded tip still belongs to a dark finger, and the bright rim of a tip in front of a window belongs to it too
    const r = q.rows[TIPS + j], s = tips[j], U = (r.half * 2) / N / q.k, W = 9; load(TIPS + j); for (let i = 0; i < 3; i++) own[i] = (S[12 * 3 + i] - S[2 * 3 + i]) / 10; diff[0] = 0; for (let i = 0; i < N; i++) { let d = 0; for (let c = 0; c < 3; c++) d += (F[i * 3 + c] - own[c]) ** 2; diff[i + 1] = diff[i] + Math.max(0, Math.min(1, (Math.sqrt(d) - 0.08) / 0.35)); }
    let w0 = 0.6, lean = 0.6 * (j < 4 ? -9 : -5); if (j < 4) for (let i = 0; i < 4; i++) if (i !== j) { w0 += tips[i].sure; lean += tips[i].sure * (tips[i].e - tips[i].e0 * fings[i].w); } lean /= w0;      // a finger that can't be told from the wall does as the others do
    let best = -9, at = c; const mid = c + lean / U, last = c + (s.e - s.e0 * f.w) / U;
    if (fine) for (let e = W; e <= N - W; e++) { if (!ok[e + W - 1]) break; const v = (2 * C[e] - C[e - W] - C[e + W]) / W - 0.0004 * (e - mid) ** 2 - 0.0004 * (e - last) ** 2; if (v > best) { best = v; at = e; } }
    else
    for (let e = W + 2; e <= N - W; e++) {
      if (!ok[e + W - 1]) break; let far = 0, v = 0; for (let i = 0; i < 3; i++) { wall[i] = (S[(e + W) * 3 + i] - S[(e + 1) * 3 + i]) / (W - 1) - own[i]; far += wall[i] ** 2; } const con = Math.sqrt(far); if (con < 0.05) continue;
      for (let i = e - W; i < e + W; i++) { const o = i * 3, p = Math.max(0, Math.min(1, ((F[o] - own[0]) * wall[0] + (F[o + 1] - own[1]) * wall[1] + (F[o + 2] - own[2]) * wall[2]) / far)); v += i < e ? -p : p; }
      v = (v / W) * (0.35 + 0.65 * Math.min(1, (con - 0.05) / 0.2)) - 0.045 * diff[e] - 0.0008 * (e - mid) ** 2 - 0.0006 * (e - last) ** 2; if (v > best) { best = v; at = e; }
    }
    const a = Math.max(0, Math.min(1, (best - 0.2) / 0.3)); s.sure += (a - s.sure) * 0.3; s.e += (s.e0 * f.w + (a > 0 ? (at - c) * U : lean) - s.e) * Math.min(1, dt * 8 * quick * Math.max(0.12, a)); return;
  }
  arms.forEach((s, j) => {
    const r = q.rows[ARMS + j]; load(ARMS + j); const px = (r.half * 2) / N, U = px / q.k, h = (s.h * q.k) / px, e = pair(c, h, s.sure > 0.5 ? 0.14 : 0.24, 0.6), both = Math.min(e.a, e.b), most = Math.max(e.a, e.b), mid = both > 0.3 ? (e.l + e.r) / 2 : e.a > e.b ? e.l + h : e.r - h;
    let like = 0, seen = 0; for (let i = Math.round(mid - h * 0.7); i <= mid + h * 0.7; i += 2) if (i >= 0 && i < N && ok[i]) { let d = 0; for (let c = 0; c < 3; c++) d += (F[i * 3 + c] - skin[c]) ** 2; like += Math.max(0, Math.min(1, (0.42 - Math.sqrt(d)) / 0.22)); seen++; } s.like = fit.tone && seen > 3 ? like / seen : 0;       // is it skin at all, or a sleeve, a table, nothing
    s.sure += (most * (0.3 + 0.7 * s.like) - s.sure) * 0.3; s.trust = (0.3 * most + 0.7 * both) * (0.25 + 0.75 * s.like); s.got = (mid - c) * U; s.h += (Math.max(s.h0 * 0.62, Math.min(s.h0 * 1.6, ((e.r - e.l) / 2) * U)) - s.h) * Math.min(1, dt * 4 * quick * both);
  });
  if (sum.n) { const n = sum.n * 255, t = fit.tone || sum.slice(0, 3).map((v) => v / n), k = fit.tone ? Math.min(1, dt * 5) : 1; for (let i = 0; i < 3; i++) t[i] += (sum[i] / n - t[i]) * k; fit.tone = t; }
  // the arm: a straight line through the middles that were found
  let w0 = 0.04, sx = 0, sy = 0, sxx = 0.04 * 60 * 60, sxy = 0, bare = 0; for (const s of arms) { bare += s.trust * s.like; const w = s.trust * s.trust, y = s.got - s.c0; w0 += w; sx += w * s.d; sy += w * y; sxx += w * s.d * s.d; sxy += w * s.d * y; }
  const D = w0 * sxx - sx * sx || 1, line = (w0 * sxy - sx * sy) / D, at0 = (sxx * sy - sx * sxy) / D; let off = 0; for (const s of arms) off += s.trust * s.trust * (s.got - s.c0 - at0 - line * s.d) ** 2; bare /= 1 + off / w0 / 60;       // places that don't lie in a line are no arm
  const pull = 0.45 / (0.45 + bare), slope = line * (1 - pull) - arm.a * pull, start = at0 * (1 - pull) - arm.c * pull, k = Math.min(1, dt * 8 * quick);       // where no skin is found the arm just goes on as the hand points
  const calm = (e, big) => quick > 1 ? 1 : 0.1 + 0.9 * Math.min(1, (e / big) ** 2);       // small doubts slowly, a real turn at once
  arm.a = Math.max(-0.8, Math.min(0.8, arm.a + Math.max(-0.5, Math.min(0.5, slope)) * k * calm(slope, 0.16))); arm.c = Math.max(-34, Math.min(34, arm.c + start * k * calm(start, 12)));
  let hw = 0, h = 0; for (const s of arms) { hw += s.sure + 0.01; h += (s.sure + 0.01) * (s.h / s.h0); } arm.h += (h / hw - arm.h) * Math.min(1, dt * 5 * quick); fit.arm.sure = Math.min(1, (w0 - 0.04) / 2);
}

/* ---------- the hand, put right ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const PAUSE = [90, 75, 50, 30, 0], STEPS = [2, 2, 3, 6, 6];                                                  // by quality level: time between two readings, and how much of the work is done in one picture
let todo = null, lastAsk = 0;
/** Call it in every frame after mirror(), with the hand of that picture. */
export function outline(hand, now, dt) {
  if (sync && !todo) { const q = collect(); if (q && hand.on && q.k > 0) { todo = { q, t: Math.min(0.2, (now - (fit.last || now - 33)) / 1000), part: 0 }; fit.last = now; } }
  if (!T) { fit.on = false; return fit; }              // the hand can be seen before the numbers about hands have come
  if (!hand.on) { if (fit.on) fresh(); fit.on = false; todo = null; return fit; }
  if (todo) for (let i = age < 0.6 ? 6 : STEPS[quality.level]; i > 0 && todo; i--) { learn(todo.q, todo.t, todo.part); if (++todo.part > 5) todo = null; }
  if (!fit.on) { fresh(); fit.lamp = 0; } fit.on = true; fit.seen = hand.pts; age += dt; const lamp = Math.max(0.42, Math.min(1.1, 0.3 + 1.6 * light.level)); fit.lamp = fit.lamp ? fit.lamp + (lamp - fit.lamp) * Math.min(1, dt * 3) : lamp; const P = hand.pts, D = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), d0 = (a, b) => Math.hypot(T.p[a][0] - T.p[b][0], T.p[a][1] - T.p[b][1]);
  const k = Math.max(D(0, 9) / d0(0, 9), (D(5, 17) / d0(5, 17)) * 0.92, 0.05), turn = (P[5][0] - P[0][0]) * (P[17][1] - P[0][1]) - (P[5][1] - P[0][1]) * (P[17][0] - P[0][0]); fit.k = k; fit.m = turn < 0 ? 1 : -1;
  const W = hand.world, face = fit.face; fit.solid = !!W; if (W) { const s = hand.right ? 1 : -1, h = unit(sub(W[5], W[17])), look = (d) => s * -unit(cross(h, d))[2]; face[14] = face[0] = face[1] = look(sub(W[9], W[0])); for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) face[2 + f * 3 + j] = look(sub(W[FING[f][j + 1]], W[FING[f][j]])); } else face.fill(1);
  // fingers
  const Q = fit.pts; for (let i = 0; i < N21; i++) { Q[i][0] = P[i][0]; Q[i][1] = P[i][1]; }
  for (let f = 0; f < 5; f++) {
    const [a, b, c, d] = FING[f], o = fings[f], w = (fit.wide[f] = o.w), at = (u) => curve(o.d, u) * k;
    const move = (i, p, q, by) => { const l = Math.hypot(P[q][0] - P[p][0], P[q][1] - P[p][1]) || 1; Q[i][0] += (fit.m * -(P[q][1] - P[p][1]) * by) / l; Q[i][1] += (fit.m * (P[q][0] - P[p][0]) * by) / l; };
    if (f < 4) { move(a, a, b, at(0) * 0.6); move(b, a, b, at(0.3) * 0.5); move(b, b, c, at(0.3) * 0.5); move(c, b, c, at(0.66) * 0.5); move(c, c, d, at(0.66) * 0.5); move(d, c, d, at(1)); }
    else { move(b, b, c, at(0) * 0.7); move(c, b, c, at(0.52) * 0.5); move(c, c, d, at(0.52) * 0.5); move(d, c, d, at(1)); }
    const l = Math.hypot(Q[d][0] - Q[c][0], Q[d][1] - Q[c][1]) || 1, e = (tips[f].e - tips[f].e0 * w) * k; tips[f].x = Q[d][0]; tips[f].y = Q[d][1]; Q[d][0] += ((Q[d][0] - Q[c][0]) / l) * e; Q[d][1] += ((Q[d][1] - Q[c][1]) / l) * e;
  }
  // arm: first as the hand points, then turned and moved to where it was found
  const l = D(0, 9) || 1, hx = (P[0][0] - P[9][0]) / l, hy = (P[0][1] - P[9][1]) / l, ca = Math.cos(arm.a), sa = Math.sin(arm.a) * -fit.m, dx = hx * ca - hy * sa, dy = hx * sa + hy * ca, g = fit.arm;
  g.dx = dx; g.dy = dy; g.x = P[0][0] + fit.m * dy * arm.c * k; g.y = P[0][1] - fit.m * dx * arm.c * k; g.wide = arm.h;
  if (!sync && !todo && (worn || !clean?.ready()) && (age < 0.6 || now - lastAsk >= PAUSE[quality.level])) { ask(P, now); lastAsk = now; } return fit;
}
/* ---------- the hand cut out ---------- */
// On the template: how far the skin goes beside the middle of every finger, at its joints and its tip (the last one is the thumb), and the palm as six thick lines [from, to, how wide there, how edge.js looks at it]
const FAT = [[31, 26.8, 24.2, 22.4], [30, 27.4, 25, 23.4], [28, 25.2, 22.6, 21.6], [27, 22.4, 20.4, 18.8], [40, 33, 26.5, 23.6]], BALLS = [[494, 640, 560, 392, 90, 39, 0], [480, 610, 500, 344, 90, 34, 0], [462, 590, 436, 368, 86, 32, 0], [440, 560, 379, 408, 81, 31, 9], [446, 520, 390, 440, 90, 50, 9], [572, 540, 530, 640, 30, 42, 0]], FIVE = [0, 5, 9, 13, 17];
let laid = null;
export const PALM = 1, FINGER = 2, THUMB = 3, ARM = 4;
/** The hand as thick lines [x0, y0, x1, y1, how wide at the one end, at the other, how edge.js looks at it, what it is (PALM, FINGER ..., 0: skin between them), how much shorter than a stretched one it is seen (0 to 1)], exactly where the skin ends,
 *  for cutOut(). Needs mirror() and outline() in every frame. */
export function silhouette() {
  const Q = fit.pts, k = fit.k, all = [], put = (a, b, r, s, kind = 0, what = 0, short = 0) => all.push([a[0], a[1], b[0] + (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.1 ? 0.1 : 0), b[1], r * k, s * k, kind, what, short]), shorter = (i, j) => Math.max(0, 1 - Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) / (Math.hypot(T.p[i][0] - T.p[j][0], T.p[i][1] - T.p[j][1]) * k)); all.plain = true; if (!fit.on) return all;
  if (!laid) {                                                                         // how much every one of the five points of the palm counts for a place on the template: least squares, worked out once
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], t = FIVE.map((i) => [T.p[i][0] / 500 - 1, T.p[i][1] / 500 - 1, 1]); for (const p of t) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += p[i] * p[j];
    const c = (i, j) => { const a = [0, 1, 2].filter((v) => v !== i), b = [0, 1, 2].filter((v) => v !== j); return ((i + j) & 1 ? -1 : 1) * (A[a[0]][b[0]] * A[a[1]][b[1]] - A[a[0]][b[1]] * A[a[1]][b[0]]); }, det = A[0][0] * c(0, 0) + A[0][1] * c(0, 1) + A[0][2] * c(0, 2);
    const w = (x, y, one) => t.map((p) => { let v = 0; const q = [x, y, one]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) v += (q[i] * c(j, i) * p[j]) / det; return v; }); laid = { balls: BALLS.map((b) => [w(b[0] / 500 - 1, b[1] / 500 - 1, 1), w(b[2] / 500 - 1, b[3] / 500 - 1, 1), b[4], b[5], b[6]]), side: w(1 / 500, 0, 0) };
  }
  const at = (w) => { let x = 0, y = 0; for (let i = 0; i < 5; i++) { x += w[i] * Q[FIVE[i]][0]; y += w[i] * Q[FIVE[i]][1]; } return [x, y]; }, sx = at(laid.side), flat = 0.62 + 0.38 * Math.min(1, Math.hypot(sx[0], sx[1]) / k);        // a palm seen from the side is narrower
  for (const [a, b, r, s, kind] of laid.balls) put(at(a), at(b), r * flat, s * flat, kind, PALM);
  for (let f = 0; f < 5; f++) {
    const [a, b, c, d] = FING[f], w = fings[f].w, r = FAT[f], l = Math.hypot(Q[d][0] - Q[c][0], Q[d][1] - Q[c][1]) || 1, e = Math.max(0, tips[f].e0 - r[3]) * w * k * Math.min(1, l / (Math.hypot(T.p[d][0] - T.p[c][0], T.p[d][1] - T.p[c][1]) * 0.9 * k)), end = [Q[d][0] + ((Q[d][0] - Q[c][0]) / l) * e, Q[d][1] + ((Q[d][1] - Q[c][1]) / l) * e];
    if (f < 4) { put(Q[a], Q[b], r[0] * w, r[1] * w, 5, FINGER, shorter(a, b)); put(Q[b], Q[c], r[1] * w, r[2] * w, 7, FINGER, shorter(b, c)); put(Q[c], end, r[2] * w, r[3] * w, 3, FINGER, shorter(c, d)); continue; }
    const off = (p, q, i, by) => { const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, o = (by * w * k * fit.m) / m; return [i[0] - (q[1] - p[1]) * o, i[1] + (q[0] - p[0]) * o]; };       // the tracker's points lie beside the middle of the thumb
    put(Q[a], off(Q[b], Q[c], Q[b], -10), r[0] * flat, r[1] * w, 21, THUMB, shorter(a, b)); put(off(Q[b], Q[c], Q[b], -10), off(Q[c], Q[d], Q[c], -6), r[1] * w, r[2] * w, 23, THUMB, shorter(b, c)); put(off(Q[c], Q[d], Q[c], -6), off(Q[c], Q[d], end, -5), r[2] * w, r[3] * w, 19, THUMB, shorter(c, d));
  }
  const way = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; for (let f = 0; f < 3; f++) { const [a, b] = FING[f], [c, d] = FING[f + 1], p = way(Q[a], Q[b], 0.24), q = way(Q[c], Q[d], 0.29); put(way(Q[a], Q[c], 0.5), way(p, q, 0.5), 25 * flat, Math.max(2, Math.min((Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.5) / k - 20, 18))); }      // the skin between two fingers
  put(Q[1], Q[5], 35 * flat, 30 * flat); put(way(Q[2], Q[1], 0.35), way(Q[5], Q[2], 0.15), 36 * flat, 30 * flat);      // the skin between the thumb and the first finger
  for (const u of [0.5, 1]) {                                                           // a thumb that lies next to that finger leaves no gap
    const p = way(Q[2], Q[3], u), dx = Q[6][0] - Q[5][0], dy = Q[6][1] - Q[5][1], q = way(Q[5], Q[6], Math.max(-0.2, Math.min(1, ((p[0] - Q[5][0]) * dx + (p[1] - Q[5][1]) * dy) / (dx * dx + dy * dy || 1)))), r = 24 * Math.min(1, (71 - Math.hypot(p[0] - q[0], p[1] - q[1]) / k) / 16); if (r > 2) put(p, q, r, r);
  }
  const g = fit.arm, down = (d) => [g.x + g.dx * d * k, g.y + g.dy * d * k], wide = 106 * armWide(280); put(down(0), down(280), 87 * armWide(0), wide, 1, ARM); if (down(280)[1] < stage.H) put(down(280), down(1000), wide, wide * 1.15, 0, ARM); return all;
}
let given = 0;
/** For a hand that is drawn and not seen: how wide its arm is, 0: look at the camera again. */
export const giveArm = (w) => { given = w; };
/** How wide the arm is at d units below the wrist, next to the template. */
export function armWide(d) { let a = arms[0]; if (given || !a) return given || 1; for (const b of arms) { if (d <= b.d) { const u = b === a ? 0 : Math.max(0, (d - a.d) / (b.d - a.d)); return known(a) * (1 - u) + known(b) * u; } a = b; } return known(a); }
const known = (s) => arm.h + (s.h / s.h0 - arm.h) * Math.min(1, s.sure * 1.2);
/** For tests: what was found. */
export const outlineDebug = () => ({ fingers: fings.map((f) => [...f.d.map((v) => +v.toFixed(1)), +f.w.toFixed(2), +f.sure.toFixed(2)]), tips: tips.map((s, j) => [+(s.e - s.e0 * fings[j].w).toFixed(1), +s.sure.toFixed(2)]), arm: arm && { a: +arm.a.toFixed(3), c: +arm.c.toFixed(1), h: +arm.h.toFixed(2), sure: +fit.arm.sure.toFixed(2) }, arms: arms.map((s) => [+(s.got || 0).toFixed(1), +(s.h / s.h0).toFixed(2), +s.sure.toFixed(2), +(s.like || 0).toFixed(2)]) });
export const outlineRows = () => ({ N, R, TIPS, ARMS, bytes: bytes ? [...bytes] : [], tips: tips.map((t) => t.e), wide: fings.map((f) => f.w), h0: fings.map((f) => f.rows[R - 1].h0) });

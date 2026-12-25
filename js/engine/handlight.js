// The player's own hand stays bright while a game darkens the room around it, for games that show the live camera (letters, drawing, fruit, balloons, ball). A dark hand in a dark room is hard to find, above all for a child.
// The light has the shape of the hand: thick lines as wide as a hand is, worked out small and with a soft rim, so it doesn't matter that a quick hand is a few pixels further on in the live picture. It never looks at the picture:
// colours left spots of the room bright and holes in the hand, and they flickered. Costs next to nothing.
//   open: openHandLight();     frame: begin(now); room(…); handLight(); … everything else …     close: closeHandLight();
import { stage, program, HEAD, flush, forget, warm, viewUniform, surface, dropSurface, into } from "./gl.js";
import { ptr } from "./pointer.js";

// how wide everything is, as part of the way from the wrist to the middle knuckle (measured on assets/khel/haath.json, like FAT and BALLS in outline.js)
const FING = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20], [1, 2, 3, 4]], FAT = [[0.101, 0.088, 0.079, 0.073, 0.035], [0.098, 0.09, 0.082, 0.077, 0.049], [0.092, 0.082, 0.074, 0.071, 0.048], [0.088, 0.073, 0.067, 0.062, 0.037], [0.131, 0.108, 0.087, 0.077, 0.021]];
const PALM = [[0.021, 0.016, 0.861, 0.015, 0.295, 0.128], [0.022, 0.136, 0.691, 0.415, 0.295, 0.111], [-0.017, 0.264, 0.346, 0.731, 0.281, 0.105], [-0.053, 0.429, -0.002, 0.985, 0.265, 0.101], [0.062, 0.454, -0.021, 0.878, 0.295, 0.164], [0.595, -0.266, 0.186, -0.182, 0.098, 0.137]];        // from and to, as steps to the first and to the last knuckle
const N = 21, n = 6 + 15 + 3 + 2 + 1, w1 = 112, h1 = 168, A = new Float32Array(n * 4), R = new Float32Array(n * 4), last = Array.from({ length: N }, () => [0, 0]), box = new Float32Array(4);
let P = null, mask = null, a = 0, at = 0, size = 100, quick = 0;
const make = () => (P ||= {
  lines: program(HEAD + `uniform vec4 view, a[${n}], r[${n}]; uniform vec2 rim; out vec2 q; flat out int i; void main(){ i=gl_InstanceID; vec4 L=a[i]; vec2 d=L.zw-L.xy; d/=max(length(d),.001); float R=max(r[i].x,r[i].y)+rim.y; vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); q=mix(L.xy-d*R,L.zw+d*R,k.x)+vec2(-d.y,d.x)*R*(k.y*2.-1.); gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`,
    HEAD + `in vec2 q; flat in int i; uniform vec4 a[${n}], r[${n}]; uniform vec2 rim; out vec4 o; void main(){ vec4 L=a[i], w=r[i]; vec2 p=q-L.xy, d=L.zw-L.xy; float h=clamp(dot(p,d)/max(dot(d,d),.001),0.,1.); o=vec4(mix(w.z,w.w,h)*(1.-smoothstep(rim.x,rim.y,length(p-d*h)-mix(w.x,w.y,h)))); }`),
  lay: program(HEAD + `uniform vec4 view, box; out vec2 u; void main(){ u=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((box.xy+u*box.zw)*view.xy+view.zw,0.,1.); }`,
    HEAD + `in vec2 u; uniform sampler2D s; uniform float al; out vec4 o; void main(){ const vec2 px=vec2(${(1 / w1).toFixed(6)},${(1 / h1).toFixed(6)}); float m=0.; for(int j=0;j<4;j++) m+=texture(s,u+(vec2(float(j&1),float(j>>1))-.5)*1.3*px).a; o=vec4(0.,0.,0.,al*m*.25); }`),
});
/** Gets the programs ready while a game is loading. */
export function openHandLight() { a = 0; make(); warm(() => { A.fill(0); R.fill(0); box.set([0, 0, 1, 1]); shape(-1, 1); lay(0); }); }
export function closeHandLight() { dropSurface(mask); mask = null; a = 0; }
function shape(r0, r1) {
  const gl = stage.gl, p = P.lines; mask ||= surface(w1, h1); into(mask, true); gl.useProgram(p.p); gl.bindVertexArray(null); gl.uniform4fv(p.u.a, A); gl.uniform4fv(p.u.r, R); gl.uniform2f(p.u.rim, r0, r1); gl.uniform4f(p.u.view, 2 / box[2], 2 / box[3], -1 - (2 * box[0]) / box[2], -1 - (2 * box[1]) / box[3]);
  gl.blendEquation(gl.MAX); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD); into(null); forget();
}
function lay(k) { const gl = stage.gl, p = P.lay; flush(); gl.useProgram(p.p); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mask.t); viewUniform(p.u.view); gl.uniform4fv(p.u.box, box); gl.uniform1f(p.u.al, k); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); forget(); }
/** Right after room(): takes the darkness away where the hand is. k: how much of it. */
export function handLight(k = 0.9) {
  const dt = Math.min(0.1, Math.max(0, (stage.t - at) / 1000)); at = stage.t; a += ((ptr.on ? 1 : 0) - a) * (1 - Math.exp(-dt / (ptr.on ? 0.1 : 0.25))); if (a < 0.02) return;        // it goes slowly: when the tracker loses the hand for a moment, nothing flickers
  if (ptr.on) for (let i = 0; i < N; i++) { last[i][0] = ptr.pts[i][0]; last[i][1] = ptr.pts[i][1]; } const H = last, o = H[0], far = (i, j) => Math.hypot(H[i][0] - H[j][0], H[i][1] - H[j][1]), over = far(5, 17) / 0.659, g = Math.max(far(0, 9), over * 0.95);        // a hand that leans towards the camera is shorter, not thinner
  size += (g - size) * Math.min(1, dt * 12 + (a < 0.2 ? 1 : 0)); quick += ((ptr.on ? Math.hypot(ptr.cvx, ptr.cvy) : 0) - quick) * Math.min(1, dt * 8);
  const S = size, flat = 0.62 + 0.38 * Math.min(1, over / S), r0 = -0.025 * S, r1 = S * (0.065 + Math.min(0.08, (quick / stage.W) * 0.05)); let m = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const put = (ax, ay, bx, by, s0, s1, a0 = 1, a1 = 1) => { const i = m++ * 4, f = Math.max(s0, s1) * S + r1; if (Math.abs(bx - ax) + Math.abs(by - ay) < 0.1) bx += 0.1; A[i] = ax; A[i + 1] = ay; A[i + 2] = bx; A[i + 3] = by; R[i] = s0 * S; R[i + 1] = s1 * S; R[i + 2] = a0; R[i + 3] = a1; x0 = Math.min(x0, ax - f, bx - f); x1 = Math.max(x1, ax + f, bx + f); y0 = Math.min(y0, ay - f, by - f); y1 = Math.max(y1, ay + f, by + f); };
  const ux = H[5][0] - o[0], uy = H[5][1] - o[1], vx = H[17][0] - o[0], vy = H[17][1] - o[1], way = (i, j, u) => [H[i][0] + (H[j][0] - H[i][0]) * u, H[i][1] + (H[j][1] - H[i][1]) * u], line = (p, q, s0, s1) => put(p[0], p[1], q[0], q[1], s0, s1);
  for (const [a0, b0, a1, b1, s0, s1] of PALM) put(o[0] + ux * a0 + vx * b0, o[1] + uy * a0 + vy * b0, o[0] + ux * a1 + vx * b1, o[1] + uy * a1 + vy * b1, s0 * flat, s1 * flat);
  FING.forEach(([p, q, r, t], f) => { const F = FAT[f], l = far(r, t) || 1, e = Math.min(F[4] * S, l) * 0.5 / l; line(H[p], H[q], F[0], F[1]); line(H[q], H[r], F[1], F[2]); put(H[r][0], H[r][1], H[t][0] + (H[t][0] - H[r][0]) * e, H[t][1] + (H[t][1] - H[r][1]) * e, F[2], F[3]); });
  for (let f = 0; f < 3; f++) { const p = way(FING[f][0], FING[f][1], 0.24), q = way(FING[f + 1][0], FING[f + 1][1], 0.29), c = way(FING[f][0], FING[f + 1][0], 0.5); put(c[0], c[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.082 * flat, 0.04); }        // the skin between two fingers
  line(H[1], H[5], 0.115 * flat, 0.098 * flat); line(way(2, 1, 0.35), way(5, 2, 0.15), 0.118 * flat, 0.098 * flat);                                                                                   // and between the thumb and the first finger
  const dx = o[0] - (H[5][0] + H[9][0] + H[13][0] + H[17][0]) / 4, dy = o[1] - (H[5][1] + H[9][1] + H[13][1] + H[17][1]) / 4; put(o[0], o[1], o[0] + dx * 1.4, o[1] + dy * 1.4, 0.27 * flat, 0.3 * flat, 1, 0);        // the arm, darker and darker
  box.set([x0, y0, x1 - x0, y1 - y0]); flush(); shape(r0, r1); lay(k * a);
}

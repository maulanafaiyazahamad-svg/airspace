// Real 3D things on the stage: fruit, balls, bricks. Each one is a skin made of rings, an inside for when it is
// cut in two, and small parts like a stem or a leaf. All their pictures sit in one sheet, the light is one small
// picture, and there is no depth buffer: a thing is round, so its far side is simply left out. Ten things turning in
// the air cost about as much as ten pictures. Edges are softened in the shader, because the stage has no antialiasing.
//
// In a thing's own space x goes right, y away, z up, and its size is about 1 from the middle to the edge. A cut goes
// through x = 0: part -1 is the half with x < 0, part 1 the other one.
import { program, HEAD, flush, forget, viewUniform, stage, tryOut } from "./gl.js";
import { bytes, json } from "./assets.js";
import { quality } from "./quality.js";

let P = null, light = null;
const VS = HEAD + `layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 s; layout(location=3) in vec2 t;
uniform mat3 R; uniform vec4 view; uniform vec3 at; uniform vec2 edge; out vec3 N; out vec2 uv; out vec2 e;
void main(){ vec3 q=R*p; N=R*n.xyz; uv=t; e=vec2(n.w, edge.x>.5 ? 1. : edge.y>.5 ? smoothstep(.12,-.06,(R*s.xyz).z) : 0.); vec2 c=at.xy+vec2(q.x,-q.y)*at.z*(1.+q.z*.09); gl_Position=vec4(c*view.xy+view.zw,0.,1.); }`;
// g: sharp shine, wide shine, how much the pattern stands out, two-sided. tint: colour laid over it, and how much. lamp: how strong the light is, and how bright the dark side. dye: colours a white skin; where the skin is see-through it stays white, that is how letters get onto balloons
const FS = HEAD + `in vec3 N; in vec2 uv; in vec2 e; uniform sampler2D s, l; uniform vec4 g, tint; uniform vec3 dye; uniform vec2 lamp; uniform float al; out vec4 o;
void main(){ vec4 k=texture(s,uv); vec3 c=k.rgb*dye+1.-k.a, n=normalize(N); if(g.w>.5 && n.z<0.) n=-n; float a=g.w>.5 ? 1. : clamp(n.z/max(fwidth(n.z),.002),0.,1.);
  a*=mix(1.,clamp(e.x/max(fwidth(e.x),.0005),0.,1.),e.y); if(g.z>0.){ float h=dot(c,vec3(.3,.5,.2)); n.xy-=clamp(vec2(dFdx(h),dFdy(h))*g.z,-.5,.5); n=normalize(n); }
  vec4 m=texture(l,n.xy*.47+.5); c*=c; vec3 q=c*mix(vec3(.62,.74,.98),vec3(1.12,1.03,.90),m.r)*(m.r*lamp.x+lamp.y)+vec3(1.,.98,.94)*(m.g*g.x+m.b*g.y)*(.55+.45*m.a)+c*m.a*.35;
  q=sqrt(q/(1.+max(max(q.r,q.g),q.b)*.10)); q=mix(q,tint.rgb,tint.a); a*=al; o=vec4(q*a,a); }`;

/* ---------- the light, like in a photo studio: a big soft window top left, a narrow one right, a bright rim ---------- */
function studio() {
  const n = 96, d = new Uint8Array(n * n * 4), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const box = (r, D, T, B, w, h, soft) => { const k = r[0] * D[0] + r[1] * D[1] + r[2] * D[2]; if (k <= 0.05) return 0; const x = Math.abs((r[0] * T[0] + r[1] * T[1] + r[2] * T[2]) / k), y = Math.abs((r[0] * B[0] + r[1] * B[1] + r[2] * B[2]) / k); return (1 - ss(w - soft, w + soft, x)) * (1 - ss(h - soft, h + soft, y)); };
  const axes = (D) => { const L = Math.hypot(...D); D = D.map((v) => v / L); const T = [D[2], 0, -D[0]], t = Math.hypot(...T); T[0] /= t; T[2] /= t; return [D, T, [D[1] * T[2] - D[2] * T[1], D[2] * T[0] - D[0] * T[2], D[0] * T[1] - D[1] * T[0]]]; };
  const [A, At, Ab] = axes([-0.52, 0.66, 0.54]), [C, Ct, Cb] = axes([0.86, 0.28, 0.32]);
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i += 4) {
    let x = ((k + 0.5) / n - 0.5) / 0.47, y = ((j + 0.5) / n - 0.5) / 0.47; const q = Math.hypot(x, y); if (q > 0.999) { x *= 0.999 / q; y *= 0.999 / q; } const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const r = [2 * z * x, 2 * z * y, 2 * z * z - 1], key = Math.max(0, (x * A[0] + y * A[1] + z * A[2] + 0.42) / 1.42), fill = Math.max(0, x * C[0] + y * C[1] + z * C[2]);
    const lit = 0.74 * key ** 1.35 + 0.13 * fill + 0.15 * (y * 0.5 + 0.5) + 0.05, edge = (1 - z) ** 3;
    const window = box(r, A, At, Ab, 0.42, 0.5, 0.05) * (0.86 + 0.14 * ss(-0.6, 0.6, r[1])), strip = box(r, C, Ct, Cb, 0.16, 0.62, 0.07) * 0.45, wide = Math.max(0, r[0] * A[0] + r[1] * A[1] + r[2] * A[2]) ** 9 + 0.35 * Math.max(0, r[0] * C[0] + r[1] * C[1] + r[2] * C[2]) ** 14;
    d[i] = 255 * Math.min(1, lit * (1 - 0.22 * edge)); d[i + 1] = 255 * Math.min(1, window + strip + edge * 0.3 * Math.max(0, y * 0.6 + 0.5)); d[i + 2] = 255 * Math.min(1, wide); d[i + 3] = 255 * Math.min(1, edge * (0.45 + 0.55 * Math.max(0, y + 0.3)));
  }
  const gl = stage.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  forget(); return t;
}

/* ---------- shapes ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** A round thing from its unit ball: f(x, y, z, a, b) gives the place of the skin; a = angle from the top, b = around. Cut from top to bottom. */
export const round = (f, { nu = 40, nv = 20 } = {}) => ({ nu, nv, long: true, at: (u, v) => { const a = v * Math.PI, b = (u - 0.25) * 2 * Math.PI, s = Math.sin(a); return f(s * Math.cos(b), s * Math.sin(b), Math.cos(a), a, b); } });
/** A long thing: mid(t) = its middle line, thick(t, c) = its radius; cut across. */
export const bar = (mid, thick, { nu = 24, nv = 28 } = {}) => ({ nu, nv, long: false, at: (u, v) => { const c = (u - 0.25) * 2 * Math.PI, m = mid(v), d = unit(sub(mid(Math.min(1, v + 0.01)), mid(Math.max(0, v - 0.01)))), up = unit(cross([0, 1, 0], d)), r = thick(v, c), k = Math.cos(c) * r, h = Math.sin(c) * r; return [m[0] + up[0] * h, m[1] + k, m[2] + up[2] * h]; } });

/** Collects things into one piece of the phone's graphics memory. add() then done(). */
export function workshop(at, W, H) {
  const V = [], I = []; let n = 0;
  const vert = (p, m, e, s, u, v) => { V.push([p, m, e, s, u, v]); return n++; };
  const tri = (a, b, c) => { const A = V[a][0], g = cross(sub(V[b][0], A), sub(V[c][0], A)), m = V[a][1], q = V[b][1], r = V[c][1]; if (g[0] * (m[0] + q[0] + r[0]) + g[1] * (m[1] + q[1] + r[1]) + g[2] * (m[2] + q[2] + r[2]) < 0) I.push(a, c, b); else I.push(a, b, c); };
  const rect = (name) => at[name] || [0, 0, 1, 1], tu = (r, u) => (r[0] + 0.5 + u * (r[2] - 1)) / W, tv = (r, v) => (r[1] + 0.5 + v * (r[3] - 1)) / H;
  const normal = (f, u, v) => { const e = 0.004, v0 = Math.min(0.985, Math.max(0.015, v)); return unit(cross(sub(f(u + e, v0), f(u - e, v0)), sub(f(u, v0 + e), f(u, v0 - e)))); };
  const out = (f, u, v, c) => { const m = normal(f, u, v), p = f(u, v); return m[0] * (p[0] - c[0]) + m[1] * (p[1] - c[1]) + m[2] * (p[2] - c[2]) < 0 ? -1 : 1; };
  /** One thing: its shape, the names of its pictures, and more parts. dish: how deep the inside is hollow. shape.uv(u, v) says which place of the picture lies there, if not simply u, v. */
  function add(shape, skin, inside, { parts = [], dish = 0 } = {}) {
    const { nu, nv, long, at: f } = shape, S = rect(skin), C = rect(inside), thing = {}, sides = [-1, 1], edge = {};
    for (const side of sides) {
      const u0 = long ? (side > 0 ? 0 : 0.5) : 0, u1 = long ? u0 + 0.5 : 1, v0 = long || side < 0 ? 0 : 0.5, v1 = long || side > 0 ? 1 : 0.5, cu = long ? nu / 2 : nu, cv = long ? nv : nv / 2, rows = [], start = I.length;
      const mid = f(0.3, 0.5).map((q, i) => (q + f(0.8, 0.5)[i]) / 2), sg = out(f, 0.37, 0.5, mid);
      for (let j = 0; j <= cv; j++) { const row = []; for (let i = 0; i <= cu; i++) { const u = u0 + ((u1 - u0) * i) / cu, v = v0 + ((v1 - v0) * j) / cv, m = normal(f, u, v).map((q) => q * sg), e = long ? Math.min(i, cu - i, 1) : side < 0 ? Math.min(cv - j, 1) : Math.min(j, 1); const [su, sv] = shape.uv ? shape.uv(u, v) : [u, v]; row.push(vert(f(u, v), m, e, [0, 0, 1], tu(S, su), tv(S, sv))); } rows.push(row); }
      for (let j = 0; j < cv; j++) for (let i = 0; i < cu; i++) { const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i], d = rows[j + 1][i + 1]; tri(a, b, c); tri(b, d, c); }
      thing[side < 0 ? "skinL" : "skinR"] = [start, I.length - start];
      const ring = []; if (long) { for (let j = 0; j <= cv; j++) ring.push(rows[j][0]); for (let j = cv - 1; j > 0; j--) ring.push(rows[j][cu]); } else for (let i = 0; i < cu; i++) ring.push(rows[side < 0 ? cv : 0][i]);
      edge[side] = ring;
    }
    if (inside) for (const side of sides) {          // the inside, seen from the cut: L looks towards +x, R towards -x
      const start = I.length, ring = edge[side].map((i) => V[i]), c = ring.reduce((q, r) => [q[0] + r[0][0], q[1] + r[0][1], q[2] + r[0][2]], [0, 0, 0]).map((q) => q / ring.length), look = -side, steps = dish ? [0, 0.18, 0.34, 0.48, 0.58, 0.64, 0.672, 0.7, 1] : [0, 1], rows = [];
      const deep = (k) => (dish ? dish * Math.sqrt(Math.max(0, 1 - (k / 0.672) ** 2)) : 0);
      for (const k of steps) rows.push(ring.map((r) => {
        const d = sub(r[0], c), t = Math.atan2(d[2], d[1] * look), w = unit([0, d[1], d[2]]), hollow = dish && k < 0.69 ? Math.min(3, (dish * k) / 0.45 / Math.sqrt(Math.max(0.02, 1 - (k / 0.672) ** 2))) : 0, tilt = hollow ? -hollow : 0.3 * k;
        return vert([c[0] + d[0] * k - look * deep(k), c[1] + d[1] * k, c[2] + d[2] * k], unit([look, w[1] * tilt, w[2] * tilt]), 1 - k, r[1], tu(C, 0.5 + 0.499 * k * Math.cos(t)), tv(C, 0.5 - 0.499 * k * Math.sin(t)));
      }));
      for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; if (k) tri(rows[k][i], rows[k][j], rows[k + 1][i]); tri(rows[k][j], rows[k + 1][j], rows[k + 1][i]); }
      thing[side < 0 ? "capL" : "capR"] = [start, I.length - start];
    }
    const start = I.length; for (const p of parts) p({ vert, tri, tu, tv, rect }); thing.parts = [start, I.length - start]; return thing;
  }
  function done(sheet) {
    const gl = stage.gl, buf = new ArrayBuffer(n * 24), F = new Float32Array(buf), B = new Int8Array(buf), T = new Uint16Array(buf), c = (q) => Math.max(-127, Math.min(127, Math.round(q * 127)));
    V.forEach(([p, m, e, s, u, v], i) => { F.set(p, i * 6); const b = i * 24; B.set([c(m[0]), c(m[1]), c(m[2]), c(e), c(s[0]), c(s[1]), c(s[2]), 0], b + 12); T[i * 12 + 10] = u * 65535; T[i * 12 + 11] = v * 65535; });
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    for (const [i, k, type, norm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.BYTE, true, 16], [3, 2, gl.UNSIGNED_SHORT, true, 20]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, type, norm, 24, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null);
    P ||= program(VS, FS); light ||= studio(); for (const cull of [true, false]) tryOut(P, { cull }); return { vao, vb, ib, t: sheet.t, count: n };
  }
  return { add, done };
}
/* small parts */
/** A stem along points [x, y, z], r = radius, look = name of its colour */
export const stalk = (pts, r, look, thin = 1) => ({ vert, tri, tu, tv, rect }) => { const q = rect(look), rows = pts.map((p, i) => { const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), a = unit(cross(d, [0.02, 1, 0.03])), b = cross(d, a), R = r * (1 + (thin - 1) * (i / (pts.length - 1))); return Array.from({ length: 7 }, (_, k) => { const t = (k / 6) * 6.2832, m = [0, 1, 2].map((j) => a[j] * Math.cos(t) + b[j] * Math.sin(t)); return vert(p.map((v, j) => v + m[j] * R), m, 1, [0, 0, 1], tu(q, 0.5), tv(q, 0.5)); }); });
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 6; k++) { tri(rows[i][k], rows[i][k + 1], rows[i + 1][k]); tri(rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]); } const e = rows[rows.length - 1], p = pts[pts.length - 1], d = unit(sub(p, pts[pts.length - 2])), c = vert(p.map((v, j) => v + d[j] * r * 0.3), d, 1, [0, 0, 1], tu(q, 0.5), tv(q, 0.5)); for (let k = 0; k < 6; k++) tri(e[k], e[k + 1], c); };
/** A leaf from `from`, in direction `dir`, bending down; look = "leaf" or the name of a colour */
export const leaf = (from, dir, L, W, { bend = 0.5, look = "leaf", point = 1, up = [0, 0, 1] } = {}) => ({ vert, tri, tu, tv, rect }) => { const q = rect(look), d = unit(dir), s = unit(cross(d, up)), h = cross(s, d), rows = [], N = 7;
  for (let i = 0; i <= N; i++) { const u = i / N, w = W * Math.max(0.02, Math.sin(Math.PI * Math.min(1, u ** 0.8 * 0.96 + 0.04)) ** point), x = L * u, z = -bend * L * u * u, row = []; for (let k = -1; k <= 1; k++) { const y = k * w, zz = z + 0.35 * w * k * k, p = [0, 1, 2].map((j) => from[j] + d[j] * x + s[j] * y + h[j] * zz), m = unit([0, 1, 2].map((j) => h[j] + d[j] * 2 * bend * u - s[j] * 0.55 * k)); row.push(vert(p, m, 1 - Math.abs(k), [0, 0, 1], tu(q, 0.02 + 0.96 * u), tv(q, 0.5 + 0.48 * k))); } rows.push(row); }
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { tri(rows[i][k], rows[i][k + 1], rows[i + 1][k]); tri(rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]); } };

/* ---------- the sheet with all skins ---------- */
export async function skins(path) {
  const [data, at] = await Promise.all([bytes(path + ".webp"), json(path + ".json")]), blob = new Blob([data], { type: "image/webp" }); let b = await createImageBitmap(blob, { premultiplyAlpha: "none" }); const w = b.width, h = b.height;
  if (quality.level < 2) { try { const s = await createImageBitmap(b, { resizeWidth: w >> 1, resizeHeight: h >> 1, resizeQuality: "medium" }); b.close?.(); b = s; } catch {} }      // half as fine where memory is short
  const gl = stage.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MAX_LEVEL, 3]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  b.close?.(); forget(); return { t, at, w, h };
}
export function dropSkins(s) { if (s?.t) { stage.gl.deleteTexture(s.t); s.t = null; } }
export function dropSolids(m) { if (!m) return; const gl = stage.gl; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); }

/* ---------- drawing ---------- */
let now = null; const LAMP = [2.1, 0.13];
/** Between solids(set) and solidsEnd() only solid() may draw. */
export function solids(set) {
  const gl = stage.gl; flush(); now = set; gl.useProgram(P.p); gl.bindVertexArray(set.vao);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, light); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, set.t); gl.uniform1i(P.u.s, 0); gl.uniform1i(P.u.l, 1); viewUniform(P.u.view); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW);
}
export function solidsEnd() { const gl = stage.gl; gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); now = null; forget(); }
/** which: 0 the whole thing, -1 or 1 one half. R: see turned(). gloss = [sharp, wide, pattern stands out], tint = [r, g, b, amount], dye = 0xrrggbb, lamp = [light, dark side] */
export function solid(thing, which, x, y, size, R, gloss, alpha = 1, tint = null, dye = 0xffffff, lamp = LAMP) {
  const gl = stage.gl, u = P.u, run = ([a, n]) => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, a * 2), bump = quality.level > 0 ? gloss[2] || 0 : 0;
  gl.uniformMatrix3fv(u.R, false, R); gl.uniform3f(u.at, x, y, size); gl.uniform1f(u.al, alpha); if (tint) gl.uniform4f(u.tint, tint[0], tint[1], tint[2], tint[3]); else gl.uniform4f(u.tint, 0, 0, 0, 0); gl.uniform3f(u.dye, ((dye >> 16) & 255) / 255, ((dye >> 8) & 255) / 255, (dye & 255) / 255); gl.uniform2f(u.lamp, lamp[0], lamp[1]);
  const extra = which <= 0 && thing.parts[1] > 0, parts = () => { gl.uniform4f(u.g, 0.12, 0.10, 0, 1); gl.uniform2f(u.edge, 1, 0); gl.disable(gl.CULL_FACE); run(thing.parts); gl.enable(gl.CULL_FACE); };
  if (extra && R[8] < 0) parts();                    // the stem points away: it is behind
  if (which === 0) { gl.uniform4f(u.g, gloss[0], gloss[1], bump, 0); gl.uniform2f(u.edge, 0, 0); run([thing.skinL[0], thing.skinL[1] + thing.skinR[1]]); }
  else {
    const open = -which * R[2] > 0;                  // does the cut face look at us?
    if (open) { gl.uniform4f(u.g, 0.05, 0.07, bump * 0.5, 0); gl.uniform2f(u.lamp, 1.35, 0.5); gl.uniform2f(u.edge, 0, 1); run(which < 0 ? thing.capL : thing.capR); }
    gl.uniform4f(u.g, gloss[0], gloss[1], bump, 0); gl.uniform2f(u.lamp, lamp[0], lamp[1]); gl.uniform2f(u.edge, open ? 0 : 1, 0); run(which < 0 ? thing.skinL : thing.skinR);
  }
  if (extra && R[8] >= 0) parts();
}

/* ---------- turning ---------- */
/** A turn is nine numbers: where the thing's own x, y and z point on the screen (right, up, towards us). */
export const turned = (x = [1, 0, 0], z = [0, 1, 0]) => { const y = cross(z, x); return new Float32Array([...x, ...y, ...z]); };
/** Turn R by w (radians per second around right, up, towards us) for dt seconds. */
export function spin(R, wx, wy, wz, dt) {
  const a = Math.hypot(wx, wy, wz) * dt; if (a < 1e-6) return R; const k = dt / a, x = wx * k, y = wy * k, z = wz * k, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 9; i += 3) { const p = R[i], q = R[i + 1], r = R[i + 2], d = (x * p + y * q + z * r) * (1 - c); R[i] = p * c + (y * r - z * q) * s + x * d; R[i + 1] = q * c + (z * p - x * r) * s + y * d; R[i + 2] = r * c + (x * q - y * p) * s + z * d; }
  return R;
}
/** The turn whose own x points along (x, y) on the screen and which is otherwise as close to R as possible. */
export function aligned(R, x, y, lean = 0) {
  const c = Math.cos(lean), X = [x * c, y * c, Math.sin(lean)], z = [R[6], R[7], R[8]], d = z[0] * X[0] + z[1] * X[1] + z[2] * X[2]; let Z = [z[0] - X[0] * d, z[1] - X[1] * d, z[2] - X[2] * d]; if (Math.hypot(...Z) < 0.15) Z = [-y, x, 0]; return turned(X, unit(Z));
}

// Lines of light: letters, drawings and trails. A line is a smooth tube with a real edge, so it can
// look like glass, neon, ribbon or paint. Finished drawings are kept on a layer and cost nothing more.
import { stage, program, HEAD, viewUniform, flush, forget } from "./gl.js";

const K = 1.18;                                             // the tube's quads are a little wider than the tube
let P = null;
const VS = HEAD + `layout(location=0) in vec2 p; layout(location=1) in vec2 k; layout(location=2) in vec2 n; layout(location=3) in float s;
uniform vec4 view; uniform vec4 move; out vec2 vk, vn, vp; out float vs;
void main(){ vk=k; vn=n; vs=s; vec2 q=p*move.z+move.xy; vp=q; gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`;
const FS = HEAD + `in vec2 vk, vn, vp; in float vs; out vec4 o;
uniform float R, t, a; uniform vec2 lit; uniform int kind, glowing; uniform vec3 c0, c1; uniform vec3 lamp;
float h(float x){ return fract(sin(x*12.9898)*43758.5453); }
float h2(vec2 x){ return fract(sin(dot(x,vec2(12.9898,78.233)))*43758.5453); }
vec3 hue(float x){ return clamp(abs(mod(x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
void main(){
  float d=length(vk), aa=max(fwidth(d),.02), body=1.-smoothstep(1.-aa*1.4,1.,d); if(d>1.02) discard;
  float z=sqrt(max(0.,1.-d*d)); vec3 N=vec3(vn*vk.x+vec2(-vn.y,vn.x)*vk.y,z);
  float on=1.-smoothstep(lit.x-3.,lit.x+3.,vs); on*=step(lit.y,vs);
  vec3 T=vec3(-vn.y,vn.x,0.), H=vec3(-.42,-.6,.72); H=normalize(H-T*dot(H,T)*.93);            // a window's reflection runs along the glass
  float sp=pow(max(dot(N,H),0.),110.), rim=pow(1.-z,2.);
  vec3 c=mix(c0,c1,.5+.5*sin(vs*.006+t*.8));
  if(kind==1){ c=hue(fract(vs*.0016-t*.05)); c=mix(c,vec3(1.),.12); }                       // rainbow
  if(kind==0||kind==1){                                                                     // neon in a glass tube
    float hot=exp(-d*d*9.), gas=.94+.06*sin(vs*.09-t*11.)*sin(vs*.031+t*5.);
    if(glowing==1){ o=vec4(c*(.55+.6*hot)*on*body*a,0.); return; }
    float w=1.-smoothstep(0.,170.,length(vp-lamp.xy)); w*=w*lamp.z;
    vec3 glass=vec3(.74,.87,1.)*(.09+.60*rim)+sp*.9+c*w*(.22+1.1*rim)+w*sp; float ga=.13+.52*rim+sp*.8+w*.25;
    vec3 neon=(c*(.50+.62*z)+vec3(1.)*(hot*.95+.16*exp(-d*d*2.2)))*gas+sp*.55+vec3(.8,.9,1.)*rim*.16;
    o=vec4(mix(glass,neon,on),mix(min(ga,1.),1.,on))*body*a; o.rgb=min(o.rgb,vec3(1.)); return; }
  if(kind==2){                                                                              // glossy paint, thick as toothpaste
    float df=.42+.62*max(dot(N,normalize(vec3(-.4,-.6,.8))),0.); vec3 p=c*df+pow(max(dot(N,normalize(vec3(-.35,-.55,.85))),0.),38.)*.85+c*rim*.22;
    if(glowing==1){ o=vec4(0.); return; } o=vec4(p,1.)*body*a; return; }
  if(kind==3){                                                                              // glitter
    vec2 g=floor(vp*.55); float b=h2(g), tw=pow(.5+.5*sin(t*(3.+5.*b)+b*40.),6.); float f=smoothstep(.35,1.,b)*(1.-d*.55);
    if(glowing==1){ o=vec4(c*f*tw*body*a*.9,0.); return; } vec3 p=c*(.35+.45*z)+vec3(1.)*f*tw*1.1+c*f*.5; o=vec4(min(p,1.),1.)*body*a; return; }
  if(kind==4){                                                                              // chalk
    if(glowing==1){ o=vec4(0.); return; } float g=h2(floor(vp*1.1)), e=1.-smoothstep(.45+.5*g,1.,d); float m=e*smoothstep(.12,.42,g+.35*(1.-d)); o=vec4(c*.96,1.)*m*a*.92; return; }
  o=vec4(c,1.)*body*a; }`;

/* ---------- shapes ---------- */
/** Even steps along a line of points. */
export function even(pts, step) {
  const out = [[pts[0][0], pts[0][1]]]; let left = step;
  for (let i = 1; i < pts.length; i++) {
    let [ax, ay] = pts[i - 1]; const [bx, by] = pts[i]; let L = Math.hypot(bx - ax, by - ay);
    while (L >= left && L > 0) { const f = left / L; ax += (bx - ax) * f; ay += (by - ay) * f; out.push([ax, ay]); L -= left; left = step; }
    left -= L;
  }
  const e = pts[pts.length - 1], l = out[out.length - 1]; if (Math.hypot(e[0] - l[0], e[1] - l[1]) > step * 0.3 || out.length === 1) out.push([e[0], e[1]]);
  return out;
}
/** Bends sharp corners, the way a glass tube is bent. */
export function bend(pts, r) {
  if (pts.length < 3) return pts; const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [x, y] = pts[i], [bx, by] = pts[i + 1], la = Math.hypot(x - ax, y - ay), lb = Math.hypot(bx - x, by - y);
    const turn = Math.abs(Math.atan2((x - ax) * (by - y) - (y - ay) * (bx - x), (x - ax) * (bx - x) + (y - ay) * (by - y)));
    if (turn < 0.35 || la < 1 || lb < 1) { out.push([x, y]); continue; }
    const k = Math.min(r, la * 0.48, lb * 0.48), p = [x - ((x - ax) / la) * k, y - ((y - ay) / la) * k], q = [x + ((bx - x) / lb) * k, y + ((by - y) / lb) * k];
    for (let j = 0; j <= 7; j++) { const u = j / 7, v = 1 - u; out.push([v * v * p[0] + 2 * v * u * x + u * u * q[0], v * v * p[1] + 2 * v * u * y + u * u * q[1]]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
/** Points of a letter as a smooth curve; real corners stay corners. */
export function curve(p) {
  const n = p.length; if (n < 3) return p; const sharp = [0], out = [p[0]];
  for (let i = 1; i < n - 1; i++) { const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]); let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.62) sharp.push(i); }
  sharp.push(n - 1);
  for (let q = 1; q < sharp.length; q++) {
    const s = sharp[q - 1], e = sharp[q];
    for (let i = s; i < e; i++) {
      const a = p[Math.max(s, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(e, i + 2)], m = e - s < 2 ? 1 : 5;
      for (let j = 1; j <= m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
    }
  }
  return out;
}
export const lengthOf = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/** A smooth curve through shaky points. */
export function calm(pts, rounds = 2) {
  let p = pts; for (let k = 0; k < rounds; k++) { if (p.length < 3) return p; const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) o.push([(p[i - 1][0] + p[i][0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + p[i][1] * 2 + p[i + 1][1]) / 4]); o.push(p[p.length - 1]); p = o; } return p;
}

/* ---------- meshes ---------- */
const FL = 7;
function strip(out, pts, R, s0, wide) {
  const n = pts.length; let s = s0;
  const add = (x, y, kx, ky, nx, ny, sd) => out.push(x, y, kx, ky, nx, ny, sd);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], [x, y] = pts[i];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; const nx = -ty, ny = tx, r = (wide ? R * wide(i / Math.max(1, n - 1), i) : R) * K;
    if (i) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    if (i === 0) { const cx = x - tx * r, cy = y - ty * r; if (out.length) { const p = out.length - FL; for (let j = 0; j < FL; j++) out.push(out[p + j]); add(cx + nx * r, cy + ny * r, K, -K, nx, ny, s); } add(cx + nx * r, cy + ny * r, K, -K, nx, ny, s); add(cx - nx * r, cy - ny * r, -K, -K, nx, ny, s); }
    add(x + nx * r, y + ny * r, K, 0, nx, ny, s); add(x - nx * r, y - ny * r, -K, 0, nx, ny, s);
    if (i === n - 1) { const cx = x + tx * r, cy = y + ty * r; add(cx + nx * r, cy + ny * r, K, K, nx, ny, s); add(cx - nx * r, cy - ny * r, -K, K, nx, ny, s); }
  }
  return s;
}
/** Turns lines into something the phone can draw at once. Returns the total length along all of them. */
export function mesh(lines, R, { live = false, wide = null, into = null } = {}) {
  const gl = stage.gl, out = []; let s = 0; const ends = [];
  for (const l of lines) { if (l.length < 2) continue; s = strip(out, l, R, s, wide); ends.push(s); }
  const m = into || { vao: gl.createVertexArray(), vbo: gl.createBuffer(), size: 0 }, data = new Float32Array(out);
  gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
  if (data.byteLength > m.size) { m.size = live ? data.byteLength * 2 + 4096 : data.byteLength; gl.bufferData(gl.ARRAY_BUFFER, m.size, live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  for (const [i, c, o] of [[0, 2, 0], [1, 2, 8], [2, 2, 16], [3, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, FL * 4, o); }
  gl.bindVertexArray(null); m.n = out.length / FL; m.R = R; m.len = s; m.ends = ends; return m;
}
export function dropMesh(m) { if (!m) return; const gl = stage.gl; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); }
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
export const KINDS = { neon: 0, rainbow: 1, paint: 2, glitter: 3, chalk: 4 };
/**
 * Draw a mesh. lit: how far along it shines (px); from: where the shine starts; x, y, k: move and scale it;
 * lamp: [x, y, strength] of a light held near the glass; glowing: draw only its light (inside shine()).
 */
export function drawMesh(m, { kind = "neon", c0 = 0x35d6ff, c1 = c0, lit = 1e9, from = -1e9, x = 0, y = 0, k = 1, a = 1, lamp = [0, 0, 0], glowing = false, t = stage.t / 1000 } = {}) {
  if (!m || !m.n) return; const gl = stage.gl; P ||= program(VS, FS); flush();
  gl.useProgram(P.p); viewUniform(P.u.view); gl.uniform4f(P.u.move, x, y, k, 0); gl.uniform1f(P.u.R, m.R); gl.uniform1f(P.u.t, t % 1000); gl.uniform1f(P.u.a, a); gl.uniform2f(P.u.lit, lit, from);
  gl.uniform1i(P.u.kind, KINDS[kind]); gl.uniform1i(P.u.glowing, glowing ? 1 : 0); gl.uniform3f(P.u.c0, ...rgb(c0)); gl.uniform3f(P.u.c1, ...rgb(c1)); gl.uniform3f(P.u.lamp, ...lamp);
  gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, m.n); gl.bindVertexArray(null); forget();
}

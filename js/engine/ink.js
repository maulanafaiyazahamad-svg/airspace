// Lines of light: letters, drawings and trails. A line is a smooth tube with a real edge, so it can
// look like glass, neon, ribbon or paint. Finished drawings are kept on a layer and cost nothing more.
import { stage, program, HEAD, viewUniform, flush, forget, DIM, tryOut } from "./gl.js";

const K = 1.18;                                             // the tube's quads are a little wider than the tube
let P = null;
const VS = HEAD + `layout(location=0) in vec2 p; layout(location=1) in vec2 k; layout(location=2) in vec2 n; layout(location=3) in float s;
uniform vec4 view; uniform vec4 move; uniform vec4 turn; out vec2 vk, vn, vp; out float vs;
void main(){ mat2 m=mat2(turn.xy,turn.zw); vk=k; vn=m*n; vs=s; vec2 q=m*p*move.z+move.xy; vp=q; gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`;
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
  if(kind==1){ c=hue(fract(vs*.0026-t*.06)); c=mix(c,vec3(1.),.10); }                       // rainbow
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
const FL = 7; let mem = new Float32Array(1 << 14), o = 0;       // seven numbers per corner, written into one reused block
function corner(x, y, kx, ky, nx, ny, s) { if (o + FL * 4 > mem.length) { const m = new Float32Array(mem.length * 2); m.set(mem); mem = m; } mem[o] = x; mem[o + 1] = y; mem[o + 2] = kx; mem[o + 3] = ky; mem[o + 4] = nx; mem[o + 5] = ny; mem[o + 6] = s; o += FL; }
function again() { corner(mem[o - 7], mem[o - 6], mem[o - 5], mem[o - 4], mem[o - 3], mem[o - 2], mem[o - 1]); }
function strip(pts, R, s0, wide, capA, capB) {
  const n = pts.length; let s = s0;
  for (let i = 0; i < n; i++) {
    const a = pts[i ? i - 1 : 0], b = pts[i < n - 1 ? i + 1 : i], x = pts[i][0], y = pts[i][1];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.sqrt(tx * tx + ty * ty) || 1; tx /= L; ty /= L; const nx = -ty, ny = tx, r = (wide ? R * wide(i, n, R) : R) * K;
    if (i) s += Math.sqrt((x - a[0]) ** 2 + (y - a[1]) ** 2);
    if (i === 0) {
      const cx = capA ? x - tx * r : x, cy = capA ? y - ty * r : y, ky = capA ? -K : 0; if (o) { again(); corner(cx + nx * r, cy + ny * r, K, ky, nx, ny, s); }
      if (capA) { corner(cx + nx * r, cy + ny * r, K, -K, nx, ny, s); corner(cx - nx * r, cy - ny * r, -K, -K, nx, ny, s); }
    }
    corner(x + nx * r, y + ny * r, K, 0, nx, ny, s); corner(x - nx * r, y - ny * r, -K, 0, nx, ny, s);
    if (i === n - 1 && capB) { const cx = x + tx * r, cy = y + ty * r; corner(cx + nx * r, cy + ny * r, K, K, nx, ny, s); corner(cx - nx * r, cy - ny * r, -K, K, nx, ny, s); }
  }
  return s;
}
function shelf(size, use) {                                 // a place on the graphics chip for a mesh
  const gl = stage.gl, m = { vao: gl.createVertexArray(), vbo: gl.createBuffer(), size }; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bufferData(gl.ARRAY_BUFFER, size, use);
  for (const [i, c, at] of [[0, 2, 0], [1, 2, 8], [2, 2, 16], [3, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, FL * 4, at); } gl.bindVertexArray(null); return m;
}
/** Turns lines into something the phone can draw at once. live: it will be made again and again (give the old one as `into`). */
export function mesh(lines, R, { live = false, wide = null, into = null, s0 = 0, capA = true, capB = true } = {}) {
  const gl = stage.gl, ends = []; let s = s0; o = 0;
  for (const l of lines) { if (l.length < 2) continue; s = strip(l, R, s, wide, capA, capB); ends.push(s); }
  if (into && into.size < o * 4) { dropMesh(into); into = null; } const m = into || shelf(live ? o * 8 + 4096 : o * 4, live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mem, 0, o); m.n = o / FL; m.R = R; m.len = s; m.ends = ends; return m;
}
/**
 * The line that is being drawn right now. Shaking is smoothed out as it grows, and only its last bit is worked
 * out again on each frame, so a long line costs no more than a short one.
 */
const SOFT = [[1], [2, 1], [6, 4, 1], [20, 15, 6, 1], [70, 56, 28, 8, 1]].map((w) => { const t = w[0] + 2 * w.slice(1).reduce((x, y) => x + y, 0); return w.map((v) => v / t); });
export function growing(max = 640) {
  const m = { m: null }, X = new Float32Array(max), Y = new Float32Array(max), SX = new Float32Array(max), SY = new Float32Array(max), D = new Float32Array(max), buf = new Float32Array((max * 2 + 8) * FL); let n = 0, set = 0, at = 0, R = 8, wide = null, s0 = 0, capA = true;
  const soft = (i, n) => { const r = Math.min(4, i, n - 1 - i), w = SOFT[r]; let x = X[i] * w[0], y = Y[i] * w[0]; for (let k = 1; k <= r; k++) { x += (X[i - k] + X[i + k]) * w[k]; y += (Y[i - k] + Y[i + k]) * w[k]; } SX[i] = x; SY[i] = y; D[i] = i ? D[i - 1] + Math.hypot(x - SX[i - 1], y - SY[i - 1]) : s0; };
  const put = (x, y, kx, ky, nx, ny, s) => { buf[at] = x; buf[at + 1] = y; buf[at + 2] = kx; buf[at + 3] = ky; buf[at + 4] = nx; buf[at + 5] = ny; buf[at + 6] = s; at += FL; };
  function rows(from, to, n) {
    for (let i = from; i < to; i++) {
      const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i; let tx = SX[b] - SX[a], ty = SY[b] - SY[a]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; const nx = -ty, ny = tx, r = (wide ? R * wide(i, n, R) : R) * K, x = SX[i], y = SY[i], s = D[i];
      if (i === 0 && capA) { const cx = x - tx * r, cy = y - ty * r; put(cx + nx * r, cy + ny * r, K, -K, nx, ny, s); put(cx - nx * r, cy - ny * r, -K, -K, nx, ny, s); }
      put(x + nx * r, y + ny * r, K, 0, nx, ny, s); put(x - nx * r, y - ny * r, -K, 0, nx, ny, s);
      if (i === n - 1) { const cx = x + tx * r, cy = y + ty * r; put(cx + nx * r, cy + ny * r, K, K, nx, ny, s); put(cx - nx * r, cy - ny * r, -K, K, nx, ny, s); }
    }
  }
  let known = 0;                                            // how many smoothed points will not change any more
  return Object.assign(m, {
    start(radius, o2 = {}) { R = radius; wide = o2.wide || null; s0 = o2.s0 || 0; capA = o2.capA !== false; n = set = at = known = 0; },
    add(x, y) { if (n < max - 2) { X[n] = x; Y[n] = y; n++; } }, get n() { return n; }, get full() { return n > 430; },
    /** tail: points that are not certain yet, up to where the pen is now. */
    mesh(tail) {
      const gl = stage.gl; m.m ||= shelf(buf.byteLength, gl.DYNAMIC_DRAW); let c = n; for (const [x, y] of tail) if (c < max && (!c || Math.hypot(x - X[c - 1], y - Y[c - 1]) > 0.6)) { X[c] = x; Y[c] = y; c++; } if (c === 1) { X[1] = X[0] + 0.6; Y[1] = Y[0]; c = 2; }
      for (let i = known; i < c; i++) soft(i, c); known = Math.max(0, n - 5);
      const keep = Math.max(set, n - 6 - (wide ? Math.ceil((R * 4) / 4) : 0)), a0 = at; if (keep > set) { rows(set, keep, 1e6); set = keep; } const fixed = at; rows(set, c, c);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.m.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, a0 * 4, buf, a0, at - a0); m.m.n = at / FL; m.m.R = R; at = fixed; return m.m;
    },
    /** The finished line, exactly as it was seen. */
    points() { const p = []; for (let i = 0; i < n; i++) { soft(i, n); p.push([SX[i], SY[i]]); } return p; },
    drop() { dropMesh(m.m); m.m = null; },
  });
}
export function dropMesh(m) { if (!m) return; const gl = stage.gl; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); }
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
/** Makes the program for lines ready. Call it while a game loads. */
export function openInk() { P ||= program(VS, FS); tryOut(P, { strip: true }); }
export const KINDS = { neon: 0, rainbow: 1, paint: 2, glitter: 3, chalk: 4 };
/**
 * Draw a mesh. lit: how far along it shines (px); from: where the shine starts; x, y, k: move and scale it;
 * turn: [a, b, c, d], a rotation or mirror; lamp: [x, y, strength] of a light held near the glass; glowing: draw only its light (inside shine()).
 */
export function drawMesh(m, { kind = "neon", c0 = 0x35d6ff, c1 = c0, lit = 1e9, from = -1e9, x = 0, y = 0, k = 1, a = 1, lamp = [0, 0, 0], glowing = false, t = stage.t / 1000, turn = null } = {}) {
  if (!m || !m.n) return; const gl = stage.gl; openInk(); flush();
  gl.useProgram(P.p); viewUniform(P.u.view); gl.uniform4f(P.u.move, x, y, k, 0); if (turn) gl.uniform4f(P.u.turn, turn[0], turn[1], turn[2], turn[3]); else gl.uniform4f(P.u.turn, 1, 0, 0, 1); gl.uniform1f(P.u.R, m.R); gl.uniform1f(P.u.t, t % 1000); gl.uniform1f(P.u.a, glowing ? a * DIM : a); gl.uniform2f(P.u.lit, lit, from);
  gl.uniform1i(P.u.kind, KINDS[kind]); gl.uniform1i(P.u.glowing, glowing ? 1 : 0); gl.uniform3f(P.u.c0, ...rgb(c0)); gl.uniform3f(P.u.c1, ...rgb(c1)); gl.uniform3f(P.u.lamp, ...lamp);
  gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, m.n); gl.bindVertexArray(null); forget();
}

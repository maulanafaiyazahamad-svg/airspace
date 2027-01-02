// The drawing surface of every game: one WebGL canvas over the camera.
// Pictures, light, particles and text go through one batch, so a full screen costs a few draw calls.
// It can also put the player's real fingers in front of a thing (fingers), glow (bloom) and keep a
// drawing on a layer of its own (layer), which costs the same however much has been drawn.
import { view, video } from "../core.js";
import { quality } from "./quality.js";

export const canvas = document.getElementById("stage");
let gl = null, W = 0, H = 0, S = 1;
export const stage = { get W() { return W; }, get H() { return H; }, get S() { return S; }, get gl() { return gl; }, dim: 0, t: 0, camera: false };       // camera: the stage shows the camera's picture itself (mirror.js), so it must not be small
/** Pixels of the stage for one of the screen. */
const wish = () => (stage.camera ? Math.max(quality.scale, Math.min(devicePixelRatio || 1, quality.level ? 1.25 : 1)) : quality.scale);

/* ---------- programs ---------- */
const HEAD = "#version 300 es\nprecision highp float;\n";
const VS = HEAD + `layout(location=0) in vec2 p; layout(location=1) in vec2 t; layout(location=2) in vec4 c;
uniform vec4 view; out vec2 uv; out vec4 col;
void main(){ uv=t; col=c; gl_Position=vec4(p*view.xy+view.zw,0.,1.); }`;
const FULL = HEAD + `out vec2 uv; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=q; gl_Position=vec4(q*2.-1.,0.,1.); }`;
function begun(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p["s" + type] = s; }
  gl.linkProgram(p); return p;
}
function finished(p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader: " + gl.getShaderInfoLog(p["s" + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p["s" + gl.FRAGMENT_SHADER]) + gl.getProgramInfoLog(p));
  const u = {}, pics = []; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name: a, type: t } = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, a); u[a.replace("[0]", "")] = at; if (t === gl.SAMPLER_2D || t === gl.SAMPLER_CUBE || t === gl.SAMPLER_2D_SHADOW) pics.push(at); }
  return { p, u, pics };
}
export const program = (vs, fs) => finished(begun(vs, fs));
/** The same for a big program: where the chip can build it beside everything else, the picture goes on meanwhile. */
export async function programSoon(vs, fs) {
  const p = begun(vs, fs), x = gl.getExtension("KHR_parallel_shader_compile"); if (x) for (let i = 0; i < 250 && !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR); i++) await new Promise((k) => setTimeout(k, 16)); return finished(p);
}
export { HEAD, FULL };

/* ---------- start ---------- */
const MAX = 3000, WORDS = 5;                       // quads per batch; x y u v colour
const mem = new ArrayBuffer(MAX * 4 * WORDS * 4), F = new Float32Array(mem), U = new Uint32Array(mem);
let vao, vbo, spr, blurP, camP, layP, holeP, n = 0, tex = null, white, thread, dot, noTex, bound = null, target = null;
export function openStage() {
  if (gl) return gl;
  gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", desynchronized: false });
  if (!gl) throw Object.assign(new Error("webgl2"), { name: "NoGL" });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); });
  canvas.addEventListener("webglcontextrestored", () => location.replace(location.pathname + "?u=" + Date.now()));
  spr = program(VS, HEAD + `in vec2 uv; in vec4 col; uniform sampler2D s; out vec4 o; void main(){ o=texture(s,uv)*col; }`);
  blurP = program(FULL, HEAD + `in vec2 uv; uniform sampler2D s; uniform vec2 px; uniform float up; out vec4 o; void main(){
    vec4 c; if(up<.5){ c=texture(s,uv)*4.; c+=texture(s,uv+px)+texture(s,uv-px)+texture(s,uv+vec2(px.x,-px.y))+texture(s,uv+vec2(-px.x,px.y)); o=c/8.; }
    else { c=texture(s,uv+vec2(-2.*px.x,0.))+texture(s,uv+vec2(2.*px.x,0.))+texture(s,uv+vec2(0.,2.*px.y))+texture(s,uv+vec2(0.,-2.*px.y));
      c+=2.*(texture(s,uv+px)+texture(s,uv-px)+texture(s,uv+vec2(px.x,-px.y))+texture(s,uv+vec2(-px.x,px.y))); o=c/12.*up; } }`);
  layP = program(FULL, HEAD + `in vec2 uv; uniform sampler2D s; uniform float g; out vec4 o; void main(){ vec3 c=texture(s,vec2(uv.x,1.-uv.y)).rgb*g; float m=max(c.r,max(c.g,c.b)); o=vec4(m>.001?c*(1.-exp(-m))/m:c,0.); }`);
  // The camera's own pixels, inside capsules laid along finger bones: a = one bone (x0 y0 x1 y1), r = radii. Only what has the
  // colour of the hand is shown (own = as measured, else from sk = places in the middle of the hand), because a fast hand is never exactly where it was seen.
  camP = program(HEAD + `uniform vec4 view, a, cam, own; uniform vec3 r; uniform vec2 sk[5]; uniform sampler2D s; out vec2 q; out vec2 uv; flat out vec3 skin;
    void main(){ vec2 d=a.zw-a.xy; float L=max(length(d),.001); d/=L; vec2 m=vec2(-d.y,d.x); float R=max(r.x,r.y)+r.z; skin=vec3(0.); for(int i=0;i<5;i++) skin+=textureLod(s,sk[i]*cam.xy+cam.zw,0.).rgb*.2; skin=mix(skin,own.rgb,own.a);
      vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); q=mix(a.xy-d*R,a.zw+d*R,k.x)+m*R*(k.y*2.-1.); uv=q*cam.xy+cam.zw; gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`,
    HEAD + `in vec2 q; in vec2 uv; flat in vec3 skin; uniform vec4 a, cam; uniform vec3 r, clip; uniform float dim, al, core; uniform sampler2D s; out vec4 o;
    void main(){ vec2 p=q-a.xy, d=a.zw-a.xy; float h=clamp(dot(p,d)/max(dot(d,d),.001),0.,1.); float e=length(p-d*h)-mix(r.x,r.y,h); vec3 c=texture(s,uv).rgb;
      vec2 g=1.6*abs(cam.xy); vec3 n=(c+texture(s,uv+g).rgb+texture(s,uv-g).rgb+texture(s,uv+vec2(g.x,-g.y)).rgb+texture(s,uv+vec2(-g.x,g.y)).rgb)*.2;
      vec3 w=vec3(.3,.6,.1); float far=length(n.rg/(n.r+n.g+n.b+.03)-skin.rg/(skin.r+skin.g+skin.b+.03));
      float R=mix(r.x,r.y,h), L=log((dot(n,w)+.05)/(dot(skin,w)+.05)), is=(1.-smoothstep(.04,.075,far))*(1.-smoothstep(.75,1.15,abs(L)));
      vec2 dc=n.rg/(n.r+n.g+n.b+.03)-skin.rg/(skin.r+skin.g+skin.b+.03); float dk=smoothstep(.3,1.,-L); if(dc.x>0.) dc.x*=1.-.75*dk; if(dc.y<0.) dc.y*=1.-.6*dk;      // the folds between fingers are darker and redder
      is=mix(is,(1.-smoothstep(.09,.15,length(dc)))*(1.-smoothstep(.8,1.2,L))*smoothstep(-2.4,-1.8,L),core*(1.-smoothstep(-R*.72,-R*.34,e)));
      float m=(1.-smoothstep(-r.z,r.z*.35,e))*is*(1.-smoothstep(clip.z*.9,clip.z,distance(q,clip.xy)))*al; o=vec4(c*(1.-dim)*m,m); }`);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, mem.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
  const ix = new Uint16Array(MAX * 6); for (let i = 0, v = 0; i < ix.length; i += 6, v += 4) ix.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  noTex = gl.createVertexArray();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  white = region(paint(4, 4, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 4, 4); }));
  dot = region(paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) { const x = i / 10; g.addColorStop(x, `rgba(255,255,255,${Math.pow(1 - x, 2.4)})`); } c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
  thread = region(paint(2, 32, (c) => { for (let i = 0; i < 32; i++) { const e = Math.max(0, Math.min(1, (Math.min(i, 31 - i) - 0.5) / 7)); c.fillStyle = `rgba(255,255,255,${e * e * (3 - 2 * e)})`; c.fillRect(0, i, 2, 1); } }));
  quality.listeners.add(fit); addEventListener("resize", fit); fit(); warm(() => { const q = () => draw(white, -9, -9, 1, 1); q(); under(q); });
  return gl;
}
export const pic = { get white() { return white; }, get dot() { return dot; } };
export function fit() {
  if (!gl) return; W = view.W; H = view.H; S = wish();
  const w = Math.round(W * S), h = Math.round(H * S);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; glowBuf = null; stage.version = (stage.version || 0) + 1; }
}

/* ---------- textures ---------- */
export function paint(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
export function texture(src, { smooth = true, mip = false } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); bound = t;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : smooth ? gl.LINEAR : gl.NEAREST);
  return t;
}
/** A picture that can be drawn: the whole of `src`, or a part of a sheet. */
export function region(src, opt) { const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight; return { t: texture(src, opt), u0: 0, v0: 0, u1: 1, v1: 1, w, h }; }
export function part(sheet, x, y, w, h) { return { t: sheet.t, u0: sheet.u0 + ((x + 0.5) / sheet.w) * (sheet.u1 - sheet.u0), v0: sheet.v0 + ((y + 0.5) / sheet.h) * (sheet.v1 - sheet.v0), u1: sheet.u0 + ((x + w - 0.5) / sheet.w) * (sheet.u1 - sheet.u0), v1: sheet.v0 + ((y + h - 0.5) / sheet.h) * (sheet.v1 - sheet.v0), w, h }; }
export function drop(r) { if (r && r.t) { gl.deleteTexture(r.t); r.t = null; } }
const words = new Map();
/** Writing as a picture. Kept until clearText(), so the same words cost nothing the second time. */
export function text(str, size = 48, { font = "700", family = "Baloo, Geist, sans-serif", fill = "#fff", stroke = "", line = 0, shadow = "" } = {}) {
  const key = [str, size, font, fill, stroke, line, shadow].join("|"); let r = words.get(key); if (r) return r;
  const k = Math.min(2, devicePixelRatio || 1), pad = Math.ceil(size * 0.28 + line), m = document.createElement("canvas").getContext("2d"); m.font = `${font} ${size}px ${family}`;
  const w = Math.ceil(m.measureText(str).width) + pad * 2, h = Math.ceil(size * 1.5) + pad;
  r = region(paint(Math.ceil(w * k), Math.ceil(h * k), (c) => {
    c.scale(k, k); c.font = m.font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    if (shadow) { c.shadowColor = shadow; c.shadowBlur = size * 0.16 * k; c.shadowOffsetY = size * 0.05 * k; }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = line * 2; c.strokeText(str, w / 2, h / 2); c.shadowColor = "transparent"; }
    c.fillStyle = fill; c.fillText(str, w / 2, h / 2 );
  }));
  r.w = w; r.h = h; words.set(key, r); return r;
}
export function clearText() { words.forEach(drop); words.clear(); }

/* ---------- drawing ---------- */
export function flush() {
  if (!n) return;
  const vw = target ? target.vw : W, vh = target ? target.vh : H, f = target ? 1 : -1;
  gl.useProgram(spr.p); gl.uniform4f(spr.u.view, 2 / vw, (2 * f) / vh, -1, -f);
  if (bound !== tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); bound = tex; }
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, 0, n * 4 * WORDS);
  gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); n = 0;
}
// colour is 0xRRGGBB; light = 1 adds light instead of covering what is behind
export function colour(rgb, a, light = 0) {
  a = a < 0 ? 0 : a > 1 ? 1 : a;
  return ((((a * (1 - light) * 255) | 0) << 24) | (((rgb & 255) * a) << 16) | ((((rgb >> 8) & 255) * a) << 8) | (((rgb >> 16) & 255) * a)) >>> 0;
}
function vertex(o, x, y, u, v, c) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; }
/** Draw a picture centred at x, y. */
export function draw(r, x, y, w, h, rot = 0, a = 1, rgb = 0xffffff, light = 0) {
  if (a <= 0.003 || !r) return;
  if (h == null) h = (w * r.h) / r.w;
  if (r.t !== tex || n === MAX) { flush(); tex = r.t; }
  const c = colour(rgb, a, light), o = n * 4 * WORDS, hw = w / 2, hh = h / 2;
  let ax = -hw, ay = -hh, bx = hw, by = -hh;                 // two corners; the others mirror them
  if (rot) { const k = Math.cos(rot), s = Math.sin(rot); ax = -hw * k + hh * s; ay = -hw * s - hh * k; bx = hw * k + hh * s; by = hw * s - hh * k; }
  vertex(o, x + ax, y + ay, r.u0, r.v0, c); vertex(o + 5, x + bx, y + by, r.u1, r.v0, c);
  vertex(o + 10, x - bx, y - by, r.u0, r.v1, c); vertex(o + 15, x - ax, y - ay, r.u1, r.v1, c); n++;
}
/** Four free corners (tl tr bl br), for bent or leaning pictures. */
export function quad(r, x0, y0, x1, y1, x2, y2, x3, y3, a = 1, rgb = 0xffffff, light = 0, u0 = r.u0, v0 = r.v0, u1 = r.u1, v1 = r.v1) {
  if (r.t !== tex || n === MAX) { flush(); tex = r.t; }
  const c = colour(rgb, a, light), o = n * 4 * WORDS;
  vertex(o, x0, y0, u0, v0, c); vertex(o + 5, x1, y1, u1, v0, c); vertex(o + 10, x2, y2, u0, v1, c); vertex(o + 15, x3, y3, u1, v1, c); n++;
}
/** The same, but fading: a0 at the first end (corners 0 and 2), a1 at the other. For the trail behind something fast. */
export function strip(r, x0, y0, x1, y1, x2, y2, x3, y3, a0, a1, rgb = 0xffffff, light = 0, u0 = r.u0, v0 = r.v0, u1 = r.u1, v1 = r.v1) {
  if (r.t !== tex || n === MAX) { flush(); tex = r.t; }
  const c = colour(rgb, a0, light), d = colour(rgb, a1, light), o = n * 4 * WORDS;
  vertex(o, x0, y0, u0, v0, c); vertex(o + 5, x1, y1, u1, v0, d); vertex(o + 10, x2, y2, u0, v1, c); vertex(o + 15, x3, y3, u1, v1, d); n++;
}
export const glow = (x, y, r, rgb, a = 1) => draw(dot, x, y, r * 2, r * 2, 0, target?.light ? a * DIM : a, rgb, 1);
export const shade = (x, y, rx, ry, a = 0.4) => draw(dot, x, y, rx * 2, ry * 2, 0, a, 0, 0);
export function line(x0, y0, x1, y1, w, a = 1, rgb = 0xffffff, light = 0, r = white) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * w * 0.5, ny = (dx / L) * w * 0.5;
  quad(r, x0 + nx, y0 + ny, x1 + nx, y1 + ny, x0 - nx, y0 - ny, x1 - nx, y1 - ny, a, rgb, light);
}
/** A line with smooth edges on every phone, for strings and thin things. It never gets thinner than a pixel, only paler. */
export function cord(x0, y0, x1, y1, w, a = 1, rgb = 0xffffff, light = 0) { const least = 1.2 / S; if (w < least) { a *= w / least; w = least; } line(x0, y0, x1, y1, w * 1.33, a, rgb, light, thread); }
/** A ring that fills while a hand rests on something: k is how far, 0 to 1. */
export function filling(x, y, r, k, w = 5, rgb = 0xffd24a) {
  if (k <= 0.04) return; const n = 30, m = Math.ceil(n * Math.min(1, k)), at = (i) => { const a = -1.5708 + 6.2832 * Math.min(i / n, k); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };
  for (const [e, u, c] of [[w + 3, 0.35, 0], [w, 1, rgb]]) for (let i = 0; i < m; i++) { const [a, b] = at(i), [p, q] = at(i + 1); cord(a, b, p, q, e, u, c); }
}
export function box(x, y, w, h, a = 1, rgb = 0) { draw(white, x + w / 2, y + h / 2, w, h, 0, a, rgb); }

/** Darkens the camera picture, except where there is light. lights = [[x, y, radius, colour, strength], ...] */
const RX = 9, RY = 17, dark = new Uint32Array((RX + 1) * (RY + 1)); let lit = null;
/** How dark the room is at x, y, so that the fingers in front of a thing look like the rest of the hand. */
function darkAt(x, y) {
  let d = lit.base * (1 + 0.35 * (Math.abs(x / W - 0.5) + Math.abs(y / H - 0.5)));
  for (const l of lit.lights) { const q = ((x - l[0]) ** 2 + (y - l[1]) ** 2) / (l[2] * l[2]); d -= (0.42 * l[4]) / (1 + q * 1.6 + q * q * 0.5); }
  return Math.max(0.1 * lit.base, Math.min(0.96, d));
}
export function room(base, lights) {
  lit = { base, lights };
  for (let j = 0, i = 0; j <= RY; j++) for (let k = 0; k <= RX; k++, i++) {
    const x = (k / RX) * W, y = (j / RY) * H; let d = base * (1 + 0.35 * (Math.abs(k / RX - 0.5) + Math.abs(j / RY - 0.5))), r = 0, g = 0, b = 0;
    for (const l of lights) { const q = ((x - l[0]) ** 2 + (y - l[1]) ** 2) / (l[2] * l[2]), f = l[4] / (1 + q * 1.6 + q * q * 0.5); d -= f * 0.42; r += f * ((l[3] >> 16) & 255); g += f * ((l[3] >> 8) & 255); b += f * (l[3] & 255); }
    dark[i] = ((Math.max(0.1 * base, Math.min(0.96, d)) * 255) << 24 | Math.min(120, b * 0.17) << 16 | Math.min(120, g * 0.17) << 8 | Math.min(120, r * 0.17)) >>> 0;
  }
  if (tex !== white.t) { flush(); tex = white.t; }
  for (let j = 0; j < RY; j++) for (let k = 0; k < RX; k++) {
    if (n === MAX) flush(); const o = n * 4 * WORDS, i = j * (RX + 1) + k, x0 = (k / RX) * W, x1 = ((k + 1) / RX) * W, y0 = (j / RY) * H, y1 = ((j + 1) / RY) * H;
    vertex(o, x0, y0, 0.5, 0.5, dark[i]); vertex(o + 5, x1, y0, 0.5, 0.5, dark[i + 1]); vertex(o + 10, x0, y1, 0.5, 0.5, dark[i + RX + 1]); vertex(o + 15, x1, y1, 0.5, 0.5, dark[i + RX + 2]); n++;
  }
}

/* ---------- frame ---------- */
export function begin(now) {
  stage.t = now; n = 0; tex = null; bound = null; target = null; lit = null;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, stage.dim); gl.clear(gl.COLOR_BUFFER_BIT);
}
export function end() { flush(); }
/** The uniform every own shader needs to turn screen points into WebGL's. */
export function viewUniform(loc) { const vw = target ? target.vw : W, vh = target ? target.vh : H, f = target ? 1 : -1; gl.uniform4f(loc, 2 / vw, (2 * f) / vh, -1, -f); }
export function forget() { bound = null; tex = null; }
/** A chip gets a program ready only when something is drawn with it for the first time. On a weak phone that stops the picture for up to a second, and always just when the hand comes up.
 *  So whatever a game needs later is drawn once while it loads, far too small to be seen: draw() draws as usual. tools/stutter.js finds what was forgotten. */
export function warm(draw) { flush(); try { draw(); flush(); } catch (e) { console.warn(e); } into(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); forget(); }
/** Draws nothing at all with a program, without knowing what it needs. */
export function dummy(p, strip = false) { gl.useProgram(p.p); gl.bindVertexArray(noTex); p.pics.forEach((at, i) => gl.uniform1i(at, 8 + i)); gl.drawArrays(strip ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, 3); p.pics.forEach((at) => gl.uniform1i(at, 0)); }
/** warm() for one program that draws on the screen. cut: it takes away instead of adding (cutOut), cull: it only draws what looks at us (solid), strip: it draws strips. */
export function tryOut(p, { cut = false, cull = false, strip = false } = {}) { const key = +cut + 2 * cull + 4 * strip; if ((p.tried ||= [])[key]) return; p.tried[key] = true; warm(() => { if (cut) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); if (cull) gl.enable(gl.CULL_FACE); dummy(p, strip); }); }
/** For games that use fingers() or cutOut(). */
export function openFingers({ cut = false } = {}) { if (quality.fingers) tryOut(camP, { cut, strip: true }); else if (cut) tryOut(hole(), { cut, strip: true }); }
/** For games that use shine(). */
export function openShine() { warm(() => shine(() => {}, 1)); }

/* ---------- pictures to draw into ---------- */
export function surface(w, h, vw = W, vh = H) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); bound = t;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); into(target);
  return { t, f, w, h, vw, vh, u0: 0, v0: 0, u1: 1, v1: 1 };
}
export function dropSurface(s) { if (!s) return; gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); s.t = null; }
/** Send the following drawing into a surface, or to the screen with into(null). */
export function into(s, clear = false) {
  flush(); target = s; gl.bindFramebuffer(gl.FRAMEBUFFER, s ? s.f : null); gl.viewport(0, 0, s ? s.w : canvas.width, s ? s.h : canvas.height);
  if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
}
function pass(p, src) { gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); bound = src.t; gl.bindVertexArray(noTex); }
/** Lay a whole surface over the screen. */
export function lay(s, a = 1) { draw(s, W / 2, H / 2, W, H, 0, a); }
/** Lay a surface over the screen as light. Much light in one place gets bright but keeps its colour. */
export function layLight(s, strength = 1) { flush(); pass(layP, s); gl.uniform1f(layP.u.g, strength / DIM); gl.drawArrays(gl.TRIANGLES, 0, 3); forget(); }
export const DIM = 0.42;                            // light is drawn this much darker into a surface, so that overlapping light has room
/** Spreads the light of chain[0]: halved again and again, then added back up, so it is bright near the source and reaches far. */
export function soften(chain, far = 1) {
  flush(); gl.disable(gl.BLEND);
  for (let i = 1; i < chain.length; i++) { into(chain[i]); pass(blurP, chain[i - 1]); gl.uniform2f(blurP.u.px, 0.9 / chain[i - 1].w, 0.9 / chain[i - 1].h); gl.uniform1f(blurP.u.up, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = chain.length - 1; i > 0; i--) { into(chain[i - 1]); pass(blurP, chain[i]); gl.uniform2f(blurP.u.px, 0.6 / chain[i].w, 0.6 / chain[i].h); gl.uniform1f(blurP.u.up, far); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); into(null); forget();
}
export function chain(div = 5, steps = 3 + quality.bloom) { const c = []; for (let i = 0, d = div; i < steps; i++, d *= 2) { const s = surface(Math.max(8, Math.round(W / d)), Math.max(8, Math.round(H / d))); s.light = true; c.push(s); } return c; }

/* ---------- glow: whatever fn draws, shines ---------- */
let glowBuf = null, glowKey = "";
export function shine(fn, strength = 1.5) {
  const key = W + "x" + H + "x" + quality.bloom;
  if (!glowBuf || glowKey !== key) { glowBuf?.forEach(dropSurface); glowBuf = chain(); glowKey = key; }
  into(glowBuf[0], true); fn(); soften(glowBuf, 0.8); layLight(glowBuf[0], strength);
}

/* ---------- the player's fingers in front of things ---------- */
let camT = null, camTime = -1, late = null;
const cam = { sx: 0, sy: 0, ox: 0, oy: 0 };
/** From now on the camera's picture is this older one ({t, w, h}, see mirror.js); null = the newest again. */
export function lateCamera(shot) { late = shot; }
export const cameraTexture = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); bound = t; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
function cameraFrame() {
  if (!late && (!video.videoWidth || video.readyState < 2)) return false;
  if (!late) camT ||= cameraTexture();
  gl.activeTexture(gl.TEXTURE0); bound = late ? late.t : camT; gl.bindTexture(gl.TEXTURE_2D, bound);
  if (!late && video.currentTime !== camTime) { camTime = video.currentTime; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); } catch { return false; } }
  cameraMap(late ? late.w : video.videoWidth, late ? late.h : video.videoHeight, cam); return true;
}
/** How a point of the screen becomes a place in a camera picture of this size: x * sx + ox, y * sy + oy. */
export function cameraMap(vw, vh, o = {}) {
  const s = Math.max(W / vw, H / vh), m = view.facing === "user" ? -1 : 1;
  o.sx = m / (vw * s); o.sy = 1 / (vh * s); o.ox = m > 0 ? -(W - vw * s) / 2 / (vw * s) : (W - (W - vw * s) / 2) / (vw * s); o.oy = -(H - vh * s) / 2 / (vh * s); return o;
}
/** Puts the player's fingers in front of a thing. bones = [[x0, y0, x1, y1, r0, r1], ...] with bones.skin, see holding(); clip = [x, y, radius] of the thing. */
export function fingers(bones, clip = null, soft = 5) {
  if (!quality.fingers || !bones.length || bones.a === 0) return; flush();
  if (!cameraFrame()) return; let d = stage.dim;
  if (lit) { let x = 0, y = 0; for (const b of bones) { x += b[2]; y += b[3]; } d = darkAt(x / bones.length, y / bones.length); }
  gl.useProgram(camP.p); gl.bindVertexArray(noTex); viewUniform(camP.u.view); gl.uniform4f(camP.u.cam, cam.sx, cam.sy, cam.ox, cam.oy); gl.uniform1f(camP.u.dim, d); gl.uniform1f(camP.u.al, bones.a ?? 1); gl.uniform1f(camP.u.core, bones.core || 0);
  gl.uniform2fv(camP.u.sk, bones.skin); const own = bones.tone; if (own) gl.uniform4f(camP.u.own, own[0], own[1], own[2], 1); else gl.uniform4f(camP.u.own, 0, 0, 0, 0); if (clip) gl.uniform3f(camP.u.clip, clip[0], clip[1], clip[2]); else gl.uniform3f(camP.u.clip, 0, 0, 1e6);
  for (const b of bones) { gl.uniform4f(camP.u.a, b[0], b[1], b[2], b[3]); gl.uniform3f(camP.u.r, b[4], b[5], soft); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  forget();
}
const hole = () => (holeP ||= program(HEAD + `uniform vec4 view, a; uniform vec3 r; out vec2 q; void main(){ vec2 d=a.zw-a.xy; d/=max(length(d),.001); float R=max(r.x,r.y)+r.z; vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); q=mix(a.xy-d*R,a.zw+d*R,k.x)+vec2(-d.y,d.x)*R*(k.y*2.-1.); gl_Position=vec4(q*view.xy+view.zw,0.,1.); }`,
  HEAD + `in vec2 q; uniform vec4 a; uniform vec3 r; uniform float al; out vec4 o; void main(){ vec2 p=q-a.xy, d=a.zw-a.xy; float h=clamp(dot(p,d)/max(dot(d,d),.001),0.,1.); o=vec4(0.,0.,0.,(1.-smoothstep(-r.z*.5,r.z*.5,length(p-d*h)-mix(r.x,r.y,h)))*al); }`));
/** Takes the hand out of everything drawn so far, so that the camera's picture shows there: the hand is in front of it. What still belongs behind goes under(). Unlike fingers() it needs no light
 *  of the room worked out, and phones that are too weak to look at the colours take the bones alone: for them bones = whole(true).
 *  Best of all is cutHand() in edge.js, for games that show the camera a moment late. */
export function cutOut(bones, soft = 5) {
  if (!bones.length || bones.a === 0) return; flush(); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
  if (quality.fingers && !bones.plain) fingers(bones, null, soft); else {
    hole(); gl.useProgram(holeP.p); gl.bindVertexArray(noTex); viewUniform(holeP.u.view); gl.uniform1f(holeP.u.al, bones.a ?? 1); for (const b of bones) { gl.uniform4f(holeP.u.a, b[0], b[1], b[2], b[3]); gl.uniform3f(holeP.u.r, b[4], b[5], soft); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } forget();
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
/** Whatever fn draws goes behind everything that is there already. */
export function under(fn) { flush(); gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE); fn(); flush(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
/** The whole camera picture as something to draw with (photos). */
export function cameraPicture() { flush(); return cameraFrame() ? { t: bound, at: late ? late.at : camTime, ...cam } : null; }

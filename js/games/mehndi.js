// Henna on the player's own hand. The design is painted on a template hand (tools/mehndi). A net of small triangles follows
// the 21 points of the real hand, so the design bends, turns and tilts with it. The henna only darkens the camera's own
// skin, so the light and the folds of the hand stay. Fresh paste stands up from the skin and shines, dry paste falls off.
import { stage, program, HEAD, flush, forget, viewUniform, cameraPicture, fingers } from "../engine/gl.js";
import { bytes, json } from "../engine/assets.js";
import { skinTone } from "../engine/pointer.js";
import { fit } from "../engine/outline.js";

const VS = HEAD + `layout(location=0) in vec4 p; layout(location=1) in vec3 t; uniform vec4 view; uniform vec2 side; out vec2 uv, q; out float v, inside;
void main(){ q=p.xy; uv=t.xy; inside=t.z; v=dot(p.zw,side); gl_Position=vec4(p.xy*view.xy+view.zw,0.,1.); }`;
// state: how much is drawn, how dry, how much has fallen off, how dark the colour on the skin is
const FS = HEAD + `in vec2 uv, q; in float v, inside; uniform sampler2D d, s; uniform vec4 cam, state, tone; uniform float px; out vec4 o;
float rnd(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
vec2 hue(vec3 c){ return c.rg/(c.r+c.g+c.b+.03); }
void main(){
  vec3 k=texture(d,uv).rgb; float now=1.-smoothstep(state.x-.004,state.x+.012,k.g); vec2 at=q*cam.xy+cam.zw; vec3 c=texture(s,at).rgb;
  float on=v; if(inside<.99 && tone.a>.5){ vec2 g=1.5*abs(cam.xy); vec3 b=(c+texture(s,at+g).rgb+texture(s,at-g).rgb+texture(s,at+vec2(g.x,-g.y)).rgb+texture(s,at+vec2(-g.x,g.y)).rgb)*.2;
    vec3 w=vec3(.3,.6,.1); float far=length(hue(b)-hue(tone.rgb)), l=log((dot(b,w)+.05)/(dot(tone.rgb,w)+.05)); on*=mix((1.-smoothstep(.045,.085,far))*smoothstep(-1.5,-1.,l)*(1.-smoothstep(.75,1.15,l)),1.,inside); }
  float light=dot(c,vec3(.3,.6,.1)), h=k.b*now, wet=1.-state.y;
  vec3 n=normalize(vec3(-dFdx(h)*px,dFdy(h)*px,1.)), dye=mix(vec3(.86,.50,.25),vec3(.45,.155,.09),state.w);
  vec3 skin=c*mix(vec3(1.),dye,k.r*now);
  float piece=rnd(floor(uv*vec2(150.,265.)+rnd(floor(uv*vec2(60.,106.)))*1.7)), left=state.z<=0. ? 1. : 1.-smoothstep(piece-.08,piece+.02,state.z*1.12);
  float up=clamp(dot(n,vec3(-.48,-.60,.64)),0.,1.), shine=pow(clamp(dot(n,vec3(-.27,-.35,.90)),0.,1.),46.), grain=rnd(floor(q*1.6));
  vec3 paste=mix(vec3(.150,.100,.045),vec3(.205,.150,.095)*(.86+.28*grain),state.y)*(.30+.95*up)*(.45+1.0*light)+vec3(1.,.97,.9)*shine*(.55*wet+.03)*(.25+light);
  float p=smoothstep(.25,.62,k.r)*now*left; vec3 r=mix(skin,paste,p); float a=max(k.r*now,p)*on; o=vec4(r*a,a); }`;

const CTRL = [0, 1, 2, 5, 9, 13, 17], ARM = 14, PALM = 14, FINGERS = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
let net = null, prog = null, M = new Float32Array(15 * 6), extra = [[0, 0], [0, 0]], see = [new Float32Array(16), new Float32Array(16)];
/** The net, once for all designs. */
export async function loadNet() {
  if (net) return net;
  const j = await json("khel/haath.json"), n = j.v.length / 2, inf = [], order = [...Array(j.tri.length / 3).keys()], w = j.x1 - j.x0, h = j.y1 - j.y0;
  // corners as flat lists: which bones, how much; the palm's own rows
  j.w.forEach((l) => { const l3 = l.slice(0, 3); while (l3.length < 3) l3.push([0, 0]); inf.push(...l3.flat()); });
  const fold = (t) => { let f = -1, m = 0; for (let k = 0; k < 3; k++) for (const [b, s] of j.w[j.tri[t * 3 + k]]) if (b >= 0 && b < ARM && s > m) { m = s; f = b < 2 ? 4 : ((b - 2) / 3) | 0; } return f; }, part = order.map(fold); order.sort((a, b) => part[a] - part[b]);
  const tri = new Uint16Array(j.tri.length), runs = {}; order.forEach((t, i) => { tri.set(j.tri.slice(t * 3, t * 3 + 3), i * 3); (runs[part[t]] ||= [i * 3, 0])[1] += 3; });
  const fixed = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const e = Math.max(0, Math.min(1, (j.edge[i] - 104) / 60)); fixed[i * 3] = (j.v[i * 2] - j.x0) / w; fixed[i * 3 + 1] = (j.v[i * 2 + 1] - j.y0) / h; fixed[i * 3 + 2] = j.v[i * 2 + 1] > 700 ? 0 : e; }
  net = { ...j, n, inf: new Float32Array(inf), rows: j.palm.map((r) => (r ? new Float32Array(r) : null)), tri, runs, fixed, out: new Float32Array(n * 4) }; return net;
}
export async function loadDesign(name) {
  const b = await createImageBitmap(new Blob([await bytes(`khel/${name}.webp`)], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), gl = stage.gl, t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MAX_LEVEL, 2]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  b.close?.(); forget(); return { t };
}
export function dropDesign(d) { if (d?.t) { stage.gl.deleteTexture(d.t); d.t = null; } }
function gpu() {
  const gl = stage.gl; prog ||= program(VS, FS); if (net.vao) return;
  net.vao = gl.createVertexArray(); gl.bindVertexArray(net.vao); net.live = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, net.live); gl.bufferData(gl.ARRAY_BUFFER, net.out.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, net.fixed, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, net.tri, gl.STATIC_DRAW); gl.bindVertexArray(null);
}

const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lie = { folded: [] };
/** Lays the net on the hand as engine/outline.js found it. */
export function follow(fit) {
  const P = fit.pts, T = net.p, d0 = (a, b) => Math.hypot(T[a][0] - T[b][0], T[a][1] - T[b][1]), { k, m, face, arm } = fit;
  // bones: a straight map each
  net.bones.forEach(([a, b], i) => {
    let ax, ay, dx, dy, nx, ny, tx, ty, L, X, Y, len;
    if (i === ARM) { ax = 490; ay = 650; dx = 0; dy = 1; X = arm.x; Y = arm.y; tx = arm.dx * k; ty = arm.dy * k; nx = m * k * arm.wide * -arm.dy; ny = m * k * arm.wide * arm.dx; }
    else { const w = fit.wide[i < 2 ? 4 : ((i - 2) / 3) | 0]; ax = T[a][0]; ay = T[a][1]; L = d0(a, b); dx = (T[b][0] - ax) / L; dy = (T[b][1] - ay) / L; X = P[a][0]; Y = P[a][1]; tx = (P[b][0] - X) / L; ty = (P[b][1] - Y) / L; len = Math.hypot(tx, ty) || 1e-6; nx = (m * k * w * -ty) / len; ny = (m * k * w * tx) / len; }
    const o = i * 6, ex = -dy, ey = dx; M[o] = dx * tx + ex * nx; M[o + 1] = dy * tx + ey * nx; M[o + 2] = X - M[o] * ax - M[o + 1] * ay; M[o + 3] = dx * ty + ex * ny; M[o + 4] = dy * ty + ey * ny; M[o + 5] = Y - M[o + 3] * ax - M[o + 4] * ay;
    const short = i === ARM ? 1 : step(0.16, 0.42, len / k), f = face[i]; see[0][i] = step(0.06, 0.34, f) * short; see[1][i] = step(0.06, 0.34, -f) * short;
  });
  see[0][15] = step(0.06, 0.34, face[PALM]); see[1][15] = step(0.06, 0.34, -face[PALM]);
  net.extra.forEach(([x, y], i) => { const o = ARM * 6; extra[i][0] = M[o] * x + M[o + 1] * y + M[o + 2]; extra[i][1] = M[o + 3] * x + M[o + 4] * y + M[o + 5]; });
  const { n, inf, v, rows, out } = net, C = [...CTRL.map((i) => P[i]), ...extra];
  for (let i = 0; i < n; i++) {
    const x = v[i * 2], y = v[i * 2 + 1]; let X = 0, Y = 0, a = 0, b = 0;
    for (let j = 0; j < 3; j++) {
      const q = i * 9 >= 0 ? inf[i * 6 + j * 2] : 0, s = inf[i * 6 + j * 2 + 1]; if (!s) continue;
      if (q < 0) { const r = rows[i]; let px = 0, py = 0; for (let c = 0; c < 9; c++) { px += r[c] * C[c][0]; py += r[c] * C[c][1]; } X += s * px; Y += s * py; a += s * see[0][15]; b += s * see[1][15]; }
      else { const o = q * 6; X += s * (M[o] * x + M[o + 1] * y + M[o + 2]); Y += s * (M[o + 3] * x + M[o + 4] * y + M[o + 5]); a += s * see[0][q]; b += s * see[1][q]; }
    }
    out[i * 4] = X; out[i * 4 + 1] = Y; out[i * 4 + 2] = a; out[i * 4 + 3] = b;
  }
  // fingers that lie over the palm cover what is painted there
  lie.folded = []; lie.fit = fit; if (fit.solid) FINGERS.forEach((f, i) => { if (face[2 + i * 3 + 1] * Math.sign(face[PALM] || 1) < 0.35) lie.folded.push(i); });
}
/** Where a place of the template is on the screen now, e.g. for crumbs. */
export function place(x, y, o = [0, 0]) {
  const i = Math.floor((x - net.x0) / net.step), j = Math.floor((y - net.y0) / net.step), c = net.cells[i + "," + j]; if (!c) return null;
  const u = (x - net.x0) / net.step - i, w = (y - net.y0) / net.step - j, q = net.out, g = [(1 - u) * (1 - w), u * (1 - w), (1 - u) * w, u * w]; o[0] = o[1] = 0; for (let k = 0; k < 4; k++) { o[0] += g[k] * q[c[k] * 4]; o[1] += g[k] * q[c[k] * 4 + 1]; } return o;
}
/** Paints the two designs (inside and back of the hand) on the skin. state = {drawn, dry, gone, deep}, each 0 to 1. */
export function paintHenna(inside, back, state, alpha = 1) {
  if (alpha < 0.01) return; gpu(); const c = cameraPicture(); if (!c) return; const gl = stage.gl, tone = fit.tone || skinTone(), u = prog.u;
  gl.bindBuffer(gl.ARRAY_BUFFER, net.live); const o = net.out; if (alpha < 1) for (let i = 0; i < net.n; i++) { o[i * 4 + 2] *= alpha; o[i * 4 + 3] *= alpha; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, o);
  const set = () => { gl.useProgram(prog.p); gl.bindVertexArray(net.vao); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.d, 0); gl.uniform1i(u.s, 1); viewUniform(u.view); gl.uniform4f(u.cam, c.sx, c.sy, c.ox, c.oy); gl.uniform4f(u.state, state.drawn, state.dry, state.gone, state.deep); if (tone) gl.uniform4f(u.tone, tone[0], tone[1], tone[2], 1); else gl.uniform4f(u.tone, 0, 0, 0, 0); gl.uniform1f(u.px, 1.5 * stage.S); };
  const run = (from, count) => { for (const [d, s] of [[inside, 0], [back, 1]]) { if (!d?.t) continue; let some = false; for (let i = 0; i < 16; i++) if (see[s][i] > 0.01) some = true; if (!some) continue; gl.uniform2f(u.side, s ? 0 : 1, s ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, d.t); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2); } };
  set(); if (!lie.folded.length) run(0, net.tri.length);
  else { const p = net.runs[-1]; run(p[0], p[1]); forget(); fingers(foldedBones()); set(); run(p[0] + p[1], net.tri.length - p[1]); }
  gl.bindVertexArray(null); forget();
}
function foldedBones() {
  const P = fit.pts, r = fit.k * 27, all = [], b = (i, j, k = 1) => all.push([P[i][0], P[i][1], P[j][0], P[j][1], r * k, r * k]); for (const i of lie.folded) { const f = FINGERS[i]; b(f[1], f[2]); b(f[2], f[3]); }
  const c = [0, 0]; for (const i of [0, 5, 9, 13, 17]) { c[0] += P[i][0] / 5; c[1] += P[i][1] / 5; } all.skin = new Float32Array([c[0], c[1], c[0], c[1], c[0], c[1], c[0], c[1], c[0], c[1]]); all.tone = skinTone(); all.a = 1; all.core = 1; return all;
}
export function closeNet() { if (net?.vao) { const gl = stage.gl; gl.deleteVertexArray(net.vao); gl.deleteBuffer(net.live); net.vao = null; } }

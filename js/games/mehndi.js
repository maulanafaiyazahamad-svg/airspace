// Henna on the player's own hand. The design is painted on a template hand (tools/mehndi). A net of small triangles follows
// the 21 points of the real hand, so the design bends, turns and tilts with it. The henna only darkens the camera's own
// skin, so the light and the folds of the hand stay. Fresh paste stands up from the skin and shines, dry paste falls off.
import { stage, program, HEAD, forget, viewUniform, cameraPicture } from "../engine/gl.js";
import { bytes, json } from "../engine/assets.js";
import { skinTone } from "../engine/pointer.js";
import { fit, armWide } from "../engine/outline.js";

const VS = HEAD + `layout(location=0) in vec4 p; layout(location=1) in vec4 t; uniform vec4 view; uniform vec2 side; out vec2 uv, q; out float v, inside, rim;
void main(){ q=p.xy; uv=t.xy; inside=t.z; rim=t.w; v=dot(p.zw,side); gl_Position=vec4(p.xy*view.xy+view.zw,0.,1.); }`;
// state: how much is drawn, how dry, how much has fallen off, how dark the colour on the skin is. paint: colour of a paint that stays (a = 1 metal, 0.5 plain, 0 real henna)
const FS = HEAD + `in vec2 uv, q; in float v, inside; uniform sampler2D d, s; uniform vec4 cam, state, tone, paint; uniform vec2 lean; uniform float px, lamp; uniform vec4 over[10]; uniform float fat[10]; uniform int overs; out vec4 o;
float open(vec2 p){ float m=1.; for(int i=0;i<overs;i++){ vec2 b=over[i].zw-over[i].xy, c=p-over[i].xy; m*=smoothstep(-1.,1.,length(c-b*clamp(dot(c,b)/max(dot(b,b),1e-4),0.,1.))-fat[i]); } return m; }      // a folded finger covers what is painted behind it
float rnd(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
float cloud(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.)),f.x),f.y); }
vec2 hue(vec3 c){ return c.rg/(c.r+c.g+c.b+.03); }
float room(vec3 r){ float e=.12+.40*smoothstep(.15,.95,.5-.5*r.y); vec2 w=vec2(r.x+.45,r.y+.48)+lean; e+=1.15*smoothstep(.46,.20,max(abs(w.x)*1.2,abs(w.y))); e+=.7*smoothstep(.9,.985,dot(r,normalize(vec3(.62-lean.x,-.38-lean.y,.68)))); return e; }
void main(){
  vec3 k=texture(d,uv).rgb; float now=1.-smoothstep(state.x-.004,state.x+.012,k.g); vec2 at=q*cam.xy+cam.zw; vec3 c=texture(s,at).rgb;
  float on=v; if(inside<.99 && tone.a>.5){ vec2 g=1.5*abs(cam.xy); vec3 b=(c+texture(s,at+g).rgb+texture(s,at-g).rgb+texture(s,at+vec2(g.x,-g.y)).rgb+texture(s,at+vec2(-g.x,g.y)).rgb)*.2;
    vec3 w=vec3(.3,.6,.1); float far=length(hue(b)-hue(tone.rgb)), l=log((dot(b,w)+.05)/(dot(tone.rgb,w)+.05)); on*=mix((1.-smoothstep(.045,.085,far))*smoothstep(-1.5,-1.,l)*(1.-smoothstep(.75,1.15,l)),1.,inside); }
  if(overs>0) on*=open(q);
  float light=clamp(dot(c,vec3(.3,.6,.1))/(tone.a>.5?max(.04,dot(tone.rgb,vec3(.3,.6,.1))):.55),.4,1.7)*lamp, h=k.b*now;       // the light on the hand, whatever the colour of the skin
   vec2 slope=vec2(-dFdx(h),dFdy(h))*px; float p=smoothstep(.25,.62,k.r)*now;
  if(paint.a>0.){                                                   // a paint that stays: gold that mirrors the room and glitters, or plain white
    vec3 n=normalize(vec3(slope*1.25,1.)), col; vec2 id=floor(uv*vec2(520.,918.)); float z=rnd(id), y=rnd(id+3.7);
    if(paint.a>.75){ vec3 m=normalize(n+vec3(z-.5,y-.5,0.)*.34); float e=room(vec3(2.*m.z*m.xy,2.*m.z*m.z-1.)); vec3 f=normalize(vec3((z-.5)*1.7,(y-.5)*1.7,1.)); float spark=step(.72,fract(z*7.7+y*3.1))*smoothstep(1.05,1.5,room(vec3(2.*f.z*f.xy,2.*f.z*f.z-1.))); col=(paint.rgb*paint.rgb*(.22+.5*e)+paint.rgb*.62*e*e+vec3(1.,.95,.84)*(.5*smoothstep(1.,1.7,e)+.9*spark))*(.24+.80*light); }
    else col=paint.rgb*(.62+.55*clamp(dot(n,vec3(-.48,-.60,.64)),0.,1.))*(.20+.82*light);
    vec2 u=vec2(1.6)/vec2(780.,1378.); float fall=texture(d,uv-u*vec2(1.,1.7)).r; p*=smoothstep(.2,.5,k.r); float sh=(1.-p)*fall*now*.30, a=max(p,sh)*on; o=vec4(mix(vec3(0.),min(col,vec3(1.)),p/max(.001,max(p,sh)))*a,a); return; }
  float wet=1.-state.y; vec3 n=normalize(vec3(slope,1.)), dye=mix(vec3(.86,.50,.25),vec3(.45,.155,.09),state.w);
  vec3 skin=c*mix(vec3(1.),dye,k.r*now);
float left=1.; if(state.z>0.){ float piece=smoothstep(.16,.84,cloud(uv*vec2(96.,170.))*.62+cloud(uv*vec2(230.,406.))*.38); left=1.-smoothstep(piece-.05,piece+.015,state.z*1.1); }
  float up=clamp(dot(n,vec3(-.48,-.60,.64)),0.,1.), shine=pow(clamp(dot(n,vec3(-.27,-.35,.90)),0.,1.),46.), grain=rnd(floor(q*1.6));
  vec3 paste=mix(vec3(.150,.100,.045),vec3(.205,.150,.095)*(.86+.28*grain),state.y)*(.30+.95*up)*(.27+.78*light)+vec3(1.,.97,.9)*shine*(.55*wet+.03)*(.15+.75*light);
  p*=left; vec3 r=mix(skin,paste,p); float a=max(k.r*now,p)*on; o=vec4(r*a,a); }`;
// the camera's own picture inside the outline of the hand and arm: puts the arm in front of the far side of a bangle
const SKIN = HEAD + `in vec2 uv, q; in float v, inside, rim; uniform sampler2D s; uniform vec4 cam; uniform float al; out vec4 o; void main(){ float f=max(.6,fwidth(rim)), a=smoothstep(-.6*f,.9*f,rim-.4)*al; o=vec4(texture(s,q*cam.xy+cam.zw).rgb*a,a); }`;

// a black glove: a little wider than the hand, with the light and the folds of the real hand in it
const GLOVE = HEAD + `in vec2 uv, q; in float v, inside, rim; uniform sampler2D s; uniform vec4 cam, tone; uniform float al, wide, lamp; out vec4 o;
void main(){ float f=max(.8,fwidth(rim)), a=smoothstep(-f,f,rim+wide)*al; vec3 c=texture(s,q*cam.xy+cam.zw).rgb; float l=clamp(dot(c,vec3(.3,.6,.1))/max(.05,dot(tone.rgb,vec3(.3,.6,.1))),.3,1.6), in_=smoothstep(-2.,9.,rim); l=mix(.8,l,in_);
  float round_=smoothstep(-wide,17.,rim), weave=.5+.5*sin(uv.x*900.)*sin(uv.y*1590.); vec3 g=vec3(.105,.107,.115)*(.42+.62*l*l)*(.45+.55*round_)+vec3(.05,.055,.06)*pow(max(0.,l-.75),1.5)*round_+.012*weave; o=vec4(g*lamp*a,a); }`;

const CTRL = [0, 1, 2, 5, 9, 13, 17], ARM = 14, PALM = 14, FINGERS = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
let net = null, prog = null, skinP = null, gloveP = null, M = new Float32Array(15 * 6), extra = [[0, 0], [0, 0]], see = [new Float32Array(16), new Float32Array(16)];
/** The net, once for all designs. */
export async function loadNet() {
  if (net) return net;
  const j = await json("khel/haath.json"), n = j.v.length / 2, inf = [], order = [...Array(j.tri.length / 3).keys()], w = j.x1 - j.x0, h = j.y1 - j.y0;
  // corners as flat lists: which bones, how much; the palm's own rows
  j.w.forEach((l) => { const l3 = l.slice(0, 3); while (l3.length < 3) l3.push([0, 0]); inf.push(...l3.flat()); });
  const fold = (t) => { let f = -1, m = 0; for (let k = 0; k < 3; k++) for (const [b, s] of j.w[j.tri[t * 3 + k]]) if (b >= 0 && b < ARM && s > m) { m = s; f = b < 2 ? 4 : ((b - 2) / 3) | 0; } return f; }, part = order.map(fold); order.sort((a, b) => part[a] - part[b]);
  const tri = new Uint16Array(j.tri.length), runs = {}; order.forEach((t, i) => { tri.set(j.tri.slice(t * 3, t * 3 + 3), i * 3); (runs[part[t]] ||= [i * 3, 0])[1] += 3; });
  const own = new Int8Array(n).fill(-1); for (let i = 0; i < tri.length; i++) { const f = part[order[(i / 3) | 0]]; if (f >= 0) own[tri[i]] = f; }
  const fixed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const e = (j.edge[i] - 100) / 4; fixed[i * 4] = (j.v[i * 2] - j.x0) / w; fixed[i * 4 + 1] = (j.v[i * 2 + 1] - j.y0) / h; fixed[i * 4 + 2] = j.v[i * 2 + 1] > 700 ? 0 : Math.max(0, Math.min(1, (e - 1) / 15)); fixed[i * 4 + 3] = e; }
  net = { ...j, n, own, inf: new Float32Array(inf), rows: j.palm.map((r) => (r ? new Float32Array(r) : null)), tri, runs, fixed, out: new Float32Array(n * 4) }; return net;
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
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, net.fixed, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, net.tri, gl.STATIC_DRAW); gl.bindVertexArray(null);
}

const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lie = { folded: 0, all: new Float32Array(40), fat: new Float32Array(10), thumb: 0, n: 0 }, root = [1, 1, 1, 1, 1], WIDTH = [25, 24, 23, 20, 22];
/** Lays the net on the hand as engine/outline.js found it. */
export function follow(fit) {
  const P = fit.pts, T = net.p, d0 = (a, b) => Math.hypot(T[a][0] - T[b][0], T[a][1] - T[b][1]), { k, m, face, arm } = fit;
  // bones: a straight map each. A finger that shows its inside while the back of the hand is seen is folded away behind it
  const front = step(-0.3, 0.05, face[PALM]);
  net.bones.forEach(([a, b], i) => {
    let ax, ay, dx, dy, nx, ny, tx, ty, L, X, Y, len;
    if (i === ARM) { ax = 490; ay = 650; dx = 0; dy = 1; X = arm.x; Y = arm.y; tx = arm.dx * k; ty = arm.dy * k; nx = m * k * arm.wide * -arm.dy; ny = m * k * arm.wide * arm.dx; len = k; }
    else { const w = fit.wide[i < 2 ? 4 : ((i - 2) / 3) | 0]; ax = T[a][0]; ay = T[a][1]; L = d0(a, b); dx = (T[b][0] - ax) / L; dy = (T[b][1] - ay) / L; X = P[a][0]; Y = P[a][1]; tx = (P[b][0] - X) / L; ty = (P[b][1] - Y) / L; len = Math.hypot(tx, ty) || 1e-6; nx = (m * k * w * -ty) / len; ny = (m * k * w * tx) / len; }
    const o = i * 6, ex = -dy, ey = dx; M[o] = dx * tx + ex * nx; M[o + 1] = dy * tx + ey * nx; M[o + 2] = X - M[o] * ax - M[o + 1] * ay; M[o + 3] = dx * ty + ex * ny; M[o + 4] = dy * ty + ey * ny; M[o + 5] = Y - M[o + 3] * ax - M[o + 4] * ay;
    const short = i === ARM ? 1 : step(0.16, 0.42, len / k), f = face[i]; see[0][i] = step(0.06, 0.34, f) * short * front; see[1][i] = step(0.06, 0.34, -f) * short; if (i < ARM && (i === 0 || i % 3 === 2)) root[i ? ((i - 2) / 3) | 0 : 4] = short;
  });
  see[0][15] = step(0.06, 0.34, face[PALM]); see[1][15] = step(0.06, 0.34, -face[PALM]);
  net.extra.forEach(([x, y], i) => { const o = ARM * 6; extra[i][0] = M[o] * x + M[o + 1] * y + M[o + 2]; extra[i][1] = M[o + 3] * x + M[o + 4] * y + M[o + 5]; });
  const { n, inf, v, rows, out, own } = net, C = [...CTRL.map((i) => P[i]), ...extra];
  for (let i = 0; i < n; i++) {
    const x = v[i * 2], y = v[i * 2 + 1], near = own[i] < 0 ? 1 : root[own[i]]; let X = 0, Y = 0, a = 0, b = 0;
    for (let j = 0; j < 3; j++) {
      const q = inf[i * 6 + j * 2], s = inf[i * 6 + j * 2 + 1]; if (!s) continue;
      if (q < 0) { const r = rows[i]; let px = 0, py = 0; for (let c = 0; c < 9; c++) { px += r[c] * C[c][0]; py += r[c] * C[c][1]; } X += s * px; Y += s * py; a += s * see[0][15] * near; b += s * see[1][15] * near; }
      else if (q === ARM) { const d = y - 650, w = m * k * armWide(d), e = x - 490; X += s * (arm.x + arm.dx * d * k + w * e * arm.dy); Y += s * (arm.y + arm.dy * d * k - w * e * arm.dx); a += s * see[0][q]; b += s * see[1][q]; }
      else { const o = q * 6; X += s * (M[o] * x + M[o + 1] * y + M[o + 2]); Y += s * (M[o + 3] * x + M[o + 4] * y + M[o + 5]); a += s * see[0][q]; b += s * see[1][q]; }
    }
    out[i * 4] = X; out[i * 4 + 1] = Y; out[i * 4 + 2] = a; out[i * 4 + 3] = b;
  }
  net.fresh = true;
  // fingers that lie over the palm, and the thumb over both, cover what is painted there
  lie.n = lie.thumb = 0; if (!fit.solid || face[PALM] < 0.2) return;
  const put = (i, j, f, g = 0.92) => { const r = WIDTH[f] * k * fit.wide[f] * g, o = lie.n++; lie.all.set([P[i][0], P[i][1], P[j][0], P[j][1]], o * 4); lie.fat[o] = r; };
  const cx = (P[0][0] + P[5][0] + P[17][0]) / 3, cy = (P[0][1] + P[5][1] + P[17][1]) / 3, folded = FINGERS.filter((f, i) => face[2 + i * 3 + 1] < 0.3);
  if (folded.length || Math.hypot(P[4][0] - cx, P[4][1] - cy) < 150 * k) { put(3, 4, 4); lie.thumb = 1; }
  const bent = (i) => i >= 0 && i < 4 && face[2 + i * 3 + 1] < 0.3; FINGERS.forEach((f, i) => { if (bent(i)) { const g = bent(i - 1) || bent(i + 1) ? 1.3 : 1; put(f[1], f[2], i, g); put(f[2], f[3], i, g); } });      // side by side they leave no gap
}
/** Where a place of the template is on the screen now, e.g. for crumbs. */
export function place(x, y, o = [0, 0]) {
  const i = Math.floor((x - net.x0) / net.step), j = Math.floor((y - net.y0) / net.step), c = net.cells[i + "," + j]; if (!c) return null;
  const u = (x - net.x0) / net.step - i, w = (y - net.y0) / net.step - j, q = net.out, g = [(1 - u) * (1 - w), u * (1 - w), (1 - u) * w, u * w]; o[0] = o[1] = 0; for (let k = 0; k < 4; k++) { o[0] += g[k] * q[c[k] * 4]; o[1] += g[k] * q[c[k] * 4 + 1]; } return o;
}
const upload = () => { gpu(); const gl = stage.gl; if (!net.fresh) return; gl.bindBuffer(gl.ARRAY_BUFFER, net.live); gl.bufferSubData(gl.ARRAY_BUFFER, 0, net.out); net.fresh = false; };
/** Draws the hand and arm over what is behind them. */
export function paintSkin(alpha = 1) {
  const c = cameraPicture(); if (!c) return; upload(); const gl = stage.gl; skinP ||= program(VS, SKIN); const u = skinP.u; gl.useProgram(skinP.p); gl.bindVertexArray(net.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); viewUniform(u.view); gl.uniform4f(u.cam, c.sx, c.sy, c.ox, c.oy); gl.uniform1f(u.al, alpha); gl.drawElements(gl.TRIANGLES, net.tri.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); forget();
}
/** Paints a black glove over the hand, down to the wrist. wide = how far it reaches beyond the skin, in units of the template. */
export function paintGlove(alpha = 1, wide = 6) {
  const c = cameraPicture(); if (!c) return; upload(); const gl = stage.gl, t = fit.tone || skinTone() || [0.6, 0.45, 0.36]; gloveP ||= program(VS, GLOVE); const u = gloveP.u; gl.useProgram(gloveP.p); gl.bindVertexArray(net.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); viewUniform(u.view); gl.uniform4f(u.cam, c.sx, c.sy, c.ox, c.oy); gl.uniform4f(u.tone, t[0], t[1], t[2], 1); gl.uniform1f(u.wide, wide); gl.uniform1f(u.lamp, Math.min(1, fit.lamp)); gl.uniform1f(u.al, alpha); gl.drawElements(gl.TRIANGLES, net.tri.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); forget();
}
let tilt = [0, 0];
/** Paints the two designs (inside and back of the hand) on the skin. state = {drawn, dry, gone, deep}, each 0 to 1; paint = [r, g, b, kind] or null for real henna. */
export function paintHenna(inside, back, state, paint = null, alpha = 1) {
  if (alpha < 0.01) return; const c = cameraPicture(); if (!c) return; upload(); const gl = stage.gl, tone = fit.tone || skinTone(), u = prog.u, f = fit.face[PALM], g = fit.arm;
  tilt[0] += (g.dx * 0.7 - tilt[0]) * 0.3; tilt[1] += ((1 - Math.abs(f)) * 0.9 - (1 - g.dy) * 0.3 - tilt[1]) * 0.3;                                   // the mirrored room moves over the gold when the hand turns
  const set = () => { gl.useProgram(prog.p); gl.bindVertexArray(net.vao); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.d, 0); gl.uniform1i(u.s, 1); viewUniform(u.view); gl.uniform4f(u.cam, c.sx, c.sy, c.ox, c.oy); gl.uniform4f(u.state, state.drawn, state.dry, state.gone, state.deep); if (tone) gl.uniform4f(u.tone, tone[0], tone[1], tone[2], 1); else gl.uniform4f(u.tone, 0, 0, 0, 0); gl.uniform4f(u.paint, ...(paint || [0, 0, 0, 0])); gl.uniform2f(u.lean, tilt[0], tilt[1]); gl.uniform1f(u.px, 1.5 * stage.S); gl.uniform1f(u.lamp, fit.lamp); };
  const run = (from, count) => { for (const [d, s] of [[inside, 0], [back, 1]]) { if (!d?.t) continue; let some = false; for (let i = 0; i < 16; i++) if (see[s][i] > 0.01) some = true; if (!some) continue; gl.uniform2f(u.side, s ? 0 : alpha, s ? alpha : 0); gl.bindTexture(gl.TEXTURE_2D, d.t); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2); } };
  set(); gl.uniform1i(u.overs, lie.n);
  if (!lie.n) run(0, net.tri.length);
  else { const p = net.runs[-1], h = net.runs[4]; gl.uniform4fv(u.over, lie.all); gl.uniform1fv(u.fat, lie.fat); run(p[0], p[1]); gl.uniform1i(u.overs, lie.thumb); run(p[1], h[0] - p[1]); gl.uniform1i(u.overs, 0); run(h[0], h[1]); }                  // palm, fingers, thumb
  gl.bindVertexArray(null); forget();
}
/** Some places of a design where there is henna, for the crumbs. */
export const crumbs = (name) => net.crumbs?.[name.slice(2)] || [];
export function closeNet() { if (net?.vao) { const gl = stage.gl; gl.deleteVertexArray(net.vao); gl.deleteBuffer(net.live); net.vao = null; } }

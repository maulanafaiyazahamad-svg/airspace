// Cards like small enamel plates: thick, with a rounded golden rim. The back is coloured enamel over an engraved ground, with
// a golden flower on it; the front is light and shows a picture, a letter or a number. All cards of a picture are one draw call.
// They are drawn by models() (engine/model.js), so they stand in the same space as the robot's hand and get its shadow.
import { program, HEAD, FULL, stage, paint, flush, forget } from "../engine/gl.js";
import { models, lens, seen, rehearseAmong } from "../engine/model.js";
import { bitmap } from "../engine/assets.js";
import { quality } from "../engine/quality.js";
import { TALL } from "./yaad.js";

export const THICK = 0.085; const R = 0.115, BEVEL = 0.032, MOST = 40, WORDS = 20, LINES = 13;

/* ---------- the shape: one card for all of them, its front looks towards us ---------- */
function shape() {
  const round = quality.level > 1 ? 6 : 3, steps = quality.level > 1 ? 3 : 1, rim = [], v = [], ix = [], n = (round + 1) * 4, put = (x, y, z, a, b, c) => v.push(x, y, z, a, b, c);
  for (let q = 0; q < 4; q++) for (let i = 0; i <= round; i++) { const a = ((q + i / round) * Math.PI) / 2, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1; rim.push([sx * (0.5 - R), sy * (TALL / 2 - R), Math.cos(a), Math.sin(a)]); }
  const rings = []; for (let i = 0; i <= steps; i++) rings.push([Math.PI / 2 * (1 - i / steps), 1]); for (let i = 0; i <= steps; i++) rings.push([-Math.PI / 2 * (i / steps), -1]);
  for (const [t, up] of rings) { const c = Math.cos(t), s = Math.sin(t), r = R - BEVEL + BEVEL * c, z = up * (THICK / 2 - BEVEL) + BEVEL * s; for (const [x, y, a, b] of rim) put(x + a * r, y + b * r, z, a * c, b * c, s); }
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, d = b + n; ix.push(a, c, b, b, c, d); }
  const m = v.length / 6; put(0, 0, THICK / 2, 0, 0, 1); put(0, 0, -THICK / 2, 0, 0, -1); const last = (rings.length - 1) * n; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(m, i, j, m + 1, last + j, last + i); }
  return { v: new Float32Array(v), ix: new Uint16Array(ix) };
}

/* ---------- how it looks ---------- */
const VS = HEAD + `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 at; layout(location=3) in vec4 turn; layout(location=4) in vec4 cell; layout(location=5) in vec4 dye; layout(location=6) in vec4 lamp;
uniform vec4 eye; uniform vec2 deep; uniform mat3 sun; uniform vec4 around_; centroid out vec3 P, N, E, S, A; flat out vec4 T, K, D, G;
void main(){ vec3 a=p*at.w, t=2.*cross(turn.xyz,a); a+=turn.w*t+cross(turn.xyz,t); vec3 w=vec3(at.x+a.x,at.y-a.y,at.z+a.z); P=p; N=n; T=turn; K=cell; D=dye; G=lamp; A=w; E=vec3(eye.x-w.x,w.y-eye.y,eye.z-w.z);
  S=(sun*(vec3(w.x,-w.y,w.z)-around_.xyz)/around_.w)*.5+.5; float d=(eye.z-w.z)/eye.z; gl_Position=vec4((w.x-eye.x)/eye.x,(w.y-eye.y)/eye.y,deep.x+deep.y*d,d); }`;
const FS = HEAD + `centroid in vec3 P, N, E, S, A; flat in vec4 T, K, D, G; uniform samplerCube sky; uniform sampler2D cam, back, front; uniform highp sampler2DShadow sh; uniform vec4 F[${LINES}]; uniform vec2 W[${LINES}]; uniform vec4 eye; uniform int many; uniform vec2 size; uniform float room, dark, px, soft; out vec4 o;
const vec3 L=vec3(-.449,.719,.530), L2=vec3(.62,.25,.74), GOLD=vec3(1.,.655,.155);
vec3 around(vec3 d, float l){ vec3 c=textureLod(sky,d,l).rgb; return c*c*8.; } vec3 turned(vec3 v){ vec3 t=2.*cross(T.xyz,v); return v+T.w*t+cross(T.xyz,t); }
void main(){ vec3 v=normalize(E), n=normalize(N); bool pic=n.z>0.; float up=abs(n.z); vec2 q=abs(P.xy)-vec2(.5,${TALL / 2})+${R}; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-${R}, w=max(fwidth(d),.0005), flat_=smoothstep(.80,.96,up);
  vec2 uv=vec2(pic ? P.x+.5 : .5-P.x,.5-P.y/${TALL}); float gold=1.-(1.-smoothstep(-.044-w,-.044+w,d))*flat_; vec3 c; float lines=1., coat=1.; vec4 b=vec4(0.,.5,.5,.5);
  if(pic){ c=texture(front,K.xy+uv*size).rgb; c*=c; float l=1.-smoothstep(.0035,.0035+1.4*w,abs(d+.066)); gold=max(gold,l*flat_*min(1.,.0055/w)); }
  else { b=texture(back,uv); gold=max(gold,b.r*flat_); c=D.rgb*D.rgb; }
  n=normalize(n+vec3((b.gb*2.-1.)*vec2(-1.,1.)*1.5*gold*flat_,0.)); n=turned(n); float nv=clamp(dot(n,v),0.,1.), f=1.-nv; f=f*f*f*f*f; vec3 r=reflect(-v,n);
  float nl=max(dot(n,L),0.), sun=1.; if(dark>0.){ vec2 e=abs(S.xy-.5); if(max(e.x,e.y)<.49){ vec3 k=vec3(S.xy,min(S.z,.999)-.006); sun=(texture(sh,k+vec3(px,px*.4,0.)*2.)+texture(sh,k+vec3(-px*.4,px,0.)*2.)+texture(sh,k+vec3(-px,-px*.4,0.)*2.)+texture(sh,k+vec3(px*.4,-px,0.)*2.))*.25; sun=mix(1.,sun,.8); } }
  // the player's own hand throws a soft shadow too
  if(many>0){ float z=eye.z/(eye.z-A.z); vec2 a=eye.xy+(A.xy-eye.xy)*z; float m=1e4; for(int i=0;i<many;i++){ vec2 g=a-F[i].xy, h=F[i].zw-F[i].xy; float t=clamp(dot(g,h)/max(dot(h,h),.01),0.,1.); m=min(m,length(g-h*t)-mix(W[i].x,W[i].y,t)); } sun*=1.-.62*(1.-smoothstep(-soft,soft,m)); }
  vec3 lit=mix(vec3(.13,.12,.115),vec3(.30,.33,.38),n.y*.5+.5)*mix(.62,1.,sun)+vec3(1.02,.97,.89)*nl*sun+vec3(.26,.28,.32)*max(dot(n,vec3(.80,.18,.57)),0.), m0=around(r,.6), m1=around(r,1.6); if(room>0.){ vec3 h=textureLod(cam,r.xy*vec2(.38,-.38)+.5,2.2).rgb; h*=h; m0=m0*(1.-.35*room)+h*room*.6; }
  float so=mix(.5,1.,sun); vec3 x;
  if(pic) x=c*lit*1.42+m0*(.022+.5*f)*so;
  else {                                                                              // light runs along the engraved rays under the enamel
    vec2 g=normalize(P.xy*vec2(1.,.94)+1e-4); float s=length(P.xy), wave=.38*sin(s*21.-1.2); g=mat2(cos(wave),sin(wave),-sin(wave),cos(wave))*g; vec3 e=turned(vec3(g,0.)); float h1=dot(e,normalize(L+v)), h2=dot(e,normalize(L2+v)); float a1=pow(max(0.,1.-h1*h1),34.), a2=pow(max(0.,1.-h2*h2),26.), cut=.55+.9*b.a;
    x=c*(lit*.34+(a1*1.7*sun+a2*.75)*cut*(.55+.45*smoothstep(.02,.16,s)))+c*c*.10; x=x*(1.-.05-.6*f)+m0*(.042+.62*f)*so; }
  vec3 y=GOLD*(m1*.78+lit*.34)*so+m1*f*.35; x=mix(x,y,clamp(gold,0.,1.)); float edge=smoothstep(-.075,-.0,d); x=mix(x,G.rgb*(1.2+.7*m1.g),clamp(edge*edge*G.a*.95,0.,1.))+G.rgb*G.a*.10;
  x*=K.w; x=x*(1.06+x*.25)/(1.+x*.72); x=sqrt(clamp(x,0.,1.)); o=vec4(x*D.a,D.a); }`;
// one time: the drawing of the back becomes a relief. r = gold, g and b = how its surface leans, a = the engraved rays
const RELIEF = HEAD + `in vec2 uv; uniform sampler2D s; uniform vec2 px; out vec4 o; float g(vec2 d){ return texture(s,vec2(uv.x,uv.y)+d*px).r; }
void main(){ float m=g(vec2(0.)); vec2 n=vec2(0.); for(int i=1;i<4;i++){ float k=float(i)*1.1; n+=vec2(g(vec2(k,0.))-g(vec2(-k,0.)),g(vec2(0.,k))-g(vec2(0.,-k)))/3.; }
  vec2 p=vec2(uv.x-.5,(uv.y-.5)*${TALL}); float r=length(p), t=atan(p.y,p.x), l=.5+.5*sin(96.*t+ 9.*sin(r*21.-1.2)); l=mix(.5,l,smoothstep(.04,.14,r)); o=vec4(m,.5+n*.5,l); }`;

/* ---------- the golden flower on the back ---------- */
function flower(c, w, h) {
  c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); c.scale(w, w); c.strokeStyle = c.fillStyle = "#fff"; c.lineCap = c.lineJoin = "round";
  const T = Math.PI * 2, dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); }, ring = (r, l) => { c.lineWidth = l; c.beginPath(); c.arc(0, 0, r, 0, T); c.stroke(); }, turn = (n, f, off = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(((i + off) / n) * T); f(i); c.restore(); } };
  const leaf = (a, b, w) => { const l = b - a; c.beginPath(); c.moveTo(a, 0); c.bezierCurveTo(a + l * 0.12, w * 0.95, a + l * 0.62, w * 1.12, b, 0); c.bezierCurveTo(a + l * 0.62, -w * 1.12, a + l * 0.12, -w * 0.95, a, 0); };
  const line = (l) => { c.lineWidth = l; c.stroke(); };
  dot(0, 0, 0.027); ring(0.043, 0.008); turn(8, () => { leaf(0.054, 0.142, 0.026); line(0.0085); leaf(0.074, 0.118, 0.010); c.fill(); }); turn(8, () => dot(0.128, 0, 0.0072), 0.5);
  ring(0.158, 0.0075); turn(16, () => { leaf(0.17, 0.285, 0.026); line(0.0085); leaf(0.196, 0.25, 0.0105); c.fill(); }); turn(16, () => { leaf(0.232, 0.322, 0.014); c.fill(); dot(0.341, 0, 0.0085); }, 0.5);
  // above and below: a bud between two curled leaves
  for (const s of [1, -1]) {
    c.save(); c.scale(1, s); c.translate(0, -0.447); c.rotate(-Math.PI / 2); leaf(-0.045, 0.075, 0.027); line(0.0085); leaf(-0.018, 0.04, 0.0095); c.fill(); dot(-0.064, 0, 0.0085); c.restore();
    for (const e of [1, -1]) { c.save(); c.scale(e, s); c.translate(0.052, -0.425); c.beginPath(); c.moveTo(-0.028, 0.026); c.bezierCurveTo(0.03, 0.03, 0.10, 0.016, 0.112, -0.034); c.bezierCurveTo(0.118, -0.066, 0.078, -0.078, 0.064, -0.052); line(0.0085); c.beginPath(); c.moveTo(0.03, 0.022); c.bezierCurveTo(0.028, -0.004, 0.042, -0.022, 0.058, -0.022); c.bezierCurveTo(0.054, -0.004, 0.048, 0.012, 0.03, 0.022); c.fill(); dot(0.079, -0.046, 0.0075); c.restore(); }
  }
  // the four corners
  for (const x of [1, -1]) for (const y of [1, -1]) {
    c.save(); c.translate(x * 0.408, y * 0.533); c.scale(-x, -y); dot(0, 0, 0.0145); for (const a of [0, 0.5236, 1.0472, 1.5708]) { c.save(); c.rotate(a); leaf(0.026, a % 1.5708 ? 0.112 : 0.15, 0.0155); line(0.0075); c.restore(); } for (const a of [0.2618, 0.7854, 1.309]) dot(Math.cos(a) * 0.112, Math.sin(a) * 0.112, 0.0068); c.restore();
  }
  const frame = (i, l) => { c.lineWidth = l; c.beginPath(); c.roundRect(-0.5 + i, -TALL / 2 + i, 1 - 2 * i, TALL - 2 * i, R - i * 0.8); c.stroke(); }; frame(0.064, 0.0075);
}

/* ---------- the fronts ---------- */
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
/** One front into c at 0, 0, w × h. f = { pic: bitmap, tone, big: "A", mark: "A", many: 3, hue } */
function front(c, w, h, f) {
  const u = w / 100, g = c.createRadialGradient(w * 0.42, h * 0.34, 0, w * 0.5, h * 0.5, h * 0.72), hue = f.hue ?? 40, s = f.sat ?? 60; g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, hsl(hue, s, 95)); g.addColorStop(1, hsl(hue, s, 85)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h / 2); c.strokeStyle = hsl(hue, s, 62, 0.16); c.lineWidth = u * 0.7; for (let i = 0; i < 24; i++) { c.save(); c.rotate((i / 24) * 6.2832); c.beginPath(); c.moveTo(18 * u, 0); c.quadraticCurveTo(34 * u, 7 * u, 50 * u, 0); c.quadraticCurveTo(34 * u, -7 * u, 18 * u, 0); c.stroke(); c.restore(); } c.restore();
  const put = (b, x, y, bw, bh, shadow = 1) => { const k = Math.min(bw / b.width, bh / b.height), a = b.width * k, e = b.height * k; c.save(); c.shadowColor = "rgba(40,20,0,.42)"; c.shadowBlur = 5 * u * shadow; c.shadowOffsetY = 2.6 * u * shadow; c.drawImage(b, x - a / 2, y - e / 2, a, e); c.restore(); };
  const word = (t, x, y, high, wide, small) => {
    c.save(); c.font = "700 200px Baloo, Geist, sans-serif"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; const m = c.measureText(t), tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min((wide * u) / tw, (high * u) / th);
    c.translate(x, y); c.scale(k, k); c.translate((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const q = c.createLinearGradient(0, -m.actualBoundingBoxAscent, 0, m.actualBoundingBoxDescent);
    if (small) { c.fillStyle = hsl(hue, 80, 32); c.fillText(t, 0, 0); c.restore(); return; }
    q.addColorStop(0, hsl(hue, 88, 58)); q.addColorStop(1, hsl(hue, 92, 36)); c.shadowColor = "rgba(40,20,0,.45)"; c.shadowBlur = 6 * u; c.shadowOffsetY = 3 * u; c.strokeStyle = "#fff"; c.lineWidth = (4.4 * u) / k; c.strokeText(t, 0, 0); c.shadowColor = "transparent"; c.fillStyle = q; c.fillText(t, 0, 0); c.restore();
  };
  if (f.big) return word(f.big, w / 2, h * 0.5, 62, 66);
  if (f.many) { const n = f.many, rows = n < 3 ? [n] : n < 5 ? [Math.ceil(n / 2), n >> 1] : n < 7 ? [Math.ceil(n / 2), n >> 1] : n < 10 ? [Math.ceil(n / 3), Math.round((n - Math.ceil(n / 3)) / 2), n - Math.ceil(n / 3) - Math.round((n - Math.ceil(n / 3)) / 2)] : [3, 4, 3]; const most = Math.max(...rows), cell = Math.min((n === 1 ? 62 : 76) / most, (n === 1 ? 70 : 88) / rows.length); rows.forEach((m, j) => { for (let i = 0; i < m; i++) put(f.pic, w / 2 + (i - (m - 1) / 2) * cell * u, h / 2 + (j - (rows.length - 1) / 2) * cell * 1.06 * u, cell * 0.9 * u, cell * 0.96 * u, 0.55); }); return; }
  put(f.pic, w / 2, h * (f.mark ? 0.54 : 0.5), 72 * u, (f.mark ? 78 : 86) * u); if (f.mark) word(f.mark, w * 0.2, h * 0.165, 15, 20, true);
}
/** The middle colour of a picture, as [hue, how strong], for the ground it lies on. */
function tone(b) { const d = paint(8, 8, (c) => c.drawImage(b, 0, 0, 8, 8)).getContext("2d").getImageData(0, 0, 8, 8).data; let r = 0, g = 0, l = 0, n = 0; for (let i = 0; i < 256; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]), k = (d[i + 3] / 255) * (m ? 1 - Math.min(d[i], d[i + 1], d[i + 2]) / m : 0) + 0.01; r += d[i] * k; g += d[i + 1] * k; l += d[i + 2] * k; n += k; } r /= n; g /= n; l /= n; const x = Math.max(r, g, l), y = Math.min(r, g, l), e = x - y || 1; return [((x === r ? (g - l) / e : x === g ? 2 + (l - r) / e : 4 + (r - g) / e) * 60 + 360) % 360, Math.min(75, (e / (x || 1)) * 90)]; }

/* ---------- opening ---------- */
let P = null;
export async function openCards() {
  const gl = stage.gl, prog = program(VS, FS), s = shape(), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), each = gl.createBuffer(); flush();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, MOST * WORDS * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, WORDS * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
  P = { prog, vao, vb, ib, each, count: s.ix.length, mem: new Float32Array(MOST * WORDS), back: relief(), front: null, cells: [], size: [1, 1], lines: new Float32Array(LINES * 4), wides: new Float32Array(LINES * 2) }; forget(); rehearseAmong(prog, true);
}
export function closeCards() { if (!P) return; const gl = stage.gl; gl.deleteVertexArray(P.vao); for (const b of [P.vb, P.ib, P.each]) gl.deleteBuffer(b); gl.deleteTexture(P.back); if (P.front) gl.deleteTexture(P.front); gl.deleteProgram(P.prog.p); P = null; }
function relief() {
  const gl = stage.gl, w = quality.level > 2 ? 512 : quality.level > 0 ? 384 : 256, h = Math.round(w * TALL), p = program(FULL, RELIEF), t = gl.createTexture(), s = gl.createTexture(), f = gl.createFramebuffer(), vao = gl.createVertexArray(), drawing = paint(w, h, flower); gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(h)), gl.RGBA8, w, h); gl.bindTexture(gl.TEXTURE_2D, s); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawing); for (const x of [s, t]) { gl.bindTexture(gl.TEXTURE_2D, x); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, x === t ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
  gl.bindTexture(gl.TEXTURE_2D, s); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(p.p); gl.uniform2f(p.u.px, 1 / w, 1 / h); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteTexture(s); gl.deleteFramebuffer(f); gl.deleteVertexArray(vao); gl.deleteProgram(p.p); gl.bindVertexArray(null); forget(); return t;
}
const pics = new Map(); let newest = 0;
/** Paints the fronts that are needed now, all into one picture. list = [{ pic: "mango", big, mark, many, hue }, …] Afterwards front i of the list is card.face = i. Called again before it is done: only the newest one paints. */
export async function fronts(list) {
  const my = ++newest, names = [...new Set(list.map((f) => f.pic).filter(Boolean))]; for (const [k, b] of pics) if (!names.includes(k)) { b.close?.(); pics.delete(k); } await Promise.all(names.filter((n) => !pics.has(n)).map(async (n) => { const b = await bitmap(`things/${n}.webp`); if (pics.has(n)) b.close?.(); else pics.set(n, b); })); if (!P || my !== newest) return false;
  const gl = stage.gl, w = [112, 144, 192, 224, 272][quality.level], h = Math.round(w * TALL), cols = Math.min(list.length, Math.ceil(Math.sqrt(list.length * TALL))), rows = Math.ceil(list.length / cols), pad = 3, W = cols * (w + pad * 2), H = rows * (h + pad * 2);
  const all = paint(W, H, (c) => list.forEach((f, i) => { const b = f.pic && pics.get(f.pic), q = { ...f, pic: b }; if (b && f.hue === undefined) [q.hue, q.sat] = (b.tone ||= tone(b)); c.save(); c.translate((i % cols) * (w + pad * 2), ((i / cols) | 0) * (h + pad * 2)); c.beginPath(); c.rect(0, 0, w + pad * 2, h + pad * 2); c.clip(); c.translate(pad, pad); front(c, w, h, q); c.restore(); }));
  flush(); gl.activeTexture(gl.TEXTURE0); P.front ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, P.front); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, all); gl.generateMipmap(gl.TEXTURE_2D); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); forget();
  P.size = [w / W, h / H]; P.cells = list.map((_, i) => [((i % cols) * (w + pad * 2) + pad) / W, (((i / cols) | 0) * (h + pad * 2) + pad) / H]); return true;
}

/* ---------- drawing ---------- */
/** Draws cards (from the one farthest away to the nearest), together with other models like the robot's hand.
 *  card = { x, y, z, size (its width in px), Q, face, dye: [r, g, b] of the enamel, a, light: [r, g, b, how much] on its rim, bright }
 *  hand = lines [[x0, y0, x1, y1, r0, r1], …] of the player's hand on the screen, which throws a soft shadow on them */
export function drawCards(cards, now, { things = [], hand = null, move = [0, 0], soft = 10 } = {}) {
  if (!P || (!cards.length && !things.length)) return; if (!cards.length) return models(things, now); const m = P.mem, n = Math.min(MOST, cards.length); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0, o = 0; i < n; i++, o += WORDS) { const c = cards[i], e = P.cells[c.face] || P.cells[0] || [0, 0], l = c.light, [x, y, k] = seen(c.x, c.y, c.z), r = c.size * k * 0.82 + 2; m[o] = c.x; m[o + 1] = c.y; m[o + 2] = c.z; m[o + 3] = c.size; m.set(c.Q, o + 4); m[o + 8] = e[0]; m[o + 9] = e[1]; m[o + 10] = 0; m[o + 11] = c.bright ?? 1; m.set(c.dye, o + 12); m[o + 15] = c.a ?? 1; if (l) m.set(l, o + 16); else m[o + 19] = 0; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
  const box = [Math.max(0, x0), Math.max(0, y0), Math.min(stage.W, x1), Math.min(stage.H, y1)], among = box[2] <= box[0] || box[3] <= box[1] ? null : { box, draw(view, deep, lamp) {
    const gl = stage.gl, u = P.prog.u; gl.useProgram(P.prog.p); gl.bindVertexArray(P.vao); gl.bindBuffer(gl.ARRAY_BUFFER, P.each); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m, 0, n * WORDS);
    gl.uniform4f(u.eye, stage.W / 2, stage.H / 2, lens.far, 0); gl.uniform2f(u.deep, deep[0], deep[1]); gl.uniformMatrix3fv(u.sun, false, lamp.sun); gl.uniform4fv(u.around_, lamp.around); gl.uniform1f(u.px, lamp.px); gl.uniform1f(u.dark, lamp.dark ? 1 : 0); gl.uniform1f(u.room, lamp.room); gl.uniform2f(u.size, P.size[0], P.size[1]);
    let k = 0; if (hand && quality.level > 1) for (const l of hand) { if (k === LINES) break; P.lines[k * 4] = l[0] + move[0]; P.lines[k * 4 + 1] = l[1] + move[1]; P.lines[k * 4 + 2] = l[2] + move[0]; P.lines[k * 4 + 3] = l[3] + move[1]; P.wides[k * 2] = l[4]; P.wides[k * 2 + 1] = l[5]; k++; } gl.uniform1i(u.many, k); if (k) { gl.uniform4fv(u.F, P.lines); gl.uniform2fv(u.W, P.wides); gl.uniform1f(u.soft, soft); }
    gl.uniform1i(u.sky, 0); gl.uniform1i(u.cam, 1); gl.uniform1i(u.sh, 2); gl.uniform1i(u.back, 4); gl.uniform1i(u.front, 5); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, P.back); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, P.front);
    gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.drawElementsInstanced(gl.TRIANGLES, P.count, gl.UNSIGNED_SHORT, 0, n); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  } };
  models(things, now, { among });
}

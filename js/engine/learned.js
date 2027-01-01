// What a small network has learned about hands. Colours alone can't tell a hand from a wall of its own colour, or the bright side of a finger from the lamp behind it; somebody who has seen many hands can. This network has seen thousands of
// real ones of all colours, in every kind of light, and says for every point of a small picture whether it is hand (tools/net/ made it; its 37,000 numbers are in assets/hand/learned.bin). It gets the camera's picture turned and scaled
// so that the hand always stands upright and is always of the same size, the colours next to the mean colour of the hand, what happens inside every point (the edge between a bright finger and a bright wall is a thin line), and where the 21 points of the tracker are.
// It runs on the graphics chip: every layer is a picture with tiles side by side, 4 channels in each tile, two rows of nothing around every tile, so that what lies outside counts as 0. One look is about 1.5 million reads in 27 small pictures.
import { stage, program, HEAD, into, forget, surface, dropSurface, warm, pic } from "./gl.js";
import { bytes } from "./assets.js";

export const W = 96, H = 128; const UW = 2.5, TOP = 2.32, RIM = 2;                                  // points of its picture; how many palm lengths it is wide, how many it reaches above the wrist
const FAT = [[5, 6, 0.101, 0.088], [6, 7, 0.088, 0.079], [7, 8, 0.079, 0.073], [9, 10, 0.098, 0.09], [10, 11, 0.09, 0.082], [11, 12, 0.082, 0.077], [13, 14, 0.092, 0.082], [14, 15, 0.082, 0.074], [15, 16, 0.074, 0.071], [17, 18, 0.088, 0.073], [18, 19, 0.073, 0.067], [19, 20, 0.067, 0.062], [1, 2, 0.131, 0.108], [2, 3, 0.108, 0.087], [3, 4, 0.087, 0.077],
  [0, 5, 0.13, 0.13], [0, 9, 0.13, 0.13], [0, 13, 0.13, 0.13], [0, 17, 0.13, 0.13], [0, 1, 0.14, 0.14], [1, 5, 0.13, 0.13]], BEYOND = 0.045;                 // how thick a finger is around its bones: from, to, half as wide there, there
const MIDS = [[0, 9, 0.35], [0, 9, 0.65], [0, 5, 0.6], [0, 17, 0.6], [0, 13, 0.7], [5, 6, 0.5], [9, 10, 0.5], [13, 14, 0.5], [17, 18, 0.5], [6, 7, 0.5], [10, 11, 0.5], [14, 15, 0.5], [2, 3, 0.5], [0, 5, 0.85]];      // places that are surely hand: the mean colour comes from them
let data = null, coming = null, G = null;
/** Brings the numbers. */
export const loadLearned = () => (coming ||= bytes("hand/learned.bin").then((b) => { const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), h = new Uint16Array(b.slice(4 + n)), f = new Float32Array(h.length); for (let i = 0; i < h.length; i++) { const v = h[i], e = (v >> 10) & 31, m = v & 1023; f[i] = (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)); } data = { ...head, get: (name) => { const l = head.layers[name]; return { d: f.subarray(l[0], l[0] + l[1].reduce((a, b) => a * b, 1)), s: l[1] }; } }; return true; }).catch((e) => { coming = null; console.warn(e); return false; }));

/* ---------- the layers ---------- */
// t: which tile, k: which numbers. A phone need not take more than 16 KB of numbers at once, so a big layer is drawn in two or three goes
const TILE = HEAD + `uniform vec4 g; uniform vec2 size; uniform int base; flat out int t; flat out int k; flat out ivec2 o; void main(){ k=gl_InstanceID; t=k+base; int c=int(g.z); o=ivec2(${RIM})+ivec2(t%c,t/c)*(ivec2(g.xy)+${RIM * 2}); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((vec2(o)+q*g.xy)/size*2.-1.,0.,1.); }`;
const PART = HEAD + `flat in int t; flat in int k; flat in ivec2 o; out vec4 c; uniform sampler2D x; uniform ivec4 a; ivec2 at(int i){ return ivec2(${RIM})+ivec2(i%a.z,i/a.z)*(a.xy+${RIM * 2}); }\n`;
const SKIN = `uniform sampler2D s; uniform vec2 pt[21]; flat out vec3 skin; vec3 mean(){ vec4 m=vec4(0.); ${MIDS.map(([a, b, u]) => `m+=textureLod(s,(mix(pt[${a}],pt[${b}],${u.toFixed(2)})+${RIM}.)/vec2(${W + 2 * RIM}.,${H + 2 * RIM}.),0.);`).join(" ")} return m.rgb/max(m.a,.5); }\n`;
const src = {
  look: [HEAD + `uniform vec2 size; void main(){ gl_Position=vec4((${RIM}.+vec2(gl_VertexID&1,gl_VertexID>>1)*vec2(${W}.,${H}.))/size*2.-1.,0.,1.); }`,
    HEAD + `uniform sampler2D x; uniform vec4 m, cam, L[21]; uniform vec2 org, R[21]; layout(location=0) out vec4 c; layout(location=1) out vec4 p; layout(location=2) out vec4 d;
      void main(){ vec2 q=gl_FragCoord.xy-${RIM}.; vec3 s=vec3(0.); float in_=1., lo=9., hi=-9., mid=0.; d=vec4(0.); for(int i=0;i<9;i++){ vec2 h=q+(vec2(i%3,i/3)-1.)/3., u=(org+m.xy*h.x+m.zw*h.y)*cam.xy+cam.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) in_=0.; vec3 v=textureLod(x,u,0.).rgb; float y=log(dot(v,vec3(.3,.6,.1))+.05); s+=v; lo=min(lo,y); hi=max(hi,y); mid+=y/9.; d.xy+=vec2(i%3-1,i/3-1)*y/3.; } c=vec4(log(s/9.+.05)*in_,in_); d=clamp(vec4(d.xy,lo-mid,hi-mid)*4.,-1.,1.)*in_;
        float f=0., g=0., b=0., t=0., v=0.; for(int i=0;i<21;i++){ vec2 a=L[i].zw-L[i].xy, e=q-L[i].xy; float w=clamp(dot(e,a)/max(dot(a,a),1e-4),0.,1.), z=1.-length(e-a*w)/(2.*mix(R[i].x,R[i].y,w)); if(i<15){ v=i%3==0?z:max(v,z); if(i%3==2){ if(v>f){ g=f; f=v; } else g=max(g,v); } } else b=max(b,z); }
        p=vec4(f,b,g,0.); }`],
  stem: (n) => [TILE.replace("void main(){", SKIN + "void main(){ skin=mean();"), PART + `flat in vec3 skin; uniform sampler2D y, z; layout(std140) uniform K { mat4 m[${27 * n}]; vec4 b[${n}]; };
      void main(){ ivec2 p=(ivec2(gl_FragCoord.xy)-o)*2+${RIM}; vec4 v=b[k]; for(int i=0;i<9;i++){ ivec2 q=p+ivec2(i%3-1,i/3-1); vec4 l=texelFetch(x,q,0); l.rgb-=skin*l.a; v+=m[k*27+i*3]*l+m[k*27+i*3+1]*texelFetch(y,q,0)+m[k*27+i*3+2]*texelFetch(z,q,0); } c=max(v,0.); }`],
  deep: (n) => [TILE, PART + `uniform ivec2 s; layout(std140) uniform K { vec4 w[${9 * n}]; }; void main(){ ivec2 p=at(t)+(ivec2(gl_FragCoord.xy)-o)*s.x; vec4 v=vec4(0.); for(int i=0;i<9;i++) v+=texelFetch(x,p+ivec2(i%3-1,i/3-1)*s.y,0)*w[t*9+i]; c=v; }`],
  mix: (i, n) => [TILE, PART + `uniform sampler2D y; uniform float res; layout(std140) uniform K { mat4 m[${i * n}]; vec4 b[${n}]; }; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)-o; vec4 v=b[k]; for(int i=0;i<${i};i++) v+=m[k*${i}+i]*texelFetch(x,at(i)+p,0); c=max(v,0.); if(res>.5) c+=texelFetch(y,ivec2(gl_FragCoord.xy),0); }`],
  up: (i, n) => [TILE, PART + `uniform sampler2D y; uniform vec2 from; layout(std140) uniform K { mat4 m[${i * n}]; vec4 b[${n}]; }; void main(){ vec2 p=clamp((gl_FragCoord.xy-vec2(o))*.5,vec2(.5),vec2(a.xy)-.5); vec4 v=b[k]; for(int i=0;i<${i};i++) v+=m[k*${i}+i]*textureLod(x,(vec2(at(i))+p)/from,0.); c=max(v,0.)+texelFetch(y,ivec2(gl_FragCoord.xy),0); }`],
  head: (i) => [TILE, PART + `layout(std140) uniform K { vec4 w[${4 * i}]; vec4 b; }; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)-o, q=p/2; int n=(p.x&1)+(p.y&1)*2; float v=b[n]; for(int i=0;i<${i};i++) v+=dot(w[n*${i}+i],texelFetch(x,at(i)+q,0)); c=vec4(v,0.,0.,1.); }`],
  fine: () => [TILE.replace("void main(){", SKIN + "void main(){ skin=mean();"), PART + `flat in vec3 skin; uniform sampler2D y, z, d; layout(std140) uniform K { mat4 m[27]; vec4 b; }; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 v=b; for(int i=0;i<9;i++){ ivec2 q=p+ivec2(i%3-1,i/3-1); vec4 e=texelFetch(y,q,0), l=texelFetch(z,q,0); e.rgb-=skin*e.a; v+=m[i*3]*vec4(texelFetch(x,q,0).r,e.rgb)+m[i*3+1]*vec4(e.a,l.xyz)+m[i*3+2]*texelFetch(d,q,0); } c=max(v,0.); }`],
  // The answer of the picture before counts a little where both say nearly the same: so the edge doesn't shiver. Both pictures lie on the hand in the same way, however it moves
  calm: () => [TILE, PART + `uniform sampler2D y; uniform float old; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float a=texelFetch(x,p,0).r, b=texelFetch(y,p,0).r, d=abs(1./(1.+exp(-a))-1./(1.+exp(-b))); c=vec4(mix(a,b,old*(1.-smoothstep(.12,.45,d))),0.,0.,1.); }`],
  last: () => [TILE, PART + `uniform sampler2D y; layout(std140) uniform K { vec4 w[9]; vec4 b; }; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float v=b.x+texelFetch(y,p,0).r; for(int i=0;i<9;i++) v+=dot(w[i],texelFetch(x,p+ivec2(i%3-1,i/3-1),0)); c=vec4(v,0.,0.,1.); }`],
};
src.look[1] = src.look[1].replace("p=vec4(f,b,g,0.);", "for(int i=2;i<15;i+=3) t=max(t,1.-length(q-tip[i/3])/(3.*tr[i/3])); p=max(vec4(f,b,g,t),0.);").replace("uniform vec2 org,", "uniform vec2 tip[5]; uniform float tr[5]; uniform vec2 org,");
async function build(rest) {
  const gl = stage.gl; if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no fine colours");
  const made = new Map(), prog = async (kind, ...n) => { const k = kind + n; let p = made.get(k); if (!p) { await rest(); const s = src[kind]; p = program(...(typeof s === "function" ? s(...n) : s)); const i = gl.getUniformBlockIndex(p.p, "K"); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.p, i, 0); made.set(k, p); } return p; };
  const room = (w, h, tiles, extra = 0) => { const cols = Math.min(4, tiles), rows = Math.ceil(tiles / cols), tw = cols * (w + 2 * RIM), th = rows * (h + 2 * RIM), tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, tw, th); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const all_ = Array.from({ length: 1 + extra }, tex), [t, t2, t3] = all_, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); all_.forEach((q, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, q, 0)); if (extra) gl.drawBuffers(all_.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no room for the network"); const r = { t, t2, t3, f, w: tw, h: th, vw: 1, vh: 1, tw: w, th: h, cols, tiles }; into(r, true); into(null); return r; };
  // the numbers of all layers, one after the other in one buffer of the chip
  const parts = []; let size = 0; const align = gl.getParameter(gl.UNIFORM_BUFFER_OFFSET_ALIGNMENT), put = (f) => { const at = size; parts.push([at, f]); size += Math.ceil((f.length * 4) / align) * align; return [at, f.length * 4]; };
  const most = (ni) => Math.max(1, Math.floor(16384 / (ni * 64 + 16)));              // so many tiles in one go
  const mats = (name, bias, one = 1e9) => {                                        // weights [out, in, y, x] as matrices: for every 4 of out, for every place (y, x), for every 4 of in. In goes of `one` tiles
    const { d, s } = data.get(name), [O, I] = s, ky = s[2] || 1, kx = s[3] || 1, no = Math.ceil(O / 4), ni = Math.ceil(I / 4), goes = [];
    for (let o0 = 0; o0 < no; o0 += one) { const n = Math.min(one, no), here = Math.min(n, no - o0), f = new Float32Array(n * ni * ky * kx * 16 + n * 4); let k = 0;
      for (let o = o0; o < o0 + here; o++) for (let q = 0; q < ky * kx; q++) for (let i = 0; i < ni; i++) for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++, k++) f[k] = o * 4 + r < O && i * 4 + c < I ? d[((o * 4 + r) * I + i * 4 + c) * ky * kx + q] : 0;
      f.set(data.get(bias).d.subarray(o0 * 4, Math.min(O, (o0 + here) * 4)), n * ni * ky * kx * 16); goes.push([...put(f), o0, here]); }
    return goes; };
  const vecs = (name) => { const { d, s } = data.get(name), n = s[0] / 4, f = new Float32Array(n * 36); for (let t = 0; t < n; t++) for (let q = 0; q < 9; q++) for (let c = 0; c < 4; c++) f[(t * 9 + q) * 4 + c] = d[(t * 4 + c) * 9 + q]; return [[...put(f), 0, n]]; };
  const [a, b, c] = data.w, [n1, n2, n3] = data.n, [ta, tb, tc] = [a / 4, b / 4, c / 4], steps = [], w1 = W / 2, h1 = H / 2;
  const first = room(W, H, 1, 2); let x = room(w1, h1, ta); steps.push({ p: await prog("stem", ta), to: x, from: first, y: first.t2, z: first.t3, k: mats("stem.w", "stem.b"), skin: first.t });
  const sep = async (name, from, tiles, w, h, stride, dil, res) => { const d = room(w, h, from.tiles), o = room(w, h, tiles); const one = Math.min(tiles, most(from.tiles)); steps.push({ p: await prog("deep", from.tiles), to: d, from, s: [stride, dil], k: vecs(name + ".dw") }, { p: await prog("mix", from.tiles, one), to: o, from: d, y: res ? from.t : null, res, k: mats(name + ".pw", name + ".b", one) }); return o; };
  for (let i = 0; i < n1; i++) x = await sep("e1." + i, x, ta, w1, h1, 1, 1, true); const s1 = x; x = await sep("d2", x, tb, w1 / 2, h1 / 2, 2, 1, false); for (let i = 0; i < n2; i++) x = await sep("e2." + i, x, tb, w1 / 2, h1 / 2, 1, 1, true); const s2 = x; x = await sep("d3", x, tc, w1 / 4, h1 / 4, 2, 1, false); for (let i = 0; i < n3; i++) x = await sep("e3." + i, x, tc, w1 / 4, h1 / 4, 1, 1 + (i % 2), true);
  const up = async (name, from, skip) => { const o = room(skip.tw, skip.th, skip.tiles); const one = Math.min(skip.tiles, most(from.tiles)); steps.push({ p: await prog("up", from.tiles, one), to: o, from, y: skip.t, k: mats(name + ".w", name + ".b", one) }); return o; };
  x = await up("u2", x, s2); x = await sep("f2", x, tb, w1 / 2, h1 / 2, 1, 1, true); x = await up("u1", x, s1); x = await sep("f1", x, ta, w1, h1, 1, 1, true);
  const z = room(W, H, 1), r = room(W, H, 1), out = room(W, H, 1); { const { d } = data.get("head.w"), f = new Float32Array(16 * ta + 4); f.set(d.subarray(0, 4 * a)); f.set(data.get("head.b").d, 16 * ta); steps.push({ p: await prog("head", ta), to: z, from: x, k: [[...put(f), 0, 1]] }); }
  steps.push({ p: await prog("fine"), to: r, from: z, y: first.t, z: first.t2, d: first.t3, k: mats("r1.w", "r1.b"), skin: first.t }); { const f = new Float32Array(40), { d } = data.get("r2.w"); for (let q = 0; q < 9; q++) for (let i = 0; i < 4; i++) f[q * 4 + i] = d[i * 9 + q]; f[36] = data.get("r2.b").d[0]; steps.push({ p: await prog("last"), to: out, from: r, y: z.t, k: [[...put(f), 0, 1]] }); }
  const buf = gl.createBuffer(), whole = new Float32Array(size / 4); for (const [at, f] of parts) whole.set(f, at / 4); gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferData(gl.UNIFORM_BUFFER, whole, gl.STATIC_DRAW); gl.bindBuffer(gl.UNIFORM_BUFFER, null); into(null);
  return { look: await prog("look"), first, steps, out, buf, calm: await prog("calm"), two: [room(W, H, 1), room(W, H, 1)], turn: 0, at: -1e9 };
}
let making = null, hurry = false, J = null, D = null;
/** Builds everything, one program after the other, and draws once with each. pause(): waits until there is time for the next one, for the home screen. Without it, as quickly as it goes. Gives true, or false when this phone can't do it. */
export function openLearned(pause) {
  if (!pause) hurry = true;
  return (making ||= (async () => {
    const rest = async () => { if (!hurry) await pause(); };
    try {
      if (!(await loadLearned())) { making = null; return false; } const g = await build(rest), steps = g.steps; g.steps = []; G = g; await rest(); J = { p: joiner(), outs: [], turn: 0 }; await rest(); D = sides();
      const P = Array.from({ length: 21 }, (_, i) => [200 + ((i + 3) >> 2) * 12, 500 - i * 9]), cam = { sx: 1 / stage.W, sy: 1 / stage.H, ox: 0, oy: 0 }, go = () => warm(() => { g.at = -1e9; handIn(P, pic.white.t, cam, 0); }), seen = new Set(); await rest(); go();
      for (const q of steps) if (!seen.has(q.p)) { seen.add(q.p); await rest(); g.steps = [q]; go(); }
      g.steps = steps; await rest(); go(); return true;
    } catch (e) { G = null; console.warn(e); return false; }
  })());
}

/* ---------- one look ---------- */
const M = new Float32Array(6), pt = new Float32Array(42), L = new Float32Array(84), R = new Float32Array(42), tip = new Float32Array(10), tr = new Float32Array(5); let palm = 1;
/** How the picture of the network lies on the screen: P are the 21 points there. M: [how one point to the right goes (x, y), one point down (x, y), where its corner is (x, y)] */
export function frame(P) {
  const dx = P[9][0] - P[0][0], dy = P[9][1] - P[0][1], l = Math.hypot(dx, dy), k0 = Math.max(l, 1.25 * Math.hypot(P[5][0] - P[17][0], P[5][1] - P[17][1]), 1e-3), ux = dx / Math.max(l, 1e-6), uy = dy / Math.max(l, 1e-6), rx = -uy, ry = ux; let x = 0, y1 = -1e9, y0 = 1e9;
  for (const q of P) { const a = q[0] - P[0][0], b = q[1] - P[0][1], v = (a * ux + b * uy) / k0; x = Math.max(x, Math.abs(a * rx + b * ry) / k0); y1 = Math.max(y1, v); y0 = Math.min(y0, v); }
  const k = k0 * Math.max(1, (x + 0.14) / (UW / 2), (y1 + 0.16) / TOP, (0.1 - y0) / ((UW * H) / W - TOP)), s = (UW * k) / W; M[0] = rx * s; M[1] = ry * s; M[2] = -ux * s; M[3] = -uy * s; M[4] = P[0][0] - (rx * s * W) / 2 + ux * TOP * k; M[5] = P[0][1] - (ry * s * W) / 2 + uy * TOP * k; palm = k0 / s; return M;
}
/** Looks at the hand with the points P (on the screen) in the camera's picture t; cam: how it lies on the screen, as from cameraPicture(). Gives { t: a picture whose red says how sure it is that a point is hand (0: undecided, above: hand), M: how it lies on the screen, see frame(), w, h, rim: of the picture } */
export const learned = (P, t, cam) => { if (!G) return null; start(P, t, cam); layers(0, 99); return ends(); };
const HALF = 14;                                             // so many layers belong to the first half of a look
function start(P, t, cam) {
  const gl = stage.gl, m = frame(P), det = m[0] * m[3] - m[1] * m[2];
  for (let i = 0; i < 21; i++) { const a = P[i][0] - m[4], b = P[i][1] - m[5]; pt[i * 2] = (a * m[3] - b * m[2]) / det; pt[i * 2 + 1] = (b * m[0] - a * m[1]) / det; }
  FAT.forEach(([a, b, r, q], i) => { let x = pt[b * 2], y = pt[b * 2 + 1]; if (i < 15 && i % 3 === 2) { const f = (i / 3) | 0; tip[f * 2] = x; tip[f * 2 + 1] = y; tr[f] = q * palm; const dx = x - pt[a * 2], dy = y - pt[a * 2 + 1], l = Math.max(1e-3, Math.hypot(dx, dy)); x += (dx / l) * BEYOND * palm; y += (dy / l) * BEYOND * palm; } L[i * 4] = pt[a * 2]; L[i * 4 + 1] = pt[a * 2 + 1]; L[i * 4 + 2] = x; L[i * 4 + 3] = y; R[i * 2] = r * palm; R[i * 2 + 1] = q * palm; });
  into(G.first); const u = G.look.u; gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.useProgram(G.look.p); tex(u.x, 0, t); gl.uniform2f(u.size, G.first.w, G.first.h); gl.uniform4f(u.m, m[0], m[1], m[2], m[3]); gl.uniform2f(u.org, m[4], m[5]); gl.uniform4f(u.cam, cam.sx, cam.sy, cam.ox, cam.oy); gl.uniform4fv(u.L, L); gl.uniform2fv(u.R, R); gl.uniform2fv(u.tip, tip); gl.uniform1fv(u.tr, tr); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
const tex = (u, i, s) => { if (!u) return; const gl = stage.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s); gl.uniform1i(u, i); };
function layers(a, b) {
  const gl = stage.gl; gl.bindVertexArray(null); gl.disable(gl.BLEND);
  for (const q of G.steps.slice(a, b)) { const { to, from } = q; into(to); const u = q.p.u; gl.useProgram(q.p.p); tex(u.x, 0, from.t); tex(u.y, 1, q.y || from.t); tex(u.z, 2, q.z || from.t); tex(u.d, 4, q.d || from.t); if (u.s) { if (q.s) gl.uniform2i(u.s, q.s[0], q.s[1]); else tex(u.s, 3, q.skin); } if (u.pt) gl.uniform2fv(u.pt, pt); if (u.res) gl.uniform1f(u.res, q.res ? 1 : 0); if (u.from) gl.uniform2f(u.from, from.w, from.h);
    gl.uniform4f(u.g, to.tw, to.th, to.cols, 0); gl.uniform2f(u.size, to.w, to.h); if (u.a) gl.uniform4i(u.a, from.tw, from.th, from.cols, 0); for (const [at, bytes_, base, n] of q.k) { gl.uniform1i(u.base, base); gl.bindBufferRange(gl.UNIFORM_BUFFER, 0, G.buf, at, bytes_); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }
}
const leave = (n) => { const gl = stage.gl; into(null); for (let i = n; i >= 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); forget(); };
function ends() {
  const gl = stage.gl, to = G.two[(G.turn ^= 1)], old = stage.t - G.at < 200 && stage.t >= G.at ? knobs.old : 0; G.at = stage.t; into(to); const u = G.calm.u; gl.useProgram(G.calm.p); tex(u.x, 0, G.out.t); tex(u.y, 1, G.two[1 - G.turn].t); gl.uniform1f(u.old, old); gl.uniform4f(u.g, W, H, 1, 0); gl.uniform2f(u.size, to.w, to.h); gl.uniform1i(u.base, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  leave(4); return { t: to.t, M, w: to.w, h: to.h, rim: RIM };
}
/* ---------- the hand on the screen ---------- */
export const knobs = { old: 0.45, fine: 1, lo: 0.03, hi: 0.2, most: 2.2, wide: 1.4 };
const SIZE = [[160, 240], [192, 288], [256, 384], [320, 480], [384, 576]];
/** The colours of the hand and of the room around every place, from the points the network is sure of: a small picture each */
function sides() {
  const gl = stage.gl, w = W / 2 + 4, h = H / 2 + 4, f = gl.createFramebuffer(), tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }, a = tex(), b = tex();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); into(null);
  return { a, b, f, w, h, vw: 1, vh: 1, p: program(HEAD + `void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }`, HEAD + `uniform sampler2D x, z; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
    void main(){ ivec2 p=ivec2(gl_FragCoord.xy-2.)*2+${RIM}; a=b=vec4(0.); for(int j=-3;j<=3;j++) for(int i=-3;i<=3;i++){ ivec2 q=p+ivec2(i,j)*2; if(q.x<${RIM}||q.y<${RIM}||q.x>=${W + RIM}||q.y>=${H + RIM}) continue; vec4 c=texelFetch(x,q,0); float s=texelFetch(z,q,0).r, w=exp(-float(i*i+j*j)*.16); a+=c*w*smoothstep(1.6,3.6,s); b+=c*w*smoothstep(1.6,3.6,-s); } }`) };
}
function joiner() {
  // The answer laid on the screen. The picture of the network ends a palm's length below the wrist, and what lies beside the arm there is none of its business. So the arm is measured where it leaves the hand: at five places it goes from the
  // middle to both sides until the arm is over. From there on the arm is a straight band that goes on down to the edge of the screen, arm: [where its middle lies beside the line from the wrist, how much that changes with the way, how wide it is (half), how much that changes]
  return program(HEAD + `uniform vec4 box, m; uniform vec2 org, wrist, size; uniform float palm; uniform sampler2D s; out vec2 q; out vec2 uv; flat out vec2 dir; flat out vec4 arm;
    float is(vec2 p){ return p.x<1.||p.y<1.||p.x>${W - 1}.||p.y>${H - 1}. ? -1. : smoothstep(-.6,.6,textureLod(s,(p+${RIM}.)/size,0.).r); }
    float walk(vec2 c, vec2 n){ float e=0.; int gap=0; for(int i=1;i<=22;i++){ float v=is(c+n*.035*palm*float(i)); if(v<0.) return -e-1e-3; if(v>.5){ e=.035*palm*float(i); gap=0; } else if(++gap>1) break; } return e+.0175*palm; }
    void main(){ uv=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 e=box.xy+uv*box.zw-org; q=vec2(e.x*m.w-e.y*m.z,e.y*m.x-e.x*m.y)/(m.x*m.w-m.y*m.z);
      vec2 d=vec2(0.,.35*palm); for(int i=0;i<63;i++){ float w=(float(i%21)-10.)*.15, r=(.5+.17*float(i/21))*palm; vec2 v=vec2(sin(w),cos(w))*r; d+=max(is(wrist+v),0.)*exp(-w*w*.5)*v; } dir=normalize(d); vec2 n=vec2(-dir.y,dir.x);
      vec4 S=vec4(.3,0.,.02,0.); vec2 M=vec2(0.), B=vec2(.3*.31*palm,0.); for(int j=0;j<5;j++){ float t=float(j)*.11-.22; vec2 c=wrist+dir*(.7+t)*palm; if(is(c)<.5) continue; float a=walk(c,n), b=walk(c,-n), w=(a>0.?.5:.1)+(b>0.?.5:.1), l=(abs(a)-abs(b))*.5, h=(abs(a)+abs(b))*.5; S.xyz+=w*vec3(1.,t,t*t); M+=w*l*vec2(1.,t); B+=w*h*vec2(1.,t); }
      float D=S.x*S.z-S.y*S.y; vec2 k=vec2(S.z*M.x-S.y*M.y,S.x*M.y-S.y*M.x)/D, h=vec2(S.z*B.x-S.y*B.y,S.x*B.y-S.y*B.x)/D; k.y=clamp(k.y/palm,-.35,.35); h.y=clamp(h.y/palm,-.06,.22); h.x=clamp(h.x,.2*palm,.6*palm); arm=vec4(k.x,k.y,h.x,h.y); gl_Position=vec4(uv*2.-1.,0.,1.); }`,
    HEAD + `in vec2 q; in vec2 uv; flat in vec2 dir; flat in vec4 arm; uniform vec2 wrist, size; uniform float palm; uniform sampler2D s, x, ha, ro; uniform vec4 box, cam, kn; uniform float fine; out vec4 o;
    void main(){ const vec2 lo=vec2(.5), hi=vec2(${W}.,${H}.)-.5; vec2 p=clamp(q,lo,hi), v=q-wrist, e=min(q-lo,hi-q); float t=dot(v,dir), way=t-.7*palm, side=abs(dot(v,vec2(-dir.y,dir.x))-arm.x-arm.y*way), wide=arm.z+arm.w*way;
      float z=textureLod(s,(p+${RIM}.)/size,0.).r, band=clamp((wide-side)*1.4,-9.,9.), below=smoothstep(.4*palm,.55*palm,t); z=mix(z,min(z,(wide*1.1+1.5-side)*1.4),below); z=mix(t>.2*palm?band:-9.,z,smoothstep(0.,4.,min(e.x,e.y)));
      if(fine>0.&&abs(z)<4.){ vec2 u=(p*.5+2.)/vec2(${W / 2 + 4}.,${H / 2 + 4}.); vec4 A=textureLod(ha,u,0.), B=textureLod(ro,u,0.); if(A.a>.05&&B.a>.05){ A.rgb/=A.a; B.rgb/=B.a; vec3 d=A.rgb-B.rgb, I=log(textureLod(x,(box.xy+uv*box.zw)*cam.xy+cam.zw,0.).rgb+.05); float l=dot(d,d), k=clamp(dot(I-B.rgb,d)/max(l,1e-4),-.25,1.25)-.5; z+=clamp(k*2.*kn.z,-kn.z,kn.z)*smoothstep(kn.x,kn.y,l)*(1.-smoothstep(kn.w,4.,abs(z)))*fine; } }
      o=vec4(0.,0.,0.,1./(1.+exp(-z))); }`);
}
/** The hand cut out of the camera's picture: { t: a picture whose alpha says how much of the hand is at every point, box: the place on the screen it belongs to [x, y, wide, high] }. P: the 21 points of the tracker on the screen, t, cam: as in learned(). Null: this phone can't. The answer before this one stays as it is. */
export const handIn = (P, t, cam, level) => (lookFirst(P, t, cam) ? lookRest(level) : null);
/** The same in two halves, so that no single picture of the screen has to carry all of it: first this one, lookRest() gives the answer. Any other look in between makes the half one useless. */
export function lookFirst(P, t, cam) { if (!G) return false; half.t = t; half.cam = cam; start(P, t, cam); layers(0, HALF); leave(4); return true; }
const half = { t: null, cam: null };
export function lookRest(level) {
  layers(HALF, 99); const r = ends(), { t, cam } = half, gl = stage.gl, m = r.M, [w, h] = SIZE[level], i = (J.turn ^= 1); if (J.outs[i]?.w !== w) { dropSurface(J.outs[i]); J.outs[i] = surface(w, h); } const out = J.outs[i];
  // the picture of the network and the arm down to the edge of the screen
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [i, j] of [[0, 0], [W, 0], [-1.5 * W, 5 * H], [2.5 * W, 5 * H]]) { const x = m[4] + m[0] * i + m[2] * j, y = m[5] + m[1] * i + m[3] * j; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(stage.W, x1); y1 = Math.min(stage.H, y1); if (x1 - x0 < 8 || y1 - y0 < 8) return null; const box = [x0, y0, x1 - x0, y1 - y0];
  gl.bindVertexArray(null); gl.disable(gl.BLEND); if (knobs.fine) { into(D); gl.useProgram(D.p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.uniform1i(D.p.u.z, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.first.t); gl.uniform1i(D.p.u.x, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  into(out); const u = J.p.u; gl.useProgram(J.p.p); gl.uniform1f(u.fine, knobs.fine); if (knobs.fine) { for (const [i, k, s] of [[1, u.x, t], [2, u.ha, D.a], [3, u.ro, D.b]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s); gl.uniform1i(k, i); } gl.uniform4f(u.cam, cam.sx, cam.sy, cam.ox, cam.oy); gl.uniform4f(u.kn, knobs.lo, knobs.hi, knobs.most, knobs.wide); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.uniform1i(u.s, 0); gl.uniform4fv(u.box, box); gl.uniform4f(u.m, m[0], m[1], m[2], m[3]); gl.uniform2f(u.org, m[4], m[5]); gl.uniform2f(u.size, r.w, r.h); gl.uniform2f(u.wrist, pt[0], pt[1]); gl.uniform1f(u.palm, palm); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  leave(3); return { t: out.t, box };
}
/** For tools: the answer as numbers. which: a layer instead of the last one, "in" what it is given */
export function learnedRows(which = null) { const gl = stage.gl, r = which === "in" ? G.first : which === null ? G.out : G.steps[which].to, b = new Float32Array(r.w * r.h * 4); into(r); gl.readPixels(0, 0, r.w, r.h, gl.RGBA, gl.FLOAT, b); into(null); return { w: r.w, h: r.h, tw: r.tw, th: r.th, cols: r.cols, tiles: r.tiles, d: b }; }

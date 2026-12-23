// Paper kites for Patang: thin paper with the sun behind it, bamboo that shows through, and a sheet that is never quite still.
// All kites of a picture are drawn in one go. The designs are painted on the phone, as dye masks: red = second colour,
// green = third colour, blue = how dark (bamboo, seams, folds). So one design can have any colours.
import { stage, program, HEAD, flush, forget, viewUniform, paint, region, drop, strip, quad, pic } from "../engine/gl.js";
import { quality } from "../engine/quality.js";

const TAU = Math.PI * 2, hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const DESIGNS = ["addha", "aankh", "gola", "tara", "dil", "dhaari", "teer", "chaupad", "suraj", "titli", "cheel", "machhli"];
const COLS = 4, ROWS = 3;
// the shape of the ordinary kite, x to the right and y up, from -1 to 1
export const NOSE = 0.94, TIP = [0.95, 0.12], END = -0.70, BOW = 0.6;

/* ---------- the designs ---------- */
function outline(c, name) {
  c.beginPath(); const both = (f) => { for (const s of [1, -1]) f(s); };
  if (name === "titli") both((s) => { c.moveTo(0, 0.5); c.bezierCurveTo(0.2 * s, 0.98, 0.9 * s, 1.02, 0.95 * s, 0.62); c.bezierCurveTo(0.97 * s, 0.3, 0.62 * s, 0.1, 0.3 * s, 0.05); c.bezierCurveTo(0.7 * s, 0.0, 0.86 * s, -0.36, 0.62 * s, -0.68); c.bezierCurveTo(0.42 * s, -0.94, 0.1 * s, -0.62, 0, -0.42); c.closePath(); });
  else if (name === "cheel") both((s) => { c.moveTo(0, 0.8); c.quadraticCurveTo(0.1 * s, 0.76, 0.11 * s, 0.56); c.bezierCurveTo(0.4 * s, 0.76, 0.76 * s, 0.6, 0.98 * s, 0.2); c.lineTo(0.8 * s, 0.24); c.lineTo(0.82 * s, 0.04); c.lineTo(0.62 * s, 0.14); c.lineTo(0.58 * s, -0.08); c.lineTo(0.38 * s, 0.05); c.quadraticCurveTo(0.2 * s, -0.02, 0.13 * s, -0.2); c.lineTo(0.3 * s, -0.8); c.lineTo(0.12 * s, -0.68); c.lineTo(0, -0.86); c.closePath(); });
  else if (name === "machhli") both((s) => { c.moveTo(0, 0.92); c.bezierCurveTo(0.34 * s, 0.7, 0.5 * s, 0.4, 0.44 * s, 0.1); c.lineTo(0.78 * s, 0.02); c.lineTo(0.58 * s, -0.2); c.lineTo(0.33 * s, -0.14); c.bezierCurveTo(0.24 * s, -0.36, 0.12 * s, -0.46, 0.09 * s, -0.52); c.bezierCurveTo(0.2 * s, -0.66, 0.5 * s, -0.72, 0.56 * s, -0.94); c.quadraticCurveTo(0.24 * s, -0.98, 0, -0.78); c.closePath(); });
  else {
    c.moveTo(0, NOSE); c.quadraticCurveTo(0.5, 0.56, TIP[0], TIP[1]); c.quadraticCurveTo(0.46, -0.3, 0, END); c.quadraticCurveTo(-0.46, -0.3, -TIP[0], TIP[1]); c.quadraticCurveTo(-0.5, 0.56, 0, NOSE); c.closePath();
    c.moveTo(0, -0.58); c.lineTo(-0.19, -0.93); c.quadraticCurveTo(0, -0.99, 0.19, -0.93); c.closePath();
  }
}
const star = (c, x, y, r, n = 5, in_ = 0.42, a = Math.PI / 2) => { for (let i = 0; i < n * 2; i++) { const q = a + (i * Math.PI) / n, k = i & 1 ? r * in_ : r; c[i ? "lineTo" : "moveTo"](x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); };
const disc = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const heart = (c, x, y, r) => { c.moveTo(x, y - r); c.bezierCurveTo(x - r * 1.5, y - r * 0.02, x - r * 0.95, y + r * 1.05, x, y + r * 0.42); c.bezierCurveTo(x + r * 0.95, y + r * 1.05, x + r * 1.5, y - r * 0.02, x, y - r); c.closePath(); };
const tail = (c) => { c.moveTo(0, -0.58); c.lineTo(-0.25, -1.02); c.lineTo(0.25, -1.02); c.closePath(); };
/** What is glued on: [second colour, third colour], each a path. */
const PATCH = {
  addha: [(c) => { c.moveTo(-1, 0.12); c.lineTo(1, 0.12); c.lineTo(1, -0.8); c.lineTo(-1, -0.8); c.closePath(); }, (c) => { c.moveTo(-1, 0.2); c.lineTo(0, -0.12); c.lineTo(1, 0.2); c.lineTo(1, 0.0); c.lineTo(0, -0.34); c.lineTo(-1, 0.0); c.closePath(); tail(c); }],
  aankh: [(c) => { disc(c, -0.37, 0.2, 0.25); disc(c, 0.37, 0.2, 0.25); c.moveTo(0, -0.02); c.lineTo(-0.2, -0.36); c.lineTo(0, -0.72); c.lineTo(0.2, -0.36); c.closePath(); }, (c) => { disc(c, -0.33, 0.18, 0.115); disc(c, 0.33, 0.18, 0.115); tail(c); }],
  gola: [(c) => { disc(c, 0, 0.12, 0.45); tail(c); }, (c) => { disc(c, 0, 0.12, 0.25); }],
  tara: [(c) => { star(c, 0, 0.12, 0.56); tail(c); }, (c) => { star(c, 0, 0.12, 0.25); c.moveTo(0, 0.96); c.lineTo(-0.24, 0.72); c.lineTo(0.24, 0.72); c.closePath(); }],
  dil: [(c) => { heart(c, 0, 0.09, 0.42); }, (c) => { heart(c, 0, 0.13, 0.19); tail(c); }],
  dhaari: [(c) => { for (const x of [-0.78, -0.36, 0.06, 0.48]) c.rect(x, -1, 0.15, 2.1); }, (c) => { for (const x of [-0.57, 0.27]) c.rect(x, -0.56, 0.15, 1.6); tail(c); }],
  teer: [(c) => { for (const y of [0.98, 0.22]) { c.moveTo(-1.1, y - 0.86); c.lineTo(0, y); c.lineTo(1.1, y - 0.86); c.lineTo(1.1, y - 1.1); c.lineTo(0, y - 0.24); c.lineTo(-1.1, y - 1.1); c.closePath(); } }, (c) => { const y = 0.6; c.moveTo(-1.1, y - 0.86); c.lineTo(0, y); c.lineTo(1.1, y - 0.86); c.lineTo(1.1, y - 1.06); c.lineTo(0, y - 0.2); c.lineTo(-1.1, y - 1.06); c.closePath(); tail(c); }],
  chaupad: [(c) => { for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) if ((i + j) & 1) { const x = (i - j) * 0.24, y = 0.12 + (i + j + 1) * 0.205; c.moveTo(x, y - 0.205); c.lineTo(x + 0.24, y); c.lineTo(x, y + 0.205); c.lineTo(x - 0.24, y); c.closePath(); } }, (c) => { c.moveTo(0, -0.09); c.lineTo(0.24, 0.12); c.lineTo(0, 0.33); c.lineTo(-0.24, 0.12); c.closePath(); tail(c); }],
  suraj: [(c) => { for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU, b = ((i + 0.5) / 12) * TAU; c.moveTo(0, 0.12); c.lineTo(Math.cos(a) * 1.6, 0.12 + Math.sin(a) * 1.6); c.lineTo(Math.cos(b) * 1.6, 0.12 + Math.sin(b) * 1.6); c.closePath(); } }, (c) => { disc(c, 0, 0.12, 0.27); }],
  titli: [(c) => { for (const s of [1, -1]) { c.moveTo(0.1 * s, 0.42); c.bezierCurveTo(0.28 * s, 0.8, 0.72 * s, 0.86, 0.78 * s, 0.6); c.bezierCurveTo(0.76 * s, 0.36, 0.42 * s, 0.2, 0.1 * s, 0.2); c.closePath(); c.moveTo(0.12 * s, -0.02); c.bezierCurveTo(0.5 * s, -0.04, 0.66 * s, -0.36, 0.5 * s, -0.56); c.bezierCurveTo(0.36 * s, -0.68, 0.16 * s, -0.44, 0.12 * s, -0.02); c.closePath(); } }, (c) => { for (const s of [1, -1]) { disc(c, 0.52 * s, 0.6, 0.13); disc(c, 0.38 * s, -0.34, 0.09); disc(c, 0.84 * s, 0.68, 0.05); disc(c, 0.86 * s, 0.5, 0.04); } c.ellipse(0, 0.04, 0.055, 0.5, 0, 0, TAU); }],
  cheel: [(c) => { for (const s of [1, -1]) { c.moveTo(0.1 * s, 0.4); c.quadraticCurveTo(0.5 * s, 0.56, 0.98 * s, 0.2); c.lineTo(0.8 * s, -0.1); c.lineTo(0.3 * s, -0.1); c.closePath(); } c.rect(-0.4, -0.9, 0.8, 0.26); }, (c) => { disc(c, 0, 0.66, 0.1); for (const s of [1, -1]) { c.moveTo(0.42 * s, 0.6); c.lineTo(0.56 * s, 0.56); c.lineTo(0.5 * s, 0.1); c.lineTo(0.38 * s, 0.1); c.closePath(); } }],
  machhli: [(c) => { for (let j = 0; j < 6; j++) for (let i = -3; i < 4; i++) { const x = (i + (j & 1) * 0.5) * 0.17, y = 0.42 - j * 0.15; c.moveTo(x + 0.085, y); c.arc(x, y, 0.085, 0, Math.PI, true); c.closePath(); } c.rect(-0.7, -1, 1.4, 0.36); }, (c) => { disc(c, -0.17, 0.62, 0.075); disc(c, 0.17, 0.62, 0.075); for (const s of [1, -1]) { c.moveTo(0.44 * s, 0.1); c.lineTo(0.8 * s, 0.02); c.lineTo(0.58 * s, -0.22); c.closePath(); } }],
};
function bones(c, name) {                                              // where the bamboo is
  c.beginPath(); if (name === "titli") { for (const s of [1, -1]) { c.moveTo(0, 0.3); c.quadraticCurveTo(0.5 * s, 0.98, 0.93 * s, 0.6); c.moveTo(0, 0.1); c.quadraticCurveTo(0.5 * s, -0.1, 0.58 * s, -0.66); } c.moveTo(0, 0.5); c.lineTo(0, -0.42); }
  else if (name === "cheel") { c.moveTo(-0.96, 0.21); c.quadraticCurveTo(-0.4, 0.72, 0, 0.44); c.quadraticCurveTo(0.4, 0.72, 0.96, 0.21); c.moveTo(0, 0.8); c.lineTo(0, -0.84); }
  else if (name === "machhli") { c.moveTo(0, 0.92); c.lineTo(0, -0.78); c.moveTo(-0.76, 0.02); c.quadraticCurveTo(0, 0.6, 0.76, 0.02); }
  else { c.moveTo(0, NOSE); c.lineTo(0, -0.93); c.moveTo(-TIP[0], TIP[1]); c.quadraticCurveTo(0, BOW * 2 - TIP[1], TIP[0], TIP[1]); }
}
/** How the paper is crumpled: many faint folds, each a line where it bends a little. red, green = the slope, blue = its fibres. */
function creases(S) {
  let r = 4711; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, folds = Array.from({ length: 26 }, () => { const a = rnd() * TAU, k = rnd(); return [Math.cos(a), Math.sin(a), (rnd() - 0.5) * 1.6, (0.12 + 0.88 * k * k) * (rnd() < 0.5 ? -1 : 1), 0.006 + rnd() * 0.03, rnd() * 1.4 - 0.7, 0.25 + rnd() * 0.6]; });
  return paint(S, S, (c) => {
    const im = c.createImageData(S, S), d = im.data; for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o += 4) {
      const x = (i / S) * 2 - 1, y = 1 - (j / S) * 2; let sx = 0, sy = 0; for (const f of folds) { const e = x * f[0] + y * f[1] - f[2], l = (y * f[0] - x * f[1] - f[5]) / f[6], w = f[3] / (1 + l * l * l * l), q = (e / Math.sqrt(e * e + f[4] * f[4])) * Math.exp(-Math.abs(e) * 2.6) * w; sx += f[0] * q; sy += f[1] * q; }
      sx += 0.16 * Math.sin(x * 7 + y * 3.1) + 0.1 * Math.sin(y * 11 - x * 4); sy += 0.16 * Math.cos(y * 6.2 - x * 2.7); d[o] = 128 + 58 * sx; d[o + 1] = 128 + 58 * sy; d[o + 2] = 128 + (rnd() - 0.5) * 150; d[o + 3] = 255;
    } c.putImageData(im, 0, 0);
  });
}
function cell(name, S) {
  const h = S / 2;
  return paint(S, S, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, S, S); c.globalCompositeOperation = "lighter"; c.save(); c.translate(h, h); c.scale(h, -h); c.lineJoin = c.lineCap = "round"; const [one, two] = PATCH[name], px = 1 / h;
    c.fillStyle = "#f00"; c.beginPath(); one(c); c.fill(); c.fillStyle = "#0f0"; c.beginPath(); two(c); c.fill();
    c.strokeStyle = "rgb(0,0,46)"; c.lineWidth = Math.max(0.036, px); for (const f of [one, two]) { c.beginPath(); f(c); c.stroke(); }                  // two papers lie on each other there
    if (DESIGNS.indexOf(name) < 9) { c.fillStyle = "rgb(0,0,40)"; for (const [x, y, a] of [[0, BOW, 0.1], [0, 0.88, 0.12], [-0.86, 0.13, 0.11], [0.86, 0.13, 0.11], [0, END + 0.08, 0.1], [0, -0.05, 0.075]]) { c.beginPath(); c.moveTo(x, y + a); c.lineTo(x + a, y); c.lineTo(x, y - a); c.lineTo(x - a, y); c.closePath(); c.fill(); } }
    for (const [w, d] of [[0.085, 26], [0.052, 74], [0.03, 88]]) { c.strokeStyle = `rgb(0,0,${d})`; c.lineWidth = Math.max(w, px * 1.4); bones(c, name); c.stroke(); }
    c.strokeStyle = "rgb(0,0,92)"; c.lineWidth = 0.055; outline(c, name); c.stroke(); c.strokeStyle = "rgb(0,0,70)"; c.lineWidth = 0.02; c.stroke();              // the thread in the hem
    c.restore(); c.globalCompositeOperation = "destination-in"; c.setTransform(h * 0.985, 0, 0, -h * 0.985, h, h); c.fillStyle = "#fff"; outline(c, name); c.fill();
  });
}

/* ---------- the paper ---------- */
const VS = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec4 d; layout(location=5) in vec4 e0; layout(location=6) in vec4 e1; layout(location=7) in vec4 e2;
uniform vec4 view; uniform vec2 cell; out vec2 uv; out vec3 N; out vec2 at; flat out vec4 C0, C1, C2, D; flat out vec2 roll;
void main(){ float e=.5-.5*q.y, w=b.z+q.x*2.9+e*5., v=b.z*1.63-q.x*4.1+e*7.4, m=b.w*(.012+.05*e*e+.045*q.x*q.x*e);
  float z=-d.z*.24*q.x*q.x+m*(sin(w)+.6*sin(v)), zx=-d.z*.48*q.x+m*(2.9*cos(w)-2.46*cos(v)), zy=m*(-2.5*cos(w)-2.22*cos(v));
  vec3 p=vec3(q,z), n=normalize(vec3(-zx,-zy,1.)); float cy=cos(b.x), sy=sin(b.x), cp=cos(b.y), sp=sin(b.y), cr=cos(a.w), sr=sin(a.w);
  p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy); n=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy); p=vec3(p.x,p.y*cp-p.z*sp,p.y*sp+p.z*cp); n=vec3(n.x,n.y*cp-n.z*sp,n.y*sp+n.z*cp);
  p.xy=vec2(p.x*cr+p.y*sr,p.y*cr-p.x*sr); n.xy=vec2(n.x*cr+n.y*sr,n.y*cr-n.x*sr); float k=a.z/(1.-p.z*.2);
  uv=(c.xy+vec2(q.x*.5+.5,.5-q.y*.5)*.992+.004)*cell; at=q; N=n; roll=vec2(cr,sr); C0=vec4(e0.rgb,c.z); C1=vec4(e1.rgb,c.w); C2=vec4(e2.rgb,d.x); D=d; gl_Position=vec4((a.xy+vec2(p.x,-p.y)*k)*view.xy+view.zw,0.,1.); }`;
// Light comes through the paper from behind and lies on it from the front. Foil mirrors sky and ground. A lamp inside at night.
const FS = HEAD + `in vec2 uv; in vec3 N; in vec2 at; flat in vec4 C0, C1, C2, D; flat in vec2 roll; uniform sampler2D s, fold; uniform vec3 sun, amb, through, front, air, up, down; out vec4 o;
void main(){ vec4 m=texture(s,uv); if(m.a<.004) discard; vec3 w=m.rgb/m.a, c=mix(mix(C0.rgb,C1.rgb,w.r),C2.rgb,w.g); c*=c; float foil=C2.a;
  vec2 g=at*.5+.5; if(D.w>.5) g=g.yx; if(fract(D.w*.5)>.3) g.x=1.-g.x; vec3 k=texture(fold,g).rgb*2.-1.; if(D.w>.5) k.xy=k.yx; if(fract(D.w*.5)>.3) k.x=-k.x; k.xy=vec2(k.x*roll.x+k.y*roll.y,k.y*roll.x-k.x*roll.y);
  vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; vec3 e=normalize(vec3(n.xy-k.xy*(.85+.12*foil),n.z));
  float d=dot(e,sun), b=max(-d,0.), f=max(d,0.), high=.5+.5*dot(at,vec2(roll.x*sun.x-roll.y*sun.y,roll.y*sun.x+roll.x*sun.y));
  vec3 x=c*(amb*(.72+.42*e.y)+front*f)+mix(c,c*c*1.3,.45)*through*(.12+1.18*b*b+.32*b)*(.72+.5*high); x*=1.+.09*k.z;
  float gl=pow(max(1.-abs(e.x*1.2+e.y*.75-.36),0.),7.); x+=up*.2*gl*(1.-foil); x*=1.-.74*w.b;
  if(foil>0.){ vec3 r=reflect(vec3(0.,0.,-1.),e); float h=r.y*.9-r.x*.55; vec3 z=mix(down*.35+.14,up*.85+.1,smoothstep(-.35,.5,h)); z+=vec3(3.2,2.9,2.3)*pow(max(1.-abs(h-.42)*1.9,0.),5.)+vec3(1.1,.9,.6)*pow(max(1.-abs(h+.38)*2.4,0.),4.); x=mix(x,z*(c*1.15+.03)*(1.-.6*w.b),foil); }
  if(D.y>0.){ float q=length(at-vec2(0.,.1)); x=mix(x,(c*1.1+c*c*.55+.012)*(1.-.62*w.b)*(1.8-1.25*smoothstep(.0,.95,q))*(1.+.35*(k.x+k.y)),D.y); }
  x=mix(x,air,C1.a); x=x*(1.+x*.16)/(1.+x*.44); float a=m.a*C0.a; o=vec4(sqrt(clamp(x,0.,1.))*a,a); }`;
/** How the light falls at each time of day. */
export const LIGHT = {
  din: { sun: [-0.42, 0.62, -0.66], amb: [0.62, 0.66, 0.74], through: [1.02, 0.97, 0.88], front: [1.0, 0.95, 0.85], air: [0.26, 0.40, 0.68], up: [0.9, 1.0, 1.15], down: [0.45, 0.32, 0.22] },
  shaam: { sun: [0.05, 0.12, -0.99], amb: [0.42, 0.33, 0.40], through: [1.55, 1.02, 0.66], front: [0.5, 0.36, 0.34], air: [0.74, 0.34, 0.22], up: [1.3, 0.72, 0.62], down: [0.20, 0.10, 0.10] },
  raat: { sun: [0.3, 0.7, 0.65], amb: [0.13, 0.17, 0.30], through: [0.05, 0.07, 0.12], front: [0.12, 0.16, 0.26], air: [0.03, 0.05, 0.12], up: [0.4, 0.55, 0.95], down: [0.05, 0.05, 0.1] },
};
let P = null, sheet = null, fold = null, vao = null, bufs = null, count = 0, users = 0; const MAX = 40, STEP = 28, mem = new ArrayBuffer(MAX * STEP * 4), F = new Float32Array(mem), B = new Uint8Array(mem);
export function openKites() {
  users++; if (sheet) return; const gl = stage.gl, S = [160, 208, 256, 352, 400][quality.level], n = quality.level < 2 ? 6 : 9; flush();
  sheet = region(paint(S * COLS, S * ROWS, (c) => DESIGNS.forEach((d, i) => c.drawImage(cell(d, S), (i % COLS) * S, ((i / COLS) | 0) * S))), { mip: true });
  fold = region(creases(quality.level < 2 ? 96 : 192), { mip: true }); P = program(VS, FS); vao = gl.createVertexArray(); gl.bindVertexArray(vao); const v = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push((i / n) * 2 - 1, 1 - (j / n) * 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  bufs = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]; gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[2]); gl.bufferData(gl.ARRAY_BUFFER, mem.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STEP * 4, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  for (let i = 5; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, STEP * 4, 64 + (i - 5) * 4); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null); count = ix.length; forget();
}
export function closeKites() { if (!users || --users) return; const gl = stage.gl; drop(sheet); drop(fold); sheet = fold = null; gl.deleteVertexArray(vao); bufs.forEach((b) => gl.deleteBuffer(b)); gl.deleteProgram(P.p); P = vao = bufs = null; }
let n = 0;
/** One kite for the next drawKites(): x, y, r = half its width in px, turn = clockwise, yaw and pitch = turned out of the picture, phase and flutter = how the paper moves. design = its number, dyes = [three colours], way = 0 to 3, how its folds lie. */
export function kite(k, alpha = 1, haze = 0) {
  if (n === MAX || alpha <= 0.004) return; const o = n * STEP, d = k.design, b = o * 4 + 64;
  F[o] = k.x; F[o + 1] = k.y; F[o + 2] = k.r; F[o + 3] = k.turn || 0; F[o + 4] = k.yaw || 0; F[o + 5] = k.pitch || 0; F[o + 6] = k.phase || 0; F[o + 7] = k.flutter ?? 1;
  F[o + 8] = d % COLS; F[o + 9] = (d / COLS) | 0; F[o + 10] = alpha; F[o + 11] = haze; F[o + 12] = k.foil || 0; F[o + 13] = k.lamp || 0; F[o + 14] = k.bulge ?? 1; F[o + 15] = k.way || 0;
  for (let i = 0; i < 3; i++) { const h = k.dyes[i]; B[b + i * 4] = (h >> 16) & 255; B[b + i * 4 + 1] = (h >> 8) & 255; B[b + i * 4 + 2] = h & 255; } n++;
}
const L = { ...LIGHT.din }, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The light between two times of day, t from 0 to 1. */
export function light(from, to = from, t = 0) { const a = LIGHT[from], b = LIGHT[to]; for (const k in L) L[k] = blend(a[k], b[k], t); return L; }
export function drawKites() {
  if (!n || !P) { n = 0; return; } const gl = stage.gl; flush(); gl.useProgram(P.p); viewUniform(P.u.view); gl.uniform2f(P.u.cell, 1 / COLS, 1 / ROWS); for (const k in L) gl.uniform3fv(P.u[k], L[k]);
  gl.uniform1i(P.u.fold, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fold.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet.t); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[2]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, 0, n * STEP); gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, n); gl.bindVertexArray(null); n = 0; forget();
}

/* ---------- the string ---------- */
/** A soft thread through the points p = [x0, y0, x1, y1, …]; w0, w1 = its width at both ends, a0, a1 = how clear it is there. */
export function dor(p, m, w0, w1, rgb, a0 = 1, a1 = 1, light = 0) {
  const least = 1.2 / stage.S;                                           // thinner than this a line on a weak phone falls into dots, so it gets paler instead
  let lx = 0, ly = 0, px = 0, py = 0, pa = a0; for (let i = 0; i < m; i++) {
    const x = p[i * 2], y = p[i * 2 + 1], i0 = Math.max(0, i - 1) * 2, i1 = Math.min(m - 1, i + 1) * 2, dx = p[i1] - p[i0], dy = p[i1 + 1] - p[i0 + 1], l = Math.hypot(dx, dy) || 1, t = i / (m - 1), w1_ = (w0 + (w1 - w0) * t) * 1.5, w = Math.max(w1_, least), nx = (-dy / l) * w, ny = (dx / l) * w, a = (a0 + (a1 - a0) * t) * (w > w1_ ? Math.pow(w1_ / w, 0.6) : 1); if (!i) pa = a;
    if (i) strip(pic.dot, px + lx, py + ly, x + nx, y + ny, px - lx, py - ly, x - nx, y - ny, pa, a, rgb, light, 0.5, 0.03, 0.5, 0.97); lx = nx; ly = ny; px = x; py = y; pa = a;
  }
}
/** The points of a string from a to b that hangs through by the vector s in its middle. */
export function hang(out, m, ax, ay, bx, by, sx, sy) { const cx = (ax + bx) / 2 + sx, cy = (ay + by) / 2 + sy; for (let i = 0; i < m; i++) { const t = i / (m - 1), u = 1 - t; out[i * 2] = u * u * ax + 2 * u * t * cx + t * t * bx; out[i * 2 + 1] = u * u * ay + 2 * u * t * cy + t * t * by; } return out; }
/** Where two strings cross: [x, y, place on the first 0..1, place on the second], or null. */
const X = [0, 0, 0, 0];
export function crossing(p, m, q, k) {
  for (let i = 1; i < m; i++) {
    const ax = p[i * 2 - 2], ay = p[i * 2 - 1], bx = p[i * 2] - ax, by = p[i * 2 + 1] - ay;
    for (let j = 1; j < k; j++) {
      const cx = q[j * 2 - 2] - ax, cy = q[j * 2 - 1] - ay, dx = q[j * 2] - q[j * 2 - 2], dy = q[j * 2 + 1] - q[j * 2 - 1], z = bx * dy - by * dx; if (Math.abs(z) < 1e-6) continue;
      const s = (cx * dy - cy * dx) / z, t = (cx * by - cy * bx) / z; if (s < 0 || s > 1 || t < 0 || t > 1) continue; X[0] = ax + bx * s; X[1] = ay + by * s; X[2] = (i - 1 + s) / (m - 1); X[3] = (j - 1 + t) / (k - 1); return X;
    }
  }
  return null;
}
export { hex };

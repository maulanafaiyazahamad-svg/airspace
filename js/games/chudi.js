// Bangles: rings in space around the real arm. Their far side is drawn first, then the arm (paintSkin in mehndi.js), then their
// near side. They slide along the arm with its slope and with every jerk, push each other, and jingle when they meet.
// All lengths are in units of the template hand (the wrist is about 176 wide), so they fit a child's arm as well.
import { stage, program, HEAD, flush, forget, viewUniform, tryOut } from "../engine/gl.js";
import { fit, armWide, giveArm } from "../engine/outline.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rand = (a, b) => a + Math.random() * (b - a);
/* ---------- the sets ---------- */
// kinds: 0 glass, 1 twisted metal, 2 a broad band with stones, 3 pearls, 4 glitter. [kind, colour, second colour, half its breadth, how thick, how many stones or beads]
const GOLD = 0xf2b13c, SILVER = 0xd9dee6;
const glass = (c, w = 4.3) => [0, c, c, w, w, 1], rope = (m = GOLD) => [1, m, m, 3.4, 3.4, 60], kada = (stone, m = GOLD, w = 12.5) => [2, m, stone, w, 5, 22], pearls = (c = 0xfff6ec) => [3, c, GOLD, 5.8, 5.8, 57], glitter = (c, w = 6.5) => [4, c, c, w, 4.6, 1];
export const SETS = [
  [kada(0xe3123a), glass(0xe0102f), glass(0xc90a26), rope(), glass(0xe0102f), glass(0xc90a26), rope(), glass(0xe0102f), glass(0xc90a26), kada(0xe3123a)],
  [glass(0xff2d78), glass(0xff7a1a), glass(0xffc814), glass(0x35c94a), glass(0x12b8c9), glass(0x2f6bff), glass(0x9a3dff), rope(), glass(0xff2d78), glass(0xff7a1a), glass(0xffc814), glass(0x35c94a)],
  [kada(0x0fa958), glass(0x0c9a4c), glass(0x067a3a), rope(), glass(0x0c9a4c), glass(0x067a3a), rope(), glass(0x0c9a4c), glass(0x067a3a), kada(0x0fa958)],
  [pearls(), glitter(0xff5fa2), pearls(), glass(0xff9cc4), rope(), glass(0xff9cc4), pearls(), glitter(0xff5fa2), pearls()],
  [kada(0xffffff), rope(), rope(), kada(0xe3123a, GOLD, 9.5), rope(), rope(), kada(0x0fa958, GOLD, 9.5), rope(), rope(), kada(0xffffff)],
  [kada(0x2348ff, SILVER), glass(0x1d3fd8), rope(SILVER), glitter(0x2f7bff), rope(SILVER), glass(0x1d3fd8), glitter(0x2f7bff), rope(SILVER), glass(0x1d3fd8), kada(0x2348ff, SILVER)],
];

/* ---------- drawing ---------- */
const A = 26, B = 12, WORDS = 20, MOST = 40;
const VS = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 a1; layout(location=3) in vec4 a2; layout(location=4) in vec4 a3; layout(location=5) in vec4 a4;
uniform vec4 view; uniform vec4 shed; out vec3 n, t; out vec3 at; flat out vec4 c1, c2; flat out vec3 kind;
void main(){
  float R=a0.z, s=a0.w, co=sqrt(max(.0001,1.-s*s)), ta=a1.z, tb=a1.w; vec2 d=a1.xy, a=vec2(-d.y,d.x);
  if(shed.x>0.){ ta=ta*1.25+shed.y; tb=1.; }
  float cf=cos(q.x), sf=sin(q.x), cp=cos(q.y), sp=sin(q.y); vec3 r=vec3(cf,-s*sf,co*sf), ax=vec3(0.,co,s), P=r*(R+tb*cp)+ax*ta*sp, m=normalize(r*cp/tb+ax*sp/ta), w=vec3(-sf,-s*cf,co*cf);
  n=vec3(a*m.x+d*m.y,m.z); t=vec3(a*w.x+d*w.y,w.z); at=vec3(q.x+a2.y,q.y,(cf*R+a2.z)/a2.w); c1=a3; c2=a4; kind=vec3(a2.x,1.,ta/R); vec2 xy=a0.xy+a*P.x+d*P.y+shed.zw; gl_Position=vec4(xy*view.xy+view.zw,0.,1.); }`;
const FS = HEAD + `in vec3 n, t; in vec3 at; flat in vec4 c1, c2; flat in vec3 kind; uniform vec4 shed; uniform vec3 lamp; out vec4 o;
float rnd(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
// the room as it is mirrored in something shiny: a window up on the left, a lamp, a bright wall, a dark floor
float room(vec3 r){ float up=.5-.5*r.y; float e=.20+.46*smoothstep(.10,.95,up); vec2 w=vec2(r.x+.52,r.y+.50); e+=1.25*smoothstep(.40,.22,max(abs(w.x)*1.25,abs(w.y))); e+=.75*smoothstep(.93,.985,dot(r,normalize(vec3(.62,-.38,.68)))); e+=.28*smoothstep(-.55,-.9,-r.y)*smoothstep(.2,.7,r.y); return e; }
vec3 metal(vec3 r, vec3 c){ float e=room(r); return c*c*(.30+.70*e)+c*(.10+.62*e*e)+vec3(1.,.95,.82)*.62*smoothstep(.95,1.7,e); }
vec3 mirrored(vec3 m){ return vec3(2.*m.z*m.xy,2.*m.z*m.z-1.); }
void main(){
  vec3 m=normalize(n); float edge=clamp(m.z/max(.0001,fwidth(m.z)*1.15),0.,1.);
  if(shed.x>0.){ o=vec4(0.,0.,0.,shed.x*pow(max(0.,m.z),1.4)*(1.-smoothstep(.82,.99,abs(at.z)))*c1.a); return; }
  if(edge<=0.) discard; vec3 T=normalize(t), D=normalize(cross(m,T)); vec3 c=c1.rgb, col; float a=edge;
  if(kind.x<.5){                                                    // glass
    vec3 r=mirrored(m); float e=room(r), rim=pow(1.-m.z,2.2), lo=clamp(dot(m,normalize(vec3(.35,.75,.5))),0.,1.);
    col=c*(.34+.30*clamp(dot(m,normalize(vec3(-.4,-.7,.6))),0.,1.))+c*sqrt(c)*(.75*pow(lo,2.)+.30*rim)+vec3(1.)*(.55*smoothstep(.55,1.5,e)+.10*rim*e);
  } else if(kind.x<1.5){                                            // twisted metal
    float f=at.x*c2.a+at.y*2.2, g=cos(f); vec3 k=normalize(m+T*.62*g+D*.20*sin(f)); col=metal(mirrored(k),c)*(.72+.28*smoothstep(-1.,.2,sin(f+1.57)));
  } else if(kind.x<2.5){                                            // a band with stones
    float cell=6.2832/c2.a, i=floor(at.x/cell), x=(fract(at.x/cell)-.5)*cell/kind.z, y=sin(at.y); vec2 p=vec2(x/.60,y/.60); float d=length(p); vec3 g=normalize(m+(T*(-.35*sign(x))*smoothstep(.62,.75,abs(x))+D*.30*sin(y*14.))*step(1.18,d)); col=metal(mirrored(g),c)*mix(1.,.62,smoothstep(1.55,1.18,d)*step(1.18,d));
    if(d<1.18){ vec3 k=normalize(m+(T*p.x+D*p.y)*(d>1.?1.3:.62)); if(d>1.) col=metal(mirrored(k),c)*1.08; else { float s=floor(atan(p.y,p.x)*1.2732+.5), ring=step(.52,d); vec3 fa=normalize(m+(T*cos(s*.7854)+D*sin(s*.7854))*(ring*.62+.08)+(vec3(rnd(vec2(i,s)),rnd(vec2(s,i)),0.)-.5)*.35); float e=room(mirrored(fa)); vec3 q=c2.rgb; col=q*(.20+.55*e)+q*q*.35*(1.-d)+vec3(1.)*(.85*smoothstep(.75,1.45,e)+.10*e); } }
  } else if(kind.x<3.5){                                            // pearls on a thread
    float cell=6.2832/c2.a, i=floor(at.x/cell), x=(fract(at.x/cell)-.5)*2., y=sin(at.y), d2=x*x+y*y; float in_=1.-smoothstep(.86,1.02,d2); vec3 k=normalize(T*x+D*y*1.0+m*sqrt(max(.02,1.-min(1.,d2)))); float e=room(mirrored(k)), df=clamp(dot(k,normalize(vec3(-.45,-.65,.62))),0.,1.);
    col=c*(.60+.46*df)*mix(vec3(1.),vec3(1.02,.90,.93),pow(1.-max(0.,k.z),1.2))+vec3(1.)*.5*smoothstep(.85,1.6,e); col=mix(c2.rgb*.35,col,in_); a*=mix(step(abs(y),.35),1.,in_);
  } else {                                                          // glitter under a clear coat
    vec2 g=vec2(at.x*66.,at.y*3.4), id=floor(g); float z=rnd(id), w=rnd(id+7.3); vec3 k=normalize(m+(T*(z-.5)+D*(w-.5))*1.5); float e=room(mirrored(k)); vec3 q=mix(c,mix(c,vec3(1.),.55),w); col=q*(.50+.75*e*e)+vec3(1.)*.9*smoothstep(1.2,1.6,e)+vec3(1.)*.45*smoothstep(.95,1.6,room(mirrored(m)));
  }
  col*=lamp*(kind.y); a*=c1.a; o=vec4(min(col,vec3(1.))*a,a); }`;
let prog = null, vao = null, live = null, ix = null, mem = new Float32Array(MOST * WORDS);
function gpu() {
  const gl = stage.gl; prog ||= program(VS, FS); if (vao) return; const v = [], front = [], back = [];
  for (let i = 0; i <= A * 2; i++) for (let j = 0; j <= B; j++) v.push((i / A) * Math.PI, (j / B) * Math.PI * 2);
  const strip = (i, o) => { for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; o.push(a, b, a + 1, a + 1, b, b + 1); } };
  for (let i = 0; i < A / 2; i++) { strip(i, front); strip(A - 1 - i, front); } for (let i = A / 2 - 1; i >= 0; i--) { strip(A + i, back); strip(A * 2 - 1 - i, back); }         // what is nearer comes later
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  live = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferData(gl.ARRAY_BUFFER, mem.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, WORDS * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
  const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([...front, ...back]), gl.STATIC_DRAW); ix = { n: front.length }; gl.bindVertexArray(null);
}
function pass(which, count, cast) {
  const gl = stage.gl, u = prog.u, l = fit.lamp; flush(); gl.useProgram(prog.p); gl.bindVertexArray(vao); viewUniform(u.view); gl.uniform4f(u.shed, ...(cast || [0, 0, 0, 0])); gl.uniform3f(u.lamp, l, l * 0.985, l * 0.96);
  gl.drawElementsInstanced(gl.TRIANGLES, ix.n, gl.UNSIGNED_SHORT, which ? ix.n * 2 : 0, count); gl.bindVertexArray(null); forget();
}

/* ---------- on the arm ---------- */
let list = [], last = null, slope = 0, floor = 150, shook = 0, noise = 0;
export const wearing = () => list.length;
/** Makes the program ready while the game loads. */
export function openBangles() { gpu(); tryOut(prog); }
/** Puts on a set. The old ones slip off over the hand. */
export function wear(n) {
  list = list.filter((b) => !b.off); let out = 0; for (const b of list.slice().sort((a, c) => a.p - c.p)) { b.off = 1 + out * 0.035; out++; } if (n < 0) return; const s = SETS[n % SETS.length]; let wait = list.length ? 0.35 : 0;
  s.slice().reverse().forEach(([kind, c, c2, w, th, m], i) => list.push({ kind, c, c2, w, th, m, p: -420, v: 0, wait: wait + i * 0.075, spin: rand(0, 6.28), lean: 0, lv: 0, own: rand(-0.016, 0.016), nod: 0, nv: 0, on: false, off: 0 }));
}
export function takeOff() { list = []; last = null; }
export function closeBangles() { takeOff(); if (vao) { const gl = stage.gl; gl.deleteVertexArray(vao); gl.deleteBuffer(live); vao = null; } }
const RING = 1.16;                                       // how much wider than the wrist
const metalOf = (b) => (b.kind === 1 || b.kind === 2 ? 1 : 0);
/** Moves them. hand = the seen hand (mirror.js). */
export function slide(hand, dt) {
  if (!list.length) return; const g = fit.arm, k = fit.k, P = hand.pts, W = hand.world;
  // how the arm moves: the bangles stay behind when it jerks
  let push = 0; const at = [P[0][0], P[0][1]]; if (last) { const vx = (at[0] - last.x) / dt, vy = (at[1] - last.y) / dt, q = 1 - Math.exp(-dt / 0.035), wx = last.vx + (vx - last.vx) * q, wy = last.vy + (vy - last.vy) * q; push = -((wx - last.vx) * g.dx + (wy - last.vy) * g.dy) / dt / k; const side = Math.abs((wx - last.vx) * g.dy - (wy - last.vy) * g.dx) / dt / k; shook += (Math.min(1, side / 30000) - shook) * Math.min(1, dt * 12); last = { x: at[0], y: at[1], vx: wx, vy: wy }; } else last = { x: at[0], y: at[1], vx: 0, vy: 0 };
  push = clamp(push, -42000, 42000);
  if (W) { const l = Math.hypot(W[9][0] - W[0][0], W[9][1] - W[0][1], W[9][2] - W[0][2]) || 1, z = clamp(((W[9][2] - W[0][2]) / l) * 0.75, -0.75, 0.75); slope += (z - slope) * Math.min(1, dt * 7); } else slope += (0 - slope) * Math.min(1, dt * 7);
  // the lowest place: where the arm gets too thick, or where the picture ends
  const tx = g.dx > 0.01 ? (stage.W - g.x) / g.dx : g.dx < -0.01 ? -g.x / g.dx : 1e4, ty = g.dy > 0.01 ? (stage.H - g.y) / g.dy : g.dy < -0.01 ? -g.y / g.dy : 1e4, room = Math.min(tx, ty) / k - 14, on = list.filter((b) => !b.off), total = on.reduce((s, b) => s + b.w * 2, 0);
  floor += (clamp(Math.min(150, room), total - 24, 170) - floor) * Math.min(1, dt * 6);
  const G = 9500, soft = 90 + G * dt * 1.6, down = g.dy * Math.sqrt(1 - slope * slope), f = G * down + push; let hit = 0, metal = 0;
  for (const b of list) {
    if (b.off) { b.off -= dt * 3; if (b.off < 1) { b.v = Math.max(-2600, b.v - 9000 * dt); b.p += b.v * dt; } continue; }
    if (b.wait > 0) { b.wait -= dt; b.p = -400; b.v = 900; continue; }
    const loose = b.on ? f : 9000; b.v += loose * dt; const rub = (b.on ? 0.34 : 0.1) * G * dt; b.v = Math.abs(b.v) < rub ? 0 : b.v - Math.sign(b.v) * rub; b.v *= Math.exp(-dt * 3.2); b.v = clamp(b.v, -2200, 2200); b.p += b.v * dt; if (!b.on && b.p > -10) b.on = true;
  }
  // they push each other: from the elbow upwards, then from the hand downwards. The first in the list went on first, none can pass another
  const row = on.filter((b) => b.wait <= 0); let lim = floor, lv = 0;
  for (let i = 0; i < row.length; i++) { const b = row[i], m = lim - b.w; if (b.p > m) { const v = b.v - lv; if (v > soft) { hit = Math.max(hit, v); if (metalOf(b)) metal = 1; b.lv += rand(-1, 1) * Math.min(9, v * 0.012); b.nv += rand(-1, 1) * Math.min(7, v * 0.01); } b.p = m; if (b.v > lv) b.v = lv - v * 0.24; } lim = b.p - b.w - 0.5; lv = b.v; }
  let top = -6; for (let i = row.length - 1; i >= 0; i--) { const b = row[i]; if (!b.on) continue; const m = top + b.w; if (b.p < m) { if (b.v < -soft) { hit = Math.max(hit, -b.v); if (metalOf(b)) metal = 1; b.lv += rand(-1, 1) * Math.min(9, -b.v * 0.012); } b.p = m; if (b.v < 0) b.v *= -0.24; } top = b.p + b.w + 0.5; }
  const steps = Math.ceil(dt / 0.009), h = dt / steps;                                                                  // small steps, or a slow phone makes them tremble for ever
  for (const b of list) {
    if (shook > 0.18 && b.on) { b.lv += rand(-1, 1) * shook * 260 * dt; b.nv += rand(-1, 1) * shook * 200 * dt; b.spin += rand(-1, 1) * shook * dt * 6; }
    for (let i = 0; i < steps; i++) { b.lv += (-1500 * b.lean - 13 * b.lv) * h; b.lean += b.lv * h; b.nv += (-1700 * b.nod - 13 * b.nv) * h; b.nod += b.nv * h; }
    b.lean = clamp(b.lean, -0.2, 0.2); b.nod = clamp(b.nod, -0.16, 0.16); b.spin += b.v * dt * 0.0012;
  }
  if (shook > 0.3) hit = Math.max(hit, shook * 900); noise -= dt; if (hit > soft && noise <= 0) { const v = clamp(hit / 1100, 0.12, 1); sfx.khanak(v, metal); noise = 0.045; if (v > 0.5) buzz(8); }
  list = list.filter((b) => !(b.off && b.p < -430));
}
function fill(hand) {
  const g = fit.arm, k = fit.k, P = hand.pts, l = Math.hypot(P[9][0] - P[0][0], P[9][1] - P[0][1]) || 1, hx = (P[0][0] - P[9][0]) / l, hy = (P[0][1] - P[9][1]) / l, W = stage.W, H = stage.H, f = 0.78 * H, wrist = Math.min(88 * armWide(0), 92 * armWide(55), 97 * armWide(115)), R0 = wrist * RING; let n = 0;
  const ez = slope, co = Math.sqrt(1 - ez * ez), all = list.filter((b) => b.wait <= 0 && b.p > -430).map((b) => {
    const q = clamp((b.p + 46) / 60, 0, 1), s = q * q * (3 - 2 * q); let dx = hx + (g.dx - hx) * s, dy = hy + (g.dy - hy) * s; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;                             // over the hand it follows the hand, below the arm
    const x = (P[0][0] + (g.x - P[0][0]) * s) + dx * b.p * k, y = (P[0][1] + (g.y - P[0][1]) * s) + dy * b.p * k, u = [W / 2 - x, H / 2 - y, f], ul = Math.hypot(...u), tilt = clamp((dx * co * u[0] + dy * co * u[1] + ez * u[2]) / ul + b.nod, -0.9, 0.9);
    // around the palm it has to be wider, and it comes and goes above the fingertips
    const over = b.p < -8 ? Math.sin(Math.PI * clamp((-b.p - 8) / 330, 0, 1)) * 0.5 : 0, arm = (88 + Math.max(0, b.p) * 0.075) * armWide(b.p), R = Math.max(R0 * (1 + over), arm * 1.015), slack = Math.max(0, R - arm) * 0.9, a = -(b.lean + b.own), ca = Math.cos(a), sa = Math.sin(a), ex = dx * ca - dy * sa, ey = dx * sa + dy * ca, side = [-dy, dx], hang = b.p > -8 ? side[1] * slack * k : 0;
    return { b, x: x + side[0] * hang, y: y + side[1] * hang, ex, ey, tilt, hang, R: R * k, arm: arm * k * 0.985, al: clamp((b.p + 400) / 90, 0, 1) };
  });
  all.sort((p, q) => (slope + (H / 2 - g.y) / f * g.dy > 0 ? p.b.p - q.b.p : q.b.p - p.b.p));
  for (const r of all) { if (n === MOST) break; const b = r.b, o = n * WORDS, c = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; mem.set([r.x, r.y, r.R, r.tilt, r.ex, r.ey, b.w * k, b.th * k, b.kind, b.spin, r.hang, r.arm, ...c(b.c), r.al * hand.a, ...c(b.c2), b.m], o); n++; }
  return n;
}
let count = 0;
/** The far side. Then the arm has to be drawn over it. */
export function bangleBack(hand) { if (!list.length) return 0; gpu(); count = fill(hand); if (!count) return 0; const gl = stage.gl; flush(); gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mem, 0, count * WORDS); pass(1, count); return count; }
export function bangleFront() { if (!count) return; const k = fit.k; pass(0, count, [0.36, 1.8 * k, 1.2 * k, 4.6 * k]); pass(0, count); count = 0; }
/** On a drawn hand (demoWorn in engine/demo.js): draw = draws the hand and all it wears, between the far side and the near side of the bangles. */
export function banglesOn(h, dt, a, draw) {
  h.pts.forEach((p, i) => { fit.pts[i][0] = p[0]; fit.pts[i][1] = p[1]; }); Object.assign(fit.arm, h.arm); fit.k = h.k; fit.m = -1; fit.lamp = 1; giveArm(h.wide); const hand = { pts: h.pts, world: h.world, a }; slide(hand, dt); bangleBack(hand); draw(); fit.k = h.k; bangleFront(); giveArm(0);
}
export const bangles = () => ({ n: list.length, on: list.filter((b) => b.on).length, p: list.map((b) => Math.round(b.p)), slope: +slope.toFixed(2), floor: Math.round(floor), shook: +shook.toFixed(2) });

// Things that are turned on a wheel: pots, bowls, plates, lids, coins, the potter's wheel itself. Their shape is one line, from the middle of the bottom up the
// outside, over the rim and down the inside, turned once round. So a pot may change its shape in every picture and costs nothing: only the line is sent to the chip.
// One program draws them all, among the parts of model.js: with its lamp, its surroundings and its smooth edges.
//
//   const pot = turning(); outlineOf(pot, radii, height, { wall, closed });      radii from the bottom to the top, all in the thing's own unit
//   models([], now, { among: turnedThings([{ p: pot, x, y, z, size, Q: leaning(0.3), turn, kind: CLAY, … }]) })
import { stage, program, HEAD, warm, paint, forget, pic } from "./gl.js";
import { lens, seen, models } from "./model.js";
import { quality } from "./quality.js";

const K = 64, RN = 32; export const ROWS = 12, STANDS = 6;
export const CLAY = 0, STONE = 1, WOOD = 2, GOLD = 3, FILL = 4, GLASS = 5;
/** Memory for one shape. line: radius, height and the way it looks; R: the outside by height, for shadows. */
export const turning = () => ({ line: new Float32Array(K * 4), R: new Float32Array(RN), n: 0, rim: 0, top: 1, wide: 1 });
/** Lays the line of a thing: r = the radii of the outside from the bottom to the top. wall: how thick, closed: nothing is open at the top, bevel: how round the lower edge is. */
export function outlineOf(p, r, h, { wall = 0.035, closed = false, bevel = 0.012, floor = 0.05 } = {}) {
  const L = p.line, N = r.length, out = 40; let n = 0; const add = (x, y) => { L[n * 4] = Math.max(0, x); L[n * 4 + 1] = y; n++; }, at = (t) => { const v = Math.max(0, Math.min(1, t)) * (N - 1), i = Math.min(N - 2, v | 0); return r[i] + (r[i + 1] - r[i]) * (v - i); };
  add(0, 0); add(at(0) - bevel, 0); add(at(0) - bevel * 0.3, bevel * 0.3); for (let i = 0; i < out; i++) { const t = i / (out - 1); add(at(t), Math.max(bevel, t * h)); } p.rim = n - 1; p.wide = 0; for (let i = 0; i < N; i++) p.wide = Math.max(p.wide, r[i]);
  if (closed) { add(at(1) * 0.7, h + at(1) * 0.25); add(0, h + at(1) * 0.32); p.rim = n; }
  else { const e = at(1), w = Math.min(wall, e * 0.8) / 2; for (let i = 1; i < 4; i++) { const a = (i / 4) * Math.PI; add(e - w + Math.cos(a) * w, h + Math.sin(a) * w); } for (let i = 0; i < 14; i++) { const t = 1 - i / 13; add(Math.min(at(t), at(t + 0.03), at(t - 0.03)) - w * 2, Math.max(floor, t * h)); } add(0, floor); }
  p.n = n; for (; n < K; ) { L.copyWithin(n * 4, n * 4 - 4, n * 4); n++; }
  for (let i = 0; i < K; i++) { const a = Math.max(0, i - 1) * 4, b = Math.min(p.n - 1, i + 1) * 4, x = L[b + 1] - L[a + 1], y = L[a] - L[b], l = Math.hypot(x, y); if (i >= p.n || l < 1e-6) { L[i * 4 + 2] = L[Math.max(0, i - 1) * 4 + 2]; L[i * 4 + 3] = L[Math.max(0, i - 1) * 4 + 3]; } else { L[i * 4 + 2] = x / l; L[i * 4 + 3] = y / l; } }
  for (let i = 0; i < RN; i++) p.R[i] = at(i / (RN - 1)); p.top = h; return p;
}
/** A round plate: the wheel, a table, a coin. */
export function plateOf(p, r, h, bevel = Math.min(0.02, h * 0.3)) {
  const L = p.line; [[0, 0, 0, -1], [r - bevel, 0, 0, -1], [r - bevel * 0.3, bevel * 0.3, 0.7, -0.7], [r, bevel, 1, 0], [r, h - bevel, 1, 0], [r - bevel * 0.3, h - bevel * 0.3, 0.7, 0.7], [r - bevel, h, 0, 1], [r * 0.75, h, 0, 1], [r * 0.5, h, 0, 1], [r * 0.25, h, 0, 1], [0, h, 0, 1]].forEach((q, i) => L.set(q, i * 4)); p.n = 11; p.rim = 99; p.top = h; p.wide = r; p.R.fill(r); return p;
}
/** A flat round thing at height 0, radius 1: water, earth, tea. */
export function discOf(p) { p.line.fill(0); for (let i = 0; i < K; i++) { const t = Math.min(1, i / 9); p.line.set([1 - t, 0, 0, 1], i * 4); } p.n = 10; p.rim = 0; p.top = 0.001; p.wide = 1; p.R.fill(1); return p; }
/** Standing upright, seen from above by this angle; lean and roll for things that tumble. */
export function leaning(tip, lean = 0, turn = 0) { const a = Math.cos(tip), b = Math.sin(tip), c = Math.cos(lean), s = Math.sin(lean), e = Math.cos(turn), f = Math.sin(turn), m = (v) => { const x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, X = x * e + v[2] * f, Z = v[2] * e - x * f; return [X, y * a - Z * b, y * b + Z * a]; }; return new Float32Array([...m([1, 0, 0]), ...m([0, 1, 0]), ...m([0, 0, 1])]); }
/** Where a place of a thing (in its own unit) lies in the room. */
export const inRoom = (o, x, y, z) => { const q = o.Q, s = o.size; return [o.x + (q[0] * x + q[3] * y + q[6] * z) * s, o.y - (q[1] * x + q[4] * y + q[7] * z) * s, o.z + (q[2] * x + q[5] * y + q[8] * z) * s]; };
/** Where it is seen on the screen, and how large its unit looks there: [x, y, k] */
export const onScreen = (o, x, y, z) => seen(...inRoom(o, x, y, z));

/* ---------- the program ---------- */
const VS = HEAD + `layout(location=0) in vec2 g; uniform vec4 line[${K}], at, eye; uniform mat3 Q; uniform vec2 deep; uniform vec2 off; centroid out vec3 N, E, O; centroid out float s;
void main(){ int i=int(g.x); vec4 p=line[i]; float a=g.y*6.2831853, c=cos(a), d=sin(a); O=vec3(p.x*c,p.y,p.x*d); s=g.x; vec3 q=O; q.xz+=off*q.y; vec3 w=vec3(at.x,-at.y,at.z)+Q*q*at.w; N=Q*vec3(p.z*c,p.w,p.z*d);
  E=vec3(eye.x-w.x,-w.y-eye.y,eye.z-w.z); float e=(eye.z-w.z)/eye.z; gl_Position=vec4((w.x-eye.x)/eye.x,(-w.y-eye.y)/eye.y,deep.x+deep.y*e,e); }`;
// O is the place on the thing. Shadows and dark corners are worked out from the outline R of whatever stands on the same axis (cast: where it begins, how high it is).
const FS = HEAD + `centroid in vec3 N, E, O; centroid in float s; uniform samplerCube sky; uniform highp sampler2DArray art; uniform mat3 Q; uniform float R[${RN}], turn, rim, top, wet, gloss, al, now; uniform vec4 shed, eye, fire, touch, row[${ROWS}], ink[${ROWS}], stand[${STANDS}]; uniform float from[${ROWS}]; uniform vec3 raw, dye, light; uniform int kind, steps, rows, stands; out vec4 o;
const vec3 L=vec3(-.449,.719,.530);
vec3 around(vec3 d, float l){ vec3 c=textureLod(sky,d,l).rgb; return c*c*8.; }
float h3(ivec3 p){ uint n=uint(p.x)*1597334673u^uint(p.y)*3812015801u^uint(p.z)*2798796415u; n=(n^(n>>15u))*2447445413u; return float((n^(n>>13u))>>8u)/16777216.; }
vec4 nd(vec3 x){ vec3 p=floor(x), w=x-p, u=w*w*(3.-2.*w), d=6.*w*(1.-w); ivec3 i=ivec3(p); vec2 e=vec2(0.,1.); float a=h3(i), b=h3(i+ivec3(1,0,0)), c=h3(i+ivec3(0,1,0)), k=h3(i+ivec3(1,1,0)), l=h3(i+ivec3(0,0,1)), f=h3(i+ivec3(1,0,1)), g=h3(i+ivec3(0,1,1)), h=h3(i+ivec3(1,1,1));
  float k1=b-a, k2=c-a, k3=l-a, k4=a-b-c+k, k5=a-c-l+g, k6=a-b-l+f, k7=b-a+c-k+l-f-g+h; return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
float rad(float y){ float h=clamp(y/shed.y,0.,1.)*${RN - 1}.; int i=int(h); return mix(R[i],R[min(i+1,${RN - 1})],h-float(i)); }
float gap(vec3 q){ float p=length(q.xz); if(q.y>shed.y) return length(vec2(max(p-rad(shed.y),0.),q.y-shed.y)); return (p-rad(max(q.y,0.)))*.82; }
void main(){ vec3 n=normalize(N), v=normalize(E); if(!gl_FrontFacing) n=-n; float nv=clamp(dot(n,v),0.,1.), f=1.-nv; f=f*f*f*f*f;
  float cs=cos(turn), sn=sin(turn), r0=length(O.xz); vec3 P=vec3(O.x*cs+O.z*sn,O.y,O.z*cs-O.x*sn), T=normalize(vec3(-n.y*O.x,0.,-n.y*O.z)/max(r0,1e-3)+vec3(0.,1.,0.)*.001); vec3 no=transpose(Q)*n, me=vec3(-no.y*O.x/max(r0,1e-3),length(no.xz),-no.y*O.z/max(r0,1e-3)); me=normalize(me+1e-4);
  bool in_=kind==0&&s>rim+1.5; float h=O.y/top, an=atan(P.z,P.x); vec3 c=dye, G=vec3(0.), glow=vec3(0.); float rough=.8, coat=0., shine=1., metal=0.;
  if(kind==0){ vec4 a=nd(P*vec3(9.,13.,9.)), b=steps>0 ? nd(P*46.) : vec4(.5,0.,0.,0.); float ring=O.y*34.+an*.159155+a.x*1.1, w=6.2831853*ring, front=fire.x, bk=smoothstep(front+.10,front-.06,h+(a.x-.5)*.16);
    float deep_=mix(.105,.05,bk)*(in_ ? .8 : 1.)*(.5+a.x); vec3 cl=raw*(.80+.40*a.x)*(.94+.10*sin(w)), hard=dye*(.86+.26*a.x)*(.96+.05*sin(w))*(.92+.16*b.x); cl*=mix(1.,.70,wet*smoothstep(.35,.7,a.x)); c=mix(cl,hard,bk); G=me*cos(w)*deep_+a.yzw*.012+b.yzw*mix(.010,.006,bk);
    rough=mix(mix(.62,.30,wet),.72,bk); coat=mix(wet*(.45+.55*smoothstep(.30,.75,a.x+.25*sin(w))),gloss,bk); float film=0.;
    if(!in_) for(int i=0;i<rows;i++){ vec4 q=row[i]; if(h<q.x-.01||h>q.y+.01) continue; float g=fwidth(h)*.9+1e-4, e=(h-q.x)/(q.y-q.x), t=fract((from[i]-an)*.159155), cov=ink[i].a<0. ? -ink[i].a : ink[i].a>=1. ? 1. : smoothstep(0.,.012,ink[i].a-t); if(cov<=0.) continue; float m, y=0.;
      if(q.z<.5){ float z=(nd(vec3(P.xz*13.,q.x*40.)).x-.5)*.10*min(1.,.05/(q.y-q.x)); m=smoothstep(q.x-g,q.x+g,h+z*(q.y-q.x)*2.)*(1.-smoothstep(q.y-g,q.y+g,h+z*(q.y-q.x)*2.)); m*=.90+.14*b.x; }
      else { vec2 z=textureLod(art,vec3(an*.159155*q.w,1.-e,q.z-1.),max(0.,log2(fwidth(e)*150.))).rg; float in1=step(0.,e)*step(e,1.); m=z.r*in1; y=z.g*in1; }
      c=mix(c,ink[i].rgb*(.92+.12*a.x),m*cov); c=mix(c,mix(vec3(.82,.80,.74),c,.12),y*cov); film=max(film,max(m,y)*cov); }
    if(fire.w>0.&&P.z>0.){ float d=max(abs(P.x)-.135,(abs(h-fire.w)-.013*(1.-.25*abs(P.x)/.135))*1.); float k=smoothstep(-.004,.004,d); c*=mix(.03,1.,k); coat*=smoothstep(0.,.02,d); G+=vec3(0.,(1.-smoothstep(.004,.022,d))*k*sign(h-fire.w)*.8,0.); }
    G*=1.-.45*film; coat=max(coat,film*.35); if(fire.y>0.){ float d=(h+(a.x-.5)*.16-front)/.13, g=exp(-d*d)*1.5+exp(-max(0.,-d)*.55)*step(d,0.)*fire.z; glow=vec3(3.6,.85,.10)*g*fire.y*(.55+.9*a.x); } }
  else if(kind==1){ vec4 a=nd(P*7.), b=nd(P*38.); float w=r0*150.+a.x*3.; c*=(.62+.75*a.x)*(.78+.45*b.x)*(.95+.06*sin(w)); float mud=smoothstep(.62,.34,r0/max(shed.z,.01)+(a.x-.5)*.75); c=mix(c,raw*(.75+.5*b.x),mud*.85*step(.5,no.y)); vec2 hole=P.xz-vec2(shed.z*.80,0.); float d=length(hole); c*=mix(.10,1.,smoothstep(.030,.040,d)); G=me*cos(w)*.05*step(.5,no.y)+b.yzw*.05; rough=.75; coat=mud*wet*.55; }
  else if(kind==2){ float z=O.z*5.2, l=floor(z), y=abs(fract(z)-.5); vec4 a=nd(vec3(O.x*1.7+l*7.3,O.y*30.,O.z*34.+l*3.)), b=nd(vec3(O.x*5.+l*3.,O.y*60.,O.z*120.)); c*=(.55+.75*a.x)*(.80+.40*b.x)*(.86+.28*h3(ivec3(int(l),3,5))); c*=mix(.25,1.,smoothstep(.492,.465,y)); G=vec3(0.,0.,a.w*.03+b.w*.02); rough=.55; coat=.30; }
  else if(kind==3){ metal=1.; rough=.22; float d=r0/max(shed.z,.01); G=me*(smoothstep(.70,.74,d)-smoothstep(.80,.84,d))*.5; }
  else { if(raw.r>.5){ vec4 a=nd(P*24.), b=nd(P*70.); c*=(.5+.6*a.x)*(.55+.7*b.x); G=(a.yzw*.18+b.yzw*.20)*vec3(1.,0.,1.); rough=.95; } else { float w=r0*26.-now*9.; G=vec3(O.x,0.,O.z)/max(r0,1e-3)*cos(w)*.10*gloss*(1.-r0); rough=.1; coat=1.; c*=.85+.3*smoothstep(.2,1.,r0); if(raw.g>.5){ float q=nd(P*vec3(26.,1.,26.)).x, w=smoothstep(.80,.97,r0+(q-.5)*.22); c=mix(c,vec3(.74,.50,.28),w*.85); coat*=1.-.7*w; } } }
  if(dot(G,G)>0.){ vec3 g=G; g.xz=kind==0||kind==1 ? vec2(0.) : G.xz; vec3 u=kind==0||kind==1 ? G : g; u=Q*vec3(u.x,u.y,u.z); n=normalize(n-(u-n*dot(u,n))); nv=clamp(dot(n,v),0.,1.); f=1.-nv; f=f*f*f*f*f; }
  // how much of the lamp and of the room is seen from here
  vec3 p=O-vec3(0.,shed.x,0.), l=transpose(Q)*L; float nl=dot(n,L), sun=1., ao=1.;
  if(in_){ float d=(top-O.y)/max(rad(top),.03); ao=.95*exp(-d*.95)+.05; if(steps>0&&nl>0.){ float t=.02; for(int i=0;i<steps;i++){ vec3 q=p+l*t; if(q.y>shed.y) break; sun=min(sun,.5+.5*(rad(q.y)-.045-length(q.xz))/(t*.20)); t+=.035+t*.18; } sun=smoothstep(0.,1.,sun); } else sun=exp(-d*1.6); }
  else if(steps>0&&kind<3){ p+=no*.010; float t=.03; if(nl>0.) for(int i=0;i<steps;i++){ vec3 q=p+l*t; if(q.y>shed.y*1.01) break; float d=gap(q); sun=min(sun,.5+.5*d/(t*.24)); if(sun<=0.) break; t+=max(d*.85,.026); } sun=smoothstep(0.,1.,max(sun,0.)); float k=0.; for(int i=1;i<4;i++){ float d=.028*float(i*i); k+=max(0.,d-gap(p+no*d))/d*(i==1 ? .30 : .35); } ao=1.-.72*clamp(k,0.,1.); }
  else if(kind==0) ao=mix(.55,1.,smoothstep(0.,.10,h));
  if(kind==0&&s<2.5) ao*=.3;
  for(int i=0;i<stands;i++){ vec4 q=stand[i]; vec2 e=O.xz-q.xy, u=-l.xz/max(l.y,.2); float g=clamp(dot(e,u)/max(dot(u,u),1e-3),0.,q.w); float d=length(e-u*g)/q.z; float k=smoothstep(1.35,.55,d)*(1.-.45*g/max(q.w,1e-3)); sun*=1.-.85*k; ao*=1.-.45*smoothstep(1.7,.7,length(e)/q.z); }
  if(touch.w>0.){ vec3 e=vec3(eye.x,-eye.y,eye.z)-E-touch.xyz; float d=dot(e,e)/(touch.w*touch.w); ao*=1.-.50*exp(-d*1.1); sun*=1.-.55*exp(-d*.7); coat=mix(coat,1.,step(.5,wet)*.5*exp(-d)); }
  vec3 lit=mix(vec3(.10,.088,.08),vec3(.30,.345,.42),n.y*.5+.5)*mix(.22,1.,ao)+vec3(2.25,2.12,1.92)*max(nl,0.)*sun*mix(1.,ao,.25)+(vec3(.42,.47,.55)*max(dot(n,vec3(.80,.18,.57)),0.)+vec3(.5,.55,.62)*max(dot(n,vec3(.25,.45,-.86)),0.))*ao;
  vec3 r=reflect(-v,n), hv=normalize(L+v); float so=clamp(ao*1.4-.25,0.,1.)*mix(.5,1.,max(sun,step(r.y,0.))), nh=max(dot(n,hv),0.); vec3 x;
  if(metal>.5) x=c*around(r,1.8)*so*1.1+c*(.34+lit*.62)+vec3(1.,.86,.5)*pow(nh,22.)*.9*sun; else { x=c*lit+around(r,rough*5.5)*(.04+(1.-rough)*f*.8)*so; float fc=(.04+.96*f)*coat; x=x*(1.-fc*.6)+around(r,mix(3.4,.9,coat))*fc*so*.85+vec3(1.,.97,.92)*pow(nh,mix(26.,120.,coat))*mix(.05,.85,coat*coat)*sun*max(nl,0.); }
  x=x*light+glow; x=x*(1.06+x*.25)/(1.+x*.72); x=sqrt(clamp(x,0.,1.)); o=vec4(x*al,al); }`;

// The glass that shows how a pot shall look: a small program of its own. Drawing it with the big one, but without writing the depth, cost a weak phone half a second more while the game loaded.
const GLASSF = HEAD + `centroid in vec3 N, E, O; uniform vec3 dye; uniform float al; out vec4 o; void main(){ float g=(.05+.95*pow(1.-abs(dot(normalize(N),normalize(E))),1.9))*al; o=vec4(dye*g,g*.30); }`;
// A flat picture that stands among them (a flower in a vase): its foot lies at a place in the room.
const FLATV = HEAD + `uniform vec4 at, eye, box; uniform vec3 size; uniform vec2 deep; out vec2 uv; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); float c=cos(size.z), s=sin(size.z); vec2 q=vec2((k.x-.5)*size.x,k.y*size.y); q=vec2(q.x*c+q.y*s,q.y*c-q.x*s); vec3 w=vec3(at.x+q.x,at.y-q.y,at.z); float e=(eye.z-w.z)/eye.z;
  uv=vec2(mix(box.x,box.z,k.x),mix(box.w,box.y,k.y)); gl_Position=vec4((w.x-eye.x)/eye.x,(w.y-eye.y)/eye.y,deep.x+deep.y*e,e); }`;
const FLATF = HEAD + `in vec2 uv; uniform sampler2D pic; uniform float al; out vec4 o; void main(){ vec4 c=texture(pic,uv); if(c.a<.05) discard; o=c*al; }`;

let P = null, F = null, C = null, art = null, grids = {};
/** Two nets that the line is pulled over: a fine one for what stands in the middle, a coarse one for small things. */
function grid(many) {
  if (grids[many]) return grids[many]; const gl = stage.gl, v = new Float32Array(K * (many + 1) * 2), ix = new Uint16Array((K - 1) * many * 6), vao = gl.createVertexArray(); let n = 0; for (let j = 0; j <= many; j++) for (let i = 0; i < K; i++) { v[n++] = i; v[n++] = j / many; } n = 0;
  for (let i = 0; i < K - 1; i++) for (let j = 0; j < many; j++) { const a = j * K + i, b = a + K; ix[n++] = a; ix[n++] = b; ix[n++] = a + 1; ix[n++] = a + 1; ix[n++] = b; ix[n++] = b + 1; }
  gl.bindVertexArray(vao); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); forget();
  return (grids[many] = { vao, vb, ib, many });
}
const T2 = 128, TAU = Math.PI * 2;
/** Eight patterns that go round a pot. Red is the colour of the row, green a lighter one. All of them join at the sides. */
const PATTERNS = [
  (c, a, b) => { c.lineWidth = 7; c.strokeStyle = a; c.beginPath(); for (let x = -8; x <= T2 + 8; x += 4) c.lineTo(x, 64 + Math.sin((x / T2) * TAU) * 15); c.stroke(); for (const [x, y, r] of [[16, 48, -1.9], [48, 50, -0.9], [80, 80, 1.25], [112, 78, 2.2]]) { c.save(); c.translate(x, y + (r < 0 ? 4 : -4)); c.rotate(r); c.fillStyle = a; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(22, -20, 48, 0); c.quadraticCurveTo(22, 20, 0, 0); c.fill(); c.strokeStyle = b; c.lineWidth = 3.4; c.beginPath(); c.moveTo(7, 0); c.lineTo(38, 0); c.stroke(); c.restore(); } },
  (c, a, b) => { for (const [x, r] of [[32, 25], [96, 13]]) { c.fillStyle = a; c.beginPath(); c.arc(x, 64, r, 0, 7); c.fill(); if (r > 20) { c.fillStyle = b; c.beginPath(); c.arc(x, 64, 10, 0, 7); c.fill(); } } },
  (c, a, b) => { c.fillStyle = a; for (const x of [0, 64]) { c.beginPath(); c.moveTo(x, 112); c.lineTo(x + 32, 16); c.lineTo(x + 64, 112); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(x + 20, 104); c.lineTo(x + 32, 66); c.lineTo(x + 44, 104); c.fill(); c.fillStyle = a; } },
  (c, a, b) => { c.translate(64, 64); c.fillStyle = a; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); c.beginPath(); c.ellipse(0, -36, 13, 22, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = b; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); c.beginPath(); c.ellipse(0, -36, 3.4, 11, 0, 0, 7); c.fill(); c.restore(); } },
  (c, a, b) => { c.lineCap = "round"; c.lineWidth = 11; c.strokeStyle = a; c.beginPath(); c.moveTo(-10, 100); c.bezierCurveTo(44, 108, 76, 78, 72, 46); c.bezierCurveTo(68, 18, 28, 22, 32, 48); c.bezierCurveTo(35, 64, 56, 62, 54, 48); c.stroke(); c.beginPath(); c.moveTo(62, 88); c.bezierCurveTo(84, 100, 110, 100, 140, 100); c.stroke(); c.fillStyle = b; for (const [x, y] of [[98, 60], [106, 38], [90, 24]]) { c.beginPath(); c.arc(x, y, 6.5, 0, 7); c.fill(); } },
  (c, a, b) => { for (const x of [0, 64]) { c.fillStyle = a; c.beginPath(); c.moveTo(x + 3, 118); c.bezierCurveTo(x - 1, 60, x + 16, 34, x + 32, 10); c.bezierCurveTo(x + 48, 34, x + 65, 60, x + 61, 118); c.fill(); c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 15, 112); c.bezierCurveTo(x + 13, 70, x + 23, 50, x + 32, 36); c.bezierCurveTo(x + 41, 50, x + 51, 70, x + 49, 112); c.stroke(); } },
  (c, a, b) => { c.fillStyle = a; for (const x of [0, 64]) { c.beginPath(); c.moveTo(x + 32, 12); c.lineTo(x + 62, 64); c.lineTo(x + 32, 116); c.lineTo(x + 2, 64); c.fill(); } c.fillStyle = b; for (const x of [0, 64]) { c.beginPath(); c.moveTo(x + 32, 42); c.lineTo(x + 45, 64); c.lineTo(x + 32, 86); c.lineTo(x + 19, 64); c.fill(); } },
  (c, a, b) => { c.translate(62, 66); c.fillStyle = a; c.beginPath(); c.moveTo(20, -52); c.bezierCurveTo(-6, -48, -40, -14, -34, 18); c.bezierCurveTo(-28, 50, 20, 52, 32, 22); c.bezierCurveTo(40, 0, 20, -14, 8, -24); c.bezierCurveTo(4, -34, 10, -44, 20, -52); c.fill(); c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 18, 19, 17, 0, 0, 7); c.stroke(); c.fillStyle = b; c.beginPath(); c.arc(0, 18, 7, 0, 7); c.fill(); },
];
function patterns() {
  const gl = stage.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, T2, T2, PATTERNS.length);
  PATTERNS.forEach((f, i) => { const pic = paint(T2, T2, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, T2, T2); c.save(); f(c, "#f00", "#0f0"); c.restore(); }); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, T2, T2, 1, gl.RGBA, gl.UNSIGNED_BYTE, pic); });
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0); forget(); return t;
}
/** The same pattern on an ordinary canvas (128 x 128), for a button: k = 1 to 8, its colour, the lighter one. */
export const patternOn = (c, k, a, b) => PATTERNS[k - 1](c, a, b);
/** Builds what is needed while a game loads, so that nothing stops later. */
export function openLathe() {
  P ||= program(VS, FS); F ||= program(FLATV, FLATF); C ||= program(VS, GLASSF); art ||= patterns(); grid(64); grid(28); if (P.tried) return; P.tried = true; const p = outlineOf(turning(), [1, 1], 1), o = { p, x: 0, y: 0, z: 0, size: 0.01, Q: leaning(0.3), rows: [{ a: 0.2, b: 0.5, c: 0xffffff, kind: 1 }] };
  warm(() => models([], performance.now(), { alpha: 0, among: { ...turnedThings([o, { ...o, kind: GLASS }, { flat: pic.dot, x: 0, y: 0, z: 0, w: 0.01, h: 0.01 }]), box: [0, 0, 2, 2] } }));
}
export function closeLathe() { const gl = stage.gl; if (art) gl.deleteTexture(art); art = null; for (const k in grids) { const g = grids[k]; gl.deleteVertexArray(g.vao); gl.deleteBuffer(g.vb); gl.deleteBuffer(g.ib); } grids = {}; }

/* ---------- drawing ---------- */
const RAW = [0.27, 0.135, 0.078], WHITE = [1, 1, 1], rowM = new Float32Array(ROWS * 4), inkM = new Float32Array(ROWS * 4), fromM = new Float32Array(ROWS), standM = new Float32Array(STANDS * 4), LINEAR = (v) => (v / 255) ** 2.2;
export const hue = (rgb) => [LINEAR((rgb >> 16) & 255), LINEAR((rgb >> 8) & 255), LINEAR(rgb & 255)];
/** What models() needs to draw them: { box, draw }. list = [{ p: the shape, x, y, z, size (pixels per unit), Q, turn, kind, dye: [r, g, b] (after the fire), raw (before it), wet, gloss, light, alpha,
 *  rows: [{ a, b (from which height to which, 0 to 1), c: 0xrrggbb, kind (0 a plain ring, 1 to 8 a pattern), n (how often round), done (0 to 1; under 0: only a hint, so strong), from (where the brush began) }],
 *  fire: [how far up it is burnt, how strong it glows, how much what is under it still glows], touch: [x, y, z, radius] a finger that lies on it, stand: [[x, z, radius, height], …] things that stand on it and throw a shadow,
 *  cast: { p, y } whose shadow falls on it (else its own), off: how far it leans out of its axis, small: true = the coarse net, slot: at which height it has a slot for coins, in front when turn is 0 },
 *  { flat: a picture, x, y, z (its foot), w, h, turn }] — glass comes last, flat pictures before it */
export function turnedThings(list) {
  const box = [1e9, 1e9, -1e9, -1e9]; for (const o of list) if (o.flat) { const r = Math.hypot(o.w, o.h) * 1.05, q = seen(o.x, o.y, o.z); box[0] = Math.min(box[0], q[0] - r); box[1] = Math.min(box[1], q[1] - r); box[2] = Math.max(box[2], q[0] + r); box[3] = Math.max(box[3], q[1] + r * 0.3); } else for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, o.p.top * 1.06]) { const q = onScreen(o, x * o.p.wide, y, z * o.p.wide); box[0] = Math.min(box[0], q[0] - 3); box[1] = Math.min(box[1], q[1] - 3); box[2] = Math.max(box[2], q[0] + 3); box[3] = Math.max(box[3], q[1] + 3); }
  return { box, draw(_, deep) {
    const gl = stage.gl, u = P.u, best = quality.level > 3 ? 11 : quality.level > 1 ? 8 : 0; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, art); gl.uniform1i(u.art, 4); gl.uniform1i(u.sky, 0); gl.uniform4f(u.eye, stage.W / 2, stage.H / 2, lens.far, 0); gl.uniform2f(u.deep, deep[0], deep[1]); gl.uniform1f(u.now, (stage.t / 1000) % 100); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); let net = null;
    for (const o of list) {
      if (o.flat) { const f = F.u, r = o.flat; gl.useProgram(F.p); gl.bindVertexArray(grid(28).vao); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.uniform1i(f.pic, 5); gl.uniform4f(f.eye, stage.W / 2, stage.H / 2, lens.far, 0); gl.uniform2f(f.deep, deep[0], deep[1]); gl.uniform4f(f.at, o.x, o.y, o.z, 0); gl.uniform4f(f.box, r.u0, r.v0, r.u1, r.v1); gl.uniform3f(f.size, o.w, o.h, o.turn || 0); gl.uniform1f(f.al, o.alpha ?? 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindTexture(gl.TEXTURE_2D, null); gl.enable(gl.CULL_FACE); gl.useProgram(P.p); net = null; continue; }
      const p = o.p, c = o.cast?.p || p, g = grid(o.small ? 28 : 64), rows = o.rows || []; if (g !== net) { net = g; gl.bindVertexArray(g.vao); }
      if (o.kind === GLASS) { const q = C.u, d = o.dye || WHITE; gl.useProgram(C.p); gl.uniform4f(q.eye, stage.W / 2, stage.H / 2, lens.far, 0); gl.uniform2f(q.deep, deep[0], deep[1]); gl.uniform4fv(q.line, p.line); gl.uniform4f(q.at, o.x, o.y, o.z, o.size); gl.uniformMatrix3fv(q.Q, false, o.Q); gl.uniform2f(q.off, 0, 0); gl.uniform3f(q.dye, d[0], d[1], d[2]); gl.uniform1f(q.al, o.alpha ?? 1); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, (p.n - 1) * g.many * 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.useProgram(P.p); continue; }
      gl.uniform4fv(u.line, p.line); gl.uniform1fv(u.R, c.R); gl.uniform4f(u.at, o.x, o.y, o.z, o.size); gl.uniformMatrix3fv(u.Q, false, o.Q); gl.uniform4f(u.shed, o.cast?.y || 0, c.top, p.wide, 0); gl.uniform1f(u.turn, o.turn || 0); gl.uniform1f(u.rim, p.rim); gl.uniform1f(u.top, p.top); gl.uniform1i(u.kind, o.kind || 0); gl.uniform1i(u.steps, o.small ? Math.min(best, 4) : best);
      gl.uniform3fv(u.raw, o.raw || RAW); gl.uniform3fv(u.dye, o.dye || WHITE); gl.uniform3fv(u.light, o.light || WHITE); gl.uniform1f(u.wet, o.wet || 0); gl.uniform1f(u.gloss, o.gloss || 0); gl.uniform1f(u.al, o.alpha ?? 1); gl.uniform2f(u.off, o.off?.[0] || 0, o.off?.[1] || 0); const f = o.fire; gl.uniform4f(u.fire, f ? f[0] : -1, f ? f[1] : 0, f ? f[2] : 0, o.slot || 0); const t = o.touch; if (t) gl.uniform4f(u.touch, t[0], -t[1], t[2], t[3]); else gl.uniform4f(u.touch, 0, 0, 0, 0);
      const n = Math.min(ROWS, rows.length); gl.uniform1i(u.rows, n); if (n) { for (let i = 0; i < n; i++) { const q = rows[i], h = q.hue || (q.hue = hue(q.c)); rowM.set([q.a, q.b, q.kind || 0, q.n || 1], i * 4); inkM.set([h[0], h[1], h[2], q.done ?? 1], i * 4); fromM[i] = (q.from || 0) - (o.turn || 0) * 0; } gl.uniform4fv(u.row, rowM); gl.uniform4fv(u.ink, inkM); gl.uniform1fv(u.from, fromM); }
      const s = Math.min(STANDS, o.stand?.length || 0); gl.uniform1i(u.stands, s); if (s) { for (let i = 0; i < s; i++) standM.set(o.stand[i], i * 4); gl.uniform4fv(u.stand, standM); }
      gl.drawElements(gl.TRIANGLES, (p.n - 1) * g.many * 6, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  } };
}

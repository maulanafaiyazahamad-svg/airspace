// Nails on the player's own fingers. A nail is a curved piece of a tube around the last bone of its finger, so it can be worked
// out for every pixel which place of the nail is seen there: no net, no rough edges, right from every side. From the inside of
// the hand only what sticks out beyond the fingertips is seen, from below. The looks are painted by tools/nakhun.
import { stage, pic, program, HEAD, flush, forget, viewUniform, cameraPicture, tryOut } from "../engine/gl.js";
import { fit } from "../engine/outline.js";
import { cleanHand, openEdge } from "../engine/edge.js";
import { tips as findTips, openTips } from "../engine/tips.js";
import { quality } from "../engine/quality.js";
import { view } from "../core.js";
import { loadDesign, dropDesign } from "./mehndi.js";

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* ---------- the looks ---------- */
// form: [share of the length that is curved at the cuticle, where the tip begins to get narrow, how wide the end is, how square it is (2.4 round, 16 straight)]; long: how far it sticks out beyond the finger, in finger radii
const ALMOND = [0.3, 0.42, 0.66, 2.3], COFFIN = [0.27, 0.4, 0.56, 14], ROUND = [0.36, 0.62, 0.96, 2.6], CLAW = [0.26, 0.2, 0.2, 2.2];
// kind: 0 lacquer, 1 mirror, 2 velvet with a band of light that wanders, 3 lines of neon, 4 horn
export const LOOKS = [
  { id: "n_1", form: ALMOND, long: 0.95, kind: 0 }, { id: "n_2", form: COFFIN, long: 0.95, kind: 0 }, { id: "n_3", form: ALMOND, long: 1.15, kind: 1 }, { id: "n_4", form: ALMOND, long: 0.95, kind: 0 },
  { id: "n_5", form: COFFIN, long: 1.05, kind: 2 }, { id: "n_6", form: ROUND, long: 0.5, kind: 0 }, { id: "n_7", form: ROUND, long: 0.45, kind: 0 }, { id: "n_8", form: ALMOND, long: 1.05, kind: 0 },
  { id: "n_9", form: COFFIN, long: 1.0, kind: 3 }, { id: "n_10", form: CLAW, long: 2.1, kind: 4, bend: 0.2 },
];

/* ---------- drawing ---------- */
const WORDS = 18, CAPS = 4;
const VS = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 n0; layout(location=2) in vec4 n1; layout(location=3) in vec4 a2; layout(location=4) in vec4 a3; layout(location=5) in vec2 a4; uniform vec4 view; uniform float rim; uniform sampler2D edge; uniform float snap; out vec2 p, at; flat out vec4 g0, g1, g2, g3; flat out vec2 g4;
void main(){ vec4 a0=n0, a1=n1; if(snap>0.){ vec4 z=texelFetch(edge,ivec2(gl_InstanceID,0),0); a0.xy+=z.xy; a0.zw=normalize(a0.zw+vec2(-a0.w,a0.z)*z.z); }          // where the finger ends in this very picture: see tips.js
  vec2 u=a0.zw, A=vec2(-u.y,u.x); float R=a1.x, c=a1.y, e=R*abs(a1.z)+rim, b=abs(a3.w)*(a2.y-a2.z)*(a2.y-a2.z)/R; vec2 y=a2.xy*c; p=vec2(mix(-R-rim-b,R+rim+b,q.x), mix(min(y.x,y.y)-e,max(y.x,y.y)+e+b,q.y)); at=a0.xy+A*p.x+u*p.y; g0=a0; g1=a1; g2=a2; g3=a3; g4=a4; gl_Position=vec4(at*view.xy+view.zw,0.,1.); }`;
// g0: middle of the round fingertip, direction on the screen; g1: radius, how much the finger leans to the viewer (cos, sin), how it is turned; g2: cuticle, free end, end of the finger (along the finger), half the arc; g3: how much is painted, alpha, which finger, bend
const FS = HEAD + `in vec2 p, at; flat in vec4 g0, g1, g2, g3; flat in vec2 g4; uniform sampler2D d, s; uniform vec4 cam, form, tone, cap[${CAPS}]; uniform vec3 capz[${CAPS}]; uniform int caps, kind; uniform vec3 lamp; uniform float px, T; uniform bool fine; uniform vec2 scr; out vec4 o;
float rnd(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
float wide(float v){ float a=clamp((form.x-v)/form.x,0.,1.), b=clamp((v-form.y)/(1.-form.y),0.,1.); return sqrt(max(0.,1.-pow(a,2.3)))*mix(1.,form.z,b)*sqrt(max(0.,1.-pow(b,form.w))); }
float room(vec3 r){ float up=.5-.5*r.y; float e=.16+.44*smoothstep(.10,.95,up); vec2 w=vec2(r.x+.56,r.y+.30); e+=1.25*smoothstep(.42,.16,length(vec2(max(0.,abs(w.x)-.07)*1.9,max(0.,abs(w.y)-.10)*1.05))); e+=.55*smoothstep(.95,.995,dot(r,normalize(vec3(.74,-.22,.62)))); e+=.25*smoothstep(-.55,-.9,-r.y); return e; }
float studio(vec3 r){ float y=-r.y+.14*r.x*r.x; float up=mix(.50,1.04,smoothstep(.03,.70,y)), down=mix(.13,.74,smoothstep(-.03,-.52,y)); float e=mix(down,up,smoothstep(-.03,.045,y)); e+=.75*exp(-pow((r.x+.55)/.12,2.))*smoothstep(-.65,.25,y); e+=.30*exp(-pow((r.x-.70)/.07,2.))*smoothstep(-.8,.0,y); return e; }
vec3 mirrored(vec3 m){ return vec3(2.*m.z*m.xy,2.*m.z*m.z-1.); }
// which place of the nail is at q? x: across (-1..1), y: along (0..1), z: inside (> 0), w: angle from the viewer. far: the wall behind, seen from its inside
// (a long claw that comes towards the viewer bends back over itself: only the first of the two places counts)
vec4 hit(vec2 q, bool far){ float R=g1.x, l=q.y/g1.y, b=max(0.,l-g2.z); if(2.*g3.w*b*cos(g1.w)*g1.z>.92*R*g1.y) return vec4(0.,0.,-1.,0.); b=g3.w*b*b/R; q+=vec2(b*sin(g1.w),-b*cos(g1.w)*g1.z); float k=q.x/R; if(abs(k)>=1.) return vec4(0.,0.,-1.,0.); float f=asin(k), c=cos(f); if(far){ f=3.14159265-f; c=-c; }
  l=(q.y+.72*R*c*g1.z)/g1.y; float t=f-g1.w; t-=6.2831853*floor(t/6.2831853+.5); float x=t/g2.w, v=(l-g2.x)/(g2.y-g2.x); return vec4(x,v,v<0.||v>1.?-1.:wide(v)-abs(x),f); }
void main(){
  vec2 u=g0.zw, A=vec2(-u.y,u.x); vec3 a=vec3(g1.y*u,g1.z), B=vec3(-g1.z*u,g1.y), S=vec3(A,0.); float al=g3.y;
  for(int i=0;i<caps;i++){ if(capz[i].z==g3.z || capz[i].y>g4.x) continue; vec2 e=cap[i].zw-cap[i].xy, c=at-cap[i].xy; al*=smoothstep(-1.,1.,length(c-e*clamp(dot(c,e)/max(dot(e,e),1e-4),0.,1.))-capz[i].x); }
  vec4 h=hit(p,false); float fw=max(fwidth(h.z),1e-4), in_=clamp(h.z/fw,0.,1.); if(h.z<-.9) in_=0.; bool old=g3.x<0.; float front=(old?-g3.x:g3.x)*1.12+.05*sin(h.x*4.+g3.z*2.1)-.06, wet=smoothstep(front+.004,front-.012,h.y); if(old) wet=1.-wet; in_*=wet;
  vec3 col=vec3(0.); float cover=in_;
  if(in_<1.){                                                       // from below: what sticks out beyond the finger
    vec4 b=hit(p,true); float w=max(fwidth(b.z),1e-4), un=b.z<-.9?0.:clamp(b.z/w,0.,1.)*(old?smoothstep(front-.012,front+.004,b.y):smoothstep(front+.004,front-.012,b.y)), r=g1.x*.965, R1=g1.x, m=p.y<0.?abs(p.x):length(p), body=smoothstep(r+.8,r-.8,m); if(p.y<-r) body=1.;
    if(tone.a>.5 && un>0.){ vec2 z=vec2(R1*.09,0.); vec3 c=(textureLod(s,(at+z.xy)*cam.xy+cam.zw,0.).rgb+textureLod(s,(at-z.xy)*cam.xy+cam.zw,0.).rgb+textureLod(s,(at+z.yx)*cam.xy+cam.zw,0.).rgb+textureLod(s,(at-z.yx)*cam.xy+cam.zw,0.).rgb)*.25, w3=vec3(.3,.6,.1); float far=length(c.rb/(c.r+c.g+c.b+.03)-tone.rb/(tone.r+tone.g+tone.b+.03)), li=abs(log((dot(c,w3)+.05)/(dot(tone.rgb,w3)+.05))); float skin=(1.-smoothstep(.04,.08,far))*(1.-smoothstep(.55,.95,li)); body=max(body*mix(1.,skin,smoothstep(r*.80,r*1.02,m)), skin*smoothstep(r*1.22,r*1.06,m)); }
    un*=1.-body; vec3 c=texture(d,vec2((g3.z+.5+b.x*.46)*.1,b.y)).rgb; c=mix(c,vec3(.93,.80,.74),.32); float hol=abs(sin(b.w-g1.w)); col=c*c*(.20+.17*smoothstep(0.,1.,b.y)+.20*hol*hol)+vec3(.05)*smoothstep(.25,.0,abs(b.x+.35))*smoothstep(1.,.6,b.y); cover=max(in_,un*(1.-in_)); }
  float R=g1.x, len=g2.y-g2.x, gr=length(vec2(dFdx(h.z),dFdy(h.z))), de=min(h.z/max(gr,1e-4)*px/R,(1.-h.y)*len*g1.y/R);       // how far from the edge, in finger radii
  if(in_>0.){
    vec2 q=vec2((g3.z+.5+h.x*.46)*.1,h.y); vec3 c=texture(d,q).rgb, m=texture(d,q+vec2(.5,0.)).rgb; float bend=h.y*len+g2.x-g2.z; float lean=mix(-.30,.34,h.y)+max(0.,bend)*2.*g3.w/R, fa=kind==4?g1.w+h.x*1.4:h.w;
    vec2 sl=vec2(m.b-texture(d,q+vec2(.5016,0.)).b,m.b-texture(d,q+vec2(.5,.0095)).b); vec3 n=normalize(S*sin(fa)+B*cos(fa)+a*lean); n=normalize(n+(S*sl.x+a*sl.y)*1.1);
    float key=clamp(dot(n,normalize(vec3(-.45,-.60,.66))),0.,1.), e=room(mirrored(n)), rim=pow(1.-max(0.,n.z),3.), gloss=1.; c*=c;
    vec3 body=c*(.34+.72*key)+c*sqrt(c)*.25*rim;
    vec2 id=floor(vec2(h.x*g2.w,h.y*len/R)*g4.y/1.3); float z=rnd(id), y=rnd(id+3.7), z2=rnd(id+9.1); vec3 f=normalize(n+(S*(z-.5)+a*(y-.5))*1.25); float ef=room(mirrored(f));
    if(kind==1){                                                    // a mirror: the room of the player, small and bent
      float th=.3*asin(clamp(g1.z,-1.,1.)); vec3 a2=vec3(cos(th)*u,sin(th)), B2=vec3(-sin(th)*u,cos(th)); vec3 r=mirrored(normalize(S*sin(fa)+B2*cos(fa)+a2*(lean*1.15+.02))); vec2 w=(vec2(.5)+r.xy*.42)*scr, g=vec2(.05,.035)*scr.x; vec3 k=vec3(0.); for(int i=0;i<5;i++){ vec2 j=vec2(i==1?1.:i==2?-1.:0.,i==3?1.:i==4?-1.:0.); k+=textureLod(s,(w+g*j)*cam.xy+cam.zw,0.).rgb; } k*=.2; k/=max(.2,dot(k,vec3(.3,.6,.1)));
      body=c*mix(vec3(1.),k,.45)*studio(r)*1.05+vec3(1.)*.14*rim; gloss=.5; }
    else if(kind==2){                                               // fine metal dust that a magnet has pulled into a band. It wanders when the finger turns
      float at0=clamp(-sin(g1.w)*1.7-g1.z*1.3+.12,-1.1,1.1), w=h.x-at0-(h.y-.5)*.42, band=exp(-w*w/.085), far=exp(-w*w/.55); body=c*(.07+.55*far)*(.55+.9*z)+c*band*1.5*(.55+.75*y)+mix(c,vec3(1.),.45)*band*band*.75*step(.45,z2); }
    else if(kind==3){                                               // black glass with a tube of light
      float wave=.80+.20*sin(T*2.6+g3.z*1.3+h.y*3.), run=pow(max(0.,cos(h.y*2.2+sign(h.x)*1.57+T*2.2+g3.z)),12.), t=abs(de-.27); body=vec3(.006,.006,.010)+c*(.16*exp(-t/.20)+1.35*exp(-t*t/.0042))*wave+mix(c,vec3(1.),.75)*exp(-t*t/.0011)*(.95+.5*run)*wave; gloss=.55; }
    else if(kind==4){ body=c*(.26+.80*key)+vec3(1.,.93,.82)*.10*rim; gloss=.42; }
    vec3 metal=c*(.10+.62*e)+c*.95*e*e*.55+vec3(1.,.96,.88)*.42*smoothstep(1.,1.75,e); if(kind!=1) body=mix(body,metal,m.r);
    vec3 dust=c*(.42+.55*ef)+mix(c,vec3(1.),.5)*1.35*smoothstep(1.02,1.5,ef)*step(.35,z2); if(kind!=2) body=mix(body,dust,step(1.-m.g,z2*.985+.01));
    float coat=.045+.75*rim, sh1=smoothstep(.62,1.62,e); body+=vec3(1.,.985,.96)*(.86*sh1*sh1+.10*sh1+coat*e*.55)*(1.-.75*(kind==1?.35:m.r))*gloss;
    body*=mix(.50,1.,smoothstep(0.,.10,de+smoothstep(.10,.30,h.y)*.06)); body+=vec3(.10)*smoothstep(.035,0.,abs(de-.03))*smoothstep(.45,.9,h.y)*step(float(kind),2.5);
    body+=vec3(1.)*.35*smoothstep(.05,0.,abs(h.y-front+.03))*step(g3.x,.985)*step(0.,g3.x);
    col=mix(col,body,in_/max(cover,1e-4)); }
  col=sqrt(max(col,vec3(0.)))*lamp; vec2 sd=vec2(.9,1.5)*1.1; vec4 k=hit(p-vec2(dot(sd,A),dot(sd,u)),false); float sh=k.z<-.9?0.:smoothstep(-.04,.26,k.z)*wet*.34*(1.-cover); if(p.y>g1.x*.8) sh=0.;
  vec3 add=vec3(0.); if(kind==3){ vec3 c=texture(d,vec2((g3.z+.5)*.1,.5)).rgb; vec2 e=vec2(p.x/(R*1.55),(p.y-(g2.x+g2.y)*.5*g1.y)/(len*.5*g1.y+R*.75)); float g=pow(max(0.,1.-dot(e,e)),2.); add=c*c*g*(.80+.20*sin(T*2.6+g3.z*1.3))*(.16+1.15*textureLod(s,at*cam.xy+cam.zw,0.).rgb)*.95*(old?1.+g3.x:g3.x)*(1.-cover); }
  if(fine) for(int i=0;i<3;i++){
    float ph=T*.8+float(i)*.37+g3.z*.23, k=floor(ph), t=sin(3.14159*(ph-k)); vec2 c=vec2(rnd(vec2(k,float(i)+g3.z*7.))*1.4-.7,.12+.76*rnd(vec2(k+5.,float(i)+g3.z*3.))); vec3 m=texture(d,vec2((g3.z+.5+c.x*.46)*.1+.5,c.y)).rgb; float w=t*t*max(smoothstep(.25,.7,m.g),smoothstep(.78,.92,m.b)*step(m.r,.5)); if(kind==2||w<.02||(old?c.y<front:c.y>front)) continue;
    float f=g1.w+c.x*g2.w; vec2 e=abs(p-vec2(R*sin(f),(g2.x+c.y*len)*g1.y-.72*R*cos(f)*g1.z)), z=vec2(.045,.42*w)*R; if(cos(f)<.25) continue;
    add+=vec3(1.,.97,.88)*w*min(1.6,exp(-e.x/z.x-e.y/z.y)+exp(-e.y/z.x-e.x/z.y)+.55*exp(-dot(e,e)/(R*R*.012)))*(kind==0?1.:.7); }
  float t=(cover+sh)*al; o=vec4((min(col,vec3(1.))*cover+add)*al,t); }`;
let prog = null, vao = null, live = null; const mem = new Float32Array(10 * WORDS), capA = new Float32Array(CAPS * 4), capB = new Float32Array(CAPS * 3);
function gpu() {
  const gl = stage.gl; prog ||= program(VS, FS); if (vao) return; vao = gl.createVertexArray(); gl.bindVertexArray(vao); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  live = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferData(gl.ARRAY_BUFFER, mem.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, WORDS * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 2, gl.FLOAT, false, WORDS * 4, 64); gl.vertexAttribDivisor(5, 1); gl.bindVertexArray(null);
}

/* ---------- how every fingertip lies in space ---------- */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, x, b, y) => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
export const FING = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20], [1, 2, 3, 4]], TURN = [0.08, 0, -0.07, -0.19];       // the outer fingers are turned away from the middle one a little
const REST = unit([0.8, 0.55, -0.25]), E1 = unit([0.55, -0.8, 0]), E2 = [0.205, 0.141, 0.969];                                        // the thumb of an open hand in the frame of the palm (thumb side, fingers, back), and two ways its nail can look
const OFF = 0.21;                                              // seen from its back, the tracker takes a hand to be turned to the little finger's side by 12 degrees more than it is (measured on 100 photographs of real hands, tools/photofilm.js): everything on the fingers would sit beside the middle
/** How the palm lies in space: h from the little finger to the first one, al along the fingers, back out of its back; s: 1 a right hand; W: its points; seen: 1 the back is seen, -1 the inside. A drawn hand is known exactly. */
export function palmOf(hand) {
  const s = hand.right ? 1 : -1, mx = view.facing === "user" ? -1 : 1, W = hand.world || fit.pts.map((q) => [mx * q[0], q[1], 0]);                                      // without depth the hand is taken as flat
  let h = unit(sub(W[5], W[17])); const l0 = unit(sub(W[9], W[0])), al = unit(mix(l0, 1, h, -dot(l0, h))); let back = cross(h, al).map((v) => v * -s); const a = hand.drawn || !hand.world ? 0 : OFF * ease(-0.2, 0.6, -back[2]);
  if (a) [h, back] = [mix(h, Math.cos(a), back, -Math.sin(a)), mix(back, Math.cos(a), h, Math.sin(a))]; return { s, mx, W, h, al, back, seen: -back[2] };
}
/** The way out of the nail: for a finger straight from the row of knuckles. The thumb takes its nail along when it swings over the palm, and turns it a little. */
export function nailOf(f, ax, h, al, back, s) {
  if (f < 4) { const n = unit(cross(h, ax)).map((v) => v * -s), side = unit(mix(h, 1, ax, -dot(h, ax))); return mix(n, Math.cos(TURN[f]), side, Math.sin(TURN[f])); }
  const a = [dot(ax, h), dot(ax, al), dot(ax, back)], b = 0.7 - 0.8 * ease(0.55, -0.45, a[0]), n0 = mix(E1, Math.cos(b), E2, Math.sin(b)), q = dot(a, n0) / Math.max(0.15, 1 + dot(REST, a)), n = unit([0, 1, 2].map((i) => n0[i] - q * (REST[i] + a[i])));
  return unit([0, 1, 2].map((i) => h[i] * n[0] + al[i] * n[1] + back[i] * n[2]));
}
const tips = Array.from({ length: 5 }, () => ({ c: 1, s: 0, p: 0, a: 1, on: false, shown: true })); let step = 0.016, first = true; let T = null, clock = 0;
const beside = FING.map(() => [0, 0]);                        // how far the middle of the finger lies beside the tracker's last two points. Next to nothing, but a lot on the thumb
export function openNails(template) {
  T = template; tips.forEach((t) => (t.on = false));
  FING.forEach(([, , c, d], f) => { const at = T.scans[f].map(([a, b, t, l, r]) => ({ u: a === c ? t : t - 1, o: (r - l) / 2 })), near = (u) => at.reduce((q, z) => (Math.abs(z.u - u) < Math.abs(q.u - u) ? z : q)).o; beside[f][0] = near(0); beside[f][1] = (at[8].o + at[9].o) / 2; });
}
/** The point i of a finger moved into the middle of it. */
const middle = (P, p, q, i, off) => { const l = Math.hypot(P[q][0] - P[p][0], P[q][1] - P[p][1]) || 1; return [P[i][0] - (fit.m * (P[q][1] - P[p][1]) * off) / l, P[i][1] + (fit.m * (P[q][0] - P[p][0]) * off) / l]; };
/** Fills one row per nail. look = one of LOOKS, grow(f) = how much of nail f is painted. */
function fill(hand, look, grow, alpha, from = 0) {
  const P = fit.pts, { s, mx, W, h, al, back, seen } = palmOf(hand); let n = from;
  for (let f = 0; f < 5; f++) {
    const [g, b, c, d] = FING[f], ax = unit(sub(W[d], W[c])), no = nailOf(f, ax, h, al, back, s), sp = -ax[2], t = tips[f], fold = f < 4 && seen < -0.2 ? ease(0.45, -0.05, fit.face[3 + f * 3]) : 0;      // fold: a finger that is folded over the palm
    const w1 = fit.wide[f] * fit.k, [ex, ey] = middle(P, c, d, d, beside[f][1] * w1), [jx, jy] = middle(P, b, d, c, beside[f][0] * w1), px = jx + (P[b][0] - jx) * fold, py = jy + (P[b][1] - jy) * fold, l = Math.hypot(ex - px, ey - py) || 1, ux = (ex - px) / l, uy = (ey - py) / l;
    // the same in the frame of the screen, turned so that it points where the finger is seen to point
    const wx = mx * ax[0], wy = ax[1], wl = Math.hypot(wx, wy) || 1, co = (wx * ux + wy * uy) / wl, si = (wx * uy - wy * ux) / wl, nx = mx * no[0] * co - no[1] * si, ny = mx * no[0] * si + no[1] * co, nz = -no[2], cp = Math.sqrt(Math.max(0.0025, 1 - sp * sp));
    const A = -uy * nx + ux * ny, B = -sp * (ux * nx + uy * ny) + cp * nz, m = Math.hypot(A, B) || 1, k = !t.on ? 1 : first ? 0.35 : 0;
    // the tracker sees flat fingers bent and turned by up to 40 degrees. So a finger that looks as long as it is doesn't lean, and small turns don't count
    const Q = T.p, len = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) / Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) / fit.k, most = Math.acos(Math.min(1, len(b, d) * 0.97, (len(c, d) / fit.wide[f]) * 0.95)) + 0.1, lean = Math.sign(sp) * Math.min(Math.abs(Math.asin(clamp(sp, -1, 1))) * (0.75 + 0.25 * fold), most + 1.3 * fold);
    let r0 = Math.atan2(A / m, B / m); if (f < 4) { const z = Math.abs(r0) > 1.571 ? Math.sign(r0) * Math.PI : 0, e = r0 - z; r0 = z + e * ease(0.2, 1.05, Math.abs(e)); }
    t.c += (Math.cos(r0) - t.c) * k; t.s += (Math.sin(r0) - t.s) * k; t.p += (Math.sin(lean) - t.p) * k;
    const cosP = Math.sqrt(1 - t.p * t.p), rho = Math.atan2(t.s, t.c), rows = T.scans[f], hw = (rows[8][3] + rows[8][4] + rows[9][3] + rows[9][4]) / 4, w = (fit.wide[f] * (1 - fold) + 1.03 * fold) * fit.k, r = hw * w, R = r * 1.035, e = (T.tips[f] * w - r * 0.9) * (1 - fold * (1 - 0.5 * cosP));
    if (!t.fine || R * stage.S / t.fine > 1.35 || R * stage.S / t.fine < 0.74) t.fine = R * stage.S;      // the grid of the glitter only changes when the nail gets much bigger or smaller, or it would flicker
    // a nail is there or it isn't, it never stays half there: a finger that points at the viewer or hides in a fist shows none
    const good = ease(0.6, 0.76, cosP) * (1 - fold * (1 - ease(0.25, 0.5, len(g, b)) * ease(0.4, 0.6, cosP))) * (Math.cos(rho) < 0.15 && seen > 0 ? 1 - ease(-0.05, 0.3, seen) : 1); if (good > 0.6) t.shown = true; else if (good < 0.35 || !t.on) t.shown = false;
    t.a += (t.shown - t.a) * (!t.on ? 1 : first ? 1 - Math.exp(-step / 0.06) : 0); t.on = true; const a = alpha * t.a; if (a < 0.01) continue;
    mem.set([ex + ux * e, ey + uy * e, ux, uy, R, cosP, t.p, rho, -0.66 * r, 0.86 * r + look.long * r, 0.9 * r, 0.9, grow(f), a, f, look.bend ?? 0.05, W[d][2], t.fine], n * WORDS); n++;
  }
  // the thumb covers the nails behind it
  covers = 0; if (seen < 0.1) for (const [i, j] of [[3, 4], [2, 3]]) { capA.set([P[i][0], P[i][1], P[j][0], P[j][1]], covers * 4); capB.set([20 * fit.k * fit.wide[4], (W[i][2] + W[j][2]) / 2 + 0.004, 4], covers * 3); covers++; }
  return n;
}
let covers = 0;
let list = [], pair = [];                                   // looks that are on: the last one is painted over the one before
/** The looks for these numbers, loaded. */
export async function loadLook(i) { const art = await loadDesign(LOOKS[i].id); gpu(); await openEdge(); openTips(); tryOut(prog, { strip: true }); return { ...LOOKS[i], art }; }        // the program is made here and not in the first picture with a hand
export function putOn(look) { if (list.length > 1) dropDesign(list[0].look.art); list = [...list.slice(-1), { look, t: 0 }]; }
export function ageNails(dt) { step = dt; for (const q of list) q.t += dt; if (list.length > 1 && list[1].t > 1.5) { dropDesign(list[0].look.art); list = list.slice(1); } }
export function closeNails() { for (const q of list) dropDesign(q.look.art); list = []; if (vao) { const gl = stage.gl; gl.deleteVertexArray(vao); gl.deleteBuffer(live); vao = null; } }
export function paintNails(hand) {
  if (!list.length || hand.a < 0.01) return; const clean = hand.drawn ? null : cleanHand(), w = pic.white, c = cameraPicture() || { t: w.t, sx: 0, sy: 0, ox: (w.u0 + w.u1) / 2, oy: (w.v0 + w.v1) / 2 }; gpu(); const gl = stage.gl, u = prog.u, tone = fit.tone, l = Math.min(1.06, 0.16 + 0.84 * fit.lamp); clock += 0.016; first = true;
  const top = list[list.length - 1], long = (q) => 1.52 + q.look.long, grown = (f) => (top.only == null ? ease(0, 1, (top.t - 0.13 * [1, 2, 3, 4, 0][f]) / 0.55) : f === top.only ? 1 : 0);
  for (const q of list) {
    const n = fill(hand, q.look, q === top ? grown : (f) => { const g = grown(f); return -Math.min(1, g * (long(top) / long(q)) * (1 - ease(0.6, 0.94, g)) + ease(0.6, 0.94, g)) || -0.0001; }, hand.a); first = false; if (!n || !q.look.art?.t) continue; const near = clean && findTips(Array.from({ length: n }, (_, i) => [...mem.subarray(i * WORDS, i * WORDS + 5)]), clean);
    gl.useProgram(prog.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mem, 0, n * WORDS); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.look.art.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, near || w.t); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.d, 0); gl.uniform1i(u.s, 1); gl.uniform1i(u.edge, 2); gl.uniform1f(u.snap, near ? 1 : 0);
    viewUniform(u.view); gl.uniform4f(u.cam, c.sx, c.sy, c.ox, c.oy); gl.uniform4f(u.form, ...q.look.form); gl.uniform1f(u.rim, q.look.kind === 3 ? 22 * fit.k : 5); gl.uniform1f(u.T, clock); gl.uniform1i(u.fine, quality.level > 0 ? 1 : 0); gl.uniform2f(u.scr, stage.W, stage.H); gl.uniform1f(u.px, 1 / Math.max(1, stage.S) * 1.15); gl.uniform1i(u.kind, q.look.kind); gl.uniform3f(u.lamp, l, l * 0.988, l * 0.965); gl.uniform1i(u.caps, covers); if (covers) { gl.uniform4fv(u.cap, capA); gl.uniform3fv(u.capz, capB); }
    if (tone && quality.level > 0) gl.uniform4f(u.tone, tone[0], tone[1], tone[2], 1); else gl.uniform4f(u.tone, 0, 0, 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  gl.bindVertexArray(null); forget();
}
/** On a drawn hand, seen from the back: its points, its points in space, px per unit of the template. */
export function nailsOn(h, a = 1, paint = paintNails) { h.pts.forEach((p, i) => { fit.pts[i][0] = p[0]; fit.pts[i][1] = p[1]; }); fit.k = h.k; fit.m = -1; fit.wide.fill(1); fit.face.fill(-1); fit.lamp = 1; fit.tone = null; const same = view.facing !== "user"; paint({ a, drawn: true, right: same, world: same ? h.world : h.world.map(([x, y, z]) => [-x, y, z]) }); }
/** For tools: where the nails were put last, as fill() has written it. */
export const nailRows = (n = 5) => Array.from({ length: n }, (_, i) => [...mem.slice(i * WORDS, (i + 1) * WORDS)]);
/** For the picture on the home screen: another look on every finger. */
export const mixedOn = (h, looks) => nailsOn(h, 1, (hand) => { looks.forEach((look, f) => { list = [{ look, t: 9, only: f }]; paintNails(hand); }); list = []; });
export const nailTime = (t) => { for (const q of list.slice(-1)) q.t = t; };      // for the tests
export const nails = () => ({ n: list.length, id: list[list.length - 1]?.look.id || "", tips: tips.map((t) => [+(Math.atan2(t.s, t.c) * 57.3).toFixed(0), +(Math.asin(clamp(t.p, -1, 1)) * 57.3).toFixed(0)]) });

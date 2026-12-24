// The player's own hand, cut out of the camera picture, for games that show a painted world instead of the room.
// A fast hand is never where it was last seen, so cutting it out of the newest picture brings pieces of the wall along.
// Here the picture that the tracker looked at is kept, and the hand is cut out of exactly that one. Then it is moved to
// where the hand is now, so it glides on every drawn frame, however seldom the tracker answers.
//
// The cutting: inside the bones it is hand, far from them it is wall. The colours of both are spread over the edge
// between them, and every point there is as much hand as its colour is on the way from the wall to the hand.
// While the hand moves about, the wall behind it is seen piece by piece. It is remembered ("wall"), so the colour behind an
// edge is mostly known and not guessed. A phone that moves makes the old pieces wrong; that is noticed and they are forgotten.
// Now and then the tracker is wrong about a fast hand. Then the bones lie on the wall and don't have the colour of skin;
// the graphics chip sees that by itself and shows the picture before.
import { hand, video, light, sentFrame } from "../core.js";
import { stage, program, HEAD, FULL, flush, forget, warm, viewUniform, surface, dropSurface, into, cameraTexture, cameraMap } from "./gl.js";
import { ptr, BONES, skinTone } from "./pointer.js";
import { quality } from "./quality.js";

const N = 21, PALM = [0, 5, 9, 13, 17], WIDE = 0.105, SIZE = 112, SHOWN = 3;
let shots = [], known = [], off = null, P = null, vao = null, wall = null;
/** The hand as it is drawn: the points, and how sure it is that there is one (0 = no hand in the picture). off: this phone is too weak for it, a game shows a drawn hand instead. */
export const own = { on: false, pts: Array.from({ length: N }, () => [0, 0]), a: 0, off: false };
let hard = 0, lamp = 1;                                                   // lamp: a hand in a dim room is shown as bright as the painted world

function newShot() {
  const gl = stage.gl, s = { t: cameraTexture(), w: 0, h: 0, at: 0, p: Array.from({ length: N }, () => [0, 0]), flat: new Float32Array(N * 2), wait: false, raw: true, box: [0, 0, 1, 1], cam: [0, 0, 0, 0], arm: [0, 0, 0, 0], turn: [1, 0, 0, 0], mid: [0, 0], D: surface(SIZE, SIZE), F: surface(SIZE, SIZE), B: surface(SIZE, SIZE) };
  for (const q of [s.F, s.B]) { gl.bindTexture(gl.TEXTURE_2D, q.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); } shots.push(s); return s;
}
/** Keeps the picture that goes to the tracker now. */
function keep(t) {
  if (own.off || !video.videoWidth || video.readyState < 2) return null; const free = shots.filter((q) => !known.includes(q)).sort((a, b) => a.at - b.at); let s = free.find((q) => !q.wait) || (shots.length > SHOWN + 1 ? free[0] : null); if (!s) s = newShot();
  const gl = stage.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); s.w = video.videoWidth; s.h = video.videoHeight; s.at = t; s.wait = true; } catch { s.wait = false; s.w = 0; } forget(); return s;
}
function sighting(type) {
  if (type === "lost") { for (const q of shots) q.wait = false; known = []; return; } if (type !== "frame") return;
  let s = shots.find((q) => q.wait && Math.abs(q.at - hand.detT) < 1.5); if (!s) s = keep(hand.detT); if (!s || !s.w) return;                // the scripted hand of the tests sends no pictures
  for (const q of shots) if (q.at <= s.at) q.wait = false; for (let i = 0; i < N; i++) { s.flat[i * 2] = s.p[i][0] = hand.raw[i][0]; s.flat[i * 2 + 1] = s.p[i][1] = hand.raw[i][1]; } s.raw = true; known = [s, ...known.filter((q) => q !== s)].slice(0, SHOWN);
}
export function openOwn() { closeOwn(); P = programs(); vao = stage.gl.createVertexArray(); warm(rehearse); sentFrame.add(keep); off = hand.on(sighting); own.on = false; own.a = 0; }
/** A hand far beside the screen, from a black picture. */
function rehearse() {
  const gl = stage.gl, s = newShot(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(4)); s.w = s.h = 1; s.p.forEach((q, i) => { q[0] = -900 + (i % 4) * 9; q[1] = -900 + i * 4; });
  known = [s]; own.on = true; own.a = 1; drawOwn(); own.on = false; own.a = 0; known = []; s.w = 0; wall?.forEach(dropSurface); wall = null;
}
export function closeOwn() {
  sentFrame.delete(keep); off?.(); off = null; known = []; own.on = false; const gl = stage.gl; if (wall) { wall.forEach(dropSurface); wall = null; } for (const s of shots) { gl.deleteTexture(s.t); dropSurface(s.D); dropSurface(s.F); dropSurface(s.B); } shots = []; if (vao) gl.deleteVertexArray(vao); vao = null; if (P) for (const k in P) gl.deleteProgram(P[k].p); P = null;
}
// the shade of a colour without its brightness: skin in the shadow is still skin
const HUE = `vec2 hue(vec3 c){ return c.rb/(dot(c,vec3(.3,.6,.1))+.04); } float limit(vec3 c){ return .012/(dot(c,vec3(.3,.6,.1))+.05); }`;
function programs() {
  return {
    // how far a point is from the nearest bone, 1 = where the skin should end; nearer is lighter
    far: program(HEAD + `uniform vec4 a, box; uniform vec2 r; out vec2 q; void main(){ vec2 d=a.zw-a.xy; float L=max(length(d),.001); d/=L; vec2 m=vec2(-d.y,d.x); float R=max(r.x,r.y)*3.; vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); q=mix(a.xy-d*R,a.zw+d*R,k.x)+m*R*(k.y*2.-1.); gl_Position=vec4((q-box.xy)/box.zw*2.-1.,0.,1.); }`,
      HEAD + `in vec2 q; uniform vec4 a; uniform vec2 r; out vec4 o; void main(){ vec2 p=q-a.xy, d=a.zw-a.xy; float h=clamp(dot(p,d)/max(dot(d,d),.001),0.,1.); o=vec4(1.-clamp(length(p-d*h)/mix(r.x,r.y,h)/3.,0.,1.)); }`),
    // the colours of the hand (side 0), or of what is around it (side 1)
    side: program(FULL, HEAD + HUE + `in vec2 uv; uniform sampler2D s, d; uniform vec4 box, cam, tone; uniform float side; out vec4 o; void main(){ float f=3.*(1.-texture(d,uv).r); vec2 t=(box.xy+uv*box.zw)*cam.xy+cam.zw, g=abs(box.zw*cam.xy)*${(0.3 / SIZE).toFixed(6)};
      vec3 c=(texture(s,t+g).rgb+texture(s,t-g).rgb+texture(s,t+vec2(g.x,-g.y)).rgb+texture(s,t+vec2(-g.x,g.y)).rgb)*.25; float w=side<.5?(1.-smoothstep(.38,.56,f))*mix(1.,.04+.96*(1.-smoothstep(.16,.32,distance(hue(c),hue(tone.rgb))-limit(c))),tone.a):smoothstep(1.75,2.05,f);
      if(any(lessThan(t,vec2(0.)))||any(greaterThan(t,vec2(1.)))) w=0.; o=vec4(c*w,w); }`),
    // what is behind the hand: the new picture wherever the hand isn't, the old one where it is. trust: does the old one still fit?
    wall: program(HEAD + `out vec2 uv; flat out float trust; uniform sampler2D s, old; uniform vec4 box, cam; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0.,1.); float n=0., e=0.;
      for(int i=0;i<70;i++){ vec2 t=(vec2(float(i%7),float(i/7))+.5)/vec2(7.,10.), b=((t-cam.zw)/cam.xy-box.xy)/box.zw; if(all(greaterThan(b,vec2(0.)))&&all(lessThan(b,vec2(1.)))) continue; vec4 w=textureLod(old,t,0.); if(w.a<.5) continue;
        vec2 g=vec2(.004,.0025); vec3 c=(textureLod(s,t+g,0.).rgb+textureLod(s,t-g,0.).rgb+textureLod(s,t+vec2(g.x,-g.y),0.).rgb+textureLod(s,t+vec2(-g.x,g.y),0.).rgb)*.25; n+=1.; e+=distance(w.rgb,c); } trust=n<6. ? 0. : 1.-smoothstep(.05,.13,e/n); }`,
      HEAD + HUE + `in vec2 uv; flat in float trust; uniform sampler2D s, d, old; uniform vec4 box, cam, tone; out vec4 o; void main(){ vec2 g=vec2(.0021,.0012); vec3 c=(texture(s,uv+g).rgb+texture(s,uv-g).rgb+texture(s,uv+vec2(g.x,-g.y)).rgb+texture(s,uv+vec2(-g.x,g.y)).rgb)*.25; vec4 was=texture(old,uv);
      vec2 b=((uv-cam.zw)/cam.xy-box.xy)/box.zw; bool near=all(greaterThan(b,vec2(0.)))&&all(lessThan(b,vec2(1.))); float w=near ? smoothstep(1.75,2.15,3.*(1.-texture(d,b).r)) : 1.; if(near&&tone.a>.5) w*=1.-.8*(1.-smoothstep(.1,.2,distance(hue(c),hue(tone.rgb))-limit(c)))*smoothstep(.02,.25,texture(d,b).r);   // skin beside the hand may be the hand itself
      was.a*=trust*.985; o=vec4(mix(was.rgb,c,max(w,1.-smoothstep(.02,.1,was.a))),mix(was.a,1.,w)); }`),
    hand: program(HEAD + HUE + `uniform vec4 view, box, turn, tone; uniform vec2 at, p[${N * SHOWN}]; uniform vec4 map[${SHOWN}]; uniform sampler2D s0, s1, s2; uniform int me, many; out vec2 q; out vec2 uv;
      float skin(int k, vec2 a){ vec2 t=a*map[k].xy+map[k].zw; if(any(lessThan(t,vec2(.01)))||any(greaterThan(t,vec2(.99)))) return 1.; vec3 c=k==0?textureLod(s0,t,0.).rgb:k==1?textureLod(s1,t,0.).rgb:textureLod(s2,t,0.).rgb; return 1.-smoothstep(.2,.32,distance(hue(c),hue(tone.rgb))-limit(c)); }
      bool good(int k){ if(tone.a<.5) return true; int b=k*${N}; for(int f=0;f<5;f++){ int i=b+1+f*4; if(skin(k,mix(p[i],p[i+1],.6))+skin(k,mix(p[i+1],p[i+2],.5))+skin(k,mix(p[i+2],p[i+3],.4))<1.4) return false; } return skin(k,mix(p[b],p[b+9],.5))+skin(k,mix(p[b],p[b+17],.6))+skin(k,mix(p[b],p[b+5],.6))>1.4; }
      void main(){ int first=0; for(int k=0;k<${SHOWN};k++){ if(k>=many) break; if(good(k)){ first=k; break; } } uv=vec2(gl_VertexID&1,gl_VertexID>>1); q=box.xy+uv*box.zw; vec2 v=q-at; gl_Position=first==me?vec4((vec2(v.x*turn.x-v.y*turn.y,v.x*turn.y+v.y*turn.x)+turn.zw)*view.xy+view.zw,0.,1.):vec4(2.,2.,0.,1.); }`,
      HEAD + HUE + `in vec2 q; in vec2 uv; uniform sampler2D s, d, f, b, wall; uniform vec4 cam, box, arm, grip, bone[14]; uniform vec3 tint; uniform float al, fat; uniform int some; out vec4 o;
      vec3 pull(sampler2D t){ vec4 r=vec4(0.); for(int i=0;i<5;i++){ vec4 c=textureLod(t,uv,1.+1.25*float(i)); float w=(1.-r.a)*clamp(c.a*3.,0.,1.); if(c.a>.004) r+=vec4(c.rgb/c.a,1.)*w; } return r.rgb/max(r.a,.01); }
      vec3 see(vec3 c){ float y=dot(c,vec3(.3,.6,.1)); return vec3(y*.8,(c.r-y)*2.1,(c.b-y)*1.7); }
      void main(){ float f0=3.*(1.-texture(d,uv).r); if(f0>2.1) discard; float only=1.; if(some>0){ float m=1e6; for(int i=0;i<14;i++){ if(i>=some) break; vec2 e=q-bone[i].xy, g=bone[i].zw-bone[i].xy; m=min(m,length(e-g*clamp(dot(e,g)/max(dot(g,g),.001),0.,1.))); } only=(1.-smoothstep(1.25,1.6,m/grip.w))*(1.-smoothstep(.75,1.,distance(q,grip.xy)/grip.z)); if(only<=0.) discard; } vec2 z=q*cam.xy+cam.zw, g=2.2*abs(cam.xy); vec3 c=texture(s,z).rgb, m=(c+texture(s,z+g).rgb+texture(s,z-g).rgb+texture(s,z+vec2(g.x,-g.y)).rgb+texture(s,z+vec2(-g.x,g.y)).rgb)*.2, F=pull(f), B=pull(b); vec4 W=texture(wall,z); B=mix(B,W.rgb,W.a); vec3 v=see(F)-see(B); float n=dot(v,v), t=clamp(dot(see(c)-see(B),v)/max(n,.0005),0.,1.), away=smoothstep(.8,1.1,f0);
        float sure=smoothstep(mix(.07,.035,W.a),mix(.17,.095,W.a),sqrt(n)), shape=1.-smoothstep(.92,1.14,f0), a=mix(shape,smoothstep(mix(.2,.36,away),mix(.78,.9,away),t),sure);
        vec2 h=hue(m)-hue(F); float dark=smoothstep(.75,.35,dot(m,vec3(.3,.6,.1))/(dot(F,vec3(.3,.6,.1))+.02)); if(h.x>0.) h.x*=1.-.6*dark; if(h.y<0.) h.y*=1.-.45*dark;      // the folds between fingers are darker and redder
        a*=1.-smoothstep(.1,.2,length(h)-limit(m))*away;                 // neither hand nor wall: something else in the room
        vec3 sb=see(B); float round_=0., deep=0.; for(int i=0;i<6;i++){ float k=1.0472*float(i)+.4; vec2 e=vec2(cos(k),sin(k))*fat; round_+=smoothstep(.25,.6,dot(see(texture(s,z+e*cam.xy).rgb)-sb,v)/max(n,.0005)); deep+=smoothstep(.60,.72,texture(d,uv+e*1.8/box.zw).r); } round_/=6.; deep/=6.;      // how much of what lies around it has the colour of the hand, or should be hand
        float gone=W.a*smoothstep(.045,.11,sqrt(n))*(1.-smoothstep(.15,.4,dot(see(m)-sb,v)/max(n,.0005)))*(1.-smoothstep(.72,.9,round_))*(1.-smoothstep(.7,.88,deep));     // surely the wall, even if a bone should be there
        a=max(a,sure*smoothstep(.72,.95,round_)*(1.-smoothstep(.85,1.15,f0)));                                                          // a hole in the middle of the hand is a fold or a shadow
        a=max(a,(1.-smoothstep(.22,.5,f0))*(1.-gone)); a*=1.-smoothstep(1.4,1.85,f0);
        a*=1.-smoothstep(.3,1.35,dot(q-arm.xy,arm.zw)); vec3 e=clamp(c*a-(a-a*a)*B,0.,1.); o=vec4(min(e*tint,vec3(a)),a)*al*only; }`),
  };
}
const NONE = [0, 0, 0, 0], tone4 = () => { const t = skinTone(); return t ? [t[0], t[1], t[2], 1] : NONE; };
/** Remembers the wall in a new picture. */
function learn(s) {
  const gl = stage.gl, u = P.wall.u; wall ||= [surface(120, 200), surface(120, 200)]; gl.useProgram(P.wall.p); into(wall[1]); [["s", s.t], ["d", s.D.t], ["old", wall[0].t]].forEach(([k, t], i) => { gl.uniform1i(u[k], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  gl.uniform4f(u.box, ...s.box); gl.uniform4f(u.cam, ...s.cam); gl.uniform4f(u.tone, ...tone4()); gl.drawArrays(gl.TRIANGLES, 0, 3); wall.reverse(); gl.activeTexture(gl.TEXTURE0);
}
/** Works out hand and wall for a new picture. */
function look(s) {
  const gl = stage.gl, p = s.p, size = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]) || 1, w = Math.max(WIDE * size, 5), ax = p[0][0] - (p[5][0] + p[17][0]) / 2, ay = p[0][1] - (p[5][1] + p[17][1]) / 2, al = Math.hypot(ax, ay) || 1, end = [p[0][0] + (ax / al) * size * 1.35, p[0][1] + (ay / al) * size * 1.35]; let [x0, y0] = end, [x1, y1] = end;
  for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } const m = w * 3.2; s.fat = w * 0.75; s.box = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m]; s.arm = [p[0][0], p[0][1], ax / al / size, ay / al / size]; const map = cameraMap(s.w, s.h); s.cam = [map.sx, map.sy, map.ox, map.oy];
  flush(); gl.useProgram(P.far.p); into(s.D, true); gl.bindVertexArray(vao); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform4f(P.far.u.box, ...s.box);
  const seg = (a, b, r0, r1) => { gl.uniform4f(P.far.u.a, a[0], a[1], b[0], b[1]); gl.uniform2f(P.far.u.r, r0 * w, r1 * w); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  for (const [a, b] of BONES) { const flat = (a === 0 && b !== 1) || (a >= 5 && b >= 9 && b - a === 4); seg(p[a], p[b], flat ? 2.2 : a === 0 ? 2 : a < 3 ? 1.35 : 1.1, flat ? 2 : b === 1 ? 1.5 : b % 4 === 0 ? 0.92 : 1.06); }
  seg(p[0], end, 2.3, 2.2); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  const u = P.side.u; gl.useProgram(P.side.p); gl.uniform1i(u.s, 0); gl.uniform1i(u.d, 1); gl.uniform4f(u.box, ...s.box); gl.uniform4f(u.cam, ...s.cam); gl.uniform4f(u.tone, ...tone4()); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.D.t); gl.activeTexture(gl.TEXTURE0);
  for (const [to, side] of [[s.F, 0], [s.B, 1]]) { into(to); gl.uniform1f(u.side, side); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.generateMipmap(gl.TEXTURE_2D); }
  learn(s); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); into(null); forget(); s.raw = false;
}
/** The shift, turn and size that bring the palm of a picture to where the palm is now. */
function carry(s) {
  const p = s.p, q = ptr.pts; let rx = 0, ry = 0, px = 0, py = 0; for (const i of PALM) { rx += p[i][0] / 5; ry += p[i][1] / 5; px += q[i][0] / 5; py += q[i][1] / 5; } let a = 0, b = 0, n = 0;
  for (const i of PALM) { const x = p[i][0] - rx, y = p[i][1] - ry, u = q[i][0] - px, v = q[i][1] - py; a += x * u + y * v; b += x * v - y * u; n += x * x + y * y; } a /= n || 1; b /= n || 1;
  const k = Math.max(0.86, Math.min(1.16, Math.hypot(a, b) || 1)), w = Math.max(-0.35, Math.min(0.35, Math.atan2(b, a))); s.turn[0] = Math.cos(w) * k; s.turn[1] = Math.sin(w) * k; s.turn[2] = px; s.turn[3] = py; s.mid[0] = rx; s.mid[1] = ry;
}
/** Where the cut-out hand belongs in this frame. Call it once per frame, before anything asks for own.pts. */
export function ownHand(dt) {
  lamp += (Math.max(1, Math.min(1.9, 0.36 / Math.max(0.1, light.level))) - lamp) * Math.min(1, dt * 1.5);
  hard = quality.level === 0 && quality.frame > 28 ? hard + dt : Math.max(0, hard - dt); if (hard > 4 && !own.off) { own.off = true; known = []; }
  own.on = !!(ptr.on && known.length && P); own.a += ((own.on ? 1 : 0) - own.a) * Math.min(1, dt * (own.on ? 14 : 12)); if (!own.on) return own;
  known.forEach(carry); const s = known[0], t = s.turn; for (let i = 0; i < N; i++) { const x = s.p[i][0] - s.mid[0], y = s.p[i][1] - s.mid[1]; own.pts[i][0] = t[2] + x * t[0] - y * t[1]; own.pts[i][1] = t[3] + x * t[1] + y * t[0]; } return own;
}
/** For the tools: the pictures it works with. */
export const ownParts = () => ({ wall, known });
const flat = new Float32Array(N * 2 * SHOWN), maps = new Float32Array(4 * SHOWN);
const FIST = [[5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20], [2, 3], [3, 4]], TIPS = [[6, 7], [7, 8], [2, 3], [3, 4]], around = new Float32Array(14 * 4);
/** Draws it. tint = [r, g, b]: the light of the painted world on the hand, 1 1 1 = as the camera saw it.
 *  held = [x, y, radius]: once more, only the fingers that go in front of the thing that is held there. */
export function drawOwn(tint = [1, 1, 1], a = 1, held = null) {
  a *= own.a; if (!own.on || a < 0.01) return; for (let i = known.length - 1; i >= 0; i--) if (known[i].raw) look(known[i]); flush(); const gl = stage.gl, u = P.hand.u, n = known.length; gl.useProgram(P.hand.p); gl.bindVertexArray(vao); viewUniform(u.view); known.forEach((s, i) => { flat.set(s.flat, i * N * 2); maps.set(s.cam, i * 4); });
  gl.uniform2fv(u.p, flat); gl.uniform4fv(u.map, maps); gl.uniform1i(u.many, n); gl.uniform4f(u.tone, ...tone4()); gl.uniform3f(u.tint, tint[0] * lamp, tint[1] * lamp, tint[2] * lamp); gl.uniform1f(u.al, a); for (let i = 0; i < SHOWN; i++) { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, known[Math.min(i, n - 1)].t); gl.uniform1i(u["s" + i], 4 + i); } ["s", "d", "f", "b"].forEach((k, i) => gl.uniform1i(u[k], i)); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, wall[0].t); gl.uniform1i(u.wall, 7);
  known.forEach((s, me) => {
    [s.t, s.D.t, s.F.t, s.B.t].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u.me, me); gl.uniform4f(u.box, ...s.box); gl.uniform4f(u.turn, ...s.turn); gl.uniform2f(u.at, s.mid[0], s.mid[1]); gl.uniform4f(u.cam, ...s.cam); gl.uniform4f(u.arm, ...s.arm); gl.uniform1i(u.some, 0); gl.uniform1f(u.fat, s.fat);
    if (held) {
      const list = ptr.fist ? FIST : TIPS, t = s.turn, k = Math.hypot(t[0], t[1]), x = held[0] - t[2], y = held[1] - t[3], p = s.p; list.forEach(([i, j], n) => { around[n * 4] = p[i][0]; around[n * 4 + 1] = p[i][1]; around[n * 4 + 2] = p[j][0]; around[n * 4 + 3] = p[j][1]; });
      gl.uniform4fv(u.bone, around); gl.uniform1i(u.some, list.length); gl.uniform4f(u.grip, s.mid[0] + (x * t[0] + y * t[1]) / k / k, s.mid[1] + (y * t[0] - x * t[1]) / k / k, held[2] / k, Math.max(WIDE * Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]), 5));
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }); gl.activeTexture(gl.TEXTURE0); forget();
}

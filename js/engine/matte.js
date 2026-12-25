// The player's hand cut out point by point, for edge.js. That one lays the outline of the hand as well as thick lines can: they don't know the ball of a thumb, a finger that points to the camera, the folds of a fist, a sleeve.
// Here the colours of the very picture that is shown decide: what lies deep inside the lines is hand, what lies far outside is room, and every point between them is compared with the colours that hand and room have at 24 places
// around it. A room has many colours side by side, so the place that fits best counts. The room as it was before the hand came helps too. At last neighbours of the same colour agree, small holes close, and a smooth edge is left.
import { stage, program, HEAD, FULL, surface, dropSurface, into, forget, viewUniform } from "./gl.js";
import { quality } from "./quality.js";
import { PALM, FINGER, THUMB, ARM } from "./outline.js";

const LINES = 32, AROUND = 30, SIZE = [[96, 144], [128, 192], [192, 288], [256, 384], [256, 384]];      // by quality level: how fine the hand is looked at
const FEEL = `const vec3 G=vec3(1.,1.,.7); vec3 feel(vec3 c){ float k=4.4/(c.r+c.g+c.b+.06); return vec3((c.r-c.g)*.707*k,c.b*1.225*k,log(dot(c,vec3(.3,.6,.1))+.06)*.55); }
  const vec3 LOW=vec3(-1.,0.,-1.6), WIDE=vec3(3.,3.2,1.7); `;
let P = null, M = null, broken = false;
export const knobs = { lat: 0.6, thumb: 0.95, tip: 0.9, bent: 0.4, web: 0.9, knuckle: 1, arm: 0.45, out: 1, like: 0.35, there: 50, reach: 70, places: 24, far: 1, fc: 0.015, fz: 0.03, bc: 0.01, bz: 0.03, nail: 0, c: 1, any: 12, most: 4, g: 2, trust: 12, old: 0.01, sure: 0.15, rounds: 2, often: 90, whole: 1, cap: 0.75, hole: 5, sharp: 120, slow: 0.25, lo: 0.32, hi: 0.62 };
function programs() {
  // how deep inside the lines, or how far outside: 1 surely hand, a half on the line, 0 surely room. g: the palm and the arm alone, b: the arm alone
  const lines = program(HEAD + `uniform vec4 a[${LINES}], b[${LINES}]; uniform vec3 r[${LINES}]; uniform sampler2D s; uniform vec4 box; out vec2 e; flat out vec4 w; const float PI=3.14159; vec3 at(int l){ return (texelFetch(s,ivec2(0,l),0).rgb-.5)*32.; }
    void main(){ int l=gl_InstanceID, kind=int(r[l].z+.5), i=(gl_VertexID>>1)%${AROUND}; vec4 L=a[l]; vec3 R=r[l], x=at(l), x0=(kind&2)==2?(x+at(l-1))*.5:x, x1=(kind&4)==4?(x+at(l+1))*.5:x; vec2 d=L.zw-L.xy; float len=max(length(d),.001), k, g, t; d/=len; vec2 n=vec2(-d.y,d.x), c, o; bool tip=b[l].z>0.; float S=b[l].y, up=0.;
      if(i<5){ float h=float(i)/5.; c=mix(L.xy,L.zw,h); o=n; k=mix(R.x,R.y,h); g=h<.5?mix(x0.r,x.r,h*2.):mix(x.r,x1.r,h*2.-1.); t=(h-1.)*len; }
      else if(i<15){ float q=float(i-5)*.1*PI, m=(x1.r+x1.g)*.5; up=sin(q); c=L.zw; o=n*cos(q)+d*up; k=R.y; g=m+(x1.r-x1.g)*.5*cos(q)+((kind&4)==4?0.:x.b-m)*up; t=0.; }
      else if(i<20){ float h=float(i-15)/5.; c=mix(L.zw,L.xy,h); o=-n; k=mix(R.y,R.x,h); g=h<.5?mix(x1.g,x.g,h*2.):mix(x.g,x0.g,h*2.-1.); t=-h*len; }
      else { float q=float(i-20)*.1*PI; c=L.xy; o=-n*cos(q)-d*sin(q); k=R.x; g=(x0.r+x0.g)*.5-(x0.r-x0.g)*.5*cos(q)-(kind==0?x.b:0.)*sin(q); t=-len; }
      if(tip) S=mix(S,b[l].z,up); k=max(k+g,1.); e=vec2(-k,t); if((gl_VertexID&1)==1){ c+=o*(k+S); e=vec2(S,t+(tip?up*(k+S):0.)); } e.y-=R.y+x.b; w=b[l]; gl_Position=vec4((c-box.xy)/box.zw*2.-1.,0.,1.); }`,
    HEAD + `in vec2 e; flat in vec4 w; out vec4 o; void main(){ float v=e.x<0. ? .5-.5*max(-1.,e.x/w.x) : .5-.5*min(1.,e.x/w.y); if(w.z>0.) v=min(v,.5-.5*clamp(e.y/w.z,-1.,1.)); o=vec4(v,w.w>.5?v:0.,w.w>1.5?v:0.,w.z>0.&&w.w<.5?smoothstep(-2.6,-1.7,e.y/w.z)*smoothstep(.0,.3,v):0.); }`);
  // the colours of what is surely hand (f) and of what is surely room (b), small, with everything coarser below them
  const spread = program(FULL, HEAD + FEEL + `in vec2 uv; uniform sampler2D s, t, old; uniform vec4 cam, box; uniform vec3 px, tone; uniform vec2 all; uniform float like, there; layout(location=0) out vec4 f; layout(location=1) out vec4 b; layout(location=2) out vec4 d;
    void main(){ f=b=d=vec4(0.); for(int i=0;i<8;i++){ vec2 u=uv+(vec2(float(i&1),float(i>>1))-vec2(.5,1.5))*vec2(.5,.25)*px.xy, at=box.xy+u*box.zw, q=at*cam.xy+cam.zw; if(q.x<.002||q.x>.998||q.y<.002||q.y>.998) continue; vec3 v=texture(t,u).rgb, I=feel(textureLod(s,q,0.).rgb), z=(I-tone)*G;
        float is=px.z>.5 ? exp(-dot(z,z)/(2.*like*like)) : 1., w=smoothstep(.05,.0,v.r), same=0.; vec4 e=texture(old,at/all); if(e.a>.1){ z=(I-e.rgb/e.a)*G; d+=vec4(min(1.,dot(z,z)),0.,0.,1.)*w; same=exp(-dot(z,z)*there)*smoothstep(.2,.6,e.a); }
        f+=vec4(I,1.)*smoothstep(.80,.97,v.r)*max(is*(1.-same),smoothstep(.8,.97,v.b)); b+=vec4(I,1.)*w; } f*=.125; b*=.125; d*=.125; }`);
  // Every point is compared with the colours of 24 places around it, of what is surely hand (p) and what is surely room (q): the one that fits best counts, because a room has many colours side by side. y: with the room as it was before the hand came
  const match = program(FULL, HEAD + FEEL + `in vec2 uv; uniform sampler2D s, t, f, b, d, old; uniform vec4 cam, box, k, m, y, z; uniform vec3 px; uniform vec2 all; out vec4 o;
    void main(){ vec4 g=texture(t,uv); vec3 I=vec3(0.); for(int i=0;i<4;i++) I+=textureLod(s,(box.xy+(uv+(vec2(float(i&1),float(i>>1))-.5)*.5*px.xy)*box.zw)*cam.xy+cam.zw,0.).rgb*.25; I=feel(I); float u=0.;
      if(g.g>.99) u=1.; else if(g.r>.01){ float p=k.y*2., q=k.y; const vec3 N=vec3(-.2,.3,.25), W=vec3(1.,1.,.5);
        for(int i=0;i<24;i++){ float r=sqrt((float(i)+.5)/k.w); if(r>1.) break; float h=float(i)*2.399963; vec2 at=uv+vec2(cos(h),sin(h))*r*m.x/box.zw; float l=r>.6?1.:0.; vec4 a=textureLod(f,at,l), c=textureLod(b,at,l);
          if(a.a>.05){ vec3 e=I-a.rgb/a.a, n=e-N*clamp(dot(e*W,N*W)/dot(N*W,N*W),0.,1.); p=min(p,min(dot(e.xy,e.xy)/m.z+e.z*e.z/m.w,dot(n.xy,n.xy)/m.z+n.z*n.z/m.w+z.x+(1.-g.a)*9.)+r*r*m.y); }        // n: a nail is paler and brighter than the skin next to it
          if(c.a>.05){ vec3 e=I-c.rgb/c.a; q=min(q,dot(e.xy,e.xy)/z.z+e.z*e.z/z.w+r*r*m.y); } }
        vec4 e=texture(old,(box.xy+uv*box.zw)/all); if(e.a>.1){ float D=0., left=1.; for(int l=0;l<7;l++){ vec4 h=textureLod(d,uv,float(l)); if(h.a>1e-4){ float w=left*min(1.,h.a*3.); D+=w*h.r/h.a; left-=w; } }
          if(left<.98){ float w=exp(-D/(1.-left)*y.x)*smoothstep(.1,.5,e.a); vec3 n=I-e.rgb/e.a; float h=min(k.y,dot(n.xy,n.xy)/y.y+n.z*n.z/(y.y*3.)); q=mix(q,mix(min(q,h),h,y.z),w); } }
        u=1./(1.+exp(-k.x*clamp(q-p,-z.y,z.y)-k.z*(g.r*2.-1.))); u=mix(u,1.,smoothstep(.9,1.,g.g)); u*=smoothstep(.01,.06,g.r); }
      o=vec4((I-LOW)/WIDE,u); }`);
  // A finger has no holes: what lies between its two sides is finger, if it isn't of quite another colour. (A bright nail looks like the bright window behind it.)
  const full = program(HEAD + FEEL + `uniform vec4 a[${LINES}], b[${LINES}], box; uniform vec3 r[${LINES}]; uniform sampler2D s, t; out vec2 uv, w; flat out vec2 n; flat out vec3 F;
    void main(){ int l=gl_InstanceID; vec4 L=a[l]; vec3 x=(texelFetch(s,ivec2(0,l),0).rgb-.5)*32.; vec2 d=L.zw-L.xy; float len=max(length(d),.001); d/=len; n=vec2(-d.y,d.x); float R=max(1.,(r[l].x+r[l].y+x.r+x.g)*.5), up=float(gl_VertexID>>1), h=mix(-.1*len,b[l].z>0.?len+r[l].y*1.7:len*1.1,up); w=vec2(float(gl_VertexID&1)*2.-1.,b[l].z>0.?(h-len)/max(r[l].y+x.b,2.):9.);
      vec2 c=L.xy+d*h+n*(x.r-x.g)*.5; F=textureLod(t,(c-d*h+d*len*.4-box.xy)/box.zw,0.).rgb*WIDE+LOW; uv=(c+n*w.x*R-box.xy)/box.zw; n*=R/box.zw; gl_Position=b[l].w==0.?vec4(uv*2.-1.,0.,1.):vec4(-2.); }`,
    HEAD + FEEL + `in vec2 uv, w; flat in vec2 n; flat in vec3 F; uniform sampler2D t; uniform float cap; out vec4 o; const vec3 N=vec3(-.2,.3,.25), W=vec3(1.,1.,.5); void main(){ float L=0., R=0.; for(int i=0;i<4;i++){ float q=.2+.23*float(i); if(-q<w.x-.08) L=max(L,texture(t,uv+n*(-q-w.x)).a); if(q>w.x+.08) R=max(R,texture(t,uv+n*(q-w.x)).a); }
      vec3 e=texture(t,uv).rgb*WIDE+LOW-F; e-=N*clamp(dot(e*W,N*W)/dot(N*W,N*W),0.,1.); float inside=w.y<8. ? 1.-smoothstep(cap-.15,cap,length(vec2(w.x,max(w.y,0.)))) : 0.; o=vec4(0.,0.,0.,smoothstep(.4,.7,max(min(L,R),max(L,R)*inside))*(1.-smoothstep(.05,.12,dot(e.xy,e.xy)+e.z*e.z*.3))); }`);
  const agree = program(FULL, HEAD + FEEL + `in vec2 uv; uniform sampler2D t, h; uniform vec3 px; uniform float last, hole; out vec4 o; void main(){ vec4 c=texture(t,uv), g=texture(h,uv); if(g.r<.004){ o=vec4(c.rgb,0.); return; } float a=c.a, w=1., n=0., m=0.; for(int i=0;i<12;i++){ float h=float(i)*(i<8?.7854:1.5708)+(i<8?0.:.7854); vec4 q=textureLod(t,uv+vec2(cos(h),sin(h))*(i<8?1.4:3.)*px.xy,0.); vec3 z=(q.rgb-c.rgb)*WIDE*G; float k=exp(-dot(z,z)*px.z)*(i<8?1.:.7); a+=q.a*k; w+=k; if(i<8) n+=step(.5,q.a); else m+=step(.5,q.a); } a/=w; if(last>0.){ if(n<2.5||m<.5) a=min(a,m<.5?.15:n*.12); if(n>5.5) a=max(a,1.-(8.-n)*.12); a=max(a,g.a*last); if(hole>0.&&a<.7){ float all=1.; for(int i=0;i<16;i++){ float z=float(i)*.392699; all=min(all,texture(t,uv+vec2(cos(z),sin(z))*((i&1)==0?1.:.72)*hole*px.xy).a); } a=max(a,smoothstep(.4,.6,all)); } } o=vec4(c.rgb,a); }`);
  // what was there before the hand came
  const keep = program(FULL, HEAD + FEEL + `in vec2 uv; uniform sampler2D s, t; uniform vec4 cam, box; uniform vec2 all; uniform float how; out vec4 o; void main(){ vec2 p=uv*all, q=p*cam.xy+cam.zw, u=(p-box.xy)/box.zw; float v=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1. ? texture(t,u).r : 0.; vec3 I=vec3(0.); for(int i=0;i<4;i++) I+=textureLod(s,q+(vec2(float(i&1),float(i>>1))-.5)*abs(cam.xy)*1.2,0.).rgb*.25; o=vec4(feel(I),how*(1.-smoothstep(.0,.02,v))); }`);
  const cut = program(HEAD + `uniform vec4 view, box; out vec2 uv; void main(){ uv=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((box.xy+uv*box.zw)*view.xy+view.zw,0.,1.); }`, HEAD + `in vec2 uv; uniform sampler2D t; uniform vec2 h; out vec4 o; void main(){ o=vec4(0.,0.,0.,smoothstep(h.x,h.y,texture(t,uv).a)); }`);
  return { lines, spread, match, full, agree, keep, cut };
}
function rooms(w, h) {
  const gl = stage.gl, fw = Math.max(16, w >> 2), fh = Math.max(16, h >> 2), tex = (w, h, levels, small) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (w, h, list) => { const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); list.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no room for the colours of hand and room"); return { f: fb, w, h, vw: 1, vh: 1 }; };
  const near = [0, 1, 2].map(() => tex(fw, fh, Math.min(7, 1 + Math.floor(Math.log2(Math.max(fw, fh)))), gl.LINEAR_MIPMAP_NEAREST)), ow = w, oh = Math.round(ow * 2.2), old = tex(ow, oh, 1, gl.LINEAR), all = { w, h, near, spread: target(fw, fh, near), old: { ...target(ow, oh, [old]), t: old }, a: surface(w, h), one: surface(w, h), two: surface(w, h) }; into(all.old, true); into(null); forget(); return all;
}
function drop() { if (!M) return; const gl = stage.gl; for (const t of [...M.near, M.old.t]) gl.deleteTexture(t); for (const f of [M.spread, M.old]) gl.deleteFramebuffer(f.f); for (const q of [M.a, M.one, M.two]) dropSurface(q); M = null; }
/** Can this phone do it? Builds everything the first time. */
export function openMatte() {
  if (broken || knobs.off) return false; try { const gl = stage.gl; if (!P) { if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no fine colours"); P = programs(); } const [w, h] = SIZE[quality.level]; if (M?.w !== w) { drop(); M = rooms(w, h); } return true; } catch (e) { broken = true; console.warn(e); return false; }
}
const W4 = new Float32Array(LINES * 4), box = new Float32Array(4), FIRST = [0, 0, 0, 1, 1, 1, 0, 0, 0];
const setter = (cam) => (p, ...tex) => { const gl = stage.gl; gl.useProgram(p.p); tex.forEach(([name, q], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); gl.uniform1i(p.u[name], i); }); if (p.u.box) gl.uniform4fv(p.u.box, box); if (p.u.cam) gl.uniform4f(p.u.cam, cam.sx, cam.sy, cam.ox, cam.oy); return p.u; };
/** No hand in this picture: remember the room. */
export function room(t, cam, now = false) { if (!openMatte()) return; if (now) kept = -1e9; const gl = stage.gl; box.set([-9, -9, 1, 1]); gl.bindVertexArray(null); keep(t, cam, 0.7, setter(cam)); into(null); for (const i of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } forget(); }
/** For tools: the pictures this works with, and the place on the screen they belong to. */
export const matteDebug = () => ({ M, box });
let kept = 0, facing = 0;                                  // when the room was last looked at, and by which camera
/** The phone may lie somewhere else by now: nothing is known about the room any more. */
export function forgetRoom() { facing = 0; if (!M) return; M.out = null; into(M.old, true); into(null); }
function keep(t, cam, slow, set) {
  if (facing !== Math.sign(cam.sx)) { forgetRoom(); facing = Math.sign(cam.sx); kept = -1e9; } const gl = stage.gl, dt = stage.t - kept; if (dt >= 0 && dt < knobs.often) return; kept = stage.t;            // ten times a second is enough
  into(M.old); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = set(P.keep, ["s", t], ["t", M.a.t]); gl.uniform2f(u.all, stage.W, stage.H); gl.uniform1f(u.how, 1 - Math.exp(-Math.min(200, Math.abs(dt)) / 1000 / slow)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
/** all: the lines of outline.js; the first n of them once more as edge.js sends them to the chip, A: [x0, y0, x1, y1], B: [how wide there, there, how it is looked at]; offs: how edge.js has moved them, tone: colour of the skin or null.
 *  Takes the hand out of what is on the screen. */
export function matte(all, A, B, n, offs, t, cam, tone) {
  const gl = stage.gl, K = knobs; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) {
    const r = (B[i * 3] + B[i * 3 + 1]) / 2, q = all[i] || FIRST, what = q[7], bent = q[8], thin = what === FINGER || what === THUMB, last = thin && !(q[6] & 4), k = what === FINGER ? K.lat : what === THUMB ? K.thumb : what === PALM ? 0.3 : what === ARM ? 0.4 : K.web, out = thin ? Math.max(k, K.out) + K.bent * bent : what === ARM ? K.arm : 0.45, e = r * (1 + out * 1.4) + 4;
    W4[i * 4] = Math.max(3, r * k); W4[i * 4 + 1] = Math.max(3, r * out); W4[i * 4 + 2] = last ? B[i * 3 + 1] * (K.tip + K.bent * bent) : what === PALM && i < 4 ? B[i * 3 + 1] * K.knuckle : 0; W4[i * 4 + 3] = what === ARM ? 2 : what === PALM ? 1 : thin ? 0 : -1;
    x0 = Math.min(x0, A[i * 4] - e, A[i * 4 + 2] - e); x1 = Math.max(x1, A[i * 4] + e, A[i * 4 + 2] + e); y0 = Math.min(y0, A[i * 4 + 1] - e, A[i * 4 + 3] - e); y1 = Math.max(y1, A[i * 4 + 1] + e, A[i * 4 + 3] + e);
  }
  x0 = Math.max(-2, x0); y0 = Math.max(-2, y0); x1 = Math.min(stage.W + 2, x1); y1 = Math.min(stage.H + 2, y1); if (x1 - x0 < 8 || y1 - y0 < 8) { M.out = null; gl.enable(gl.BLEND); forget(); return; } box.set([x0, y0, x1 - x0, y1 - y0]);
  const set = setter(cam);
  gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); into(M.a, true); let u = set(P.lines, ["s", offs]); gl.uniform4fv(u.a, A); gl.uniform3fv(u.r, B); gl.uniform4fv(u.b, W4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, AROUND * 2 + 2, n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  into(M.spread); u = set(P.spread, ["s", t], ["t", M.a.t], ["old", M.old.t]); gl.uniform2f(u.all, stage.W, stage.H); gl.uniform3f(u.px, 1 / M.spread.w, 1 / M.spread.h, tone ? 1 : 0); if (tone) gl.uniform3f(u.tone, tone[0], tone[1], tone[2]); gl.uniform1f(u.like, K.like); gl.uniform1f(u.there, K.there); gl.drawArrays(gl.TRIANGLES, 0, 3);
  into(M.one); u = set(P.match, ["s", t], ["t", M.a.t], ["f", M.near[0]], ["b", M.near[1]], ["d", M.near[2]], ["old", M.old.t]); for (const i of [2, 3, 4]) { gl.activeTexture(gl.TEXTURE0 + i); gl.generateMipmap(gl.TEXTURE_2D); }
  gl.uniform4f(u.k, K.c, K.any, K.g, K.places); gl.uniform4f(u.m, K.reach, K.far, K.fc, K.fz); gl.uniform4f(u.y, K.trust, K.old, K.sure, 0); gl.uniform4f(u.z, K.nail, K.most, K.bc, K.bz); gl.uniform2f(u.all, stage.W, stage.H); gl.uniform3f(u.px, 1 / M.w, 1 / M.h, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  keep(t, cam, K.slow, set); gl.disable(gl.BLEND);
  let from = M.one, to = M.two; for (let i = 0; i < K.rounds; i++) { const end = i === K.rounds - 1; if (end && K.whole) { into(M.a); gl.colorMask(false, false, false, true); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); u = set(P.full, ["s", offs], ["t", from.t]); gl.uniform1f(u.cap, K.cap); gl.uniform4fv(u.a, A); gl.uniform3fv(u.r, B); gl.uniform4fv(u.b, W4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); } into(to); u = set(P.agree, ["t", from.t], ["h", M.a.t]); gl.uniform3f(u.px, 1 / M.w, 1 / M.h, K.sharp); gl.uniform1f(u.last, end ? K.whole || 0.001 : 0); gl.uniform1f(u.hole, K.hole); gl.drawArrays(gl.TRIANGLES, 0, 3); [from, to] = [to, from]; }
  into(null); for (let i = 5; i > 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } M.out = from.t; again();
}
/** The same hole once more, for the next frame that shows the same picture of the camera. */
export function again() {
  if (!M?.out || !openMatte() || !M.out) return false; const gl = stage.gl, u = setter(null)(P.cut, ["t", M.out]);
  gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); viewUniform(u.view); gl.uniform2f(u.h, knobs.lo, knobs.hi); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, null); forget(); return true;
}

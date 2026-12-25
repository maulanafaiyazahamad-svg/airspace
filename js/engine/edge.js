// The player's own hand in front of things, cut out along the edges that the shown camera picture really has.
// outline.js knows the shape of the hand, but from a picture that is a little older, so while the hand moves its outline lies some pixels beside it. Here the graphics chip looks once more, in the very picture that is
// shown: across both sides of every bone and around every fingertip, where does the colour change from that of the skin to that of the wall? A side is looked at as a whole, so a pattern on the wall can't fool one place of it.
// From all fingers together comes how far the whole hand has moved; that counts for the palm, and for a finger in front of something of its own colour. The outline keeps its smooth shape, it is only laid where the hand is.
import { stage, program, HEAD, FULL, surface, into, forget, warm, pic, cameraPicture, viewUniform, cutOut } from "./gl.js";
import { quality } from "./quality.js";
import { silhouette, fit } from "./outline.js";
import { openMatte, matte, again, room, forgetRoom } from "./matte.js";

const feel = ([r, g, b]) => { const k = 4.4 / (r + g + b + 0.06); return [(r - g) * 0.707 * k, b * 1.225 * k, Math.log(0.3 * r + 0.6 * g + 0.1 * b + 0.06) * 0.55]; };
const LINES = 32, AROUND = 30; let lines = [], P = null, broken = false, shown = null, empty = null, before = 0, tried = -1; const A = new Float32Array(LINES * 4), New = new Float32Array(LINES * 4), B = new Float32Array(LINES * 3);
const GEO = `uniform vec4 a[${LINES}]; uniform vec3 r[${LINES}]; uniform sampler2D s;
  `;
function programs() {
  // For both sides of a bone and the end of a finger: at six places 16 steps from the inside to the outside. How much does every step look like the skin inside? The six together say where that ends.
  const see = program(FULL, HEAD + GEO + `uniform vec4 cam; out vec4 o; const vec3 G=vec3(1.,1.,.7);
    vec3 feel(vec2 p){ vec3 c=textureLod(s,p*cam.xy+cam.zw,0.).rgb; float k=4.4/(c.r+c.g+c.b+.06); return vec3((c.r-c.g)*.707*k,c.b*1.225*k,log(dot(c,vec3(.3,.6,.1))+.06)*.55); }
    void main(){ int l=int(gl_FragCoord.y), kind=int(r[l].z+.5); vec4 L=a[l]; vec3 R=r[l]; vec2 d=L.zw-L.xy; d/=max(length(d),.001); vec2 n=vec2(-d.y,d.x); vec3 off=vec3(0.), sure=vec3(0.), f[16]; float like[16];
      if((kind&1)==1) for(int part=0;part<3;part++){ if(part==2&&(kind&4)==4) continue; float m=min(part<2?(R.x+R.y)*.5:R.y,20.), from=part<2?-.7:-1., step=part<2?.08:.1, all=0., light=0.; for(int j=0;j<16;j++) like[j]=0.;
        for(int i=0;i<6;i++){ vec2 c, e; float k; if(part<2){ float h=(float(i)+.5)/6.; if((kind&2)==0) h=.3+.7*h; c=mix(L.xy,L.zw,h); e=part==0?n:-n; k=mix(R.x,R.y,h); } else { float w=(float(i)-2.5)*.3; c=L.zw; e=d*cos(w)+n*sin(w); k=R.y; }
          vec2 far=(c+e*(k+.5*m))*cam.xy+cam.zw; if(far.x<.004||far.x>.996||far.y<.004||far.y>.996) continue; for(int j=0;j<16;j++) f[j]=feel(c+e*(k+m*(from+float(j)*step)));
          vec3 skin=(f[0]+f[1]+f[2])/3., z=skin-(f[13]+f[14]+f[15])/3.; float is=smoothstep(.004,.04,dot(z*z,vec3(1.,1.,.3))), wide=1.8*clamp(length(z*G),.16,.55)*.61; all+=is; light+=is*z.z; for(int j=0;j<16;j++) like[j]+=is*clamp(1.-length((f[j]-skin)*G)/wide,0.,1.); }
        if(all<.05) continue; float sum=0., best=-1e9, at=0., was=1., tie=part<2?6.:3.;
        for(int j=0;j<16;j++){ float q=like[j]/all, x=(float(j)-.5)*step+from, v=sum-tie*x*x; if(j>0&&v>best){ best=v; at=x+(was>.5&&q<.5?step*((was-.5)/(was-q)-.5):0.); } sum+=q-.5; was=q; }
        off[part]=at*m+clamp(-light/all,0.,1.); sure[part]=min(1.,all/4.); }
      o=vec4(gl_FragCoord.x<1.?off/40.+.5:sure,1.); }`);
  const agree = program(FULL, HEAD + GEO + `out vec4 o; vec3 at(int l){ return (texelFetch(s,ivec2(0,l),0).rgb-.5)*40.; } vec3 sure(int l){ return texelFetch(s,ivec2(1,l),0).rgb; }
    void main(){ vec2 D=vec2(0.), d, n;
      for(int t=0;t<3;t++){ vec3 S=vec3(.25,0.,.25); vec2 b=vec2(0.);
        for(int l=0;l<${LINES};l++){ if((int(r[l].z+.5)&9)!=1) continue; d=a[l].zw-a[l].xy; d/=max(length(d),.001); n=vec2(-d.y,d.x); vec3 x=at(l), w=sure(l), e=vec3(dot(n,D),-dot(n,D),dot(d,D))-x; w.b*=.4; if(t>0) w/=1.+e*e*.16;
          S+=vec3(n.x*n.x,n.x*n.y,n.y*n.y)*(w.r+w.g)+vec3(d.x*d.x,d.x*d.y,d.y*d.y)*w.b; b+=n*(w.r*x.r-w.g*x.g)+d*w.b*x.b; }
        D=vec2(S.z*b.x-S.y*b.y,S.x*b.y-S.y*b.x)/(S.x*S.z-S.y*S.y); }
      int l=int(gl_FragCoord.y); d=a[l].zw-a[l].xy; d/=max(length(d),.001); n=vec2(-d.y,d.x); vec3 e=vec3(dot(n,D),-dot(n,D),dot(d,D)), x=e;
      if((int(r[l].z+.5)&1)==1){                              // The bone as a whole: moved by h.x, wider by h.y. Four guesses (as the hand; as the one side says; as the other says; as both say), the likeliest counts
        vec3 v=at(l), w=sure(l); float far=(int(r[l].z+.5)&16)==16?8.:3., least=1e9; vec2 best=vec2(e.r,0.);
        for(int t=0;t<4;t++){ vec2 h=t==0?vec2(e.r,0.):t==1?vec2(v.r,0.):t==2?vec2(-v.g,0.):vec2(v.r-v.g,v.r+v.g)*.5, q=vec2(v.r-h.x-h.y,v.g+h.x-h.y)/1.5, g=vec2((h.x-e.r)/far,h.y/1.5); float c=dot(g,g)+dot(w.rg,min(q*q,9.)); if(c<least){ least=c; best=h; } }
        vec2 h=vec2(best.x+best.y,best.y-best.x), m=v.rg-h; x=vec3(h+m*w.rg*(1.-smoothstep(2.,3.5,abs(m))),e.b); float g=(v.b-e.b)/4.; if(g*g<9.*w.b) x.b=mix(e.b,v.b,w.b); x+=.6; }
      o=vec4(x/32.+.5,1.); }`);
  const cut = program(HEAD + GEO + `uniform vec4 view; out vec2 e; const float PI=3.14159; vec3 at(int l){ return (texelFetch(s,ivec2(0,l),0).rgb-.5)*32.; }
    void main(){ int l=gl_InstanceID, kind=int(r[l].z+.5), i=(gl_VertexID>>1)%${AROUND}; vec4 L=a[l]; vec3 R=r[l], x=at(l), x0=(kind&2)==2?(x+at(l-1))*.5:x, x1=(kind&4)==4?(x+at(l+1))*.5:x; vec2 d=L.zw-L.xy; d/=max(length(d),.001); vec2 n=vec2(-d.y,d.x), c, o; float k, g;
      if(i<5){ float h=float(i)/5.; c=mix(L.xy,L.zw,h); o=n; k=mix(R.x,R.y,h); g=h<.5?mix(x0.r,x.r,h*2.):mix(x.r,x1.r,h*2.-1.); }
      else if(i<15){ float w=float(i-5)*.1*PI, t=(x1.r+x1.g)*.5; c=L.zw; o=n*cos(w)+d*sin(w); k=R.y; g=t+(x1.r-x1.g)*.5*cos(w)+((kind&4)==4?0.:x.b-t)*sin(w); }
      else if(i<20){ float h=float(i-15)/5.; c=mix(L.zw,L.xy,h); o=-n; k=mix(R.y,R.x,h); g=h<.5?mix(x1.g,x.g,h*2.):mix(x.g,x0.g,h*2.-1.); }
      else { float w=float(i-20)*.1*PI; c=L.xy; o=-n*cos(w)-d*sin(w); k=R.x; g=(x0.r+x0.g)*.5-(x0.r-x0.g)*.5*cos(w)-(kind==0?x.b:0.)*sin(w); }
      k=max(k+g,1.); const float S=1.8; e=vec2(0.,S/k); if((gl_VertexID&1)==1){ c+=o*(k+S); e.x=1.+S/k; } gl_Position=vec4(c*view.xy+view.zw,0.,1.); }`,
    HEAD + `in vec2 e; out vec4 o; void main(){ o=vec4(0.,0.,0.,1.-smoothstep(1.-e.y,1.+e.y,e.x)); }`);
  return { see, agree, cut, one: surface(2, LINES), two: surface(1, LINES) };
}
/** Builds the programs while a game is loading, so that nothing stops when the hand comes in front of something for the first time. */
export function openEdge() {
  if (broken) return; if (!P) try { P = programs(); } catch (e) { broken = true; console.warn(e); return; }
  if (tried !== quality.level) { tried = quality.level; A.fill(0); B.fill(0); A.set([60, 200, 90, 300]); B.set([30, 30, 1]); lines = [[60, 200, 90, 300, 30, 30, 1, 1, 0]]; const white = pic.white.t, whole = { sx: 1 / stage.W, sy: 1 / stage.H, ox: 0, oy: 0 }; warm(() => { cut(white, whole.sx, whole.sy, 0, 0, 1); again(); room(white, whole, true); }); }
  fresh(); forgetRoom();
}
/** The first n lines of A and B, laid along the edges of the camera's picture t, are taken out of what is on the screen. */
function cut(t, sx, sy, ox, oy, n) {
  const gl = stage.gl, use = (p, t) => { gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform4fv(p.u.a, A); gl.uniform3fv(p.u.r, B); };
  gl.disable(gl.BLEND); gl.bindVertexArray(null); into(P.one); use(P.see, t); gl.uniform4f(P.see.u.cam, sx, sy, ox, oy); gl.drawArrays(gl.TRIANGLES, 0, 3); into(P.two); use(P.agree, P.one.t); gl.drawArrays(gl.TRIANGLES, 0, 3); into(null); if (openMatte()) { matte(lines, A, B, n, P.two.t, t, { sx, sy, ox, oy }, fit.tone && feel(fit.tone)); return; }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); use(P.cut, P.two.t); viewUniform(P.cut.u.view); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, AROUND * 2 + 2, n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); forget();
}
/** Takes the player's hand out of everything drawn on the screen so far, so that the camera's picture shows there: the hand is in front of it. What still belongs behind goes under().
 *  Needs mirror() and outline() in every frame. Call it also while there is no hand: then it remembers what the room looks like, and tells the hand from it better when it comes. A chip that can't build the programs gets the measured outline as it is. */
export function cutHand() {
  const all = silhouette(), n = Math.min(LINES, all.length); if (!P) openEdge(); const cam = P ? cameraPicture() : null; if (!cam) { cutOut(all); return; }
  if (!n) { if (cam.at !== empty) { empty = cam.at; room(cam.t, cam); } return; }
  let moved = n === before ? 0 : 9; B.fill(0); for (let i = 0; i < n; i++) { const b = all[i]; for (let j = 0; j < 4; j++) { moved = Math.max(moved, Math.abs(A[i * 4 + j] - b[j])); New[i * 4 + j] = b[j]; } B[i * 3] = b[4]; B[i * 3 + 1] = b[5]; B[i * 3 + 2] = b[6] || 0; }
  if (cam.at === shown && moved < 1 && again()) return; shown = cam.at; before = n; A.set(New); lines = all; cut(cam.t, cam.sx, cam.sy, cam.ox, cam.oy, n);
}
/** The next cutHand() looks at everything anew, even if it is the same picture. */
export function fresh() { shown = empty = null; }

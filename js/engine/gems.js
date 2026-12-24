// Cut stones for models. The light is followed through them: in where we look, then from side to side, and at every side a part of it goes out.
// Red, green and blue bend a little differently, that is the fire of a diamond. A stone is a list of planes, made in tools/jodo/anguthi.py.
// What they see outside is a dark room full of small lamps, because a stone lives from the change between bright and dark.
import { program, HEAD, FULL, stage, forget } from "./gl.js";
import { quality } from "./quality.js";

const MOST = 76;                                       // planes a stone may have
const LAMPS = HEAD + `in vec2 uv; uniform mat3 F; out vec4 o; float dots(vec3 d, float i, float n, float w){ float y=1.-2.*(i+.5)/n, r=sqrt(1.-y*y), a=i*2.39996+w; return dot(d,vec3(r*cos(a),y,r*sin(a))); }
void main(){ vec3 d=normalize(F*vec3(uv*2.-1.,1.)); vec3 c=mix(vec3(.10,.10,.11),vec3(.34,.37,.42),smoothstep(-.6,.9,d.y)); c+=vec3(1.5,1.5,1.45)*smoothstep(.55,.9,dot(d,normalize(vec3(-.75,.55,.30))))+vec3(.55,.6,.7)*smoothstep(.72,.95,dot(d,normalize(vec3(.85,.10,.35))));
  for(int k=0;k<54;k++){ float i=float(k), h=fract(sin(i*12.9898)*43758.5453), g=fract(h*57.31), s=mix(.9975,.9885,h*h), q=dots(d,i,54.,.7); c+=mix(vec3(1.,.90,.76),vec3(.80,.90,1.),g)*mix(5.,20.,fract(g*31.7))*smoothstep(s-.0016,s+.0012,q); }
  c*=mix(.10,1.,smoothstep(.985,.955,d.z)); o=vec4(sqrt(c/24.),1.); }`;
const VS = HEAD + `layout(location=0) in vec3 p; layout(location=1) in vec4 n; uniform mat3 Q, R; uniform vec4 at, eye, c; uniform vec2 deep; uniform float half_; out vec3 X, Y; flat out vec3 G;
void main(){ vec3 a=p*half_, q=Q*a*at.w, w=vec3(at.x+q.x,at.y-q.y,at.z+q.z), e=vec3(eye.x-w.x,w.y-eye.y,eye.z-w.z); X=(a-c.xyz)/c.w*R; Y=(e*Q)*R; G=n.xyz*R; float d=(eye.z-w.z)/eye.z; gl_Position=vec4((w.x-eye.x)/eye.x,(w.y-eye.y)/eye.y,deep.x+deep.y*d,d); }`;
const FS = HEAD + `in vec3 X, Y; flat in vec3 G; uniform vec4 pl[${MOST}]; uniform int many, hops, looks; uniform mat3 M; uniform vec3 drink; uniform vec4 tint; uniform float ior, fire, al; uniform samplerCube lamps, sky; out vec4 o;
vec3 look(vec3 d){ vec3 c=textureLod(lamps,M*d,0.).rgb; return c*c*24.; }
vec3 follow(vec3 p, vec3 v){ vec3 n=normalize(G); float nv=abs(dot(n,v)), f0=(ior-1.)/(ior+1.), F=1.-nv; f0*=f0; F=f0+(1.-f0)*F*F*F*F*F; vec3 r=textureLod(sky,M*reflect(-v,n),.5).rgb, sum=(r*r*8.*.38+look(reflect(-v,n))*.5)*F, w=vec3(1.-F), d=refract(-v,n,1./ior);
  for(int h=0;h<hops;h++){ float T=9.; vec3 m=n; for(int i=0;i<many;i++){ vec4 q=pl[i]; float a=dot(q.xyz,d); if(a>1e-4){ float t=(q.w-dot(q.xyz,p))/a; if(t<T){ T=t; m=q.xyz; } } }
    T=max(T,0.); p+=d*T; w*=exp(-drink*T); float a=dot(m,d), k=1.-ior*ior*(1.-a*a);
    if(k>0.){ float R=1.-sqrt(k); R=f0+(1.-f0)*R*R*R*R*R; vec3 s=w*(1.-R), g=refract(d,-m,ior); if(fire>0.) sum+=s*vec3(look(refract(d,-m,ior-fire)).r,look(g).g,look(refract(d,-m,ior+fire)).b); else sum+=s*look(g); w*=R; }
    d=reflect(d,m); }
  sum+=w*vec3(.30,.32,.36); vec3 x=mix(sum,tint.rgb,tint.a); return sqrt(clamp(x*(1.06+x*.25)/(1.+x*.72),0.,1.)); }
void main(){ vec3 a=dFdx(X)*.25, b=dFdy(X)*.25, v=normalize(Y), c; if(looks>1) c=(follow(X+a+b*.5,v)+follow(X-a-b*.5,v)+(looks>2 ? follow(X+a*.5-b,v)+follow(X-a*.5+b,v) : vec3(0.)))/float(looks>2 ? 4 : 2); else c=follow(X,v); o=vec4(c*al,al); }`;
let P = null, lamps = null;
/** The dark room full of lamps, also for the many tiny stones, which are only drawn as mirrors. */
export function gemLight(FACES) {
  if (lamps) return lamps; const gl = stage.gl, n = 256, t = gl.createTexture(), f = gl.createFramebuffer(), p = program(FULL, LAMPS), vao = gl.createVertexArray(); P ||= program(VS, FS); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
  for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); gl.bindVertexArray(vao);
  for (let i = 0; i < 6; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.uniformMatrix3fv(p.u.F, false, FACES[i]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.enable(gl.BLEND); gl.deleteFramebuffer(f); gl.deleteVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); forget(); return (lamps = t);
}
const mul = (a, b, o) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[j] * b[i * 3] + a[3 + j] * b[i * 3 + 1] + a[6 + j] * b[i * 3 + 2]; return o; }, M = new Float32Array(9);
/** Called by models() with its buffer ready: list = [{ t: the thing, Q: its turning as a matrix }], eye and deep as for all other parts, sky = the studio. */
export function drawGems(list, { W, H, D, deep, sky }) {
  const gl = stage.gl, L = quality.level; gl.useProgram(P.p); gl.uniform4f(P.u.eye, W / 2, H / 2, D, 0); gl.uniform2f(P.u.deep, deep[0], deep[1]); gl.uniform1i(P.u.lamps, 3); gl.uniform1i(P.u.sky, 0); gl.uniform1i(P.u.hops, L < 1 ? 3 : L < 3 ? 4 : 5); gl.uniform1i(P.u.looks, L < 2 ? 1 : L < 4 ? 2 : 4);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, lamps); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
  for (const { t, Q } of list) {
    const g = t.m.gems[t.part], p = t.m.parts[t.part]; g.flat ||= new Float32Array(g.planes.flat()); g.r ||= new Float32Array(g.R); const drink = t.drink || g.k, c = t.tint;
    gl.bindVertexArray(t.m.vao); gl.uniform1f(P.u.half_, t.m.half); gl.uniformMatrix3fv(P.u.Q, false, Q); gl.uniformMatrix3fv(P.u.R, false, g.r); gl.uniformMatrix3fv(P.u.M, false, mul(Q, g.r, M)); gl.uniform4f(P.u.at, t.x, t.y, t.z, t.size); gl.uniform4f(P.u.c, g.c[0], g.c[1], g.c[2], g.s);
    gl.uniform4fv(P.u.pl, g.flat); gl.uniform1i(P.u.many, g.planes.length); gl.uniform3f(P.u.drink, drink[0], drink[1], drink[2]); gl.uniform1f(P.u.ior, g.n); gl.uniform1f(P.u.fire, L < 1 ? 0 : (g.n - 1) * 0.02); gl.uniform1f(P.u.al, t.alpha ?? 1); if (c) gl.uniform4f(P.u.tint, c[0], c[1], c[2], c[3]); else gl.uniform4f(P.u.tint, 0, 0, 0, 0);
    gl.drawElements(gl.TRIANGLES, p.solid[1], gl.UNSIGNED_SHORT, p.solid[0] * 2);
  }
}

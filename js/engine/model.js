// Real 3D models made of parts, like a car that is put together. Unlike solid.js they may have any shape: they are drawn
// with a depth buffer and soft edges into a picture of their own, which is then laid over the room.
// The models come from tools/jodo (one file with all parts, a lighter one for weak phones).
//
// On the screen a model stands at x, y (pixels) and z (pixels towards the player); size = pixels per metre of the model.
// Its own space: x right, y forward, z up. Q = how it is turned, a quaternion, see turn() and facing().
import { program, HEAD, FULL, flush, forget, stage, canvas, draw, cameraPicture, warm, dummy } from "./gl.js";
import { bytes } from "./assets.js";
import { quality } from "./quality.js";

/* ---------- materials: colour, metal | rough, varnish, light of its own, how much is seen through ---------- */
const MATS = {
  paint: [[0.62, 0.02, 0.02], 0.25, 0.42, 1], paint2: [[0.03, 0.03, 0.035], 0.1, 0.5, 1], plastic: [[0.022, 0.023, 0.025], 0, 0.62, 0], rubber: [[0.013, 0.013, 0.014], 0, 0.85, 0],
  chrome: [[0.86, 0.87, 0.9], 1, 0.06, 0], steel: [[0.42, 0.43, 0.45], 1, 0.36, 0], glass: [[0.012, 0.018, 0.02], 0, 0.02, 1], lamp: [[0.75, 0.77, 0.8], 0.55, 0.12, 1],
  tail: [[0.5, 0.006, 0.008], 0.1, 0.25, 1], amber: [[0.85, 0.24, 0.01], 0.1, 0.25, 1], seat: [[0.24, 0.115, 0.05], 0, 0.6, 0], white: [[0.74, 0.74, 0.72], 0, 0.45, 1],
  black: [[0.008, 0.008, 0.01], 0, 0.3, 1], gold: [[0.95, 0.6, 0.2], 1, 0.2, 0], fire: [[1, 0.3, 0.03], 0, 0.5, 0], dark: [[0.035, 0.036, 0.04], 0.5, 0.45, 0],
  // for rings: the finger under it (hides what is behind it and carries its shadow, is not seen itself), pearls, tiny cut stones, the metals of jewellery (brighter than chrome, whatever stands around it), a round stone that lets some light through
  skin: [[0, 0, 0], -1, 0, 0], pearl: [[0.90, 0.83, 0.76], 0, 0.3, 3], gem: [[0.93, 0.95, 1], 1, 0.03, 2], silver: [[0.9, 0.9, 0.92], 1, 0.13, 4], gilt: [[1, 0.655, 0.155], 1, 0.15, 4], agate: [[0.42, 0.035, 0.008], 0, 0.1, 5],
  // for models whose file says "grain": their look is worked out for every pixel, see GRAIN: a rock, a brick, burnt clay, coal, the hair of a coconut, a melon from outside and inside, a coconut inside, the rings of an agate, ice, the wood of a cricket bat
  stone: [[0.20, 0.19, 0.18], 0, 0.9, 6], brick: [[0.27, 0.058, 0.030], 0, 0.95, 7], clay: [[0.47, 0.165, 0.07], 0, 0.8, 8], coal: [[0.016, 0.016, 0.019], 0, 0.3, 9], husk: [[0.17, 0.088, 0.04], 0, 0.95, 10],
  melon: [[0.17, 0.36, 0.07], 0, 0.35, 11], flesh: [[0.72, 0.035, 0.04], 0, 0.3, 12], coco: [[0.84, 0.81, 0.74], 0, 0.5, 13], band: [[0.40, 0.18, 0.62], 0, 0.25, 14], ice: [[0.03, 0.035, 0.04], 0, 0.06, 15], willow: [[0.78, 0.56, 0.31], 0, 0.42, 16],
};
const NAMES = Object.keys(MATS);

/* ---------- shaders ---------- */
// Flat sheets of metal are never quite flat: "belly" bends the directions a little, so that the light runs over a door.
const SPACE = `layout(location=0) in vec3 p; uniform mat3 Q; uniform vec4 at; uniform float half_; uniform mat3 sun; uniform vec4 around_; uniform vec4 bend;
vec3 bent(){ vec3 a=p*half_; a.y+=bend.x*a.x*a.x+bend.y*a.z*a.z+bend.z*a.x*a.z; if(bend.w!=0.){ float t=a.x*bend.w, r=1./bend.w-a.y; a.xy=vec2(r*sin(t),1./bend.w-r*cos(t)); } return a; }
vec3 place(){ vec3 q=Q*bent()*at.w; return vec3(at.x+q.x,at.y-q.y,at.z+q.z); } vec3 shadowAt(vec3 w){ return sun*(vec3(w.x,-w.y,w.z)-around_.xyz)/around_.w; }`;
const vertex = (grain) => HEAD + SPACE + `layout(location=1) in vec4 n; layout(location=2) in int m; uniform vec4 eye; uniform vec2 deep; uniform mat3 R; uniform vec4 A[${NAMES.length}], B[${NAMES.length}]; uniform vec3 mid; centroid out vec3 N, E; centroid out vec3 S; out vec4 C, K; centroid out float ao; ${grain ? "centroid out vec3 O;" : ""}
void main(){ ${grain ? "O=p*half_;" : ""} int k=m>>8; ao=float(m&255)/255.; C=A[k]; K=B[k]; vec3 w=place(), a=p*half_; if(C.a<0.){ C.r=a.y; C.g=at.w/around_.w*.16; } vec3 e=n.xyz; e.xz-=e.y*vec2(2.*bend.x*a.x+bend.z*a.z,2.*bend.y*a.z+bend.z*a.x); if(bend.w!=0.){ float t=a.x*bend.w, c=cos(t), s=sin(t); e.xy=vec2(e.x*c-e.y*s,e.x*s+e.y*c); } N=R*(e+(a-mid)*.13*(K.y+.35)); S=shadowAt(w)*.5+.5;
  E=vec3(eye.x-w.x,w.y-eye.y,eye.z-w.z); float d=(eye.z-w.z)/eye.z; gl_Position=vec4((w.x-eye.x)/eye.x,(w.y-eye.y)/eye.y,deep.x+deep.y*d,d); }`;
// Stone, fruit and the like, worked out from the place on the thing (O): a = coarse grain, b = fine grain, G = how the surface leans because of it
const NOISE = `centroid in vec3 O; uniform mat3 R; uniform vec4 heat;
float h3(ivec3 p){ uint n=uint(p.x)*1597334673u^uint(p.y)*3812015801u^uint(p.z)*2798796415u; n=(n^(n>>15u))*2447445413u; return float((n^(n>>13u))>>8u)/16777216.; }
vec4 nd(vec3 x){ vec3 p=floor(x), w=x-p, u=w*w*w*(w*(w*6.-15.)+10.), d=30.*w*w*(w*(w-2.)+1.); ivec3 i=ivec3(p); vec2 e=vec2(0.,1.); float a=h3(i), b=h3(i+ivec3(1,0,0)), c=h3(i+ivec3(0,1,0)), k=h3(i+ivec3(1,1,0)), l=h3(i+ivec3(0,0,1)), f=h3(i+ivec3(1,0,1)), g=h3(i+ivec3(0,1,1)), h=h3(i+ivec3(1,1,1));
  float k1=b-a, k2=c-a, k3=l-a, k4=a-b-c+k, k5=a-c-l+g, k6=a-b-l+f, k7=b-a+c-k+l-f-g+h; return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }`;
const GRAIN = `vec3 hot=vec3(0.); if(coat>5.5){ int k=int(coat+.5); vec3 q=O, G=vec3(0.); float s=length(q); vec4 a=nd(q*(k==9 ? 4.2 : 3.3)), b=nd(k==10 ? q*vec3(17.,17.,2.6) : k==7 ? q*24. : k==15 ? q*7. : k==16 ? q*vec3(150.,150.,7.) : q*16.); coat=0.;
  if(k==6){ vec4 e=nd(q*37.); c*=(.45+.95*a.x)*(.55+.55*b.x+.5*e.x); c=mix(c,vec3(.34,.31,.26),smoothstep(.72,.9,b.x)*.35); G=floor(a.yzw*2.+.5)*.13+b.yzw*.20+e.yzw*.16; }
  else if(k==7){ vec4 e=nd(q*9.); c*=(.70+.55*a.x)*(.55+.5*b.x+.4*e.x); c=mix(c,vec3(.40,.25,.18),smoothstep(.82,.95,b.x)*.6); c*=1.-.6*smoothstep(.22,.08,b.x); G=e.yzw*.07+b.yzw*.26; }
  else if(k==8){ float t=q.z*62.+a.x*5.; c*=(.84+.26*a.x)*(.95+.07*sin(t)); G=vec3(0.,0.,cos(t)*.07)+b.yzw*.07; }
  else if(k==9){ G=a.yzw*.10+floor(b.yzw*1.2+.5)*.06; c*=.6+.8*b.x; coat=.12+.88*smoothstep(.36,.62,a.x+.22*(b.x-.5)); }
  else if(k==10){ c*=.40+1.15*b.x*(.6+.7*a.x); G=b.yzw*vec3(.42,.42,.06); vec2 y=q.xy/s*step(0.,q.z); float e=min(min(length(y-vec2(0.,.26)),length(y-vec2(.225,-.13))),length(y-vec2(-.225,-.13))); c*=smoothstep(.085,.125,e)*.9+.1; }
  else if(k==11){ float g=atan(q.y,q.x)*1.4324+(a.x-.5)*.5, j=nd(vec3(q.xy*8.,q.z*11.)).x, w=abs(fract(g)-.5)*2.+(j-.5)*.62; w=smoothstep(.40,.60,w); c=mix(vec3(.012,.055,.014),c*(.75+.5*a.x),w); c=mix(c,vec3(.36,.42,.16),smoothstep(.95,.995,abs(q.z)/s)); coat=1.; }
  else if(k==12){ float e=s/.95+(a.x-.5)*.02; c*=.72+.5*b.x; c=mix(c,vec3(.80,.40,.32),smoothstep(.80,.88,e)); c=mix(c,vec3(.66,.74,.44),smoothstep(.875,.91,e)); c=mix(c,vec3(.03,.10,.02),smoothstep(.965,.985,e)); G=b.yzw*.14; coat=1.; }
  else if(k==13){ float e=s/.85; c*=.93+.12*b.x; c=mix(c,vec3(.13,.065,.03)*(.6+.8*b.x),smoothstep(.915,.935,e)); G=b.yzw*.05; }
  else if(k==15){ G=a.yzw*.035+floor(b.yzw+.5)*.03; vec3 m=normalize(n-R*G*2.), g=refract(-v,m,.75), y=around(g,1.2); if(room>0.){ vec3 h=textureLod(cam,g.xy*vec2(.5,-.5)+.5,.8).rgb; y=mix(y*.5,h*h*1.25,room); } float w=smoothstep(.62,.92,a.x*.6+b.x*.5); hot=mix(y*vec3(.66,.86,.96)+vec3(.012,.03,.045),vec3(.62,.72,.80),w*.55+.10); hot+=vec3(.5,.62,.7)*pow(1.-nv,3.)*.8; coat=1.; }
  else if(k==16){ float t=q.x*74.+(a.x-.5)*2.6, g=fract(t), l=smoothstep(0.,.22,g)*(1.-smoothstep(.40,1.,g)*.75); c*=mix(vec3(.86,.77,.67),vec3(1.03,1.01,.98),l); c*=.88+.24*b.x*(.5+a.x); c=mix(c,vec3(.62,.36,.16),smoothstep(.80,.97,b.x)*.35); G=b.yzw*vec3(.05,.05,.004); }
  else { float e=s+(a.x-.5)*.17, t=.5+.5*sin(e*74.); vec3 y=mix(c,vec3(.78,.74,.86),t*t); y=mix(y,vec3(.10,.03,.22),smoothstep(.62,.54,e)); y=mix(y,vec3(.24,.225,.21)*(.6+.8*b.x),smoothstep(.79,.82,e)); c=y; G=b.yzw*.05; coat=smoothstep(.82,.79,e); }
  G=R*G; n=normalize(n-(G-n*dot(G,n))); nv=clamp(dot(n,v),0.,1.); f=1.-nv; f=f*f*f*f*f; hot+=heat.rgb*heat.a*smoothstep(.35,.95,a.x+.25*b.x); }`;
const SHADE = HEAD + SPACE + `void main(){ gl_Position=vec4(shadowAt(place()),1.); }`;
const NONE = HEAD + `void main(){}`;
// One look into the surroundings per pixel. ghost: only the rim, as light. room = how much of the camera's picture is mirrored, dark = how strong shadows are
const fragment = (grain) => HEAD + (grain ? NOISE : "") + `centroid in vec3 N, E, S; in vec4 C, K; centroid in float ao; uniform samplerCube sky, lamps; uniform sampler2D cam; uniform highp sampler2DShadow sh; uniform vec4 ghost, tint; uniform vec3 sweep; uniform float room, al, dark, px; out vec4 o;
const vec3 L=vec3(-.449,.719,.530);
vec3 around(vec3 d, float l){ vec3 c=textureLod(sky,d,l).rgb; return c*c*8.; }
void main(){ vec3 n=normalize(N), v=normalize(E); if(!gl_FrontFacing) n=-n; float nv=clamp(dot(n,v),.0,1.), f=1.-nv; f=f*f*f*f*f;
  if(ghost.a>0.){ float g=(.10+.90*pow(1.-nv,1.7))*ghost.a; o=vec4(ghost.rgb*g,g*.35); return; }
  vec3 c=C.rgb; float metal=C.a, rough=K.x, coat=K.y; ${grain ? GRAIN : ""} vec3 r=reflect(-v,n); float open=ao*ao, so=clamp(ao*1.7-.35+.25*nv,0.,1.), nl=dot(n,L), sun=1., thin=length(fwidth(n));
  if(dark>0. && nl>0.){ vec3 q=vec3(S.xy+n.xy*0.,S.z-.0035-.004*(1.-nl)); if(metal<0.){ sun=0.; for(int i=0;i<9;i++){ float t=float(i)*2.4, w=c.g*sqrt(float(i)*.111+.055); sun+=texture(sh,q+vec3(cos(t)*w,sin(t)*w,0.)); } sun*=.1111; }
    else sun=(texture(sh,q+vec3(px,px*.4,0.))+texture(sh,q+vec3(-px*.4,px,0.))+texture(sh,q+vec3(-px,-px*.4,0.))+texture(sh,q+vec3(px*.4,-px,0.)))*.25; sun=mix(1.,sun,dark*smoothstep(.0,.22,nl)); }
  if(metal<0.){ float s=clamp((1.-ao)*1.05,0.,.40); o=vec4(0.,0.,0.,(1.-(1.-s)*(1.-(1.-sun)*.30*(1.-smoothstep(1.1,2.1,abs(c.r)))))*smoothstep(.10,.60,nv)*al); return; }      // the shadow of a high stone would lie far away on the finger, like a stain
  float key=max(nl,0.)*sun, fill=max(dot(n,vec3(.80,.18,.57)),0.), back=max(dot(n,vec3(.25,.45,-.86)),0.);
  vec3 lit=mix(vec3(.10,.088,.08),vec3(.30,.345,.42),n.y*.5+.5)*mix(.25,1.,ao)+vec3(2.25,2.12,1.92)*key*mix(open,1.,.4)+(vec3(.42,.47,.55)*fill+vec3(.5,.55,.62)*back)*open;
  float lod=coat>.5 ? .4 : rough*5.5; lod=max(lod,min(5.,thin*7.)); vec3 m=around(r,lod); if(room>0.){ vec2 u=r.xy*vec2(.38,-.38)+.5; vec3 h=textureLod(cam,u,1.5+rough*3.).rgb; h*=h; m=m*(1.-.35*room)+h*room*(.35+.4*max(-r.z,0.)); }
  so*=mix(.45,1.,max(sun,step(r.y,0.)));
  vec3 F0=mix(vec3(.04),c,metal), F=F0+(max(vec3(1.-rough),F0)-F0)*f, x;
  if(coat>4.5){ float through=pow(clamp(dot(n,vec3(.42,-.70,.58)),0.,1.),2.); x=c*(.16+.30*lit)*mix(.6,1.,ao)+c*sqrt(c)*1.5*through+m*(.10+.6*f)*so; }
  else if(coat>3.5) x=c*(m*so*.80+lit*mix(.30,.50,ao))+m*so*f*.4;
  else if(coat>2.5){ vec3 t=mix(vec3(1.,.84,.88),vec3(.93,1.,.95),smoothstep(.25,.95,nv)); float w=smoothstep(.0,.9,nv); x=c*t*(lit*.48+.26*ao)*mix(.66,1.08,w)+around(r,3.2)*t*(.11+.30*f)*so+around(r,.8)*(.075+.40*f)*so; }
  else if(coat>1.5){ vec3 a=textureLod(lamps,r,1.).rgb, b=textureLod(lamps,reflect(-v,normalize(n*.62+v*.38+.30*sin(n.zxy*23.))),1.).rgb; x=c*(a*a*24.*.42+b*b*24.*.55+m*.16+.05)*mix(.35,1.,ao); }
  else if(coat>.5){ float w=.06+.74*f, a=max(dot(r,L),0.); a*=a; a*=a; a*=a; x=c*lit*(1.-metal*.3)+c*metal*(a*3.4*sun+.4*key); x=x*(1.-w)+m*w*so; }
  else x=c*(1.-metal)*lit+m*F*so*mix(1.,.5,rough*(1.-metal));
  float a=K.w>0. ? clamp(K.w+f*.8,0.,1.) : 1.; x+=C.rgb*K.z; ${grain ? "x+=hot;" : ""} if(sweep.z>0.){ float b=1.-smoothstep(0.,sweep.y,abs(E.y*.42-E.x*.91-sweep.x)); x+=(c*1.5+.2+F*.9)*vec3(1.,.96,.88)*b*b*sweep.z; } x=mix(x,tint.rgb,tint.a); x=x*(1.06+x*.25)/(1.+x*.72); x=sqrt(clamp(x,0.,1.)); a*=al; o=vec4(x*a,a); }`;
// The floor: nothing but the shadow that falls on it. A disc: blades that turn too fast to be seen one by one.
const PLANE = HEAD + `uniform vec4 at, eye; uniform vec3 U_, V_; uniform vec2 deep; uniform mat3 sun; uniform vec4 around_; out vec2 q; out vec3 S; void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 w=at.xyz+U_*q.x+V_*q.y;
  S=(sun*(vec3(w.x,-w.y,w.z)-around_.xyz)/around_.w)*.5+.5; float d=(eye.z-w.z)/eye.z; gl_Position=vec4((w.x-eye.x)/eye.x,(w.y-eye.y)/eye.y,deep.x+deep.y*d,d); }`;
const FLOOR = HEAD + `in vec2 q; in vec3 S; uniform highp sampler2DShadow sh; uniform float a, px; out vec4 o; void main(){ float s=0., z=min(S.z,.999); for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.), t=float(i)*2.4; s+=texture(sh,vec3(S.xy+vec2(cos(t),sin(t))*r*px,z)); }
  vec2 e=abs(S.xy-.5); s=max(e.x,e.y)>.5 ? 1. : s/12.; float f=1.-smoothstep(.55,1.,length(q)); o=vec4(0.,0.,0.,(1.-s)*f*a); }`;
const DISC = HEAD + `in vec2 q; uniform vec4 c; uniform float a, turn, n; out vec4 o; void main(){ float d=length(q), g=atan(q.y,q.x), b=pow(abs(cos(.5*n*(g-turn))),9.), e=1.-smoothstep(.985,1.,d), r=smoothstep(.915,.935,d)*(1.-smoothstep(.970,.985,d));
  float k=smoothstep(.04,.12,d)*(.12+.24*b)*(1.2-.45*d), w=k*(1.-r)+r*(.20+.30*b); o=vec4(mix(vec3(.035),c.rgb,r)*w,w)*e*a; }`;
// The surroundings: a photo studio with a long soft lamp above, a big window left, a narrow one right, a bright horizon and a floor
const SKY = HEAD + `in vec2 uv; uniform mat3 F; out vec4 o; float box(vec3 d, vec3 c, vec3 t, vec2 h, float s){ c=normalize(c); t=normalize(t-c*dot(t,c)); vec3 b=cross(c,t); float k=dot(d,c); if(k<.05) return 0.; vec2 p=abs(vec2(dot(d,t),dot(d,b))/k); return (1.-smoothstep(h.x-s,h.x+s,p.x))*(1.-smoothstep(h.y-s,h.y+s,p.y)); }
void main(){ vec3 d=normalize(F*vec3(uv*2.-1.,1.)); float y=d.y; vec3 c=mix(vec3(.10,.095,.09),vec3(.05,.052,.056),smoothstep(0.,-.8,y)); c=mix(c,mix(vec3(.62,.66,.72),vec3(.10,.115,.14),smoothstep(0.,.55,y)),smoothstep(-.03,.03,y));
  c+=vec3(5.2,5.1,4.9)*box(d,vec3(-.10,1.,.22),vec3(1.,0.,0.),vec2(1.05,.20),.035); c+=vec3(3.4,3.3,3.1)*box(d,vec3(-.86,.42,.50),vec3(0.,1.,0.),vec2(.40,.34),.03)*(.75+.25*step(.02,abs(fract(d.y*3.1)-.5)));
  c+=vec3(1.7,1.9,2.2)*box(d,vec3(.95,.25,.25),vec3(0.,1.,0.),vec2(.62,.10),.03); c+=vec3(1.1,1.2,1.35)*box(d,vec3(.3,.35,-1.),vec3(1.,0.,0.),vec2(.9,.12),.08); o=vec4(sqrt(c/8.),1.); }`;

let P = null, plainP = null, grainP = null, D_ = null, sky = null, buf = null, roomT = null, roomAt = -1e9, skyP = null, shadow = null, floorP = null, discP = null, none = null, most = 0, gems = null, lamps = null;
const FACES = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
function surroundings() {
  const gl = stage.gl, n = 128, t = gl.createTexture(), f = gl.createFramebuffer(); skyP = program(FULL, SKY); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
  for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.useProgram(skyP.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  for (let i = 0; i < 6; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.uniformMatrix3fv(skyP.u.F, false, FACES[i]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.enable(gl.BLEND); gl.deleteFramebuffer(f); gl.deleteVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); forget(); return t;
}

/* ---------- loading ---------- */
/** Loads assets/jodo/<name>.bin, or the light one. Ready to draw afterwards: { parts: { name: { mid, r, … } }, points, slots } */
export async function loadModel(name) {
  const zipped = await bytes(`jodo/${name}${quality.level > 1 ? "" : "_s"}.bin`), raw = await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), gl = stage.gl, m = { ...head, name, parts: {}, vao: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer() };
  flush(); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(raw, 4 + n, head.n * 12), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(raw, 4 + n + head.n * 12, head.i * 2), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.INT_2_10_10_10_REV, true, 12, 8); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 1, gl.SHORT, 12, 6);
  gl.bindVertexArray(null); for (const p of head.parts) m.parts[p.name] = p; if (head.gems && !gems) gems = await import("./gems.js"); warmUp(); if (gems) lamps ||= gems.gemLight(FACES); if (m.grain) grainP ||= program(vertex(true), fragment(true)); rehearse(m); return m;
}
const tried = new Set(), CRUMB = { x: 1, y: 1, z: 0, size: 1e-3, Q: [0, 0, 0, 1] };
/** Draws one part of every kind that the model has, far too small to be seen: so the programs are ready before the game begins. See warm(). */
function rehearse(m) {
  const things = [], all = Object.values(m.parts), kind = (k, p) => { const key = [k, !!m.grain, quality.level > 1].join(); if (!p || tried.has(key)) return; tried.add(key); things.push({ m, part: p.name, ...CRUMB }); };
  kind("solid", all.find((p) => p.solid[1] && !m.gems?.[p.name])); kind("glass", all.find((p) => p.glass[1])); kind("gem", all.find((p) => m.gems?.[p.name])); if (things.length) warm(() => models(things, performance.now(), { alpha: 0 }));
}
/** The same for a program that draws among the parts, see models(). cull: does it only draw what looks at the viewer? */
export function rehearseAmong(p, cull = false) { if (p.tried) return; p.tried = [true]; warm(() => models([], performance.now(), { alpha: 0, among: { box: [0, 0, 2, 2], draw() { if (cull) stage.gl.enable(stage.gl.CULL_FACE); dummy(p); } } })); }
export function dropModel(m) { if (!m || !m.vao) return; const gl = stage.gl; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); m.vao = null; }
/** few: only for what draws among() the parts, when there are no parts at all (a hand alone). Most programs are not needed then, and a weak phone takes long to build them. */
function warmUp(few = false) { if (!few) { plainP ||= program(vertex(false), fragment(false)); P = plainP; D_ ||= program(SHADE, NONE); floorP ||= program(PLANE, FLOOR); discP ||= program(PLANE, DISC); } none ||= stage.gl.createVertexArray(); most ||= stage.gl.getParameter(stage.gl.MAX_SAMPLES); sky ||= surroundings(); }

/* ---------- the picture the models are drawn into ---------- */
function canvasFor(w, h) {
  const gl = stage.gl, many = Math.min(4, most), key = w + "x" + h + "x" + many; if (buf?.key === key) return buf; dropPicture();
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const plain = gl.createFramebuffer(), z = gl.createRenderbuffer(); let f = plain, c = null; gl.bindFramebuffer(gl.FRAMEBUFFER, plain); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (many) { f = gl.createFramebuffer(); c = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); }
  gl.bindRenderbuffer(gl.RENDERBUFFER, z); if (many) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); forget(); return (buf = { key, t, f, plain, c, z, w, h, many, u0: 0, v0: 0, u1: 1, v1: 1 });
}
function dropPicture() { if (!buf) return; const gl = stage.gl; gl.deleteTexture(buf.t); gl.deleteFramebuffer(buf.plain); if (buf.f !== buf.plain) gl.deleteFramebuffer(buf.f); if (buf.c) gl.deleteRenderbuffer(buf.c); gl.deleteRenderbuffer(buf.z); buf = null; }
/** The picture of the lamp's view: what it can't see lies in shadow. */
function lampView() {
  const gl = stage.gl, n = quality.level > 2 ? 1024 : 640; if (shadow?.n === n) return shadow; dropShadow(); const t = gl.createTexture(), f = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); forget(); return (shadow = { t, f, n });
}
function dropShadow() { if (!shadow) return; stage.gl.deleteTexture(shadow.t); stage.gl.deleteFramebuffer(shadow.f); shadow = null; }
export function closeModels() { dropPicture(); dropShadow(); if (roomT) { stage.gl.deleteTexture(roomT.t); stage.gl.deleteFramebuffer(roomT.f); roomT = null; } }

/** A small copy of the camera's picture a few times a second, so that chrome and varnish mirror the player's own room. */
function mirrorRoom(now) {
  if (quality.level < 2 || now - roomAt < 180) return; const gl = stage.gl, n = 64; roomAt = now; const c = cameraPicture(); if (!c) return;
  if (!roomT) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, n, n); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); roomT = { t, f, p: program(FULL, HEAD + `in vec2 uv; uniform sampler2D s; uniform vec4 k; uniform vec2 v; out vec4 o; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=texture(s,(uv+vec2(float(i&1)-.5,float(i>>1)-.5)/128.)*v*k.xy+k.zw).rgb; o=vec4(c*.25,1.); }`), vao: gl.createVertexArray() }; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, roomT.f); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); gl.useProgram(roomT.p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.uniform4f(roomT.p.u.k, c.sx, c.sy, c.ox, c.oy); gl.uniform2f(roomT.p.u.v, stage.W, stage.H); gl.bindVertexArray(roomT.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, roomT.t); gl.generateMipmap(gl.TEXTURE_2D); forget();
}

/* ---------- drawing ---------- */
export const lens = { fixed: 0, get far() { return this.fixed || stage.H * 1.5; } };          // how far the player's eye is from the glass, in pixels
/** Where a point of the room (x, y, z) is seen on the screen, and how much bigger it looks there: [x, y, k] */
export function seen(x, y, z) { const D = lens.far, k = D / Math.max(D * 0.06, D - z), cx = stage.W / 2, cy = stage.H / 2; return [cx + (x - cx) * k, cy + (y - cy) * k, k]; }
// the lamp's own axes: right, up, and away from it (columns of a matrix that turns the room into its view)
const SUN = (() => { const L = [-0.449, 0.719, 0.53], n = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = n(L), r = n(x([0, 1, 0], l)), u = x(l, r); return new Float32Array([r[0], u[0], -l[0], r[1], u[1], -l[1], r[2], u[2], -l[2]]); })();
const FLAT = new Float32Array(4), CURVE = new Float32Array(4), curve = (b) => { if (!b) return FLAT; CURVE[0] = b[0]; CURVE[1] = b[1]; CURVE[2] = b[2]; CURVE[3] = b[3] || 0; return CURVE; }, mat = new Float32Array(9), A = new Float32Array(NAMES.length * 4), B = new Float32Array(NAMES.length * 4), linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
// what every material looks like by itself, and the powers for all 256 steps of a colour, worked out once
const A0 = new Float32Array(A.length), B0 = new Float32Array(B.length), LIN = Float32Array.from({ length: 256 }, (_, v) => linear(v)), AT = {}; NAMES.forEach((k, i) => { const [c, metal, rough, coat] = MATS[k]; AT[k] = i * 4; A0.set([c[0], c[1], c[2], metal], i * 4); B0.set([rough, coat, 0, 0], i * 4); });
function dyed(dye, glow, clear) {
  A.set(A0); B.set(B0); B[AT.glass + 3] = clear;
  if (dye) for (const k in dye) { const d = dye[k], i = AT[k]; if (d === undefined || i === undefined) continue; A[i] = LIN[(d >> 16) & 255]; A[i + 1] = LIN[(d >> 8) & 255]; A[i + 2] = LIN[d & 255]; }
  if (glow) for (const k in glow) { const i = AT[k]; if (i !== undefined) B[i + 2] = glow[k] || 0; }
}
/** Draws all of them into one picture and lays it over the screen.
 *  things = [{ m: model, part, x, y, z, size, Q (a quaternion, or nine numbers: where x, y and z go), dye: { paint: 0xrrggbb }, glow: { lamp: 3 }, ghost: [r, g, b, strength], alpha, tint: [r, g, b, amount], far: true = takes no part in the shadows, casts: false = gets shadows but throws none (long things like rails, they would make the shadows of the others coarse),
 *              skin: true = the finger under a ring, it hides what is behind it and only its shadow is seen. Parts that are cut stones (m.gems) are drawn by gems.js, drink: [r, g, b] = how much of each colour they swallow
 *              bend: [a, b, c, k] = a flat thing like paper is curved: y grows by a·x² + b·z² + c·x·z; k: a long thing like a rail follows a circle of radius 1/k, its middle at y = 1/k }, …]
 *              heat: [r, g, b, a] = light that comes through the grain, for coal and the like (only models with "grain" in their file)
 *  floor = { x, y, z, u, v, a }: the shadow on the ground around that point, u and v = its two directions (how far it reaches, y up).
 *  discs = [{ x, y, z, u, v, c: [r, g, b], a, turn, n }]: n blades in a blur, c = the colour of their tips
 *  among = { box: [x0, y0, x1, y1], draw(view, deep, lamp) }: something else that is drawn between the parts. Its shader gets view for its places in pixels and writes gl_FragDepth = (deep[0]/d+deep[1])*.5+.5 with d = 1 - z/lens.far
 *              (or real corners in space, like patte.js). The surroundings are texture 0, the room 1, the lamp's view 2; lamp = { sun, around, px, dark, room } says how to use them
 *  keep = { }: nothing gets on the screen, the picture is kept in there for draw(keep, keep.x, keep.y, keep.dw, keep.dh). For what doesn't move: it is worked out once instead of in every picture. dropKept() when it is over
 *  sweep = [where, how wide, how strong]: a band of light that runs over everything, from left to right, in pixels from the middle of the screen */
export function models(things, now, { alpha = 1, floor = null, discs = null, sweep = null, among = null, keep = null } = {}) {
  if (!things.length && !among) return; const gl = stage.gl, W = stage.W, H = stage.H, few = !things.length && !floor && !discs; flush(); warmUp(few); mirrorRoom(now);          // what is waiting goes first: building the programs would make it forget its picture
  const b = canvasFor(canvas.width, canvas.height), D = lens.far, wn = 0.06, wf = 5, a = -2 / (1 / wn - 1 / wf);
  // only the part of the picture where something is
  let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const t of things) { const p = t.m.parts[t.part], c = rotate(t.Q, p.mid), q = seen(t.x + c[0] * t.size, t.y - c[1] * t.size, t.z + c[2] * t.size), r = p.r * t.size * most3(t.Q) * q[2] * 1.12 + 3; x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r); }
  const flat = (f) => { for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = seen(f.x + f.u[0] * i + f.v[0] * j, f.y - f.u[1] * i - f.v[1] * j, f.z + f.u[2] * i + f.v[2] * j); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } }; if (floor) flat(floor); discs?.forEach(flat); if (among) { const [p, q, u, v] = among.box; x0 = Math.min(x0, p); y0 = Math.min(y0, q); x1 = Math.max(x1, u); y1 = Math.max(y1, v); }
  const s = b.w / W, X0 = Math.max(0, Math.floor(x0 * s)), Y0 = Math.max(0, Math.floor(y0 * s)), X1 = Math.min(b.w, Math.ceil(x1 * s)), Y1 = Math.min(b.h, Math.ceil(y1 * s)); if (X1 <= X0 || Y1 <= Y0) return;
  // first from the lamp, only the depth
  const solid = things.filter((t) => !t.ghost && !t.far && !t.skin && t.casts !== false), dark = quality.level > 1 && solid.length; let all = [0, 0, 0, 1];
  if (dark) {
    const L = lampView(); let c = [0, 0, 0], n = 0, r = 1; const at = solid.map((t) => { const p = t.m.parts[t.part], q = rotate(t.Q, p.mid); return [t.x + q[0] * t.size, -(t.y - q[1] * t.size), t.z + q[2] * t.size, p.r * t.size * most3(t.Q)]; });
    for (const q of at) { const w = q[3]; c[0] += q[0] * w; c[1] += q[1] * w; c[2] += q[2] * w; n += w; } c = c.map((v) => v / n); for (const q of at) r = Math.max(r, Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) + q[3]); all = [...c, r * 1.02];
    gl.bindFramebuffer(gl.FRAMEBUFFER, L.f); gl.viewport(0, 0, L.n, L.n); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(D_.p); gl.uniformMatrix3fv(D_.u.sun, false, SUN); gl.uniform4fv(D_.u.around_, all); let vao = null;
    for (const t of solid) { if (t.m.vao !== vao) { vao = t.m.vao; gl.bindVertexArray(vao); gl.uniform1f(D_.u.half_, t.m.half); } gl.uniformMatrix3fv(D_.u.Q, false, matrix(t.Q, mat)); gl.uniform4f(D_.u.at, t.x, t.y, t.z, t.size); gl.uniform4fv(D_.u.bend, curve(t.bend)); const p = t.m.parts[t.part]; gl.drawElements(gl.TRIANGLES, p.solid[1], gl.UNSIGNED_SHORT, p.solid[0] * 2); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.BLEND);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.enable(gl.SCISSOR_TEST); gl.scissor(X0, Y0, X1 - X0, Y1 - Y0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  let vao = null, look = null, lit = null, flip = false, plain = false, dim = -1; const known = new Set();
  const use = (p) => { P = p; gl.useProgram(p.p); vao = look = lit = null; plain = false; dim = -1; if (known.has(p)) return; known.add(p); gl.uniform4f(p.u.eye, W / 2, H / 2, D, 0); gl.uniform2f(p.u.deep, a, 1 - a / wf); gl.uniform1i(p.u.sky, 0); gl.uniform1i(p.u.cam, 1); gl.uniform1i(p.u.sh, 2); gl.uniform1i(p.u.lamps, 3); gl.uniformMatrix3fv(p.u.sun, false, SUN); gl.uniform4fv(p.u.around_, all); gl.uniform1f(p.u.px, dark ? 1.1 / shadow.n : 0); gl.uniform1f(p.u.room, roomT && quality.level > 1 ? 0.8 : 0); if (sweep) gl.uniform3fv(p.u.sweep, sweep); else gl.uniform3f(p.u.sweep, 0, 1, 0); };
  if (!few) use(plainP); for (const [i, kind, t] of [[3, gl.TEXTURE_CUBE_MAP, lamps || sky], [2, gl.TEXTURE_2D, dark ? shadow.t : null], [1, gl.TEXTURE_2D, roomT ? roomT.t : null], [0, gl.TEXTURE_CUBE_MAP, sky]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind, t); } gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW);
  const plane = (p, f, x) => { gl.useProgram(p.p); gl.bindVertexArray(none); gl.uniform4f(p.u.eye, W / 2, H / 2, D, 0); gl.uniform2f(p.u.deep, a, 1 - a / wf); gl.uniform4f(p.u.at, f.x, f.y, f.z, 0); gl.uniform3f(p.u.U_, f.u[0], -f.u[1], f.u[2]); gl.uniform3f(p.u.V_, f.v[0], -f.v[1], f.v[2]); gl.uniform1f(p.u.a, f.a); x(p.u); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); };
  if (floor && dark) { gl.disable(gl.DEPTH_TEST); plane(floorP, floor, (u) => { gl.uniform1i(u.sh, 2); gl.uniform1f(u.px, 9 / 1024); gl.uniformMatrix3fv(u.sun, false, SUN); gl.uniform4fv(u.around_, all); }); gl.enable(gl.DEPTH_TEST); gl.useProgram(P.p); }
  const set = (t) => {
    const p = t.m.grain ? grainP : plainP; if (p !== P) use(p); if (t.m.vao !== vao) { vao = t.m.vao; gl.bindVertexArray(vao); gl.uniform1f(P.u.half_, t.m.half); }
    if (look !== (t.dye || 0) || lit !== (t.glow || 0)) { look = t.dye || 0; lit = t.glow || 0; dyed(t.dye, t.glow, 0.32); gl.uniform4fv(P.u.A, A); gl.uniform4fv(P.u.B, B); }
    gl.uniformMatrix3fv(P.u.Q, false, matrix(t.Q, mat)); gl.uniformMatrix3fv(P.u.R, false, t.Q.length === 9 ? upright(mat, nor) : mat); if (flipped(t.Q) !== flip) { flip = !flip; gl.frontFace(flip ? gl.CCW : gl.CW); } gl.uniform4f(P.u.at, t.x, t.y, t.z, t.size); gl.uniform3fv(P.u.mid, t.m.parts[t.part].mid); const k = dark && !t.far ? 0.92 : 0; if (k !== dim) gl.uniform1f(P.u.dark, (dim = k));
    const b = t.bend, g = t.ghost, c = t.tint, h = t.heat, al = t.alpha ?? 1, was = plain; plain = !b && !g && !c && !h && al === 1; if (was && plain) return;                 // most parts have none of these, and then nothing has to be sent again
    gl.uniform4fv(P.u.bend, curve(b)); if (g) gl.uniform4f(P.u.ghost, g[0], g[1], g[2], g[3]); else gl.uniform4f(P.u.ghost, 0, 0, 0, 0); if (c) gl.uniform4f(P.u.tint, c[0], c[1], c[2], c[3]); else gl.uniform4f(P.u.tint, 0, 0, 0, 0); gl.uniform1f(P.u.al, al); if (p === grainP) { if (h) gl.uniform4f(P.u.heat, h[0], h[1], h[2], h[3]); else gl.uniform4f(P.u.heat, 0, 0, 0, 0); }
  }, run = ([at, n]) => n && gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at * 2);
  for (const t of things) if (t.skin) { set(t); run(t.m.parts[t.part].solid); }
  let cut = null; for (const t of things) if (!t.ghost && !t.skin) { if (t.m.gems?.[t.part]) { (cut ||= []).push({ t, Q: matrix(t.Q, new Float32Array(9)) }); continue; } set(t); run(t.m.parts[t.part].solid); }
  if (cut) { if (flip) { flip = false; gl.frontFace(gl.CW); } gems.drawGems(cut, { W, H, D, deep: [a, 1 - a / wf], sky }); use(P); }
  if (among) { gl.disable(gl.CULL_FACE); among.draw([2 / W, 2 / H, -1, -1], [a, 1 - a / wf], { sun: SUN, around: all, px: dark ? 1.1 / shadow.n : 0, dark: !!dark, room: roomT && quality.level > 1 ? 0.8 : 0 }); gl.enable(gl.CULL_FACE); if (flip) { flip = false; gl.frontFace(gl.CW); } if (!few) use(P); }
  // glass lies over the rest and hides nothing behind it
  gl.depthMask(false); for (const t of things) if (!t.ghost && t.m.parts[t.part].glass[1]) { set(t); run(t.m.parts[t.part].glass); }
  // ghosts: first only their depth, so that the insides don't show
  for (const t of things) if (t.ghost) { const p = t.m.parts[t.part]; set(t); gl.depthMask(true); gl.colorMask(false, false, false, false); run([p.solid[0], p.solid[1] + p.glass[1]]); gl.colorMask(true, true, true, true); gl.depthMask(false); run([p.solid[0], p.solid[1] + p.glass[1]]); }
  if (discs) { gl.depthMask(false); for (const d of discs) plane(discP, d, (u) => { gl.uniform4f(u.c, d.c[0], d.c[1], d.c[2], 1); gl.uniform1f(u.turn, d.turn); gl.uniform1f(u.n, d.n); }); }
  gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.bindVertexArray(null);
  if (b.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.plain); gl.blitFramebuffer(X0, Y0, X1, Y1, X0, Y0, X1, Y1, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); } else gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
  gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, b.w, b.h); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); forget();
  if (keep) { if (keep.key !== b.key) { dropKept(keep); keep.key = b.key; keep.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, keep.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, b.w, b.h); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.plain); gl.bindTexture(gl.TEXTURE_2D, keep.t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, X0, Y0, X0, Y0, X1 - X0, Y1 - Y0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); forget(); }
  // one pixel less on every side: next to the wiped part still lies the last picture
  const e0 = X0 + (X0 > 0), f0 = Y0 + (Y0 > 0), e1 = X1 - (X1 < b.w), f1 = Y1 - (Y1 < b.h); if (keep) { Object.assign(keep, { u0: e0 / b.w, v0: f0 / b.h, u1: e1 / b.w, v1: f1 / b.h, w: e1 - e0, h: f1 - f0, x: (e0 + e1) / 2 / s, y: (f0 + f1) / 2 / s, dw: (e1 - e0) / s, dh: (f1 - f0) / s }); return; }
  draw({ t: b.t, u0: e0 / b.w, v0: f0 / b.h, u1: e1 / b.w, v1: f1 / b.h, w: e1 - e0, h: f1 - f0 }, (e0 + e1) / 2 / s, (f0 + f1) / 2 / s, (e1 - e0) / s, (f1 - f0) / s, 0, alpha); flush();
}
export function dropKept(k) { if (k?.t) stage.gl.deleteTexture(k.t); if (k) k.t = k.key = null; }

/* ---------- turning: quaternions [x, y, z, w] ---------- */
export const about = (x, y, z, a) => { const s = Math.sin(a / 2) / (Math.hypot(x, y, z) || 1); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
/** First b, then a. */
export const after = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export function between(a, b, t) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } const r = a.map((v, i) => v + (b[i] * s - v) * t), l = Math.hypot(...r) || 1; return r.map((v) => v / l); }
export function rotate(q, v) { if (q.length === 9) return [q[0] * v[0] + q[3] * v[1] + q[6] * v[2], q[1] * v[0] + q[4] * v[1] + q[7] * v[2], q[2] * v[0] + q[5] * v[1] + q[8] * v[2]]; const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; }
// Q may also be nine numbers: where the model's own x, y and z go. So a part can be made longer, wider or mirrored, to fit something that was measured.
const nor = new Float32Array(9), most3 = (q) => (q.length === 9 ? Math.max(Math.hypot(q[0], q[1], q[2]), Math.hypot(q[3], q[4], q[5]), Math.hypot(q[6], q[7], q[8])) : 1);
const flipped = (q) => q.length === 9 && q[0] * (q[4] * q[8] - q[5] * q[7]) + q[1] * (q[5] * q[6] - q[3] * q[8]) + q[2] * (q[3] * q[7] - q[4] * q[6]) < 0;
/** How directions (not places) are turned by such a matrix. */
function upright(q, o) { const s = flipped(q) ? -1 : 1; for (let i = 0; i < 3; i++) { const a = ((i + 1) % 3) * 3, b = ((i + 2) % 3) * 3; o[i * 3] = s * (q[a + 1] * q[b + 2] - q[a + 2] * q[b + 1]); o[i * 3 + 1] = s * (q[a + 2] * q[b] - q[a] * q[b + 2]); o[i * 3 + 2] = s * (q[a] * q[b + 1] - q[a + 1] * q[b]); } return o; }
function matrix(q, m) { if (q.length === 9) { m.set(q); return m; } const [x, y, z, w] = q; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y + z * w); m[2] = 2 * (x * z - y * w); m[3] = 2 * (x * y - z * w); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z + x * w); m[6] = 2 * (x * z + y * w); m[7] = 2 * (y * z - x * w); m[8] = 1 - 2 * (x * x + y * y); return m; }
const UP = about(1, 0, 0, -Math.PI / 2);              // a model's z goes up on the screen, its y away from the player
/** yaw 0 = we look at its back, half a turn = at its front; tip = how much we look from above; lean = to the side */
export const facing = (yaw, tip = 0.2, lean = 0) => after(about(1, 0, 0, tip), after(about(0, 0, 1, lean), after(about(0, 1, 0, yaw), UP)));

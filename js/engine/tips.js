// Where exactly do the fingers end in the camera's picture that is shown? outline.js knows it from a picture that is a little older, and what is worn on a fingertip shows every pixel that is missing. So the graphics chip looks once
// more, on the clean cut-out of the hand (cleanHand() in edge.js): around every fingertip it goes from the middle to both sides and to the end until the hand is over, moves the tip there and looks again. The answer stays on the chip, in a picture of
// 5 points that a vertex shader reads, so nothing comes late.
import { stage, program, HEAD, FULL, into, forget, warm, pic } from "./gl.js";

export const MANY = 5; let P = null, out = null, broken = false; const A = new Float32Array(MANY * 4), R = new Float32Array(MANY);
function build() {
  const gl = stage.gl; if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no fine colours");
  P = program(FULL, HEAD + `uniform vec4 a[${MANY}], box; uniform float r[${MANY}]; uniform sampler2D s; out vec4 o;
    float h(vec2 p){ vec2 u=(p-box.xy)/box.zw; return u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1. ? 0. : smoothstep(.32,.62,textureLod(s,u,0.).a); }
    float end(vec2 p, vec2 d, float step, int most){ float was=h(p); if(was<.5) return -1.; for(int i=1;i<=most;i++){ float v=h(p+d*step*float(i)); if(v<.5 && h(p+d*step*(float(i)+.6))<.5) return (float(i)-1.+(was-.5)/max(was-v,.01))*step; was=v; } return -1.; }
    void main(){ int i=int(gl_FragCoord.x); vec2 c=a[i].xy, u=a[i].zw, n=vec2(-u.y,u.x); float R=r[i], turn=0., side=0., far=0.; o=vec4(0.); if(R<1.5) return;
      for(int k=0;k<2;k++){ float w=0., x=0.; for(int j=0;j<3;j++) for(int m=0;m<17;m++){ float z=(float(m)-8.)*.17*R, v=h(c+u*(float(j)*.6-1.5)*R+n*z); w+=v; x+=v*z; } if(w>6.) c+=n*x/w; }            // roughly into the middle of the finger
      for(int go=0;go<2;go++){
        // across: at four places to both sides. A side where the next finger touches has no edge: then the other one alone counts
        float W=.02, T=0., TT=.25, X=0., XT=0.; for(int j=0;j<4;j++){ float t=float(j)*.5-1.7; vec2 q=c+u*t*R; float b=end(q,n,.1*R,17), e=end(q,-n,.1*R,17), w=0., m=0.; if(b>=0.&&e>=0.){ float g=(b+e)*.5/R; if(g>.55&&g<1.6){ w=1.; m=(b-e)*.5; } } else if(b>=0.){ w=.4; m=b-R; } else if(e>=0.){ w=.4; m=R-e; } if(abs(m)>1.1*R) w=0.; W+=w; T+=w*t; TT+=w*t*t; X+=w*m; XT+=w*m*t; }
        float D=W*TT-T*T, k=(W*XT-T*X)/D, x=(TT*X-T*XT)/D; side=W/4.; if(W>.7){ c+=n*x; float f=clamp(k/R,-.3,.3)*.8; u=normalize(u+n*f); n=vec2(-u.y,u.x); turn+=f; }
        // to the end: on five lines side by side, it is round
        float g=0., z=0.; for(int j=0;j<5;j++){ float q=(float(j)-2.)*.25, e=end(c+(n*q-u*.9)*R,u,.11*R,32); if(e>=0.){ g+=1.; z+=e-.9*R-(sqrt(1.-q*q)-.1)*R; } } far=g/5.; if(g>2.5) c+=u*clamp(z/g,-1.5*R,1.5*R); }
      float sure=smoothstep(.15,.4,side)*smoothstep(.4,.7,far); vec2 d=c-a[i].xy; if(length(d)>2.2*R) sure=0.; o=vec4(d,turn,1.)*sure; }`);
  const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, MANY, 1); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; into(null); if (!good) throw new Error("no room for the fingertips"); out = { t, f, w: MANY, h: 1, vw: 1, vh: 1 };
}
/** Builds everything while a game is loading. */
export function openTips() { if (broken || P) return; try { build(); warm(() => tips([[9, 9, 0, 1, 4]], { t: pic.white.t, box: [0, 0, 20, 20] })); } catch (e) { broken = true; P = null; console.warn(e); } }
/** list: for up to five fingertips [x, y, ux, uy, R]: the middle of the round end as far as it is known, the way the finger points, how wide it is (half). hand: what cleanHand() of edge.js gives.
 *  Gives a picture with one point for each of them: how far it really lies from there (x, y in px), how much the finger is turned more, how sure that is (the first three are 0 where nothing was found). Null when the phone can't do it. */
export function tips(list, hand) {
  if (!P || broken || !hand) return null; const gl = stage.gl; R.fill(0); list.forEach((q, i) => { A.set(q.slice(0, 4), i * 4); R[i] = q[4]; });
  into(out); gl.disable(gl.BLEND); gl.useProgram(P.p); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hand.t); gl.uniform1i(P.u.s, 0); gl.uniform4fv(P.u.box, hand.box); gl.uniform4fv(P.u.a, A); gl.uniform1fv(P.u.r, R); gl.drawArrays(gl.TRIANGLES, 0, 3); into(null); gl.enable(gl.BLEND); forget(); return out.t;
}
/** For tools: the same as numbers. */
export function tipRows() { if (!out) return null; const gl = stage.gl, b = new Float32Array(MANY * 4); into(out); gl.readPixels(0, 0, MANY, 1, gl.RGBA, gl.FLOAT, b); into(null); return Array.from({ length: MANY }, (_, i) => [...b.slice(i * 4, i * 4 + 4)]); }

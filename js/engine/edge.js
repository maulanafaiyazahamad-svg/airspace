// The player's own hand in front of things, cut out point by point. learned.js says for the very picture of the camera that is shown what in it is hand; here that is taken out of everything drawn on the screen so far,
// so that the picture shows there. Between two points of that answer the edge is a smooth line, so it is as fine as the screen. A phone whose chip can't do that gets the outline as outline.js has measured it.
import { stage, program, HEAD, into, forget, warm, pic, cameraPicture, viewUniform, cutOut } from "./gl.js";
import { quality, spare } from "./quality.js";
import { coming, beforeNew } from "./mirror.js";
import { silhouette, fit, seeWith } from "./outline.js";
import { openLearned, handIn, lookFirst, lookRest } from "./learned.js";

export const knobs = { lo: 0.32, hi: 0.62, lines: false };  // so sure a point has to be: from here on it begins to show, from there on it is whole. lines: as on a phone that can't do it (for tools)
const slow = () => (quality.level < 2 ? 7 : 12);              // ms for one look at the hand: a chip that needs longer would stutter with it. A weak phone has the rest of the picture to draw too, so it may take less
let P = null, out = null, shown = null, opening = null, job = null, busy = 0; const was = new Float32Array(42), soon = new Float32Array(42);
/** Gets everything ready, so that nothing stops when the hand comes in front of something for the first time. pause(): waits until there is time, for the home screen; a game that opens calls it without and waits for the promise. */
export function openEdge(pause) { out = shown = job = null; if (tired()) return Promise.resolve(false); const l = openLearned(pause); return (opening ||= l.then(async (ok) => { if (!ok) { opening = null; return false; } if (pause) await pause(); make(); return !!P; })); }
function make() {
  P = program(HEAD + `uniform vec4 view, box; out vec2 uv; void main(){ uv=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((box.xy+uv*box.zw)*view.xy+view.zw,0.,1.); }`, HEAD + `in vec2 uv; uniform sampler2D s; uniform vec2 h; out vec4 o; void main(){ o=vec4(0.,0.,0.,smoothstep(h.x,h.y,texture(s,uv).a)); }`);
  const some = Array.from({ length: 21 }, (_, i) => [200 + ((i + 3) >> 2) * 12, 500 - i * 9]), one = () => (out = handIn(some, pic.white.t, { sx: 1 / stage.W, sy: 1 / stage.H, ox: 0, oy: 0 }, quality.level)), wait = () => { into(null); stage.gl.readPixels(0, 0, 1, 1, stage.gl.RGBA, stage.gl.UNSIGNED_BYTE, new Uint8Array(4)); };
  warm(() => { one(); hole(); wait(); edgeTime.ms = 1e9; for (let k = navigator.webdriver ? 4 : 0; k < 5 && edgeTime.ms > slow(); k++) { const t = performance.now(); one(); one(); one(); wait(); edgeTime.ms = Math.min(edgeTime.ms, (performance.now() - t) / 3); } }); out = null;        // more than once: a chip that has slept needs a moment to wake up
  if (edgeTime.ms > slow() && !navigator.webdriver) P = null;        // a test has no graphics chip
}
/** How long one look at the hand takes on this phone, for the page "Jaanch". */
export const edgeTime = { ms: 0, whole: 0, halves: 0, get on() { return !!P; } };       // whole, halves: so many looks were done in one go, so many shared out
// One look is done for every picture of the camera, and the screen shows each of them about twice. So the work is shared out: while a picture is on the screen for the second time, the first half of the look at the next one is done
// (mirror.js knows which one that is, and mostly where the hand is in it). When it comes, only the other half is missing.
const near = (p, q) => { const far = 0.05 * Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]) + 0.5; for (let i = 0; i < 21; i++) if (Math.abs(p[i][0] - q[i * 2]) > far || Math.abs(p[i][1] - q[i * 2 + 1]) > far) return false; return true; }, keep = (p, q) => { for (let i = 0; i < 21; i++) { q[i * 2] = p[i][0]; q[i * 2 + 1] = p[i][1]; } };
function look(cam) {
  const p = fit.seen; if (cam.at === shown && near(p, was)) { if (busy !== stage.t && !job) ahead(cam); return out; }        // it has been looked at already
  if (job === cam.at && near(p, soon)) { was.set(soon); out = lookRest(quality.level); edgeTime.halves++; } else { keep(p, was); out = handIn(p, cam.t, cam, quality.level); edgeTime.whole++; } job = null; shown = cam.at; busy = stage.t; return out;
}
function ahead(cam, n = coming()) { if (!n) return false; keep(n.pts, soon); if (!lookFirst(n.pts, n.t, { ...cam, t: n.t })) return false; job = n.at; busy = stage.t; return true; }
// Nobody knew yet where the hand is in the picture that is due now: then the one before it stays for one more picture of the screen, and only the first half is done. Not on a screen that is hardly faster than the camera.
beforeNew((due, all, old) => {
  if (!P || knobs.lines || !fit.on || stage.t - busy > 120 || quality.frame > 22 || due.at - old.at > 90) return due;
  if (job) return all.find((q) => q.at === job && q.at > old.at && q.at < due.at) || due;
  const cam = cameraPicture(); return cam && ahead(cam, coming(due)) ? old : due;
});
// A phone that can't keep up although it draws as little as it can does without, and that is remembered for some days.
const KEY = "shahzad.kaat", tired = () => { try { return +localStorage.getItem(KEY) > Date.now(); } catch { return false; } };
if (!navigator.webdriver) spare.add(() => { if (!P || knobs.lines || edgeTime.ms < (quality.level ? 6 : 2.5) || stage.t - busy > 300) return false; P = null; try { localStorage.setItem(KEY, Date.now() + 4 * 864e5); } catch {} return true; });
function hole() {
  if (!out) return; const gl = stage.gl, u = P.u; gl.bindVertexArray(null); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.uniform1i(u.s, 0); gl.uniform4fv(u.box, out.box); gl.uniform2f(u.h, knobs.lo, knobs.hi); viewUniform(u.view);
  gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, null); forget();
}
/** The hand cut out of the shown picture, without touching the screen: { t: a picture whose alpha says how much of the hand is at every point (.47: its edge), box: the place on the screen it belongs to [x, y, wide, high] }. Null when nothing is known. outline.js measures on it, and so do nails (tips.js). */
export function cleanHand() { if (!P || knobs.lines || !fit.on) return null; const cam = cameraPicture(); return cam ? look(cam) : null; }
cleanHand.ready = () => !!P && !knobs.lines; seeWith(cleanHand);
/** Takes the player's hand out of everything drawn on the screen so far: the hand is in front of it. What still belongs behind goes under(). Needs mirror() and outline() in every frame. */
export function cutHand() { if (!fit.on) return; if (cleanHand()) hole(); else cutOut(silhouette()); }
/** The next cutHand() looks at everything anew, even if it is the same picture. For tools. */
export function fresh() { shown = job = null; }

// For things that are worn on the hand. The tracker always answers a little late: by then the camera shows the next
// pictures, and whatever is drawn on the hand slides about on it. So the camera pictures are kept for a moment, and the
// stage shows the one for which the place of the hand is known. Everything comes a little late, but nothing slips.
import { hand, video, view, eachFrame } from "../core.js";
import { stage, fit, draw, forget, lateCamera, cameraTexture, cameraPicture } from "./gl.js";
import { ptr, handOf, tipOf } from "./pointer.js";

const KEEP = 9, N = 21;
// how late the picture may be at most, and how many seconds of the way the hand may be guessed ahead. What is worn must sit exactly, what is played with must be quick.
export const waits = { worn: { longest: 0.42, ahead: 0 }, play: { longest: 0.2, ahead: 0.06 } }; let quick = waits.worn;
let shots = [], sights = [], off = null, latency = 0.05, delay = 0.09, every = 0.05, lastTake = 0, lastVideo = -1, facing = "";
/** The hand as it is in the picture that is shown now. */
export const worn = {
  on: false, seen: 0, at: 0,               // seconds since it came; the time of the picture
  pts: Array.from({ length: N }, () => [0, 0]),
  world: null,                             // the same points in space, if known
  right: true,                             // a right hand (as the tracker names it)
  vx: 0, vy: 0,                            // how fast the palm moves, px/s
  a: 0,                                    // fades in and out with the hand
};
// Some phones can show the camera's picture on the page but hand over nothing but black when it is to become a texture. Then it takes the way over a canvas, which costs a little more.
let detour = null, looks = 0; try { if (localStorage.getItem("shahzad.detour") === "1") detour = document.createElement("canvas"); } catch {}
function source() { if (!detour) return video; const k = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight)); detour.width = Math.round(video.videoWidth * k); detour.height = Math.round(video.videoHeight * k); detour.getContext("2d").drawImage(video, 0, 0, detour.width, detour.height); return detour; }
function black(gl, t) {
  const f = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING), d = new Uint8Array(4); let all = 0, own = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING); if (ok) for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { gl.readPixels((video.videoWidth * i) >> 2, (video.videoHeight * j) >> 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); all += d[0] + d[1] + d[2]; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.deleteFramebuffer(f); if (!ok || all > 30) return false;
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 4; x.drawImage(video, 0, 0, 4, 4); x.getImageData(0, 0, 4, 4).data.forEach((v, i) => { if (i % 4 < 3) own += v; }); return own > 16 * 3 * 12;
}
function take(now) {
  if (!video.videoWidth || video.readyState < 2 || now - lastTake < Math.max(22, delay * 145)) return;       // a camera with 60 pictures a second: every second one; fewer still where they have to be kept for long
  if (facing !== view.facing) { facing = view.facing; shots.forEach((s) => (s.at = 0)); sights = []; }
  const gl = stage.gl, s = shots.length < KEEP ? { t: cameraTexture(), w: 0, h: 0, at: 0 } : shots.shift();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source()); s.w = video.videoWidth; s.h = video.videoHeight; s.at = now; } catch { s.at = 0; }
  if (!detour && ++looks < 40 && looks % 13 === 1 && s.at) try { if (black(gl, s.t)) { detour = document.createElement("canvas"); localStorage.setItem("shahzad.detour", "1"); } } catch {}
  shots.push(s); lastTake = now; lastVideo = video.currentTime; forget();
}
function sighting(type) {
  if (type !== "frame") return;
  const last = sights[sights.length - 1], t = hand.detT; if (last && t <= last.t) return;
  if (last && t - last.t < 500) every += ((t - last.t) / 1000 - every) * 0.15;
  const l = Math.max(0, (performance.now() - t) / 1000); latency += (l - latency) * (l > latency ? 0.35 : 0.04);
  sights.push({ t, p: hand.raw.map((q) => [q[0], q[1]]), w: hand.world, side: hand.side }); if (sights.length > 12) sights.shift();
}
/** play = true: ptr is the hand of the shown picture as well, see front.js. fast: a game in which the hand has to be quick, so the picture is less late and the hand in it is guessed a little ahead (tools/khiladi/lag.js). */
export function openMirror(play = false, fast = play) { closeMirror(); stage.camera = true; fit(); eachFrame.add(take); off = hand.on(sighting); worn.on = false; worn.a = worn.seen = 0; quick = waits[fast ? "play" : "worn"]; if (play) handOf(pick); }
export function closeMirror() { if (stage.camera) { stage.camera = false; fit(); } handOf(null); eachFrame.delete(take); off?.(); off = null; lateCamera(null); now_ = null; picked = -1; const gl = stage.gl; shots.forEach((s) => gl.deleteTexture(s.t)); shots = []; sights = []; }

const heavy = new Float64Array(16);                        // how much every sighting counts
/** Where every point of the hand was at time t (written to pts): a straight line laid through the sightings around it, over a longer time while a point rests, so that it doesn't tremble. */
function estimate(t, pts = worn.pts) {
  const n = sights.length, last = sights[n - 1]; let near = 0; for (let k = 1; k < n; k++) if (Math.abs(sights[k].t - t) < Math.abs(sights[near].t - t)) near = k;
  if (Math.abs(sights[near].t - t) > (hand.present && t > last.t ? 800 : Math.max(170, every * 1700))) return null;      // a tracker that is slow has not lost the hand
  t = Math.min(t, last.t + 90); const a = sights[Math.max(0, near - 1)], b = sights[Math.min(n - 1, near + 1)], gap = Math.max(20, b.t - a.t) / 1000, S = sights[near].p, size = Math.hypot(S[9][0] - S[0][0], S[9][1] - S[0][1]) || 1;
  const whole = Math.hypot(b.p[0][0] + b.p[9][0] - a.p[0][0] - a.p[9][0], b.p[0][1] + b.p[9][1] - a.p[0][1] - a.p[9][1]) / 2 / gap / size;
  let laid = -1; for (let i = 0; i < N; i++) {
    const v = Math.max(whole, Math.hypot(b.p[i][0] - a.p[i][0], b.p[i][1] - a.p[i][1]) / gap / size), k = Math.max(0, Math.min(1, (v - 0.15) / 0.9)), f = k * k * (3 - 2 * k), sigma = 130 + (18 + every * 330 - 130) * f;
    let s0 = 0, s1 = 0, s2 = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    if (sigma !== laid) { laid = sigma; for (let j = 0; j < n; j++) heavy[j] = Math.exp(-0.5 * ((sights[j].t - t) / sigma) ** 2); }        // a hand that rests or flies has the same for all of its points
    for (let j = 0; j < n; j++) { const w = heavy[j]; if (w < 1e-4) continue; const q = sights[j], d = q.t - t; s0 += w; s1 += w * d; s2 += w * d * d; x0 += w * q.p[i][0]; x1 += w * d * q.p[i][0]; y0 += w * q.p[i][1]; y1 += w * d * q.p[i][1]; }
    const e = pts[i]; if (s0 < 1e-4) { e[0] = S[i][0]; e[1] = S[i][1]; continue; }
    const r = s2 + s0 * sigma * sigma * (0.02 + 0.9 * (1 - f)), D = s0 * r - s1 * s1; e[0] = (r * x0 - s1 * x1) / D; e[1] = (r * y0 - s1 * y1) / D;
  }
  if (pts === worn.pts) { worn.vx = (b.p[9][0] - a.p[9][0]) / gap; worn.vy = (b.p[9][1] - a.p[9][1]) / gap; }
  return sights[near];
}
/** The hand of the shown picture, to play with: like ptr, but it lies exactly on the hand that is seen, and it is very steady. For games that have time (it is as late as the picture). */
export const lag = { on: false, pts: worn.pts, tip: [0, 0], gx: 0, gy: 0, vx: 0, vy: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, size: 100, grab: false, down: false, up: false, every: 0.05, exact: true };
function follow(dt) {
  lag.down = lag.up = false; const was = lag.on; lag.on = worn.on; if (!worn.on && ptr.on && ptr.grab && was) { lag.on = true; lag.vx = lag.vy = lag.cvx = lag.cvy = 0; return; } if (!worn.on) { lag.up = lag.grab; lag.grab = false; return; } const P = worn.pts, f = ptr._f || 0, kx = (P[5][0] + P[9][0] + P[13][0] + P[17][0]) / 4, ky = (P[5][1] + P[9][1] + P[13][1] + P[17][1]) / 4, px = (P[4][0] + P[8][0]) / 2, py = (P[4][1] + P[8][1]) / 2, x = px + (kx - px) * f, y = py + (ky - py) * f, k = was ? Math.min(1, dt * 14) : 0;
  if (was && dt > 0) { lag.vx += ((x - lag.gx) / dt - lag.vx) * k; lag.vy += ((y - lag.gy) / dt - lag.vy) * k; } else lag.vx = lag.vy = 0; lag.gx = x; lag.gy = y; lag.cx = (P[0][0] + kx * 4) / 5; lag.cy = (P[0][1] + ky * 4) / 5; lag.cvx = worn.vx; lag.cvy = worn.vy; lag.every = ptr.every;
  const size = Math.hypot(P[9][0] - P[0][0], P[9][1] - P[0][1]) || 1; lag.size = was ? lag.size + (size - lag.size) * Math.min(1, dt * 10) : size; tipOf(P, lag.size, lag.tip); const g = ptr.on && ptr.grab; if (g !== lag.grab) { lag.grab = g; lag[g ? "down" : "up"] = true; }
}
let picked = -1, now_ = null, keeper = null;               // the frame for which the picture was chosen, and that picture
/** edge.js may need one more moment before a new picture is shown: f(the one that is due, all of them, the one that is shown) says which one it is to be. */
export const beforeNew = (f) => (keeper = f);
function pick(now, dt) {
  if (picked === now) return worn; picked = now; if (now - lastTake > 200 && video.currentTime !== lastVideo) take(now);              // nobody asks for pictures (the scripted hand of the tests)
  const want = Math.max(0.03, Math.min(quick.longest, latency + every * 0.55 - quick.ahead)), step = dt * 0.15; delay += Math.max(-step, Math.min(step, want - delay));
  const T = now - delay * 1000; let s = null; for (const q of shots) if (q.at && (q.at <= T || !s)) s = q;
  if (keeper && s && worn.on && now_?.at && s !== now_ && shots.includes(now_)) s = keeper(s, shots, now_);
  lateCamera(s); now_ = s; const seen = s && sights.length ? estimate(s.at) : null;
  if (seen) {
    if (!worn.on) { worn.on = true; worn.seen = 0; worn.world = null; } worn.at = s.at; worn.right = seen.side !== "Left";
    if (seen.w) { const k = worn.world ? 1 - Math.exp(-dt / 0.05) : 1; worn.world ||= seen.w.map((q) => q.slice()); for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) worn.world[i][j] += (seen.w[i][j] - worn.world[i][j]) * k; } else worn.world = null;
  } else worn.on = false;
  worn.seen += worn.on ? dt : 0; worn.a += ((worn.on ? 1 : 0) - worn.a) * Math.min(1, dt * (worn.on ? 12 : 16)); return worn;
}
/** Shows the picture that belongs to the known hand and works out where the hand is in it. Call it first in every frame. Returns false while there is no picture yet, or the picture. With quiet = true it isn't drawn: then draw what it returns over the whole stage in under(), behind everything. */
export function mirror(now, dt, quiet = false) {
  pick(now, dt); follow(dt); const c = now_ && cameraPicture(); if (!c) return false;
  const pic = { t: c.t, u0: c.ox, v0: c.oy, u1: c.ox + stage.W * c.sx, v1: c.oy + stage.H * c.sy, w: 1, h: 1 }; if (!quiet) draw(pic, stage.W / 2, stage.H / 2, stage.W, stage.H); return pic;
}
const next = { t: null, at: 0, pts: Array.from({ length: N }, () => [0, 0]) };
/** The picture that is shown next (or s, one that is due), and where the hand is in it: { t, at, pts }. Null while that isn't known well enough. */
export function coming(s = now_ && worn.on ? shots[shots.indexOf(now_) + 1] : null) {
  if (!s?.at || !now_ || s.w !== now_.w || s.h !== now_.h || !sights.length) return null;
  const ahead = Math.max(0, s.at - sights[sights.length - 1].t) / 1000, size = Math.hypot(worn.pts[9][0] - worn.pts[0][0], worn.pts[9][1] - worn.pts[0][1]); if (ahead * Math.hypot(worn.vx, worn.vy) > 0.1 * size) return null;      // the tracker hasn't seen it there yet, and it moves fast
  if (!estimate(s.at, next.pts)) return null; next.t = s.t; next.at = s.at; return next;
}
export const late = () => ({ delay: Math.round(delay * 1000), latency: Math.round(latency * 1000), every: Math.round(every * 1000), shots: shots.length });

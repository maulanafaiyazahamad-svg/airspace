// Camera + hand tracking shared by every mode.
// The tracker looks at the camera in a worker; rendering runs at screen refresh and
// predicts the hand forward from its filtered velocity, so motion feels instant.
import { bytes, bitmap } from "./engine/assets.js";
import { TEXTS } from "./files.js";

export const video = document.getElementById("cam");
export const view = { W: innerWidth, H: innerHeight, dpr: Math.min(devicePixelRatio || 1, 1.5), facing: "environment" };
addEventListener("resize", () => { view.W = innerWidth; view.H = innerHeight; });
/** How sharp the robot and the keyboard are drawn. 1.5 is as good as it gets on a phone. */
export function sharpness(d) { view.dpr = Math.min(devicePixelRatio || 1, d); }
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
const BASE = document.baseURI, near = (path) => new URL(path, BASE).href;

/* ---------- camera ---------- */
/** The longer side of the camera's picture. A small one looks blurred on a phone's screen, a weak phone can't carry a big one (quality.js). */
export const lens = { long: 1280 };
let stream = null, starting = null, side = "", wanted = false, movedAt = 0, moved = -1;              // side: which camera it is, front or back. movedAt: when its picture last changed
/** What happened with the camera on this phone, for "Jaanch" (js/check.js). */
export const cameraLog = { asked: 0, again: 0, why: "" };
/** Opens the camera, or waits for it if it is opening already. */
export function startCamera(facing = view.facing) {
  if (starting?.facing === facing) return starting.p;
  const before = starting?.p, p = open(facing, before).finally(() => { if (starting?.p === p) starting = null; }); starting = { facing, p }; return p;
}
const nap = (ms) => new Promise((k) => setTimeout(k, ms)), drop = (s) => s?.getTracks().forEach((t) => t.stop()), awake = async () => { while (document.hidden) await nap(200); };
// A phone often says no for a moment: another app has just let go of the camera, this app let go of it a second ago, or it can't give a picture of that size. So it is asked again, with a little more time and with fewer wishes every time.
const TRIES = [[0, 2], [150, 1], [350, 2], [700, 1], [1100, 1], [1600, 0], [2200, 1], [2800, 0]], PATIENCE = 7000;
const wish = (facing, much) => (much === 2 ? { facingMode: { ideal: facing }, width: { ideal: lens.long }, height: { ideal: lens.long > 800 ? Math.round(lens.long * 9 / 16) : 480 }, frameRate: { ideal: 30 } } : much ? { facingMode: { ideal: facing }, width: { ideal: 640 } } : { facingMode: facing });
/** Asks for the camera. One that never answers is asked once more after a while, and whichever answer comes first counts. The very first time somebody still has to allow it, and asking twice would be taken for a no. */
let hanging = [];
async function ask(facing, much) {
  cameraLog.asked++; const p = navigator.mediaDevices.getUserMedia({ audio: false, video: wish(facing, much) }), one = { facing, p }; hanging.push(one); const gone = () => { hanging = hanging.filter((q) => q !== one); }; p.then(() => 0, gone);
  const list = hanging.filter((q) => q.facing === facing), s = await Promise.race([...list.map((q) => q.p), nap(remember("shahzad.camera") ? PATIENCE : 60000).then(() => null)]); if (!s) throw Object.assign(new Error(), { name: "Silent" });
  for (const q of list) q.p.then((r) => { hanging = hanging.filter((o) => o !== q); if (r !== s) drop(r); }, () => {}); return s;
}
/** Does a picture come? Some phones hand over a camera that stays dark for good. */
async function shows(s, facing) {
  video.srcObject = s; video.classList.toggle("mirror", facing === "user"); video.play().catch(() => {});
  for (let t = 0; t < 4000; t += 30) { if (video.videoWidth && video.readyState >= 2) return true; if (t % 900 === 870 && video.paused) video.play().catch(() => {}); await nap(30); if (document.hidden) t = 0; } return false;
}
async function open(facing, before) {
  if (before) await before.catch(() => {}); wanted = true; if (side === facing && cameraOn() && alive()) return;
  const was = cameraOn() && side !== facing ? side : ""; drop(stream); stream = null;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NoCam" }); let why = null;
  for (const [i, [ms, much]] of TRIES.entries()) {
    if (was && i > 2) break; if (ms) await nap(ms); await awake(); let s; if (i) cameraLog.again++;
    try { s = await ask(facing, much); } catch (e) { why = e; cameraLog.why = e.name; if (e.name === "NotAllowedError") throw e; continue; }
    if (!(await shows(s, facing))) { why = Object.assign(new Error(), { name: cameraLog.why = "NoPicture" }); drop(s); video.srcObject = null; continue; }
    stream = s; view.facing = side = facing; moved = video.currentTime; movedAt = performance.now(); for (const t of s.getVideoTracks()) t.addEventListener?.("ended", () => { if (stream === s) setTimeout(guard, 60); });
    remember("shahzad.camera", "1"); hand.reset(); schedule(); tuneCamera(); return;
  }
  if (was) { side = ""; view.facing = was; await open(was); document.dispatchEvent(new Event("shahzad:camera")); return; }                // the other camera doesn't want to: back to the one that worked
  throw why;
}
/** Nobody needs it: the phone stays cool. */
export function stopCamera() { if (starting) return; wanted = false; drop(stream); stream = null; video.srcObject = null; }
export const cameraOn = () => !!stream && stream.getVideoTracks()[0]?.readyState === "live";
/** Is its picture moving? A camera that another app took away may stand still without a word. */
const alive = () => performance.now() - movedAt < 2600;
export const cameraWell = () => cameraOn() && alive();
// Looks after the camera for as long as somebody needs it: one that ended or stands still is opened again, by itself, and again later if that didn't help.
let lookT = 0, looked = 0, calmT = 0;
async function guard() {
  const now = performance.now(); if (video.currentTime !== moved) { moved = video.currentTime; movedAt = now; if (now - calmT > 15000) looked = 0; }
  if (document.hidden || now - lookT > 1500) { movedAt = Math.max(movedAt, now - 900); lookT = now; if (document.hidden) return; } lookT = now;                         // the app was away: the picture gets a moment to come back
  if (!wanted || starting || (!stream && !looked)) return; if (stream && cameraOn() && video.paused) video.play().catch(() => {});
  if (cameraWell() || now < calmT) return; calmT = now + Math.min(12000, 1500 * ++looked); side = ""; try { await startCamera(view.facing); } catch {}
}
setInterval(guard, 400);

/* ---------- camera tuning: focus, exposure, torch ---------- */
export const light = { level: 1, torch: false, canTorch: false, userTorch: null, boost: false };
async function tuneCamera() {
  const track = stream && stream.getVideoTracks()[0]; if (!track) return;
  const caps = track.getCapabilities ? track.getCapabilities() : {}, set = track.getSettings ? track.getSettings() : {}, adv = {};
  for (const k of ["focusMode", "exposureMode", "whiteBalanceMode"]) if (caps[k]?.includes("continuous") && set[k] !== "continuous") adv[k] = "continuous";      // most phones do so by themselves, and asking makes the picture stop for a moment
  try { if (Object.keys(adv).length) await track.applyConstraints({ advanced: [adv] }); } catch {}
  light.canTorch = !!caps.torch; light.torch = false;
  document.dispatchEvent(new Event("shahzad:camera"));
}
export async function setTorch(on) {
  const track = stream && stream.getVideoTracks()[0]; if (!track || !light.canTorch) return false;
  try { await track.applyConstraints({ advanced: [{ torch: !!on }] }); light.torch = !!on; } catch { return false; }
  document.dispatchEvent(new Event("shahzad:camera"));
  return true;
}
/** How bright the room is (0..1). The worker measures it now and then, because on this thread it would stop the picture. */
function lit(level) {
  light.level = level; light.boost = level < 0.33;
  // a dark room: switch the back camera's torch on by itself (unless the user switched it off)
  if (level < 0.2 && !light.torch && light.canTorch && view.facing === "environment" && light.userTorch !== false) setTorch(true);
}

/* ---------- tracker ---------- */
// It runs in a worker and on the processor, so that drawing never waits for it and the graphics chip belongs to the game alone. Only a phone whose processor is too slow for that lets the chip do it.
// The model inside the app is big. The quick one is twice as fast and as good (tools/hands/): its part for the points comes once from the internet, the part that finds hands is taken from the big one.
let missed = 8;               // so often the tracker is loaded once more by itself when one of its files did not come
let landmarker = null, loading = null, worker = null, busyAt = 0, frames = typeof VideoFrame !== "undefined" && remember("shahzad.frames") !== "0", lightT = 0, dark = 0;
export const tracker = { ready: false, fps: 0, latency: 0, own: 0, delegate: "", where: "", model: "", bench: 0, gap: 0, rest: true };   // rest: nobody needs the hand, for example on the home screen. own: how long the looking itself takes. bench: the same, measured at the start
const OPTIONS = { runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4 }, SEE = 640;       // SEE: the longer side of the picture it gets
async function download(path) { const r = await fetch(near(path)); if (!r.ok) throw new Error(path + " " + r.status); return new Uint8Array(await r.arrayBuffer()); }
/** The part of MediaPipe that fits this phone. */
const simd = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch { return false; } };
const wasm = "vendor/mediapipe/wasm/vision_wasm_" + (simd() ? "" : "nosimd_") + "internal";
const model = () => download("hand_landmarker.task");
/** The quick part. Whoever has no internet the very first time gets the big model alone, and the quick one at the next start. */
const quick = () => Promise.race([bytes("model/hand_points_lite.tflite").catch(() => null), new Promise((k) => setTimeout(k, 6000, null))]);
/** Gets everything ready. Call it as early as possible: it takes a second or two, and nobody should ever see that. */
export function loadTracker() {
  if (loading) return loading;
  loading = (async () => {
    if (!(await startWorker())) await build("CPU");
    tracker.ready = true; schedule(); setInterval(watchdog, 500);
  })(); loading.catch(() => { loading = null; if (!missed--) return; setTimeout(() => { if (!tracker.ready && !loading) loadTracker().catch(() => {}); }, 2500); }); return loading;
}

async function startWorker() {
  if (remember("shahzad.worker") === "0" || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return false;
  const urls = [], link = (data, type) => { const u = URL.createObjectURL(new Blob([data], { type })); urls.push(u); return u; }, chip = remember("shahzad.chip"), big = remember("shahzad.model") === "full";
  try {
    const [code, bundle, loader, binary, buf, lite, warm] = await Promise.all([TEXTS["js/track-worker.js"] || download("js/track-worker.js"), download("vendor/mediapipe/vision_bundle.mjs"), download(wasm + ".js"), download(wasm + ".wasm"), model(), big ? null : quick(), bitmap("hand/warm.webp").catch(() => null)]);
    const w = new Worker(link(code, "text/javascript")), delegate = chip === "gpu" || chip === "try" ? "GPU" : "CPU";
    const ok = await new Promise((done) => {
      const t = setTimeout(() => done(false), 25000);
      w.onmessage = ({ data }) => { clearTimeout(t); done(!!data.ready); }; w.onerror = () => { clearTimeout(t); done(false); };
      w.postMessage({ init: true, bundle: link(bundle, "text/javascript"), loader: link(loader, "text/javascript"), wasm: link(binary, "application/wasm"), warm, model: buf, lite, options: { ...OPTIONS, baseOptions: { delegate } } }, [buf.buffer, lite, warm].filter(Boolean));
    });
    if (!ok) { w.terminate(); if (chip) remember("shahzad.chip", "no"); return false; }
    worker = w; w.onmessage = fromWorker; w.onerror = () => { errRun = 99; };
    tracker.where = "worker"; tracker.delegate = delegate; tracker.model = lite ? "lite" : "full";
    return true;
  } catch { return false; } finally { setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 30000); }
}
/** The worker has looked at a picture of a hand a few times and says how long it takes. What fits this phone is chosen for the next start. */
function measured(ms) {
  tracker.bench = ms; const chip = remember("shahzad.chip");
  if (tracker.delegate === "GPU") { if (chip === "try") { const cpu = +remember("shahzad.bench") || 99; remember("shahzad.chip", ms < cpu * 0.6 ? "gpu" : "no"); } return; }
  if (tracker.model === "lite") { remember("shahzad.bench", ms.toFixed(1)); if (ms < 11) remember("shahzad.model", "full"); else if (ms > 75 && !chip) remember("shahzad.chip", "try"); }
  else if (ms > 30 && remember("shahzad.model") === "full") remember("shahzad.model", "lite");
}
function fromWorker({ data: m }) {
  if (m.bench) { measured(m.bench); return; }
  busyAt = 0;
  if (m.light !== undefined) {
    // some phones hand over a black picture this way: then it goes the old way
    if (m.light < 0.004 && frames) { if (++dark === 2 && !blackHere()) { frames = false; remember("shahzad.frames", "0"); } } else dark = 0; lit(m.light);
  }
  if (m.error) { errRun++; return; }
  errRun = 0; count(m.t, performance.now() - m.t); tracker.own = tracker.own ? tracker.own * 0.9 + m.ms * 0.1 : m.ms;
  if (!m.points) { hand.update({}, m.t); return; }
  const f = m.points, a = [], w = [];
  for (let i = 0; i < 126; i += 6) { a.push({ x: f[i], y: f[i + 1], z: f[i + 2] }); w.push({ x: f[i + 3], y: f[i + 4], z: f[i + 5] }); }
  hand.update({ landmarks: [a], worldLandmarks: [w], side: m.side }, m.t);
}
function blackHere() { try { const c = document.createElement("canvas"); c.width = c.height = 8; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(video, 0, 0, 8, 8); return x.getImageData(0, 0, 8, 8).data.every((v, i) => i % 4 === 3 || v < 3); } catch { return true; } }
/** The newest camera picture goes to the worker. It costs this thread next to nothing. */
function send(t) {
  const m = { t, size: SEE, lift: light.boost ? Math.min(2.6, 0.45 / Math.max(0.05, light.level)) : 1, light: t - lightT > 1300 }; if (m.light) lightT = t;
  if (frames) try {
    const f = new VideoFrame(video, { timestamp: Math.round(t * 1000) });
    if (f.displayWidth > f.displayHeight === video.videoWidth > video.videoHeight) { m.frame = f; worker.postMessage(m, [f]); return; }
    f.close(); frames = false; remember("shahzad.frames", "0");        // it lies on its side, as the camera gave it: the old way turns it
  } catch { frames = false; }
  const k = Math.min(1, SEE / Math.max(video.videoWidth, video.videoHeight)); createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * k), resizeHeight: Math.round(video.videoHeight * k), resizeQuality: "low" }).then((f) => { m.frame = f; worker ? worker.postMessage(m, [f]) : f.close(); }).catch(() => { busyAt = 0; errRun++; });
}
// The worker stopped answering: put the tracker on this thread, and start there next time.
async function leaveWorker() {
  try { worker?.terminate(); } catch {}
  worker = null; busyAt = 0; if (tracker.delegate === "GPU") remember("shahzad.chip", "no"); else remember("shahzad.worker", "0"); await build("CPU");
}

let rebuilding = false, errRun = 0, lastDetect = 0;
async function build(delegate) {
  const { HandLandmarker } = await import(near("vendor/mediapipe/vision_bundle.mjs")), files = { wasmLoaderPath: near(wasm + ".js"), wasmBinaryPath: near(wasm + ".wasm") }, opts = { ...OPTIONS, baseOptions: { modelAssetBuffer: await model(), delegate } };
  try { landmarker?.close(); } catch {} landmarker = null; landmarker = await HandLandmarker.createFromOptions(files, opts); tracker.delegate = delegate; tracker.where = "page"; tracker.model = "full"; lastTs = 0; errRun = 0;
}
// Keeps hand tracking alive: restarts detection if it stalled, and rebuilds the tracker (falling back from the GPU to the CPU) if it keeps failing.
async function watchdog() {
  if (rebuilding || !stream) return;
  if (!cameraOn()) return;            // guard() sees to that
  if (worker && !document.hidden && (errRun > 8 || (busyAt && performance.now() - busyAt > 9000))) { rebuilding = true; try { await leaveWorker(); } catch {} rebuilding = false; }
  else if (!worker && errRun > 8) { rebuilding = true; try { await build("CPU"); } catch {} rebuilding = false; }
  if (performance.now() - lastDetect > 1200) schedule();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (busyAt) busyAt = performance.now(); movedAt = Math.max(movedAt, performance.now() - 900); if (stream) video.play().catch(() => {}); setTimeout(watchdog, 300); } });
/** Called with the time of every new camera picture, just before the tracker may get it. engine/mirror.js keeps them. */
export const eachFrame = new Set();
let lastTs = 0, lastVT = -1, seen = 0, fpsT = performance.now(), pending = false;
function schedule() {
  if (pending) return; pending = true;
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => { pending = false; detect(); });
  else requestAnimationFrame(() => { pending = false; video.currentTime !== lastVT ? detect() : schedule(); });
}
function count(ts, ms) {
  tracker.latency = tracker.latency ? tracker.latency * 0.9 + ms * 0.1 : ms; seen++;
  if (ts - fpsT > 1000) { tracker.fps = Math.round((seen * 1000) / (ts - fpsT)); seen = 0; fpsT = ts; }
}
function detect() {
  const now = performance.now(); lastDetect = now; for (const f of eachFrame) f(now);
  // tracker.gap: a weak phone looks at fewer camera frames, so the drawing gets its share of the chip
  if (!rebuilding && !tracker.rest && video.readyState >= 2 && video.videoWidth && now - lastTs >= tracker.gap - 4) {
    if (worker) {
      if (!busyAt) {
        lastVT = video.currentTime; lastTs = busyAt = now; send(now);
      }
    } else if (landmarker) {
      lastVT = video.currentTime; const ts = now <= lastTs ? lastTs + 0.1 : now; lastTs = ts;
      try { const res = landmarker.detectForVideo(video, ts); errRun = 0; count(ts, performance.now() - ts); res.side = res.handedness?.[0]?.[0]?.categoryName || ""; hand.update(res, ts); }
      catch { errRun++; }
    }
  } else lastVT = video.currentTime;
  schedule();
}

/* ---------- filtering ---------- */
class OneEuro {
  constructor(minCut = 3.6, beta = 0.03, dCut = 1.2) { this.minCut = minCut; this.beta = beta; this.dCut = dCut; this.x = null; this.dx = 0; this.t = 0; }
  static a(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  f(x, t) {
    if (this.x == null) { this.x = x; this.t = t; this.dx = 0; return x; }
    const dt = Math.max(1e-3, (t - this.t) / 1000); this.t = t;
    const dx = (x - this.x) / dt; this.dx += OneEuro.a(this.dCut, dt) * (dx - this.dx);
    this.x += OneEuro.a(this.minCut + this.beta * Math.abs(this.dx), dt) * (x - this.x);
    return this.x;
  }
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export { dist };

function toScreen(lm) {
  const vw = video.videoWidth, vh = video.videoHeight;
  const s = Math.max(view.W / vw, view.H / vh);
  let x = lm.x * vw * s + (view.W - vw * s) / 2;
  const y = lm.y * vh * s + (view.H - vh * s) / 2;
  if (view.facing === "user") x = view.W - x;
  return [x, y];
}

/* ---------- the hand ---------- */
const TIPS = [8, 12, 16, 20], MCPS = [5, 9, 13, 17];
/** A pointing hand seen from its edge: the tracker sees one finger and takes it for the little one, or for several lying on top of each other, while the first finger is folded. Nobody holds a hand like that. So the one that is seen is the
 *  first finger: its four points change places with those of the finger that reaches furthest. S: places on the screen, w: in space. Says whether it did. */
function alone(S, w) {
  const k = dist(S[0], S[9]) || 1, far = (i) => dist(S[0], S[i]) / k; if (far(8) > 1.12 || w && dist3([w[0].x, w[0].y, w[0].z], [w[8].x, w[8].y, w[8].z]) > 1.15 * dist3([w[0].x, w[0].y, w[0].z], [w[5].x, w[5].y, w[5].z])) return false;
  let tip = 20; for (const i of [12, 16]) if (far(i) > far(tip)) tip = i; if (far(tip) < 1.65) return false; for (const i of [12, 16, 20]) if (far(i) > 1.45 && dist(S[i], S[tip]) > 0.32 * k) return false;
  for (let j = 0; j < 4; j++) { const a = 5 + j, b = tip - 3 + j; [S[a], S[b]] = [S[b], S[a]]; if (w) [w[a], w[b]] = [w[b], w[a]]; } return true;
}
const SIGNS = [["open", [1, 1, 1, 1]], ["fist", [0, 0, 0, 0]], ["point", [1, 0, 0, 0]], ["v", [1, 1, 0, 0]], ["rock", [1, 0, 0, 1]], ["three", [1, 1, 1, 0]]];
export const hand = window.__hand = {
  present: false, seen: 0, detT: 0, side: "", raw: Array.from({ length: 21 }, () => [0, 0]), world: null,      // raw: as seen, not smoothed; world: the same points in space (metres), if the tracker gave them
  pts: Array.from({ length: 21 }, () => [0, 0]),
  vel: Array.from({ length: 21 }, () => [0, 0]),
  fx: Array.from({ length: 21 }, () => [new OneEuro(), new OneEuro()]),
  ext: [false, false, false, false], ratio: [2, 2, 2, 2], open: 2, thumbOut: false, sign: "other", _signCand: "", _signN: 0,
  pinch: 0, pinched: false, adapt: { hist: [], lo: 0.18, hi: 0.8, prev: null }, gesture: "none", _cand: "none", _candN: 0,
  palm: 1, listeners: new Set(),
  reset() { this.sign = "other"; this.present = false; this.fx.forEach((p) => { p[0].x = null; p[1].x = null; }); this.pinched = false; this.gesture = "none"; },
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
  update(res, t) {
    const lms = res.landmarks && res.landmarks[0];
    if (!lms) {
      if (this.present && t - this.seen > 260) { this.reset(); this.emit("lost", t); }
      return;
    }
    if (res.side) this.side = res.side;
    const first = !this.present;
    if (first) this.fx.forEach((p) => { p[0].x = null; p[1].x = null; });
    const S = lms.map(toScreen), wl = res.worldLandmarks && res.worldLandmarks[0], one = alone(S, wl);
    for (let i = 0; i < 21; i++) {
      const [x, y] = S[i];
      const p = this.pts[i], f = this.fx[i]; this.raw[i][0] = x; this.raw[i][1] = y;
      p[0] = f[0].f(x, t); p[1] = f[1].f(y, t);
      this.vel[i][0] = f[0].dx; this.vel[i][1] = f[1].dx;
    }
    this.present = true; this.seen = t; this.detT = t;
    const P = this.pts;
    this.palm = dist(P[0], P[9]) || 1;
    // Shape is read in 3D (metres), so a fist or open hand reads the same from any angle.
    const G = wl ? wl.map((q) => [q.x, q.y, q.z]) : P.map((q) => [q[0], q[1], 0]); this.world = wl ? G : null;
    const palm3 = dist3(G[0], G[9]) || 1;
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const r = dist3(G[0], G[TIPS[k]]) / (dist3(G[0], G[MCPS[k]]) || 1);
      this.ratio[k] = r; sum += r;
      if (this.ext[k] && r < 1.38) this.ext[k] = false; else if (!this.ext[k] && r > 1.6) this.ext[k] = true;
    }
    this.open = sum / 4;
    // Which hand sign is this closest to? Score every sign and keep the best match,
    // so a slightly bent finger still reads as the sign you meant.
    const ex = this.ratio.map((r) => Math.max(0, Math.min(1, (r - 1.18) / 0.55)));
    let best = "other", bs = 1.6;
    for (const [name, tpl] of SIGNS) { let sc = 0; for (let k = 0; k < 4; k++) sc += Math.abs(ex[k] - tpl[k]); if (sc < bs) { bs = sc; best = name; } }
    // Seen from its edge, the last finger of a pointing hand seems to be stretched. When both lie in the same place, or the first one reaches much further, it points.
    if (best === "rock" && (dist(P[8], P[20]) < 0.6 * this.palm || dist(P[0], P[8]) > 1.14 * dist(P[0], P[20]))) best = "point";
    else if (best === "v" && dist(P[8], P[12]) < 0.17 * this.palm) best = "point";          // two fingers in the same place are one
    if (one) best = "point"; if (best === this._signCand) this._signN++; else { this._signCand = best; this._signN = 1; }
    if (this._signN >= 2) this.sign = best;
    const tr = dist3(G[4], G[5]) / palm3;
    if (this.thumbOut && tr < 0.42) this.thumbOut = false; else if (!this.thumbOut && tr > 0.58) this.thumbOut = true;
    // thumb-to-index gap: 3D when it is trustworthy, on screen as a second opinion
    const pr3 = dist3(G[4], G[8]) / palm3, pr2 = dist(P[4], P[8]) / (this.palm || 1);
    const pr = Math.min(pr3, pr2 * 1.05);
    // learn this hand: how wide its pinch opens and how tight it closes, over the last few seconds
    const ad = this.adapt;
    ad.hist.push([t, pr]); while (ad.hist.length && t - ad.hist[0][0] > 5000) ad.hist.shift();
    let lo = 9, hi = 0; for (const [, v] of ad.hist) { if (v < lo) lo = v; if (v > hi) hi = v; }
    ad.lo += (Math.min(0.3, Math.max(0.05, lo)) - ad.lo) * 0.08; ad.hi += (Math.min(1.1, Math.max(0.55, hi)) - ad.hi) * 0.08;
    const span = Math.max(0.25, ad.hi - ad.lo);
    const down = Math.min(0.34, Math.max(0.2, ad.lo + span * 0.32)), up = Math.min(0.62, ad.lo + span * 0.58);
    this.pinch = Math.max(0, Math.min(1, (ad.hi - pr) / Math.max(0.1, ad.hi - down)));
    const was = this.pinched;
    // a quick snap of the fingers together also counts, even if the gap never gets very small
    const snap = ad.prev != null && ad.prev - pr > span * 0.4 && pr < up;
    if (!this.pinched && (pr < down || snap)) this.pinched = true;
    else if (this.pinched && pr > up) this.pinched = false;
    ad.prev = pr;
    this.finish(t, first, was);
  },
  finish(t, first, was) {
    const e = this.ext, n = e.filter(Boolean).length;
    let g = "other";
    if (this.pinched) g = "pinch";
    else if (n === 4) g = "open";
    else if (n === 0 && !this.thumbOut) g = "fist";
    else if (e[0] && !e[1] && !e[2] && !e[3]) g = "point";
    if (g === this._cand) this._candN++; else { this._cand = g; this._candN = 1; }
    const prevG = this.gesture;
    if (this._candN >= 2 || g === "pinch") this.gesture = g;

    if (first) this.emit("found", t);
    if (this.pinched && !was) this.emit("pinchdown", t);
    if (!this.pinched && was) this.emit("pinchup", t);
    if (this.gesture !== prevG) this.emit("gesture", t, prevG);
    this.emit("frame", t);
  },
  emit(type, t, extra) { for (const fn of this.listeners) fn(type, t, extra); },
  // Demo driver: feed a scripted hand pose through exactly the same path as the camera.
  inject(pose, t = performance.now()) {
    if (!pose) { if (this.present) { this.reset(); this.emit("lost", t); } return; }
    const first = !this.present, was = this.pinched, still = first || pose.jump;      // another shape of the hand from one picture to the next is no movement
    for (let i = 0; i < 21; i++) {
      const prev = this.pts[i], nx = pose.pts[i][0], ny = pose.pts[i][1], dt = Math.max(0.012, (t - this.detT) / 1000);
      this.vel[i][0] = still ? 0 : (nx - prev[0]) / dt; this.vel[i][1] = still ? 0 : (ny - prev[1]) / dt;
      prev[0] = this.raw[i][0] = nx; prev[1] = this.raw[i][1] = ny;
    } this.world = pose.world || null;
    this.present = true; this.seen = t; this.detT = t;
    this.palm = dist(this.pts[0], this.pts[9]) || 1;
    this.ext = pose.ext.slice(); this.open = pose.open; this.thumbOut = !!pose.thumbOut; this.sign = this._signCand = pose.sign || "other";
    this.pinch = pose.pinch; this.pinched = pose.pinched;
    this.finish(t, first, was);
  },
  // Position of landmark i right now, pushed forward along its velocity.
  at(i, now = performance.now(), out = [0, 0]) {
    const ahead = Math.min(0.07, Math.max(0, (now - this.detT) / 1000)) + 0.012;
    out[0] = this.pts[i][0] + this.vel[i][0] * ahead;
    out[1] = this.pts[i][1] + this.vel[i][1] * ahead;
    return out;
  },
  speed(i) { return Math.hypot(this.vel[i][0], this.vel[i][1]); },
};

/* ---------- drawing the hand ---------- */
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
const tmp = Array.from({ length: 21 }, () => [0, 0]);
export function predicted(now) { for (let i = 0; i < 21; i++) hand.at(i, now, tmp[i]); return tmp; }
export function drawHand(ctx, P, rgb = "134,230,255", alpha = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [w, a] of [[9, 0.10], [4.5, 0.22], [1.8, 0.95]]) {
    ctx.strokeStyle = `rgba(${a === 0.95 ? "235,250,255" : rgb},${a * alpha})`; ctx.lineWidth = w;
    ctx.beginPath(); for (const [a1, b1] of BONES) { ctx.moveTo(P[a1][0], P[a1][1]); ctx.lineTo(P[b1][0], P[b1][1]); } ctx.stroke();
  }
  for (let i = 0; i < 21; i++) {
    const tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    ctx.fillStyle = `rgba(${rgb},${(tip ? 0.35 : 0.18) * alpha})`;
    ctx.beginPath(); ctx.arc(P[i][0], P[i][1], tip ? 9 : 5, 0, 6.283); ctx.fill();
    ctx.fillStyle = `rgba(240,252,255,${alpha})`;
    ctx.beginPath(); ctx.arc(P[i][0], P[i][1], tip ? 3.2 : 1.9, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

/* ---------- small shared effects ---------- */
/* ---------- sound: physical-sounding, built from noise and metal resonances ---------- */
let ac = null, master = null, noiseBuf = null;
export function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createDynamicsCompressor(); master.threshold.value = -10; master.ratio.value = 6; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
  } catch {}
  return ac;
}
export const out = () => master;
export function noise(t, len, type, freq, q, vol, attack = 0.002) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (q) f.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + 0.05);
  return f;
}
export function ping(t, freq, len, vol) {
  // a struck metal plate: a few inharmonic partials that die away
  for (const [m, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.9, 0.12]]) {
    if (m > 1 && freq * m > 17000) break;                        // nobody hears that
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + len / m ** 0.4);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.05);
  }
}
export function thump(t, from, to, len, vol) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine";
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.05);
}
/** Key press: a soft mechanical click. */
export function keyClick() {
  if (!ac) return; const t = ac.currentTime;
  noise(t, 0.018, "bandpass", 3800 + Math.random() * 600, 1.2, 0.35);
  noise(t + 0.004, 0.04, "lowpass", 700, 0, 0.25);
}
/** Small UI confirmation (switch, grab). */
export function tick(freq = 2000, vol = 0.14, len = 0.06) {
  if (!ac) return; const t = ac.currentTime;
  noise(t, Math.min(0.05, len), "bandpass", Math.min(6000, freq * 1.5), 2, vol * 1.6);
}
export function boom(vol = 0.5, len = 0.6) {
  if (!ac) return; const t = ac.currentTime;
  thump(t, 110, 32, len * 0.9, vol * 1.3);
  const f = noise(t, len, "lowpass", 2600, 0, vol); f.frequency.exponentialRampToValueAtTime(120, t + len);
}
/** Armour tearing apart: impact, metal plates, falling grit. */
export function crunch(power = 1) {
  if (!ac) return; const t = ac.currentTime;
  boom(0.65 * power, 0.9 + power * 0.5);
  noise(t, 0.12, "highpass", 2500, 0, 0.5 * power);
  for (let k = 0; k < 4 + power * 6; k++) ping(t + Math.random() * 0.25, 500 + Math.random() * 1800, 0.25 + Math.random() * 0.4, 0.05 * power);
  for (let k = 0; k < 10 * power; k++) noise(t + 0.15 + Math.random() * 0.8, 0.02, "bandpass", 3000 + Math.random() * 4000, 3, 0.15);
}
/** The big one: a single crushing detonation that ends cleanly. */
export function blast(power = 1) {
  if (!ac) return; const t = ac.currentTime;
  thump(t, 150, 28, 1.0, 1.0 * power);
  thump(t + 0.01, 70, 22, 0.8, 0.9 * power);
  const f = noise(t, 0.9, "lowpass", 5000, 0, 0.9 * power, 0.001); f.frequency.exponentialRampToValueAtTime(90, t + 0.9);
  noise(t, 0.09, "highpass", 2200, 0, 0.8 * power, 0.001);
  for (let k = 0; k < 5; k++) ping(t + Math.random() * 0.06, 300 + Math.random() * 900, 0.35, 0.06 * power);
}
/** A piece landing on the floor. */
export function clink() { if (!ac) return; ping(ac.currentTime, 900 + Math.random() * 1600, 0.25, 0.04); }
/** Straining metal while you squeeze. */
export function rumble() {
  if (!ac) return { set() {}, stop() {} };
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 180; f.Q.value = 4;
  const g = ac.createGain(); g.gain.value = 0;
  s.connect(f).connect(g).connect(master); s.start();
  return {
    set(k) { const t = ac.currentTime; g.gain.setTargetAtTime(0.9 * k, t, 0.05); f.frequency.setTargetAtTime(120 + 420 * k + Math.random() * 60, t, 0.04); },
    stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => { try { s.stop(); } catch {} }, 300); },
  };
}
/** A continuous energy hiss (laser, energy ball). */
export function hum() {
  if (!ac) return { set() {}, stop() {} };
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1200; f.Q.value = 6;
  const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = 95; const og = ac.createGain(); og.gain.value = 0;
  const g = ac.createGain(); g.gain.value = 0;
  s.connect(f).connect(g).connect(master); o.connect(og).connect(master); s.start(); o.start();
  return {
    set(k) { const t = ac.currentTime; g.gain.setTargetAtTime(0.35 * k, t, 0.04); og.gain.setTargetAtTime(0.12 * k, t, 0.04); f.frequency.setTargetAtTime(900 + 900 * k + Math.random() * 200, t, 0.03); },
    stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.03); og.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => { try { s.stop(); o.stop(); } catch {} }, 300); },
  };
}
/** Whoosh of something flying past. */
export function whoosh(vol = 0.4, len = 0.5) {
  if (!ac) return; const t = ac.currentTime;
  const f = noise(t, len, "bandpass", 400, 1.5, vol, len * 0.4); f.frequency.exponentialRampToValueAtTime(2400, t + len * 0.5); f.frequency.exponentialRampToValueAtTime(600, t + len);
}
export function buzz(ms = 10) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }

// Camera + hand tracking shared by every mode.
// Detection runs once per camera frame; rendering runs at screen refresh and
// predicts the hand forward from its filtered velocity, so motion feels instant.
import { FilesetResolver, HandLandmarker } from "../vendor/mediapipe/vision_bundle.mjs";

export const video = document.getElementById("cam");
export const view = { W: innerWidth, H: innerHeight, dpr: Math.min(devicePixelRatio || 1, 1.5), facing: "environment" };
addEventListener("resize", () => { view.W = innerWidth; view.H = innerHeight; });
/** How sharp the robot and the keyboard are drawn. 1.5 is as good as it gets on a phone. */
export function sharpness(d) { view.dpr = Math.min(devicePixelRatio || 1, d); }

/* ---------- camera ---------- */
let stream = null;
export async function startCamera(facing = view.facing) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } },
    });
  } catch (e) {
    if (e.name === "NotAllowedError") throw e;
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing } });
  }
  view.facing = facing;
  video.srcObject = stream;
  video.classList.toggle("mirror", facing === "user");
  await video.play();
  if (!video.videoWidth) await new Promise((r) => video.addEventListener("loadedmetadata", r, { once: true }));
  hand.reset();
  tuneCamera();
}

/* ---------- camera tuning: focus, exposure, torch ---------- */
export const light = { level: 1, torch: false, canTorch: false, userTorch: null, boost: false };
async function tuneCamera() {
  const track = stream && stream.getVideoTracks()[0]; if (!track) return;
  const caps = track.getCapabilities ? track.getCapabilities() : {};
  const adv = {};
  if (caps.focusMode && caps.focusMode.includes("continuous")) adv.focusMode = "continuous";
  if (caps.exposureMode && caps.exposureMode.includes("continuous")) adv.exposureMode = "continuous";
  if (caps.whiteBalanceMode && caps.whiteBalanceMode.includes("continuous")) adv.whiteBalanceMode = "continuous";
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
// how bright the room is (0..1), measured a couple of times a second on a tiny copy of the frame
const meter = document.createElement("canvas"); meter.width = 32; meter.height = 24;
const mctx = meter.getContext("2d", { willReadFrequently: true });
setInterval(() => {
  if (!stream || !video.videoWidth || tracker.rest) return;
  try {
    mctx.drawImage(video, 0, 0, 32, 24); const d = mctx.getImageData(0, 0, 32, 24).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    light.level = sum / (d.length / 4) / 255;
  } catch { return; }
  light.boost = light.level < 0.33;
  // a dark room: switch the back camera's torch on by itself (unless the user switched it off)
  if (light.level < 0.2 && !light.torch && light.canTorch && view.facing === "environment" && light.userTorch !== false) setTorch(true);
}, 1400);
// a brightened copy of the frame for the tracker when the room is dim
const lift = document.createElement("canvas"), lctx = lift.getContext("2d");
function trackerInput() {
  if (!light.boost) return video;
  if (lift.width !== video.videoWidth) { lift.width = video.videoWidth; lift.height = video.videoHeight; }
  const k = Math.min(2.6, 0.45 / Math.max(0.05, light.level));
  lctx.filter = `brightness(${k.toFixed(2)}) contrast(1.25)`;
  lctx.drawImage(video, 0, 0);
  return lift;
}
export const cameraOn = () => !!stream;

/* ---------- tracker ---------- */
// The tracker runs in a worker when the phone allows it. If that fails it runs here, as it used to.
let landmarker = null, loading = null, worker = null, busyAt = 0;
export const tracker = { ready: false, fps: 0, latency: 0, delegate: "", where: "", gap: 0, rest: false };   // rest: nobody needs the hand, for example on the home screen
const OPTIONS = { runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4 };
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
async function download(url, onProgress = () => {}, size = 0) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + " " + res.status);
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const total = +res.headers.get("content-length") || size, reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; if (total) onProgress(Math.min(1, got / total)); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  return buf;
}
export function loadTracker(onProgress = () => {}) {
  if (loading) return loading;
  loading = (async () => {
    modelBuf = await download(new URL("../hand_landmarker.task", import.meta.url), (f) => onProgress(f * 0.7), 7819105);
    filesets = await FilesetResolver.forVisionTasks(new URL("../vendor/mediapipe/wasm", import.meta.url).href);
    onProgress(0.75);
    if (!(await startWorker())) await build(useCpu ? "CPU" : "GPU");
    onProgress(1);
    tracker.ready = true;
    schedule();
    setInterval(watchdog, 500);
  })();
  return loading;
}

async function startWorker() {
  if (remember("shahzad.worker") === "0" || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return false;
  const urls = [], link = (data, type) => { const u = URL.createObjectURL(new Blob([data], { type })); urls.push(u); return u; };
  try {
    const [code, bundle, loader, wasm] = await Promise.all([new URL("track-worker.js", import.meta.url), new URL("../vendor/mediapipe/vision_bundle.mjs", import.meta.url), filesets.wasmLoaderPath, filesets.wasmBinaryPath].map((u) => download(u)));
    const w = new Worker(link(code, "text/javascript"));
    const ok = await new Promise((done) => {
      const t = setTimeout(() => done(false), 15000);
      w.onmessage = ({ data }) => { clearTimeout(t); done(!!data.ready); }; w.onerror = () => { clearTimeout(t); done(false); };
      w.postMessage({ init: true, bundle: link(bundle, "text/javascript"), loader: link(loader, "text/javascript"), wasm: link(wasm, "application/wasm"),
        options: { ...OPTIONS, baseOptions: { modelAssetBuffer: modelBuf.slice(), delegate: useCpu ? "CPU" : "GPU" } } });
    });
    if (!ok) { w.terminate(); return false; }
    worker = w; w.onmessage = fromWorker; w.onerror = () => { errRun = 99; };
    tracker.where = "worker"; tracker.delegate = useCpu ? "CPU" : "GPU";
    return true;
  } catch { return false; } finally { urls.forEach((u) => URL.revokeObjectURL(u)); }
}
function fromWorker({ data: m }) {
  busyAt = 0;
  if (m.error) { errRun++; return; }
  errRun = 0; count(m.t, performance.now() - m.t);
  if (!m.points) { hand.update({}, m.t); return; }
  if (!proven) { proven = true; remember("shahzad.worker", "1"); }
  const f = m.points, a = [], w = [];
  for (let i = 0; i < 126; i += 6) { a.push({ x: f[i], y: f[i + 1], z: f[i + 2] }); w.push({ x: f[i + 3], y: f[i + 4], z: f[i + 5] }); }
  hand.update({ landmarks: [a], worldLandmarks: [w], side: m.side }, m.t);
}
// Until the worker has found its first hand on this phone, nobody knows whether it really sees the camera. If it finds
// none for ten seconds, a second tracker looks from this thread. If that one sees a hand, the worker has to go.
let proven = remember("shahzad.worker") === "1", doubt = 0;
async function secondOpinion() {
  let t, n = 0, ts = performance.now(); try { t = await HandLandmarker.createFromOptions(filesets, { ...OPTIONS, baseOptions: { modelAssetBuffer: modelBuf.slice(), delegate: "CPU" } }); } catch { return; }
  for (; n < 24 && worker && !proven; n++) {
    let sees = false; if (!tracker.rest && !document.hidden) try { sees = !!t.detectForVideo(trackerInput(), (ts += 500)).landmarks?.[0]; } catch {}
    await new Promise((k) => setTimeout(k, sees ? 1500 : 500)); if (sees && !proven && worker) { rebuilding = true; try { t.close(); t = null; await leaveWorker(); } catch {} rebuilding = false; break; }
  }
  try { t?.close(); } catch {}
}
// The worker stopped answering: put the tracker on this thread, and start there next time.
async function leaveWorker() {
  try { worker?.terminate(); } catch {}
  worker = null; busyAt = 0; remember("shahzad.worker", "0"); await build(useCpu ? "CPU" : "GPU");
}

let modelBuf = null, filesets = null, rebuilding = false, errRun = 0, lastDetect = 0, useCpu = remember("shahzad.cpu") === "1";
async function build(delegate) {
  const opts = (d) => ({ ...OPTIONS, baseOptions: { modelAssetBuffer: modelBuf, delegate: d } });
  try { landmarker?.close(); } catch {}
  landmarker = null;
  try { landmarker = await HandLandmarker.createFromOptions(filesets, opts(delegate)); tracker.delegate = delegate; }
  catch { landmarker = await HandLandmarker.createFromOptions(filesets, opts("CPU")); tracker.delegate = "CPU"; }
  tracker.where = "page"; lastTs = 0; errRun = 0;
}
// Keeps hand tracking alive: restarts the camera if the phone stopped it, restarts detection if it
// stalled, and rebuilds the tracker (falling back from the GPU to the CPU) if it keeps failing.
async function watchdog() {
  if (rebuilding || !stream) return;
  const track = stream.getVideoTracks()[0];
  if (!track || track.readyState === "ended") { try { await startCamera(view.facing); } catch {} return; }
  if (video.paused) { try { await video.play(); } catch {} }
  if (worker && !document.hidden && (errRun > 8 || (busyAt && performance.now() - busyAt > 9000))) { rebuilding = true; try { await leaveWorker(); } catch {} rebuilding = false; }
  else if (errRun > 8) { rebuilding = true; useCpu = true; remember("shahzad.cpu", "1"); try { await build("CPU"); } catch {} rebuilding = false; }
  if (worker && !proven && !tracker.rest && !document.hidden && (doubt += 0.5) === 10) secondOpinion();
  if (performance.now() - lastDetect > 1200) schedule();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (busyAt) busyAt = performance.now(); video.play().catch(() => {}); setTimeout(watchdog, 300); } });
/** Called with the time of every new camera picture, just before the tracker may get it. engine/mirror.js keeps them. */
export const eachFrame = new Set();
/** The same, but only for the pictures that the tracker really gets; the answer carries the same time. engine/own.js keeps those. */
export const sentFrame = new Set();
let lastTs = 0, lastVT = -1, frames = 0, fpsT = performance.now(), pending = false;
function schedule() {
  if (pending) return; pending = true;
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => { pending = false; detect(); });
  else requestAnimationFrame(() => { pending = false; video.currentTime !== lastVT ? detect() : schedule(); });
}
function count(ts, ms) {
  tracker.latency = tracker.latency * 0.9 + ms * 0.1; frames++;
  if (ts - fpsT > 1000) { tracker.fps = Math.round((frames * 1000) / (ts - fpsT)); frames = 0; fpsT = ts; }
}
function detect() {
  const now = performance.now(); lastDetect = now; for (const f of eachFrame) f(now);
  // tracker.gap: a weak phone looks at fewer camera frames, so the drawing gets its share of the chip
  if (!rebuilding && !tracker.rest && video.readyState >= 2 && video.videoWidth && now - lastTs >= tracker.gap - 4) {
    if (worker) {
      if (!busyAt) {
        lastVT = video.currentTime; lastTs = busyAt = now; for (const f of sentFrame) f(now);
        createImageBitmap(trackerInput()).then((frame) => worker ? worker.postMessage({ frame, t: now }, [frame]) : frame.close()).catch(() => { busyAt = 0; errRun++; });
      }
    } else if (landmarker) {
      lastVT = video.currentTime; const ts = now <= lastTs ? lastTs + 0.1 : now; lastTs = ts; for (const f of sentFrame) f(ts);
      try { const res = landmarker.detectForVideo(trackerInput(), ts); errRun = 0; count(ts, performance.now() - ts); res.side = res.handedness?.[0]?.[0]?.categoryName || ""; hand.update(res, ts); }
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
    for (let i = 0; i < 21; i++) {
      const [x, y] = toScreen(lms[i]);
      const p = this.pts[i], f = this.fx[i]; this.raw[i][0] = x; this.raw[i][1] = y;
      p[0] = f[0].f(x, t); p[1] = f[1].f(y, t);
      this.vel[i][0] = f[0].dx; this.vel[i][1] = f[1].dx;
    }
    this.present = true; this.seen = t; this.detT = t;
    const P = this.pts;
    this.palm = dist(P[0], P[9]) || 1;
    // Shape is read in 3D (metres), so a fist or open hand reads the same from any angle.
    const wl = res.worldLandmarks && res.worldLandmarks[0];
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
    if (best === this._signCand) this._signN++; else { this._signCand = best; this._signN = 1; }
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

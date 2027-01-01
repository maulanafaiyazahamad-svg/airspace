// Everything of a screen that Node doesn't have: canvases (2D by Skia, WebGL 2 by ANGLE and SwiftShader, as in Chromium), pictures, the camera, where the buttons are, and a silent loudspeaker.
import createGL from "gl"; import { createCanvas, loadImage, Path2D, GlobalFonts, ImageData as SkData } from "@napi-rs/canvas"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { ROOT, page } from "./hooks.mjs"; import { clock } from "./clock.mjs";
export { createCanvas, loadImage };
const sizes = new WeakMap(), W2 = new Set(), stats = { programs: [], late: 0, draws: 0 }; export const gpu = stats;
const box = (e) => { let b = sizes.get(e); if (!b) { b = { w: +e.getAttribute?.("width") || 300, h: +e.getAttribute?.("height") || 150, sk: null, ctx: null, gl: null }; sizes.set(e, b); } return b; };
const sk = (e) => { const b = box(e); if (!b.sk) b.sk = createCanvas(Math.max(1, b.w), Math.max(1, b.h)); return b.sk; };

/* ---------- pictures ---------- */
export class Bitmap { constructor(c, premul) { this.width = c.width; this.height = c.height; this.sk = c; this.premul = premul; } close() { this.sk = null; } }
/** What can be drawn: a canvas of the page, a bitmap, the camera, a picture. */
const drawable = (s) => (s instanceof Bitmap ? s.sk : s?._sk ? s._sk() : s?._img ? s._img : s?.tagName === "CANVAS" ? sk(s) : s);
export async function bitmap(src, ...a) {
  const opt = typeof a[a.length - 1] === "object" ? a.pop() : {}, pic = src instanceof Blob ? await loadImage(Buffer.from(await src.arrayBuffer())) : src?.data && src.width ? (() => { const c = createCanvas(src.width, src.height); c.getContext("2d").putImageData(src, 0, 0); return c; })() : drawable(src);
  const [x, y, w, h] = a.length === 4 ? a : [0, 0, pic.width, pic.height], W = opt.resizeWidth || w, H = opt.resizeHeight || h, c = createCanvas(W, H), g = c.getContext("2d"); if (opt.imageOrientation === "flipY") { g.translate(0, H); g.scale(1, -1); } g.drawImage(pic, x, y, w, h, 0, 0, W, H); return new Bitmap(c, opt.premultiplyAlpha !== "none");
}
const pixels = (s, premul) => { const c = s instanceof Bitmap ? s.sk : drawable(s); if (c.getContext) return premul ? new Uint8Array(c.data()) : new Uint8Array(c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer.slice(0)); const k = createCanvas(c.width, c.height); k.getContext("2d").drawImage(c, 0, 0); return premul ? new Uint8Array(k.data()) : new Uint8Array(k.getContext("2d").getImageData(0, 0, k.width, k.height).data.buffer.slice(0)); };

/* ---------- WebGL ---------- */
function webgl(el, attrs, kind) {
  const b = box(el), gl = createGL(Math.max(1, b.w), Math.max(1, b.h), { ...attrs, antialias: !!attrs?.antialias, preserveDrawingBuffer: true }, { contextType: kind }), size = gl.getExtension("STACKGL_resize_drawingbuffer"); b.size = () => size.resize(Math.max(1, b.w), Math.max(1, b.h));
  const P = Object.create(Object.getPrototypeOf(gl)); let premul = false; const wrap = (name, f) => { const o = gl[name].bind(gl); gl[name] = (...a) => f(o, ...a); };
  wrap("pixelStorei", (o, k, v) => { if (k === gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL) { premul = !!v; return; } o(k, v); });
  // pictures and canvases are handed over as plain numbers
  const given = (s) => s && typeof s === "object" && !ArrayBuffer.isView(s) && !(s instanceof ArrayBuffer), chans = (f) => ({ [gl.RGBA]: 4, [gl.RGB]: 3, [gl.RG]: 2, [gl.RED]: 1, [gl.LUMINANCE]: 1, [gl.ALPHA]: 1, [gl.LUMINANCE_ALPHA]: 2 }[f] || 4);
  const flat = (s, f) => { const d = pixels(s, s instanceof Bitmap ? s.premul : premul), n = chans(f); if (n === 4) return d; const q = new Uint8Array((d.length / 4) * n); for (let i = 0, j = 0; i < d.length; i += 4) for (let k = 0; k < n; k++) q[j++] = d[i + k]; return q; };
  const loose = (o, s, f, go) => { const a = gl.getParameter(gl.UNPACK_ALIGNMENT), flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (flip && s instanceof Bitmap) gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const r = go(flat(s, f), s.videoWidth || s.naturalWidth || s.width, s.videoHeight || s.naturalHeight || s.height); gl.pixelStorei(gl.UNPACK_ALIGNMENT, a); if (flip && s instanceof Bitmap) gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); return r; };
  wrap("texImage2D", (o, ...a) => (a.length === 6 ? loose(o, a[5], a[3], (d, w, h) => o(a[0], a[1], a[2], w, h, 0, a[3], a[4], d)) : given(a[8]) ? loose(o, a[8], a[6], (d) => o(...a.slice(0, 8), d)) : o(...a)));
  wrap("texSubImage2D", (o, ...a) => (a.length === 7 ? loose(o, a[6], a[4], (d, w, h) => o(a[0], a[1], a[2], a[3], w, h, a[4], a[5], d)) : given(a[8]) ? loose(o, a[8], a[6], (d) => o(...a.slice(0, 8), d)) : o(...a)));
  // which programs are built, and which are drawn with for the first time while somebody plays
  const used = new WeakSet(); let now = null; wrap("linkProgram", (o, p) => { o(p); stats.programs.push(Math.round(clock.now)); }); wrap("useProgram", (o, p) => { now = p; o(p); });
  for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) wrap(k, (o, ...a) => { stats.draws++; if (now && !used.has(now)) { used.add(now); stats.fresh?.(Math.round(clock.now)); } if (!stats.blind) o(...a); });
  for (const k of ["bufferData", "bufferSubData"]) { const o = gl[k].bind(gl); gl[k] = (...a) => { if (!stats.blind) o(...a); }; } for (const k of ["texImage2D", "texSubImage2D", "generateMipmap"]) { const o = gl[k]; gl[k] = (...a) => { if (!stats.blind) o(...a); }; }
  void P; Object.defineProperty(gl, "canvas", { value: el, configurable: true }); W2.add(el); return gl;
}
export function canvases(window) {
  const C = window.HTMLCanvasElement.prototype; for (const [k, q] of [["width", "w"], ["height", "h"]]) Object.defineProperty(C, k, { configurable: true, get() { return box(this)[q]; }, set(v) { const b = box(this); v = Math.max(0, Math.floor(+v || 0)); if (b.gl) { if (b[q] !== v) { b[q] = v; b.size(); } return; } b[q] = v; if (b.sk) b.sk[k] = Math.max(1, v); } });
  C.getContext = function (kind, attrs) { const b = box(this); if (kind !== "2d") return b.ctx ? null : (b.gl ||= webgl(this, attrs, kind === "webgl2" ? "webgl2" : "webgl")); if (b.gl) return null; if (!b.ctx) { b.ctx = two(sk(this)); Object.defineProperty(b.ctx, "canvas", { value: this, configurable: true }); } return b.ctx; };
  C.toDataURL = function (t, q) { return sk(this).toDataURL(t, q); }; C.toBlob = function (f, t = "image/png") { const d = sk(this).toBuffer(t); setTimeout(() => f(new Blob([d], { type: t })), 0); };
}
function two(c) { const g = c.getContext("2d"), draw = g.drawImage.bind(g), pat = g.createPattern.bind(g), read = g.getImageData.bind(g); g.drawImage = (s, ...a) => { const d = drawable(s); if (d && d.width && d.height) draw(d, ...a); }; g.createPattern = (s, r) => pat(drawable(s), r); void read; return g; }
export class Offscreen { constructor(w, h) { this._c = createCanvas(w, h); } get width() { return this._c.width; } set width(v) { this._c.width = v; } get height() { return this._c.height; } set height(v) { this._c.height = v; } _sk() { return this._c; } getContext(k) { return k === "2d" ? (this._g ||= two(this._c)) : null; } transferToImageBitmap() { const c = createCanvas(this.width, this.height); c.getContext("2d").drawImage(this._c, 0, 0); return new Bitmap(c, true); } }
export const Data = class ImageData { constructor(a, b, c) { if (typeof a === "number") return new SkData(a, b); return new SkData(a, b, c); } };
export { Path2D };
/** What is on the screen, layer by layer, without the page's own buttons. */
export function shot(doc, W, H, S, extra) {
  const out = createCanvas(Math.round(W * S), Math.round(H * S)), g = out.getContext("2d"); g.scale(S, S); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const cam = doc.getElementById("cam"), hid = (e) => { for (; e && e !== doc.documentElement; e = e.parentElement) if (e.hidden || e.style?.display === "none") return true; return false; };
  if (cam?.srcObject && !hid(cam)) { const p = cam._sk(), k = Math.max(W / p.width, H / p.height), w = p.width * k, h = p.height * k; g.save(); if (cam.classList.contains("mirror")) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(p, (W - w) / 2, (H - h) / 2, w, h); g.restore(); }
  for (const e of [...doc.querySelectorAll("#gl, #stage, #fx, #glass")]) { if (hid(e)) continue; const b = box(e); if (!b.w || !b.h) continue; let c = b.sk; if (b.gl) { const gl = b.gl, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4), was = gl.getParameter(gl.FRAMEBUFFER_BINDING), pack = gl.PIXEL_PACK_BUFFER && gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, was); if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
      const q = new Uint8ClampedArray(d.length), row = w * 4; for (let y = 0; y < h; y++) { const s = (h - 1 - y) * row, t = y * row; for (let i = 0; i < row; i += 4) { const a = d[s + i + 3]; if (!a) { const m = Math.max(d[s + i], d[s + i + 1], d[s + i + 2]); if (!m) continue; } const k = a ? 255 / a : 1; q[t + i] = d[s + i] * k; q[t + i + 1] = d[s + i + 1] * k; q[t + i + 2] = d[s + i + 2] * k; q[t + i + 3] = a; } } c = createCanvas(w, h); c.getContext("2d").putImageData(new SkData(q, w, h), 0, 0); } if (c) g.drawImage(c, 0, 0, W, H); }
  extra?.(g, W, H); return out;
}

/* ---------- the camera ---------- */
export function camera(window, opt) {
  const v = window.document.getElementById("cam"), frame = createCanvas(opt.w || 480, opt.h || 854), g = frame.getContext("2d"); let src = null, room = null, calls = [], paused = true, t = 0; const tracks = [];
  loadImage(fs.readFileSync(path.join(ROOT, "tools/room.jpg"))).then((r) => { room = r; paint(); }); const paint = () => { if (!room) return; const k = Math.max(frame.width / room.width, frame.height / room.height), w = room.width * k, h = room.height * k; g.drawImage(room, (frame.width - w) / 2, (frame.height - h) / 2, w, h); opt.onPaint?.(g, frame.width, frame.height); };
  const def = (k, d) => Object.defineProperty(v, k, { configurable: true, ...d }); def("srcObject", { get: () => src, set: (s) => { src = s; } }); def("videoWidth", { get: () => (src ? frame.width : 0) }); def("videoHeight", { get: () => (src ? frame.height : 0) }); def("readyState", { get: () => (src ? 4 : 0) }); def("currentTime", { get: () => t, set: () => {} }); def("paused", { get: () => paused });
  v.play = async () => { paused = false; }; v.pause = () => { paused = true; }; v.load = () => {}; v.requestVideoFrameCallback = (f) => { calls.push(f); return calls.length; }; v._sk = () => frame;
  clock.video = (now) => { if (!src || !tracks.some((q) => q.readyState === "live")) return; t = now / 1000; if (opt.moves) paint(); const l = calls; calls = []; for (const f of l) f(now, {}); };
  const fault = opt.fault || {}; let asked = 0;
  return { paint, tracks, mediaDevices: { async getUserMedia(q) { asked++; const f = fault.at?.[asked - 1] || fault.always; await new Promise((k) => setTimeout(k, opt.cameraMs ?? 400)); if (f) throw Object.assign(new Error(f), { name: f }); const face = q.video?.facingMode?.ideal || q.video?.facingMode; const track = { kind: "video", readyState: "live", enabled: true, stop() { this.readyState = "ended"; }, getCapabilities: () => ({ torch: face === "environment", focusMode: ["continuous"] }), getSettings: () => ({ width: frame.width, height: frame.height, facingMode: face }), applyConstraints: async () => {}, addEventListener() {} }; tracks.push(track); return { face, getTracks: () => [track], getVideoTracks: () => [track] }; }, async enumerateDevices() { return [{ kind: "videoinput" }, { kind: "videoinput" }]; } } };
}

/* ---------- where things are: only what a finger can press ---------- */
export function layout(window, W, H) {
  const E = window.Element.prototype, R = (x, y, w, h) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }), none = R(0, 0, 0, 0), seen = (e) => { for (let q = e; q && q.tagName; q = q.parentElement) if (q.hidden) return false; return true; }, nth = (e, s) => [...e.parentElement.children].filter((q) => seen(q) && q.matches(s)).indexOf(e), m = (e, s) => e.matches(s);
  E.getBoundingClientRect = function () {
    const e = this; if (!e.isConnected || !seen(e)) return none; const px = (v, d) => (v && v.endsWith("px") ? parseFloat(v) : d);
    if (e.id === "back") return R(12, 12, 46, 46); if (e.id === "flip") return R(W - 58, 12, 46, 46); if (e.id === "torch") return R(W - 112, 12, 46, 46);
    if (m(e, ".lv-top")) { const l = px(e.style.left, 66), r = px(e.style.right, 66); return R(l, 9, W - l - r, 52); } if (m(e, ".lv-badge")) { const t = e.parentElement.getBoundingClientRect(); return R(t.left, 7, 56, 56); } if (m(e, ".lv-bar")) { const t = e.parentElement.getBoundingClientRect(), w = Math.min(236, t.width - 49); return R(t.left + 43, 25, w, 20); }
    if (m(e, ".lv-bar s")) { const b = e.parentElement.getBoundingClientRect(), l = parseFloat(e.style.left) || [24, 53, 82][nth(e, "s")] || 50; return R(b.left + (b.width * l) / 100 - 16, 18, 33, 33); } if (m(e, ".lv-stars s")) { const i = nth(e, "s"); return [R(36, 330, 104, 104), R(139, 300, 134, 134), R(272, 330, 104, 104)][i] || none; }
    if (m(e, ".lv-btn")) { const big = m(e, ".next, .big"), row = [...e.parentElement.children].filter((q) => m(q, ".lv-btn")), ws = row.map((q) => (m(q, ".next, .big") ? 98 : 66)), all = ws.reduce((a, b) => a + b, 0) + 24 * (row.length - 1), i = row.indexOf(e), x = (W - all) / 2 + ws.slice(0, i).reduce((a, b) => a + b, 0) + 24 * i, s = big ? 98 : 66; return R(x, 520 - s / 2, s, s); }
    if (m(e, ".lv-cell")) { const i = nth(e, ".lv-cell"); return R(40 + (i % 4) * 86, 250 + Math.floor(i / 4) * 86, 74, 74); } if (m(e, ".lv-page")) return R(0, 0, W, H);
    if (m(e, ".sets .round")) return R(12, 76 + nth(e, ".round") * 62, 50, 50); if (m(e, ".sets")) return R(12, 76, 50, 300); if (m(e, ".side .round")) return R(W - 68, 140 + nth(e, ".round") * 69, 56, 56); if (m(e, ".brushes *")) { const i = nth(e, ".brush"); return R(W - 82 - 242 + (i % 3) * 80, 154 + Math.floor(i / 3) * 80, 68, 68); }
    if (m(e, ".dot")) { const n = e.parentElement.children.length, s = Math.min(50, Math.max(34, W * 0.096)), gap = Math.min(8, W * 0.009), all = n * s + (n - 1) * gap; return R((W - all) / 2 + nth(e, ".dot") * (s + gap), 74, s, s); } if (m(e, ".strip .chip")) return R(16 + nth(e, ".chip") * 54 - (e.parentElement.scrollLeft || 0), H - 60, 46, 46); if (m(e, ".next")) return m(e, ".show") ? R(W - 78, H - 166, 62, 62) : none;
    if (m(e, ".round")) { const l = px(e.style.left, null), t = px(e.style.top, null); return R(l ?? W - 78, t ?? H - 166, 62, 62); }
    const own = window.__layout?.(e); if (own) return own; if (e === window.document.body || e.id === "hud" || e.id === "stage") return R(0, 0, W, H); return none;
  };
  for (const k of ["offsetWidth", "clientWidth"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return this.getBoundingClientRect().width; } }); for (const k of ["offsetHeight", "clientHeight"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return this.getBoundingClientRect().height; } });
  Object.defineProperty(window.HTMLElement.prototype, "offsetLeft", { configurable: true, get() { return this.getBoundingClientRect().left; } }); E.scrollIntoView = () => {}; E.scrollTo = function (o) { this.scrollLeft = o?.left || 0; }; E.animate = () => ({ onfinish: null, cancel() {}, finished: Promise.resolve(), addEventListener() {} }); E.setPointerCapture = () => {};
}

/* ---------- a loudspeaker that only keeps count ---------- */
export const heard = { starts: [], nodes: 0 };
export function sound() {
  const param = (v = 0) => ({ value: v, setValueAtTime(x) { this.value = x; return this; }, linearRampToValueAtTime(x) { this.value = x; return this; }, exponentialRampToValueAtTime(x) { if (!(x > 0)) throw new RangeError("exponentialRamp to " + x); this.value = x; return this; }, setTargetAtTime(x) { this.value = x; return this; }, setValueCurveAtTime() { return this; }, cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; } });
  const finite = (v, what) => { if (v !== undefined && !Number.isFinite(v)) throw new TypeError("sound: " + what + " is " + v); };
  class Node_ { constructor(c) { this.context = c; heard.nodes++; for (const k of ["gain", "frequency", "detune", "Q", "pan", "playbackRate", "delayTime", "threshold", "knee", "ratio", "attack", "release"]) this[k] = param(k === "gain" || k === "playbackRate" ? 1 : 0); } connect(n) { return n; } disconnect() {} start(t, off, d) { finite(t, "start"); this.t0 = Math.max(t || 0, this.context.currentTime); heard.starts.push([Math.round(clock.now), this.buffer ? "buffer" : "tone"]); if (heard.starts.length > 20000) heard.starts.splice(0, 10000); if (this.buffer && !this.loop) this.end(this.t0 + (d ?? this.buffer.duration - (off || 0)) / (this.playbackRate.value || 1)); } stop(t) { finite(t, "stop"); this.end(Math.max(t || 0, this.context.currentTime)); } end(t) { clearTimeout(this.timer); this.timer = setTimeout(() => this.onended?.({}), Math.max(0, (t - this.context.currentTime) * 1000)); } addEventListener(k, f) { if (k === "ended") this.onended = f; } getFloatTimeDomainData() {} }
  const buffer = (ch, n, rate) => { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { numberOfChannels: ch, length: n, sampleRate: rate, duration: n / rate, getChannelData: (i) => d[i], copyToChannel(a, i) { d[i].set(a); } }; };
  return class AudioContext { constructor() { this.sampleRate = 48000; this.state = "running"; this.destination = new Node_(this); this.listener = {}; return new Proxy(this, { get: (t, k) => (k in t ? t[k] : typeof k === "string" && k.startsWith("create") ? () => new Node_(t) : undefined) }); } get currentTime() { return clock.now / 1000; } async resume() { this.state = "running"; } async suspend() {} async close() {} createBuffer(a, b, c) { return buffer(a, b, c); } async decodeAudioData(d, ok) { const b = buffer(1, Math.max(1, Math.round((d.byteLength * 8) / 48000) * 48000), 48000); ok?.(b); return b; } };
}
export { GlobalFonts, zlib, page };

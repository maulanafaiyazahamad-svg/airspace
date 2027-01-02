// Runs the hand tracker on its own thread, so drawing never waits for it. It gets everything it needs
// from the page (code, model, camera pictures) and never touches the network, which also keeps it working
// inside the Android app, where a worker's own requests may not reach the app's file server.
let tracker = null, pic = null, ctx = null, tiny = null, last = 0, real = false;
/** The model file is a zip whose files are not squeezed. Gives a copy in which the file `name` is another one. */
function swap(zip, name, data) {
  let crc = -1; { const T = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[i] = c; } for (let i = 0; i < data.length; i++) crc = T[(crc ^ data[i]) & 255] ^ (crc >>> 8); crc = (crc ^ -1) >>> 0; }
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength), end = zip.length - 22, text = new TextDecoder(), parts = [], dir = []; if (v.getUint32(end, true) !== 0x06054b50) throw new Error("zip"); let at = 0, o = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const n = v.getUint16(o + 28, true), label = zip.slice(o + 46, o + 46 + n), other = text.decode(label) === name, from = v.getUint32(o + 42, true), start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), body = other ? data : zip.subarray(start, start + v.getUint32(o + 20, true));
    const head = zip.slice(o, o + 46), h = new DataView(head.buffer), local = new Uint8Array(30), l = new DataView(local.buffer); h.setUint16(8, 0, true); if (other) h.setUint32(16, crc, true); h.setUint32(20, body.length, true); h.setUint32(24, body.length, true); h.setUint16(30, 0, true); h.setUint16(32, 0, true); h.setUint32(42, at, true);
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, h.getUint16(6, true), true); l.setUint32(10, h.getUint32(12, true), true); l.setUint32(14, h.getUint32(16, true), true); l.setUint32(18, body.length, true); l.setUint32(22, body.length, true); l.setUint16(26, n, true);
    parts.push(local, label, body); dir.push(head, label); at += 30 + n + body.length; o += 46 + n + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  const tail = zip.slice(end, end + 22), t = new DataView(tail.buffer), size = dir.reduce((a, q) => a + q.length, 0); t.setUint32(12, size, true); t.setUint32(16, at, true); const out = new Uint8Array(at + size + 22); let k = 0; for (const q of [...parts, ...dir, tail]) { out.set(q, k); k += q.length; } return out;
}
// A hand that is far away, as with the phone standing on a table, is too small for the tracker: it looks at the whole picture in 192 by 192 points. So when no hand was seen for a few pictures, every second look goes to a
// part of the picture, as large as the whole: the middle, lower left, lower right. Where a hand is found that way, it goes on looking there, because the tracker follows a hand inside the picture it knows. near: [x, y, size], null: the whole picture.
const PART = 0.58, SMALL = 0.078, LARGE = 0.22, long = (a) => Math.hypot((a[9].x - a[0].x) * pic.width, (a[9].y - a[0].y) * pic.height) / Math.max(pic.width, pic.height), PARTS = [[0.21, 0.24], [0, 0.36], [0.42, 0.36]], keepIn = (v) => Math.max(0, Math.min(1 - PART, v)); let near = null, missed = 0, turn = 0;
function found(a) {
  missed = 0; if (!near) { closer(a); return; } let x = 0, y = 0; for (const i of [0, 5, 9, 17]) { x += a[i].x / 4; y += a[i].y / 4; } const size = long(a), [nx, ny] = near;
  for (const p of a) { p.x = nx + p.x * PART; p.y = ny + p.y * PART; p.z *= PART; }
  if (size > LARGE) near = null; else if (x < 0.17 || x > 0.83 || y < 0.17 || y > 0.83) near = [keepIn(nx + (x - 0.5) * PART), keepIn(ny + (y - 0.5) * PART)];        // it has come close, or it is about to leave this part
}
// A hand that is seen, but small: from now on only the part around it is looked at, so that the tracker gets its fingers almost twice as large. Otherwise it takes one finger for another.
function closer(a) { if (long(a) > SMALL) return; let x = 0, y = 0; for (const i of [0, 5, 9, 17]) { x += a[i].x / 4; y += a[i].y / 4; } near = [keepIn(x - PART / 2), keepIn(y - PART / 2)]; }
function lost() { if (++missed < 3) return; turn++; near = turn & 1 ? PARTS[(turn >> 1) % 3] : null; }
const look = (frame, t) => tracker.detectForVideo(frame, (last = Math.max(last + 0.1, t)));
onmessage = async ({ data: m }) => {
  if (m.init) {
    try {
      const { HandLandmarker } = await import(m.bundle); m.options.baseOptions.modelAssetBuffer = m.lite ? swap(m.model, "hand_landmarks_detector.tflite", new Uint8Array(m.lite)) : m.model;
      tracker = await HandLandmarker.createFromOptions({ wasmLoaderPath: m.loader, wasmBinaryPath: m.wasm }, m.options);
      if (m.warm) look(m.warm, performance.now()); postMessage({ ready: true }); if (m.warm) warm(m.warm);
    } catch (e) { postMessage({ failed: String(e) }); }
    return;
  }
  real = true; const out = { t: m.t }, t0 = performance.now(), f = m.frame; let send = [];
  try {
    // A small picture is enough to see a hand, and it is much less work to carry about.
    const w = f.displayWidth || f.width, h = f.displayHeight || f.height, k = Math.min(1, m.size / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
    if (!pic) { pic = new OffscreenCanvas(W, H); ctx = pic.getContext("2d", { alpha: false }); } if (pic.width !== W || pic.height !== H) { pic.width = W; pic.height = H; }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; if (near) ctx.drawImage(f, near[0] * w, near[1] * h, PART * w, PART * h, 0, 0, W, H); else ctx.drawImage(f, 0, 0, W, H);
    if (m.light) { tiny ||= new OffscreenCanvas(12, 16).getContext("2d", { willReadFrequently: true }); tiny.drawImage(pic, 0, 0, 12, 16); const d = tiny.getImageData(0, 0, 12, 16).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; out.light = sum / (d.length / 4) / 255; }
    // a dim room is made brighter: the picture is added to itself
    for (let g = m.lift; g > 1.03;) { const a = Math.min(1, g - 1); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a; ctx.drawImage(pic, 0, 0); g /= 1 + a; }
    const r = look(pic, m.t), a = r.landmarks[0], w3 = r.worldLandmarks[0];
    if (a) found(a); else lost(); out.part = !!near;
    if (a) {
      const q = new Float32Array(126);
      for (let i = 0; i < 21; i++) { q[i * 6] = a[i].x; q[i * 6 + 1] = a[i].y; q[i * 6 + 2] = a[i].z; q[i * 6 + 3] = w3[i].x; q[i * 6 + 4] = w3[i].y; q[i * 6 + 5] = w3[i].z; }
      out.points = q; send = [q.buffer]; out.side = r.handedness?.[0]?.[0]?.categoryName || "";
    }
  } catch (e) { out.error = String(e); }
  f.close(); out.ms = performance.now() - t0;
  postMessage(out, send);
};
// The first looks are slow, because the code is made ready while it runs. So it looks at a picture of a hand a few times while nobody waits, and says how long it takes then.
async function warm(frame) {
  const all = []; for (let i = 0; i < 16 && !real; i++) { const t0 = performance.now(); try { look(frame, t0); } catch { break; } all.push(performance.now() - t0); await new Promise((k) => setTimeout(k, 8)); }
  frame.close(); if (all.length > 9) postMessage({ bench: all.slice(-6).sort((a, b) => a - b)[2] });
}

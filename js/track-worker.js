// Runs the hand tracker on its own thread, so drawing never waits for it. It gets everything it needs
// from the page (code, model, camera frames) and never touches the network, which also keeps it working
// inside the Android app, where a worker's own requests may not reach the app's file server.
let tracker = null;
onmessage = async ({ data: m }) => {
  if (m.init) {
    try {
      const { HandLandmarker } = await import(m.bundle);
      tracker = await HandLandmarker.createFromOptions({ wasmLoaderPath: m.loader, wasmBinaryPath: m.wasm }, m.options);
      postMessage({ ready: true });
    } catch (e) { postMessage({ failed: String(e) }); }
    return;
  }
  const out = { t: m.t }, t0 = performance.now(); let send = [];
  try {
    const r = tracker.detectForVideo(m.frame, m.t), a = r.landmarks[0], w = r.worldLandmarks[0];
    if (a) {
      const f = new Float32Array(126);
      for (let i = 0; i < 21; i++) { f[i * 6] = a[i].x; f[i * 6 + 1] = a[i].y; f[i * 6 + 2] = a[i].z; f[i * 6 + 3] = w[i].x; f[i * 6 + 4] = w[i].y; f[i * 6 + 5] = w[i].z; }
      out.points = f; send = [f.buffer]; out.side = r.handedness?.[0]?.[0]?.categoryName || "";
    }
  } catch (e) { out.error = String(e); }
  m.frame.close();
  out.ms = performance.now() - t0;
  postMessage(out, send);
};

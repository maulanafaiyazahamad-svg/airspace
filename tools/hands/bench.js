// How quick and how exact is a hand model? Runs it over a film of a hand whose points are known (tools/art/mkcarrom.py writes them) and says ms per picture, how far the points lie beside the true ones, and how much they tremble.
//   node tools/hands/bench.js <film.mjpeg> <points.json> <model.task> [CPU or GPU] [pictures 150] [times slower 1] [size 480x640]      env TV=folder of another tasks-vision, OUT=points.json
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [,, film, points, task, delegate = "CPU", n = "150", slow = "1", size = "480x640"] = process.argv, A = path.join(__dirname, "../..");
(async () => {
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "fr-")); const [w, h] = size.split("x");
  execFileSync("ffmpeg", ["-loglevel", "error", "-r", "30", "-i", film, "-frames:v", n, "-vf", `scale=${w}:${h}`, "-q:v", "2", path.join(dir, "%04d.jpg")]);
  const count = fs.readdirSync(dir).length;
  const s = http.createServer((q, r) => { const u = new URL(q.url, "http://x").pathname; let f = process.env.TV && u.startsWith("/vendor/mediapipe/") ? path.join(process.env.TV, u.slice(18)) : u.startsWith("/f/") ? path.join(dir, u.slice(3)) : u === "/task" ? task : path.join(A, u); if (u === "/") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<body></body>"); } r.writeHead(200, { "content-type": f.endsWith("js") ? "text/javascript" : f.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((k) => s.listen(0, k)); const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 300)));
  await p.goto(`http://127.0.0.1:${s.address().port}/`); if (+slow > 1) { const c = await p.context().newCDPSession(p); await c.send("Emulation.setCPUThrottlingRate", { rate: +slow }); }
  const truth = JSON.parse(fs.readFileSync(points, "utf8"));
  const r = await p.evaluate(async ({ count, delegate }) => {
    const { FilesetResolver, HandLandmarker } = await import("/vendor/mediapipe/vision_bundle.mjs"), fs = await FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm"), t00 = performance.now();
    const t = await HandLandmarker.createFromOptions(fs, { runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4, baseOptions: { modelAssetBuffer: new Uint8Array(await (await fetch("/task")).arrayBuffer()), delegate } }), made = performance.now() - t00;
    const pics = []; for (let i = 1; i <= count; i++) pics.push(await createImageBitmap(await (await fetch(`/f/${String(i).padStart(4, "0")}.jpg`)).blob()));
    const out = [], ms = []; for (let i = 0; i < pics.length; i++) { const t0 = performance.now(), r = t.detectForVideo(pics[i], 1000 + i * 33.3); ms.push(performance.now() - t0); out.push(r.landmarks[0] ? r.landmarks[0].map((q) => [q.x, q.y, q.z]) : null); }
    return { out, ms, made, w: pics[0].width, h: pics[0].height };
  }, { count, delegate });
  const ms = r.ms.slice(10).sort((a, b) => a - b), errs = [], jit = []; let lost = 0; let prev = null, pt = null;
  const T = (truth.points || truth.pts || truth); r.out.forEach((o, i) => { const t = T[i]; if (!o || !t) { if (t && !o) lost++; prev = null; return; } const e = o.map((q, k) => [q[0] * 480 - t[k][0], q[1] * 640 - t[k][1]]); errs.push(Math.sqrt(e.reduce((a, q) => a + q[0] ** 2 + q[1] ** 2, 0) / 21)); if (prev) jit.push(Math.sqrt(e.reduce((a, q, k) => a + (q[0] - prev[k][0]) ** 2 + (q[1] - prev[k][1]) ** 2, 0) / 21)); prev = e; });
  errs.sort((a, b) => a - b); jit.sort((a, b) => a - b); const q = (a, f) => a.length ? a[Math.floor(a.length * f)].toFixed(1) : "-";
  console.log(`${path.basename(task)} ${delegate} ${path.basename(film)} ${size}: made ${r.made.toFixed(0)} ms, ms per picture ${q(ms, .5)} (p90 ${q(ms, .9)}), error px ${q(errs, .5)} (p90 ${q(errs, .9)}), tremble ${q(jit, .5)} (p90 ${q(jit, .9)}), lost ${lost}/${r.out.length}`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(r.out)); await b.close(); s.close(); fs.rmSync(dir, { recursive: true });
})().catch((e) => { console.error(String(e).slice(0, 800)); process.exit(1); });

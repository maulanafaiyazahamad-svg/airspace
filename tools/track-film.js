// real tracker + fake camera film: which sign does the app see in each part of the film?
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = "/home/user/airspace", film = process.argv[2], worker = process.argv[3] !== "page", secs = +(process.argv[4] || 9);
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png" };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
  const b = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + film, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] })).newPage();
  p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 300))); p.on("console", (m) => { if (/error|fail/i.test(m.text()) && !/INFO|XNNPACK/.test(m.text())) console.log("LOG", m.text().slice(0, 200)); });
  await p.addInitScript((w) => { if (!w) localStorage.setItem("shahzad.worker", "0"); localStorage.setItem("shahzad.cpu", "1"); }, worker);
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/?u=1`); await p.evaluate(() => document.querySelector("[data-go=kb]").click());
  await p.waitForFunction(() => ["on", "off"].includes(document.getElementById("lamp").dataset.s), null, { timeout: 60000 }); console.log("tracker ready after", Date.now() - t0, "ms");
  await p.evaluate(async () => { const c = await import("./js/core.js"); window.__c = c; window.__log = []; let last = performance.now(), worst = 0, n = 0; const f = (t) => { worst = Math.max(worst, t - last); last = t; n++; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__frames = () => [n, Math.round(worst)]; c.hand.on((type) => { if (type === "frame") window.__log.push((c.hand.pinched ? "PINCH/" : "") + c.hand.sign); if (type === "lost") window.__log.push("LOST"); }); });
  await p.waitForTimeout(secs * 1000);
  const r = await p.evaluate(() => ({ log: window.__log, where: window.__c.tracker, fr: window.__frames(), side: window.__c.hand.side }));
  let runs = []; for (const s of r.log) { const l = runs[runs.length - 1]; if (l && l[0] === s) l[1]++; else runs.push([s, 1]); }
  console.log(JSON.stringify(r.where), "side", r.side, "| frames, longest gap ms:", r.fr.join(", ")); console.log(runs.map(([s, n]) => s + "x" + n).join("  "));
  await p.screenshot({ path: process.argv[5] || "track.png" }); await b.close(); srv.close();
})();

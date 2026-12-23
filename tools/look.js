// node look.js out.png <go id> <js run in page, may be async, gets app helpers> [wait] : one picture of the real app
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), ROOT = "/home/user/airspace";
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const src = fs.readFileSync(ROOT + "/tools/test.js", "utf8"), take = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const kit = take("const OPEN =", "/* ---------- running"); const [,, out, go, code = "", wait = "400", scale = "1", level = ""] = process.argv;
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
  const film = process.env.FILM || require("os").tmpdir() + "/room.mjpeg";
  const b = await chromium.launch({ args: ["--use-file-for-fake-video-capture=" + film, "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  const [vw, vh] = (process.env.VIEW || "412x915").split("x").map(Number);
  const p = await (await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: +scale, permissions: ["camera"] })).newPage();
  p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).split("\n").slice(0, 4).join(" | "))); p.on("console", (m) => { if (m.type() === "error" || m.type() === "log") console.log("LOG", m.text().slice(0, 300)); });
  if (level) await p.addInitScript((l) => localStorage.setItem("shahzad.quality", l), level);
  await p.addInitScript(eval(`(() => { ${kit}; return "(" + handDriver + ")(" + JSON.stringify(POSES) + "," + JSON.stringify(ANCHOR) + ")"; })()`));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?u=1`);
  if (go !== "-") { await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), go); await p.waitForFunction(() => !document.getElementById("bar").hidden && document.getElementById("cam").videoWidth, null, { timeout: 20000 }); await p.waitForTimeout(900); }
  if (code) { const r = await p.evaluate(`(async () => { const G = window.shahzad.game, wait = (ms) => new Promise((k) => setTimeout(k, ms)); ${code} })()`); if (r !== undefined) console.log(JSON.stringify(r)); }
  await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

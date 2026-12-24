// How long does somebody wait? Plays what happens in the Android app: its file server fetches every live file from GitHub, one after the other, never two at once
// (MainActivity.java), and only vendor/, icons/ and the hand model lie on the phone. Says when the home screen is there, when a game is, and when the hand is seen.
//   node tools/phone.js film.mjpeg <go id> [rounds 2] [ms per live file 180] [KB per second 1500] [slower 4]      env APP=another copy of the app, LOOSE=1 not the finished app but its many files, WAIT=ms on the home screen before the tap, LIST=1 names the files, SHOT=x.png a picture 150 ms after the tap
const { launch, ROOT } = require("./lib.js"), http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const [,, film, go = "carrom", rounds = "2", lag = "180", speed = "1500", slow = "4"] = process.argv, APP = process.env.APP || ROOT, wait = +(process.env.WAIT || 3200);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".woff2": "font/woff2" };
const sleep = (ms) => new Promise((k) => setTimeout(k, ms));
(async () => {
  let line = Promise.resolve(), log = [];
  const s = http.createServer((q, r) => {
    const rel = decodeURIComponent(new URL(q.url, "http://x").pathname).slice(1) || "index.html", f = path.join(APP, rel), fixed = rel.startsWith("vendor/") || rel === "hand_landmarker.task" || rel.startsWith("icons/");
    line = line.then(async () => {
      if (!fs.existsSync(f)) { await sleep(+lag); r.writeHead(404); return r.end(); }
      const body = fs.readFileSync(f), zip = /\.(js|mjs|css|json|html)$/.test(rel) ? 0.3 : 1; if (!fixed) { await sleep(+lag + body.length * zip / +speed); log.push(rel); } else await sleep(body.length / 80000);
      r.writeHead(200, { "content-type": TYPES[path.extname(rel)] || "application/octet-stream", "cache-control": "no-store", "access-control-allow-origin": "*" }); r.end(body);
    });
  });
  await new Promise((k) => s.listen(0, "127.0.0.1", k)); const url = `http://127.0.0.1:${s.address().port}/` + (process.env.LOOSE ? "" : "?built");
  const b = await launch(film), ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, permissions: ["camera"] });
  for (let i = 0; i < +rounds; i++) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = async (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; await new Promise((k) => setTimeout(k, 700)); return ask(c); }; window.ShahzadNative = { source: () => "test" }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.fixed", "1"); });
    const c = await ctx.newCDPSession(p); await c.send("Emulation.setCPUThrottlingRate", { rate: +slow });
    log = []; const t0 = Date.now(); await p.goto(url, { waitUntil: "commit" }); await p.waitForSelector(`[data-go=${go}]`, { state: "attached" }); await p.waitForFunction(() => window.shahzad && getComputedStyle(document.getElementById("splash")).visibility === "hidden"); const home = Date.now() - t0, files = log.length;
    await sleep(wait); const n1 = log.length, t1 = Date.now(); await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), go); if (process.env.SHOT) { await sleep(150); await p.screenshot({ path: process.env.SHOT }); }
    const see = async (what, f) => { await p.waitForFunction(f, null, { timeout: 120000, polling: 30 }); return `${what} ${((Date.now() - t1) / 1000).toFixed(1)} s`; };
    const out = [await see("camera", () => document.getElementById("cam").videoWidth > 0), await see("game", () => window.shahzad.game?.debug().ready && (document.getElementById("cover")?.className !== "up")), await see("tracker", () => window.shahzad.tracker.ready), await see("hand", () => window.__hand.present)];
    console.log(`start ${i + 1}: home after ${(home / 1000).toFixed(1)} s (${files} live files). After the tap: ${out.join(", ")} (${log.length - n1} live files)`); if (process.env.LIST) console.log(log.join(" "));
    await p.close();
  }
  await b.close(); s.close();
})().catch((e) => { console.error(e); process.exit(1); });

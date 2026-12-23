// Makes the little brush pictures (assets/ui/brush-*.webp) with the real brushes: node tools/brushes.js
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { ROOT, serve, launch } = require("./lib.js");
(async () => {
  const srv = await serve();
  const b = await launch(); const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, permissions: ["camera"] })).newPage(); fs.mkdirSync(path.join(ROOT, "assets/ui"), { recursive: true });
  await p.addInitScript(() => { window.__demo = true; localStorage.setItem("shahzad.quality", "4"); }); await p.goto(srv.url + "?u=1"); await p.waitForSelector("[data-go=drawing]"); await p.evaluate(() => document.querySelector("[data-go=drawing]").click()); await p.waitForTimeout(1500); await p.addStyleTag({ content: "#hud,#bar,#loading,#cam{display:none!important} html,body{background:#131b29!important}" });
  for (const [k, c] of [["neon", 0x21d4ff], ["rainbow", 0xffffff], ["glitter", 0xffd21f], ["paint", 0xff2b4e], ["chalk", 0xffffff], ["phool", 0], ["dil", 0], ["tare", 0]]) {
    await p.evaluate(async ([k, c]) => { const T = window.shahzad.game.test, w = (ms) => new Promise((r) => setTimeout(r, ms)); T.dark(2); T.use(k, c, 2); await w(500); T.put(Array.from({ length: 50 }, (_, i) => { const u = i / 49; return [206 + (u - 0.5) * 118, 480 - Math.sin(u * 6.283) * 40]; }), false); await w(700); }, [k, c]);
    const png = path.join(require("os").tmpdir(), "b.png"); await p.screenshot({ path: png, clip: { x: 206 - 96, y: 480 - 96, width: 192, height: 192 } }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=160:160:flags=lanczos", "-quality", "82", path.join(ROOT, `assets/ui/brush-${k}.webp`)]);
    await p.evaluate(() => document.querySelector("[data-t=bin]").click()); await p.waitForTimeout(1500);
  }
  await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

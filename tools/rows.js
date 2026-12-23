// What the app sees when it looks for the edges of a hand: the colours on its short lines (js/engine/outline.js), with the real tracker on a film.
// node tools/rows.js film.mjpeg out.json ; env COUNT=6 EVERY=150 (ms). tools/art/tips.py makes a picture of the lines beyond the fingertips
const { serve, launch } = require("./lib.js"), fs = require("fs"), [,, film, out] = process.argv;
(async () => {
  const s = await serve(), b = await launch(film), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 300)));
  await p.addInitScript(() => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; return ask(c); }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.quality", "1"); });
  await p.goto(s.url + "?u=1"); await p.waitForSelector("[data-go=mehndi]"); await p.evaluate(() => document.querySelector("[data-go=mehndi]").click()); await p.waitForFunction(() => window.shahzad.tracker.ready && window.shahzad.game?.debug().ready && window.shahzad.game.debug().on, null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const r = await p.evaluate(async ([n, ms]) => { const o = await import("./js/engine/outline.js"), a = []; for (let i = 0; i < n; i++) { a.push({ ...o.outlineRows(), d: o.outlineDebug() }); await new Promise((k) => setTimeout(k, ms)); } return a; }, [+(process.env.COUNT || 6), +(process.env.EVERY || 150)]); fs.writeFileSync(out, JSON.stringify(r)); await b.close(); s.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

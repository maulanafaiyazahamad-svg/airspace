// Carrom with the real tracker on a film of a hand that takes the striker, pulls it back and lets go: does it shoot, and where to?
//   node tools/aim.js carrom_back.mjpeg 40 [front] [pictures]      env LEVEL=0 to 4 (films from tools/art/mkcarrom.py, which also says how the hand really moved)
const { serve, launch } = require("./lib.js"), [,, film, secs = "40", front = "", shots = ""] = process.argv;
const PULLS = [[246, [222, 590]], [150, [112, 600]], [206, [214, 540]]];
(async () => {
  const s = await serve(), b = await launch(film), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 400)));
  await p.addInitScript((level) => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; return ask(c); }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.quality", level); }, process.env.LEVEL || "0");
  await p.goto(s.url + "?u=1"); await p.waitForSelector("[data-go=carrom]"); if (front) await p.click("[data-cam=user]"); await p.evaluate(() => { window.shahzad.quality.fixed = true; document.querySelector("[data-go=carrom]").click(); });
  await p.waitForFunction(() => window.shahzad.tracker.ready && window.shahzad.game?.debug().ready, null, { timeout: 60000 }); await p.evaluate(() => window.shahzad.game.test.against(true));
  const film_ = p.evaluate(async ({ secs, PULLS, front }) => {
    const G = window.shahzad.game, T = G.test.T, wait = (ms) => new Promise((k) => setTimeout(k, ms)), t0 = performance.now(), log = [], deg = 180 / Math.PI; let n = 0, was = false, slid = 0, seen = 0, all = 0, top = null;
    const want = PULLS.map(([x, [px, py]]) => { const f = front ? (v) => 412 - v : (v) => v, y = T.eye(0, -T.LINE)[1], a = T.below(f(x), y), q = T.below(f(px), py); return { x: a[0], a: Math.atan2(-T.LINE - q[1], a[0] - q[0]) * deg }; }); log.push("really: " + want.map((w) => `x ${w.x.toFixed(1)} ${w.a.toFixed(1)}°`).join(", "));
    while (performance.now() - t0 < secs * 1000) {
      const d = G.debug(), t = ((performance.now() - t0) / 1000).toFixed(1); all++; if (window.shahzad.ptr.on) seen++; if (d.phase === "mine" && d.left < 19 - 3) G.test.set([[3, 0, 20], [1, -20, 20], [2, 20, 24]]); if (d.hold && !was) { log.push(`${t} takes it`); top = null; } if (d.hold) top = d.hold;
      if (!d.hold && was) log.push(`${t} lets go at x ${d.last && d.shots > n ? d.last.x : d.s?.x}, ${d.shots > n ? `shot ${d.last.a}° (before the magnet ${top.raw}°) speed ${d.last.v}` : `NO SHOT ${JSON.stringify(top)}`}`); n = d.shots; was = !!d.hold; await wait(30);
    }
    log.push(`hand seen in ${Math.round((100 * seen) / all)}% of the time, shots ${n}`); return log;
  }, { secs: +secs, PULLS, front: !!front });
  if (shots) for (let i = 0; i < 12; i++) { await p.waitForTimeout(600); await p.screenshot({ path: `${shots}-${String(i).padStart(2, "0")}.png` }); }
  console.log(film.split("/").pop(), front); console.log((await film_).join("\n")); await b.close(); s.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

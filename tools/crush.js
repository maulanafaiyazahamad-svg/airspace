// Robo Haath with the real tracker on a film of a hand that opens and closes: how often is a thing taken, crushed, lost?
//   node tools/crush.js film.mjpeg 40 [front]      (films with fists from tools/art/mkpkk.py)
const { serve, launch } = require("./lib.js"), [,, film, secs = "40", front = ""] = process.argv;
(async () => {
  const s = await serve(), b = await launch(film), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 400)));
  await p.addInitScript(() => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; return ask(c); }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.quality", "0"); });
  await p.goto(s.url + "?u=1"); await p.waitForSelector("[data-go=robohaath]"); if (front) await p.click("[data-cam=user]"); await p.evaluate(() => { window.shahzad.quality.fixed = true; document.querySelector("[data-go=robohaath]").click(); });
  await p.waitForFunction(() => window.shahzad.tracker.ready && window.shahzad.game?.debug().loaded && window.shahzad.game.debug().on, null, { timeout: 60000 });
  const r = await p.evaluate(async (secs) => {
    const G = window.shahzad.game, log = [], wait = (ms) => new Promise((k) => setTimeout(k, ms)), t0 = performance.now(); G.test.dressed(); let shut = false, was = "", lost = 0, closings = [], grabs = 0, crushed = 0, lamps0 = 0, held = false, n = 0;
    while (performance.now() - t0 < secs * 1000) {
      const d = G.debug(), T = G.test.thing(), t = +((performance.now() - t0) / 1000).toFixed(1); n++;
      if (T && !T.held && d.grip && d.on && d.closed < 0.4) { T.hx = d.grip[0]; T.hy = d.grip[1]; }
      const c = d.on ? d.closed > 0.5 : shut; if (c && !shut) closings.push({ t, near: d.near, free: !!T && T.t > 0.5, got: false }); shut = c;
      const h = !!T?.held; if (h && !held) { grabs++; const q = closings[closings.length - 1]; if (q && t - q.t < 0.9) q.got = true; log.push(`${t} grab ${T.id}${d.frozen ? " (lost)" : ""} closed ${d.closed} near ${d.near}`); } if (!h && held && T) log.push(`${t} let go p ${T.p.toFixed(2)}`); held = h;
      const k = d.bits + (d.gem ? 100 : 0); if (d.lamps !== lamps0) { log.push(`${t} lamps ${d.lamps}`); lamps0 = d.lamps; crushed++; } await wait(50);
    }
    return { closings, grabs, crushed, log, heere: G.debug().heere, late: G.debug().late, n };
  }, +secs);
  console.log(film.split("/").pop(), "closings", r.closings.length, "with a thing near", r.closings.filter((c) => c.free && c.near < 2).length, "got", r.closings.filter((c) => c.got).length, "grabs", r.grabs, "crushed", r.crushed, "diamonds", r.heere, JSON.stringify(r.late)); console.log(r.log.join("\n")); console.log(r.closings.filter((c) => !c.got).map((c) => `${c.t}:${c.near}${c.free ? "" : "x"}`).join(" "));
  await b.close(); s.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

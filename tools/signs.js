// Does the game read the player's sign right? Plays a film of tools/art/mkpkk.py with the real tracker. The count of the game is started together with every round of the film,
// and what the game decides is compared with the sign that is really shown. node tools/signs.js film.mjpeg true.json [seconds] [picture.png]     FRONT=1 uses the front camera
const { serve, launch } = require("./lib.js"), fs = require("fs"), [,, film, truth, secs = "58", shot = ""] = process.argv;
(async () => {
  const s = await serve(), b = await launch(film), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 400)));
  await p.addInitScript(() => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; return ask(c); }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.quality", "0"); });
  await p.goto(s.url + "?u=1"); await p.waitForSelector("[data-go=patthar]"); if (process.env.FRONT) await p.click("[data-cam=user]"); await p.evaluate(() => document.querySelector("[data-go=patthar]").click());
  await p.waitForFunction(() => window.shahzad.tracker.ready && window.shahzad.game?.debug().ready, null, { timeout: 60000 });
  await p.evaluate(async () => {
    const c = await import("./js/core.js"), v = document.getElementById("cam"), k = document.createElement("canvas"), x = k.getContext("2d", { willReadFrequently: true }), G = window.shahzad.game, t = G.test; k.width = 120; k.height = 4; window.__out = []; window.__signs = []; let round = -1, was = "", n = -1, begun = 0;
    // the pretend camera may hand out the film in another size: the squares are at 180..300 of 480
    const number = () => { const f = v.videoWidth / 480; x.drawImage(v, 180 * f, 7 * f, 120 * f, 3 * f, 0, 0, 120, 4); const d = x.getImageData(0, 0, 120, 4).data; let r = 0; for (let b = 0; b < 12; b++) if (d[(120 + b * 10 + 5) * 4] > 128) r |= 1 << b; return r; };
    c.hand.on((e) => { if (e === "frame") { const [q, sure] = t.sign(); window.__signs.push([n, q, +sure.toFixed(2)]); } if (e === "lost") window.__signs.push([n, -1, 0]); });
    const f = () => { n = number(); const r = Math.floor(n / 120), d = G.debug(); if (r !== round && n % 120 < 8) { round = r; begun = n; t.start(); } if (d.phase !== was) { if (d.phase === "fight") window.__out.push([round, d.mine, n - round * 120, d.t]); if (d.phase === "again") window.__out.push([round, "unclear", n - round * 120, d.t]); was = d.phase; } requestAnimationFrame(f); }; f();
  });
  if (shot) { await p.waitForFunction(() => window.__out.length > 1, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(500); await p.screenshot({ path: shot }); }
  await p.waitForTimeout(+secs * 1000); const r = await p.evaluate(() => ({ out: window.__out, signs: window.__signs, t: window.shahzad.tracker })), T = JSON.parse(fs.readFileSync(truth)), N = ["patthar", "kaagaz", "kainchi"]; let ok = 0;
  console.log(JSON.stringify(r.t)); for (const [i, k, n, t] of r.out) { const good = k === N[T[i]]; ok += good; console.log(`round ${String(i).padStart(2)}  shown ${N[T[i]]?.padEnd(8)} read ${k.padEnd(8)} ${((n - 73) / 30).toFixed(2)} s after the third beat${good ? "" : "   WRONG   " + r.signs.filter((q) => q[0] >= i * 120 + 60 && q[0] < i * 120 + 108).map((q) => `${q[0] - i * 120}:${q[1]}/${q[2]}`).join(" ")}`); }
  // every single sighting, while the sign is held still
  const all = [0, 0], lost = r.signs.filter((q) => q[1] < 0).length; for (const [n, k, sure] of r.signs) { const i = Math.floor(n / 120), m = n % 120; if (k >= 0 && T[i] != null && m > 84 && m < 110) { all[1]++; if (k === T[i] && sure > 0.42) all[0]++; } }
  console.log(`${ok} of ${r.out.length} rounds right, ${all[0]} of ${all[1]} single sightings right, hand lost ${lost} times, ${(r.signs.length / +secs).toFixed(0)} sightings a second`); await b.close(); s.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

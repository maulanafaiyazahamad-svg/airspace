// How cleanly is the player's hand cut out in front of a board? The real tracker on a film of tools/art/mkcarrom.py, which knows which points of every picture belong to the hand:
// how wide is the rim of room that is left around it, and how much of the hand is eaten away (both in px, for a hand that rests and one that moves).
//   node tools/rim.js film.mjpeg [seconds] [picture folder] [go id]      env FRONT=1, LEVEL=0 to 4, LOW=490 (only what lies above this line counts: the board ends there)
const { serve, launch } = require("./lib.js"), fs = require("fs"), path = require("path"), [,, film, secs = "20", out = "", go = "carrom"] = process.argv;
(async () => {
  const s = await serve(), b = await launch(film), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 400)));
  await p.addInitScript((level) => { const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); m.getUserMedia = (c) => { if (c.video?.width) c.video = { ...c.video, width: c.video.height, height: c.video.width }; return ask(c); }; localStorage.setItem("shahzad.cpu", "1"); localStorage.setItem("shahzad.quality", level); }, process.env.LEVEL || "2");
  await p.goto(s.url + "?u=1"); await p.waitForSelector(`[data-go=${go}]`); if (process.env.FRONT) await p.click("[data-cam=user]"); await p.evaluate((g) => { window.shahzad.quality.fixed = true; document.querySelector(`[data-go=${g}]`).click(); }, go);
  await p.waitForFunction(() => window.shahzad.tracker.ready && window.shahzad.game?.debug().ready && window.shahzad.ptr.on, null, { timeout: 60000 }); if (go === "carrom") await p.evaluate(() => window.shahzad.game.test.against(true));
  const r = await p.evaluate(async ({ secs, low, many, masks }) => {
    const g = await import("./js/engine/gl.js"), m = await import("./js/engine/mirror.js"), o = await import("./js/engine/outline.js"), { video } = await import("./js/core.js"), cut = await import("./js/engine/edge.js").then((e) => e.cutHand, () => () => g.cutOut(o.silhouette())), gl = g.stage.gl, fb = gl.createFramebuffer(), rows = [], shots = [];
    const VW = video.videoWidth, VH = video.videoHeight, cx = document.createElement("canvas").getContext("2d"), cam = new Uint8Array(VW * VH * 4), hand = new Uint8Array(VW * VH); if (VW !== 480 || VH !== 640) throw new Error(`the film is ${VW} x ${VH}`);
    const t0 = performance.now(); let last = 0;
    const look = () => {
      const c = g.cameraPicture(); if (!c) return; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0); gl.readPixels(0, 0, VW, VH, gl.RGBA, gl.UNSIGNED_BYTE, cam);
      g.into(null); const w = g.canvas.width, h = g.canvas.height, S = g.stage.S, hole = new Uint8Array(w * h * 4); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); cut(); g.flush(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, hole);
      let n = 0; for (let b = 0; b < 12; b++) n |= (cam[(8 * VW + 185 + b * 10) * 4 + 1] > 128 ? 1 : 0) << b; if (!masks[n]) return; let on = 0, from = 0; for (const e of [...masks[n], VW * VH]) { hand.fill(on, from, e); on = 1 - on; from = e; }       // the number of the picture is written into its top
      let edge = 0, rim = 0, eaten = 0, all = 0; const pic = many && shots.length < many && performance.now() - t0 > (shots.length + 0.5) * (secs * 1000 / many) ? cx.createImageData(VW * 2, VH) : null;
      for (let y = 1; y < VH - 1; y++) for (let x = 1; x < VW - 1; x++) {
        const i = y * VW + x, X = ((x + 0.5) / VW - c.ox) / c.sx, Y = ((y + 0.5) / VH - c.oy) / c.sy; if (X < 1 || Y < 1 || X >= g.stage.W - 1 || Y >= g.stage.H - 1) continue; const seen = 1 - hole[((h - 1 - Math.floor(Y * S)) * w + Math.floor(X * S)) * 4 + 3] / 255, k = hand[i];
        if (Y < low) { all += k; if (k && !(hand[i - 1] && hand[i + 1] && hand[i - VW] && hand[i + VW])) edge++; if (!k) rim += seen; else eaten += 1 - seen; }
        if (pic) { const q = (y * VW * 2 + x) * 4, z = i * 4, u = q + VW * 4, W = [212, 168, 104]; for (let j = 0; j < 3; j++) { pic.data[q + j] = cam[z + j] * seen + W[j] * (1 - seen); } pic.data[u] = k ? (seen > 0.5 ? 150 : 30) : seen * 255; pic.data[u + 1] = k ? (seen > 0.5 ? 150 : 60) : 0; pic.data[u + 2] = k ? (seen > 0.5 ? 150 : 255) : 0; pic.data[q + 3] = pic.data[u + 3] = 255; }
      }
      if (pic) { const d = document.createElement("canvas"); d.width = VW * 2; d.height = VH; d.getContext("2d").putImageData(pic, 0, 0); shots.push(d.toDataURL("image/png")); }
      const px = 1 / (VW * Math.abs(c.sx)); if (edge > 60) rows.push([Math.round(performance.now() - t0), Math.hypot(m.worn.vx, m.worn.vy), (rim / edge) * px, (eaten / edge) * px, n]);
    };
    await new Promise((done) => { const f = (now) => { if (performance.now() - t0 > secs * 1000) return done(); requestAnimationFrame(f); if (m.worn.on && m.worn.at !== last && now - last > 120) { last = m.worn.at; look(); } }; requestAnimationFrame(f); });
    return { rows, shots };
  }, { secs: +secs, low: +(process.env.LOW || 490), many: out ? 12 : 0, masks: JSON.parse(fs.readFileSync(film.replace(/\.mjpeg$/, "_mask.json"))) });
  const at = (list, f) => { const q = [...list].sort((a, b) => a - b); return (q[Math.floor(q.length * f)] || 0).toFixed(1); };
  for (const [name, take] of [["rests", (q) => q[1] < 60], ["moves", (q) => q[1] >= 60]]) { const q = r.rows.filter(take); console.log(`${path.basename(film)} ${process.env.FRONT ? "front " : ""}level ${process.env.LEVEL || 2}, the hand ${name}: ${q.length} pictures, rim ${at(q.map((v) => v[2]), 0.5)} px (worst tenth ${at(q.map((v) => v[2]), 0.9)}), eaten ${at(q.map((v) => v[3]), 0.5)} px (${at(q.map((v) => v[3]), 0.9)})`); }
  if (out) { fs.mkdirSync(out, { recursive: true }); r.shots.forEach((q, i) => fs.writeFileSync(path.join(out, `rim-${String(i).padStart(2, "0")}.png`), Buffer.from(q.split(",")[1], "base64"))); }
  await b.close(); s.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

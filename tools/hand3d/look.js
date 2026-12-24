// node tools/hand3d/look.js out.png "<js that returns a list of hands>" : the hand of the app (js/engine/hand3d.js) in any pose, without a game around it. SIZE=900x500 LEVEL=3 SCALE=1 BACK=#4a5a6e
// In the js: H(pose, x, y, K, yaw, tip, roll, more) makes one hand, POSES, mixed, settle, T (the module). A string is a name in POSES.
const { serve, launch, room } = require("../lib.js"), [,, out, code] = process.argv, [w, h] = (process.env.SIZE || "900x500").split("x").map(Number);
(async () => {
  const srv = await serve(), b = await launch(room()), p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.SCALE || 1), permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 700))); p.on("console", (m) => { if (m.type() !== "info" && !/404/.test(m.text())) console.log(m.type(), m.text().slice(0, 700)); });
  await p.addInitScript((l) => { localStorage.setItem("shahzad.fixed", l); window.__demo = true; }, process.env.LEVEL || "3"); await p.goto(srv.url + "?u=1"); await p.waitForTimeout(300);
  const r = await p.evaluate(async ([code, back]) => {
    const g = await import("./js/engine/gl.js"), T = await import("./js/engine/hand3d.js"), q = await import("./js/engine/quality.js"), m = await import("./js/engine/model.js"), base = document.baseURI; void base;
    document.body.querySelectorAll("body > *").forEach((e) => { if (e.id !== "stage" && !e.contains(document.getElementById("stage"))) e.style.display = "none"; }); q.startQuality(); g.openStage(); const c = document.getElementById("stage"); c.hidden = false; c.style.cssText = "position:fixed;inset:0;z-index:99999;display:block;width:100vw;height:100vh;opacity:1;background:" + back; document.body.appendChild(c); g.fit(); await T.loadHand3d();
    const { POSES, mixed, settle, newHand, turned } = T, H = (pose, x, y, K = 120, yaw = 0, tip = 0, roll = 0, more = {}) => { const h = newHand(more.side || 1); h.pose = typeof pose === "string" ? POSES[pose] : pose; Object.assign(h, { x, y, K }, more); return settle(turned(h, yaw, tip, roll), more.on ?? 9); };
    const list = await new Function("H", "T", "g", "m", `const { POSES, mixed, settle, newHand, turned } = T; ${/return/.test(code) ? code : "return [" + code + "]"}`)(H, T, g, m), go = () => { g.begin(1000); T.drawHands(list, 1000); g.end(); }; window.__go = go; go(); const loop = () => { go(); requestAnimationFrame(loop); }; loop(); return list.map((h) => h.box.map(Math.round));
  }, [code, process.env.BACK || "#46566a"]).catch((e) => console.log("FAILED", String(e).slice(0, 1200)));
  if (process.env.SAY) console.log(JSON.stringify(r)); await p.waitForTimeout(250); await p.screenshot({ path: out }); await b.close(); srv.close();
})();

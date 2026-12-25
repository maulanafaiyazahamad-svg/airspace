// Pictures of a 3D model (assets/jodo) from several sides, before there is a game for it. Every view is a line of code that returns the things for models():
// node tools/model.js out.png rail "<code; m = model, M = engine/model.js, W, H, P(part, [x,y,z], more) puts a part on the model's own place>;;<next view>" [level]
// at(x, y, size, yaw, tip) says first where the model stands. Env: VIEW=412x500, COLS=3, SCALE=2, BACK=#223
// "-" instead of a name: things turned on a wheel (L = engine/lathe.js). Then a view draws by itself: "L.show([{ p: L.outlineOf(L.turning(), [.3, .5, .4], .9), … }])", and SETUP="<code>" runs once before
const { serve, launch } = require("./lib.js"), { execFileSync } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const [,, out, name, code, level = "3"] = process.argv, [w, h] = (process.env.VIEW || "412x412").split("x").map(Number), S = +(process.env.SCALE || 2);
(async () => {
  const s = await serve(), b = await launch(), dir = fs.mkdtempSync(path.join(os.tmpdir(), "model-")), views = code.split(";;");
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: S })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).split("\n").slice(0, 3).join(" | "))); p.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 300)));
  await p.addInitScript((l) => { window.__demo = true; localStorage.setItem("shahzad.fixed", l); }, level); await p.goto(s.url + "?u=1"); await p.waitForTimeout(300);
  await p.addStyleTag({ content: `body>*:not(#stage){display:none!important} #stage{display:block!important} html,body{background:${process.env.BACK || "radial-gradient(120% 95% at 50% 34%, #4d5a66, #12161b 78%)"}!important}` });
  await p.evaluate(async (n) => { const g = window.g = await import("/js/engine/gl.js"), M = window.M = await import("/js/engine/model.js"); g.openStage(); g.canvas.hidden = false; g.fit(); if (n !== "-") { window.m = await M.loadModel(n); return; } const L = window.L = { ...await import("/js/engine/lathe.js") }; L.openLathe(); L.show = (list) => M.models([], 1700, { among: L.turnedThings(list) }); }, name);
  if (process.env.SETUP) await p.evaluate(`(async () => { const { g, M, L } = window, W = g.stage.W, H = g.stage.H; ${process.env.SETUP} })()`);
  for (let i = 0; i < views.length; i++) {
    await p.evaluate(async (src) => {
      const { g, M, m, L } = window, W = g.stage.W, H = g.stage.H; let o = { x: W / 2, y: H * 0.6, size: 100, Q: M.facing(0, 0) }; const at = (x, y, size, yaw = 0, tip = 0, lean = 0) => { o = { x, y, size, Q: M.facing(yaw, tip, lean) }; };
      const P = (part, v = [0, 0, 0], more = {}) => { const q = M.rotate(o.Q, v), { turn, ...rest } = more; return { m, part, x: o.x + q[0] * o.size, y: o.y - q[1] * o.size, z: q[2] * o.size, size: o.size, Q: turn ? M.after(o.Q, turn) : o.Q, ...rest }; };
      g.begin(performance.now()); const list = await eval(`(async () => { ${/return/.test(src) ? src : "return " + src} })()`); if (list) M.models(list, 1700); g.end();
    }, views[i]);
    await p.screenshot({ path: path.join(dir, String(i).padStart(2, "0") + ".png") });
  }
  await b.close(); s.close(); const n = Math.min(views.length, +(process.env.COLS || 3)); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "1", "-i", path.join(dir, "%02d.png"), "-vf", `tile=${n}x${Math.ceil(views.length / n)}`, "-frames:v", "1", out]); fs.rmSync(dir, { recursive: true });
})().catch((e) => { console.log("FAILED", e.message.slice(0, 700)); process.exit(1); });

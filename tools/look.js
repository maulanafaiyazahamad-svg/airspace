// node look.js out.png <go id> <js run in page, may be async, gets app helpers> [wait] : one picture of the real app. In the code await shot("name") saves another one: out-name.png
const fs = require("fs"), { ROOT, serve, launch, room } = require("./lib.js");
const src = fs.readFileSync(ROOT + "/tools/test.js", "utf8"), take = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const kit = take("const OPEN =", "/* ---------- running"); const [,, out, go, code = "", wait = "400", scale = "1", level = ""] = process.argv;
(async () => {
  const srv = await serve();
  const b = await launch(process.env.FILM || room());
  const [vw, vh] = (process.env.VIEW || "412x915").split("x").map(Number);
  const p = await (await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: +scale, permissions: ["camera"] })).newPage();
  p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).split("\n").slice(0, 4).join(" | "))); p.on("console", (m) => { if ((m.type() === "error" && !/404/.test(m.text())) || m.type() === "log") console.log("LOG", m.text().slice(0, 300)); });
  await p.exposeFunction("shot", (n) => p.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }).then(() => {}));
  if (level) await p.addInitScript((l) => localStorage.setItem("shahzad.fixed", l), level);
  await p.addInitScript(eval(`(() => { ${kit}; return "(" + handDriver + ")(" + JSON.stringify(POSES) + "," + JSON.stringify(ANCHOR) + ")"; })()`));
  await p.goto(srv.url + "?u=1");
  if (go !== "-") { await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), go); await p.waitForFunction(() => !document.getElementById("bar").hidden && document.getElementById("cam").videoWidth, null, { timeout: 20000 }); await p.waitForTimeout(900); }
  if (code) { const r = await p.evaluate(`(async () => { const G = window.shahzad.game, wait = (ms) => new Promise((k) => setTimeout(k, ms)); ${code} })()`); if (r !== undefined) console.log(JSON.stringify(r)); }
  await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

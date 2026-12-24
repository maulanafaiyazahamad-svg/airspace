// Opens every game of the finished app (dist/, one file and the packs) the way a phone does, and says what does not come up. tools/build.mjs has to run first.
//   node tools/built.js [folder for the pictures] [only this game]
const { serve, launch, room } = require("./lib.js"), fs = require("fs"), path = require("path"), os = require("os"); const [,, dir = path.join(os.tmpdir(), "shahzad-built"), only] = process.argv;
(async () => {
  fs.mkdirSync(dir, { recursive: true }); const s = await serve(), b = await launch(room()), ids = [...fs.readFileSync(path.join(__dirname, "../js/catalog.js"), "utf8").matchAll(/\{ id: "(\w+)"/g)].map((m) => m[1]).filter((i) => !only || i === only), list = [...ids]; let bad = 0;
  const lane = async () => {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] }), p = await ctx.newPage(), errors = [], asked = []; p.on("pageerror", (e) => errors.push(String(e.stack || e).slice(0, 300))); p.on("request", (r) => asked.push(new URL(r.url()).pathname));
    await p.addInitScript(() => { window.__demo = true; }); await p.goto(s.url + "?built&u=1"); await p.waitForFunction(() => document.getElementById("splash").classList.contains("done"), null, { timeout: 30000 });
    if (asked.some((f) => /^\/(js|css|assets)\//.test(f))) { bad++; console.log("FAIL  the many files were taken instead of the finished one: " + asked.filter((f) => /^\/(js|css|assets)\//.test(f)).slice(0, 4)); }
    while (list.length) {
      const id = list.shift(), t0 = Date.now(); let what = ""; errors.length = 0; await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), id);
      try { await p.waitForFunction((id) => !document.getElementById("bar").hidden && document.getElementById("cover").className !== "up" && (id === "kb" ? true : id === "robot" ? window.shahzad.robot : window.shahzad.game?.debug().ready !== false), id, { timeout: 40000 }); } catch { what = "it does not open. " + (await p.evaluate(() => document.getElementById("err").textContent)); }
      const ms = Date.now() - t0; await p.waitForTimeout(1500); await p.screenshot({ path: path.join(dir, id + ".png") }); if (errors.length) what += " " + errors[0]; if (what) bad++; console.log(`${what ? "FAIL" : "ok  "}  ${id} ${ms} ms ${what}`); await p.evaluate(() => history.back()); await p.waitForTimeout(500);
      const left = asked.filter((f) => /^\/(js|css|assets)\//.test(f) && !f.endsWith("version.js")); if (left.length) { bad++; console.log("FAIL  taken from the many files: " + left.slice(0, 5)); asked.length = 0; }
    }
    await ctx.close();
  };
  await Promise.all([lane(), lane()]); await b.close(); s.close(); console.log(bad ? bad + " wrong. Pictures: " + dir : "Every game opens. Pictures: " + dir); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

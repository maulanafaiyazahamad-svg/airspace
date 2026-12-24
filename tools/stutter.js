// Where does the picture stop for a moment on a slow phone? Plays a game with the scripted hand on a slowed-down computer and lists the frames that took too long.
//   node tools/stutter.js <game> [how many times slower: 6] [quality level: 0] ["hand script"] [shortest frame that counts, in ms: 150]
// The hand script is like the ones in test.js (show, glide, wait, until, G, T); say("name") starts a new line of the list. Without one the hand comes, opens, makes a fist, pinches and points.
//   STORE='{"level":3}'  what the game remembers from before     APP=/path/to/another/checkout  measures an older version, to compare
//   FIRST=1  lists every first use of a graphics program and how long the chip needed for it. That is what mostly stops the picture; warm() in js/engine/gl.js moves it to where the game still loads.
//   TRACE=out.json  also writes down what browser and graphics process did
const fs = require("fs"), path = require("path"), APP = process.env.APP || path.join(__dirname, ".."), { ROOT, serve, launch, room } = require(path.join(APP, "tools/lib.js"));
const src = fs.readFileSync(path.join(ROOT, "tools/test.js"), "utf8"), kit = src.slice(src.indexOf("const OPEN ="), src.indexOf("/* ---------- running"));
const HAND = `say("nobody there"); await wait(3500); say("the hand comes"); await show("open", 206, 1100); await wait(200); await glide(206, 620, 500); await wait(1500); await glide(110, 420, 300); await glide(300, 420, 300); await wait(600);
  say("fist"); await show("fist", 206, 620); await wait(900); say("pinch"); await show("pinch", 206, 560); await wait(900); await glide(260, 460, 400); await wait(300); say("point"); await show("point", 206, 560); await wait(900); await glide(120, 500, 300); await wait(900);`;
const [,, go = "jodi", slow = "6", level = "0", hand = "", min = "150"] = process.argv, { STORE = "", TRACE = "", FIRST = "" } = process.env;

/** In the page: waits for the chip whenever something is drawn in a way that is new, and writes down how long that took. Everything else goes on as usual. */
function watchFirsts() {
  const C = WebGL2RenderingContext.prototype, seen = new Set(), names = new Map(), many = new Set(), list = (window.__firsts = []), on = {}, now = { p: 0, f: null, blend: "", eq: "", w: true, mask: "1111" }; let own = null, rb = null;
  const watch = (k, f) => { const real = C[k]; C[k] = function (...a) { f(...a); return real.apply(this, a); }; };
  watch("useProgram", (p) => { if (!names.has(p)) names.set(p, names.size + 1); now.p = names.get(p); }); watch("bindFramebuffer", (t, f) => { if (t !== 36008) now.f = f; }); watch("enable", (c) => { on[c] = 1; }); watch("disable", (c) => { on[c] = 0; }); watch("blendFunc", (a, b) => { now.blend = a + "," + b; }); watch("blendEquation", (e) => { now.eq = e === 32774 ? "" : "," + e; });
  watch("depthMask", (w) => { now.w = w; }); watch("colorMask", (...m) => { now.mask = m.map(Number).join(""); }); watch("bindRenderbuffer", (_, r) => { rb = r; }); watch("renderbufferStorageMultisample", () => many.add(rb)); watch("framebufferRenderbuffer", (_, _2, _3, r) => { if (many.has(r)) many.add(now.f); });
  // one pixel is drawn somewhere else and read back: that comes only when everything before it is done
  const draw = C.drawArrays, wait = (g) => {
    if (!own) { const p = g.createProgram(); for (const [t, q] of [[g.VERTEX_SHADER, "void main(){ gl_Position=vec4(vec2[3](vec2(-1.),vec2(3.,-1.),vec2(-1.,3.))[gl_VertexID%3].xy*vec2(1.,gl_VertexID>2?-1.:1.),0.,1.); }"], [g.FRAGMENT_SHADER, "precision lowp float; out vec4 o; void main(){ o=vec4(1.); }"]]) { const s = g.createShader(t); g.shaderSource(s, "#version 300 es\n" + q); g.compileShader(s); g.attachShader(p, s); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) console.error("wait: " + g.getProgramInfoLog(p));
      const f = now.f, t = g.getParameter(g.TEXTURE_BINDING_2D); own = { t: g.createTexture(), f: g.createFramebuffer(), p, v: g.createVertexArray() }; g.bindTexture(g.TEXTURE_2D, own.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, own.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, own.t, 0); g.bindFramebuffer(g.FRAMEBUFFER, f); g.bindTexture(g.TEXTURE_2D, t); }
    const f = now.f, p = g.getParameter(g.CURRENT_PROGRAM), v = g.getParameter(g.VERTEX_ARRAY_BINDING), cut = g.isEnabled(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, own.f); g.useProgram(own.p); g.bindVertexArray(own.v); if (cut) g.disable(g.SCISSOR_TEST);
    draw.call(g, g.TRIANGLES, 0, 6); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); g.bindFramebuffer(g.FRAMEBUFFER, f); g.useProgram(p); g.bindVertexArray(v); if (cut) g.enable(g.SCISSOR_TEST);
  };
  for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
    const real = C[k]; C[k] = function (...a) {
      const g = this, key = `${now.p} ${!now.f ? "screen" : many.has(now.f) ? "smooth" : "picture"} ${on[g.BLEND] ? now.blend + now.eq : "-"} ${on[g.DEPTH_TEST] ? "z" + (now.w ? "w" : "") : "-"} ${on[g.CULL_FACE] ? "cull" : "-"} ${now.mask} ${a[0]}`; if (seen.has(key)) return real.apply(g, a); seen.add(key);
      wait(g); const t0 = performance.now(); real.apply(g, a); wait(g); const ms = performance.now() - t0;
      list.push([t0, Math.round(ms), key, new Error().stack.split("\n").slice(2, 7).map((l) => l.replace(/^\s*at (?:async )?/, "").replace(/\(?https?:\S*\/(\S+?):(\d+):\d+\)?/, "$1:$2")).join(" < ")]);
    };
  }
}

(async () => {
  const srv = await serve(), b = await launch(room()), c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, permissions: ["camera"] }), p = await c.newPage(); p.on("pageerror", (e) => console.log("ERROR in the app:", String(e.stack || e).split("\n").slice(0, 4).join(" | ")));
  await p.addInitScript(([l, go, store]) => { localStorage.setItem("shahzad.quality", l); if (store && !localStorage.getItem("shahzad." + go)) localStorage.setItem("shahzad." + go, store); }, [level, go, STORE]);
  await p.addInitScript(eval(`(() => { ${kit}; return "(" + handDriver + ")(" + JSON.stringify(POSES) + "," + JSON.stringify(ANCHOR) + ")"; })()`)); if (FIRST) await p.addInitScript(watchFirsts);
  await p.goto(srv.url + "?u=1"); await p.waitForSelector(`[data-go=${go}]`); await p.waitForTimeout(1200); await (await c.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: +slow });
  if (TRACE) await b.startTracing(p, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "toplevel", "gpu", "gpu.angle", "disabled-by-default-gpu.angle", "blink.user_timing", "disabled-by-default-v8.cpu_profiler", "disabled-by-default-gpu.service"] });
  const r = await p.evaluate(`(async () => {
    const app = window.shahzad, wait = (ms) => new Promise((k) => setTimeout(k, ms)), gaps = [], says = [], t0 = performance.now(); let last = t0, on = true, name = ""; app.quality.fixed = true;
    const say = (n) => { name = n; says.push([performance.now(), n]); performance.mark("say " + n); }, see = () => { try { return app.game?.debug?.() ?? {}; } catch { return { ready: false }; } }; say("opens");
    const f = () => { const n = performance.now(); gaps.push([Math.round(n - t0), Math.round(n - last), name]); last = n; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
    document.querySelector("[data-go=${go}]").click(); while (document.getElementById("bar").hidden || see().ready === false || (!app.game && !document.querySelector("#rbMode:not([hidden]), #kbMode:not([hidden])"))) { await wait(30); if (performance.now() - t0 > 40000) break; }
    const G = app.game || {}, T = G.test, show = window.__show, glide = window.__glide, until = async (f, ms = 60000) => { const t1 = performance.now(); while (!f(see())) { if (performance.now() - t1 > ms) throw new Error("never: " + f + " " + JSON.stringify(see())); await wait(16); } };
    let error = ""; try { ${hand || HAND} } catch (e) { error = e.message; } on = false; return { error, gaps, says, firsts: window.__firsts || [] }; })()`);
  if (TRACE) {
    const j = JSON.parse((await b.stopTracing()).toString()), ev = j.traceEvents, names = new Map(); fs.writeFileSync(TRACE, JSON.stringify(j)); for (const e of ev) if (e.name === "thread_name") names.set(e.pid + ":" + e.tid, e.args.name);
    const marks = ev.filter((e) => /^say /.test(e.name)).sort((x, y) => x.ts - y.ts), when = (t) => { let m = null; for (const q of marks) if (q.ts <= t) m = q; return m ? `${m.name.slice(4)} +${((t - m.ts) / 1000).toFixed(0)}` : ""; };
    for (const e of ev.filter((e) => e.ph === "X" && e.dur > +min * 1000).sort((x, y) => x.ts - y.ts || y.dur - x.dur)) console.log(`${when(e.ts).padEnd(26)} ${(e.dur / 1000).toFixed(0).padStart(5)} ms  ${(names.get(e.pid + ":" + e.tid) || "?").slice(0, 20).padEnd(20)} ${e.name}  ${JSON.stringify(e.args?.data || e.args || {}).slice(0, 130)}`);
  }
  if (r.error) console.log("HAND:", r.error.slice(0, 300)); const by = new Map(r.says.map(([, n]) => [n, []])); for (const [t, g, n] of r.gaps) by.get(n).push([t, g]);
  for (const [n, l] of by) { const s = l.map((q) => q[1]).sort((x, y) => x - y); console.log(n.padEnd(18), String(l.length).padStart(4), "frames, middle", String(s[s.length >> 1] ?? "?").padStart(3), "ms, long:", l.filter((q) => q[1] >= +min).map((q) => `${q[1]} at ${q[0]}`).slice(0, 14).join(", ") || "none"); }
  for (const [t, ms, key, who] of r.firsts) { let m = r.says[0]; for (const q of r.says) if (q[0] <= t) m = q; console.log(`${m[1]} +${Math.round(t - m[0])}`.padEnd(24), String(ms).padStart(4), "ms ", key.padEnd(34), who.slice(0, 190)); }
  await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

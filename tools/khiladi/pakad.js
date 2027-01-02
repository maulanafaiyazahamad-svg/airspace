// Does the hand hold what somebody means to hold? Players whose hands tremble, whose fingers don't quite close and whom the camera sometimes doesn't see take things, carry them and let go.
//   PHONE=weak FAST=1 tools/khiladi/khel node tools/khiladi/pakad.js aam,jodo,carrom pinch,loose,fist,rest small,child,grown [tries: 30]
//   pinch: thumb and finger close. loose: they don't quite touch. fist: the whole hand. rest: an open hand that only stays on the thing, and never closes
const { chromium } = require("playwright"), { kit } = require("../play.js"), [,, games = "aam,jodo,carrom", ways = "pinch,loose,fist,rest", who = "child", tries = "30"] = process.argv;
// tremble: px around the place they mean. miss: how far beside the thing they arrive. speed px/s, wait: seconds until they go on
const WHO = { small: { tremble: 9, miss: 30, speed: 600, react: 0.7 }, child: { tremble: 6, miss: 22, speed: 850, react: 0.5 }, grown: { tremble: 3.5, miss: 14, speed: 1400, react: 0.3 } };
const hand = eval(`(() => { ${kit}; const mix = (a, b, k) => ({ ...a, sign: "open", pts: a.pts.map((p, i) => [p[0] + (b.pts[i][0] - p[0]) * k, p[1] + (b.pts[i][1] - p[1]) * k]) }); POSES.loose = mix(POSES.hover, POSES.pinch, 0.62); ANCHOR.loose = ANCHOR.pinch; return "(" + handDriver + ")(" + JSON.stringify(POSES) + "," + JSON.stringify(ANCHOR) + ")"; })()`);
async function plays([go, way, W, tries]) {
  const wait = (s) => new Promise((k) => setTimeout(k, s * 1000)), T = () => window.shahzad.game.test, D = () => window.shahzad.game.debug(), rnd = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1, on = () => D().lv.state === "play";
  const shut = { pinch: "pinch", loose: "loose", fist: "fist", rest: "open" }[way], wide = { pinch: "hover", loose: "hover", fist: "open", rest: "open" }[way]; let hx = 206, hy = 640, name = wide;
  // the hand never stands quite still: it trembles around the place it means
  let tx = 0, ty = 0, moving = null; const at = async (n, x = hx, y = hy) => { name = n; hx = x; hy = y; await window.__show(n, x + tx, y + ty); }; const beat = setInterval(() => { tx += (rnd() * W.tremble * 1.6 - tx) * 0.35; ty += (rnd() * W.tremble * 1.6 - ty) * 0.35; if (moving) { const k = Math.min(1, (performance.now() - moving.t) / moving.ms), e = k * k * (3 - 2 * k); hx = moving.x0 + (moving.x - moving.x0) * e; hy = moving.y0 + (moving.y - moving.y0) * e; if (k >= 1) { const d = moving.done; moving = null; d(); } } window.__show(name, hx + tx, hy + ty); }, 33);
  const go_ = (x, y, s) => new Promise((done) => { moving = { x0: hx, y0: hy, x, y, t: performance.now(), ms: Math.max(60, s * 1000), done }; }), far = (x, y) => Math.hypot(x - hx, y - hy) / W.speed * 1.5 + 0.12;
  const out = { tries: 0, took: 0, wrong: 0, lost: 0, goal: 0, secs: [] }, t00 = performance.now(); await at(wide);
  const until = async (f, s) => { for (let i = 0; i < s * 30; i++) { if (f()) return true; await wait(0.033); } return !!f(); }, held = () => (go === "carrom" ? !!D().hold : !!D().held);
  while (out.tries < tries && performance.now() - t00 < 600000) {
    if (!on() || (go === "carrom" && (D().phase !== "mine" || D().pilot))) { await at(wide); await wait(0.2); continue; }
    let x, y, mine = () => true, place, before = null;
    if (go === "aam") { const b = D().basket, m = T().all.filter((q) => q.state === "tree" && q.grow >= 1 && !q.sour).sort((a, c) => Math.abs(a.x - hx) - Math.abs(c.x - hx))[0]; if (!m || b[4] !== "stay") { await wait(0.1); continue; } x = m.x; y = m.y; before = () => b[3]; place = () => { const q = D().basket; return [q[0], q[1] - 90]; }; out.now = D().basket[3] + D().count; }
    if (go === "jodo") { const m = T().pieces.filter((p) => p.mode === "float" && p.age > 0.6)[0]; if (!m || D().live) { await wait(0.1); continue; } x = m.x; y = m.y; place = () => T().aim; }
    if (go === "carrom") { const s = D().s.at; x = s[0]; y = s[1]; place = () => [s[0] + rnd() * 60, Math.min(890, s[1] + 130)]; }
    if (held()) { await at("open"); await wait(0.3); if (held()) { await at("fist"); await wait(0.5); await at("open"); await wait(0.3); } continue; }
    const t0 = performance.now(), d0 = D(); out.tries++; await at(wide); await go_(x + rnd() * W.miss * 0.7, y + rnd() * W.miss * 0.7, far(x, y)); await wait(0.06); await at(shut);
    if (!await until(held, 1.3)) { await at(wide); await go_(206, 660, 0.3); continue; } out.took++;
    // on the way: is it still in the hand?
    await wait(0.12); const p = place(); if (!p) { await at(wide); await wait(0.5); continue; } let gone = false, close = 999; const look = setInterval(() => { if (held()) { if (go === "jodo") close = T().near?.d ?? close; } else { const q = place(), near = go === "aam" ? q && Math.abs(q[0] - hx) < D().basket[2] && hy > q[1] - 130 : go === "jodo" ? close < 130 : D().phase === "roll" && way === "rest"; if (!near) gone = true; } }, 20);
    await go_(p[0], p[1], far(p[0], p[1])); if (go === "jodo") { const q = place(); if (q && held()) await go_(q[0] - (T().near?.x - hx || 0), q[1] - (T().near?.y - hy || 0), 0.35); } await wait(go === "carrom" ? 0.5 : 0.15); clearInterval(look); if (gone) { out.lost++; if (window.__why) console.log("lost", go, close, D().done, d0.done, Math.round(hx), Math.round(hy), JSON.stringify([window.shahzad.ptr.grab, window.shahzad.ptr.on, window.shahzad.ptr.soft])); await at(wide); await go_(206, 660, 0.3); continue; }
    const done = () => (go === "carrom" ? D().phase !== "mine" : go === "jodo" ? D().done > d0.done || !on() : D().basket[3] + D().count > out.now || !on()); if (way !== "rest") await at(wide); if (await until(done, 1.6)) { out.goal++; out.secs.push((performance.now() - t0) / 1000); } await at(wide); await go_(206, 660, 0.3); await wait(W.react);
  }
  clearInterval(beat); out.secs.sort((a, b) => a - b); return { ...out, now: undefined, secs: +(out.secs[out.secs.length >> 1] || 0).toFixed(1) };
}
(async () => {
  const b = await chromium.launch(), todo = games.split(",").flatMap((g) => who.split(",").flatMap((w) => ways.split(",").map((y) => [g, w, y]))); console.log(process.env.PHONE || "plain", "   of 100 tries: taken / fell out of the hand on the way / reached the goal, seconds for one");
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const [go, w, way] = todo.shift(), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 0.5 })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack).slice(0, 300)));
    await p.addInitScript(() => { localStorage.setItem("shahzad.fixed", "0"); localStorage.setItem("shahzad.knows.take", "1"); }); await p.addInitScript(hand); await p.goto("http://127.0.0.1:1/?u=1"); await p.waitForTimeout(400); await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), go);
    await p.waitForFunction(() => window.shahzad.game?.debug().lv?.state === "play" && document.getElementById("cover").hidden, null, { timeout: 60000 }); await p.blind("draws"); const r = await p.evaluate(plays, [go, way, WHO[w], +tries]), q = (n) => String(Math.round((100 * n) / (r.tries || 1))).padStart(3);
    console.log(go.padEnd(7), w.padEnd(6), way.padEnd(6), q(r.took), "/", q(r.lost), "/", q(r.goal), "  ", r.secs, " n", r.tries); await p.close(); } })); await b.close(); process.exit(0);
})();

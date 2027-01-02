// Is a level too hard, too easy, or can't be won? A robot plays them, a child, a grown-up or somebody very good, much faster than in real life: the clock in the page is a made-up one and nothing is drawn.
//   (SET=hindi or SET=ginti plays the other rows of levels of Gubbare)
//   node tools/play.js <game> [levels: 1-12, or 14,17,20-22] [child|grown|good, or all: "child,grown"] [how often each: 3]        prints the stars of every try (0 = lost) and the seconds it took
const fs = require("fs"), path = require("path"), { ROOT, serve, launch, room } = require("./lib.js"), [,, go = "phal", span = "1-12", who = "child,grown", times = "3"] = process.argv;
const src = fs.readFileSync(path.join(ROOT, "tools/test.js"), "utf8"), kit = src.slice(src.indexOf("const OPEN ="), src.indexOf("/* ---------- running"));
// react: seconds before they move. speed: pixels per second. miss: how far off they are, in pixels. late: how far off in time, in seconds
const PEOPLE = { child: { react: 0.62, speed: 850, miss: 34, late: 0.09 }, grown: { react: 0.36, speed: 1500, miss: 18, late: 0.05 }, good: { react: 0.2, speed: 2400, miss: 8, late: 0.02 } };

function bots() {
  const wait = (s) => new Promise((k) => setTimeout(k, s * 1000)), G = () => window.shahzad.game, T = () => G().test, D = () => G().debug(), on = () => D().lv.state === "play", rnd = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
  let hx = 206, hy = 600; const show = async (n, x = hx, y = hy) => { hx = x; hy = y; await window.__show(n, x, y); }, glide = async (x, y, s) => { hx = x; hy = y; await window.__glide(x, y, Math.max(30, s * 1000)); }, clampX = (x) => Math.max(10, Math.min(402, x));
  window.__bots = {
    async phal(p) {
      await show("point", 60, 560); while (on()) {
        const want = T().plan(D().lv.n).want.map((w) => w[0]), open = D().lv.goals, good = (f) => f[0] !== "mirchi" && f[2] > 90 && f[2] < 720 && (D().storm > 0 || (!want.includes(f[0]) ? !want[0] : open[want.indexOf(f[0])] > 0)), d = D();
        if (d.giant) { const [x, y] = d.giant, s = hx < x ? 1 : -1; await glide(clampX(x + s * 190), y + rnd() * 70, 380 / p.speed); await wait(p.react * 0.35); continue; }
        const see = d.hover ? d.fruit : d.fruit.filter(good); if (!see.length) { await wait(0.05); continue; } const f = see.sort((a, b) => a[2] - b[2])[0]; await wait(p.react); const near = (l, q, r) => l.filter((o) => o[0] === q[0]).sort((a, b) => Math.hypot(a[1] - q[1], a[2] - q[2]) - Math.hypot(b[1] - q[1], b[2] - q[2])).find((o) => Math.hypot(o[1] - q[1], o[2] - q[2]) < r);
        const a = near(D().fruit, f, 420); if (!a) continue; await wait(0.05); const b = near(D().fruit, a, 90); if (!b) continue; const far = Math.hypot(b[1] - hx, b[2] - hy) / p.speed, x = b[1] + ((b[1] - a[1]) / 0.05) * far + rnd() * p.miss * 1.6, y = Math.min(760, b[2] + ((b[2] - a[2]) / 0.05) * far * 0.8 + rnd() * p.miss * 1.6), l = Math.hypot(x - hx, y - hy) || 1;
        await glide(clampX(x + ((x - hx) / l) * 110), y + ((y - hy) / l) * 110, (l + 110) / p.speed);
      }
    },
    async aam(p) {
      localStorage.setItem("shahzad.knows.take", "1"); await show("open", 206, 640); while (on()) {
        const job = T().plan(D().lv.n), b = D().basket, all = T().all, bad = (m) => m.sour || (job.sour && m.ripe < 0.5);
        if (job.rain || D().storm > 0) { const m = all.filter((q) => q.state === "free" && !bad(q) && !q.no && q.y < b[1] - 10 && q.y > 260).sort((x, y) => y.y - x.y)[0]; if (!m) { await wait(0.05); continue; } await wait(p.react * 0.4); const x = m.x + rnd() * p.miss; await glide(x, 640, Math.abs(x - hx) / p.speed); await wait(0.05); continue; }
        const m = all.filter((q) => q.state === "tree" && q.grow >= 1 && !bad(q)).sort((x, y) => (y.gold ? 1 : 0) - (x.gold ? 1 : 0) || Math.abs(x.x - hx) - Math.abs(y.x - hx))[0]; if (!m) { await wait(0.1); continue; }
        await wait(p.react * 0.6); await show("hover"); await glide(m.x, m.y, (Math.hypot(m.x - hx, m.y - hy) / p.speed) * 1.5 + 0.1); await show("hover", m.x + rnd() * p.miss * 0.5, m.y + rnd() * p.miss * 0.5); await wait(0.12); await show("pinch"); for (let i = 0; i < 12 && !D().held; i++) await wait(0.06); if (!D().held) { await show("hover"); await wait(0.25); continue; }
        const q = D().basket, far = Math.hypot(q[0] - hx, q[1] - 90 - hy); await glide(q[0] + rnd() * p.miss, q[1] - 90, (far / p.speed) * 1.5 + 0.12); await wait(0.1); await show("hover"); for (let i = 0; i < 12 && D().held; i++) await wait(0.05); await wait(0.1);
      }
    },
    async ball(p) {
      await show("open", 206, 800); while (on()) {
        const l = T().balls.filter((o) => !o.leaving && !o.out && !o.low); if (!l.length) { await wait(0.03); continue; } if (D().waiting) { await wait(0.3); const o = T().balls[0]; if (!o || o.y < 120) continue; await glide(o.x, 720, 0.4); await glide(o.x, o.y + 60, 0.2); await glide(o.x, 740, 0.25); continue; }
        const o = l.filter((q) => q.vy > -40).sort((a, b) => b.y - a.y)[0]; if (!o || o.y < 330) { await wait(0.03); continue; } await wait(p.react * 0.35); const x = o.x + o.vx * 0.12 + rnd() * p.miss * 1.5; await glide(clampX(x), Math.max(o.y + 150, 640), Math.min(0.5, Math.abs(x - hx) / p.speed + 0.03)); if (o.y > 430 && !o.low) { await glide(clampX(o.x + rnd() * p.miss), o.y + 40, 0.12); await glide(hx, 740, 0.16); }
      }
    },
    async cricket(p) {
      await show("fist", 345, 800); while (on()) { const b = D().ball; if (!b || b.hit != null || D().phase !== "come" || b.z > 3.25 + rnd() * p.late * 9) { await wait(0.016); continue; } const [x, y] = b.at, s = Math.max(0.13, 330 / p.speed + rnd() * 0.05); await glide(x - 106 + rnd() * p.miss * 1.3, y + 18 + rnd() * p.miss * 1.3, s); await wait(0.1); await glide(345, 800, 0.3); await wait(0.5); }
    },
    async patang(p) {
      localStorage.setItem("shahzad.knows.patang", "1"); await show("open", 206, 680); let way = 1; while (on()) {
        const d = D(), f = d.falls.filter((q) => q.y > 120 && q.y < 800).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || b.y - a.y)[0]; if (f) { await wait(p.react * (d.kite ? 0.8 : 0.4)); const g = D().falls.filter((q) => Math.hypot(q.x - f.x, q.y - f.y) < 170).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!g) continue; const x = g.x + rnd() * p.miss * 1.6, y = Math.min(770, g.y + 60 + rnd() * p.miss * 1.6); await glide(clampX(x), y, Math.hypot(x - hx, y - hy) / p.speed); await wait(0.05); continue; }
        if (!d.kite || d.kite.state !== "fly" || !d.others.some((o) => o.state === "fly")) { await glide(206, 680, Math.hypot(206 - hx, 680 - hy) / p.speed); await wait(0.1); continue; } way = -way; const x = way > 0 ? 330 + rnd() * 40 : 80 + rnd() * 40; await glide(x, 680 + rnd() * 30, Math.abs(x - hx) / (p.speed * 0.62)); await wait(p.react * 0.45);
      }
    },
    // finds a good shot like tools/carrom/nishana.mjs and shoots it without a hand, as shakily as a hand in the air. The robot on the other side plays for itself
    async carrom(p) {
      const T2 = T().T, bell = () => { let q = 0; for (let i = 0; i < 6; i++) q += Math.random(); return (q - 3) * 1.41; }, [err, skill] = p.react > 0.5 ? [0.055, 0.35] : p.react > 0.3 ? [0.03, 0.8] : [0.012, 1]; await show("open", 206, 700); while (on()) {
        if (D().phase !== "mine" || D().pilot || D().t < 0.6) { await wait(0.05); continue; } await wait(p.react * 4); const L = T().L, g = T2.thinks(L.map((b) => ({ ...b, y: -b.y })), T2.LINE, skill); let r; do r = g.next(); while (!r.done); const w = r.value; if (!w) break; T().aim(w.x); T().shoot(T2.magnet(L, w.x, -T2.LINE, -w.a + bell() * err), w.v * (0.92 + 0.2 * Math.random())); await wait(0.3);
      }
    },
    // remembers like tools/jodi/misses.mjs; the finger is left out, only its time is taken
    async jodi(p) {
      await show("open", 206, 1100); let M = null, my = -1; const [note, keep, first, follow] = p.react > 0.5 ? [0.6, 0.82, 2, 0.5] : p.react > 0.3 ? [0.85, 0.92, 5, 0.85] : [0.95, 0.97, 8, 1], { memory } = await import("/js/games/yaad.js"); while (on()) {
        const d = D(); if (d.phase !== "mine" || d.pilot) { if (d.phase === "deal") M = null; await wait(0.05); continue; } const all = T().cards(), ids = all.filter((c) => c.shut).map((c) => c.id); if (!ids.length) { await wait(0.05); continue; }
        if (!M) { M = memory(note, keep); my = d.wrong; if (d.kind !== "blind") for (const c of [...all].sort(() => Math.random() - 0.5).slice(0, first)) M.known.set(c.id, c.pair); } if (d.wrong > my) { my = d.wrong; M.sleep(); if (d.kind === "swap" && my % 2 === 0) for (const id of ids.sort(() => Math.random() - 0.5).slice(0, 2)) if (Math.random() > follow) M.forget(id); }
        const open = d.open.length ? all.find((c) => c.id === d.open[0]) : null, id = open ? M.second(ids, open.pair) : M.first(ids); await wait(p.react + 0.5); M.see(id, all.find((c) => c.id === id).pair); T().flip(id); await wait(0.1);
      }
    },
    // sees which way the fingers twitch, or guesses. The sign itself is always read right
    async patthar(p) {
      const S = ["fist", "open", "v"], N = ["patthar", "kaagaz", "kainchi"]; await show("fist", 206, 700); let my = -1; while (on()) {
        const d = D(); if (d.phase === "count" && d.beat >= 2 && my < 0) { const c = N.indexOf(d.robot.choice), [, long, far, fake] = T().level(), sees = Math.max(0, Math.min(1, (long - p.react * 0.3) * far * 11)) * (1 - fake * (p.react > 0.5 ? 0.8 : 0.35)); my = Math.random() < sees ? (c + 1) % 3 : (Math.random() * 3) | 0; }
        if (d.phase === "read" && my >= 0) { await wait(0.12); await show(S[my]); my = -2; } if (my === -2 && d.phase !== "read" && d.phase !== "count") { my = -1; await show("fist"); } await wait(0.03);
      }
    },
  };
  window.__bots.gubbare = async (p) => {
    const kid = p.react > 0.5, far = (o) => Math.hypot(o.x - hx, o.y - hy); let sign = -1; await show("open", 206, 850); while (on()) {
      const d = D(), job = T().job; if (!d.lv.ready || d.turning || d.phase !== "play") { await wait(0.05); continue; } if (d.sign && sign !== d.sign.i) { sign = d.sign.i; await wait(job.signs[sign].sum ? (kid ? 2.4 : 1.1) : p.react); continue; }      // looks at the sign, works out the sum
      const see = d.all.filter((o) => !o.free && !o.whizz && o.y > 215 && o.y < 790), l = see.filter((o) => o.right || o.gold || o.boom); if (!l.length) { await wait(0.06); continue; } const o = Math.random() < (kid ? 0.07 : 0.015) ? see[0] : l.sort((a, b) => far(a) - far(b))[0]; await wait(p.react * (job.rain ? 0.5 : 0.6 + 0.09 * see.length));
      const q = D().all.filter((b) => b.g === o.g && !b.whizz && !b.free).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]; if (!q) continue; await show("point"); const t = far(q) / p.speed + 0.05; await glide(clampX(q.x + rnd() * p.miss), q.y - (74 + 104 * d.skill) * t + rnd() * p.miss, t); await wait(0.08);
    }
  };
  window.__bots.robohaath = async (p) => {
    let shut = false; const hand = async (n) => { shut = n === "fist"; await show(n); }, tried = new Map(); T().dressed(); await show("open", 206, 640); while (on()) {
      const d = D(), t = d.thing; if (!t || t.fall || t.t < 0.5 || d.gem || !d.lv.ready || !d.on) { if (shut && !t?.held) { await wait(0.12); await hand("open"); } await wait(0.05); continue; }
      if (t.held) { await wait(0.06); continue; } const ax = d.grip ? d.grip[0] - hx : 0, ay = d.grip ? d.grip[1] - hy : 0;
      if (t.big > 1) { if (!shut) await hand("fist"); const s = hx < t.x ? 1 : -1; await wait(p.react * 0.3); await glide(clampX(t.x + s * 190), t.y + 60 + rnd() * p.miss, 330 / p.speed); await wait(0.12); continue; }
      if (shut) { await hand("open"); await wait(0.15); } if (tried.get(t.id + d.lv.goals) !== 1) { tried.set(t.id + d.lv.goals, 1); await wait(p.react * 0.8); continue; }
      const x = t.x - ax + rnd() * p.miss * 0.6, y = t.y - ay + rnd() * p.miss * 0.6, l = Math.hypot(x - hx, y - hy); if (l > 26 || d.near > 0.9) { await glide(clampX(x), Math.min(860, y), Math.min(0.7, (l / p.speed) * 1.4 + 0.06)); await wait(0.05 + p.late); }
      if (D().near < 1.5) { await hand("fist"); await wait(0.25); if (!D().thing?.held && !D().bits) { await hand("open"); await wait(0.25); } }
    }
  };
  window.__bots.rail = async (p) => {
    const kid = p.react > 0.5, SIGN = ["fist", "point", "v", "three", "four", "open"]; let was = ""; const show = (n) => window.__show(n, 206, n === "point" ? 575 : 760); await show("fist"); while (on()) {      // a finger is held by its tip, and the whole hand has to be in the picture
      const d = D(); if (d.phase !== "ask" || d.wait || !d.lv.ready) { if (d.phase !== "ask") was = ""; await wait(0.05); continue; } const id = d.at + "," + d.load[d.at];
      if (id !== was) { was = id; await wait(p.react * (d.count ? 0.8 + 0.35 * d.n : d.big ? 1.4 : d.bot ? 1.6 : 0.9) * (0.8 + Math.random() * 0.4)); if (Math.random() < (kid ? 0.2 : 0.04)) { await show(SIGN[1 + Math.floor(Math.random() * 5)]); await wait(p.react * 1.6); } if (d.big && D().sees) { await show("fist"); await wait(0.25); } }       // reads or counts, now and then shows a wrong number first
      const m = d.big ? Math.max(1, d.need - (kid && d.need > 2 && Math.random() < 0.5 ? 1 : 0)) : d.need; await show(SIGN[m]); for (let i = 0; i < 40 && D().phase === "ask" && D().at === d.at && D().need === d.need; i++) await wait(0.08);
    }
  };
  window.__bots.jodo = async (p) => {
    await show("open", 206, 640); while (on()) {
      const d = D(); if (!d.lv.ready || d.live || d.ended >= 0 || d.lost) { await wait(0.1); continue; } const far = (q) => Math.hypot(q.x - hx, q.y - hy), ready = () => T().pieces.filter((q) => q.mode === "float" && q.age > 0.5).sort((a, b) => far(a) - far(b)); if (!ready().length) { await wait(0.08); continue; }
      await show("open"); await wait(p.react * 1.3); let q = ready()[0]; if (!q) continue; await glide(clampX(q.x + rnd() * p.miss), q.y + rnd() * p.miss, far(q) / p.speed + 0.12); await wait(p.late); await show("pinch"); for (let i = 0; i < 12 && !D().held; i++) await wait(0.06); if (!D().held) { await show("open"); await wait(0.2); continue; }
      for (let i = 0; i < 7 && D().held; i++) { const a = T().aim; if (!a) break; await glide(clampX(a[0] + rnd() * p.miss * 0.8), a[1] + rnd() * p.miss * 0.8, Math.hypot(a[0] - hx, a[1] - hy) / p.speed + 0.18); await wait(0.22 + p.late); } await show("open"); await wait(0.2);
    }
  };
  // Matka: a finger goes to the wet wall, leads it to the line and along it, trembling; then it holds still at every row. In a level from memory it has the line only roughly in mind.
  window.__bots.matka = async (p) => {
    let y = 0, wob = 0, off = 0; await show("point", 330, 640); while (on()) {
      const d = D(), g = Math.hypot; if (d.phase === "paint") {
        const i = d.bands.findIndex((b) => b < 1); if (i < 0) { await wait(0.05); continue; } const [x, q] = T().row(i); await wait(p.react * 0.6); await glide(x + rnd() * p.miss, q + rnd() * p.miss * 0.6, g(x - hx, q - hy) / p.speed + 0.2);
        for (let k = 0; k < 40 && on() && D().phase === "paint" && D().bands[i] < 1; k++) { await wait(0.07); if (k > 5 && D().brush !== i) break; } y = 0; continue;
      }
      if (d.phase !== "shape" || d.still) { y = 0; await wait(0.07); continue; } const o = T().open(y); if (o < 0) { await wait(0.05); continue; }
      if (!d.hold) { await wait(p.react * 0.5); const [x, q] = T().wall(o); await glide(x + rnd() * p.miss * 0.6, q + rnd() * p.miss * 0.4, g(x - hx, q - hy) / p.speed + 0.2); await wait(0.14 + p.late); if (!D().hold) continue; }
      const [x, q] = T().line(o); wob += (rnd() * p.miss * 1.1 - wob) * 0.25; off += (rnd() * p.miss * (d.blind ? 2.2 : 0) - off) * 0.12; await glide(x + wob + off, q + wob * 0.3, g(x - hx, q - hy) / (p.speed * 0.28) + 0.02); y = o;
    }
  };
  /** Draws nothing: the levels don't need it, and it takes most of the time. */
  window.__blind = () => { for (const C of [WebGL2RenderingContext.prototype]) for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "bufferData", "bufferSubData", "texSubImage2D", "texImage2D"]) C[k] = () => {}; };
}

if (require.main !== module) module.exports = { bots, kit, PEOPLE };
else (async () => {
  const srv = await serve(), b = await launch(room()), list = span.split(",").flatMap((q) => { const [a, b = a] = q.split("-").map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }), jobs = who.split(",").flatMap((w) => list.map((n) => [w, n])); const out = new Map(), print = () => { for (const w of who.split(",")) { console.log(w); for (const n of list) { const g = out.get(w + n); if (g) console.log("  level", String(n).padStart(3), " stars", g.filter((_, i) => i % 2 === 0).join(" "), "  ", g.filter((_, i) => i % 2).join(" ")); } } }; process.on("SIGTERM", () => { print(); process.exit(1); });
  await Promise.all([0, 1, 2].map(async () => {
    const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 0.5, permissions: ["camera"] }), p = await c.newPage(); p.on("pageerror", (e) => console.log("ERROR in the app:", String(e.stack || e).split("\n").slice(0, 3).join(" | "))); await p.clock.install();
    await p.addInitScript(() => { localStorage.setItem("shahzad.fixed", "0"); }); await p.addInitScript(eval(`(() => { ${kit}; return "(" + handDriver + ")(" + JSON.stringify(POSES) + "," + JSON.stringify(ANCHOR) + ")"; })()`)); await p.addInitScript(bots); await p.goto(srv.url + "?u=1"); await p.waitForSelector(`[data-go=${go}]`); await p.evaluate((g) => document.querySelector(`[data-go=${g}]`).click(), go);
    await p.waitForFunction(() => window.shahzad.game?.debug().lv?.state === "play" && !document.getElementById("bar").hidden, null, { timeout: 40000, polling: 100 }); await p.waitForTimeout(500); if (process.env.SET) await p.evaluate((s) => window.shahzad.game.test.choose(s), process.env.SET); await p.evaluate(() => window.__blind()); await p.clock.pauseAt(Date.now() + 5000);
    while (jobs.length) {
      const [w, n] = jobs.shift(), got = []; for (let i = 0; i < +times; i++) {
        await p.evaluate(([n, me, go]) => { const t = window.shahzad.game.test; t.lv.test.put(n, Array(n - 1).fill(3)); window.__bots[go](me); }, [n, PEOPLE[w], go]); let s = 0, d = null; const full = await p.evaluate(() => window.shahzad.game.debug().lv.seconds); while (s < 150) { await p.clock.runFor(1000); s++; d = await p.evaluate(() => window.shahzad.game.debug().lv); if (d.state !== "play") break; }
        const gone = await p.evaluate(() => window.shahzad.game.debug().gone); got.push(d.state === "play" ? "?" + JSON.stringify(d.goals.length ? d.goals : d.value) : d.state === "won" ? d.stars : 0, `${s}s` + (typeof d.bar === "number" ? `:${Math.round(d.bar * 100)}%` : "") + (gone ? `(${gone} lost)` : "")); await p.clock.runFor(400); void full;
      }
      out.set(w + n, got); console.log(w, n, ...got);
    }
    await c.close();
  }));
print();
  await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

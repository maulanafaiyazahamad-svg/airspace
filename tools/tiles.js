// Makes the pictures of the home screen with the app's own light and objects: node tools/tiles.js [id ...]
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { ROOT, serve, launch } = require("./lib.js");
const WIDE = [560, 295], SMALL = [272, 283], OUT = path.join(ROOT, "assets/tiles"), only = process.argv.slice(2);
// each scene gets the tools of `K` (see below) and draws once
const SCENES = {
  abc: [WIDE, "#1556c8", "#050d26", (K) => { K.letter("A", 118, 128, 168, 0x18d2ff, 0x3b82ff); K.letter("B", 268, 128, 168, 0xff2f7d, 0xff7438); K.letter("C", 412, 128, 168, 0x36ff8e, 0x10d8c8); K.thing("apple", 492, 214, 118); }],
  swar: [SMALL, "#b01060", "#22041a", (K) => { K.letter("अ", 128, 112, 146, 0xff4fb8, 0xff7438); K.thing("anar", 218, 206, 92); }],
  vyanjan: [SMALL, "#5a24c8", "#100528", (K) => { K.letter("क", 124, 112, 140, 0xa66bff, 0xff4fd2); K.thing("kamal", 210, 214, 108); }],
  ginti: [SMALL, "#c06408", "#201003", (K) => { K.letter("1", 52, 104, 128, 0xffe14a, 0xff7a18); K.letter("2", 128, 104, 128, 0xffc31c, 0xff7a18); K.letter("3", 212, 104, 128, 0xff8a1a, 0xff4438); K.thing("mango", 150, 214, 66); K.thing("mango", 196, 222, 66); K.thing("mango", 240, 212, 66); }],
  small: [SMALL, "#0a8f6c", "#021a14", (K) => { K.letter("a", 48, 136, 58, 0x36ff8e, 0x10d8c8); K.letter("b", 136, 114, 108, 0xffe14a, 0x36ff8e); K.letter("c", 221, 136, 58, 0x4df0ff, 0x3b82ff); K.thing("ball", 214, 222, 74); }],
  drawing: [WIDE, "#7a1fb8", "#120322", (K) => { K.garland(K.wave(-10, 575, 52, 13, 3.2), 26); const h = K.bend(K.heart(214, 130, 78), 14); K.line(h, 11, "neon", 0xff2b4e, 0xff2f9a); K.line(K.wave(330, 575, 148, 34, 1.7), 11, "rainbow", 0xffffff, 0xffffff); K.hand(330, 150, 250); K.spark(330, 150, 0xffffff); }],
  design: [WIDE, "#0b5a78", "#020910", (K) => { const p = (f, n = 50) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
    const flower = (cx, cy, z, a1, a2, b1, b2, c1, c2) => { for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const a = (i / 8) * 6.2832, c = Math.cos(a), d = Math.sin(a), m = (x, y) => [cx + (x * c - y * s * d) * z, cy + (x * d + y * s * c) * z]; K.line(p((u) => m((95 + 22 * Math.sin(u * 6.283)) * Math.cos(u * 0.3927), (95 + 22 * Math.sin(u * 6.283)) * Math.sin(u * 0.3927))), 5.8 * z, "neon", a1, a2); K.line(p((u) => m((28 + 42 * Math.sin(u * 3.1416)) * Math.cos(u * 0.785), (28 + 42 * Math.sin(u * 3.1416)) * Math.sin(u * 0.785))), 5.4 * z, "neon", b1, b2); K.line(p((u) => m(66 + u * 68, 22 * Math.sin(u * 3.1416))), 5 * z, "neon", c1, c2); } };
    flower(280, 138, 0.84, 0xff4fb8, 0xffd21f, 0x21d4ff, 0x3b82ff, 0x2dea6b, 0xffe14a); flower(70, 78, 0.44, 0xff7438, 0xff2f7d, 0xffe14a, 0xff7a18, 0xff4fd2, 0xa66bff); flower(492, 84, 0.46, 0x21d4ff, 0x36ff8e, 0xff4fd2, 0xa66bff, 0x3b82ff, 0x21d4ff); }],
  aam: [WIDE, "#5fa52a", "#0a2a0c", (K) => { const B = (n, x, y, w, r, f, c) => K.bit("khel/aam", n, x, y, w, r, f, c); K.glow(120, 20, 300, 0xffe08a, 0.5);
    B("dhundh1", 60, 40, 230, 0.2, 1); B("dhundh2", 520, 30, 230, -0.3, -1); for (const [n, x, y, w, r, f] of [["patte1", 60, 78, 150, 0.1, 1], ["patte3", 172, 84, 150, 0, -1], ["patte2", 300, 88, 150, 0.1, 1], ["patte1", 420, 96, 150, -0.1, -1], ["patte3", 520, 104, 150, -0.2, 1]]) B(n, x, y, w, r, f, 0xc4d2ba);
    B("daal", 270, 40, 640, 0, 1); for (const [n, x, y, w, r] of [["aam2", 66, 168, 82, 0.06], ["aam1", 158, 140, 88, -0.05], ["aam2", 236, 178, 84, 0.08]]) { K.dark(x + 8, y + 10, w * 1.5, w * 1.9, 0.35); B(n, x, y, w, r, 1); } B("patte2", 112, 92, 104, 0.1, -1); B("patte4", 548, 120, 110, 0.2, 1);
    K.dark(446, 284, 260, 40, 0.8); B("tokri_back", 446, 222, 200, 0, 1); for (const [n, x, y, r] of [["aam1", 398, 206, 0.8], ["aam2", 492, 206, -0.8], ["aam2", 434, 192, -1.4], ["aam1", 468, 184, 1.2]]) B(n, x, y, 58, r, 1); B("tokri_front", 446, 222, 200, 0, 1); K.take(236, 178, 140); }],
  phal: [WIDE, "#d9531a", "#2b0a05", (K) => { const B = (n, x, y, w, r, f, c) => K.bit("khel/phal", n, x, y, w, r, f, c); K.glow(210, 120, 300, 0xffc070, 0.6);
    B("chheenta1", 214, 128, 330, 0.5, 1, 0xff2f3f); B("chheenta3", 64, 84, 190, -0.3, 1, 0xffa01c); B("chheenta2", 414, 70, 170, 1.2, 1, 0x9bd630);
    K.dark(474, 256, 190, 34, 0.85); K.fruit("santra", 1, 58, 66, 50, [0.3, 0.95], 0.5); K.fruit("kiwi", -1, 398, 58, 44, [-0.5, 0.8], 0.6);
    K.fruit("tarbooz", -1, 158, 96, 88, [0.65, -0.76], 0.55); K.fruit("tarbooz", 1, 262, 178, 88, [0.65, -0.76], 0.62); K.fruit("nimbu", 0, 372, 222, 36, [0.9, 0.3], 0); K.fruit("seb", 0, 60, 214, 46, [0.9, 0.35], 0);
    K.slash(66, 256, 362, 2, 13); K.glassOfJuice(474, 172, 118); }],
  ball: [WIDE, "#2f9fe6", "#04203f", (K) => { K.glow(312, 60, 330, 0xfff0c0, 0.55); K.ring(307, 190, 62); K.ring(307, 190, 36);
    K.ball("beach", 88, 92, 72, [0.5, 0.35, -0.5]); K.ball("gubbara", 458, 82, 62, [0, 0, -0.12], 0xff2338, true); K.ball("basket", 482, 238, 46, [0.6, 0.5, 0.3]); K.ball("tennis", 196, 52, 26, [0.7, 0.9, 0]); K.ball("leather", 206, 214, 29, [0.25, 0.2, 0.55]);
    K.ball("football", 310, 112, 66, [0.35, 0.5, 0.2]); K.hand(306, 192, 210); }],
  cricket: [WIDE, "#0d5a34", "#02140c", (K) => { K.ground(96); K.lamp(66, 6, 150, 0xdcebff, 0.75); K.lamp(494, 6, 150, 0xdcebff, 0.75); K.lamp(66, 4, 50, 0xffffff, 0.9); K.lamp(494, 4, 50, 0xffffff, 0.9);
    K.lamp(118, 118, 180, 0xffa01c, 0.6); K.six(116, 122, 196); K.streak(322, 100, 470, 44, 40, 0xffd98a); K.white(476, 42, 26, [0.5, 0.3, 0.4]); K.lamp(314, 104, 74, 0xffe9b0, 0.8); K.ring(314, 104, 34); K.ring(314, 104, 56);
    K.bat(424, 226, 318, -2.36); K.spark(314, 104, 0xffe0a0, 1.1); }],
  gubbare: [WIDE, "#e2338f", "#2b0424", (K) => { K.glow(150, 60, 320, 0xffc0e8, 0.45); K.glow(392, 138, 230, 0xfff0c0, 0.75);
    K.balloons([["B", 196, 206, 56, 0xffb400, 0.1], ["3", 500, 92, 58, 0x9b4dff, -0.12], ["अ", 262, 78, 60, 0x22c65b, -0.06], ["A", 88, 116, 78, 0xff2338, 0.08]]); K.boom(392, 138, 66, 0x2a8bff); K.hand(392, 142, 230); }],
  mehndi: [WIDE, "#a3173f", "#24020e", (K) => { K.glow(280, 120, 330, 0xffb27a, 0.5); K.arm("back", 404, 276, 0.415, 0.2); K.arm("palm", 172, 276, 0.415, -0.2);
    for (const [n, x, y, s] of [["genda2", 290, 274, 74], ["mogra", 238, 286, 54], ["mogra", 338, 288, 52], ["genda", 536, 264, 90], ["mogra", 478, 282, 60]]) K.thing(n, x, y, s); }],
  chudi: [WIDE, "#0e7d72", "#02201d", (K) => { K.glow(330, 120, 300, 0xfff0c0, 0.55); K.arm("palm", 232, 142, 0.62, -1.2, 0); }],
  nail: [WIDE, "#c2185b", "#2a0418", (K) => { K.glow(300, 90, 330, 0xffc4dc, 0.6); K.nails(276, 322, 935, 0.30, [8, 3, 4, 5, 0]); }],
  robot: [SMALL, "#12607a", "#02080d", (K) => { K.glow(136, 120, 130, 0x21d4ff, 0.55); K.thing("robot", 136, 142, 262, false); for (let i = 0; i < 26; i++) K.spark(136 + Math.cos(i * 2.4) * (70 + i * 3), 130 + Math.sin(i * 2.4) * (60 + i * 3), i % 2 ? 0x9fe8ff : 0xffd58a, 0.16 + (i % 4) * 0.05); }],
};
(async () => {
  const srv = await serve();
  const b = await launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [id, [[w, h], c0, c1, fn]] of Object.entries(SCENES)) {
    if (only.length && !only.includes(id)) continue;
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage(); p.on("pageerror", (e) => console.log(id, "ERR", String(e.stack || e).split("\n").slice(0, 3).join(" | ")));
    await p.addInitScript(() => { window.__demo = true; localStorage.setItem("shahzad.quality", "4"); }); await p.goto(srv.url + "?u=1"); await p.waitForTimeout(300);
    await p.addStyleTag({ content: `body>*:not(#stage){display:none!important} #stage{display:block!important} html,body{background:radial-gradient(120% 95% at 50% 34%, ${c0}, ${c1} 78%)!important}` });
    await p.evaluate(async (src) => {
      const g = await import("/js/engine/gl.js"), ink = await import("/js/engine/ink.js"), as = await import("/js/engine/assets.js"), core = await import("/js/core.js"); g.openStage(); g.canvas.hidden = false; g.fit(); const L = await as.json("letters.json"), todo = [], pics = {}, W = g.stage.W, H = g.stage.H;
      const need = (n, dir = "things") => (pics[n] ||= null, as.picture(`${dir}/${n}.webp`).then((r) => (pics[n] = r))), wait = []; let orchard = null, pitch = null;
      const lines = [], K = {
        letter(k, x, y, size, a, b2) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const S = L[k].map((s) => { const p = []; for (let i = 0; i < s.length; i += 2) p.push([s[i], s[i + 1]]); return p; }); S.flat().forEach(([X, Y]) => { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }); const z = size / Math.max(y1 - y0, (x1 - x0) * 0.8), R = size * 0.058; S.forEach((s) => K.line(ink.calm(ink.even(ink.curve(s.map(([X, Y]) => [x + (X - (x0 + x1) / 2) * z, y + (Y - (y0 + y1) / 2) * z])), 3), 3), R, "neon", a, b2)); },
        line(p, R, kind, a, b2) { const m = ink.mesh([p], R); lines.push([m, { kind, c0: a, c1: b2, t: 1.7 }]); todo.push(["line", lines.length - 1]); },
        thing(n, x, y, s, sh = true) { wait.push(need(n)); todo.push(["thing", n, x, y, s, sh]); }, bit(sh, n, x, y, w, r = 0, f = 1, c = 0xffffff) { wait.push(pics[sh] ||= as.sheet(sh).then((q) => (pics[sh] = q))); todo.push(["bit", sh, n, x, y, w, r, f, c]); }, dark(x, y, w, h2, a) { todo.push(["dark", x, y, w, h2, a]); }, take(x, y, s) { K.bit("hand/pinch", "band", x + 0.288 * s, y + 0.149 * s * 1.563, s); },
        // fruit in 3D: which = 0 whole, -1 or 1 a half ; cut = the way across the cut on the screen (x right, y up) ; open = how far the cut face turns to us
        fruit(n, which, x, y, size, cut, open) { wait.push(orchard ||= import("/js/games/fruit.js").then(async (m) => { orchard = { ...(await m.orchard(() => true)), F: m.FRUIT, s: await import("/js/engine/solid.js") }; })); todo.push(["fruit", n, which, x, y, size, cut, open]); },
        slash(x0, y0, x1, y1, w) { todo.push(["slash", x0, y0, x1, y1, w]); }, glassOfJuice(x, y, w) { wait.push(pics["khel/phal"] ||= as.sheet("khel/phal").then((q) => (pics["khel/phal"] = q))); todo.push(["juice", x, y, w]); },
        // a ball in 3D, turned by r around the three axes ; string = the thread of a balloon
        ball(n, x, y, size, r = [0, 0, 0], dye = 0xffffff, string = false) { wait.push(pitch ||= import("/js/games/balls.js").then(async (m) => { pitch = { ...(await m.loadBalls(() => true)), F: m.BALLS, s: await import("/js/engine/solid.js") }; })); todo.push(["ball", n, x, y, size, r, dye, string]); },
        ring(x, y, r) { todo.push(["ring", x, y, r]); },
        // a hand with henna, the wrist at x,y, z px per unit of the template, turned by r ; set = bangles on it
        arm(side, x, y, z, r, set = -1) { wait.push(pics["arm" + side] ||= as.picture(`../tools/mehndi/tile_${side}.webp`).then((q) => (pics["arm" + side] = q))); if (set >= 0) wait.push(Promise.all([import("/js/games/chudi.js"), import("/js/engine/outline.js"), import("/js/games/mehndi.js")]).then(async ([c, o, m]) => { const net = await m.loadNet(); o.openOutline(net); pics.wrist = { c, o, net }; })); todo.push(["arm", side, x, y, z, r, set]); },
        // a hand from the back with another look on every finger (first finger ... little finger, thumb): the middle knuckle at x,y, how big, turned by r
        nails(x, y, z, r, looks) { wait.push(Promise.all([as.picture("../tools/nakhun/hand.webp"), fetch("/tools/nakhun/hand.json").then((q) => q.json()), import("/js/games/nakhun.js"), import("/js/engine/outline.js"), import("/js/games/mehndi.js")]).then(async ([q, h, n, o, m]) => { const net = await m.loadNet(); o.openOutline(net); n.openNails(net); pics.nails = { q, h, n, o, looks: await Promise.all(looks.map(n.loadLook)) }; })); todo.push(["nails", x, y, z, r]); },
        // balloons with letters, and one that bursts
        balloons(l) { wait.push(import("/js/games/gubbare.js").then(async (m) => { await document.fonts.load('700 100px Baloo', "Aअ1"); pics.gang = m; })); todo.push(["balloons", l]); }, boom(x, y, r, c) { wait.push(import("/js/engine/parts.js").then((m) => (pics.parts = m))); todo.push(["boom", x, y, r, c]); },
        // the cricket ground from the height y0 of its picture ; a light on top of what is there already ; the bat held at x,y , long L, pointing to a
        ground(y0) { wait.push(as.picture("khel/maidan.webp").then((r) => (pics.maidan = r))); todo.push(["ground", y0]); }, lamp(x, y, r, c, a) { todo.push(["lamp", x, y, r, c, a]); }, streak(x0, y0, x1, y1, w, c) { todo.push(["streak", x0, y0, x1, y1, w, c]); },
        bat(x, y, L, a) { wait.push(pics["khel/cric"] ||= as.sheet("khel/cric").then((q) => (pics["khel/cric"] = q)), import("/js/engine/demo.js").then((m) => { pics.demo = m; return m.loadDemo(); })); todo.push(["bat", x, y, L, a]); },
        six(x, y, h) { wait.push(import("/js/games/cricket.js").then(async (m) => { await document.fonts.load("700 200px Baloo"); pics.six = m.trophy("6", ...m.GOLDEN); })); todo.push(["six", x, y, h]); },
        white(x, y, size, r) { wait.push(import("/js/games/cricket.js").then(async (m) => { pics.white = { ...(await m.loadBall()), s: await import("/js/engine/solid.js") }; })); todo.push(["white", x, y, size, r]); },
        hand(x, y, s) { wait.push(need("point", "hand")); todo.push(["hand", x, y, s]); },
        garland(p, s) { ["genda", "genda2", "mogra"].forEach((n) => wait.push(need(n))); todo.push(["garland", ink.even(p, s * 0.82), s]); }, spark(x, y, c, k = 1) { todo.push(["spark", x, y, c, k]); }, glow(x, y, r, c, a) { todo.push(["glow", x, y, r, c, a]); },
        bend: (p, r) => ink.bend(ink.even(p, 14), r), wave: (a, b2, y, h2, n) => Array.from({ length: 90 }, (_, i) => { const u = i / 89; return [a + (b2 - a) * u, y + Math.sin(u * n * 6.283) * h2]; }), heart: (x, y, r) => Array.from({ length: 100 }, (_, i) => { const t = (i / 99) * 6.2832; return [x + r * Math.sin(t) ** 3, y - (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16]; }),
      };
      new Function("K", `(${src})(K)`)(K); await Promise.all(wait);
      g.begin(1700); g.stage.dim = 0;
      for (const [k, ...a] of todo) if (k === "glow") g.glow(...a);
      for (const [k, ...a] of todo) if (k === "line") ink.drawMesh(...lines[a[0]]);
      if (lines.length) g.shine(() => { for (const [m, o] of lines) ink.drawMesh(m, { ...o, glowing: true }); }, 1.25);
      for (const [k, ...a] of todo) {
        if (k === "thing") { const [n, x, y, s, sh] = a, r = pics[n], z = s / Math.max(r.w, r.h); if (sh) g.shade(x, y + r.h * z * 0.5, r.w * z * 0.62, s * 0.13, 0.55); g.draw(r, x, y, r.w * z, r.h * z); }
        if (k === "bit") { const [sh, n, x, y, w, r, f, c] = a, q = pics[sh][n]; g.draw(q, x, y, w * f, (w * q.h) / q.w, r, 1, c); } if (k === "dark") g.shade(a[0], a[1], a[2] / 2, a[3] / 2, a[4]);
        if (k === "garland") a[0].forEach(([x, y], i) => { const r = pics[["genda", "genda2", "genda", "mogra"][i % 4]], z = a[1] / r.w; g.shade(x + 1, y + 6, a[1] * 0.6, a[1] * 0.55, 0.4); g.draw(r, x, y, r.w * z, r.h * z, i * 1.3); });
        if (k === "fruit") { const [n, which, x, y, size, cut, open] = a, { s, F, things, set } = orchard, l = Math.hypot(...cut), R = s.aligned(s.turned(), cut[0] / l, cut[1] / l); if (which) s.spin(R, -which * cut[1] / l, which * cut[0] / l, 0, open); g.shade(x + 4, y + size * 0.3, size * 1.25, size * 1.15, 0.35); s.solids(set); s.solid(things[n], which, x, y, size, R, F[n].gloss); s.solidsEnd(); }
        if (k === "ball") { const [n, x, y, size, r, dye, string] = a, { s, F, things, set } = pitch, R = s.turned(); s.spin(R, r[0], 0, 0, 1); s.spin(R, 0, r[1], 0, 1); s.spin(R, 0, 0, r[2], 1); g.shade(x + 5, y + size * 0.34, size * 1.2, size * 1.15, 0.34);
          if (string) { let px = x - R[6] * 1.34 * size, py = y + R[7] * 1.34 * size; for (let i = 1; i <= 24; i++) { const t = i / 24, nx = x - R[6] * 1.34 * size + Math.sin(t * 5.2) * 9 * t, ny = y + R[7] * 1.34 * size + t * 92; g.line(px, py, nx, ny, 2, 0.9, 0xf4efe4); px = nx; py = ny; } }
          s.solids(set); s.solid(things[n], 0, x, y, size, R, F[n].gloss, 1, null, dye, F[n].lamp); s.solidsEnd(); }
        if (k === "arm") { const [side, x, y, z, r, set] = a, q = pics["arm" + side], c = Math.cos(r), s = Math.sin(r), at = (X, Y) => [x + ((X - 490) * c - (Y - 650) * s) * z, y + ((X - 490) * s + (Y - 650) * c) * z], put = () => g.draw(q, ...at(500, 750), 1000 * z, 1500 * z, r);
          if (set < 0) put(); else { const { c: B, o, net } = pics.wrist, f = o.fit, P = net.p.map(([X, Y]) => at(X, Y)), W = net.p.map(() => [0, 0, 0]); W[9] = [0, -0.09, -0.035]; f.k = z; f.m = 1; f.tone = [0.66, 0.48, 0.38]; Object.assign(f.arm, { x, y: 0, dx: 0, dy: 1, wide: 1 }); B.wear(set); const hand = { pts: P, world: W, a: 1 }; for (let i = 0; i < 300; i++) B.slide(hand, 1 / 60); Object.assign(f.arm, { x, y, dx: -s, dy: c }); B.bangleBack(hand); put(); B.bangleFront(); } }
        if (k === "nails") { const [x, y, z, r] = a, { q, h, n, o, looks } = pics.nails, c = Math.cos(r), s = Math.sin(r), m = h.p[9], at = (X, Y) => [x + ((X - m[0]) * c - (Y - m[1]) * s) * z, y + ((X - m[0]) * s + (Y - m[1]) * c) * z]; g.shade(...at(0.52, 0.42), z * 0.3, z * 0.42, 0.4); g.draw(q, ...at(0.5, 0.5), z, z, r, 1, 0xffe6da);
          n.mixedOn({ pts: h.p.map((p) => at(...p)), k: z / 1000, world: h.w.map(([X, Y, Z]) => [X * c - Y * s, X * s + Y * c, Z]) }, looks); }
        if (k === "balloons") pics.gang.still(a[0]);
        if (k === "boom") { const [x, y, r, c] = a, m = pics.parts; for (const [n, z, v] of [[12, 0.3, 820], [22, 0.15, 900]]) m.burst(x, y, n, v, c, { life: 2, size: r * z, kind: m.RAG, drag: 3, g: 200 }); m.burst(x, y, 26, 1000, [0xffffff, 0xfff0b0], { life: 1, size: 2.6 }); for (let i = 0; i < 9; i++) m.moveParts(0.016); for (const [q, w, al] of [[1.35, 12, 0.14], [1.35, 3, 0.8]]) for (let i = 0; i < 72; i++) { const u = (i / 72) * 6.2832, e = u + 6.2832 / 72, R = r * q; g.line(x + Math.cos(u) * R, y + Math.sin(u) * R, x + Math.cos(e) * R, y + Math.sin(e) * R, w, al, 0xfff6e0); } m.drawParts(); }
        if (k === "ring") for (const [w, al] of [[7, 0.16], [2.6, 0.75]]) for (let i = 0; i < 60; i++) { const q = (i / 60) * 6.2832, e = q + 6.2832 / 60; g.line(a[0] + Math.cos(q) * a[2], a[1] + Math.sin(q) * a[2], a[0] + Math.cos(e) * a[2], a[1] + Math.sin(e) * a[2], w, al, 0xdff4ff); }
        if (k === "ground") { const r = pics.maidan, v0 = a[0] / r.h, v1 = v0 + (H / W) * (r.w / r.h); g.quad(r, 0, 0, W, 0, 0, H, W, H, 1, 0xffffff, 0, 0, v0, 1, v1); }
        if (k === "lamp") g.glow(...a); if (k === "six") { const r = pics.six; g.shade(a[0], a[1] + 14, a[2] * 0.5, a[2] * 0.55, 0.5); g.draw(r, a[0], a[1], (a[2] * r.w) / r.h, a[2], -0.07); }
        if (k === "streak") { const [x0, y0, x1, y1, w, c] = a, l = Math.hypot(x1 - x0, y1 - y0), ux = (-(y1 - y0) / l) * w * 0.5, uy = ((x1 - x0) / l) * w * 0.5; g.strip(g.pic.dot, x0 + ux * 0.2, y0 + uy * 0.2, x1 + ux, y1 + uy, x0 - ux * 0.2, y0 - uy * 0.2, x1 - ux, y1 - uy, 0, 0.8, c, 1, 0.5, 0.02, 0.5, 0.98); }
        if (k === "bat") { const [x, y, L, q] = a, r = pics["khel/cric"].balla, w = (L * r.w) / r.h, d = 0.5 - 0.16; g.shade(x + Math.cos(q) * d * L + 12, y + Math.sin(q) * d * L + 16, L * 0.4, w * 1.1, 0.4); g.draw(r, x + Math.cos(q) * d * L, y + Math.sin(q) * d * L, w, L, q - Math.PI / 2); pics.demo.demoHand(x, y, true, 1); }
        if (k === "white") { const [x, y, size, r] = a, { s, thing, set } = pics.white, R = s.turned(); s.spin(R, r[0], 0, 0, 1); s.spin(R, 0, r[1], 0, 1); s.spin(R, 0, 0, r[2], 1); s.solids(set); s.solid(thing, 0, x, y, size, R, [0.4, 0.22, 1], 1); s.solidsEnd(); }
        if (k === "slash") { const [x0, y0, x1, y1, w] = a, L = Math.hypot(x1 - x0, y1 - y0), q = Math.atan2(y1 - y0, x1 - x0); for (const [z, al] of [[3.2, 0.5], [1.1, 1], [0.6, 1]]) g.draw(g.pic.dot, (x0 + x1) / 2, (y0 + y1) / 2, L, w * z, q, al, 0xffffff, 1); }
        if (k === "juice") { const [x, y, w] = a, S = pics["khel/phal"], h = (w * S.gilas2.h) / S.gilas2.w, r = S.ras2, at = (z) => 0.053 + (1.212 - z) * 0.748, c = [0xff9414, 0xffd24a, 0xff2f3f, 0x9bd630, 0xffb01c, 0xff96a4, 0xff7a22, 0xff2f3f], N = c.length; g.draw(S.soft, x, y + h * 0.48, w * 1.6, 34, 0, 0.6, 0);
          g.draw(S.nali, x + w * 0.2, y - h * 0.24, w * 0.62, (w * 0.62 * S.nali.h) / S.nali.w); for (let i = 0; i < N; i++) { const v1 = i ? at(0.13 + (0.86 * i) / N) : 0.945, v0 = at(0.13 + (0.86 * (i + 1)) / N); g.quad(r, x - w / 2, y - h / 2 + v0 * h, x + w / 2, y - h / 2 + v0 * h, x - w / 2, y - h / 2 + v1 * h + 0.6, x + w / 2, y - h / 2 + v1 * h + 0.6, 1, c[i], 0, r.u0, r.v0 + (r.v1 - r.v0) * v0, r.u1, r.v0 + (r.v1 - r.v0) * v1); } g.draw(S.gilas2, x, y, w, h); }
        if (k === "hand") { const r = pics.point, z = a[2] / r.h, tx = (0.437 * 600 - 199) / 193, ty = (0.0883 * 600 - 32) / 399; g.draw(r, a[0] + (0.5 - tx) * r.w * z, a[1] + (0.5 - ty) * r.h * z, r.w * z, r.h * z); }
        if (k === "spark") { const [x, y, c, z] = a; g.glow(x, y, 34 * z, c, 0.8); g.glow(x, y, 11 * z, 0xffffff, 1); for (const q of [0.5, 2.1]) g.draw(g.pic.dot, x, y, 150 * z, 5 * z, q, 0.9, 0xffffff, 1); }
      }
      g.end();
    }, fn.toString());
    const png = path.join(require("os").tmpdir(), id + ".png"); await p.screenshot({ path: png }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-quality", "80", path.join(OUT, id + ".webp")]); await p.context().close();
  }
  if (!only.length || only.includes("kb")) {               // the keyboard's picture is the real keyboard
    const [w, h] = SMALL, p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, permissions: ["camera"] })).newPage(); await p.addInitScript(() => { window.__demo = true; }); await p.goto(srv.url + "?u=1");
    await p.evaluate(() => document.querySelector("[data-go=kb]").click()); await p.waitForTimeout(2600); await p.addStyleTag({ content: "#cam,#bar,#fx,#loading,#err{visibility:hidden!important} html,body{background:radial-gradient(110% 60% at 50% 60%, #0d7a4e, #020c08 80%)!important}" }); await p.waitForTimeout(200);
    const r = await p.evaluate(() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; document.querySelectorAll("#kbMode .key").forEach((k) => { const q = k.getBoundingClientRect(); if (!q.width) return; a = Math.min(a, q.left); b = Math.min(b, q.top); c = Math.max(c, q.right); d = Math.max(d, q.bottom); }); return [a, b, c, d]; });
    const H = ((r[2] - r[0] + 16) * h) / w, png = path.join(require("os").tmpdir(), "kb.png"); await p.screenshot({ path: png, clip: { x: r[0] - 8, y: Math.max(0, (r[1] + r[3]) / 2 - H * 0.44), width: r[2] - r[0] + 16, height: H } }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", `scale=${w * 2}:-1:flags=lanczos`, "-quality", "80", path.join(OUT, "kb.webp")]);
  }
  await b.close(); srv.close();
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });

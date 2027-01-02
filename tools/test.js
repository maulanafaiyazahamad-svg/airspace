#!/usr/bin/env node
// Plays the real app in Chromium with a scripted hand: no phone, camera or real hand needed.
//
//   node tools/test.js              everything (about a minute)
//   node tools/test.js robot        only tests whose name contains "robot" ("^phal|^aam": either of them)
//   node tools/test.js --live       the same tests against what phones get from GitHub Pages
//   node tools/test.js --shots DIR  where the pictures go (default: a folder in the temp directory)
//
// A picture is saved after every step. Look at them too: the tests can't see whether something looks good.
const fs = require("fs"), http = require("http"), os = require("os"), path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const LIVE = "https://maulanafaiyazahamad-svg.github.io/airspace/";
const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const take = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args.splice(i, 2)[1]; };
const shotDir = path.resolve(take("--shots") || path.join(os.tmpdir(), "shahzad-shots"));
const live = args.includes("--live");
const only = args.find((a) => !a.startsWith("--"));

/* ---------- hand poses: 21 points around the middle of the hand, fingers up ---------- */
const OPEN = [[0,0],[-30,-20],[-55,-45],[-75,-70],[-90,-95],[-20,-90],[-25,-135],[-28,-165],[-30,-192],[5,-95],[5,-145],[5,-178],[5,-206],[28,-90],[32,-135],[34,-165],[36,-190],[48,-78],[56,-112],[60,-136],[64,-158]];
const FIST = [[0,0],[-30,-20],[-50,-45],[-45,-70],[-25,-80],[-20,-90],[-30,-120],[-22,-100],[-15,-88],[5,-95],[2,-125],[8,-105],[12,-92],[28,-90],[28,-118],[32,-100],[34,-88],[48,-78],[52,-102],[54,-88],[55,-78]];
const put = (base, points) => base.map((p, i) => points[i] || p);
const some = (from, ids) => Object.fromEntries(ids.map((i) => [i, from[i]]));
const POSES = {
  open:  { pts: OPEN, sign: "open", ext: [1, 1, 1, 1], open: 1.95, thumbOut: true },
  fist:  { pts: FIST, sign: "fist", ext: [0, 0, 0, 0], open: 1.05 },
  point: { pts: put(FIST, some(OPEN, [5, 6, 7, 8])), sign: "point", ext: [1, 0, 0, 0], open: 1.28 },
  v:     { pts: put(FIST, { 5: [-20,-90], 6: [-32,-133], 7: [-38,-162], 8: [-44,-190], 10: [10,-145], 11: [14,-178], 12: [17,-206] }), sign: "v", ext: [1, 1, 0, 0], open: 1.5 },
  rock:  { pts: put(FIST, some(OPEN, [5, 6, 7, 8, 17, 18, 19, 20])), sign: "rock", ext: [1, 0, 0, 1], open: 1.45 },
  three: { pts: put(FIST, some(OPEN, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])), sign: "three", ext: [1, 1, 1, 0], open: 1.7 },
  four: { pts: put(FIST, some(OPEN, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])), sign: "open", ext: [1, 1, 1, 1], open: 1.9 },
  // finger and thumb apart, and touching. The app reads both at the point midway between the two tips.
  hover: { pts: put(OPEN, { 4: [-55,-125], 8: [-15,-125] }), sign: "other", ext: [0, 1, 1, 1], open: 1.6, pinch: 0.3 },
  pinch: { pts: put(OPEN, { 4: [-37,-125], 8: [-33,-125] }), sign: "other", ext: [0, 1, 1, 1], open: 1.6, pinch: 1, pinched: true },
};
// which part of the hand sits at the given spot: a fingertip (its very end, a little further than the tracker's last point, see tipOf() in pointer.js), the pinch, or the middle of the palm
const ANCHOR = { point: [-30.6, -200.1], hover: [-35, -125], pinch: [-35, -125] };

function handDriver(POSES, ANCHOR) {
  window.__demo = true; // skips loading the real tracker
  const S = 1.25; let cur = null, shown = "";
  const pose = () => {
    const p = POSES[cur.name], a = ANCHOR[cur.name] || [8, -90];
    return { pinch: 0, pinched: false, ...p, ext: p.ext.map(Boolean), pts: p.pts.map(([x, y]) => [cur.x + (x - a[0]) * S, cur.y + (y - a[1]) * S]) };
  };
  const send = () => { if (!window.__hand || window.__quiet) return; const p = cur && pose(); if (p) p.jump = cur.name !== shown; shown = cur ? cur.name : ""; window.__hand.inject(p); };       // film.js sets __quiet and moves the hand itself
  setInterval(send, 30);
  // resolves once the app has drawn with the new pose, however slow this machine is
  window.__show = (name, x, y) => new Promise((done) => { cur = name ? { name, x, y } : null; send(); requestAnimationFrame(() => requestAnimationFrame(() => done())); });
  window.__glide = (x, y, ms) => new Promise((done) => {
    const x0 = cur.x, y0 = cur.y, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); cur.x = x0 + (x - x0) * k; cur.y = y0 + (y - y0) * k; k < 1 ? setTimeout(step, 15) : done(); };
    step();
  });
}

/* ---------- running ---------- */
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
const serve = () => new Promise((ready) => {
  const server = http.createServer((q, r) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(r);
  }).listen(0, "127.0.0.1", () => ready([`http://127.0.0.1:${server.address().port}/`, server]));
});

const tests = [];
const test = (name, mode, run) => tests.push({ name, mode, run });
const check = (ok, what) => { if (!ok) throw new Error(what); };

async function main() {
  const [base, server] = live ? [LIVE, null] : await serve();
  fs.mkdirSync(shotDir, { recursive: true });
  // the camera shows a photo of a room (CC0, polyhaven.com), so the pictures look like the real thing
  const film = path.join(shotDir, "room.mjpeg"); let room = [];
  try { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", path.join(__dirname, "room.jpg"), "-t", "1", "-r", "30", "-pix_fmt", "yuvj420p", "-q:v", "3", film]); room = ["--use-file-for-fake-video-capture=" + film]; } catch {}
  const browser = await chromium.launch({ args: [...room, "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  let failed = 0;
  // several at a time. One that fails is played again alone at the end: three browsers at once can be too much for a slow machine.
  const queue = tests.filter((t) => !only || new RegExp(only).test(t.name)), lanes = Math.max(1, Math.min(3, os.cpus().length - 1)), again = [];
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const t = queue.shift(); if (!await play(t)) again.push(t); } }));
  for (const t of again) { console.log("once more, alone:"); if (!await play(t)) failed++; }
  await browser.close(); if (server) server.close();
  console.log(`\n${failed ? failed + " failed" : "All passed"}. Pictures: ${shotDir}`);
  process.exit(failed ? 1 : 0);

  async function play(t) {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] });
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(String(e.stack || e).split("\n").slice(0, 3).join(" ")));
    let shots = 0;
    const app = {
      page, base, wait: (ms) => page.waitForTimeout(ms),
      show: (name, x, y) => page.evaluate(([n, x, y]) => window.__show(n, x, y), [name, x, y]),
      glide: (x, y, ms = 400) => page.evaluate(([x, y, ms]) => window.__glide(x, y, ms), [x, y, ms]),
      until: (fn, arg, what, timeout = 12000) => page.waitForFunction(fn, arg, { timeout, polling: 50 }).catch(() => { throw new Error(what); }),
      shot: (what) => page.screenshot({ path: path.join(shotDir, `${t.name.replace(/\W+/g, "-")}-${++shots}-${what}.png`) }),
      robot: () => page.evaluate(() => window.shahzad.robot.debug()),
      part: (n) => page.evaluate((n) => window.shahzad.robot.screenOf(n), n),
    };
    const t0 = Date.now(); let problem = "";
    try {
      if (t.mode) {
        await page.addInitScript(`(${handDriver})(${JSON.stringify(POSES)}, ${JSON.stringify(ANCHOR)})`);
        await page.goto(base + "?u=1");
        await page.evaluate((m) => document.querySelector(`[data-go=${m}]`).click(), t.mode);
        await app.until(() => document.getElementById("cam").videoWidth > 0 && !document.getElementById("bar").hidden, null, "the mode did not open");
        if (t.mode === "robot") await app.until(() => { const p = window.shahzad.robot.screenOf("head"); return Math.abs(p[1] - innerHeight / 2) > 20; }, null, "the robot's pictures did not load", 30000);
        await app.wait(700);
      }
      await t.run(app);
      await app.wait(300);
      check(!errors.length, "error in the app: " + errors[0]);
    } catch (e) { problem = errors.length ? "error in the app: " + errors[0] : e.message; await app.shot("FAILED").catch(() => {}); }
    console.log(`${problem ? "FAIL" : "ok  "}  ${t.name}  (${((Date.now() - t0) / 1000).toFixed(1)} s)${problem ? "\n        " + problem : ""}`);
    await context.close();
    return !problem;
  }
}

/* ---------- start ---------- */
const glassBreaks = (app, what) => app.until(() => {
  const c = document.getElementById("glass"); if (!c.width) return false;
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4 * 997) if (d[i]) return true; return false;
}, null, what);

test("home: all stars together with a name for them, and the last game one tap away", null, async (app) => {
  await app.page.goto(app.base); await app.until(() => document.getElementById("splash").classList.contains("done"), null, "the opening never ended"); check(await app.page.evaluate(() => document.getElementById("mine").hidden), "a card without stars and games");
  await app.page.evaluate(() => { localStorage.setItem("shahzad.lv.phal", JSON.stringify({ at: 7, stars: [3, 3, 3, 3, 2, 3] })); localStorage.setItem("shahzad.lv.rail.jod", JSON.stringify({ at: 2, stars: [3] })); localStorage.setItem("shahzad.last", "phal"); }); await app.page.goto(app.base); await app.until(() => !document.getElementById("mine").hidden, null, "no card");
  const t = await app.page.evaluate(() => document.getElementById("mine").textContent.replace(/\s+/g, " ")); check(t.includes("20") && t.includes("Achha khiladi") && t.includes("Phal Kaato, level 7"), "the card says: " + t); await app.wait(900); await app.shot("card");
});
for (const id of ["aam", "jodo", "carrom", "abc", "drawing"]) test(`what is held stays in the hand while the camera loses it: ${id}`, id, async (app) => { await app.wait(300); check(await app.page.evaluate(() => window.shahzad.ptr.keep) === true, "the game forgot to ask for it, or something put it out while the game opened"); });
test("home opens and shows the version", null, async (app) => {
  await app.page.goto(app.base);
  await app.until(() => document.getElementById("spName").textContent === "SHAHZAD", null, "the name is not whole");
  await app.until(() => document.getElementById("splash").classList.contains("done"), null, "the opening never ended");
  await app.wait(800); await app.shot("home");
  const [shown, file] = await app.page.evaluate(async () => [document.getElementById("ver").textContent, (await (await fetch("js/version.js", { cache: "no-store" })).text()).match(/"(.+)"/)[1]]);
  check(shown.includes(file), `home shows "${shown}", version.js says ${file}`);
});
test("real hand tracker loads", null, async (app) => {
  await app.page.goto(app.base + "?u=1");
  await app.page.evaluate(() => document.querySelector("[data-go=kb]").click());
  await app.until(() => window.shahzad.tracker.ready, null, "the tracker did not load", 120000); await app.until(() => window.shahzad.tracker.fps > 0 && document.getElementById("loading").hidden, null, "it doesn't look at the camera", 20000);
  const t = await app.page.evaluate(() => ({ ...window.shahzad.tracker })); check(t.where === "worker" && t.model === "lite", "the wrong tracker: " + JSON.stringify(t));
});

/* ---------- keyboard ---------- */
const typed = (app) => app.page.evaluate(() => JSON.parse(localStorage.getItem("shahzad.text2") || '""'));
async function pinchKey(app, key, hold = 130) {
  const [x, y] = await app.page.evaluate((k) => { const r = document.querySelector(`.key[data-k="${k}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, key);
  await app.show("hover", x, y); await app.until((k) => document.querySelector(".key.hover")?.dataset.k === k, key, `the hand is not over "${key}"`); await app.wait(220);
  await app.show("pinch", x, y); await app.wait(hold); await app.show("hover", x, y); await app.wait(120);
}
test("keyboard types, deletes and changes skin", "kb", async (app) => {
  for (const k of ["h", "i", "space", "o", "k"]) await pinchKey(app, k);
  check(await typed(app) === "Hi ok", `typed "${await typed(app)}" instead of "Hi ok"`); await app.shot("typed");
  await pinchKey(app, "⌫"); check(await typed(app) === "Hi o", `⌫ did not delete one letter: "${await typed(app)}"`);
  await pinchKey(app, "⌫", 1300); check((await typed(app)).length < 3, "holding ⌫ does not repeat");
  await pinchKey(app, "◈"); check(await app.page.evaluate(() => document.getElementById("kbMode").classList.contains("skin-clean")), "◈ did not change the skin");
  await app.wait(400); await app.shot("clean-skin");
});
test("keyboard is carried by a fist, text by a pinch", "kb", async (app) => {
  const top = (id) => app.page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id);
  const k0 = await top("kb"); await app.show("fist", 200, 750); await app.wait(700); await app.glide(200, 600); await app.wait(300);
  await app.show(null); await app.wait(300); check(k0 - await top("kb") > 80, "the fist did not carry the keyboard"); await app.shot("carried");
  const box = await app.page.evaluate(() => { const r = document.getElementById("term").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const t0 = await top("term"); await app.show("hover", ...box); await app.wait(400); await app.show("pinch", ...box); await app.wait(150);
  await app.glide(box[0], box[1] + 120); await app.wait(300); await app.show(null); check(await top("term") - t0 > 60, "the pinch did not carry the text");
});

/* ---------- robot ---------- */
const left = async (app) => (await app.robot()).intactCount;
const broken = async (app, n, what) => { await app.until((n) => window.shahzad.robot.debug().intactCount <= n, n, what); check(await left(app) === n, `${6 - await left(app)} parts came off instead of ${6 - n}`); };
// The robot has to have seen the open hand, then the fist. On a busy machine one picture can take most of a second, so ask the robot and don't count the time.
const burstAt = (app, p, what) => app.until((p) => window.shahzad.robot.debug().burstPhase === p, p, what);
// A hand that leaves and comes back within two seconds counts as open, fist, open. Stay away longer than that.
const handAway = async (app) => { await app.show(null); await app.wait(2200); };
test("robot bursts on open, fist, open and comes back", "robot", async (app) => {
  await app.shot("standing"); await app.show("open", 206, 620); await burstAt(app, "armed", "the open hand is not seen"); await app.wait(500); await app.show("fist", 206, 620); await burstAt(app, "closed", "the fist is not seen"); await app.wait(400); await app.show("open", 206, 620);
  await broken(app, 0, "it did not burst"); await glassBreaks(app, "the screen glass did not break"); await app.wait(350); await app.shot("burst");
  await app.show(null); await app.until(() => window.shahzad.robot.debug().intactCount === 6, null, "it did not come back"); await app.wait(1500); await app.shot("back");
});
test("robot bursts when the fist drops out of view", "robot", async (app) => {
  await app.show("open", 206, 620); await burstAt(app, "armed", "the open hand is not seen"); await app.wait(500); await app.show(null); await burstAt(app, "closed", "a hand that is lost does not count as a fist"); await app.wait(300); await app.show("open", 206, 620); await broken(app, 0, "it did not burst");
});
test("robot does not burst from pointing or V", "robot", async (app) => {
  for (const sign of ["point", "v"]) { await app.show("open", 40, 860); await burstAt(app, "armed", "the open hand is not seen"); await app.wait(500); await app.show(sign, 14, 860); await app.wait(600); await app.show("open", 40, 860); await app.wait(600); check(await left(app) === 6, `open, ${sign}, open broke it`); }
});
test("robot loses a limb to a finger and to the laser", "robot", async (app) => {
  await app.show("point", ...await app.part("armL")); await broken(app, 5, "pointing did not break the arm"); await app.shot("finger"); await app.show(null);
  await app.until(() => window.shahzad.robot.debug().intactCount === 6, null, "it did not come back"); await app.wait(1200);
  const [x, y] = await app.part("legR"); await app.show("v", x + 20, y + 260); await broken(app, 5, "the laser did not cut the leg"); await app.shot("laser");
});
test("robot is ripped, moved and turned by a pinch", "robot", async (app) => {
  const chest = await app.part("torso"); await app.show("hover", ...chest); await app.wait(300); await app.show("pinch", ...chest); await app.wait(250); await app.glide(chest[0] + 50, chest[1] + 90); await app.wait(500);
  const now = await app.part("torso"); check(now[0] - chest[0] > 20 && now[1] - chest[1] > 45, "the chest did not follow the pinch"); check(await left(app) === 6, "moving it broke it"); await app.shot("moved"); await handAway(app);
  const arm = await app.part("armL"); await app.show("pinch", 25, 880); await app.wait(250); await app.glide(165, 880); await app.wait(500);
  check(Math.abs((await app.part("armL"))[0] - arm[0]) > 6, "a pinch on empty space did not turn it"); await app.shot("turned"); await handAway(app);
  const limb = await app.part("armR"); await app.show("hover", ...limb); await app.wait(250); await app.show("pinch", ...limb); await broken(app, 5, "the pinch did not rip the arm off");
  await app.glide(limb[0] + 60, limb[1] - 220, 250); await app.shot("ripped"); await app.show("hover", limb[0] + 60, limb[1] - 220); await app.wait(500);
});

/* ---------- writing ---------- */
const game = (app) => app.page.evaluate(() => window.shahzad.game.debug());
const phase = (app, p, what) => app.until((p) => window.shahzad.game?.debug().phase === p, p, what || `never reached "${p}"`);
// runs the finger along every stroke of the letter on the screen
async function writeLetter(app, stopAt = 1e9) {
  await phase(app, "write"); const { strokes } = await game(app);
  for (let n = 0; n < Math.min(stopAt, strokes.length); n++) {
    const path = strokes[n].path; await app.show("point", ...path[0]); await app.wait(60);
    for (let i = 1; i < path.length; i++) await app.glide(...path[i], 45);
    await app.until((n) => { const d = window.shahzad.game.debug(); return d.phase !== "write" || d.stroke > n; }, n, `stroke ${n + 1} of ${strokes.length} did not finish`, 4000);
  }
}
test("likho: a letter is written, stays, and leaves only when thrown", "abc", async (app) => {
  await phase(app, "write"); await app.wait(2600); await app.shot("empty-glass");
  await writeLetter(app, 1); const half = (await game(app)).strokes[1].path; await app.show("point", ...half[0]); await app.glide(...half[(half.length / 2) | 0], 350); await app.shot("writing");
  await writeLetter(app); await phase(app, "done"); await app.wait(120); await app.shot("flash"); await app.show("open", 330, 860); await app.wait(2200); await app.shot("done");
  await app.show(null); await app.wait(2500); check((await game(app)).phase === "done", "the letter did not stay");
  const [cx, cy] = (await game(app)).box; await app.show("hover", cx, cy); await app.wait(300); await app.show("pinch", cx, cy); await app.wait(150); await app.glide(cx + 120, cy - 160, 160); await app.show("hover", cx + 130, cy - 170); await app.wait(150); await app.shot("thrown");
  await app.until(() => window.shahzad.game.debug().letter === "B", null, "the next letter did not come");
});
test("likho: a letter written neatly turns to gold and is remembered, and a hand shows how to throw it", "abc", async (app) => {
  await writeLetter(app); await phase(app, "done"); await app.wait(900); await app.shot("gold"); let d = await game(app); check(d.neat < 0.3 && d.gold.includes(0) && /\bgold\b/.test(await app.page.evaluate(() => document.querySelectorAll(".chip")[0].className)), "no gold for a neat letter: " + JSON.stringify([d.neat, d.gold]));
  await app.show(null); await app.until(() => window.shahzad.game.debug().idle > 5.2, null, "nobody shows how to throw it", 20000); await app.shot("shows"); check((await game(app)).phase === "done", "the letter was thrown by the hand that shows it");
});
test("likho: Hindi letters", "swar", async (app) => { await writeLetter(app); await phase(app, "done"); await app.wait(1500); await app.shot("done"); });
test("likho: numbers bring things to count", "ginti", async (app) => {
  await app.page.evaluate(() => document.querySelectorAll(".chip")[2].click()); await writeLetter(app); await phase(app, "done"); await app.wait(2600); await app.shot("three");
  check((await game(app)).things.length === 3, "there are not three things");
});

/* ---------- drawing ---------- */
const ringAt = (cx, cy, r) => Array.from({ length: 27 }, (_, i) => { const a = -1.4 + (i / 25) * Math.PI * 2, w = r * (1 + 0.07 * Math.sin(i * 1.3)); return [cx + Math.cos(a) * w * 1.06, cy + Math.sin(a) * w]; });
async function drawLine(app, path, ms = 50) { await app.show("point", ...path[0]); await app.wait(160); for (const p of path.slice(1)) await app.glide(...p, ms); await app.show("open", ...path[path.length - 1]); await app.wait(700); }
test("drawing: a tidy ring hops, comes back to its place, and hops again when an open hand passes", "drawing", async (app) => {
  await drawLine(app, ringAt(200, 420, 95)); await app.until(() => window.shahzad.game.debug().alive.includes("circle"), null, "the ring does not come alive", 4000); await app.wait(250); await app.shot("hops"); await app.until(() => !window.shahzad.game.debug().alive.length, null, "it never rests", 6000); const a = (await game(app)).strokes[0].box.join(); await app.wait(1600);
  await app.show("open", 40, 560); await app.wait(150); await app.glide(210, 430, 500); await app.until(() => window.shahzad.game.debug().alive.length, null, "an open hand does not wake it", 3000); await app.until(() => !window.shahzad.game.debug().alive.length, null, "it never rests", 6000); const d = await game(app); check(d.strokes.length === 1 && d.strokes[0].box.join() === a, "it did not come back to its place");
});
test("drawing: a rough ring turns perfect, can be thrown away and brought back", "drawing", async (app) => {
  await drawLine(app, ringAt(200, 420, 95)); await app.shot("ring"); let d = await game(app); check(d.strokes.length === 1, "one line expected, found " + d.strokes.length);
  const [a, b, c, e] = d.strokes[0].box; check(Math.abs(c - a - (e - b)) < 6 && c - a > 165 && c - a < 215, `not a round ring as big as the one drawn: ${c - a} x ${e - b}`);
  await app.show(null); await app.wait(900); check((await game(app)).strokes.length === 1, "the line did not stay");
  await app.show("hover", a, (b + e) / 2); await app.wait(250); await app.show("pinch", a, (b + e) / 2); await app.wait(200); check((await game(app)).held, "the pinch did not pick it up"); await app.glide(a + 90, 380, 300); await app.wait(350); await app.show("hover", a + 90, 380); await app.wait(300); await app.shot("moved");
  d = await game(app); check(d.strokes.length === 1 && d.strokes[0].box[0] > a + 50, "it did not move to the new place");
  for (let k = 0; k < 4 && (d = await game(app)).strokes.length; k++) {                  // like a person: when a throw was no throw (a busy machine sees too little of it), once more
    const [x, y0, , y1] = d.strokes[0].box, to = x < 206 ? 380 : 32; await app.show("pinch", x, (y0 + y1) / 2); await app.wait(200); await app.glide(to, 250, 130); await app.show("hover", to + (x < 206 ? 10 : -10), 240); await app.wait(150); if (!k) await app.shot("thrown"); await app.wait(300);
  }
  check((await game(app)).strokes.length === 0, "throwing it did not remove it"); await app.page.click("[data-t=undo]"); await app.wait(200); check((await game(app)).strokes.length === 1, "undo did not bring it back");
});
test("drawing: colours in the air, rubbing out, waving clears", "drawing", async (app) => {
  const at = await app.page.evaluate(() => { const r = document.querySelectorAll(".dot")[1].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await app.show("point", ...at); await app.until(() => window.shahzad.game.debug().colour === 0xff2b4e, null, "holding the finger on red did not choose it");
  await app.glide(90, 560, 350); await app.wait(300);                  // the finger keeps pointing all the way from the colour to the paper
  await drawLine(app, [[90, 560], [130, 500], [170, 560], [210, 500], [250, 560], [290, 500], [330, 560]], 110); await app.shot("zigzag"); const z = (await game(app)).strokes; check(z.length === 1, "no line"); check(z[0].box[1] > 470 && z[0].box[2] - z[0].box[0] > 215, "not the zigzag that was drawn: " + z[0].box);
  await app.page.click("[data-t=rub]"); await app.show("point", 210, 440); await app.wait(150); await app.glide(210, 515, 400); await app.show("open", 210, 640); await app.wait(400); await app.shot("rubbed"); const left = (await game(app)).strokes; check(left.length === 2, `rubbing out the middle should leave two pieces, not ${left.length}`);
  await app.show("open", 120, 600); await app.wait(150); for (const x of [320, 100, 320, 100, 320]) await app.glide(x, 600, 170); await app.wait(300); await app.shot("waved"); check((await game(app)).strokes.length === 0, "waving did not clear it");
});

const ripe = (app, nth = 0) => app.page.waitForFunction((n) => { const d = window.shahzad.game.debug(); return d.come === 0 && d.tree.filter((m) => m[2] === 1).length > n; }, nth, { timeout: 15000 }).then(async () => (await game(app)).tree.filter((m) => m[2] === 1)[nth]);
test("kaise: the first times a hand shows how a game goes, the game waits, a hand that is seen long enough starts it, the button brings it back", null, async (app) => {
  const G = () => window.shahzad.guide.debug(), p = app.page; await p.addInitScript(`window.__kaise = true; (${handDriver})(${JSON.stringify(POSES)}, ${JSON.stringify(ANCHOR)})`); await p.goto(app.base + "?u=1"); await app.wait(300); await p.evaluate(() => document.querySelector('[data-go="aam"]').click());
  await app.until(() => window.shahzad.guide.on, null, "nothing is shown", 30000); await app.wait(1200); check(await p.evaluate(() => localStorage.getItem("shahzad.knows.take") === "1"), "the game shows it once more by itself"); await app.shot("how"); let d = await p.evaluate(G); check(d.lines.length === 2 && d.things === 2 && d.k === 0, "no lines or no things: " + JSON.stringify(d)); const t0 = await p.evaluate(() => window.shahzad.game.debug().lv.seconds); await app.wait(1500);
  check((await p.evaluate(() => window.shahzad.game.debug().lv.seconds)) === t0, "the game's clock runs behind it"); await app.show("open", 206, 480); await app.until(() => !window.shahzad.guide.on, null, "a hand doesn't start the game", 9000); await app.until(() => window.shahzad.game.debug().lv.ready, null, "the game doesn't go on", 9000); check(await p.evaluate(() => document.getElementById("kaise").hidden && !document.getElementById("how").hidden), "it is still in the way");
  await p.evaluate(() => document.getElementById("how").click()); await app.until(() => window.shahzad.guide.on, null, "the button doesn't bring it back", 5000); await p.evaluate(() => document.querySelector("#kaise button").click()); await app.wait(200); check(!(await p.evaluate(G)).on, "a touch doesn't start the game");
  const go = async (id) => { await p.evaluate(() => document.getElementById("back").click()); await app.wait(300); await p.evaluate((i) => document.querySelector(`[data-go="${i}"]`).click(), id); await p.waitForFunction(() => !document.getElementById("bar").hidden && document.getElementById("cover").hidden, null, { timeout: 30000 }); await app.wait(200); return (await p.evaluate(G)).on; };
  await app.show(null); check(await go("aam"), "not shown a second time"); check(!(await go("aam")), "shown a third time"); check(await go("kb"), "the keyboard shows nothing"); await app.shot("keyboard"); await p.evaluate(() => document.getElementById("back").click()); await app.wait(300); check(await p.evaluate(() => !document.getElementById("home").hidden && !window.shahzad.guide.on && document.getElementById("stage").hidden), "home is not there");
});

test("aam: a mango is pulled off, put into the basket and counted", "aam", async (app) => {
  await ripe(app, 5); await app.wait(900); let m = await ripe(app, 2); await app.show("hover", m[0], m[1]); await app.wait(150); await app.show("pinch", m[0], m[1]); await app.wait(150); check((await game(app)).held === "stem", "pinching a mango does not take it");
  await app.glide(m[0], m[1] + 45, 250); await app.wait(200); await app.shot("stretched"); check((await game(app)).held === "stem", "it came off after a small pull"); await app.show("hover", m[0], m[1] + 45); await app.wait(300); check((await game(app)).tree.length === 6, "letting go early should leave it on the tree");
  await app.wait(700); m = await ripe(app, 2); await app.show("hover", m[0], m[1]); await app.wait(120); await app.show("pinch", m[0], m[1]); await app.glide(m[0], m[1] + 170, 450); await app.wait(80); await app.shot("off"); check((await game(app)).held === "loose", "a strong pull does not break the stem");
  const b = (await game(app)).basket; await app.glide(b[0] + 20, b[1] - 90, 500); await app.wait(250); await app.show("hover", b[0] + 20, b[1] - 90); await app.until(() => window.shahzad.game.debug().count === 1, null, "it did not fall into the basket"); await app.wait(250); await app.shot("counted");
});
test("aam: thrown from far, picked up from the floor", "aam", async (app) => {
  await ripe(app, 5); await app.wait(700); let m = await ripe(app, 1); const b = (await game(app)).basket;
  await app.show("hover", m[0], m[1]); await app.wait(120); await app.show("pinch", m[0], m[1]); await app.glide(60, 560, 420); await app.wait(150); check((await game(app)).held === "loose", "not in the hand"); await app.glide(85, 490, 130); await app.show("hover", 86, 487); await app.wait(160); await app.shot("flying"); await app.until(() => window.shahzad.game.debug().count === 1, null, "a throw towards the basket missed it");
  m = await ripe(app, 4); await app.glide(m[0], m[1], 500); await app.wait(120); await app.show("pinch", m[0], m[1]); await app.glide(372, 620, 420); await app.wait(250); await app.show("hover", 372, 620); await app.wait(900); let d = await game(app); await app.shot("floor"); check(d.loose.length === 1 && d.loose[0][1] > 780, "it is not lying on the floor: " + JSON.stringify(d.loose)); check(d.count === 1, "a miss was counted");
  const f = d.loose[0]; await app.show("hover", f[0], f[1]); await app.wait(150); await app.show("pinch", f[0], f[1]); await app.wait(120); check((await game(app)).held === "loose", "it can't be picked up from the floor"); await app.glide(b[0], b[1] - 80, 450); await app.wait(250); await app.show("hover", b[0], b[1] - 80); await app.until(() => window.shahzad.game.debug().count === 2, null, "the second one was not counted");
});
test("aam: shaking the branch, carrying the basket, a full basket", "aam", async (app) => {
  await ripe(app, 5); await app.show("hover", 210, 172); await app.wait(150); await app.show("pinch", 210, 172); await app.wait(100); check((await game(app)).shake, "the branch can't be held"); for (const y of [240, 165, 245, 165, 240]) await app.glide(210, y, 170); await app.shot("shaken"); await app.show("open", 210, 420); await app.wait(500); const d = await game(app); check(d.tree.length < 6, "nothing fell from the tree");
  await app.show("hover", d.basket[0], d.basket[1] + 60); await app.wait(150); await app.show("pinch", d.basket[0], d.basket[1] + 60); await app.glide(120, 560, 400); await app.wait(200); await app.shot("carried"); let b = (await game(app)).basket; check(b[5] && b[0] < 150 && b[1] < 600, "the basket is not in the hand: " + b); await app.show("open", 120, 480); await app.wait(700); b = (await game(app)).basket; check(!b[5] && b[1] > 740, "the basket did not come down");
  await level(app, 9); await app.wait(900); await app.page.evaluate(() => window.shahzad.game.test.fill(10)); await app.wait(900); await app.shot("full"); check((await game(app)).basket[4] === "full", "ten do not fill it"); await app.until(() => { const q = window.shahzad.game.debug().basket; return q[4] === "stay" && q[3] === 0; }, null, "no empty basket came"); await app.shot("empty again");
});

test("aam: five mangoes quickly one after the other bring a storm, the basket follows the hand and the time waits", "aam", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv?.ready, null, "the tree did not load"); await app.page.evaluate(() => localStorage.setItem("shahzad.knows.take", "1")); await level(app, 6); await app.show("open", 206, 700); await app.wait(400); for (let i = 0; i < 5; i++) { await thrown(app, "t.fill(1)"); await app.wait(250); }
  await app.until(() => window.shahzad.game.debug().storm > 0, null, "no storm comes", 9000); const a = (await far(app)).seconds, n = (await far(app)).goals[0]; await app.glide(330, 700, 300); await app.until(() => window.shahzad.game.debug().basket[0] > 270, null, "the basket does not follow", 6000); await app.shot("storm"); check((await far(app)).seconds >= a - 0.4, "the time runs in the storm"); await app.until(() => window.shahzad.game.debug().storm === 0, null, "the storm never ends", 20000); check((await far(app)).goals[0] <= n, "mangoes came back"); await app.shot("after");
});
test("aam: green ones jump out again, a golden one counts three, they fall by themselves and the basket follows the hand", "aam", async (app) => {
  await ripe(app, 5); await app.page.evaluate(() => localStorage.setItem("shahzad.knows.take", "1")); await level(app, 3); await app.show("open", 30, 600); await app.wait(300); const put = (what) => G2(app, `const m = t.all.find((q) => q.state === "tree" && q.grow >= 1); m.sour = ${what === "sour"}; m.gold = ${what === "gold"}; if (m.sour) m.ripe = 0; else m.ripe = 1; t.drop(m)`);
  let was = await far(app); await put("sour"); await app.wait(500); await app.shot("green"); let d = await game(app); check(d.count === 0 && d.lv.goals[0] === was.goals[0] && d.basket[3] === 0, "a green one stays in the basket: " + JSON.stringify(d)); await put("gold"); await app.until((q) => window.shahzad.game.debug().lv.goals[0] === q - 3, was.goals[0], "the golden one does not count three", 5000); await app.shot("golden");
  await level(app, 5); await app.show("open", 80, 700); await app.until(() => { const b = window.shahzad.game.debug().basket; return b[4] === "stay" && b[0] < 130; }, null, "the basket does not follow the hand", 5000); await app.glide(330, 700, 500); await app.wait(400); check((await game(app)).basket[0] > 280, "the basket does not follow the hand to the other side"); await app.until(() => window.shahzad.game.debug().falls > 1, null, "nothing falls", 9000); await app.shot("falls");
});

const G2 = (app, code) => app.page.evaluate(`(() => { const G = window.shahzad.game, t = G.test; ${code} })()`), far = async (app) => (await game(app)).lv, level = (app, n, code = "") => G2(app, `t.lv.test.put(${n}, Array(${n - 1}).fill(3)); ${code} t.lv.test.now()`);
const middle = (app, q) => app.page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
test("levels: the time waits for a hand, a level is won with stars, the next one begins by itself, and it is kept", "phal", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv.state === "play", null, "no level began"); await app.shot("begins"); check(await app.page.evaluate(() => document.querySelector(".lv-badge b").textContent) === "1", "the number of the level is missing"); await app.until(() => window.shahzad.game.debug().lv.ready, null, "the big number does not go");
  const a = (await far(app)).seconds; await app.wait(900); check((await far(app)).seconds === a, "the time runs without a hand"); await app.show("open", 60, 700); await G2(app, "t.quiet()"); await app.wait(900); check((await far(app)).seconds < a, "the time does not run");
  await G2(app, "t.all()"); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "all of it is there, but it is not won", 5000); await app.shot("won"); await app.until(() => document.querySelectorAll(".lv-page.won .lv-stars s.on").length === 3, null, "three stars do not come", 6000); await app.wait(500); await app.shot("stars");
  check(await app.page.evaluate(() => localStorage.getItem("shahzad.lv.phal")) === '{"at":2,"stars":[3]}', "it is not kept"); await app.until(() => { const d = window.shahzad.game.debug().lv; return d.n === 2 && d.state === "play" && !d.page; }, null, "the next level does not begin by itself", 9000); await app.shot("next");
  await app.page.click("#back"); await app.until(() => document.querySelector('[data-go="phal"] .lv-far b')?.textContent === "2", null, "the home screen does not show the level", 4000); await app.page.evaluate(() => document.querySelector('[data-go="phal"]').scrollIntoView({ block: "center" })); await app.wait(400); await app.shot("home");
});
test("levels: a lost one is tried again with a finger in the air, the map opens in the middle and brings any level that is free", "phal", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the fruit did not load"); await level(app, 7, "t.quiet();"); await app.show("open", 60, 700); const long = (await far(app)).seconds; await G2(app, "t.lv.test.seconds(0.3)"); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "the time is over, but it is not lost", 6000); await app.wait(700); await app.shot("lost");
  await app.show("point", ...(await middle(app, ".lv-page .again"))); await app.until(() => { const d = window.shahzad.game.debug().lv; return d.state === "play" && !d.page; }, null, "the finger does not press the button", 4000); let d = await far(app); check(d.n === 7 && d.fails === 1 && d.seconds > long, "it is not the same level with a little more time: " + JSON.stringify([d, long]));
  await app.show("open", 60, 700); await app.until(() => window.shahzad.game.debug().lv.ready, null, "it does not begin"); await app.page.click(".lv-badge"); await app.wait(500); await app.shot("map"); d = await game(app); check(d.lv.page === "map" && await app.page.evaluate(() => document.querySelectorAll(".lv-cell:not(.shut)").length) === 7, "the map is wrong: " + JSON.stringify(d.lv)); const t = d.lv.seconds; await app.wait(600); check((await far(app)).seconds === t, "the time runs behind the map");
  await app.show("point", ...(await middle(app, ".lv-page .close"))); await app.until(() => !window.shahzad.game.debug().lv.page, null, "the map does not close", 4000); d = await far(app); check(d.n === 7 && d.state === "play", "the level is lost after the map"); await app.show(null); await app.page.click(".lv-badge"); await app.wait(200); await app.page.click(".lv-cell:nth-child(3)"); await app.wait(200); d = await far(app); check(d.n === 3 && !d.page, "the map does not bring the level: " + JSON.stringify(d));
});
const knife = async (app) => { await app.until(() => window.shahzad.game.debug().ready, null, "the fruit did not load"); await G2(app, "t.quiet(); t.still()"); };
test("phal: a fast hand cuts, a slow one doesn't, what was ordered counts, the juice runs into the glass", "phal", async (app) => {
  await knife(app); await G2(app, "t.put('tarbooz', 210, 330)"); await app.wait(200); await app.shot("whole");
  await app.show("point", 60, 420); await app.wait(200); await app.glide(200, 340, 2600); let d = await game(app); check(d.cuts === 0 && d.fruit.length === 1, "a slow finger cut it"); await app.glide(60, 420, 900);
  await app.wait(200); await app.glide(390, 210, 300); d = await game(app); check(d.cuts === 1 && d.halves === 2 && !d.fruit.length, "the swing did not cut it: " + JSON.stringify(d)); await app.shot("cut");
  await app.until(() => window.shahzad.game.debug().lv.goals[0] === 4, null, "the watermelon does not count"); await app.until(() => window.shahzad.game.debug().juice > 0.1, null, "no juice in the glass"); await app.wait(400); await app.shot("juice");
  await G2(app, "t.put('santra', 210, 330)"); await app.wait(150); await app.show("point", 390, 420); await app.wait(150); await app.glide(40, 240, 300); await app.wait(900); d = await game(app); check(d.cuts === 2 && d.lv.goals[0] === 4, "an orange counts as a watermelon: " + JSON.stringify(d));
});
test("phal: three with one swing, a chilli costs time", "phal", async (app) => {
  await knife(app); await G2(app, "t.put('santra', 90, 330); t.put('kela', 210, 300); t.put('anar', 330, 330)"); await app.show("open", 20, 420); await app.wait(150); await app.glide(400, 400, 330);
  let d = await game(app); check(d.cuts === 3 && d.halves === 6, "not all three were cut: " + JSON.stringify(d)); await app.shot("three");
  await app.wait(700); const was = (await far(app)).seconds; await G2(app, "t.put('mirchi', 210, 330)"); await app.wait(100); await app.glide(20, 420, 300); await app.wait(120); await app.shot("chilli"); d = await game(app); check(d.cuts === 4 && d.lv.seconds < was - 3, `the chilli took nothing: ${was} then ${d.lv.seconds}`);
});
test("phal: the first one waits for the hand, the level is won and the glass is drunk", "phal", async (app) => {
  await app.until(() => window.shahzad.game.debug().hover, null, "the first fruit does not wait in the air", 15000); await app.wait(900); await app.shot("shown"); const f = (await game(app)).fruit[0]; check(f[0] === "tarbooz" && f[2] > 150 && f[2] < 600, "it waits in a bad place: " + f);
  await app.wait(1500); check((await game(app)).hover, "it did not keep waiting"); await app.show("point", 30, f[2] + 90); await app.wait(150); await app.glide(400, f[2] - 90, 300); check((await game(app)).cuts === 1, "it can't be cut"); await app.show("open", 40, 700);
  await app.until(() => window.shahzad.game.debug().made > 2, null, "no more fruit comes"); await G2(app, "t.all()"); await app.until(() => window.shahzad.game.debug().mode === "drink", null, "the full glass is not drunk"); await app.wait(500); await app.shot("drunk"); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars", 6000);
});
test("phal: a giant one takes many cuts and falls apart, in the rain everything counts", "phal", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the fruit did not load"); await level(app, 5); await app.show("point", 30, 420); await app.until(() => { const g = window.shahzad.game.debug().giant; return g && g[1] > 150 && g[1] < 600; }, null, "nothing big comes"); await app.wait(700); await app.shot("giant"); for (let k = 0; k < 6; k++) await app.glide(k % 2 ? 30 : 385, 330 + (k % 3) * 60, 170); await app.wait(700); let d = await game(app); check(d.lv.goals[0] < 12 && d.giant, "the cuts do not count: " + JSON.stringify(d)); await app.shot("half");
  for (let k = 0; k < 30 && (await game(app)).giant; k++) await app.glide(k % 2 ? 385 : 30, 330 + (k % 3) * 60, 170); await app.wait(150); await app.shot("bursts"); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "it is cut up, but not won", 5000);
  await level(app, 8); await app.show("open", 206, 800); await app.until(() => window.shahzad.game.debug().fruit.length > 3, null, "it does not rain", 9000); await app.shot("rain"); const was = (await far(app)).goals[0]; for (let k = 0; k < 24 && (await far(app)).goals[0] > was - 3; k++) await app.glide(k % 2 ? 30 : 385, 300 + (k % 3) * 90, 200); check((await far(app)).goals[0] <= was - 3, "what is cut in the rain does not count");
});

const thrown = (app, code) => app.page.evaluate(`(() => { const G = window.shahzad.game, t = G.test; ${code} })()`);
test("ball: the balloon waits, a touch sends it up and counts, a fall costs a chance", "ball", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the balls did not load"); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.ready && d.balls[0]?.[2] > 200; }, null, "no balloon comes"); await app.wait(900); let d = await game(app); check(d.waiting && d.balls.length === 1 && d.balls[0][0] === "gubbara" && d.lv.lives === 3, "no balloon is waiting: " + JSON.stringify(d)); await app.shot("shown");
  const y = d.balls[0][2]; check(y > 200 && y < 560, "it waits in a bad place: " + y); await app.show("open", 206, 760); await app.wait(200); await app.glide(206, y + 60, 260); await app.wait(60); d = await game(app); check(d.count === 1 && !d.waiting && d.lv.value === 1, "the touch did not count: " + JSON.stringify(d)); await app.glide(10, 800, 250);
  await app.until((q) => window.shahzad.game.debug().balls[0][2] < q - 60, y, "it did not fly up"); await app.shot("up"); await app.until(() => window.shahzad.game.debug().balls[0][5], null, "it never came down", 15000); await app.wait(80); d = await game(app); check(d.count === 1 && d.lv.lives === 2, "the fall costs no chance, or all that was counted: " + JSON.stringify(d)); await app.shot("fell"); await app.until(() => !window.shahzad.game.debug().balls[0][5], null, "it did not hop up again", 8000);
});
test("ball: the last touch bursts the balloon, the next level brings another ball", "ball", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv.ready, null, "the balls did not load"); await app.show("open", 206, 800); await app.wait(200); await thrown(app, "t.lv.add(11); t.put(206, 430)"); await app.wait(120); await app.shot("big"); await app.glide(206, 500, 200); await app.wait(60); await app.shot("burst"); let d = await game(app); check(d.lv.state === "won" && d.lv.stars === 3 && !d.balls.length, "the last touch does not win: " + JSON.stringify(d)); await app.glide(40, 800, 160);
  await app.until(() => { const e = window.shahzad.game.debug(); return e.lv.n === 2 && e.lv.ready && e.balls[0]?.[2] > 200; }, null, "the next level does not come", 14000); await app.shot("next"); d = await game(app); check(d.balls[0][0] === "beach" && d.lv.lives === 3 && d.count === 0, "the next level is wrong: " + JSON.stringify(d));
});
test("ball: three at once, a gold star counts three, the third fall ends it with the stars that are there", "ball", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv.ready, null, "the balls did not load"); await level(app, 9); await app.show("open", 206, 800); await app.wait(500); await thrown(app, "t.put(206, 560)"); await app.glide(206, 640, 180); await app.until(() => window.shahzad.game.debug().count > 0, null, "the touch did not count"); await app.glide(20, 880, 200); await app.until(() => window.shahzad.game.debug().balls.length === 3, null, "the other balls do not come", 9000); await app.wait(400); await app.shot("three");
  await app.show(null); await level(app, 4); await app.show("open", 30, 880); await app.wait(700); const a = (await far(app)).value; await thrown(app, "t.put(206, 300, 0, -300); t.gem(206, 240)"); await app.until((q) => window.shahzad.game.debug().lv.value === q + 3, a, "the star does not count three", 5000); await app.shot("star"); await thrown(app, "t.lv.add(5)");
  for (let k = 2; k >= 0; k--) { await thrown(app, "t.put(330, 780)"); await app.until((q) => window.shahzad.game.debug().lv.lives === q, k, "the fall does not count", 9000); await app.wait(150); } await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "one star is there, but it is not won", 8000); await app.wait(900); await app.shot("one star"); check((await far(app)).stars === 1, "not one star: " + JSON.stringify(await far(app)));
});
test("ball: money boxes hang from the ceiling, the ball breaks them, some need two hits, coins rain", "ball", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv.ready, null, "the balls did not load"); await level(app, 5); await app.show("open", 30, 880); await app.until(() => window.shahzad.game.debug().pots.length > 0, null, "no money box comes", 20000); await app.wait(900); await app.shot("boxes"); const hit = "const p = t.pots[0]; p.hp = HP; t.put(p.x, p.y + 130, 0, -900)";
  await thrown(app, hit.replace("HP", 2)); await app.until(() => { const d = window.shahzad.game.debug(); return d.pots[0][2] === 1 && d.lv.value === 0; }, null, "the first hit does not only crack it", 6000); await app.shot("cracked"); await thrown(app, hit.replace("HP", 1)); await app.until(() => window.shahzad.game.debug().lv.value === 1, null, "the broken box does not count", 6000); await app.shot("coins");
  await thrown(app, "t.lv.add(6)"); await app.until(() => window.shahzad.game.debug().pots.length > 0, null, "no other box", 9000); await app.wait(700); await thrown(app, hit.replace("HP", 1)); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "the last box does not win", 6000); await app.show(null); await level(app, 6); await app.wait(1500); check(!(await game(app)).pots.length, "boxes in a level without them");
});
test("gubbare: without a hand it shows what to do, that doesn't count, and the balloon asked for is among them", "gubbare", async (app) => {
  await app.until(() => { const d = window.shahzad.game.debug(); return d.ready && d.lv.ready && d.all.filter((o) => o.right).length && d.all.length > 4; }, null, "no balloons came"); await app.shot("rising"); await app.until(() => window.shahzad.game.debug().demo, null, "the drawn hand did not come"); const n = (await game(app)).all.length;
  await app.until(() => window.shahzad.game.debug().sign.y > 60, null, "the sign did not come down"); await app.wait(900); await app.shot("shown"); const d = await game(app); check(d.letter === "A" && d.lamps === 0 && d.won === 0 && d.phase === "play" && d.lv.bar === 1, "the drawn hand counted: " + JSON.stringify(d)); check(n > 4, "too few balloons: " + n);
});
test("gubbare: the right balloon counts, a wrong one costs time, one that is only passed or a resting hand costs nothing", "gubbare", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await level(app, 1); await app.show("point", 206, 860); await app.wait(300); await thrown(app, "t.place([[0.25, 0.45, 1], [0.75, 0.45, 0], [0.5, 0.66, 1]])"); await app.wait(80); await app.shot("placed");
  await app.show("point", 103, 640); await app.glide(103, 420, 220); await app.until(() => window.shahzad.game.debug().lamps === 1, null, "the right one did not count", 4000); let d = await game(app); check(d.won === 1 && d.wrongs === 0 && d.all.length === 2, "wrong count: " + JSON.stringify(d)); await app.shot("lamp");
  await app.show(null); await app.wait(500); await app.show("point", 330, 640); const a = (await far(app)).seconds; await app.glide(320, 420, 220); await app.until(() => window.shahzad.game.debug().wrongs === 1, null, "the wrong one did nothing", 3000); await app.shot("whizz"); d = await game(app); check(d.lamps === 1 && d.phase === "play" && d.lv.seconds < a - 2.5, "the wrong one did something else: " + a + " " + JSON.stringify(d)); await app.until(() => window.shahzad.game.debug().all.length === 1, null, "the wrong one did not fly away", 4000);
  await app.show(null); await app.wait(500); await app.show("open", 130, 660); await app.wait(60); await app.shot("rest"); await app.wait(900); d = await game(app); check(d.all.length === 1 && d.won === 1, "a resting hand burst it: " + JSON.stringify(d));
});
test("gubbare: all lamps on, the picture comes by with stars, then the next letter by itself; the places from before there were levels are kept", "gubbare", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await level(app, 1); await app.show("open", 206, 880); await app.wait(300);
  await thrown(app, "t.place([[0.2, 0.36, 1], [0.5, 0.36, 1], [0.8, 0.36, 1], [0.3, 0.6, 1], [0.7, 0.6, 1]])"); for (const [x, y] of [[82, 330], [206, 330], [330, 330], [123, 550], [289, 550]]) { await app.show("point", x, y + 190); await app.glide(x, y, 170); await app.wait(60); } await app.show("open", 206, 880);
  await app.until(() => window.shahzad.game.debug().phase === "party", null, "five right ones did not win", 5000); await app.wait(2400); await app.shot("apple"); let d = await game(app); check(d.all.filter((o) => o.free).length === 3, "the thing did not come: " + JSON.stringify(d)); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars", 5000); await app.wait(1300); await app.shot("stars"); await app.until(() => { const d = window.shahzad.game.debug(); return d.letter === "B" && d.phase === "play" && d.lv.n === 2 && d.lv.ready; }, null, "the next letter did not come", 12000); await app.wait(700); await app.shot("next");
  await app.page.evaluate(() => { localStorage.removeItem("shahzad.lv.gubbare"); localStorage.setItem("shahzad.gubbare", JSON.stringify({ name: "abc", places: { abc: 7 }, knows: true })); }); await app.page.reload(); await app.page.evaluate(() => document.querySelector("[data-go=gubbare]").click()); await app.until(() => window.shahzad.game?.debug().ready, null, "it did not open again", 20000); d = await game(app); check(d.letter === "H" && d.lv.n === 9, "it does not go on at H: " + JSON.stringify(d));
});
test("gubbare: several letters in one level, the shower, whole words, sums, and time that runs out", "gubbare", async (app) => {
  const hits = async (n) => { for (let i = 0; i < n; i++) { await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.ready && !d.turning && d.phase === "play"; }, null, "the sign does not change", 8000); const a = (await game(app)).step; await thrown(app, "t.place([[0.5, 0.5, 1]]); t.hit()"); await app.until((a) => window.shahzad.game.debug().step > a, a, "the right one did not count", 3000); } };
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("open", 206, 860); await level(app, 5); const a = (await game(app)).letter; await hits(1); await app.until((a) => window.shahzad.game.debug().sign.i === 1 && window.shahzad.game.debug().letter !== a, a, "the sign does not change"); await app.wait(300); await app.shot("mixed");
  await level(app, 33); await app.wait(400); const w = await thrown(app, "return t.job.signs[0].word.g"); await hits(w.length - 1); await app.wait(900); await app.shot("word"); await hits(1); await app.wait(1500); await app.shot("thing"); await app.until(() => window.shahzad.game.debug().sign.i === 1 && !window.shahzad.game.debug().turning, null, "the next word does not come", 6000);
  await level(app, 10); await app.wait(1500); await app.shot("shower"); let d = await game(app); check(!d.sign && d.lv.goals[0] === 24 && d.all.every((o) => o.right), "not a shower: " + JSON.stringify(d)); await thrown(app, "t.gold(); t.lv.test.seconds(15)"); await app.until(() => window.shahzad.game.debug().all.some((o) => o.gold && o.y < 700), null, "no golden balloon", 6000); await app.shot("gold"); const s = (await far(app)).seconds; await thrown(app, "t.place([[0.5, 0.5, '*']])"); await app.show("point", 206, 640); await app.glide(206, 450, 200); await app.until((s) => window.shahzad.game.debug().lv.seconds > s + 1.5, s, "it gives no time", 3000);
  await thrown(app, "t.choose('ginti')"); await level(app, 27); await app.wait(900); await app.shot("sum"); d = await game(app); const q = await thrown(app, "return t.job.signs[0].keys[0].join('')"); check(String(Function(`return ${q}`)()) === d.letter, `${q} is not ${d.letter}`); await thrown(app, "t.lv.test.seconds(0.8)"); await app.show("open", 206, 860); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "it is not lost", 6000); await app.wait(700); await app.shot("lost");
});
test("gubbare: the buttons change to Hindi letters and numbers, a number brings as many balloons, each has its own levels", "gubbare", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("open", 206, 700); await app.wait(200); const at = (n) => app.page.evaluate((i) => { const r = document.querySelectorAll(".sets .round")[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, n);
  await app.show("point", ...(await at(1))); await app.until(() => window.shahzad.game.debug().set === "hindi", null, "the finger did not press the button", 4000); await app.show("open", 40, 860); await app.until(() => window.shahzad.game.debug().all.filter((o) => !o.free).length > 4, null, "no Hindi balloons"); await app.wait(700); await app.shot("hindi"); let d = await game(app); check(d.letter === "अ", "not the first Hindi letter: " + JSON.stringify(d));
  await app.show(null); await app.page.click(".sets .round:nth-child(3)"); await level(app, 8); await app.wait(300); d = await game(app); check(d.letter === "7" && d.set === "ginti", "not the number seven: " + JSON.stringify(d)); await thrown(app, "t.win()"); await app.until(() => window.shahzad.game.debug().all.filter((o) => o.free && o.y < 760).length === 7, null, "seven balloons did not come", 9000); await app.wait(500); await app.shot("seven");
  const p = await app.page.evaluate(() => [localStorage.getItem("shahzad.lv.gubbare.ginti"), localStorage.getItem("shahzad.lv.gubbare")]); check(JSON.parse(p[0]).at === 9 && (!p[1] || JSON.parse(p[1]).at === 1), "the levels are not kept apart: " + p);
});
const spots = (app) => app.page.evaluate(() => [...document.querySelectorAll(".sets .round")].map((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
test("mehndi: without a hand it shows one; on a hand the design grows, dries, falls off and leaves its colour, which stays", "mehndi", async (app) => {
  await app.until(() => window.shahzad.game.debug().demo, null, "the drawn hand did not come"); await app.wait(900); await app.shot("shown"); await app.show("open", 206, 640); await app.until(() => { const d = window.shahzad.game.debug(); return d.on && d.state?.drawn > 0.35; }, null, "the design does not grow"); let d = await game(app); check(!d.demo && d.state.dry === 0, "it goes on showing: " + JSON.stringify(d.state)); await app.shot("grows");
  await thrown(app, "t.set({ t: 7.9 })"); await app.until(() => { const s = window.shahzad.game.debug().state; return s.gone > 0.35 && s.gone < 1; }, null, "the dry henna does not fall"); await app.shot("falls"); await app.until(() => { const s = window.shahzad.game.debug().state; return s.gone === 1 && s.deep > 0.4; }, null, "it did not all fall off"); await app.shot("stays");
  await app.show(null); await app.wait(700); d = await game(app); check(!d.on, "the hand is gone but not for the game"); await app.show("open", 180, 560); await app.until(() => window.shahzad.game.debug().on, null, "the hand did not come back"); d = await game(app); check(d.state.gone === 1 && d.state.drawn > 1, "the design was lost: " + JSON.stringify(d.state));
});
test("mehndi: a pointing finger brings the next design, the dot gold and white; an open hand presses nothing; it is kept", "mehndi", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); const at = await spots(app); await app.show("open", 206, 640); await app.wait(300); await app.glide(...at[0], 300); await app.wait(1100); let d = await game(app); check(d.at === 0, "an open hand pressed the button"); await app.show(null); await app.wait(500);
  await app.show("point", ...at[0]); await app.until(() => window.shahzad.game.debug().at === 1, null, "the finger did not press the button", 4000); await app.show(null); await app.wait(500); await app.show("open", 206, 640); await app.page.click(".sets .drop"); await thrown(app, "t.set({ t: 20 })"); await app.wait(400); await app.shot("gold"); d = await game(app); check(d.paint === 1, "no gold: " + d.paint);
  await app.page.click(".sets .drop"); await thrown(app, "t.set({ t: 20 })"); await app.wait(400); await app.shot("white"); await app.page.click("#back"); await app.page.evaluate(() => document.querySelector("[data-go=mehndi]").click()); await app.until(() => window.shahzad.game?.debug().ready, null, "it did not open again"); d = await game(app); check(d.at === 1, "the design is not kept: " + d.at);
});
test("chudi: they slide on over the hand and lie on each other in their order, the next set takes their place", "chudi", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("open", 206, 520); await app.wait(700); await app.shot("coming"); await app.until(() => { const b = window.shahzad.game.debug().bangles; return b.n > 6 && b.on === b.n; }, null, "they did not all arrive"); await app.wait(900); await app.shot("on");
  let d = (await game(app)).bangles; check(d.p.every((v, i) => !i || v < d.p[i - 1]) && d.p[0] <= d.floor && Math.min(...d.p) > -8, "they lie wrong: " + JSON.stringify(d)); await app.glide(110, 480, 90); await app.glide(300, 480, 110); await app.glide(120, 470, 110); await app.glide(290, 520, 110); await app.shot("shaken"); await app.wait(900); d = (await game(app)).bangles; check(d.p.every((v, i) => !i || v < d.p[i - 1]), "one passed another: " + JSON.stringify(d));
  await app.page.click(".sets .round:nth-child(3)"); await app.wait(350); await app.shot("changing"); await app.until(() => { const d = window.shahzad.game.debug(); return d.set === 1 && d.bangles.n === d.wearing && d.bangles.on === 12; }, null, "the next set did not come", 8000); await app.wait(600); await app.shot("next");
  await app.page.click("#back"); await app.page.evaluate(() => document.querySelector("[data-go=aam]").click()); await app.until(() => window.shahzad.game?.debug().ready !== false && window.shahzad.stage.pic !== null, null, "the next game did not open"); await app.wait(900); await app.shot("after");
});
test("nail: without a hand it shows the back of one; on a hand they are painted, seen from both sides, a new look goes over the old one", "nail", async (app) => {
  await app.until(() => window.shahzad.game.debug().demo, null, "the drawn hand did not come"); await app.wait(1300); await app.shot("shown"); let d = await game(app); check(d.nails.id === "n_1" && d.at === -1 && d.set === -1, "it starts with something else: " + JSON.stringify([d.nails, d.at, d.set]));
  await app.show("open", 206, 600); await app.until(() => window.shahzad.game.debug().on, null, "the hand is not seen"); await app.wait(900); await app.shot("painted"); d = await game(app); check(!d.demo && d.nails.tips.slice(0, 4).every(([r]) => Math.abs(r) < 25), "the nails don't look at the viewer: " + JSON.stringify(d.nails));
  for (const i of [2, 4, 8, 9]) { await thrown(app, "t.nails(" + i + ")"); await app.until((id) => window.shahzad.game.debug().nails.id === id, "n_" + (i + 1), "the look did not change"); if (i === 4) { await app.wait(350); await app.shot("over"); } await app.until(() => window.shahzad.game.debug().nails.n === 1, null, "the old look stays", 6000); await app.shot("look" + (i + 1)); }
  await app.show(null); await app.wait(400); await app.page.evaluate(() => { window.__hand.side = "Left"; }); await app.show("open", 206, 600); await app.wait(700); await app.shot("inside"); d = await game(app); check(d.nails.tips.slice(0, 4).every(([r]) => Math.abs(r) > 155), "seen from the inside they should look away: " + JSON.stringify(d.nails));
});
test("nail: only a pointing finger brings the next look, it is kept, and henna and bangles go with it", "nail", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); const at = await spots(app), b = at[at.length - 3]; await app.show("open", 206, 640); await app.wait(300); await app.glide(...b, 300); await app.wait(1100); let d = await game(app); check(d.nails.id === "n_1", "an open hand pressed the button"); await app.show(null); await app.wait(500);
  await app.show("point", ...b); await app.until(() => window.shahzad.game.debug().nails.id === "n_2", null, "the finger did not press the button", 4000); await app.show(null); await app.wait(500); await app.show("open", 206, 560); await app.page.click(".sets .round:nth-child(1)"); await app.until(() => window.shahzad.game.debug().at === 0, null, "no henna"); await thrown(app, "t.set({ t: 20 })"); await app.page.click(".sets .round:nth-child(3)"); await app.until(() => { const d = window.shahzad.game.debug(); return d.bangles.n && d.bangles.on === d.bangles.n; }, null, "no bangles", 8000); await app.wait(300); await app.shot("all");
  await app.page.click("#back"); await app.page.evaluate(() => document.querySelector("[data-go=nail]").click()); await app.until(() => window.shahzad.game?.debug().ready, null, "it did not open again"); d = await game(app); check(d.nails.id === "n_2", "the look is not kept: " + d.nails.id);
});
test("anguthi: without a hand it shows one; the rings slide on over the fingertips and sit on the lowest bones; the next set takes their place; a fist hides them", "anguthi", async (app) => {
  await app.until(() => window.shahzad.game.debug().demo, null, "the drawn hand did not come"); await app.wait(1300); await app.shot("shown"); let d = await game(app); check(d.ring === 0 && d.at === -1 && d.set === -1 && d.nail === -1 && d.rings.n === 4, "it starts with something else: " + JSON.stringify(d.rings));
  const sit = () => app.page.evaluate(() => { const G = window.shahzad.game, P = G.test.fit.pts, B = [[5, 6], [9, 10], [13, 14], [17, 18], [2, 3]]; return G.debug().rings.places.filter(Boolean).map(([f, x, y, r]) => { const [a, b] = B[f].map((i) => P[i]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [f, +(((x - a[0]) * dx + (y - a[1]) * dy) / l / l).toFixed(2), +(((x - a[0]) * dy - (y - a[1]) * dx) / l / r).toFixed(2)]; }); });      // how far along the bone, how far beside it (in widths)
  await app.show("open", 206, 600); await app.until(() => window.shahzad.game.debug().on, null, "the hand is not seen"); const p0 = await app.page.evaluate(() => new Promise((done) => { const G = window.shahzad.game; G.test.ringTime(0.02); requestAnimationFrame(() => requestAnimationFrame(() => done(G.debug().rings.places.map((q) => q[4])))); })); check(p0.every((v) => v > 1.6), "they don't come from the fingertips: " + JSON.stringify(p0)); await thrown(app, "t.ringTime(0)"); await app.shot("coming"); let p;
  await app.wait(1100); await app.shot("on"); p = await sit(); check(p.length === 4 && p.every(([f, u, o]) => u > 0.45 && u < 1 && Math.abs(o) < 0.8), "they sit in the wrong place: " + JSON.stringify(p));
  for (let i = 1; i < 7; i++) { await app.page.click('.sets [aria-label="Anguthi"]'); await app.until((n) => { const d = window.shahzad.game.debug(); return d.rings.set === n && d.rings.all === d.rings.n; }, i, "the old rings stay on", 6000); await thrown(app, "t.ringTime(3)"); await app.wait(250); await app.shot("set" + (i + 1)); p = await sit(); check(p.length >= 3 && p.every(([f, u, o]) => u > 0.4 && u < 1.3 && Math.abs(o) < 0.9), "set " + (i + 1) + " sits in the wrong place: " + JSON.stringify(p)); }
  await app.show(null); await app.wait(400); await app.page.evaluate(() => { window.__hand.side = "Left"; }); await app.show("open", 206, 600); await app.wait(500); await app.shot("inside"); d = await game(app); check(d.rings.hidden.every((v) => v < 0.3), "an open hand from the inside hides them: " + JSON.stringify(d.rings.hidden)); await app.show("fist", 206, 600); await app.wait(700); await app.shot("fist"); d = await game(app); check(d.rings.hidden.slice(0, 4).every((v) => v > 0.7), "rings float over a fist: " + JSON.stringify(d.rings.hidden));
});
test("anguthi: the butterfly flies its round and comes back to the finger, the snake crawls; a pointing finger brings the next set, it is kept", "anguthi", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("open", 206, 600); await app.until(() => window.shahzad.game.debug().on, null, "the hand is not seen"); await thrown(app, "t.rings(2)"); await app.until(() => { const d = window.shahzad.game.debug(); return d.rings.set === 2 && d.rings.all === 4; }, null, "the butterfly did not come", 6000); await thrown(app, "t.ringTime(5)"); await app.wait(200); await thrown(app, "t.wake({ next: -1 })");
  await app.until(() => window.shahzad.game.debug().rings.fly > 0.35, null, "it does not fly"); await app.shot("flies"); await app.until(() => window.shahzad.game.debug().rings.fly === 0, null, "it does not come back", 9000); await app.shot("back");
  await thrown(app, "t.rings(4)"); await app.until(() => { const d = window.shahzad.game.debug(); return d.rings.set === 4 && d.rings.all === 4; }, null, "the snake did not come", 6000); await thrown(app, "t.ringTime(5)"); await app.wait(200); await thrown(app, "t.wake({ wait: -1 })"); await app.until(() => window.shahzad.game.debug().rings.way > 0.5, null, "it does not crawl"); await app.shot("crawls");
  const at = await spots(app), b = at[at.length - 2]; await app.glide(...b, 300); await app.wait(1100); let d = await game(app); check(d.ring === 4, "an open hand pressed the button"); await app.show(null); await app.wait(500); await app.show("point", ...b); await app.until(() => window.shahzad.game.debug().ring === 5, null, "the finger did not press the button", 4000); await app.show(null);
  await app.page.click("#back"); await app.page.evaluate(() => document.querySelector("[data-go=anguthi]").click()); await app.until(() => window.shahzad.game?.debug().ready, null, "it did not open again"); d = await game(app); check(d.ring === 5 && d.nail === -1, "the set is not kept: " + d.ring);
});
test("dulhan: henna, bangles, rings and nails come one after the other in colours that go together; every button still changes its own part", "dulhan", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); let d = await game(app); check(d.whole === 0 && d.wearing === 0 && d.nails.n === 0 && d.plan === 2, "it began without a hand: " + JSON.stringify([d.whole, d.wearing, d.nails, d.plan])); await app.show("open", 206, 520); await app.until(() => { const d = window.shahzad.game.debug(); return d.wearing && d.nails.n === 0; }, null, "the bangles don't come first"); await app.shot("begins");
  await app.until(() => { const d = window.shahzad.game.debug(); return !d.plan && d.nails.id === "n_1" && d.rings.n === 5 && d.state.drawn > 0.6; }, null, "not everything came", 20000); await app.wait(700); await app.shot("grows"); await thrown(app, "t.set({ t: 20 })"); await app.wait(300); await app.shot("whole"); await thrown(app, "t.glitter()"); await app.wait(330); await app.shot("glitter"); await app.until(() => window.shahzad.game.test.wave === 0, null, "it glitters for good", 5000);
  for (let i = 1; i < 5; i++) { await app.page.click('.sets [aria-label="Dulhan"]'); await app.until((n) => window.shahzad.game.debug().whole === n, i, "the next whole look did not come", 6000); await app.until(() => { const d = window.shahzad.game.debug(); return !d.plan && d.nails.n === 1 && d.rings.set === d.ring && d.rings.all === d.rings.n && d.bangles.on === d.wearing; }, null, "look " + (i + 1) + " is not complete", 20000); await thrown(app, "t.set({ t: 20 }); t.ringTime(3)"); await app.wait(300); await app.shot("look" + (i + 1)); }
  await app.page.click('.sets [aria-label="Dulhan"]'); await app.until(() => window.shahzad.game.debug().whole === 0, null, "it does not begin again", 6000); await app.page.click('.sets [aria-label="Nail"]'); await app.until(() => window.shahzad.game.debug().nails.id === "n_2", null, "the nails did not change"); d = await game(app); check(d.plan === 0 && d.wearing > 0 && d.nail === 1 && d.at === 1, "a button lost the rest: " + JSON.stringify([d.plan, d.wearing, d.nail, d.at])); await app.wait(900); await app.shot("changed");
  await app.page.click("#back"); await app.page.evaluate(() => document.querySelector("[data-go=chudi]").click()); await app.until(() => window.shahzad.game?.debug().ready, null, "the bangles did not open"); d = await game(app); check(d.set === 0 && d.at === -1 && d.nail === -1 && d.ring === -1, "something is still on: " + JSON.stringify([d.at, d.set, d.nail, d.ring]));
});
test("cricket: without a hand it shows how to play, nothing counts, and time waits for the hand", "cricket", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the ground did not load"); await app.until(() => { const d = window.shahzad.game.debug(); return d.pilot && d.ball && d.ball.hit != null; }, null, "nobody shows how it is played", 12000); await app.shot("shown"); let d = await game(app); check(d.ball.hit > 3 && d.total === 0 && d.over === "", "the show went wrong: " + JSON.stringify(d));
  await app.show("fist", 60, 420); await app.until(() => { const e = window.shahzad.game.debug(); return !e.pilot && e.ball && e.ball.z < 14; }, null, "no ball for the player", 9000); await thrown(app, "t.bowl({ x: 0, y: 0.5 })"); await app.wait(200); await app.show(null); await app.wait(700); const a = (await game(app)).ball; await app.wait(400); const b = (await game(app)).ball; check(a && b && Math.abs(a.z - b.z) < 0.1, "the ball did not wait for the hand: " + JSON.stringify([a, b]));
});
test("cricket: a swing sends the ball away and the runs count", "cricket", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv?.ready, null, "the ground did not load"); await app.show("fist", 345, 800); await app.wait(600); await app.shot("ready"); await thrown(app, "t.bowl({ x: 0, y: 0.5 })");
  await app.until(() => { const b = window.shahzad.game.debug().ball; return b && b.z < 3.2; }, null, "the ball did not come", 9000); await app.glide(100, 620, 200); await app.until(() => window.shahzad.game.debug().over.length > 0, null, "the ball never came through", 9000); await app.shot("hit"); let d = await game(app); check(d.total > 0 && d.lost === 0, "the swing did not hit: " + JSON.stringify(d));
  check(d.total === +d.over, "the runs do not add up: " + JSON.stringify(d)); await app.until((n) => window.shahzad.game.debug().lv.value === n, d.total, "the runs do not reach the bar", 5000); await level(app, 9); await app.wait(300); await thrown(app, "t.bowl({ x: 0, y: 0.5 })"); const six = await app.page.evaluate(() => window.shahzad.game.test.strike(-900, -1300)); check(six === 6, "a fast swing upwards is no six: " + six); await app.wait(600); await app.shot("six"); d = await game(app); check(d.total === 6, "six runs are missing: " + JSON.stringify(d));
  const low = await app.page.evaluate(() => { const t = window.shahzad.game.test; t.bowl({}); return [t.strike(-200, -60), (t.bowl({}), t.strike(-500, 900))]; }); check(low[0] < 3 && low[1] === 4, "a soft push or a stroke downwards goes too far: " + low);
});
test("cricket: after two big hits running the next ball burns and counts twice, then it is over", "cricket", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv?.ready, null, "the ground did not load"); await app.show("fist", 345, 800); await app.wait(300); await level(app, 9); await app.wait(300); const r = await app.page.evaluate(() => { const g = window.shahzad.game, t = g.test, l = []; for (let i = 0; i < 4; i++) { t.bowl(); l.push([g.debug().fire, t.strike(-900, -1300), g.debug().total]); } return l; }); check(r.map((q) => q[0]).join() === "false,false,true,false" && r[2][2] === 24 && r[3][2] === 30, "the burning ball is wrong: " + JSON.stringify(r)); await app.wait(500); await app.shot("fire");
});
test("cricket: a missed ball on the stumps is out, three of them or the last ball end the level", "cricket", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv?.ready, null, "the ground did not load"); await app.show("fist", 60, 420); await app.wait(500); await thrown(app, "t.score(0, 1); t.bowl({ x: 0, y: 0.35 })"); await app.until(() => window.shahzad.game.debug().lost === 2, null, "it is not out", 9000); await app.wait(150); await app.shot("out"); let d = await game(app); check(d.over.endsWith("W") && d.total === 0, "the board is wrong: " + JSON.stringify(d));
  await app.until(() => { const e = window.shahzad.game.debug(); return e.phase === "come" || e.lost > 2; }, null, "no next ball", 9000); await thrown(app, "t.bowl({ x: 0, y: 0.35 })"); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "three wickets do not end it", 12000); await app.wait(700); await app.shot("lost");
  await level(app, 2); await app.wait(400); check((await game(app)).lost === 0, "the wickets do not come back"); await thrown(app, "for (let i = 0; i < 6; i++) { t.bowl({ x: 0, y: 0.5 }); t.strike(...(i < 2 ? [-500, -500] : [-60, -20])); }"); d = await game(app); check(d.over.length === 6 && d.total >= 6, "six balls: " + JSON.stringify(d)); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "the last ball does not end it", 9000); await app.wait(900); await app.shot("won");
});
test("patang: without a hand it shows how a string is cut and the kite caught, and that doesn't count", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await app.until(() => { const d = window.shahzad.game.debug(); return d.pilot && d.falls.length; }, null, "nobody shows how to cut", 16000); await app.shot("shown"); let d = await game(app); check(d.lv.goals[0] === 8 && d.lv.seconds === 50, "the show counts: " + JSON.stringify(d.lv));
  await app.show("open", 206, 720); await app.until(() => { const e = window.shahzad.game.debug(); return !e.pilot && e.kite?.state === "fly"; }, null, "no kite for the player"); d = await game(app); const x = d.kite.x; check(d.kite.y < 420, "the kite does not fly: " + JSON.stringify(d.kite)); await app.glide(300, 720, 250); await app.until((q) => window.shahzad.game.debug().kite.x > q + 60, x, "the kite does not follow the hand"); await app.shot("mine");
});
test("patang: a fast string cuts, a resting one doesn't, the cut kite is caught by hand, and both count", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await app.show("open", 60, 700); await app.until(() => window.shahzad.game.debug().kite?.state === "fly" && window.shahzad.game.debug().lv.ready, null, "no kite"); await thrown(app, "t.alone(); t.other({ home: [0.066, 0.843], x: 150, y: 330 })"); await app.wait(300); let d = await game(app); check(d.lv.goals[0] === 8 && d.others.length === 1, "it was cut without a swing: " + JSON.stringify(d));
  for (let k = 0; k < 4 && !(await game(app)).falls.length; k++) { await app.glide(300, 700, 260); await app.glide(70, 700, 260); await app.wait(150); } await app.until(() => window.shahzad.game.debug().falls.length === 1, null, "the swing did not cut"); await app.shot("cut"); await app.until(() => window.shahzad.game.debug().lv.goals[0] === 7, null, "the cut does not count", 4000);
  await app.until(() => { const f = window.shahzad.game.debug().falls[0]; return f && f.y > 460; }, null, "the kite does not come down", 9000); for (let i = 0; i < 12 && (d = await game(app)).falls.length; i++) await app.glide(d.falls[0].x, d.falls[0].y + 70, 90); await app.shot("caught"); await app.until(() => window.shahzad.game.debug().lv.goals[0] === 6, null, "the caught kite does not count", 4000);
});
test("patang: a black kite cuts a hand that rests, the lost kite can be caught, one that is gone costs time", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await level(app, 3); await app.show("open", 206, 700); await app.until(() => window.shahzad.game.debug().kite?.state === "fly", null, "no kite"); const foe = (more) => thrown(app, `t.alone(t.falls.filter((k) => k.own)); Object.assign(t.other({ foe: true, home: [-0.088, 0.848], x: 300, y: 300 }), { next: 0, ${more} })`);
  await foe(""); await app.until(() => window.shahzad.game.debug().others[0]?.theirs > 0.5, null, "the black kite does nothing", 24000); await app.shot("attack"); await app.until(() => window.shahzad.game.debug().falls.some((f) => f.own), null, "it does not cut", 18000); await app.shot("lost"); await thrown(app, "t.alone(t.falls)");
  await app.until(() => { const e = window.shahzad.game.debug(); return e.falls.some((f) => f.own && f.y > 480); }, null, "the kite does not come down", 9000); let d; for (let i = 0; i < 16 && (d = await game(app)).falls.length; i++) { const f = d.falls.find((f) => f.own); if (f) await app.glide(f.x, f.y + 70, 90); else await app.wait(60); } d = await game(app); check(!d.falls.length && !d.gone, "the kite is not saved: " + JSON.stringify(d));
  await app.until(() => window.shahzad.game.debug().kite?.state === "fly", null, "no new kite"); await app.glide(300, 700, 500); await app.show("open", 300, 700); await app.wait(900); await foe("theirs: 0.7"); await app.until(() => window.shahzad.game.debug().falls.some((f) => f.own), null, "it does not cut again", 30000); const was = (await far(app)).seconds; await app.show(null); await app.until(() => window.shahzad.game.debug().gone === 1, null, "the kite does not get lost", 12000); await app.wait(100); check((await far(app)).seconds < was - 4.9, "a lost kite costs no time"); await app.show("open", 300, 700); await app.until(() => window.shahzad.game.debug().kite?.state === "fly", null, "no other kite", 5000);
});
test("patang: three cut quickly turn the own string golden: it cuts at a touch, nobody can cut it, and the time waits", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await level(app, 6); await app.show("open", 120, 700); await app.until(() => window.shahzad.game.debug().kite?.state === "fly" && window.shahzad.game.debug().lv.ready, null, "no kite"); await thrown(app, "t.alone(); t.gild(); t.other({ home: [0.066, 0.843], x: 150, y: 330, foe: true })"); const a = (await far(app)).seconds; await app.wait(250); await app.shot("golden");
  await app.glide(200, 700, 500); await app.until(() => window.shahzad.game.debug().falls.length === 1, null, "the golden string does not cut at a touch", 4000); check((await far(app)).seconds >= a - 0.3, "the time runs: " + a); await app.until(() => window.shahzad.game.debug().gilt <= 0, null, "it stays golden for good", 15000);
});
test("patang: a level is won, evening comes, in the rain kites are caught, night comes", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await level(app, 4); await app.show("open", 150, 720); await app.until(() => window.shahzad.game.debug().time === "shaam", null, "it stays day", 9000); await app.wait(300); await thrown(app, "t.done(); t.wait(0)"); await app.wait(1500); await app.shot("shaam"); await thrown(app, "t.finish()"); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "the level is not won", 9000); await app.wait(1200); await app.shot("won"); check((await far(app)).stars === 3, "not all stars");
  await level(app, 5); await app.show("open", 206, 760); await app.until(() => !window.shahzad.game.debug().kite && window.shahzad.game.debug().falls.some((f) => f.y > 260 && f.y < 640), null, "it does not rain", 9000); await app.shot("rain"); const all = (await far(app)).goals[0]; for (let i = 0; i < 40 && (await far(app)).goals[0] > all - 2; i++) { const f = (await game(app)).falls.filter((q) => q.y > 180 && q.y < 760).sort((a, b) => b.y - a.y)[0]; if (f) await app.glide(f.x, Math.min(800, f.y + 70), 110); else await app.wait(80); } check((await far(app)).goals[0] <= all - 2, "what is caught does not count: " + JSON.stringify(await far(app)));
  await level(app, 6); await app.until(() => window.shahzad.game.debug().time === "raat", null, "it does not get dark", 9000); await thrown(app, "t.done()"); await app.until(() => window.shahzad.game.debug().kite?.state === "fly", null, "no kite after the rain", 6000); await app.wait(1500); await app.shot("raat");
});
test("patang: the giant one hangs on three strings, comes down when all are cut, and a lost kite costs a star", "patang", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the city did not load"); await level(app, 10); await app.show("open", 206, 700); await app.until(() => window.shahzad.game.debug().big?.state === "fly" && window.shahzad.game.debug().kite?.state === "fly", null, "nothing big comes", 9000); await app.shot("big"); check((await game(app)).big.ropes === 3 && (await far(app)).stars === 3, "it does not hang on three strings");
  await thrown(app, "t.others[0].theirs = 0.99"); for (let i = 0; i < 4 && !(await game(app)).falls.length; i++) { await app.glide(120 + i * 40, 700, 500); await app.wait(300); await thrown(app, "t.others.forEach((o) => { o.theirs = Math.max(o.theirs, 0.97); })"); } await app.until(() => window.shahzad.game.debug().falls.some((f) => f.own), null, "it never cuts", 9000); await app.show(null); await app.until(() => window.shahzad.game.debug().lv.stars === 2, null, "a lost kite costs no star", 12000); await app.show("open", 206, 700);
  await app.until(() => window.shahzad.game.debug().kite?.state === "fly", null, "no other kite", 5000); for (let i = 0; i < 40 && (await game(app)).big; i++) { await app.glide(i % 2 ? 60 : 350, 690, 260); await app.wait(120); if (i === 12) await app.shot("fight"); } check(!(await game(app)).big, "it can't be cut down: " + JSON.stringify(await game(app))); await app.wait(500); await app.shot("down"); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "not won", 6000);
});
/** One round against the robot's sign c: the hand swings along as a fist and shows its sign after the third beat. */
async function round(app, c, sign) {
  await app.until(() => ["idle", "count"].includes(window.shahzad.game.debug().phase), null, "the robot does not play", 9000); await thrown(app, `t.start(); t.choose(${c})`); await app.show("fist", 206, 700); await thrown(app, "t.start()"); const before = (await game(app)).robot.choice;
  await app.until(() => { const d = window.shahzad.game.debug(); return d.phase === "count" ? d.beat >= 2 : d.phase === "read"; }, null, "it does not count", 6000); await app.show("fist", 206, 640); await app.until(() => window.shahzad.game.debug().phase === "read", null, "nobody shows a sign", 6000); await app.show(sign, 206, 690);
  await app.until(() => window.shahzad.game.debug().phase === "fight", null, "the sign is not read: " + sign, 4000); const d = await game(app); check(d.robot.choice === before, "the robot changed its mind"); return d;
}
test("patthar: without a hand it shows how to play, nothing counts, and it waits for a hand", "patthar", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the robot did not load"); await app.until(() => { const d = window.shahzad.game.debug(); return d.pilot && d.phase === "fight"; }, null, "nobody shows how it is played", 12000); await app.wait(500); await app.shot("shown"); await app.until(() => window.shahzad.game.debug().apart, null, "the robot does not lose", 6000); await app.shot("apart");
  await app.until(() => !window.shahzad.game.debug().apart, null, "its hand does not come together again", 6000); const d = await game(app); check(d.robot.lives === 2 && d.lives === 3 && d.lv.stars === 3, "the show counts: " + JSON.stringify(d));
});
test("patthar: every sign is read, and stone, paper and scissors beat each other the right way", "patthar", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the robot did not load"); await level(app, 2); await app.show("fist", 206, 700); const N = ["patthar", "kaagaz", "kainchi"], S = ["fist", "open", "v"];
  for (const [me, robot, win] of [[0, 2, 1], [1, 0, 1], [2, 1, 1], [0, 1, -1], [1, 1, 0]]) {
    const d = await round(app, robot, S[me]); check(d.mine === N[me] && d.win === win, `${N[me]} against ${N[robot]} went wrong: ` + JSON.stringify(d)); await app.wait(750); await app.shot(N[me] + "-" + N[robot]);
    await app.until((w) => { const e = window.shahzad.game.debug(); return e.phase !== "fight" && (w > 0 ? e.robot.lives === 2 && e.lives === 3 : w < 0 ? e.lives === 2 && e.robot.lives === 3 : e.lives === 3 && e.robot.lives === 3); }, win, "the lamps are wrong", 6000);
  }
});
test("patthar: a fist that the camera loses counts as a stone, and one that left does not", "patthar", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the robot did not load"); await level(app, 2); await app.show("fist", 206, 700); await app.wait(700); await thrown(app, "t.start(); t.choose(1); t.start()"); await app.until(() => window.shahzad.game.debug().phase === "read", null, "nobody shows a sign", 6000); await app.show(null);
  await app.until(() => window.shahzad.game.debug().phase === "fight", null, "the lost fist is forgotten", 3000); let d = await game(app); check(d.mine === "patthar", "the lost fist is no stone: " + JSON.stringify(d));
  await app.show("fist", 206, 700); await app.until(() => ["idle", "count"].includes(window.shahzad.game.debug().phase), null, "it does not go on", 9000); await thrown(app, "t.start(); t.choose(1); t.start()"); await app.glide(4, 700, 500); await app.show(null); await app.until(() => ["again", "fight"].includes(window.shahzad.game.debug().phase), null, "nothing happens without a hand", 9000); await app.wait(500); await app.shot("again"); d = await game(app); check(d.phase === "again" && d.lives === 3, "a hand that left counts: " + JSON.stringify(d));
});
test("patthar: three hits break a robot and the next level brings another one, three lost rounds lose the level, a big one takes more", "patthar", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the robot did not load"); await level(app, 2); await app.show("fist", 206, 700); await app.wait(1500); await thrown(app, "t.start(); t.play(0, 1)"); await app.until(() => window.shahzad.game.debug().lives === 2, null, "the lamp stays on", 6000); check((await far(app)).stars === 2, "the star stays on"); await thrown(app, "t.lives(2, 1); t.play(1, 0)"); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "the robot does not break", 6000); await app.wait(260); await app.shot("broken");
  await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars", 6000); await app.show(null); check((await far(app)).stars === 2, "the stars are wrong"); await app.until(() => { const e = window.shahzad.game.debug(); return e.lv.n === 3 && e.phase !== "dead"; }, null, "no next robot", 12000); await app.show("fist", 206, 700); await app.wait(900); await app.shot("next"); let d = await game(app); check(d.robot.lives === 3 && d.lives === 3 && d.robot.n === 2, "the next robot is broken: " + JSON.stringify(d));
  await app.wait(1200); await thrown(app, "t.lives(1); t.play(0, 1)"); await app.until(() => window.shahzad.game.debug().lives === 0, null, "the last lamp stays on", 6000); await app.show(null); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "the level is not lost", 9000); await app.wait(700); await app.shot("lost");
  await level(app, 5); await app.show("fist", 206, 700); await app.wait(1700); await app.shot("big"); d = await game(app); check(d.robot.lives === 4, "the big one is no bigger: " + JSON.stringify(d));
  await thrown(app, "t.start(); t.play(1, 0)"); await app.until(() => window.shahzad.game.debug().robot.lives === 3, null, "the big one takes no harm", 6000); await app.until(() => window.shahzad.game.debug().phase !== "mend", null, "it does not go on", 6000); await thrown(app, "t.play(2, 1)"); await app.until(() => window.shahzad.game.debug().robot.lives === 1, null, "the second win running hits no harder", 6000); await app.shot("twice");
});
/** The hand waits open until the thing has come to it, and closes. It may take long: when the machine is busy, the clock of the game is slower than the one on the wall. */
async function squeeze(app, x = 206, y = 560) {
  await app.show("open", x, y); await app.until(() => { const d = window.shahzad.game.debug(); return d.thing && !d.thing.held && d.thing.t > 0.6 && d.near < 0.9 && d.glove.t > 2; }, null, "nothing comes to the open hand", 25000); const id = (await game(app)).thing.id;
  await app.show("fist", x, y); await app.until(() => { const d = window.shahzad.game.debug(); return d.thing?.held || d.bits; }, null, "the fist takes nothing: " + id, 3000); return id;
}
test("robohaath: three things broken quickly bring full power, the time waits, then it is over", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("open", 206, 620); await level(app, 8); await app.wait(2600); for (let i = 0; i < 3; i++) { await app.until(() => window.shahzad.game.debug().thing, null, "nothing comes", 9000); await app.wait(200); await app.page.evaluate(() => window.shahzad.game.test.crush()); await app.wait(150); }
  check((await game(app)).turbo > 0, "no full power: " + JSON.stringify((await game(app)).turbo)); await app.wait(900); const a = (await far(app)).seconds; await app.shot("power"); await app.wait(900); check((await far(app)).seconds >= a - 0.1, "the time runs"); await app.show("open", 30, 880); await app.until(() => window.shahzad.game.debug().turbo === 0, null, "it never ends", 25000);
});
test("robohaath: without a hand the robot's hand shows how, nothing counts, and a real hand gets the glove", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().pilot && window.shahzad.game.debug().thing?.held, null, "nobody shows how it goes", 20000); await app.wait(150); await app.shot("shown"); await app.until(() => window.shahzad.game.debug().bits > 0, null, "it crushes nothing", 6000); await app.shot("crushed"); let d = await game(app); check(d.lv.goals[0] === 4 && !d.lit && d.lv.bar === 1, "the show counts: " + JSON.stringify(d));
  await app.show("open", 206, 560); await app.until(() => { const e = window.shahzad.game.debug(); return !e.pilot && e.on && e.glove.t > 0.8 && e.glove.t < 2; }, null, "the real hand gets no glove"); await app.shot("dressing"); await app.until(() => window.shahzad.game.debug().glove.t > 2.4, null, "the glove is never complete"); await app.shot("dressed");
});
test("robohaath: what the level asks for is crushed and counted, the lamps on the hand light up, stars, then the next level", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000); await thrown(app, "t.dressed()"); await level(app, 2); const seen = []; await app.wait(300);
  for (let i = 0; i < 5; i++) { const id = await squeeze(app); seen.push(id); await app.wait(110); await app.shot("held-" + id); await app.until((n) => window.shahzad.game.debug().lv.goals.reduce((a, b) => a + b, 0) <= n, 4 - i, "it is not counted: " + id, 6000); if (i === 2) { await app.shot("counted"); check((await game(app)).lit === 3, "not three lamps on the hand: " + JSON.stringify(await game(app))); } }
  check(seen.filter((q) => q === "can").length === 2 && seen.filter((q) => q === "tarbuj").length === 3, "it did not bring what was asked for: " + seen); await app.show("open", 206, 700); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars", 6000); await app.wait(1300); await app.shot("stars"); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.n === 3 && d.lv.ready && d.thing && !d.lit; }, null, "level 3 does not begin", 12000); await app.shot("next");
});
test("robohaath: in the fifth level coal becomes diamonds, which are kept, and the glove gets another colour", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000); await thrown(app, "t.dressed()"); await level(app, 5); await app.wait(300); check(await squeeze(app) === "koyla", "no coal"); await app.wait(1300); await app.shot("glowing"); await app.until(() => window.shahzad.game.debug().gem, null, "no diamond", 6000); await app.wait(500); await app.shot("diamond"); const a = (await far(app)).seconds; await app.show("open", 206, 600);
  await app.until(() => { const d = window.shahzad.game.debug(); return d.heere === 1 && d.lv.goals[0] === 1; }, null, "the diamond is not counted", 7000); check((await far(app)).seconds > a - 1.2, "the time ran on while the diamond was shown"); await squeeze(app); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "two diamonds do not win", 9000); await app.wait(900); await app.shot("new-colour"); const d = await game(app); check(d.heere === 2 && d.glove.look === 1, "the diamond is not counted, or the glove keeps its colour: " + JSON.stringify(d)); check(await app.page.evaluate(() => localStorage.getItem("shahzad.heere") + localStorage.getItem("shahzad.robo.look")) === "21", "it is not kept");
});
test("robohaath: a giant takes many blows and cannot be taken in the hand; when the time is up the thing falls down", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000); await thrown(app, "t.dressed()"); await level(app, 10); await app.show("fist", 40, 560); await app.until(() => { const d = window.shahzad.game.debug(); return d.thing?.big > 1 && d.thing.t > 1.6; }, null, "no giant", 25000); await app.shot("giant");
  for (let i = 0; i < 3; i++) { const n = (await far(app)).goals[0]; for (let k = 0; k < 4 && (await far(app)).goals[0] === n; k++) { const y = (await game(app)).thing.y + 90; await app.show("fist", k % 2 ? 380 : 30, y); await app.wait(350); await app.glide(k % 2 ? 30 : 380, y, 170); await app.wait(700); } check((await far(app)).goals[0] < n, "the blow is not counted"); } await app.shot("cracked"); await app.show("fist", 206, 560); await app.wait(700); let d = await game(app); check(!d.thing.held, "the giant is in the hand");
  await thrown(app, "while (t.lv.need(0) > 0) t.blow(700, -200)"); await app.wait(120); await app.shot("burst"); await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "the giant is broken, but it is not won", 5000);
  await level(app, 4); await app.show("open", 60, 800); await app.until(() => window.shahzad.game.debug().thing?.t > 0.5, null, "nothing comes", 6000); await thrown(app, "t.lv.test.seconds(0.5)"); await app.until(() => window.shahzad.game.debug().thing?.fall, null, "the time is up, but nothing falls", 5000); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "it is not lost", 5000); await app.wait(600); await app.shot("lost");
});
test("robohaath: an open hand lets go and the cracks stay, a fist that the camera loses still finishes", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000); await thrown(app, "t.dressed()"); await level(app, 9, "t.bring('patthar');"); await squeeze(app); await app.until(() => window.shahzad.game.debug().thing.p > 0.3, null, "the fist does not press"); await app.show("open", 206, 560); await app.until(() => window.shahzad.game.debug().thing.held === 0, null, "it cannot be let go"); await app.wait(300); await app.shot("cracked");
  let d = await game(app); check(d.thing.p > 0.3 && d.thing.p < 0.95 && d.lv.goals[0] === 2, "the cracks are gone: " + JSON.stringify(d.thing)); await squeeze(app); await app.wait(100); await app.show(null); await app.until(() => window.shahzad.game.debug().lv.goals[0] === 1, null, "the lost fist forgets what it holds", 4000); await app.wait(80); await app.shot("lost");
});
test("robohaath: an open hand that only rests on a thing breaks it too, more slowly than a fist", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready !== false && window.shahzad.game.debug().lv, null, "it did not load"); await app.show("open", 206, 560); await app.until(() => window.shahzad.game.debug().lv.ready, null, "the level does not begin", 12000); const all = (await far(app)).goals[0];
  await app.until((n) => window.shahzad.game.debug().lv.goals[0] < n, all, "a resting hand breaks nothing", 15000); await app.shot("rests");
});
test("robohaath: a swing breaks things, hard ones after some blows, and coal never", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000);
  for (const [n, id, blows, at] of [[2, "tarbuj", 1, 1], [8, "nariyal", 2, 1], [5, "koyla", 0, 0]]) {
    await thrown(app, "t.dressed()"); await level(app, n, "t.job.sway = 0;"); const left = (await far(app)).goals[at]; await thrown(app, `t.bring('${id}'); const T = t.thing(); T.hx = 206; T.hy = 330`); await app.show("fist", 40, 420);
    for (let i = 1; i <= Math.max(2, blows); i++) { await app.show("fist", i % 2 ? 40 : 372, 360); await app.until(() => { const d = window.shahzad.game.debug(); return d.glove.t > 1.5 && d.thing?.calm && d.near > 3; }, null, "the glove is not on, or the thing does not come to rest", 9000); const y = (await game(app)).thing.y; await app.glide(i % 2 ? 372 : 40, y + 30, 130); await app.wait(110); await app.shot(id + "-" + i); const d = await game(app); if (blows && i >= blows) { check(d.thing?.id !== id || d.thing.t < 0.5, `${id} is whole after ${i} blows: ` + JSON.stringify(d)); break; } check(d.thing?.id === id && !d.thing.held, `${id} is gone after ${i} blows: ` + JSON.stringify(d)); await app.wait(500); }
    if (blows) await app.until(([a, n]) => window.shahzad.game.debug().lv.goals[a] === n - 1, [at, left], "it is not counted"); else check((await game(app)).thing.p === 0, "a blow presses the coal");
  }
});
test("robohaath: the button changes the colour, and it is kept", "robohaath", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "the things did not load", 20000); await thrown(app, "t.dressed(); t.heere(12)"); await app.show("open", 206, 560); await app.wait(600); for (let i = 1; i <= 5; i++) { await app.page.click(".sets .round"); await app.wait(700); check((await game(app)).glove.look === i, "the colour is wrong: " + i); await app.shot("colour-" + i); }
  check(await app.page.evaluate(() => localStorage.getItem("shahzad.robo.look")) === "5", "the colour is not kept");
});
const rail = (app, js, ms = 18000) => app.until(`(() => { const d = window.shahzad.game.debug(); return ${js}; })()`, null, "never so: " + js, ms);
test("rail: without a hand a drawn one shows how to count, nothing counts, and a real hand gets the train from its beginning", "rail", async (app) => {
  await rail(app, "d.ready"); await rail(app, "d.pilot && d.up > 0 && d.ghost > 0.9", 25000); await app.shot("shown"); await rail(app, "d.load[0] === 1"); await rail(app, "d.at === 1 && d.phase === 'ask' && d.pilot"); let d = await game(app); check(d.lv.goals[0] === 3 && d.lv.bar === 1, "the show counts: " + JSON.stringify(d.lv));
  await app.show("fist", 206, 700); await rail(app, "!d.pilot && d.at === 0 && d.load[0] === 0 && d.phase === 'ask'"); d = await game(app); check(d.up === 0 && Math.abs(d.pos) < 0.05, "the train does not come back: " + JSON.stringify(d)); await app.shot("taken");
});
test("rail: a fruit comes out of every finger, only the right number drops in, then the next wagon asks", "rail", async (app) => {
  await rail(app, "d.ready"); await app.show("fist", 206, 700); await thrown(app, "t.plan([2, 4])"); await rail(app, "d.phase === 'ask' && d.need === 2"); await app.show("three", 206, 700); await rail(app, "d.up === 3"); await app.wait(1300); let d = await game(app); check(d.phase === "ask" && d.load[0] === 0, "three were taken for two: " + JSON.stringify(d)); await app.shot("too-many");
  await app.show("v", 206, 700); await rail(app, "d.phase === 'drop'"); await rail(app, "d.load[0] === 2"); await app.shot("two"); await rail(app, "d.at === 1 && d.phase === 'ask'"); check((await far(app)).goals[0] === 1, "the wagon is not counted"); await app.show("point", 206, 700); await rail(app, "d.up === 1"); await app.show("four", 206, 700); await rail(app, "d.load[1] === 4"); d = await game(app); check(d.load[0] === 2, "the first wagon lost its fruit: " + JSON.stringify(d)); await app.shot("four"); await rail(app, "d.lv.state === 'won' && (d.phase === 'curl' || d.phase === 'party')");
});
test("rail: the full train runs around the hand, the fingers drive it, then stars and the next train", "rail", async (app) => {
  await rail(app, "d.ready"); await app.show("open", 206, 540); await thrown(app, "t.plan([1, 3]); t.party()"); await rail(app, "d.phase === 'party' && d.v > 3.2 && d.gear === 5"); await app.shot("fast"); const again = async () => { await thrown(app, "t.plan([1, 3]); t.party()"); await rail(app, "d.phase === 'party'"); }; await app.show("fist", 206, 540); await again(); await rail(app, "d.gear === 0 && d.v < 0.1"); await app.shot("stopped"); await app.show("point", 206, 540); await again(); await rail(app, "d.gear === 1 && d.v > 1"); const d = await game(app); check(d.v < 1.5 && d.phase === "party", "one finger is not slow: " + JSON.stringify(d));
  await app.show("open", 206, 700); await rail(app, "d.lv.page === 'won'", 25000); await app.wait(1300); await app.shot("stars"); await rail(app, "d.lv.n === 2 && d.phase === 'ask' && d.trains === 1 && d.curl === 0", 40000); await app.shot("next");
});
test("rail: a wagon without a number is counted, a big one is filled in several goes, the fast train doesn't stop", "rail", async (app) => {
  await rail(app, "d.ready"); await app.show("fist", 206, 700); await thrown(app, "t.plan(['3', 7])"); await rail(app, "d.phase === 'ask' && d.count"); await app.show("v", 206, 700); await app.wait(1200); let d = await game(app); check(d.phase === "ask" && d.load[0] === 3 && !d.up, "two were taken for three: " + JSON.stringify(d)); await app.show("three", 206, 700); await rail(app, "d.phase === 'drop'"); await app.wait(900); await app.shot("counted"); await rail(app, "d.at === 1 && d.phase === 'ask' && d.big");
  await app.show("four", 206, 700); await rail(app, "d.load[1] === 4 && d.phase === 'ask'"); await app.show("open", 206, 700); await rail(app, "d.up === 5"); await app.wait(900); d = await game(app); check(d.load[1] === 4 && d.need === 3, "too many were taken: " + JSON.stringify(d)); await app.shot("big"); await app.show("three", 206, 700); await rail(app, "d.load[1] === 7"); await rail(app, "d.lv.state === 'won'");
  await level(app, 5); await app.show("fist", 206, 700); await rail(app, "d.lv.n === 5 && d.phase === 'ask'", 25000); const a = (await game(app)).pos; await app.wait(700); check((await game(app)).pos > a + 0.03, "the fast train stands still"); await app.shot("fast"); await app.show("v", 206, 700); await rail(app, "d.at === 1 && d.lv.goals[0] <= 6");
});
test("rail: the robot brings some or takes some away, and what is missing or left is asked", "rail", async (app) => {
  await rail(app, "d.ready"); await app.show("fist", 206, 760); await thrown(app, "t.plan([[2, 1], [5, -2]], 'jod')"); await app.until(() => window.shahzad.game.test.H, null, "the robot's hand did not load", 25000); await rail(app, "d.load[0] === 2 && !d.wait && d.phase === 'ask'", 25000); await app.shot("robot"); let d = await game(app); check(d.need === 1 && d.n === 3, "it asks for something else: " + JSON.stringify(d));
  await app.show("point", 206, 760); await rail(app, "d.phase === 'sum' && d.t > 1.4"); await app.shot("sum"); await app.show("fist", 206, 760); await rail(app, "d.at === 1 && d.wait && d.up === 2", 25000); await app.wait(300); await app.shot("takes"); await rail(app, "d.phase === 'ask' && !d.wait && !d.up"); d = await game(app); check(d.load[1] === 3 && d.need === 3, "it did not take two: " + JSON.stringify(d)); await app.show("three", 206, 760); await rail(app, "d.phase === 'sum' && d.t > 1.4"); await app.shot("minus");
});
test("rail: the time runs only while a wagon waits, a lost train leaves, and the two buttons have levels of their own", "rail", async (app) => {
  await rail(app, "d.ready"); await app.show("fist", 206, 760); await level(app, 3); check((await far(app)).bar === 1, "the time runs before the train is there"); await rail(app, "d.phase === 'ask' && d.lv.bar < 0.99", 25000); await thrown(app, "t.lv.test.seconds(0.4)"); await rail(app, "d.lv.state === 'lost' && d.phase === 'leave'"); await rail(app, "d.lv.page === 'lost'"); await app.wait(600); await app.shot("lost");
  await level(app, 3); await rail(app, "d.lv.state === 'play' && !d.lv.page"); const at = await spots(app); await app.show("point", ...at[1]); await rail(app, "d.mode === 'jod' && d.lv.n === 1"); await app.show("fist", 206, 760); await rail(app, "d.phase === 'ask' && d.bot === 1", 25000); await app.page.click(".sets .round:nth-child(1)"); await rail(app, "d.mode === 'ginti' && d.lv.n === 3"); check(await app.page.evaluate(() => JSON.parse(localStorage.getItem("shahzad.rail")).m) === "ginti", "the button is not kept");
});
const carrom = (app, js, ms = 14000) => app.until(`(() => { const d = window.shahzad.game.debug(); return ${js}; })()`, null, "never so: " + js, ms);
/** takes the striker, slides it to x (cm from the middle), pulls it back so that it aims at the angle a (degrees, 90 is straight ahead) and lets go */
const flick = async (app, x, a, far = 34, shot) => {
  await carrom(app, "d.phase === 'mine' && !d.pilot && d.t > 0.5"); const at = (await game(app)).s.at, on = (X, Y) => thrown(app, `return t.T.eye(${X}, ${Y})`), r = (a * Math.PI) / 180;
  await app.show("open", at[0] + 6, at[1] + 60); await app.wait(150); await app.show("pinch", at[0], at[1] + 4); await carrom(app, "d.hold"); const b = await on(x, -25.2); await app.glide(b[0], b[1] + 6, 260); await app.until((q) => Math.abs(window.shahzad.game.debug().s.x - q) < 1, x, "the striker does not slide"); await app.wait(250);          // nobody turns a corner at full speed within a tenth of a second
  const c = await on(x - Math.cos(r) * far, -25.2 - Math.sin(r) * far); await app.glide(c[0], c[1], 420); await app.wait(650); if (shot) await app.shot(shot); const d = await game(app); await app.show("open", c[0], c[1]); await app.until((n) => window.shahzad.game.debug().shots > n, d.shots, "it does not shoot"); return d;
};
/** A hand on level n of the carrom, ready to shoot. */
const board = async (app, n) => { await carrom(app, "d.ready", 20000); await app.show("open", 206, 700); await level(app, n); await carrom(app, "!d.pilot && d.phase === 'mine' && !d.shots"); };
test("carrom: without a hand a drawn one pockets a piece, nothing counts, and a real hand gets a fresh board", "carrom", async (app) => {
  await carrom(app, "d.ready", 20000); await app.wait(500); await app.shot("begins"); await carrom(app, "d.pilot && d.hold && d.hold.pow > 0.05"); await app.wait(250); await app.shot("shown"); await carrom(app, "d.pilot && d.phase === 'roll'"); await app.wait(250); await app.shot("knocked"); await carrom(app, "d.pilot && d.trays[0] === 1"); let d = await game(app); check(!d.shots && d.lv.goals[0] === 1 && d.lv.state === "play", "the show counts: " + JSON.stringify(d));
  await app.show("open", 206, 700); await carrom(app, "!d.pilot && d.phase === 'mine'"); await app.wait(500); await app.shot("ready"); d = await game(app); check(d.left === 1 && d.turn === 0 && !d.points[0] && !d.shots, "no fresh board: " + JSON.stringify(d));
});
test("carrom: the striker is taken, slid, pulled back and let go, a piece in the pocket counts and the same one goes on", "carrom", async (app) => {
  await board(app, 9); await thrown(app, "t.set([[2, -24, 28], [1, 16, 5], [1, 20, 12], [3, 10, 20]])"); const h = await flick(app, 12, 122.3, 36, "aim"); let d = await game(app);
  check(Math.abs(d.last.x - 12) < 1.2 && Math.abs(d.last.a - 122.3) < 2.5, "it goes elsewhere: " + JSON.stringify([h.hold, d.last])); await app.wait(120); await app.shot("rolls"); await carrom(app, "d.points[0] === 2 && d.trays[0] === 1"); await app.shot("pocket"); await carrom(app, "d.phase === 'mine' && d.turn === 0"); check((await game(app)).left === 3, "the piece is still there"); check((await far(app)).goals[0] === 4, "it is not taken off the goal");
  await app.show("open", 206, 700); await app.wait(500); const y = (await game(app)).s.at; await app.show("pinch", y[0], y[1] + 4); await carrom(app, "d.hold"); await app.wait(200); await app.show("open", y[0], y[1] + 4); await app.wait(500); d = await game(app); check(d.phase === "mine" && d.shots === 1, "taking it and letting go shoots: " + JSON.stringify(d));
});
test("carrom: a level is won with the last piece and lost with the last shot, the queen's shot is free, a foul gives a piece back", "carrom", async (app) => {
  await board(app, 9); const all = (await far(app)).goals[1]; await thrown(app, "t.set([[2, 0, 10], [3, 24, 28]]); t.shoot(1.1938, 190)"); await carrom(app, "d.trays[0] === 1 && d.phase === 'mine'"); let d = await far(app); check(d.goals[1] === all && d.stars === 3 && d.bar === 1, "the queen's shot is not free: " + JSON.stringify(d));
  await thrown(app, "t.shoot(1.5708, 120)"); await carrom(app, "d.shots === 2 && d.phase === 'mine'"); d = await far(app); check(d.goals[1] === all - 1 && d.bar < 1, "a miss costs nothing: " + JSON.stringify(d)); await thrown(app, "t.set([[2, 28, 28]]); t.shoot(1.124, 360)"); await carrom(app, "d.phase === 'after'"); await app.wait(400); await app.shot("comes-back"); await carrom(app, "d.shots === 3 && d.phase === 'mine'"); d = await game(app); check(d.trays[0] === 1 && d.left === 1 && d.lv.state === "play" && d.lv.goals[1] === all - 2, "the piece of this shot does not come back, or an earlier one does: " + JSON.stringify(d));
  await thrown(app, "t.set([[1, 24, 28]]); t.shoot(1.1938, 190)"); await carrom(app, "d.lv.state === 'won'"); await app.wait(300); await app.shot("won"); await carrom(app, "d.lv.page === 'won'"); await app.wait(1500); await app.shot("stars");
  await level(app, 1); await carrom(app, "d.lv.n === 1 && d.phase === 'mine'"); const n = (await far(app)).goals[1]; for (let i = 0; i < n; i++) { await thrown(app, "t.shoot(1.5708, 90)"); await carrom(app, `d.shots === ${i + 1} && (d.phase === 'mine' || d.lv.state !== 'play')`); if (i === 0) check((await far(app)).stars === 2, "the third star stays on"); } await carrom(app, "d.lv.page === 'lost'"); await app.wait(600); await app.shot("lost");
});
test("carrom: against the robot the striker in a pocket gives a piece back, then its finger plays", "carrom", async (app) => {
  await board(app, 5); await thrown(app, "t.set([[1, 24, 28], [2, -8, 5], [1, -20, -10], [3, 0, 0]]); t.shoot(1.1938, 190)"); await carrom(app, "d.points[0] === 1 && d.phase === 'mine'"); await app.wait(700); check((await far(app)).goals[0] === 7, "the point is not taken off");
  await thrown(app, "t.set([[2, -8, 5], [1, -20, -10], [3, 0, 12]]); t.shoot(1.0482, 330)"); await carrom(app, "d.phase === 'after'"); await app.wait(500); await app.shot("comes-back"); await carrom(app, "d.points[0] === 0 && d.trays[0] === 0 && d.left === 4"); check((await far(app)).goals[0] === 8, "the point does not come back"); await carrom(app, "d.phase === 'robot' && d.turn === 1"); await app.until(() => window.shahzad.game.test.plan()?.step === 1, null, "the robot does not aim"); await app.wait(300); await app.shot("robot-aims");
  await carrom(app, "d.shots === 3 && d.last.a < 0"); await app.wait(60); await app.shot("robot-flicks"); await carrom(app, "d.phase === 'mine' || d.phase === 'robot' && d.points[1]");
});
test("carrom: more than half of the points beats the robot, its hand falls to pieces; a star goes when it catches up, and it can win too", "carrom", async (app) => {
  await board(app, 5); await thrown(app, "t.points(6, 3); t.set([[3, 24, 28], [1, -20, -10]]); t.shoot(1.1938, 190)"); await carrom(app, "d.lv.state === 'won'"); await app.wait(500); await app.shot("won"); await carrom(app, "d.lv.page === 'won'"); await app.show(null); await carrom(app, "d.lv.n === 6 && d.phase !== 'end' && d.robot === null", 12000); await app.show("open", 206, 700); await carrom(app, "!d.pilot && d.phase === 'mine' && d.left === 4"); await app.shot("next");
  await level(app, 5); await carrom(app, "d.lv.n === 5 && d.phase === 'mine'"); await thrown(app, "t.next(1); t.points(5, 6); t.set([[2, 29.5, -29.5]])"); await app.until(() => { const p = window.shahzad.game.test.plan(); if (p) p.aim = p.a; return p; }, null, "the robot does not think"); await carrom(app, "d.lv.state === 'lost' && d.points[1] === 8 && d.lv.stars === 1"); await app.wait(1500); await app.shot("lost"); await carrom(app, "d.lv.page === 'lost'");
});
test("carrom: two people play a whole board in turns from the same side, without levels", "carrom", async (app) => {
  await carrom(app, "d.ready", 20000); const at = await spots(app); await app.show("point", ...at[0]); await carrom(app, "d.duo && d.lv.state === 'rest'"); await app.show("open", 206, 700); await carrom(app, "!d.pilot && d.phase === 'mine' && d.turn === 0 && d.left === 19"); await thrown(app, "t.set([[1, 0, 10], [2, 7, 14], [3, -9, 12]])"); await flick(app, 0, 90, 26); await app.wait(300); await app.shot("first"); await carrom(app, "d.turn === 1 && d.phase === 'mine'"); const d = await game(app); check(d.s.y < 0, "the second one sits elsewhere: " + JSON.stringify(d.s));
  await thrown(app, "t.next(1); t.points(3, 15); t.set([[2, 24, 28], [1, 0, 0]])"); await app.wait(500); await app.shot("second"); await thrown(app, "t.shoot(1.1938, 190)"); await carrom(app, "d.phase === 'end' && d.points[1] === 17"); await app.wait(700); await app.shot("second-wins"); await app.show("point", ...at[0]); await carrom(app, "!d.duo && d.lv.state === 'play' && d.lv.n === 1");
});
const jodi = (app, js, ms = 16000) => app.until(`(() => { const d = window.shahzad.game.debug(); return ${js}; })()`, null, "never so: " + js, ms), cards = (app) => thrown(app, "return t.cards()");
/** the finger comes from below, rests on a card and turns it over */
const turns = async (app, id, shot) => {
  const c = (await cards(app)).find((q) => q.id === id), n = (await game(app)).open.length; await app.show("point", c.x + 40, 800); await app.glide(c.x + 6, c.y + 10, 380); if (shot) { await app.until((id) => window.shahzad.game.test.cards().find((q) => q.id === id)?.p > 0.45, id, "the card does not feel the finger"); await app.shot(shot); }
  await app.until(([id, n]) => { const d = window.shahzad.game.debug(); return d.open.includes(id) || d.points[0] + d.points[1] > n; }, [id, 99], `the card ${id} does not turn over`); return n;
};
const begin = async (app, n = 1) => { await jodi(app, "d.ready", 20000); await app.show("open", 206, 1100); await level(app, n); await jodi(app, `d.lv.n === ${n} && !d.pilot && d.phase === 'mine'`); }, pairOf = async (app, k = 0) => { const all = await cards(app), a = all.filter((c) => all.findIndex((q) => q.pair === c.pair) === all.indexOf(c))[k]; return [a, all.find((c) => c.pair === a.pair && c.id !== a.id)]; };
/** Turns two cards over that belong together or don't, without a finger. */
const looks = async (app, same) => { const all = (await cards(app)).filter((c) => c.shut), a = all.find((c) => all.some((q) => q.pair === c.pair && q !== c)), b = all.find((c) => c !== a && (c.pair === a.pair) === same); await thrown(app, `t.flip(${a.id})`); await app.wait(120); await thrown(app, `t.flip(${b.id})`); };
test("jodi: without a hand a drawn one plays, nothing counts, and a real hand gets fresh cards", "jodi", async (app) => {
  await jodi(app, "d.ready", 20000); await jodi(app, "d.phase === 'deal' && d.t > 1.1"); await app.shot("dealt"); await jodi(app, "d.pilot && d.open.length === 1"); await app.wait(400); await app.shot("shown"); await jodi(app, "d.points[0] === 1", 30000); let d = await game(app); check(d.pilot && !d.tries && d.lv.goals[0] === 2, "the show counts: " + JSON.stringify(d));
  await app.show("open", 206, 1100); await jodi(app, "!d.pilot && d.phase === 'deal'"); await jodi(app, "d.phase === 'mine'"); d = await game(app); check(d.left === 4 && !d.points[0] && !d.tries && d.turn === 0, "no fresh cards: " + JSON.stringify(d));
});
test("jodi: a finger that rests on a card turns it, a pair counts and the same one goes on", "jodi", async (app) => {
  await begin(app, 2); await app.show(null); await app.wait(2600); const was = (await cards(app)).map((c) => c.pair).join(); check(!(await game(app)).pilot, "whoever thinks for a moment gets shown how"); const all = await cards(app), a = all[1], b = all.find((c) => c.pair === a.pair && c.id !== a.id), low = [...all].sort((p, q) => q.y - p.y)[0];
  await app.show("point", 60, 640); await app.glide(360, 240, 420); await app.glide(380, 700, 300); check(!(await game(app)).open.length, "a finger that only passes by turns a card"); check((await cards(app)).map((c) => c.pair).join() === was, "the cards were dealt anew while somebody was thinking");
  await turns(app, a.id, "rests"); await app.wait(500); await app.shot("open"); await turns(app, b.id); await jodi(app, "d.points[0] === 1"); await app.wait(420); await app.shot("pair"); await jodi(app, "d.phase === 'mine' && d.turn === 0 && d.left === 4 && d.lv.goals[0] === 2"); await app.wait(1300); await app.shot("pile");
  const rest = await cards(app), c = rest[0], y = c.y; await app.show("hover", c.x, y); await app.wait(120); await app.show("pinch", c.x, y); await jodi(app, "d.open.length === 1", 1500); check((await game(app)).tries === 1, "the pair counts twice: " + JSON.stringify(low));
});
test("jodi: all pairs win the level, too many wrong looks lose it, cards change places or don't show themselves at the beginning", "jodi", async (app) => {
  await begin(app, 1); await looks(app, true); await jodi(app, "d.lv.goals[0] === 1 && d.phase === 'mine'"); await looks(app, true); await jodi(app, "d.lv.state === 'won'"); let d = await far(app); check(d.stars === 3 && d.goals[1] === 4, "it is not won without a fault: " + JSON.stringify(d)); await app.wait(300); await app.shot("won"); await jodi(app, "d.lv.page === 'won'");
  await begin(app, 8); const was = (await cards(app)).map((c) => [c.id, c.x, c.y]); await looks(app, false); await jodi(app, "d.wrong === 1 && d.phase === 'mine'"); d = await far(app); check(d.goals[1] === (await thrown(app, "return t.lv.goal[1].n")) - 1 && d.bar < 1, "a wrong look costs nothing: " + JSON.stringify(d)); await looks(app, false); await jodi(app, "d.phase === 'swap'"); await app.wait(400); await app.shot("swap"); await jodi(app, "d.wrong === 2 && d.phase === 'mine'"); await app.wait(300);
  const now = await cards(app), far_ = (c, w) => Math.hypot(c.x - w[1], c.y - w[2]) > 20; check(now.filter((c) => far_(c, was.find((w) => w[0] === c.id))).length === 2, "two cards do not change places");
  await level(app, 6); await jodi(app, "d.lv.n === 6 && d.phase === 'deal'"); await app.wait(900); await app.shot("hidden"); check((await cards(app)).every((c) => c.shut), "the cards show themselves"); await jodi(app, "d.phase === 'mine'"); const n = (await far(app)).goals[1]; for (let i = 0; i < n; i++) { await looks(app, false); await jodi(app, `d.wrong === ${i + 1} && (d.phase === 'mine' || d.lv.state !== 'play')`); } await jodi(app, "d.lv.state === 'lost'"); await app.wait(900); await app.shot("lost"); await jodi(app, "d.lv.page === 'lost'");
});
test("jodi: three pairs without a wrong look show all the cards for a moment", "jodi", async (app) => {
  await app.until(() => window.shahzad.game.debug().lv?.ready, null, "the cards did not load"); await app.show("open", 30, 880); await level(app, 4); await app.until(() => window.shahzad.game.debug().phase === "mine", null, "the cards are not dealt", 20000); for (let i = 0; i < 3; i++) { await app.page.evaluate(() => { const t = window.shahzad.game.test, l = t.cards().filter((c) => c.shut), a = l[0]; t.flip(a.id); t.flip(l.find((c) => c.pair === a.pair && c.id !== a.id).id); }); await app.until((n) => window.shahzad.game.test.cards().length <= n, 8 - 2 * i, "the pair does not go", 9000); await app.until(() => window.shahzad.game.debug().phase === "mine", null, "it does not go on", 9000); }
  await app.until(() => window.shahzad.game.debug().peek > 0 && window.shahzad.game.debug().peek < 0.9, null, "the cards don't show themselves", 9000); await app.shot("peek"); await app.until(() => window.shahzad.game.debug().peek === 0 && window.shahzad.game.test.cards().every((c) => c.shut), null, "they stay open", 9000); const d = await game(app); check(d.phase === "mine" && d.wrong === 0, "it cost something: " + JSON.stringify(d));
});
test("jodi: against the robot two that differ turn back, then its finger plays, remembers, goes on after a pair and wins", "jodi", async (app) => {
  await begin(app, 5); const all = await cards(app), a = all[0], b = all.find((c) => c.pair !== a.pair); await turns(app, a.id); await turns(app, b.id); await jodi(app, "d.phase === 'look'"); await app.wait(700); await app.shot("differ"); await jodi(app, "d.phase === 'robot' && d.turn === 1 && !d.open.length"); check((await cards(app)).every((c) => c.shut || c.id === a.id || c.id === b.id), "they stay open");
  await thrown(app, "const m = t.mind(); for (const c of t.cards()) m.known.set(c.id, c.pair); m.sleep = () => {}"); await app.until(() => window.shahzad.game.test.plan()?.step === 1, null, "the robot does not touch a card"); await app.shot("robot-touches"); await jodi(app, "d.points[1] === 1"); await app.wait(350); await app.shot("robot-pair"); await jodi(app, "d.lv.stars === 2"); await jodi(app, "d.points[1] === 2 && d.lv.state === 'lost'", 20000); await app.wait(1500); await app.shot("lost"); await jodi(app, "d.lv.page === 'lost'");
});
test("jodi: more than half of the pairs beats the robot, its hand falls to pieces, then come more cards; thirty hang where a hand can reach them", "jodi", async (app) => {
  await begin(app, 5); await looks(app, true); await jodi(app, "d.points[0] === 1 && d.phase === 'mine'"); const l = await pairOf(app); await turns(app, l[0].id); await thrown(app, `t.flip(${l[1].id})`); await jodi(app, "d.lv.state === 'won' && d.points[0] === 2"); await app.wait(500); await app.shot("won"); await jodi(app, "d.lv.page === 'won'"); await app.show(null); await jodi(app, "d.lv.n === 6 && d.phase === 'mine' && d.left === 8 && !d.robot", 14000); await app.shot("next");
  await app.show("open", 206, 1100); await level(app, 60); await jodi(app, "d.lv.n === 60 && d.phase === 'mine' && d.left === 30"); await app.shot("thirty"); const low = Math.max(...(await cards(app)).map((c) => c.y)); check(low < 600, "the lowest cards hang where no hand can reach them: " + low);
});
test("jodi: letters, Hindi letters and numbers, and two people in turns", "jodi", async (app) => {
  await jodi(app, "d.ready", 20000); const at = await spots(app); for (const set of ["abc", "hindi", "ginti"]) { await app.show("point", ...at[0]); await jodi(app, `d.set === '${set}'`); await app.show("open", 206, 1100); await jodi(app, "d.phase === 'deal' && d.t > 1.5"); await app.shot(set); }
  await app.show("point", ...at[1]); await jodi(app, "d.duo && d.lv.state === 'rest'"); await app.show("open", 206, 1100); await jodi(app, "d.phase === 'mine' && d.turn === 0"); const all = await cards(app), a = all[0], b = all.find((c) => c.pair !== a.pair); await turns(app, a.id); await turns(app, b.id); await jodi(app, "d.phase === 'mine' && d.turn === 1"); const c = (await cards(app))[3]; await turns(app, c.id, "second");
  await thrown(app, "t.shut(); t.next(1); t.leave(1, 1, 3)"); await app.wait(500); const l = await cards(app); await thrown(app, `t.flip(${l[0].id})`); await app.wait(100); await thrown(app, `t.flip(${l[1].id})`); await jodi(app, "d.phase === 'end' && d.points[1] === 4"); await app.wait(700); await app.shot("second-wins"); await app.show("point", ...at[1]); await jodi(app, "!d.duo && d.lv.state === 'play' && d.lv.n === 1");
});
/** takes the piece of this kind with a pinch and carries it to its place */
const carry = async (app, kind, shot) => {
  await app.show(null); await app.until((k) => window.shahzad.game.test.pieces.some((p) => p.mode === "float" && p.age > 1 && (!k || p.kind === k)), kind, "no such piece comes: " + kind, 9000); await app.wait(400);
  const p = await thrown(app, `return t.pieces.find((p) => p.mode === "float" && (${!kind} || p.kind === "${kind}"))`); await app.show("open", p.x, p.y + 20); await app.wait(300); await app.show("pinch", p.x, p.y); await app.until(() => window.shahzad.game.debug().held, null, "the piece is not taken"); await app.wait(350); if (shot) await app.shot(shot);
  const a = await thrown(app, "return t.aim"), was = (await game(app)).done; let x = a[0] + 8, y = a[1] + 14; await app.glide(x, y, 500); await app.wait(150);
  for (let i = 0; i < 6; i++) { const [b, q] = await thrown(app, "return [t.aim, t.pieces.find((p) => p.mode === 'held')]"); if (!b || !q) break; x += b[0] - q.x; y += b[1] - q.y; await app.glide(x, y, 200); await app.wait(150); }        // the thing turns and the piece hangs beside the fingers: like a person, bring the piece there and not the hand
  await app.until((n) => window.shahzad.game.debug().done > n, was, "it does not go to its place: " + kind); return p.kind;
};
test("jodo: a drawn hand shows it, a piece finds its place and is counted, one that is let go elsewhere floats back", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().demo, null, "the drawn hand did not come", 25000); await app.wait(1500); await app.shot("shown"); let d = await game(app); check(d.done === 4 && d.name === "gaadi" && d.lv.goals[0] === 4 && d.lv.bar === 1, "it starts with something else, or the show counts: " + JSON.stringify(d));
  await carry(app, "wheel", "held"); await app.wait(150); await app.shot("sits"); await app.until(() => window.shahzad.game.debug().lv.goals[0] === 3, null, "the wheel is not counted"); d = await game(app); check(d.done === 5 && !d.held && !d.demo, "the wheel does not sit: " + JSON.stringify(d)); await carry(app, "roof"); await app.wait(500); await app.shot("roof");
  await app.show(null); await app.wait(700); const p = await thrown(app, "return t.pieces[0]"); await app.show("open", p.x, p.y + 20); await app.wait(250); await app.show("pinch", p.x, p.y); await app.until(() => window.shahzad.game.debug().held, null, "the piece is not taken"); await app.glide(210, 860, 350); await app.show("open", 210, 860); await app.wait(1500); d = await game(app); check(d.done === 6 && !d.held && d.floating === 2, "it did not float back: " + JSON.stringify(d));
});
test("jodo: an empty hand turns the thing round, the buttons are for building without a clock, the star goes back to the levels", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await level(app, 4); await app.show("open", 200, 360); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.ready && d.total === 8 && !d.done; }, null, "level 4 does not begin"); await app.wait(300); const yaw = (await game(app)).yaw; await app.show("pinch", 200, 340); await app.until(() => window.shahzad.game.debug().turning, null, "the hand does not get hold of it"); await app.glide(300, 340, 300); await app.wait(200); let d = await game(app); check(d.yaw - yaw > 0.8 && d.done === 0, "it does not turn: " + [yaw, d.yaw]); await app.shot("turned"); await app.show(null); await app.wait(500);
  const at = await spots(app); await app.show("point", ...at[2]); await app.until(() => { const d = window.shahzad.game.debug(); return d.name === "rocket" && d.free && d.lv.state === "rest"; }, null, "the finger does not bring the rocket", 9000); await app.show(null); await carry(app, "tank1", "tank"); await app.page.click(".sets .round:nth-child(4)"); await app.until(() => window.shahzad.game.debug().name === "heli", null, "no helicopter", 9000); await app.wait(1200); await app.shot("heli"); d = await game(app); check(d.done === 0 && d.total === 7, "the count goes on: " + JSON.stringify(d));
  await app.page.click(".sets .round:nth-child(1)"); await app.until(() => { const d = window.shahzad.game.debug(); return !d.free && d.name === "gaadi" && d.lv.n === 4 && d.lv.state === "play"; }, null, "the levels do not come back", 9000);
});
test("jodo: the finished car wins the level and drives after the finger, it drives off when the stars come, then the next thing", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await level(app, 4); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.ready && !d.done; }, null, "level 4 does not begin"); await thrown(app, "t.fill(7)"); await carry(app, "spare", "last"); await app.show(null); check((await far(app)).state === "won", "the last piece does not win"); await app.until(() => window.shahzad.game.debug().live, null, "the car does not come alive"); await app.wait(500); await app.shot("lands"); await thrown(app, "for (let i = 0; i < 70; i++) t.live.move(0.05)"); await app.show("point", 300, 560);
  await app.until(() => { const c = window.shahzad.game.test.live.state; return c.X > 0.6 && Math.hypot(c.vx, c.vz) < 1; }, null, "it does not drive to the finger", 9000); await app.shot("finger"); await app.show(null); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars", 20000); await app.wait(900); await app.shot("stars"); check(await thrown(app, "return t.live.leaving"), "the car stays under the stars"); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.n === 5 && d.name === "gaadi" && d.total - d.done === 2 && !d.live; }, null, "the next level does not come", 15000);
});
test("jodo: golden stars wait for the finished car, it picks them up where the finger leads it", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.page.evaluate(() => window.shahzad.game.test.choose("gaadi")); await app.until(() => { const d = window.shahzad.game.debug(); return d.free && d.name === "gaadi" && d.floating; }, null, "building freely does not begin"); await app.wait(800); await thrown(app, "t.fill(99)"); await app.show("point", 206, 600); await app.until(() => window.shahzad.game.debug().live && window.shahzad.game.debug().spots.length > 2, null, "no car or no stars", 20000); await app.wait(3200); await app.shot("waiting");
  for (let i = 0; i < 14 && (await game(app)).stars; i++) { const [x, y] = (await game(app)).spots[0] || [206, 600]; await app.glide(x, y + 26, 500); await app.wait(900); if (i === 2) await app.shot("driving"); } const d = await game(app); check(d.stars <= 1, "the car can't reach them: " + JSON.stringify(d.spots)); await app.shot("all");
});
test("jodo: in the workshop one broken thing after the other is mended, and when the time is up the pieces fall", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await level(app, 5); await app.until(() => { const d = window.shahzad.game.debug(); return d.lv.ready && d.lv.goals.length === 3; }, null, "level 5 does not begin"); await app.wait(900); await app.shot("workshop"); await thrown(app, "t.fill(1)"); await carry(app, null); await app.until(() => window.shahzad.game.debug().ended > 1.15, null, "it is not finished", 5000); await app.shot("drives-off"); await app.until(() => { const d = window.shahzad.game.debug(); return d.name === "rocket" && d.step === 1 && d.total - d.done === 2; }, null, "the next one does not roll in", 9000);
  await app.wait(1300); await app.shot("rocket"); check((await far(app)).state === "play", "one of three wins"); await thrown(app, "t.lv.test.seconds(0.3)"); await app.show("open", 206, 700); await app.until(() => window.shahzad.game.debug().lost, null, "the time does not run out", 6000); await app.wait(250); await app.shot("falls"); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "it is not lost", 6000);
});
test("jodo: the rocket takes off and its capsule is caught, the helicopter flies after the hand", "jodo", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await thrown(app, "t.choose('rocket')"); await app.until(() => window.shahzad.game.debug().name === "rocket", null, "no rocket", 9000); await app.wait(700); await thrown(app, "t.fill()"); await app.until(() => window.shahzad.game.debug().live, null, "the rocket stays a model"); await app.wait(300); await thrown(app, "for (let i = 0; i < 104; i++) t.live.move(0.05)"); await app.shot("fire"); await thrown(app, "for (let i = 0; i < 400 && !(t.live.state.on && t.live.state.y > 300); i++) t.live.move(0.03)"); const c = await thrown(app, "return { x: t.live.state.x, y: t.live.state.y }"); check(c.y > 299, "no capsule comes down: " + JSON.stringify(c)); await app.shot("capsule");
  await app.show("open", c.x, c.y + 190); await app.until(() => window.shahzad.game.test.live.state.got, null, "the hand does not catch it"); await app.wait(700); await app.shot("caught");
  await thrown(app, "t.choose('heli')"); await app.show(null); await app.until(() => window.shahzad.game.debug().name === "heli" && !window.shahzad.game.debug().live, null, "no helicopter", 9000); await app.wait(700); await thrown(app, "t.fill()"); await app.until(() => window.shahzad.game.debug().live, null, "the helicopter stays a model"); await app.wait(300); await thrown(app, "for (let i = 0; i < 90; i++) t.live.move(0.05)"); await app.show("point", 290, 620); await app.until(() => { const c = window.shahzad.game.test.live.state; return c.x > 255 && c.y > 480; }, null, "it does not follow the finger", 6000); await app.shot("flies");
});

/* ---------- Matka ---------- */
// a finger goes to the wet wall, leads it to the line and along it, until everything has its shape (or for so many steps)
const shapes = (app, steps = 400) => app.page.evaluate(async (steps) => {
  const G = window.shahzad.game, t = G.test, nap = (ms) => new Promise((k) => setTimeout(k, ms)); let y = 0; for (let i = 0; i < steps && G.debug().phase === "shape"; i++) { const o = t.open(y); if (o < 0) { await nap(30); continue; } if (!G.debug().hold) { const [x, q] = t.wall(o); await window.__show("point", x, q); await nap(160); if (!G.debug().hold) continue; } const [x, q] = t.line(o); await window.__glide(x, q, 40); y = o; }
}, steps);
const paints = (app) => app.page.evaluate(async () => { const G = window.shahzad.game, t = G.test, nap = (ms) => new Promise((k) => setTimeout(k, ms)); for (let i = 0; i < 400 && G.debug().phase === "paint"; i++) { const n = G.debug().bands.findIndex((b) => b < 1); if (n >= 0) await window.__show("point", ...t.row(n)); await nap(60); } });
const potter = (app, phase, what, ms = 25000) => app.until((p) => window.shahzad.game.debug().phase === p, phase, what || `it never comes to "${phase}"`, ms);
test("matka: the clay goes with the finger to the line, a row is painted, the fire hardens it, flowers come and the level is won", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("point", 340, 690); await level(app, 2); await potter(app, "shape"); const r0 = await thrown(app, "return Array.from(t.clay().r)"); await shapes(app, 26); await app.shot("half"); const r1 = await thrown(app, "return Array.from(t.clay().r)"); check(r1.some((v, i) => Math.abs(v - r0[i]) > 0.03), "the clay does not follow the finger");
  await shapes(app); await potter(app, "paint", "the shape is never right"); await app.until(() => { const c = window.shahzad.game.test.clay(); return Math.max(...Array.from(c.r).map((v, i) => Math.abs(v - c.T[i]))) < 0.03; }, null, "it does not become the shape of the line"); await app.show("point", 340, 700); await app.wait(300); await app.shot("shape"); await paints(app); await potter(app, "fire", "the row is not painted all the way round"); await app.wait(500); await app.shot("fire"); await potter(app, "show"); await app.wait(1300); await app.shot("flowers");
  await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "it is not won", 25000); check((await far(app)).stars >= 1, "no star"); await app.until(() => window.shahzad.game.debug().lv.page === "won", null, "no stars are shown", 25000); await app.shot("won"); await app.until(() => window.shahzad.game.debug().lv.n === 3, null, "the next level does not begin", 25000); await app.until(() => window.shahzad.game.debug().shelf === 1, null, "the pot does not go to the front of the table", 9000); await app.wait(900); await app.shot("next");
});
test("matka: a hand that lies elsewhere or only passes changes nothing, neither does one inside the clay", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("point", 340, 690); await level(app, 4); await potter(app, "shape"); await app.wait(1500); const now = () => thrown(app, "return Array.from(t.clay().r).map((v) => +v.toFixed(3)).join()"), r0 = await now(); await app.show("point", 380, 420); await app.wait(700); check(r0 === (await now()), "a finger beside the wheel moved the clay");
  await app.show(null); await app.wait(500); await app.show("point", 206, 520); await app.wait(700); check(r0 === (await now()), "a finger in the middle moved the clay"); await app.show("point", 60, 330); await app.glide(380, 700, 130); await app.wait(300); const r1 = await now(); check(r1.split(",").every((v, i) => Math.abs(v - r0.split(",")[i]) < 0.09), "a hand that only passes by leaves a deep dent");
});
test("matka: three pots one after the other, the coins fall into the money box, all ten can be made", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("point", 340, 690); await level(app, 5); for (let i = 0; i < 3; i++) { await app.until((i) => { const d = window.shahzad.game.debug(); return d.which === i && d.phase === "shape"; }, i, `pot ${i + 1} does not come`, 25000); if (i === 1) { await app.wait(300); await app.shot("second"); } await thrown(app, "t.shape()"); }
  await app.until(() => window.shahzad.game.debug().lv.state === "won", null, "three pots do not win the level", 25000); check((await game(app)).shelf === 2, "the first two do not stand on the table"); await level(app, 6); await potter(app, "shape"); await thrown(app, "t.shape()"); await potter(app, "paint"); await thrown(app, "t.paint()"); await potter(app, "show"); await app.wait(900); await app.shot("coins"); const all = await thrown(app, "return t.IDS"); for (const id of all) { await thrown(app, `t.make("${id}", 2, 1, 4); t.finish()`); await app.wait(160); } check((await game(app)).phase === "show", "a pot does not do what it should at the end");
});
test("matka: from memory: the shape is seen for a moment, then only what is right shines; when the time is up the clay sinks down", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("point", 340, 690); await level(app, 10); await potter(app, "shape"); check((await game(app)).still, "the time runs while one looks at the shape"); await app.shot("look"); await app.until(() => !window.shahzad.game.debug().still, null, "the shape never goes away", 9000); await app.wait(700); await app.shot("gone"); await shapes(app, 40); check((await game(app)).n > 6, "nothing gets right from memory"); await app.shot("some");
  await thrown(app, "t.lv.test.seconds(0.4)"); await app.until(() => window.shahzad.game.debug().phase === "flop", null, "the time does not run out", 9000); await app.wait(500); await app.shot("sinks"); await app.until(() => window.shahzad.game.debug().lv.page === "lost", null, "it is not lost", 9000);
});
test("matka: free play: the wall goes in and out and up, rows wherever one likes, the fire button, and the pots are kept", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show("point", 340, 700); const b = await spots(app); await app.show("point", ...b[0]); await app.until(() => window.shahzad.game.debug().free, null, "the button does not lead to free play"); await app.show("point", 340, 700); await potter(app, "free"); const put = async (y, dx, dy = 0) => { const [x, q] = await thrown(app, `return t.wall(${y})`); await app.show("point", x, q); await app.wait(220); await app.glide(x + dx, q + dy, 350); await app.wait(250); };
  const r0 = await thrown(app, "return t.clay().r[20]"); await put(0.5, 44); const r1 = await thrown(app, "return t.clay().r[20]"); check(r1 > r0 + 0.08, `the wall does not go out: ${r0} ${r1}`); await put(0.8, -22); await put(0.98, 4, -62); const h = (await game(app)).h; check(h > 1.08, "the clay does not go up with the finger: " + h); await app.shot("shape");
  const c = await spots(app); await app.show("point", ...c[2]); await app.until(() => window.shahzad.game.debug().mode === "paint", null, "the brush button does nothing"); const at = await thrown(app, "return t.row ? [206, t.wall(0.5)[1] + 24] : 0"); await app.show("point", ...at); await app.until(() => window.shahzad.game.debug().bands.some((v) => v >= 1), null, "no row is painted", 9000); await app.shot("row"); await app.show("point", ...c[3]); await potter(app, "fire", "the fire button does nothing"); await app.show("point", 340, 700); await app.until(() => window.shahzad.game.debug().shelf === 1, null, "it does not go to the table", 25000); await app.wait(1000); await app.shot("kept");
  await app.page.evaluate(() => document.querySelector("#home-btn, #back, [data-home]")?.click()); const k = await app.page.evaluate(() => JSON.parse(localStorage.getItem("shahzad.matka"))); check(k.shelf.length === 1 && k.free, "it is not kept: " + JSON.stringify(k).slice(0, 80));
});
test("matka: without a hand a drawn one shows how it goes, nothing of that counts, and a real hand gets a fresh lump", "matka", async (app) => {
  await app.until(() => window.shahzad.game.debug().ready, null, "it did not load"); await app.show(null); await app.until(() => window.shahzad.game.debug().pilot, null, "no drawn hand comes", 25000); await app.until(() => window.shahzad.game.debug().n > 20, null, "the drawn hand does not shape the clay", 25000); await app.shot("shows"); await app.show("point", 340, 690); await app.until(() => { const d = window.shahzad.game.debug(); return !d.pilot && d.phase === "shape" && d.n < 12; }, null, "the player gets no lump of their own", 25000); const d = await game(app); check(d.lv.bar > 0.95 && d.lv.goals[0] === 1, "what the drawn hand made counts: " + JSON.stringify(d.lv));
});

main();

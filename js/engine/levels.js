// Levels, the same in every game: at the top the number of the level and a bar with three stars, a big number when a level
// begins, gold stars when it is won, then the next one by itself, and a page with all levels. A game says what a level asks for:
//
//   const lv = levels("phal", { name: "Phal Kaato", begin(n) { ... } });        begin sets the game up for level n
//   await lv.open()          in the game's open(), when everything else is there; it calls begin
//   lv.time(40)              the bar runs out within 40 seconds and the stars go out on the way. Empty: lost. The time waits while there is no hand
//   lv.earn([5, 9, 14])      or: the bar fills with every lv.add(), a star lights up at each of the three numbers. The third wins at once, lv.done() ends it before
//   lv.keep()                or: three stars from the start, lv.slip() takes one away, lv.fill(k) moves the bar
//   lv.count(9, 5, 7)        or: nine tries. lv.spend() after one that did not end the level: the third star goes out after the fifth, the second after the seventh
//   lv.goals([{ n: 5, icon(x, y, size, dt) {} }])       what is still to be done, small under the bar; lv.got(0, x, y) sends one of it there, lv.back(0) takes one away again.
//                            left: 120 among the options of levels(): so many pixels are taken by the game's own buttons there
//                            stock: true = something that is used up instead (lv.use(1)), rival: true = what the other one still has to do
//   lv.lives(3, icon), lv.hurt()                          how many mistakes are left
//   lv.rest(true)            no levels for a while (two people play against each other)
//   lv.win() / lv.lose()     the page with the stars comes; after it begin is called again
//   lv.frame(dt)             last in every picture, before end()
//   lv.ready                 the big number is gone: the first thing may come. lv.playing: false as soon as the level is decided. lv.paused: the map is open in the middle of a level
import { hud, el, ui, layoutChanged } from "./ui.js";
import { ptr } from "./pointer.js";
import { link } from "./assets.js";
import { stage, draw, glow, drop, region, paint } from "./gl.js";
import { openScore, closeScore, number } from "./score.js";
import { burst, SHRED } from "./parts.js";
import { read, write, put, total as starsInAll } from "./progress.js";
import { EACH, waiting, ready as nextGift, box as giftBox, complete } from "./tohfa.js";
import { loadVoice, say } from "./voice.js";
import * as sfx from "./sfx.js";
import { buzz, tracker } from "../core.js";

const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, PARTY = [0xff2f55, 0xffc21c, 0x25c86a, 0x2a8bff, 0xff7ac0, 0xffffff];
const PAGE = 20, WAIT = 2;                           // levels on one page of the map; seconds until the next level begins by itself. Five were far too many: in short levels somebody waited longer than they played (tools/khiladi/pace.js)
let SHOW = 1.25;                                      // how long the big number stands: a moment longer when a game has just been opened
/** A phone that sees the hand late and seldom gets more time for the same level: 1 on a quick phone, up to 1.35 on a very slow one. */
const patience = () => 1 + 0.35 * clamp(((tracker.latency || 0) + ptr.every * 500 - 90) / 150, 0, 1);
const CLOCK = [0.14, 0.38, 0.62];                     // where on the bar the three stars sit while the time runs. The first one stays lit until the end
const SHAPES = { again: "M19.5 8.5A8 8 0 1 0 20 14M20 3.5v5h-5", next: "M8.5 5.2v13.6L19 12z", map: "M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18" };
const NAMES = ["star", "star0", "badge", "badge0", "lock"];

export function levels(id, o) {
  const key = typeof id === "function" ? id : () => id;                       // a game with several rows of levels gives a function that says which one is on
  let alive = false, pics = null, tick = null, plate = null, top = null, badge = null, bar = null, fill = null, marks = [], y0 = 96, timers = [], page = null, dot = null, auto = null, anew = null, intro = null;
  let n = 1, fails = 0, state = "", mode = "", begun = 0, k = 0, shown = 0, last = "", lit = 0, value = 0, steps = [1, 1, 1], total = 1, left = 1, runs = false, away = 0, beat = 0, wants = [], flying = [], lives = null, run = { n: 0, t: 9, x: 0, y: 0, show: 9 }, opened = true, gift = 0, had = 0, coming = null;
  const later = (s, f) => { const t = setTimeout(() => { timers = timers.filter((q) => q !== t); if (alive) f(); }, s * 1000); timers.push(t); return t; }, quiet = () => { timers.forEach(clearTimeout); timers = []; auto = anew = null; };
  const pic = (name, cls = "") => `<img class="${cls}" src="${pics[name]}" alt="" draggable="false">`, again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };

  /* ---------- the bar at the top ---------- */
  function build() {
    top = el("div.lv-top"); badge = el("button.lv-badge", { label: "Levels", html: pic("badge") + "<b></b>" }, top); badge.addEventListener("click", (e) => { e.stopPropagation(); if (state !== "play" || page) return; sfx.pop(1); map(); });
    bar = el("div.lv-bar", { html: "<u><i></i></u>" }, top); fill = bar.querySelector("i"); marks = [0, 1, 2].map(() => el("s", { html: pic("star0") + pic("star", "on") }, bar)); place();
  }
  /** Between the buttons of the app, whichever of them are there. */
  function place() {
    if (!top) return; const at = (q) => document.querySelector(q)?.getBoundingClientRect(), a = at("#back"), b = [at("#torch"), at("#flip")].filter((r) => r && r.width); top.style.left = Math.round((a?.right || 60) + 8) + "px"; top.style.right = Math.round(innerWidth - Math.min(innerWidth - 14, ...b.map((r) => r.left)) + 10) + "px"; const r = bar.getBoundingClientRect(); y0 = r.bottom + 38; top.classList.toggle("tight", r.width < 170);
  }
  function star(i, on, loud = true) {
    const e = marks[i]; e.classList.toggle("on", on); if (!loud) return; again(e, "hit"); if (!on) { sfx.starOut(); return; }
    const r = e.getBoundingClientRect(); sfx.star(i); buzz(25); burst(r.left + r.width / 2, r.top + r.height / 2, 14, 300, [0xffd24a, 0xfff4c8], { life: 0.6, size: 2.4, g: 300 });
  }
  const shine = () => { top.dataset.lit = lit; };
  function setUp(kind, at, stars, v) { mode = kind; top.dataset.kind = kind; marks.forEach((e, i) => { e.style.left = at ? (at[i] * 100).toFixed(1) + "%" : ""; star(i, i < stars, false); e.classList.remove("hit"); }); lit = stars; k = shown = v; bar.classList.remove("hurry"); shine(); }

  /* ---------- a level ---------- */
  function start(m) {
    quiet(); shut(); SHOW = opened ? 1.25 : 0.9; opened = false; run = { n: 0, t: 9, x: 0, y: 0, show: 9 }; if (m !== n) fails = 0; n = clamp(m, 1, read(key()).at); state = "play"; begun = beat = away = 0; runs = api.hold = false; wants = []; flying = []; lives = null; badge.lastChild.textContent = n; badge.classList.toggle("long", n > 99); setUp("none", null, 0, 0);
    intro?.remove(); o.begin(n); const e = intro = el("div.lv-intro" + (wants.length || lives ? ".more" : ""), { html: `<span>Level</span><b>${n}</b>`, style: `animation-duration:${(SHOW + 0.35).toFixed(2)}s` }); sfx.level(); later(SHOW + 0.35, () => e.remove());
  }
  function finish(won, stars, delay) {
    if (state !== "play") return; if (page) shut(); state = won ? "won" : "lost"; bar.classList.remove("hurry"); const s = won ? clamp(stars, 1, 3) : 0;
    if (won) { fails = 0; had = starsInAll(); write(key(), n, s); coming = null; link("things/gift.webp").catch(() => {}); if (waiting()) nextGift().then((g) => { coming = g; }).catch(() => {}); sfx.hitBig(); buzz(60); if (!o.quiet) say("wah" + (1 + ((Math.random() * 5) | 0)), 0.25); paper(30); } else fails++;
    later(delay, () => result(won, s));
  }

  /** Coloured paper from both sides. */
  const paper = (m) => { for (const q of [-1, 1]) burst(stage.W / 2 + q * stage.W * 0.45, stage.H * 0.68, m, 1150, PARTY, { life: 2.3, size: 4.6, kind: SHRED, g: 460, drag: 1.3, dir: -1.57 - q * 0.36, spread: 0.7 }); };

  /* ---------- the pages ---------- */
  function open(cls) { shut(); ui.panel = true; top.classList.toggle("off", cls === "map"); page = el("div.lv-page." + cls); dot = el("i.lv-dot", {}, page); layoutChanged(); return page; }
  function shut() { auto = anew = null; top?.classList.remove("off"); if (page) { page.remove(); page = dot = null; layoutChanged(); } ui.panel = false; }
  /** careful: only a pointing finger presses it. A hand that rests in the middle after a level has opened the map or begun the same level again without meaning to. */
  const press = (name, label, f, parent, careful = false) => el("button.lv-btn." + name, { point: careful, air: () => { sfx.pop(1.15); f(); }, label, html: `<svg viewBox="0 0 24 24"><path d="${SHAPES[name]}"/></svg>` }, parent);
  function result(won, s) {
    const p = open(won ? "won" : "lost"), mid = el("div.lv-mid", {}, p); if (won) el("div.lv-rays", {}, mid); el("div.lv-name", { html: `Level <b>${n}</b>` }, mid);
    const row = el("div.lv-stars", {}, mid), all = [0, 1, 2].map(() => el("s", { html: pic("star0") + pic("star", "on") }, row)), line = el("div.lv-row", {}, mid); press("map", "Levels", () => map(), line, true);
    if (won) { const t = 0.3 + s * 0.24; byItself(press("next", "Next", () => start(n + 1), line), t + (coming ? 3.1 : 0)); tohfa(mid, t); press("again", "Again", () => start(n), line, true); all.slice(0, s).forEach((e, i) => later(0.16 + i * 0.24, () => { e.classList.add("on"); sfx.star(i); buzz(35); sparks(e); if (i === 2) paper(24); })); }
    else { byItself(press("again", "Again", () => start(n), line), 0.5).classList.add("big"); el("span.lv-btn.none", {}, line); sfx.fail(); }
  }
  /** Under the buttons: how near the next gift is (tohfa.js). When it is there the box comes where the stars were and opens by itself. */
  function tohfa(mid, t) {
    if (complete()) return; const all = starsInAll(), from = coming && all - had < 1 ? EACH : had % EACH, to = coming ? EACH : all % EACH, e = el("div.lv-gift", { html: `<img class="bx" alt="">` }, mid); link("things/gift.webp").then((u) => { e.firstChild.src = u; }).catch(() => {});
    const dots = Array.from({ length: EACH }, (_, i) => el(i < Math.min(from, to) ? "s.had" : "s", { html: pic("star0") + pic("star", "on") }, e)); for (let i = from, j = 0; i < to; i++, j++) later(t + 0.1 + j * 0.13, () => { dots[i].classList.add("on"); sfx.tick(); });
    if (coming) { const g = coming; coming = null; later(t + 0.5, () => { if (state !== "won" || !mid.isConnected) return; e.classList.add("full"); mid.classList.add("gift"); const b = giftBox(el("div.lv-tohfa", {}, mid), g); later(0.72, () => { if (b.e.isConnected) { b.open(); later(0.5, () => paper(12)); } }); }); }
  }
  /** Light flies off a star: a few small pieces that only move, which costs a phone nothing. */
  function sparks(e) { for (let i = 0; i < 9; i++) { const q = document.createElement("i"), a = (i / 9) * 6.283 + Math.random() * 0.5, d = 58 + Math.random() * 46; q.style.setProperty("--x", (Math.cos(a) * d).toFixed(0) + "px"); q.style.setProperty("--y", (Math.sin(a) * d).toFixed(0) + "px"); e.append(q); } }
  /** The ring around a button fills up, then it is pressed by itself. A finger on any button stops that, and when it is gone the ring begins again. */
  function byItself(b, wait) {
    const r = document.createElement("div"); r.className = "lv-ring"; r.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>'; r.style.animationDelay = wait + "s"; r.firstChild.style.setProperty("--wait", WAIT + "s"); r.firstChild.style.setProperty("--late", wait + "s"); b.append(r);
    const t = later(wait + WAIT, () => b.click()); anew = null; auto = () => { auto = null; clearTimeout(t); r.remove(); anew = () => byItself(b, 0.5); }; return b;
  }
  function map(at = Math.floor((n - 1) / PAGE)) {
    const me = read(key()), pages = Math.ceil((me.at + 1) / PAGE), p = open("map"); at = clamp(at, 0, pages - 1); quiet();
    el("div.lv-head", { html: `<b>${o.name || ""}</b><span>${pic("star")}${me.stars.reduce((a, b) => a + b, 0)}</span>` }, p); const grid = el("div.lv-grid", {}, p);
    for (let i = at * PAGE + 1; i <= (at + 1) * PAGE; i++) {
      const free = i <= me.at, s = me.stars[i - 1] || 0, b = el("button.lv-cell" + (free ? "" : ".shut") + (i === me.at ? ".new" : ""), { point: true, air: free ? () => { sfx.pop(1.15); start(i); } : null, label: "Level " + i, html: pic(free ? "badge" : "badge0", "disc") + (free ? `<b class="${i > 99 ? "long" : ""}">${i}</b><span>${[0, 1, 2].map((j) => pic(j < s ? "star" : "star0")).join("")}</span>` : pic("lock", "lock")) }, grid); if (!free) b.disabled = true;
    }
    const line = el("div.lv-row", {}, p), side = (name, label, q) => { const b = press(name, label, () => map(q), line); if (q < 0 || q >= pages) b.classList.add("none"); }; side("left", "Back", at - 1); press("close", "Close", () => { if (state === "play") shut(); else start(state === "won" ? n + 1 : n); }, line); side("right", "More", at + 1);
  }

  /* ---------- every picture ---------- */
  function clock(dt) {
    if (mode !== "time" || state !== "play" || page || api.hold || begun < SHOW) return; if (ptr.on) { away = 0; runs = true; } else away += dt; if (!runs || away > 0.7) return;
    left = Math.max(0, left - dt); k = left / total; const s = CLOCK.filter((m) => k > m).length; while (lit > Math.max(1, s)) { star(--lit, false); shine(); }
    if (left <= 0) { star(0, false); lit = 0; shine(); if (o.over) o.over(); else api.lose(); return; } const c = left < 5.05 ? Math.ceil(left) : 0; if (c !== beat) { beat = c; bar.classList.toggle("hurry", !!c); if (c) sfx.second(); }
  }
  /** What is to be done and how many mistakes are left. At the start it stands big in the middle, then it flies up under the bar. */
  function row(dt) {
    if (!wants.length && !lives) return; const e = ease((begun - SHOW + 0.1) / 0.42), z = mix(1.85, 1, e) * (0.3 + 0.7 * ease(begun / 0.25)), y = mix(stage.H * 0.52, y0, e), gap = 10 * z, a = ease(begun / 0.2); let w = wants.reduce((s, q) => s + q.w * z + gap, -gap) + (lives ? (wants.length ? gap * 1.6 : gap) + lives.n * 31 * z : 0), x = Math.max(stage.W / 2 - w / 2, (o.left || 0) * e);
    const big = Math.min(1, (stage.W - 20) / w); if (big < 1) { x = Math.max(stage.W / 2 - (w * big) / 2, 10); } const Z = z * big;
    for (const q of wants) {
      q.x = x + 25 * Z; q.y = y; q.bump = Math.max(0, q.bump - dt * 3.4); q.done += ((q.left <= 0 ? 1 : 0) - q.done) * Math.min(1, dt * 9); const jump = Z * (1 + 0.32 * Math.sin(q.bump * 3.1416)), W = q.w * Z, d = String(q.left).length;
      draw(plate, x + W / 2, y, W * 1.057, 47 * Z, 0, 0.66 * a, q.side ? (q.left < (q.stock ? 3 : 1) ? 0xb3151c : q.rival ? 0x123a72 : 0x0a0f18) : q.left <= 0 ? 0x128a43 : 0x0a0f18); q.icon(q.x, y, 36 * jump, dt); if (q.left <= 0 && !q.side) draw(tick, x + W - 24 * Z, y, 27 * jump * (0.5 + 0.5 * q.done), null, 0, q.done); else number(q.left, x + W - (13 + 8 * d) * Z, y + 1.5 * Z, 33 * jump, a); x += W + gap * big;
    }
    if (lives) { if (wants.length) x += gap * 0.6 * big; lives.bump = Math.max(0, lives.bump - dt * 2.6); for (let i = 0; i < lives.n; i++) lives.icon(x + 15.5 * Z, y, 27 * Z * (i === lives.left ? 1 + 0.55 * Math.sin(lives.bump * 3.1416) : 1), i < lives.left, dt), (x += 31 * Z); }
  }
  function fly(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i], q = wants[f.i]; f.t += dt / 0.5; if (!q) { flying.splice(i, 1); continue; }
      if (f.t >= 1) { flying.splice(i, 1); if (!q.left) continue; q.left--; q.bump = 1; if (!q.rival) sfx.ding(q.left ? 4 : 9); burst(q.x, q.y, 8, 200, [f.rgb, 0xffffff], { life: 0.4, size: 2, g: 200 }); if (!q.left) buzz(20); if (state === "play" && !wants.some((w) => w.left > 0 && !w.side)) o.all?.(); continue; }
      if (f.t < 0) continue; const e = ease(f.t), cx = f.x + (q.x - f.x) * 0.15, cy = Math.min(f.y, q.y) + Math.abs(f.y - q.y) * 0.2; for (let j = 5; j >= 0; j--) { const t = Math.max(0, e - j * 0.035), v = 1 - t; glow(v * v * f.x + 2 * v * t * cx + t * t * q.x, v * v * f.y + 2 * v * t * cy + t * t * q.y, 19 - j * 2.3, j ? f.rgb : 0xffffff, 0.8 - j * 0.12); }
    }
  }
  /** One thing right after the other: a number that grows, higher and higher sounds, and a little time back from the third on. */
  function counted(x, y) {
    run.n = run.t < 2.4 ? run.n + 1 : 1; run.t = 0; if (run.n < 2) return; run.x = clamp(x, 70, stage.W - 70); run.y = clamp(y - 46 - (o.above || 0), y0 + 122, stage.H - 120); run.show = 0; sfx.ding(Math.min(12, 3 + run.n * 2)); if (run.n > 2) { buzz(18); burst(run.x, run.y, 6 + 2 * Math.min(8, run.n), 260, PARTY, { life: 0.6, size: 2.6, g: 320 }); if (mode === "time" && gift > 0) { const g = Math.min(gift, 0.3 * (run.n - 1), 1.2); gift -= g; api.more(g); } }
  }
  function streak(dt) {
    run.t += dt; run.show += dt; const t = run.show, life = 0.95; if (t > life || run.n < 2) return; const pop = t < 0.13 ? mix(0.4, 1.25, ease(t / 0.13)) : t < 0.24 ? mix(1.25, 1, ease((t - 0.13) / 0.11)) : 1, a = ease((life - t) / 0.3), size = (54 + 7 * Math.min(7, run.n)) * pop;
    number("×" + run.n, run.x, run.y - 34 * ease(t / life), size, a, -0.07, [0xffffff, 0xffe27a, 0xffc62e, 0xff9a3c, 0xff6a4d][Math.min(4, run.n - 2)]);
  }
  function frame(dt) {
    if (!top) return; if (state !== "play" || !page) begun += dt; clock(dt); shown += (k - shown) * Math.min(1, dt * (mode === "time" ? 20 : 8)); const v = (shown * 100 - 100).toFixed(1); if (v !== last) { last = v; fill.style.transform = `translateX(${v}%)`; }
    row(dt); fly(dt); if (!o.calm) streak(dt); if (dot) { dot.style.opacity = ptr.on ? 1 : 0; if (ptr.on) dot.style.transform = `translate(${ptr.x.toFixed(1)}px,${ptr.y.toFixed(1)}px)`; if (auto && ui.over) auto(); else if (anew && !ui.over) anew(); }
  }

  const api = {
    hold: false,                                       // true: the time waits, because the game is showing something
    get n() { return n; }, get playing() { return state === "play" && !page; }, get paused() { return state === "play" && !!page; }, get ready() { return state === "play" && !page && begun > SHOW; }, get stars() { return lit; }, get left() { return left; }, get value() { return value; }, get fails() { return fails; }, get y() { return y0; },
    get late() { return (patience() - 1) / 0.35; },                    // 0 to 1: how slowly this phone sees the hand
    get up() { return state === "play" ? ease((begun - SHOW + 0.1) / 0.42) : 1; },                      // 0 to 1: what stood big in the middle at the start flies to its place
    async open() {
      alive = opened = true; loadVoice("wah"); const got = await Promise.all(NAMES.map((p) => link(`level/${p}.webp`))); if (!alive) return; pics = Object.fromEntries(NAMES.map((p, i) => [p, got[i]])); openScore();
      plate = region(paint(148, 94, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.roundRect(4, 4, 140, 86, 30); c.fill(); }), { mip: true }); tick = region(paint(64, 64, (c) => { c.strokeStyle = "#fff"; c.lineWidth = 11; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(12, 34); c.lineTo(27, 49); c.lineTo(53, 17); c.stroke(); }), { mip: true });
      build(); document.addEventListener("shahzad:camera", place); start(read(key()).at);
    },
    close() { if (!alive) return; alive = false; quiet(); ui.panel = false; page = dot = top = null; state = ""; document.removeEventListener("shahzad:camera", place); if (plate) { drop(plate); drop(tick); plate = tick = null; closeScore(); } wants = []; flying = []; lives = null; fails = 0; },
    resize: place, frame, start, map,
    /** Somebody who loses the same level again and again gets more time. */
    time(s) { total = left = s * (1 + 0.15 * Math.min(4, fails)) * patience(); gift = total * 0.1; setUp("time", CLOCK, 3, 1); },
    more(s) { if (mode !== "time" || state !== "play") return; left = clamp(left + s, 0.05, total); k = left / total; again(bar, s > 0 ? "gain" : "loss"); const m = CLOCK.filter((q) => k > q).length; while (lit < m) { star(lit++, true); shine(); } },
    earn(m) { steps = m; value = 0; setUp("earn", m.map((q) => (q / m[2]) * 0.95), 0, 0); }, add(v = 1) { if (mode !== "earn" || state !== "play") return; value += v; k = Math.min(1, value / steps[2]); while (lit < 3 && value >= steps[lit]) { star(lit++, true); shine(); } if (lit === 3) api.win(1.1); },
    count(all, three, two) { total = left = all; setUp("count", [0.1, Math.max(0.26, (all - two) / all), Math.max(0.42, (all - three) / all)], 3, 1); steps = [0, two, three]; }, spend() { if (mode !== "count" || state !== "play") return; left = Math.max(0, left - 1); k = left / total; while (lit > 1 && total - left >= steps[lit - 1]) { star(--lit, false); shine(); } if (!left && lit) { star(0, false); lit = 0; shine(); } },
    keep() { setUp("keep", null, 3, 0); }, slip() { if (lit > 0) { star(--lit, false); shine(); } return lit; }, fill(v) { k = clamp(v, 0, 1); },
    goals(list) { wants = list.map((q) => ({ ...q, left: q.n, side: !!(q.stock || q.rival), bump: 0, done: 0, x: 0, y: 0, w: 65 + 17 * String(q.n).length })); }, got(i, x, y, rgb = 0xffd24a, delay = 0) { flying.push({ i, x, y, t: -delay / 0.5, rgb }); if (!o.calm && state === "play" && wants[i] && !wants[i].side) counted(x, y); }, get run() { return run.t < 2.4 ? run.n : 0; }, combo(x, y, n) { if (o.calm || state !== "play") return; if (n) { run.n = n - 1; run.t = 0; } counted(x, y); }, use(i, m = 1) { const q = wants[i]; if (q) { q.left = Math.max(0, q.left - m); q.bump = 1; } }, back(i, m = 1) { const q = wants[i]; if (q) { q.left += m; q.bump = 1; } }, need(i) { return wants[i] ? wants[i].left - flying.filter((f) => f.i === i).length : 0; }, get goal() { return wants; },
    lives(m, icon) { lives = { n: m, left: m, icon, bump: 0 }; }, hurt() { if (lives && lives.left > 0) { lives.left--; lives.bump = 1; } return lives ? lives.left : 0; }, get life() { return lives ? lives.left : 0; },
    /** Two people play against each other: no bar, no goals. False: back to the level where it stopped, from its beginning. */
    rest(on) { if (!alive) return; if (on) { quiet(); shut(); intro?.remove(); state = "rest"; mode = "none"; wants = []; flying = []; lives = null; top.classList.add("gone"); } else { top.classList.remove("gone"); start(n); } },
    done(delay = 0.8) { finish(lit > 0, lit, delay); }, win(delay = 1.1, s = Math.max(1, lit)) { finish(true, s, delay); }, lose(delay = 0.7) { finish(false, 0, delay); },
    debug: () => ({ n, state, playing: api.playing, ready: api.ready, bar: +k.toFixed(3), stars: lit, value, goals: wants.map((q) => q.left), lives: lives ? lives.left : null, page: page ? page.className.replace("lv-page ", "") : "", fails, seconds: +left.toFixed(1), run: run.n }),
    test: { seconds(s) { left = s; runs = true; begun = 9; }, now() { begun = 9; }, put(at, all) { put(key(), at, all); start(at); } },
  };
  return api;
}

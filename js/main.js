import { view, startCamera, stopCamera, cameraOn, cameraWell, loadTracker, tracker, audio, light, setTorch, sharpness, hand } from "./core.js";
import { VERSION } from "./version.js";
import { TEXTS } from "./files.js";
import { find } from "./catalog.js";
import { buildHome, played } from "./home.js";
import { bytes, link, bringAll } from "./engine/assets.js";
import { guide } from "./kaise.js";
import { openStage, stage, canvas } from "./engine/gl.js";
import { loadHand3d, handComing } from "./engine/hand3d.js";
import { openEdge } from "./engine/edge.js";
import { ptr, track, resetPointer } from "./engine/pointer.js";
import { airTouch, clearHud } from "./engine/ui.js";
import { quality, startQuality, setLevel, enter as qualityFor, leave as learned, tick as watchSpeed, rest, watchScreen, twice } from "./engine/quality.js";
import { log, opening as logOpening, ready as logReady, frame as logFrame, closed as logClosed, showCheck } from "./check.js";

if (TEXTS.css) { const e = document.createElement("style"); e.textContent = TEXTS.css; document.head.append(e); }        // the finished app brings its own looks
const $ = (s) => document.querySelector(s), fx = $("#fx");
let active = null, opening = 0;
const app = (window.shahzad = { ptr, quality, setLevel, stage, tracker, log, guide });
startQuality();

/* ---------- ready before anybody asks ---------- */
// The camera and the hand tracker need a second or two each. They start with the app, so that a game that is chosen can begin at once. In a browser the camera waits until it is allowed.
const native = !!window.ShahzadNative, fonts = (async () => { try { const f = new FontFace("Baloo", await bytes("fonts/baloo2-700.woff2"), { weight: "400 900" }); document.fonts.add(await f.load()); } catch {} })();
log.mark("app"); if (!window.__demo) loadTracker().then(() => log.mark("tracker"), () => {});
async function early() { if (!native) try { if ((await navigator.permissions.query({ name: "camera" })).state !== "granted") return; } catch { return; } if (cameraOn()) return; await startCamera(view.facing); log.mark("camera"); }
early().catch(() => {});
// Nobody plays for a while: the camera goes off, and on again with the first touch.
let touched = performance.now(); addEventListener("pointerdown", () => { touched = performance.now(); if (!active && !cameraOn()) early().catch(() => {}); }, true); addEventListener("scroll", () => { touched = performance.now(); }, true);
setInterval(() => { if (!active && cameraOn() && performance.now() - touched > 90000) stopCamera(); }, 5000);

// Every game needs the stage, and nearly every one the hand that shows how it goes. Both are made ready while somebody still looks at the home screen, in small steps and never while a finger moves on it.
let ready = 0;
async function prepare() {
  // The cut-out of the hand waits while somebody plays a game that doesn't need it, or that game would stop for a moment.
  const calm = async () => { do await new Promise((k) => setTimeout(k, 200)); while (!active && performance.now() - touched < 900); return !active; };
  try { if (ready < 1 && (await calm())) { openStage(); ready = 1; } if (ready === 1 && (await calm())) { ready = 2; await loadHand3d(); } if (ready === 2 && (await calm())) { ready = 3; await openEdge(async () => { do await new Promise((k) => setTimeout(k, 60)); while (active ? !stage.camera : performance.now() - touched < 900); }); } } catch { ready = Math.min(ready, 1); }
}

/* ---------- opening things ---------- */
// The robot and the keyboard draw for themselves. Everything else is a game on the shared stage.
const OLD = {
  kb: async () => (await import("./keyboard.js")).createKeyboard($("#kbMode"), fx),
  robot: async () => { window.__three ||= await import("three"); return (await import("./robot.js")).createRobot($("#rbMode"), $("#gl"), fx); },
};
// They keep their look. Only a phone that can't keep up with them gets them a little less sharp, and remembers it.
const SHARP = [1.5, 1.25, 1, 0.8]; let soft = 0, gaps = [], lastT = 0, waitT = 0;
try { soft = Math.min(3, +localStorage.getItem("shahzad.soft") || 0); } catch {}
sharpness(SHARP[soft]);
function watchOld(now) {
  const gap = now - lastT; lastT = now; if (now < waitT || gap > 400) return; gaps.push(gap); if (gaps.length < 120) return;
  const mid = gaps.sort((a, b) => a - b)[60]; gaps = []; if (mid < 24 || soft > 2) return;
  sharpness(SHARP[++soft]); waitT = now + 1500; try { localStorage.setItem("shahzad.soft", soft); } catch {} dispatchEvent(new Event("resize"));
}
async function load(entry) {
  if (entry.mode) {
    const m = (app[entry.mode] ||= await OLD[entry.mode]());
    return { enter() { gaps = []; waitT = performance.now() + 4000; return m.enter(); }, exit: m.exit, frame(now) { m.frame(now); watchOld(now); } };
  }
  const g = await import(`./games/${entry.game}.js`); let last = 0;
  return {
    async enter() { qualityFor(entry.id); openStage(); canvas.hidden = false; fx.hidden = true; resetPointer(); last = performance.now(); app.game = g; await g.open(entry.opt || {}); last = performance.now(); },
    exit() { g.close(); clearHud(); canvas.hidden = true; fx.hidden = false; app.game = null; learned(); },
    frame(now) { const gap = now - last, dt = Math.min(0.05, Math.max(0.001, gap / 1000)); last = now; watchSpeed(now, gap); track(now, dt); airTouch(now, dt); g.frame(now, dt); },
    resize() { g.resize?.(); },
  };
}

/* camera choice on the home screen */
view.facing = "environment";   // always start on the back camera; the flip button switches for this session only
function paintCam() { document.querySelectorAll("[data-cam]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cam === view.facing)); }
document.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", async () => {
  view.facing = b.dataset.cam; paintCam();
  if (cameraOn()) try { await startCamera(view.facing); } catch {}
}));
paintCam();

/* ---------- from the home screen into a game ---------- */
// The picture of the game fills the screen at once and gives way when the game is there, so nobody ever looks at something empty.
const cover = $("#cover"); let coverT = 0;
function lift(entry) { clearTimeout(coverT); const img = document.querySelector(`[data-go="${entry.id}"] img`), src = img?.src || ""; cover.querySelectorAll("img").forEach((i) => { i.src = src; }); cover.querySelector("b").textContent = entry.name; cover.hidden = false; cover.className = ""; void cover.offsetWidth; cover.className = "up"; }
function uncover() { if (cover.hidden) return; cover.className = "gone"; coverT = setTimeout(() => { cover.hidden = true; }, 340); }
/** The first pictures of a game take longer. Behind the cover nobody sees that: it goes when four of them came in time, one after the other. */
const settled = () => new Promise((k) => { const t0 = performance.now(); let last = 0, n = 0; const f = (t) => { n = last && t - last < 45 ? n + 1 : 0; last = t; n >= 4 || t - t0 > 1200 ? k() : requestAnimationFrame(f); }; requestAnimationFrame(f); });

const FAIL = { NotAllowedError: "Camera ki permission nahi mili. Phone ki Settings → Apps → Shahzad → Permissions mein Camera ko Allow karo.", camera: "Camera start nahi hua. Koi aur app camera use kar raha ho to use band karke dobara try karo.",
  net: "Ye abhi khula nahi. Internet dekho aur dobara dabao.", NoGL: "Is phone mein ye nahi chal payega. Baaki cheezein dabake dekho." };
function fail(what) { const err = $("#err"); uncover(); err.hidden = false; err.textContent = what; err.scrollIntoView({ block: "center" }); }
async function go(id) {
  audio(); const entry = find(id), turn = ++opening, t0 = performance.now(); $("#err").hidden = true; lift(entry); logOpening(id);
  const code = load(entry), cam = startCamera(view.facing).then(() => log.mark("camera")); code.catch(() => {}); cam.catch(() => {}); if (!window.__demo) loadTracker().catch(() => {});
  try { await cam; } catch (e) { return fail(FAIL[e.name] || FAIL.camera); }
  try { navigator.wakeLock?.request("screen").catch(() => {}); } catch {}
  let next; try { next = await code; } catch { return fail(FAIL.net); }
  if (turn !== opening) return;
  history.pushState({ m: 1 }, "");
  document.body.classList.remove("at-home"); $("#home").hidden = true; $("#bar").hidden = false;
  guide.close(); active?.exit(); active = next; opened = entry; played(id); tracker.rest = false;
  guide.tell(id); try { await active.enter(); } catch (e) {
    setTimeout(() => { throw e; }); if (active !== next) return; home(); return fail(FAIL[e.name] || FAIL.net);
  }
  if (active !== next) return; await Promise.race([handComing(), new Promise((k) => setTimeout(k, 1800))]); await settled(); if (active !== next) return; setTimeout(async () => { if (active !== next) return; $("#how").hidden = !guide.has(id); $("#how").classList.toggle("left", entry.game === "drawing"); if (guide.due(id)) { const shown = guide.open(entry); for (let i = 0; i < 300 && !guide.on && active === next; i++) await new Promise((k) => setTimeout(k, 16)); uncover(); await shown; if (active !== next) return; } logReady(); rest(600); uncover(); }, Math.max(0, 420 - (performance.now() - t0)));
}
let pendingUpdate = false, opened = null;
function home() {
  if (active) logClosed(); if (pendingUpdate) { location.replace(location.pathname + "?u=" + Date.now()); return; }
  opening++; guide.close(); $("#how").hidden = true; active?.exit(); active = null; tracker.rest = true; touched = performance.now(); uncover();
  document.body.classList.add("at-home"); $("#home").hidden = false; $("#bar").hidden = true; prepare();
}
const tiles = buildHome(go);
$("#back").addEventListener("click", home);
$("#how").addEventListener("click", async () => { const e = opened, was = active; if (!was || guide.on || !e) return; await guide.open(e, { asked: true }); if (active === was) rest(600); });
$("#flip").addEventListener("click", async () => { view.facing = view.facing === "user" ? "environment" : "user"; paintCam(); try { await startCamera(view.facing); } catch {} });
// Android back button inside the app returns to the home screen
addEventListener("popstate", () => { if (active) home(); });
let sizeT = 0; addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(() => active?.resize?.(), 120); });

$("#ver").textContent = "Version " + VERSION + (window.ShahzadNative ? " · " + window.ShahzadNative.source() : "");
$("#refresh").addEventListener("click", () => { location.replace(location.pathname + "?u=" + Date.now()); });
$("#check").addEventListener("click", showCheck);
// Fully automatic updates: check for a newer version every 30 seconds. The new app is brought to the phone first, then it starts by itself, or as soon as the game is over.
let fetching = false;
setInterval(async () => {
  if (fetching || pendingUpdate) return; fetching = true;
  try {
    const r = await fetch("js/version.js?t=" + Date.now(), { cache: "no-store" });
    const m = (await r.text()).match(/VERSION = "([^"]+)"/);
    if (m && m[1] !== VERSION) { await window.__bring?.(); if (active) pendingUpdate = true; else location.replace(location.pathname + "?u=" + Date.now()); }
  } catch {} fetching = false;
}, 30000);

/* ---------- opening: the name assembles out of code ---------- */
(function splash() {
  const el = $("#splash"), name = $("#spName"), cv = $("#splashRain"), c = cv.getContext("2d"), shown = Promise.all([tiles, fonts]).catch(() => {});
  // everything else comes to the phone while nobody plays
  const after = () => { log.mark("home"); prepare(); if (!window.__demo) { watchScreen(); const full = quality.level > 1; setTimeout(() => bringAll(() => !active && !document.hidden, (n) => n.startsWith(full ? "m1-" : "m2-")), 2500); } };
  if (/[?&]u=/.test(location.search)) { shown.then(() => { el.classList.add("done"); after(); }); return; }
  const G = "01<>/#$%&*+=ABCDEFアカサタナハマヤラワ", r = () => G[(Math.random() * G.length) | 0];
  cv.width = innerWidth; cv.height = innerHeight; const drops = Array.from({ length: Math.ceil(innerWidth / 14) }, () => Math.random() * -innerHeight);
  const rain = setInterval(() => {
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#00ff8c"; c.font = "14px Geist Mono, monospace";
    drops.forEach((y, i) => { c.fillText(r(), i * 14, y); drops[i] = y > cv.height + Math.random() * 300 ? 0 : y + 14; });
  }, 40);
  name.textContent = "SHAHZAD";
  setTimeout(() => { el.classList.add("slam"); try { navigator.vibrate && navigator.vibrate(60); } catch {} }, 150);
  Promise.all([shown, new Promise((k) => setTimeout(k, 1500))]).then(() => { el.classList.add("done"); after(); setTimeout(() => clearInterval(rain), 700); });
})();

const torchBtn = $("#torch");
document.addEventListener("shahzad:camera", () => { paintCam(); torchBtn.hidden = !light.canTorch; torchBtn.classList.toggle("on", light.torch); });
torchBtn.addEventListener("click", async () => { light.userTorch = !light.torch; await setTorch(!light.torch); });
// Has a game been open for a moment and the tracker still isn't there (the very first start, a slow phone), or the camera has stopped and is coming back, then a small ring turns. Otherwise there is nothing to wait for.
const ring = $("#loading"); let told = 0, turns = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (twice() && turns++ & 1) return;
  // one bad frame must not stop the app: report it and carry on
  if (active) { const t0 = performance.now(); try { guide.on ? guide.frame(now) : active.frame(now); } catch (e) { if (told++ < 3) setTimeout(() => { throw e; }); } logFrame(now, performance.now() - t0, hand.present); }
  const wait = !!active && ((!tracker.ready && !window.__demo) || !cameraWell()); if (ring.hidden === wait) ring.hidden = !wait;
}
requestAnimationFrame(loop);

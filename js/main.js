import { view, startCamera, cameraOn, loadTracker, tracker, audio, light, setTorch, sharpness } from "./core.js";
import { VERSION } from "./version.js";
import { find } from "./catalog.js";
import { buildHome } from "./home.js";
import { openStage, stage, canvas } from "./engine/gl.js";
import { ptr, track, resetPointer } from "./engine/pointer.js";
import { airTouch, clearHud } from "./engine/ui.js";
import { quality, startQuality, setLevel, tick as watchSpeed, rest } from "./engine/quality.js";

const $ = (s) => document.querySelector(s), fx = $("#fx");
let active = null, opening = 0;
const app = (window.shahzad = { ptr, quality, setLevel, stage, tracker });
startQuality();

/* ---------- opening things ---------- */
// The robot and the keyboard draw for themselves. Everything else is a game on the shared stage.
const OLD = {
  kb: async () => (await import("./keyboard.js")).createKeyboard($("#kbMode"), fx),
  robot: async () => (await import("./robot.js")).createRobot($("#rbMode"), $("#gl"), fx),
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
    async enter() { openStage(); canvas.hidden = false; fx.hidden = true; resetPointer(); last = performance.now(); rest(2500); app.game = g; await g.open(entry.opt || {}); },
    exit() { g.close(); clearHud(); canvas.hidden = true; fx.hidden = false; app.game = null; },
    frame(now) { const gap = now - last, dt = Math.min(0.05, Math.max(0.001, gap / 1000)); last = now; track(now, dt); airTouch(now, dt); g.frame(now, dt); watchSpeed(now, gap); },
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

async function go(id) {
  audio(); const entry = find(id), turn = ++opening, err = $("#err"); err.hidden = true;
  const code = load(entry); code.catch(() => {});
  if (!cameraOn()) {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NoCam" });
      await startCamera(view.facing);
    } catch (e) {
      err.hidden = false; err.scrollIntoView({ block: "center" });
      err.textContent = e.name === "NotAllowedError"
        ? "Camera ki permission nahi mili. Phone ki Settings → Apps → Shahzad → Permissions mein Camera ko Allow karo."
        : "Camera start nahi hua. Koi aur app camera use kar raha ho to use band karke dobara try karo.";
      return;
    }
  }
  try { navigator.wakeLock?.request("screen").catch(() => {}); } catch {}
  let next; try { next = await code; } catch { err.hidden = false; err.textContent = "Ye abhi khula nahi. Internet dekho aur dobara dabao."; err.scrollIntoView({ block: "center" }); return; }
  if (turn !== opening) return;
  history.pushState({ m: 1 }, "");
  document.body.classList.remove("at-home"); $("#home").hidden = true; $("#bar").hidden = false;
  active?.exit(); active = next; tracker.rest = false;
  if (!tracker.ready && !window.__demo) {
    const box = $("#loading"), bar = $("#loadBar"); box.hidden = false; box.classList.remove("done");
    loadTracker((f) => { bar.style.width = Math.round(f * 100) + "%"; })
      .then(() => { rest(2500); box.classList.add("done"); setTimeout(() => (box.hidden = true), 500); })
      .catch(() => { $("#loadMsg").textContent = "Haath pehchanne wala system load nahi hua. App band karke dobara kholo."; });
  }
  try { await active.enter(); } catch (e) {
    setTimeout(() => { throw e; }); if (active !== next) return; home(); err.hidden = false; err.scrollIntoView({ block: "center" });
    err.textContent = e.name === "NoGL" ? "Is phone mein ye nahi chal payega. Baaki cheezein dabake dekho." : "Ye abhi khula nahi. Internet dekho aur dobara dabao.";
  }
}
let pendingUpdate = false;
function home() {
  if (pendingUpdate) { location.replace(location.pathname + "?u=" + Date.now()); return; }
  opening++; active?.exit(); active = null; tracker.rest = true;
  document.body.classList.add("at-home"); $("#home").hidden = false; $("#bar").hidden = true;
}
buildHome(go);
$("#back").addEventListener("click", home);
$("#flip").addEventListener("click", async () => { view.facing = view.facing === "user" ? "environment" : "user"; paintCam(); try { await startCamera(view.facing); } catch {} });
// Android back button inside the app returns to the home screen
addEventListener("popstate", () => { if (active) home(); });
let sizeT = 0; addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(() => active?.resize?.(), 120); });

$("#ver").textContent = "Version " + VERSION + (window.ShahzadNative ? " · " + window.ShahzadNative.source() : "");
$("#refresh").addEventListener("click", () => { location.replace(location.pathname + "?u=" + Date.now()); });
// Fully automatic updates: check for a newer version every 30 seconds and reload on our own.
setInterval(async () => {
  try {
    const r = await fetch("js/version.js?t=" + Date.now(), { cache: "no-store" });
    const m = (await r.text()).match(/VERSION = "([^"]+)"/);
    if (m && m[1] !== VERSION) { if (active) pendingUpdate = true; else location.replace(location.pathname + "?u=" + Date.now()); }
  } catch {}
}, 30000);

/* ---------- opening: the name assembles out of code ---------- */
(function splash() {
  const el = $("#splash"), name = $("#spName"), cv = $("#splashRain"), c = cv.getContext("2d");
  if (/[?&]u=/.test(location.search)) { el.classList.add("done"); return; }
  const G = "01<>/#$%&*+=ABCDEFアカサタナハマヤラワ", r = () => G[(Math.random() * G.length) | 0];
  cv.width = innerWidth; cv.height = innerHeight; const drops = Array.from({ length: Math.ceil(innerWidth / 14) }, () => Math.random() * -innerHeight);
  const rain = setInterval(() => {
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#00ff8c"; c.font = "14px Geist Mono, monospace";
    drops.forEach((y, i) => { c.fillText(r(), i * 14, y); drops[i] = y > cv.height + Math.random() * 300 ? 0 : y + 14; });
  }, 40);
  name.textContent = "SHAHZAD";
  setTimeout(() => { el.classList.add("slam"); try { navigator.vibrate && navigator.vibrate(60); } catch {} }, 450);
  setTimeout(end, 2600);
  function end() { el.classList.add("done"); setTimeout(() => clearInterval(rain), 700); }
})();

const lamp = $("#lamp"), torchBtn = $("#torch");
document.addEventListener("shahzad:camera", () => { torchBtn.hidden = !light.canTorch; torchBtn.classList.toggle("on", light.torch); });
torchBtn.addEventListener("click", async () => { light.userTorch = !light.torch; await setTorch(!light.torch); });
let told = 0;
function loop(now) {
  requestAnimationFrame(loop);
  // one bad frame must not stop the app: report it and carry on
  if (active) try { active.frame(now); } catch (e) { if (told++ < 3) setTimeout(() => { throw e; }); }
  const st = !tracker.ready ? "wait" : window.__hand.present ? "on" : "off";
  if (lamp.dataset.s !== st) lamp.dataset.s = st;
}
requestAnimationFrame(loop);

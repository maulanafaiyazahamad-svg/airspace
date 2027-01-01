// What happened on this phone: how long everything took to start, and where the picture stopped. It is only numbers, and they stay on the phone. The button "Jaanch" on the home screen shows them
// on one page, so that the owner can send a screenshot of it. Nobody can measure a real phone from anywhere else.
import { tracker, video, cameraLog } from "./core.js";
import { quality } from "./engine/quality.js";
import { kept } from "./engine/assets.js";
import { stage } from "./engine/gl.js";
import { edgeTime } from "./engine/edge.js";
import { VERSION } from "./version.js";

const KEY = "shahzad.log", marks = {}, KEEP = 16; let run = null, list = [];
try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
export const log = { marks, get run() { return run; }, list: () => list, mark(k) { if (!(k in marks)) marks[k] = Math.round(performance.now()); } };
/** Somebody chose a game. */
export function opening(id) { run = { id, t0: performance.now(), open: 0, hand: 0, last: 0, gaps: new Uint32Array(202), work: new Uint32Array(102), n: 0, long: 0, ours: 0, worst: 0, at: 0, tasks: 0, levels: [quality.level], sum: 0, own: 0, late: 0, fps: 0, k: 0, held: 0 }; }
export function ready() { if (run) { run.open = performance.now() - run.t0; run.last = 0; } }
/** Every drawn picture: when, and how long our own code took for it. */
export function frame(now, ms, seen) {
  const r = run; if (!r || !r.open) return; if (seen && !r.hand) r.hand = performance.now() - r.t0; const gap = r.last ? now - r.last : 0; r.last = now; if (!gap || gap > 1500) return;
  r.n++; r.sum += gap; r.gaps[Math.min(200, Math.round(gap))]++; r.work[Math.min(100, Math.round(ms * 2))]++; if (seen) r.held++;
  if (gap > 50) { r.long++; if (ms > gap * 0.5) r.ours++; if (gap > r.worst) { r.worst = gap; r.at = r.sum / 1000; } }
  if (quality.level !== r.levels[r.levels.length - 1]) r.levels.push(quality.level); if (tracker.own) { r.own += tracker.own; r.late += tracker.latency; r.fps += tracker.fps; r.k++; }
}
const part = (bins, f) => { let n = 0, all = 0; for (const b of bins) all += b; for (let i = 0; i < bins.length; i++) if ((n += bins[i]) >= all * f) return i; return 0; };
export function closed() {
  const r = run; run = null; if (!r || !r.open || r.sum < 2500) return; const k = r.k || 1;
  list.push([VERSION, r.id, Math.round(r.open), Math.round(r.hand), Math.round(r.sum / 1000), part(r.gaps, 0.5), part(r.gaps, 0.95), part(r.work, 0.5) / 2, part(r.work, 0.95) / 2, r.long, r.ours, Math.round(r.worst), Math.round(r.at), r.levels.slice(0, 5).join(">"), Math.round(r.own / k), Math.round(r.late / k), Math.round(r.fps / k), Math.round(100 * r.held / Math.max(1, r.n)), r.tasks]);
  list = list.slice(-KEEP); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
}
addEventListener("pagehide", closed); document.addEventListener("visibilitychange", () => { if (document.hidden && run) { const id = run.id; closed(); opening(id); ready(); } });
try { new PerformanceObserver((l) => { if (run?.open) run.tasks += l.getEntries().length; }).observe({ type: "longtask" }); } catch {}

const chip = () => { try { const gl = stage.gl || document.createElement("canvas").getContext("webgl"), e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; } catch { return "?"; } };
export function showCheck() {
  const s = (ms) => (ms / 1000).toFixed(1), ua = navigator.userAgent, v = (r) => (ua.match(r) || [])[1] || "?", d = document.createElement("div"), set = video.srcObject?.getVideoTracks()[0]?.getSettings() || {}; d.id = "checkPage";
  const head = [`${VERSION} · ${v(/Android [\d.]+; ([^;)]+)/).replace(/ Build.*/, "")} · Android ${v(/Android ([\d.]+)/)} · Web ${v(/Chrome\/(\d+)/)}`, `${chip()} · RAM ${navigator.deviceMemory || "?"} · ${navigator.hardwareConcurrency} core · ${innerWidth}x${innerHeight} @${devicePixelRatio.toFixed(2)} · ${Math.round(1000 / quality.refresh)} Hz`,
    `shuru: app ${s(marks.app || 0)} · home ${s(marks.home || 0)} · camera ${marks.camera ? s(marks.camera) : "-"} · haath ${marks.tracker ? s(marks.tracker) : "-"}`,
    `camera ${cameraLog.asked}${cameraLog.again ? "(" + cameraLog.again + " " + cameraLog.why + ")" : ""} ${video.videoWidth}x${video.videoHeight} ${Math.round(set.frameRate || 0)} · ${tracker.model} ${tracker.delegate} ${tracker.where} ${tracker.bench ? tracker.bench.toFixed(0) + " ms" : "-"} · kaat ${edgeTime.ms ? edgeTime.ms.toFixed(1) + (edgeTime.on ? " ms" : " ms !") : "-"} · files ${kept.had}+${kept.came}/${kept.all}${kept.failed ? " !" + kept.failed : ""}`];
  const rows = list.slice().reverse().map(([ver, id, open, hand, secs, mid, slow, w, W, long, ours, worst, at, lv, own, late, fps, held, tasks]) => [id, s(open), hand ? s(hand) : "-", secs, mid + "/" + slow, w.toFixed(0) + "/" + W.toFixed(0), `${long}(${ours})`, worst ? `${worst}@${at}` : "-", lv, `${own}/${late}/${fps}`, held + "%", tasks]);
  const table = [["khel", "khula", "haath", "sec", "pic", "kaam", "atka", "sabse", "lev", "nazar", "dikha", "L"], ...rows];
  d.innerHTML = `<b>Is page ka screenshot bhej do</b>` + head.map((h) => `<p></p>`).join("") + `<table>${table.map((r) => `<tr>${r.map(() => "<td></td>").join("")}</tr>`).join("")}</table><button type="button">Band karo</button>`;
  d.querySelectorAll("p").forEach((p, i) => { p.textContent = head[i]; }); d.querySelectorAll("tr").forEach((tr, i) => tr.querySelectorAll("td").forEach((td, j) => { td.textContent = table[i][j]; })); d.querySelector("button").addEventListener("click", () => d.remove()); document.body.append(d);
}

// Dressing up the player's own hand. Mehndi: a design grows from the wrist to the fingertips, dries, crumbles off and leaves its
// colour on the skin, inside and back of the hand each with its own. Chudi: bangles that slide and jingle. The camera picture is
// shown a moment late (engine/mirror.js), so what is worn never slips. Every press on a button brings the next one.
import { stage, begin, end } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit, outlineDebug } from "../engine/outline.js";
import { loadNet, loadDesign, dropDesign, follow, paintHenna, paintSkin, closeNet, place, crumbs } from "./mehndi.js";
import { SETS, wear, slide, bangleBack, bangleFront, closeBangles, bangles, wearing } from "./chudi.js";
import { LOOKS, openNails, loadLook, putOn, ageNails, paintNails, closeNails, nails, nailTime, nailsOn } from "./nakhun.js";
import { part, moveParts, drawParts, clearParts, DUST, RAG } from "../engine/parts.js";
import { el } from "../engine/ui.js";
import { ptr } from "../engine/pointer.js";
import { loadOpen, demoOpen, loadBack, demoBack, dropDemo } from "../engine/demo.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";

// The rings are models with a program of their own, so they are only loaded by those who want them.
let R = null; const bringRings = async () => (R ||= await import("./anguthi.js"));
const HENNA = [["m_p1", "m_b1"], ["m_p2", "m_b2"], ["m_p3", "m_b4"], ["m_p4", "m_b3"]], KEY = "shahzad.sajao";
const PAINTS = [{ dot: "#8e2f17", paint: null }, { dot: "#f0b43c", paint: [0.95, 0.66, 0.22, 1] }, { dot: "#ffffff", paint: [0.97, 0.95, 0.92, 0.5] }];
const DRAW = 4.6, WET = 1.8, DRY = 1.6, FALL = 1.7;
const ICON = {
  henna: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><circle cx="12" cy="12" r="2.1"/>' + Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 12 12)" d="M9.9 9C8.8 6.4 10.2 3.6 12 2.4c1.8 1.2 3.2 4 2.1 6.6"/>`).join("") + "</g></svg>",
  chudi: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="6.8" rx="8.6" ry="3.5"/><path d="M3.4 11.9c0 1.95 3.85 3.5 8.6 3.5s8.6-1.55 8.6-3.5M3.4 17c0 1.95 3.85 3.5 8.6 3.5s8.6-1.55 8.6-3.5"/></g></svg>',
  nails: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 22V10.2C6.6 7 8.9 5.6 12 5.6s5.4 1.4 5.4 4.6V22"/><path fill="currentColor" d="M8.9 12.6V7.4C8.9 4 10.3 2 12 2s3.1 2 3.1 5.4v5.2c0 1.5-1.4 2.2-3.1 2.2s-3.1-.7-3.1-2.2z"/></g></svg>',
  rings: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><circle cx="12" cy="15.6" r="6.3"/><path fill="currentColor" stroke-width="1.2" d="M8.7 2h6.6l2.3 2.9L12 10 6.4 4.9z"/></g></svg>',
};
let alive = false, ready = false, designs = [], at = -1, set = -1, nail = -1, ring = -1, net = null, paint = 0, state = null, away = 0, tried = false, busy = 0, painting = 0, buttons = {}, dusty = 0, demo = false;
const fresh = () => ({ t: -0.25, drawn: 0, dry: 0, gone: 0, deep: 0 });
export const look = { dim: 0 };
export async function open(opt) {
  alive = true; ready = false; at = set = nail = ring = -1; paint = 0; away = 0; tried = false; clearParts(); openMirror(); let last = {}; try { last = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  if (opt.start === "nail" || opt.start === "rings") loadBack(); else loadOpen(); net = await loadNet(); if (!alive) return; openOutline(net); openNails(net); R?.openRings(net);
  const box = el("div.sets"); buttons = { henna: el("button.round", { label: "Mehndi", html: ICON.henna, point: true, air: () => nextHenna() }, box), colour: el("button.round.drop", { label: "Rang", html: "<i></i>", point: true, air: nextPaint }, box), chudi: el("button.round", { label: "Chudi", html: ICON.chudi, point: true, air: () => nextSet() }, box), nails: el("button.round", { label: "Nail", html: ICON.nails, point: true, air: () => nextNails() }, box), rings: el("button.round", { label: "Anguthi", html: ICON.rings, point: true, air: () => nextRings() }, box) };
  if (opt.start === "chudi") nextSet(last.set || 0); else if (opt.start === "nail") await nextNails(last.nail || 0); else if (opt.start === "rings") await nextRings(last.ring || 0); else await nextHenna(last.at || 0); if (!alive) return; ready = true; show();
}
export function close() { alive = false; ready = false; closeMirror(); closeOutline(); closeNet(); closeBangles(); closeNails(); R?.closeRings(); clearParts(); dropDemo(); designs.forEach((d) => d?.forEach(dropDesign)); designs = []; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ at: Math.max(0, at), set: Math.max(0, set), nail: Math.max(0, nail), ring: Math.max(0, ring) })); } catch {} };
function show() { buttons.henna.classList.toggle("on", at >= 0); buttons.chudi.classList.toggle("on", set >= 0); buttons.nails.classList.toggle("on", nail >= 0); buttons.rings.classList.toggle("on", ring >= 0); buttons.colour.hidden = at < 0; buttons.colour.style.setProperty("--dot", PAINTS[paint].dot); }
async function bring(i) { if (designs[i]) return; const turn = ++busy, d = await Promise.all(HENNA[i].map(loadDesign)); if (!alive) return d.forEach(dropDesign); designs[i] = d; if (turn === busy) designs.forEach((q, j) => { if (j !== i && j !== at && q) { q.forEach(dropDesign); designs[j] = null; } }); }     // two designs at a time are enough for a small phone
async function nextHenna(i = (at + 1) % HENNA.length) { await bring(i); if (!alive || !designs[i]) return; at = i; state = fresh(); dusty = 0; keep(); if (ready) { sfx.soft(); show(); } }
function nextPaint() { paint = (paint + 1) % PAINTS.length; state = fresh(); sfx.soft(); show(); }
function nextSet(i = (set + 1) % SETS.length) { set = i; wear(i); keep(); if (ready) { sfx.soft(); show(); } }
async function nextNails(i = (nail + 1) % LOOKS.length) { const turn = ++painting, q = await loadLook(i); if (!alive || turn !== painting) return dropDesign(q.art); nail = i; putOn(q); keep(); if (ready) { sfx.soft(); show(); } }
async function nextRings(i) { if (!R) { await bringRings(); if (!alive) return; R.openRings(net); } i ??= (ring + 1) % R.SETS.length; ring = i; await R.wearRings(i); if (!alive) return; keep(); if (ready) { sfx.soft(); show(); } }
export function age(dt) {
  if (!worn.on || at < 0) return; const s = state, v = Math.hypot(worn.vx, worn.vy), start = DRAW + WET + DRY; if (PAINTS[paint].paint) { s.t += dt; s.drawn = Math.min(1.05, Math.max(0, s.t / DRAW)); s.dry = 1; return; }
  s.t += dt * (s.t > start - DRY && v > 500 ? 2.6 : 1); const t = s.t; s.drawn = Math.min(1.05, Math.max(0, t / DRAW)); s.dry = Math.max(0, Math.min(1, (t - DRAW - WET) / DRY)); const g = Math.max(0, Math.min(1, (t - start) / FALL)); s.deep = Math.max(0, Math.min(1, (t - start) / 5));
  if (g > s.gone && g < 1) {                                          // the dry paste comes off in crumbs
    if (s.gone === 0) { sfx.crumble(); dusty = 0; } dusty += (g - s.gone) * 90; const [a, b] = HENNA[at], c = crumbs(fit.face[14] > 0 ? a : b);
    for (; dusty > 1 && c.length; dusty--) { const i = ((Math.random() * c.length) >> 1) * 2, p = place(c[i], c[i + 1]); if (!p) continue; const k = fit.k; part(p[0], p[1], worn.vx * 0.25 + (Math.random() - 0.5) * 40, worn.vy * 0.25 - 20, 0.9, (2.2 + Math.random() * 3) * k, Math.random() < 0.5 ? 0x3a2716 : 0x4d3520, Math.random() < 0.7 ? RAG : DUST, 900, 0.8); }
    if (g > 0.55 && s.gone <= 0.55) sfx.crumble(0.7);
  }
  s.gone = g;
}
export function frame(now, dt) {
  begin(now); const pic = mirror(now, dt);
  if (ready && pic) {
    outline(worn, now, dt);
    if (worn.on) { if (at >= 0 || set >= 0) follow(fit); away = 0; tried = true; age(dt); slide(worn, dt); } else away += dt;
    if (worn.a > 0.01 && fit.k) { if (bangleBack(worn)) paintSkin(worn.a); if (at >= 0) paintHenna(designs[at][0], designs[at][1], state, PAINTS[paint].paint, worn.a); bangleFront(); if (nail >= 0) { if (worn.on) ageNails(dt); paintNails(worn); } if (ring >= 0) R.drawRings(worn, now, dt); }
    moveParts(dt); drawParts();
    demo = !tried && away > 1.6 && !ptr.on; if (demo) { const t = (away - 1.6) % 5, a = Math.min(1, t * 2, (4.4 - t) * 2); if (a > 0) { const x = stage.W * 0.52, y = stage.H * (0.6 - 0.05 * Math.min(1, t)); demoOpen(x, y, a * 0.9); const b = demoBack(x, y, a * 0.9); if (b && nail >= 0) { ageNails(dt); nailsOn(b, a * 0.9); } if (b && ring >= 0) R.ringsOn(b, now, dt, a * 0.9); } }
  }
  end(); window.__measure?.();
}
export const test = { set: (s) => Object.assign(state, s), henna: (i) => nextHenna(i), wear: (i) => nextSet(i), nails: (i) => nextNails(i), nailTime, rings: (i) => nextRings(i), ringTime: (t) => R.ringTime(t), wake: (o) => R.wake(o), LOOKS, paint: (i) => { paint = i; show(); }, off: () => { at = -1; show(); }, worn, fit };
export const debug = () => ({ ready, at, set, paint, state, demo, on: worn.on, late: late(), bangles: bangles(), wearing: wearing(), nails: nails(), ring, rings: R ? R.rings() : null, fit: outlineDebug(), k: fit.k, face: [...fit.face].map((v) => +v.toFixed(2)) });

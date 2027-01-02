// Dressing up the player's own hand. Mehndi: a design grows from the wrist to the fingertips, dries, crumbles off and leaves its
// colour on the skin, inside and back of the hand each with its own. Chudi: bangles that slide and jingle. The camera picture is
// shown a moment late (engine/mirror.js), so what is worn never slips. Every press on a button brings the next one. Dulhan: all of it
// at once, in colours that go together.
import { stage, begin, end, glow } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit, outlineDebug } from "../engine/outline.js";
import { openEdge } from "../engine/edge.js";
import { loadNet, loadDesign, dropDesign, follow, paintHenna, paintSkin, closeNet, place, crumbs, openHenna, openSkin } from "./mehndi.js";
import { SETS, wear, slide, bangleBack, bangleFront, closeBangles, bangles, wearing, openBangles, banglesOn } from "./chudi.js";
import { LOOKS, openNails, loadLook, putOn, ageNails, paintNails, closeNails, nails, nailTime, nailsOn } from "./nakhun.js";
import { part, moveParts, drawParts, clearParts, DUST, RAG } from "../engine/parts.js";
import { el } from "../engine/ui.js";
import { ptr } from "../engine/pointer.js";
import { demoWorn, dropDemo } from "../engine/demo.js";
import { loadInk } from "../engine/hand3d.js";
import * as sfx from "../engine/sfx.js";
import { buzz } from "../core.js";

// The rings are models with a program of their own, so they are only loaded by those who want them.
let R = null; const bringRings = async () => { if (!R) { const m = await import("./anguthi.js"); if (!R) { R = m; if (alive && net) R.openRings(net); } } };
const HENNA = [["m_p1", "m_b1"], ["m_p2", "m_b2"], ["m_p3", "m_b4"], ["m_p4", "m_b3"]], KEY = "shahzad.sajao";
const PAINTS = [{ dot: "#8e2f17", paint: null }, { dot: "#f0b43c", paint: [0.95, 0.66, 0.22, 1] }, { dot: "#ffffff", paint: [0.97, 0.95, 0.92, 0.5] }];
const DRAW = 4.6, WET = 1.8, DRY = 1.6, FALL = 1.7;
// whole looks: [henna, its colour, bangles, nails, rings]
const WHOLE = [[1, 0, 0, 0, 1], [3, 2, 3, 1, 0], [2, 1, 2, 3, 4], [0, 2, 5, 7, 2], [3, 0, 4, 4, 6]];
const ICON = {
  whole: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7.6 11.6 6.9 4.9M11 10.8V2.4M14.3 10.9l.6-7.3M17.6 12.4l1.4-5M7.4 17.6 3.2 12.4"/></g><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M6.3 11h12.6v5c0 4.2-2.5 6.8-6.3 6.8S6.3 20.2 6.3 16zM13.42 16.58Q15.10 16.11 15.80 17.95Q13.86 18.26 13.42 16.58ZM12.60 17.05Q13.84 18.27 12.60 19.80Q11.36 18.27 12.60 17.05ZM11.78 16.58Q11.34 18.26 9.40 17.95Q10.10 16.11 11.78 16.58ZM11.78 15.63Q10.10 16.09 9.40 14.25Q11.34 13.94 11.78 15.63ZM12.60 15.15Q11.36 13.93 12.60 12.40Q13.84 13.93 12.60 15.15ZM13.42 15.63Q13.86 13.94 15.80 14.25Q15.10 16.09 13.42 15.63Z"/></svg>',
  henna: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><circle cx="12" cy="12" r="2.1"/>' + Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 12 12)" d="M9.9 9C8.8 6.4 10.2 3.6 12 2.4c1.8 1.2 3.2 4 2.1 6.6"/>`).join("") + "</g></svg>",
  chudi: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="6.8" rx="8.6" ry="3.5"/><path d="M3.4 11.9c0 1.95 3.85 3.5 8.6 3.5s8.6-1.55 8.6-3.5M3.4 17c0 1.95 3.85 3.5 8.6 3.5s8.6-1.55 8.6-3.5"/></g></svg>',
  nails: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 22V10.2C6.6 7 8.9 5.6 12 5.6s5.4 1.4 5.4 4.6V22"/><path fill="currentColor" d="M8.9 12.6V7.4C8.9 4 10.3 2 12 2s3.1 2 3.1 5.4v5.2c0 1.5-1.4 2.2-3.1 2.2s-3.1-.7-3.1-2.2z"/></g></svg>',
  rings: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><circle cx="12" cy="15.6" r="6.3"/><path fill="currentColor" stroke-width="1.2" d="M8.7 2h6.6l2.3 2.9L12 10 6.4 4.9z"/></g></svg>',
};
let alive = false, ready = false, designs = [], at = -1, set = -1, nail = -1, ring = -1, net = null, paint = 0, state = null, away = 0, tried = false, busy = 0, painting = 0, buttons = {}, dusty = 0, demo = false, whole = -1, dressing = 0, plan = [], waited = 0;
const fresh = () => ({ t: -0.25, drawn: 0, dry: 0, gone: 0, deep: 0 });
export const look = { dim: 0 };
export async function open(opt) {
  alive = true; ready = false; at = set = nail = ring = whole = -1; plan = []; paint = 0; away = 0; tried = false; clearParts(); openMirror(); let last = {}; try { last = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  [net] = await Promise.all([loadNet(), openEdge()]); if (!alive) return; loadInk(net).catch(() => {}); openOutline(net); openNails(net); R?.openRings(net);
  const box = el("div.sets"); buttons = { henna: el("button.round", { label: "Mehndi", html: ICON.henna, point: true, air: () => { hurry(); nextHenna(); } }, box), colour: el("button.round.drop", { label: "Rang", html: "<i></i>", point: true, air: nextPaint }, box), chudi: el("button.round", { label: "Chudi", html: ICON.chudi, point: true, air: () => { hurry(); nextSet(); } }, box), nails: el("button.round", { label: "Nail", html: ICON.nails, point: true, air: () => { hurry(); nextNails(); } }, box), rings: el("button.round", { label: "Anguthi", html: ICON.rings, point: true, air: () => { hurry(); nextRings(); } }, box), whole: el("button.round", { label: "Dulhan", html: ICON.whole, point: true, air: () => nextWhole() }, box) };
  if (opt.start === "chudi") nextSet(last.set || 0); else if (opt.start === "nail") await nextNails(last.nail || 0); else if (opt.start === "rings") await nextRings(last.ring || 0); else if (opt.start === "all") await nextWhole(last.whole || 0); else await nextHenna(last.at || 0); if (!alive) return; ready = true; show();
}
export function close() { alive = false; ready = false; hurry(false); closeMirror(); closeOutline(); closeNet(); closeBangles(); closeNails(); R?.closeRings(); clearParts(); dropDemo(); designs.forEach((d) => d?.forEach(dropDesign)); designs = []; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ at: Math.max(0, at), set: Math.max(0, set), nail: Math.max(0, nail), ring: Math.max(0, ring), whole: Math.max(0, whole) })); } catch {} };
function show() { buttons.henna.classList.toggle("on", at >= 0); buttons.chudi.classList.toggle("on", set >= 0); buttons.nails.classList.toggle("on", nail >= 0); buttons.rings.classList.toggle("on", ring >= 0); buttons.whole.classList.toggle("on", at >= 0 && set >= 0 && nail >= 0 && ring >= 0); buttons.colour.hidden = at < 0; buttons.colour.style.setProperty("--dot", PAINTS[paint].dot); }
async function bring(i) { openHenna(); if (designs[i]) return; const turn = ++busy, d = await Promise.all(HENNA[i].map(loadDesign)); if (!alive) return d.forEach(dropDesign); designs[i] = d; if (turn === busy) designs.forEach((q, j) => { if (j !== i && j !== at && q) { q.forEach(dropDesign); designs[j] = null; } }); }     // two designs at a time are enough for a small phone
async function nextHenna(i = (at + 1) % HENNA.length) { await bring(i); if (!alive || !designs[i]) return; at = i; state = fresh(); dusty = 0; keep(); if (ready) { sfx.soft(); show(); } }
function nextPaint() { paint = (paint + 1) % PAINTS.length; state = fresh(); sfx.soft(); show(); }
function nextSet(i = (set + 1) % SETS.length) { openBangles(); openSkin(); set = i; wear(i); keep(); if (ready) { sfx.soft(); show(); } }
async function nextNails(i = (nail + 1) % LOOKS.length) { const turn = ++painting, q = await loadLook(i); if (!alive || turn !== painting) return dropDesign(q.art); nail = i; putOn(q); keep(); if (ready) { sfx.soft(); show(); } }
async function nextRings(i, later = 0) { await bringRings(); if (!alive) return; i ??= (ring + 1) % R.SETS.length; ring = i; await R.wearRings(i, later); if (!alive) return; keep(); if (ready) { sfx.soft(); show(); } }
/** Everything at once: the henna grows, the bangles come over the hand, then the rings, and at last the nails are painted. */
async function nextWhole(i = (whole + 1) % WHOLE.length) {
  const [h, c, b, n, g] = WHOLE[i], turn = ++dressing; hurry(); const [look] = await Promise.all([loadLook(n), bring(h), bringRings()]); if (!alive || turn !== dressing || !designs[h]) return dropDesign(look.art); openBangles(); openSkin();
  whole = i; at = h; paint = c; state = fresh(); dusty = 0; set = b; nail = n; painting++; waited = 0; plan = [[0.3, (on) => on && wear(b)], [2.7, (on) => (on ? putOn(look) : dropDesign(look.art))]]; await nextRings(g, 1.3);
}
/** The first real hand after the drawn one: everything comes once more, on this hand. */
function again() { if (whole >= 0 && at >= 0 && set >= 0) nextWhole(whole); else if (set >= 0) nextSet(set); else if (ring >= 0) nextRings(ring); }
/** What was still to come comes now (or never). */
function hurry(on = true) { for (const [, f] of plan.splice(0)) f(on); }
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
    if (worn.on) { if (at >= 0 || set >= 0) follow(fit); away = 0; if (!tried) { tried = true; if (demo) again(); } age(dt); slide(worn, dt); waited += dt; while (plan.length && waited > plan[0][0]) plan.shift()[1](true); } else away += dt;
    if (worn.a > 0.01 && fit.k) { if (bangleBack(worn)) paintSkin(worn.a); if (at >= 0) paintHenna(designs[at][0], designs[at][1], state, PAINTS[paint].paint, worn.a); bangleFront(); if (nail >= 0) { if (worn.on) ageNails(dt); paintNails(worn); } if (ring >= 0) R.drawRings(worn, now, dt); }
    if (plan.length) planned = true; else if (planned && worn.on) { planned = false; glitter(); } glitters(dt); moveParts(dt); drawParts();
    demo = !tried && away > 1.6 && !ptr.on; if (demo) shows(now, dt);
  }
  end(); window.__measure?.();
}
// A hand that turns over, or that has just been dressed completely, glitters: a wave of light runs from the wrist to the fingertips.
let wave = 0, side = 0, rested = 9, planned = false; const WAY = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20]], SHINE = [0xffffff, 0xffe7a8, 0xffc9e6, 0xffd24a, 0xbfe6ff];
function glitter() { wave = 0.01; rested = 0; sfx.glint?.(0.5); buzz(12); }
function glitters(dt) {
  rested += dt; const now_ = ptr.palm > 0.4 ? 1 : ptr.palm < -0.4 ? -1 : side; if (side && now_ !== side && rested > 2.4) glitter(); side = now_; if (!wave || !worn.on) return; wave += dt / 0.75; if (wave >= 1.1) { wave = 0; return; }
  const P = fit.pts, k = ptr.size / 110; for (const w of WAY) { const q = Math.min(3.999, wave * 4), i = Math.floor(q), f = q - i, a = P[w[i]], b = P[w[i + 1]], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; glow(x, y, 20 * k, 0xfff0c8, 0.55 * Math.sin(Math.min(1, wave) * Math.PI)); for (let j = 0; j < 2; j++) part(x + (Math.random() - 0.5) * 20 * k, y + (Math.random() - 0.5) * 20 * k, (Math.random() - 0.5) * 70, -20 - Math.random() * 60, 0.35 + Math.random() * 0.55, (1 + Math.random() * 1.9) * k, SHINE[(Math.random() * 5) | 0], undefined, 60, 1.5); }
}
/** Nobody is there: a hand shows what can be worn. Henna grows on its inside, then it turns around; everything else is seen on its back. */
function shows(now, dt) {
  const t = (away - 1.6) % 7.5, a = Math.min(1, t * 2.4, (7.2 - t) * 2.4); if (a <= 0) return; const x = stage.W * 0.5, y = stage.H * (0.55 - 0.03 * Math.min(1, t)), back = at < 0 || set >= 0 || nail >= 0 || ring >= 0, u = Math.max(0, Math.min(1, (t - 3.4) / 0.9)), yaw = back ? 0 : Math.PI * (1 - u * u * (3 - 2 * u));
  waited += dt; while (plan.length && waited > plan[0][0]) plan.shift()[1](true);
  const h = demoWorn(x, y, yaw, { a, ink: at >= 0 && designs[at] ? { inside: designs[at][0], back: designs[at][1], drawn: Math.min(1.05, t / 2.6), paint: PAINTS[paint].paint } : null, dye: [0.62, 0.07, 0.13], bare: set >= 0 ? 0.34 : 0 }); if (!h) return;
  const all = () => { h.draw(); if (back && nail >= 0) { ageNails(dt); nailsOn(h, a); } if (back && ring >= 0) R.ringsOn(h, now, dt, a); }; if (set >= 0) banglesOn(h, dt, a, all); else all();
}
export const test = { glitter, get wave() { return wave; }, set: (s) => Object.assign(state, s), henna: (i) => nextHenna(i), wear: (i) => nextSet(i), nails: (i) => nextNails(i), nailTime, rings: (i) => nextRings(i), all: (i) => nextWhole(i), ringTime: (t) => R.ringTime(t), wake: (o) => R.wake(o), LOOKS, paint: (i) => { paint = i; show(); }, off: () => { at = -1; show(); }, worn, fit };
export const debug = () => ({ ready, at, set, nail, paint, state, demo, on: worn.on, late: late(), bangles: bangles(), wearing: wearing(), nails: nails(), ring, whole, plan: plan.length, rings: R ? R.rings() : null, fit: outlineDebug(), k: fit.k, face: [...fit.face].map((v) => +v.toFixed(2)) });

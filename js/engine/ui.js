// Buttons that work by touch and in the air: hold the fingertip over one for half a second.
import { ptr } from "./pointer.js";
import { tick } from "../core.js";
export const hud = document.getElementById("hud");
const HOLD = 0.55; let over = null, held = 0, spent = null, rects = new Map(), rectT = 0;
export function clearHud() { hud.replaceChildren(); over = spent = null; held = 0; rects.clear(); ui.busy = ui.over = ui.panel = false; }
export const ui = { busy: false, over: false, panel: false };       // over: the finger is on a button. panel: a page covers the game and only its own buttons count. busy: one of the two, the game should leave the hand alone
/** el("button.big", { air: fn, html: "..." }, parent). point: only a pointing finger presses it, for games in which an open hand rests anywhere. hold: seconds, for something that cannot be taken back easily. */
export function el(what, opt = {}, parent = hud) {
  const [tag, ...cls] = what.split("."), e = document.createElement(tag || "div"); e.className = cls.join(" ");
  if (opt.html != null) e.innerHTML = opt.html; if (opt.text != null) e.textContent = opt.text; if (opt.label) e.setAttribute("aria-label", opt.label); if (opt.style) e.style.cssText = opt.style;
  if (opt.air) { e.dataset.air = "1"; if (tag === "button") e.type = "button"; const f = opt.air; e._point = !!opt.point; e._hold = opt.hold || HOLD; e.addEventListener("click", (ev) => { ev.stopPropagation(); tick(2600, 0.12, 0.05); f(ev); }); }
  parent?.append(e); rectT = 0; return e;
}
/** A painted world (Cricket, Patang) hides the room. Then the camera's picture goes into a small window, so that everybody sees that it is on and whether the hand is in it. */
export function camWindow(on) { document.body.classList.toggle("cam-small", on); document.body.classList.remove("cam-seen"); }
let sawHand = false; const windowSees = (on) => { if (on !== sawHand) { sawHand = on; document.body.classList.toggle("cam-seen", on); } };
export function layoutChanged() { rectT = 0; }
export function airTouch(now, dt) {
  windowSees(ptr.on);
  if (now - rectT > 400) { rectT = now; rects.clear(); hud.querySelectorAll("[data-air]").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.right > 0 && r.left < innerWidth) rects.set(e, r); }); }
  let hit = null;
  if (ptr.on && !ptr.grab) for (const [e, r] of rects) if ((!ui.panel || e.closest(".lv-page")) && ptr.x > r.left - 8 && ptr.x < r.right + 8 && ptr.y > r.top - 8 && ptr.y < r.bottom + 8 && !e.disabled && (!e._point || ptr.sign === "point")) { hit = e; break; }
  if (hit !== spent) spent = null;
  if (hit !== over) { over?.style.removeProperty("--hold"); over?.classList.remove("over"); over = hit; held = 0; hit?.classList.add("over"); }
  ui.over = !!hit; ui.busy = ui.over || ui.panel;
  if (!hit || spent) return;
  held += dt; hit.style.setProperty("--hold", Math.min(1, held / (hit._hold || HOLD)).toFixed(3));
  if (held >= (hit._hold || HOLD)) { spent = hit; hit.style.removeProperty("--hold"); hit.click(); }
}

// Dressing up the player's own hand: henna and bangles. The camera picture is shown a moment late (engine/mirror.js), so what
// is worn never slips. Every press on a button brings the next one.
import { stage, begin, end } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit, outlineDebug } from "../engine/outline.js";
import { loadNet, loadDesign, dropDesign, follow, paintHenna, closeNet } from "./mehndi.js";
import { el } from "../engine/ui.js";

const HENNA = [["m_p1", "m_b1"], ["m_p2", "m_b2"], ["m_p3", "m_b4"], ["m_p4", "m_b3"]];
let alive = false, ready = false, designs = [], at = 0, state = null, time = 0;
const fresh = () => ({ t: 0, drawn: 0, dry: 0, gone: 0, deep: 0 });
export const look = { dim: 0 };
export async function open(opt) {
  alive = true; ready = false; at = 0; openMirror(); openOutline(await loadNet()); await bring(0); if (!alive) return; state = fresh(); ready = true;
}
async function bring(i) { if (designs[i]) return designs[i]; const [a, b] = await Promise.all(HENNA[i].map(loadDesign)); return (designs[i] = [a, b]); }
export function close() { alive = false; ready = false; closeMirror(); closeOutline(); closeNet(); designs.forEach((d) => d.forEach(dropDesign)); designs = []; }
const DRAW = 4.6, WET = 1.8, DRY = 1.6, FALL = 1.5;
function age(dt) {
  if (!worn.on) return; const s = state; s.t += dt; const t = s.t; s.drawn = Math.min(1.05, t / DRAW); s.dry = Math.max(0, Math.min(1, (t - DRAW - WET) / DRY)); s.gone = Math.max(0, Math.min(1, (t - DRAW - WET - DRY) / FALL)); s.deep = Math.max(0, Math.min(1, (t - DRAW - WET - DRY) / 4));
}
export function frame(now, dt) {
  time += dt; begin(now); const pic = mirror(now, dt);
  if (ready && pic && worn.a > 0.01) { age(dt); outline(worn, now, dt); if (worn.on) follow(fit); const d = designs[at]; if (d) paintHenna(d[0], d[1], state, worn.a); }
  end(); window.__measure?.();
}
export const test = { set: (s) => Object.assign(state, s), next: async (i) => { await bring(i); at = i; state = fresh(); }, worn, fit };
export const debug = () => ({ ready, at, state, on: worn.on, late: late(), fit: outlineDebug(), k: fit.k, face: [...fit.face].map((v) => +v.toFixed(2)) });

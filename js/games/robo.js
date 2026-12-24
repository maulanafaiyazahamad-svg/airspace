// The player's own hand becomes a robot's.
import { stage, begin, end } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit } from "../engine/outline.js";
import { loadNet, closeNet } from "./mehndi.js";
import { models } from "../engine/model.js";
import { openGlove, closeGlove, follow, parts, rubber, gleam, dress, recolour, pose, wear, DRESSED, gloveDebug } from "./dastana.js";
let frozen = false, alive = false, ready = false, net = null;
export const look = { dim: 0 };
export async function open() { alive = true; ready = false; openMirror(); net = await loadNet(); if (!alive) return; openOutline(net); await openGlove(net); ready = alive; }
export function close() { alive = ready = false; closeMirror(); closeOutline(); closeNet(); closeGlove(); }
export function frame(now, dt) {
  begin(now); const pic = mirror(now, dt);
  if (ready && pic) { outline(worn, now, dt); if (worn.on) { follow(worn, dt); if (!frozen) dress(dt); wear.power = Math.max(0, Math.min(1, (wear.t - 1.75) * 4)); } else pose.on = pose.on && worn.a > 0.02; if (worn.a > 0.01 && fit.k) { const l = Math.min(1, 0.1 + 0.9 * fit.lamp); rubber(worn.a); models(parts([], { tint: l < 0.985 ? [0, 0, 0, (1 - l * l) * 0.8] : null }), now, { alpha: worn.a }); gleam(worn.a); } }
  end();
}
export const test = { look: (n) => { wear.look = n; }, at: (t, still = true) => { wear.t = t - 0.0001; dress(0.0001); frozen = still; }, turn: (t) => { recolour(wear.look + 1); wear.turn = t; }, wear };
export const debug = () => ({ ready, on: worn.on, late: late(), k: fit.k, glove: gloveDebug() });

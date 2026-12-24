// The player's own hand becomes a robot's.
import { stage, begin, end } from "../engine/gl.js";
import { openMirror, closeMirror, mirror, worn, late } from "../engine/mirror.js";
import { openOutline, closeOutline, outline, fit } from "../engine/outline.js";
import { loadNet, closeNet, follow as layNet, paintGlove } from "./mehndi.js";
import { models } from "../engine/model.js";
import { openGlove, closeGlove, follow, parts, pose, gloveDebug } from "./dastana.js";
let alive = false, ready = false, net = null;
export const look = { dim: 0 };
export async function open() { alive = true; ready = false; openMirror(); net = await loadNet(); if (!alive) return; openOutline(net); await openGlove(net); ready = alive; }
export function close() { alive = ready = false; closeMirror(); closeOutline(); closeNet(); closeGlove(); }
export function frame(now, dt) {
  begin(now); const pic = mirror(now, dt);
  if (ready && pic) { outline(worn, now, dt); if (worn.on) { layNet(fit); follow(worn, dt); } else pose.on = pose.on && worn.a > 0.02; if (worn.a > 0.01 && fit.k) { const l = Math.min(1, 0.1 + 0.9 * fit.lamp); paintGlove(worn.a); models(parts([], { glow: { lamp: 1.6 }, tint: l < 0.985 ? [0, 0, 0, (1 - l * l) * 0.8] : null }), now, { alpha: worn.a }); } }
  end();
}
export const test = {};
export const debug = () => ({ ready, on: worn.on, late: late(), k: fit.k, glove: gloveDebug() });

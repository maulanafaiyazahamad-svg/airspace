// A hand that shows without words what to do: it comes, takes something, moves, lets go.
import { draw, drop, stage } from "./gl.js";
import { sheet, picture, json } from "./assets.js";
let S = null, point = null, flat = null, back = null, wanted = false;
export async function loadDemo() { wanted = true; if (S) return; try { const s = await sheet("hand/pinch"); if (wanted && !S) S = s; else drop(s.all); } catch {} }
export function dropDemo() { wanted = false; if (S) { drop(S.all); S = null; } if (point) { drop(point); point = null; } if (flat) { drop(flat); flat = null; } if (back) { drop(back); back = null; } }
/** Draws the hand with the place where thumb and finger meet at x, y. closed: is it holding something? */
export function demoHand(x, y, closed, a = 0.92) {
  if (!S) return; const r = closed ? S.band : S.khula, w = Math.min(stage.W * 0.42, 210), h = (w * r.h) / r.w;
  draw(r, x + (0.5 - (closed ? 0.212 : 0.157)) * w, y + (0.5 - (closed ? 0.351 : 0.268)) * h, w, h, 0, a);
}
/** The same with a pointing hand, the tip of its first finger at x, y. */
export async function loadPoint() { wanted = true; if (point) return; try { const p = await picture("hand/point.webp"); if (wanted && !point) point = p; else drop(p); } catch {} }
export function demoPoint(x, y, a = 0.92) { if (!point) return; const h = Math.min(stage.H * 0.27, 250), w = (h * point.w) / point.h; draw(point, x + (0.5 - 0.327) * w, y + (0.5 - 0.0526) * h, w, h, 0, a); }
/** An open hand with henna on it, its middle at x, y. */
export async function loadOpen() { wanted = true; if (flat) return; try { const p = await picture("hand/open.webp"); if (wanted && !flat) flat = p; else drop(p); } catch {} }
export function demoOpen(x, y, a = 0.92) { if (!flat) return; const h = Math.min(stage.H * 0.42, 400); draw(flat, x, y, (h * flat.w) / flat.h, h, 0, a); }
/** A hand seen from its back. Gives its points on the screen and in space, for what it should wear: { pts, world, k } (k: px per unit of the template hand). */
export async function loadBack() { wanted = true; if (back) return; try { const [p, j] = await Promise.all([picture("hand/back.webp"), json("hand/back.json")]); if (wanted && !back) back = Object.assign(p, { j }); else drop(p); } catch {} }
export function demoBack(x, y, a = 0.92) { if (!back) return null; const h = Math.min(stage.H * 0.46, 430), w = (h * back.w) / back.h; draw(back, x, y, w, h, 0, a); return { pts: back.j.p.map(([X, Y]) => [x + (X - 0.5) * w, y + (Y - 0.5) * h]), world: back.j.w, k: w * back.j.k }; }

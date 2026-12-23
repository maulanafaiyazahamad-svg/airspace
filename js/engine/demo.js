// A hand that shows without words what to do: it comes, takes something, moves, lets go.
import { draw, drop, stage } from "./gl.js";
import { sheet } from "./assets.js";
let S = null, wanted = false;
export async function loadDemo() { wanted = true; if (S) return; try { const s = await sheet("hand/pinch"); if (wanted && !S) S = s; else drop(s.all); } catch {} }
export function dropDemo() { wanted = false; if (S) { drop(S.all); S = null; } }
/** Draws the hand with the place where thumb and finger meet at x, y. closed: is it holding something? */
export function demoHand(x, y, closed, a = 0.92) {
  if (!S) return; const r = closed ? S.band : S.khula, w = Math.min(stage.W * 0.42, 210), h = (w * r.h) / r.w;
  draw(r, x + (0.5 - (closed ? 0.212 : 0.157)) * w, y + (0.5 - (closed ? 0.351 : 0.268)) * h, w, h, 0, a);
}

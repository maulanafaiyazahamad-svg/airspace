// The hand that shows without words what to do: it comes, takes something, moves, lets go. It is the hand in 3D (hand3d.js), so its fingers really
// close, and its arm comes from below the screen like the arm of somebody who sits next to the player.
import { stage } from "./gl.js";
import { seen } from "./model.js";
import { loadHand3d, handReady, newHand, turned, settle, reach, drawHands, mixed, POSES } from "./hand3d.js";

const kinds = {}; let last = 0, step = 0.016;
export const loadDemo = () => loadHand3d().then(() => {}, () => {}), loadPoint = loadDemo, loadOpen = loadDemo, loadBack = loadDemo;
export function dropDemo() { for (const k in kinds) delete kinds[k]; }           // the hand itself stays: the next game needs it too
const size = () => Math.min(stage.H * 0.145, stage.W * 0.31, 132);
/** One hand for every way of showing; it remembers how far its fingers are. */
function mine(name, pose) { let h = kinds[name]; if (!h) { h = kinds[name] = newHand(1); h.pose = Float32Array.from(POSES[pose]); h.k = 0; h.t = 0; } const now = stage.t; if (now !== last) { step = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; } h.fresh = now - h.t > 400; h.t = now; return h; }
const toward = (h, to, speed) => (h.k = h.fresh ? to : h.k + (to - h.k) * (1 - Math.exp(-step / speed)));
function show(h, x, y, z, on, a) { h.K = size(); h.x = x; h.y = y; h.z = z; settle(h, on); reach(h, stage.W * 0.62 + (x - stage.W * 0.5) * 0.55, stage.H * 1.32, stage.H * 0.22, on); drawHands([h], stage.t, { alpha: a }); }

/** A pinch: the place where thumb and first finger meet at x, y. closed: is it holding something? */
export function demoHand(x, y, closed, a = 0.96) {
  if (!handReady() || a <= 0.01) return; const h = mine("pinch", "almost"), k = toward(h, closed ? 1 : 0, 0.07); mixed(POSES.almost, POSES.pinch, k, h.pose);
  turned(h, 1.0, 0.04, -0.5 + (x / stage.W - 0.5) * 0.3); show(h, x, y, 0, [4, 8], a);
}
/** A pointing finger, its tip at x, y. */
export function demoPoint(x, y, a = 0.96) { if (!handReady() || a <= 0.01) return; const h = mine("point", "point"); turned(h, 0.12, -0.42, -0.24 + (x / stage.W - 0.5) * 0.3); show(h, x, y, 0, 8, a); }
/** An open hand, seen from inside or from its back, its middle at x, y. */
export function demoOpen(x, y, a = 0.96, back = false) { if (!handReady() || a <= 0.01) return null; const h = mine(back ? "back" : "open", "open"); turned(h, back ? 0 : Math.PI, 0, 0); show(h, x, y, 0, 9, a); return h; }
export const demoBack = (x, y, a) => demoOpen(x, y, a, true);
const FINGERS = ["fist", "point", "v", "three", "four", "open"], sign = new Float32Array(25);
/** A right hand that shows a sign, or a number from 0 to 5, its middle at x, y. big: from the wrist to the first joint of the middle finger, in pixels. mirror: as the player sees it in a mirror, from inside; else from its back.
 *  The fingers move from one sign to the next. Gives the hand: h.J are its 21 points on the screen. */
export function demoSign(pose, x, y, big, mirror, a = 0.96) {
  if (!handReady() || a <= 0.01) return null; const name = typeof pose === "number" ? FINGERS[pose] : pose, h = mine("sign", name); h.side = mirror ? -1 : 1; mixed(h.pose, POSES[name], h.fresh ? 1 : 1 - Math.exp(-step / 0.055), sign); h.pose.set(sign);
  turned(h, mirror ? Math.PI + 0.12 : 0.1, 0.03, -0.06 + 0.02 * Math.sin(stage.t / 700)); h.K = big; h.x = x; h.y = y; h.z = 0; settle(h, 9); reach(h, x + stage.W * 0.16, stage.H * 1.35, stage.H * 0.14, 9); drawHands([h], stage.t, { alpha: a }); return h;
}
/** The ends of the fingers that show the number n: first, middle, ring, little, thumb. */
export const demoTips = (h, n) => [8, 12, 16, 20, 4].slice(0, n).map((i) => seen(...h.J[i]));

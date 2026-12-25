// The hand that shows without words what to do: it comes, takes something, moves, lets go. It is the hand in 3D (hand3d.js), so its fingers really
// close, and its arm comes from below the screen like the arm of somebody who sits next to the player.
import { stage } from "./gl.js";
import { ptr } from "./pointer.js";
import { seen } from "./model.js";
import { loadHand3d, handReady, newHand, turned, settle, reach, drawHands, mixed, POSES } from "./hand3d.js";

const kinds = {}; let last = 0, step = 0.016;
export const loadDemo = () => loadHand3d().then(() => {}, () => {}), loadPoint = loadDemo, loadOpen = loadDemo, loadBack = loadDemo;
export function dropDemo() { for (const k in kinds) delete kinds[k]; }           // the hand itself stays: the next game needs it too
const size = () => Math.min(stage.H * 0.145, stage.W * 0.31, 132);
/** One hand for every way of showing; it remembers how far its fingers are. */
function mine(name, pose) { let h = kinds[name]; if (!h) { h = kinds[name] = newHand(1); h.pose = Float32Array.from(POSES[pose]); h.k = 0; h.t = 0; } const now = stage.t; if (now !== last) { step = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; } h.fresh = now - h.t > 400; h.t = now; return h; }
const toward = (h, to, speed) => (h.k = h.fresh ? to : h.k + (to - h.k) * (1 - Math.exp(-step / speed)));
/** a: how much of it is there. It doesn't fade in like a ghost, it comes from outside at the lower right and goes back there, and its shoulder stays at that side, so that the arm covers little of the game. */
function show(h, x, y, z, on, a) {
  const { W, H } = stage, e = (1 - Math.min(1, a / 0.78)) ** 1.5; h.K = size(); h.x = x + e * W * 0.34; h.y = y + e * (H + h.K * 2 - y); h.z = z; settle(h, on);
  reach(h, W * 0.86 + (h.x - W * 0.5) * 0.3, H * 1.32, H * 0.22, on); drawHands([h], stage.t);
}

/** A pinch: the place where thumb and first finger meet at x, y. closed: is it holding something? */
export function demoHand(x, y, closed, a = 0.96) {
  if (!handReady() || a <= 0.01) return; const h = mine("pinch", "almost"), k = toward(h, closed ? 1 : 0, 0.07); mixed(POSES.almost, POSES.pinch, k, h.pose);
  turned(h, 1.0, 0.04, -0.5 + (x / stage.W - 0.5) * 0.3); show(h, x, y, 0, [4, 8], a);
}
/** Two hands on top of each other are a muddle: where the player's hand is, the drawn one goes out of its way. Gives how much of it stays. */
function room(h, x, y) {
  const s = (size() + ptr.size) / 2, e = ptr.on ? Math.hypot((ptr.cx - x - size() * 0.35) / (1.15 * s), (ptr.cy - y - size() * 1.35) / (1.9 * s)) : 9, want = Math.max(0, Math.min(1, (e - 0.95) / 0.35));
  return (h.room = h.fresh ? want : h.room + (want - h.room) * (1 - Math.exp(-step / 0.12)));
}
/** A pointing finger, its tip at x, y. stay: also where the player's hand is, for games in which that one is cut out afterwards (cutHand) and so lies in front of it. */
export function demoPoint(x, y, a = 0.96, stay = false) { if (!handReady() || a <= 0.01) return; const h = mine("point", "point"); if (!stay && (a *= room(h, x, y)) <= 0.01) return; turned(h, 0.12, -0.42, -0.24 + (x / stage.W - 0.5) * 0.3); show(h, x, y, 0, 8, a); }
/** An open hand, seen from inside or from its back, its middle at x, y. */
export function demoOpen(x, y, a = 0.96, back = false) { if (!handReady() || a <= 0.01) return null; const h = mine(back ? "back" : "open", "open"); turned(h, back ? 0 : Math.PI, 0, 0); show(h, x, y, 0, 9, a); return h; }
export const demoBack = (x, y, a) => demoOpen(x, y, a, true);
/** What nails, rings and bangles are laid on: the points of a hand on the screen, in space the way the tracker says it, k = px per unit of the template hand, the arm; and draw(), which draws the hand itself. */
export function wearer(h, a = 1) {
  const J = h.J.map((q, i) => (i && i % 4 === 0 ? tip(h.J[i - 1], q, h.K * 0.15) : q)), w = J[0], m = 0.0916 / h.K, o = seen(...h.at([0, 0, -0.03])), e = seen(...h.at([-h.arm[0], -h.arm[1], -h.arm[2] - 0.03])), l = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1;
  return { h, pts: J.map((q) => seen(...q)), world: J.map((q) => [(q[0] - w[0]) * m, (q[1] - w[1]) * m, (w[2] - q[2]) * m]), k: h.K / 305, wide: 0.86, arm: { x: o[0], y: o[1], dx: (e[0] - o[0]) / l, dy: (e[1] - o[1]) / l }, draw: () => drawHands([h], stage.t, { alpha: a }) };
}
/** The tracker's point at the end of a finger lies under the nail, not at the very end. */
const tip = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return b.map((v, i) => v + ((a[i] - v) * d) / l); };
/** An open hand that wears things, its middle at x, y. yaw 0: its back, half a turn: its inside. ink: henna, see loadInk() in hand3d.js. bare: how much of the arm is seen. Gives the same as wearer(). */
export function demoWorn(x, y, yaw, { a = 1, ink = null, dye = null, bare = 0 } = {}) {
  if (!handReady() || a <= 0.01) return null; const h = mine("worn", "open"); Object.assign(h, { ink, dye, bare, K: Math.min(stage.H * 0.18, stage.W * 0.36, 170), x, y, z: 0 }); turned(h, yaw, -0.05, 0.03 * Math.sin(stage.t / 900)); settle(h, 9); reach(h, x + stage.W * 0.10, stage.H * 1.4, stage.H * 0.1, 9); return wearer(h, a);
}
const FINGERS = ["fist", "point", "v", "three", "four", "open"], sign = new Float32Array(25);
/** A right hand that shows a sign, or a number from 0 to 5, its middle at x, y. big: from the wrist to the first joint of the middle finger, in pixels. mirror: as the player sees it in a mirror, from inside; else from its back.
 *  The fingers move from one sign to the next. Gives the hand: h.J are its 21 points on the screen. */
export function demoSign(pose, x, y, big, mirror, a = 0.96) {
  if (!handReady() || a <= 0.01) return null; const name = typeof pose === "number" ? FINGERS[pose] : pose, h = mine("sign", name); h.side = mirror ? -1 : 1; mixed(h.pose, POSES[name], h.fresh ? 1 : 1 - Math.exp(-step / 0.055), sign); h.pose.set(sign);
  turned(h, mirror ? Math.PI + 0.12 : 0.1, 0.03, -0.06 + 0.02 * Math.sin(stage.t / 700)); h.K = big; h.x = x; h.y = y; h.z = 0; settle(h, 9); reach(h, x + stage.W * 0.16, stage.H * 1.35, stage.H * 0.14, 9); drawHands([h], stage.t, { alpha: a }); return h;
}
/** The ends of the fingers that show the number n: first, middle, ring, little, thumb. */
export const demoTips = (h, n) => [8, 12, 16, 20, 4].slice(0, n).map((i) => seen(...h.J[i]));

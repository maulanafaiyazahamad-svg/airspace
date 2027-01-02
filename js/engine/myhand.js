// The player's own hand as the hand in 3D (hand3d.js), the way they see it themselves: from its back, with the arm coming from below. For painted worlds
// that don't show the camera's picture. The tracker's points become the bend of every finger and the way the palm looks, and both are kept calm.
import { hand, view } from "../core.js";
import { stage } from "./gl.js";
import { ptr, easyReach } from "./pointer.js";
import { newHand, read, settle, reach, V, mixed, POSES } from "./hand3d.js";

const { unit, cross, add, times, dot } = V, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const me = newHand(1); const mid = [0, 0];
const goal = { pose: Float32Array.from(POSES.relax), R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, sum = new Float32Array(25); let at = 0, which = 0, W = null, off = 0;
export function openMine() { me.on = false; at = which = 0; me.K = 0; }

/** Is it a right hand? The tracker's word counts, but a hand whose fingers seem to bend backwards is the other one. */
function sideOf(P) {
  let bent = 0; const y = unit(V.sub(P[9], P[0])), z = unit(cross(V.sub(P[17], P[5]), y)); for (let f = 5; f < 20; f += 4) { const a = unit(V.sub(P[f + 1], P[f])), b = unit(V.sub(P[f + 3], P[f + 1])); bent += dot(a, z) - dot(b, z) + 0.6 * -dot(b, z); }
  which = clamp(which + (hand.side === "Left" ? -0.22 : 0.22) + clamp(bent * 0.16, -0.4, 0.4), -1.6, 1.6); if (which > 0.25) return 1; if (which < -0.25) return -1; return me.side;
}
/** Call it in every frame while ptr.on. pinch: 0 to 1, how much thumb and first finger hold something whatever the real ones do. least, most: how big it may be (wrist to the first joint of the middle finger, px).
 *  The palm is where the player's is. Gives the place between the ends of thumb and first finger: [x, y]. */
export function followMine(dt, { pinch = 0, least = 70, most = 130 } = {}) {
  const first = !me.on, mx = view.facing === "user" ? -1 : 1; me.on = true;
  if (hand.world) {
    if (first || hand.detT !== at) {
      at = hand.detT; const w = hand.world; W ||= Array.from({ length: 21 }, () => [0, 0, 0]); for (let i = 0; i < 21; i++) { W[i][0] = mx * w[i][0]; W[i][1] = -w[i][1]; W[i][2] = -mx * w[i][2]; }
      const s = sideOf(W); if (s !== me.side) { me.side = s; off = 0; } if (s < 0) for (const p of W) p[0] = -p[0]; const r = read(W, goal.pose); goal.R = r.R;
    }
  } else { const s = hand.side === "Left" ? -1 : 1, a = (ptr.angle + Math.PI / 2) * s; me.side = s; goal.R = [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]]; goal.pose.set(ptr.fist ? POSES.fist : ptr.sign === "point" ? POSES.point : ptr.grab ? POSES.pinch : POSES.relax); }
  const f = first ? 1 : 1 - Math.exp(-dt / 0.065); mixed(me.pose, goal.pose, f, sum); me.pose.set(sum);
  off += (pinch - off) * (first ? 1 : 1 - Math.exp(-dt / 0.12)); if (off > 0.01) { const p = POSES.pinch; for (const i of [0, 1, 2, 12, 16, 17, 18, 19, 20, 21, 22, 23, 24]) me.pose[i] += (p[i] - me.pose[i]) * off; }
  const y = unit(add(times(me.R[1], 1 - f), goal.R[1], f)), z0 = add(times(me.R[2], 1 - f), goal.R[2], f), x = unit(cross(y, z0)); if (Math.hypot(...z0) > 0.2) me.R = [x, y, cross(x, y)];
  const big = clamp(ptr.size * 1.08, least, most); me.K = me.K && !first ? me.K + (big - me.K) * Math.min(1, dt * 2.5) : big;
  easyReach(mid); me.x = mid[0]; me.y = mid[1]; me.z = 0; settle(me, MIDDLE); reach(me, stage.W * (0.5 + 0.3 * me.side), stage.H * 1.34, stage.H * 0.16, MIDDLE);
  return held();
}
/** Only which hand it is, 1: right, -1: left. For games where the hand on the screen does something else than the player's fingers, like holding a bat. */
export function sideNow() {
  if (!hand.world) return (me.side = hand.side === "Left" ? -1 : 1); if (hand.detT === at) return me.side;
  at = hand.detT; const w = hand.world, mx = view.facing === "user" ? -1 : 1; W ||= Array.from({ length: 21 }, () => [0, 0, 0]); for (let i = 0; i < 21; i++) { W[i][0] = mx * w[i][0]; W[i][1] = -w[i][1]; W[i][2] = -mx * w[i][2]; } return (me.side = sideOf(W));
}
const MIDDLE = [0.06, 0.74, -0.04], spot = [0, 0];                   // the place in the hand that lies where the tracker's middle of the palm is
function held() { const a = me.J[4], b = me.J[8], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2, D = stage.H * 1.5, k = D / Math.max(D * 0.06, D - z); spot[0] = stage.W / 2 + (x - stage.W / 2) * k; spot[1] = stage.H / 2 + (y - stage.H / 2) * k; return spot; }

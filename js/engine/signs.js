// Which fingers are stretched out: for games that read a sign (stone, paper, scissors) or count fingers.
//
// The tracker gives every point twice, in the picture and in space, and each has its own mistakes: in space a folded finger that can't be seen behind the back of the hand
// often looks straight, in the picture a folded finger of a hand that leans over looks long. So a finger only counts as straight if both say so.
// tools/fingers.js tries this on pictures of hands seen from all sides.
const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const KNUCKLE = [5, 9, 13, 17], out = [0, 0, 0, 0];

/** How straight the four fingers are, 0 to 1 each. p: the 21 points in the picture, w: the same in space, may be null. */
export function straight(p, w) {
  let L = 0; for (const k of KNUCKLE) L += d2(p[0], p[k]) / 4; L = L || 1;
  for (let f = 0; f < 4; f++) {
    const k = KNUCKLE[f], ax = p[k][0] - p[0][0], ay = p[k][1] - p[0][1], l = Math.hypot(ax, ay) || 1;
    const far = ((p[k + 3][0] - p[k][0]) * ax + (p[k + 3][1] - p[k][1]) * ay) / l / L;            // how far the fingertip goes on beyond the knuckle, in palms: about 1 for a straight finger, below 0 for a folded one
    out[f] = Math.min(ramp(far, 0.2, 0.6), w ? ramp(d3(w[0], w[k + 3]) / (d3(w[0], w[k]) || 1), 1.1, 1.45) : 1);
  }
  return out;
}

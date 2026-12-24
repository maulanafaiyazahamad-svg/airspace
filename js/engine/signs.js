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

// For counting, thumb included. The limits were worked out from 700 sightings of a hand from all sides (tools/art/fitfingers.py), one small formula for every finger.
const five = [0, 0, 0, 0, 0], sub = (a, b, o) => { o[0] = a[0] - b[0]; o[1] = a[1] - b[1]; o[2] = (a[2] || 0) - (b[2] || 0); return o; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
/** How far the points i to j reach along the way from the points a to b, in units of L. */
const along = (p, i, j, a, b, L) => { sub(p[b], p[a], A); sub(p[j], p[i], B); return dot(A, B) / (Math.hypot(...A) || 1) / L; };
/** Is it stretched? Thumb, first, middle, ring and little finger. Above 0 yes, below 0 no, and the nearer to 0 the less sure: 1 is right three times out of four, 2 seven times out of eight. */
export function fingers(p, w) {
  const flat = !w; w ||= p; let L = 0, M = 0; for (const k of KNUCKLE) { L += d2(p[0], p[k]) / 4; M += dist(w[0], w[k]) / 4; } L ||= 1; M ||= 1; const far = (k) => along(p, k, k + 3, 0, k, L), gap = (k) => (d2(p[k + 3], p[k + 7]) + d2(p[k + 2], p[k + 6])) / 2 / L;
  five[0] = 2.8 * along(p, 5, 4, 17, 5, L) + 4.38 * along(w, 5, 4, 17, 5, M) + 3.78 * (dist(w[4], w[6]) / M) - 4.36;                           // how far out the tip is, and how far from the first finger
  five[1] = 6.53 * (dist(w[0], w[8]) / (dist(w[0], w[5]) || 1)) + 2.19 * gap(5) - 0.5 * (far(5) - far(9)) - 8.2;
  sub(w[9], w[0], B); sub(w[10], w[9], C); const root = flat ? Math.acos(Math.min(1, d2(p[9], p[10]) / L / 0.55)) * 57.3 : Math.acos(Math.max(-1, Math.min(1, dot(B, C) / (Math.hypot(...B) * Math.hypot(...C) || 1)))) * 57.3; five[2] = 2.98 * far(9) - 0.0742 * root + 0.95 * gap(5) + 1.75;
  five[3] = 2.82 * far(13) + 3.57 * along(w, 13, 16, 0, 13, M) - 2.24;
  sub(p[17], p[0], A); sub(p[20], p[17], B); const side = Math.abs(A[0] * B[1] - A[1] * B[0]) / (Math.hypot(A[0], A[1]) || 1) / L; five[4] = 6.85 * along(w, 17, 20, 0, 17, M) + 5.97 * ((d2(p[17], p[18]) + d2(p[18], p[19]) + d2(p[19], p[20])) / L) - 4.23 * side - 6.13;
  return five;
}

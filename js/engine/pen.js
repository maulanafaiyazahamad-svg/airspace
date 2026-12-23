// The line behind the fingertip. The tracker sees the finger only 10 to 60 times a second; this lays a smooth
// curve through those sightings, so a heart is round on a slow phone too. The last bit, up to where the
// finger is now, is a guess that is replaced when the next sighting comes.
const STEP = 5;
function bow(out, a, b, c, d) {                              // from b to c, bending the way the line comes from a and goes on to d
  const ab = Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 0.01, bc = Math.sqrt(Math.hypot(c[0] - b[0], c[1] - b[1])) || 0.01, cd = Math.sqrt(Math.hypot(d[0] - c[0], d[1] - c[1])) || 0.01, n = Math.max(1, Math.round((bc * bc) / STEP));
  const m = (k) => [c[k] - b[k] + bc * ((b[k] - a[k]) / ab - (c[k] - a[k]) / (ab + bc)), c[k] - b[k] + bc * ((d[k] - c[k]) / cd - (d[k] - b[k]) / (bc + cd))], [x1, x2] = m(0), [y1, y2] = m(1);
  for (let i = 1; i <= n; i++) { const h = i / n, h2 = h * h, h3 = h2 * h, p = (k, u, v) => (2 * (b[k] - c[k]) + u + v) * h3 + (-3 * (b[k] - c[k]) - 2 * u - v) * h2 + u * h + b[k]; out.push([p(0, x1, x2), p(1, y1, y2)]); }
}
const over = (p, q) => [2 * p[0] - q[0], 2 * p[1] - q[1]];
function lay(out, S, from, to) { for (let i = from; i < to; i++) bow(out, S[i - 1] || over(S[i], S[i + 1]), S[i], S[i + 1], S[i + 2] || over(S[i + 1], S[i])); return out; }
export function penLine() {
  let S = [], done = 0;
  return {
    get seen() { return S; }, start(p) { S = p.slice(); done = 0; return [[S[0][0], S[0][1]]]; },
    /** A new sighting [x, y, ...]. Returns the points that are now certain. */
    add(p) { S.push(p); const out = lay([], S, done, Math.max(done, S.length - 2)); done = Math.max(done, S.length - 2); return out; },
    /** From the last certain point to the pen now. */
    tail(x, y) { const l = S[S.length - 1], T = Math.hypot(x - l[0], y - l[1]) > 2 ? [...S, [x, y]] : S; return lay([], T, done, T.length - 1); },
    /** The whole line. */
    all() { return lay([[S[0][0], S[0][1]]], S, 0, S.length - 1); },
  };
}

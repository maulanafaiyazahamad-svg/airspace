// Does the striker stay where the pull began? node tools/carrom/pull.mjs
// Made-up ways of a hand that slides, rests and pulls, seen as badly as by a phone, smoothed as in js/engine/mirror.js: how far (cm) is the striker from its right place when the pull has begun?
// "without" = only told by how far down the hand is, "began" = with began() in js/games/takhta.js.
import * as T from "../../js/games/takhta.js";
const PX = 4.67, rnd = (a, b) => a + Math.random() * (b - a), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** a hand that slides sx px (with a slope), rests, pulls len px at an angle; sharp: at full speed at once, like the test's hand */
function path({ slide, slope, rest, len, ang, tSlide, tPull, sharp, curve }) { const f = sharp ? (t) => clamp(t, 0, 1) : ease; return (t) => { const a = f(t / tSlide), b = f((t - tSlide - rest) / tPull), w = ang + curve * b; return [slide * a - Math.cos(w) * len * b, slide * slope * a + Math.sin(w) * len * b]; }; }
function play(o, fps, seen, noise, rule) {                       // fps = pictures drawn, seen = pictures of the camera and sightings of the hand in a second
  const way = path(o), end = o.tSlide + o.rest + o.tPull, pts = []; for (let t = -0.4; t < end + 0.3; t += 1 / seen) { const p = way(t); pts.push([t, p[0] + rnd(-noise, noise), p[1] + rnd(-noise, noise)]); }
  // what mirror.js makes of it: a straight line laid through the sightings around the moment
  const est = (t, v) => { const k = clamp((v - 0.15) / 0.9, 0, 1), f = k * k * (3 - 2 * k), sg = (130 + (18 + (1 / seen) * 330 - 130) * f) / 1000; let s0 = 0, s1 = 0, s2 = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0; for (const q of pts) { const d = q[0] - t, w = Math.exp(-0.5 * (d / sg) ** 2); if (w < 1e-4 || q[0] > t + 0.1) continue; s0 += w; s1 += w * d; s2 += w * d * d; x0 += w * q[1]; x1 += w * d * q[1]; y0 += w * q[2]; y1 += w * d * q[2]; } const r = s2 + s0 * sg * sg * (0.02 + 0.9 * (1 - f)), D = s0 * r - s1 * s1; return [(r * x0 - s1 * x1) / D, (r * y0 - s1 * y1) / D]; };
  const h = { y: 0, x: null, way: [] }, rest = 46, dt = 1 / fps; let vx = 0, vy = 0, last = null, sx = 0, wander = 0; const truth = o.slide / PX;
  let shown = -9, p = null; for (let t = -0.3; t < end + 0.5; t += dt * rnd(0.8, 1.2)) {
    const s = Math.floor(t * seen) / seen; if (s > shown) { shown = s; const a = way(s - 0.03), b = way(s + 0.03), v = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06 / 95; p = est(s, v); h.way.push([s, p[0] / PX, p[0], p[1]]); if (h.way.length > 60) h.way.shift(); }
    if (last) { const k = Math.min(1, dt * 14); vx += ((p[0] - last[0]) / dt - vx) * k; vy += ((p[1] - last[1]) / dt - vy) * k; } last = p;
    const want = p[0] / PX, dy = p[1] - h.y; if (Math.abs(vx) > 1.6 * Math.abs(vy) || dy < 0) h.y += (p[1] - h.y) * Math.min(1, dt * 7);
    const from = rule ? T.began(h.way, 30, 1) : null; if (from !== null) h.x = from; else if (dy < rest * 0.22 || h.x === null) h.x = want; sx += ((from ?? want) - sx) * Math.min(1, dt * 15 * (from === null ? 1 - ease((dy / rest - 0.2) / 0.6) : 1)); if (t > o.tSlide + o.rest) wander = Math.max(wander, Math.abs(sx - truth));
    if (dy > rest) return [Math.abs(h.x - truth), wander];
  } return [NaN, NaN];
}
const show = (name, make) => { for (const [fps, seen] of [[60, 30], [30, 15], [24, 10], [20, 5]]) { const out = []; for (const rule of [0, 1]) { const e = [], w = []; let none = 0; for (let i = 0; i < 1500; i++) { const [a, b] = play(make(), fps, seen, 0.8, rule); if (a !== a) none++; else { e.push(a); w.push(b); } } e.sort((a, b) => a - b); w.sort((a, b) => a - b); out.push(`${rule ? "began" : "without"}: half under ${e[e.length >> 1].toFixed(2)}, 9 of 10 under ${e[(e.length * 0.9) | 0].toFixed(2)} cm, wanders ${w[(w.length * 0.9) | 0].toFixed(2)}${none ? ", never pulled " + none : ""}`); } console.log(name.padEnd(26), `${fps} frames, ${seen} pictures   `, out.join("   |   ")); } };
const D = Math.PI / 180;
show("the test's hand", () => ({ slide: 56, slope: 0, rest: rnd(0, 0.15), len: 165, ang: 122.3 * D, tSlide: 0.26, tPull: 0.42, sharp: true, curve: 0 }));
show("a person, rests first", () => ({ slide: rnd(-90, 90), slope: rnd(-0.25, 0.25), rest: rnd(0.2, 0.6), len: rnd(100, 190), ang: rnd(55, 125) * D, tSlide: rnd(0.3, 0.8), tPull: rnd(0.4, 1.3), sharp: false, curve: rnd(-0.25, 0.25) }));
show("a person, without a rest", () => ({ slide: rnd(-90, 90), slope: rnd(-0.25, 0.25), rest: rnd(0, 0.08), len: rnd(100, 190), ang: rnd(55, 125) * D, tSlide: rnd(0.3, 0.8), tPull: rnd(0.4, 1.3), sharp: false, curve: rnd(-0.25, 0.25) }));
show("pulls at once", () => ({ slide: 0, slope: 0, rest: 0, len: rnd(100, 190), ang: rnd(50, 130) * D, tSlide: 0.05, tPull: rnd(0.3, 1.5), sharp: false, curve: rnd(-0.25, 0.25) }));

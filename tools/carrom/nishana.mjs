// How many shots does a level of Carrom take? A child and a grown-up play each of them many times: they find a good shot, but aim as shakily as a hand in the air.
//   node nishana.mjs <from> <to> [times: 40]        prints for every level the pieces, the shots of both (in 25, 50, 75 of 100 tries), and at the end the row SHOTS for js/games/nishana.js
//   node nishana.mjs <from> <to> draw                prints where the pieces lie
import * as T from "../../js/games/takhta.js"; import { level, lay } from "../../js/games/nishana.js";
const [from = 1, to = 20, N = "40"] = process.argv.slice(2), bell = () => { let q = 0; for (let i = 0; i < 6; i++) q += Math.random(); return (q - 3) * 1.41; }, HANDS = { child: [0.055, 0.35], grown: [0.03, 0.8] };
if (N === "draw") { for (let n = +from; n <= +to; n++) { const l = level(n); if (l.coins) console.log(n, l.coins.length, "pieces", l.coins.map((c) => c.map((v) => v.toFixed(0)).join(",")).join("  ")); } process.exit(); }
const flip = (L) => L.map((b) => ({ ...b, y: -b.y }));
function tries([err, skill], coins) {
  let L = coins.map((c) => T.piece(...c)), k = 0; while (L.length && k < 30) {
    const g = T.thinks(flip(L), T.LINE, skill); let r; do r = g.next(); while (!r.done); const w = r.value; if (!w) break; const a = T.magnet(L, w.x, -T.LINE, -w.a + bell() * err), q = T.play(L, w.x, -T.LINE, a, w.v * (0.92 + 0.2 * Math.random()), 1 / 420); const left = q.left.filter((b) => b.on && b.k), kinds = [1, 2, 3].flatMap((v) => Array(L.filter((b) => b.k === v).length - left.filter((b) => b.k === v).length).fill(v)); if (q.foul || !kinds.includes(T.QUEEN)) k++; if (q.foul && kinds.length) left.push(T.piece(kinds[(Math.random() * kinds.length) | 0], ...T.centre(left))); L = left;
  } return k;
}
/** A game against the robot, as in carrom.js: who pockets something goes on, the striker in a pocket gives a piece back. */
export const ROBOT = [[0, 0.12], [0, 0.085], [0.1, 0.062], [0.25, 0.044], [0.4, 0.032], [0.6, 0.022], [1, 0.015]];
function game([err, skill], l) {
  const i = Math.min(5, l.robot * 6 | 0), f = l.robot * 6 - i, bot = [0, 1].map((j) => ROBOT[i][j] + (ROBOT[i + 1][j] - ROBOT[i][j]) * f); let L = lay(l), p = [0, 0], got = [[], []], who = 0, k = 0, turns = 0;
  while (L.length && p[0] < l.need && p[1] < l.need && k < 80) {
    k++; const me = who === 0, y = me ? -T.LINE : T.LINE, g = T.thinks(me ? flip(L) : L, T.LINE, me ? skill : bot[0]); let r; do r = g.next(); while (!r.done); const w = r.value; if (!w) break; const a = me ? T.magnet(L, w.x, y, -w.a + bell() * err) : w.a + bell() * bot[1], q = T.play(L, w.x, y, a, w.v, 1 / 420), left = q.left.filter((b) => b.on && b.k);
    p[who] += q.points; if (q.points) got[who].push(q.points); L = left; if (q.foul && got[who].length) { const v = got[who].pop(), kind = v >= 5 ? 3 : v >= 2 ? 2 : 1; p[who] -= T.WORTH[kind]; if (v > T.WORTH[kind]) got[who].push(v - T.WORTH[kind]); L.push(T.piece(kind, ...T.centre(L))); } if (!q.points || q.foul) { who = 1 - who; turns++; }
  } return [p[0], p[1], k, turns];
}
const at = (l, q) => l[Math.floor(q * (l.length - 1))]; let out = "";
for (let n = +from; n <= +to; n++) {
  const l = level(n); if (!l.coins) { const all = Object.fromEntries(Object.entries(HANDS).map(([w, h]) => [w, Array.from({ length: +N }, () => game(h, l))])), say = (w) => { const g = all[w], won = g.filter((q) => q[0] >= l.need); return `${w} wins ${Math.round((100 * won.length) / g.length)}%, the robot then has ${[0.25, 0.5, 0.75].map((q) => at(won.map((v) => v[1]).sort((a, b) => a - b), q)).join(" ")}, shots ${at(g.map((q) => q[2]).sort((a, b) => a - b), 0.5)}`; }; console.log(String(n).padStart(3), "against the robot", l.robot.toFixed(2), l.rack, "pieces, need", l.need, " ", say("child"), " ", say("grown")); continue; }
  const r = {}; for (const w in HANDS) r[w] = Array.from({ length: +N }, () => tries(HANDS[w], l.coins)).sort((a, b) => a - b); const c = l.coins.length, three = Math.max(c > 3 ? Math.ceil(c * 0.8) : c, at(r.grown, 0.45)), two = Math.max(three + 1, at(r.child, 0.45)), shots = Math.max(two + 1, n < 5 ? c * 2 + 2 : 0, at(r.child, 0.9 - 0.12 * Math.min(1, n / 40))); out += [shots, three, two].map((v) => Math.min(35, v).toString(36)).join("");
  console.log(String(n).padStart(3), c, "pieces  child", [0.25, 0.5, 0.75].map((q) => at(r.child, q)).join(" "), " grown", [0.25, 0.5, 0.75].map((q) => at(r.grown, q)).join(" "), "  now", l.shots, l.three, l.two, "  better", shots, three, two);
}
console.log("SHOTS", out);

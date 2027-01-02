// The levels of Carrom. In most of them a few pieces lie on the board in a figure, and all of them have to go into the
// pockets with so many shots; the shot that pockets the queen is free. Every fifth one is a game against the robot. The same
// number is always the same level. Nothing is drawn in here. tools/carrom/nishana.mjs plays them all and says how many shots they take.
import { BLACK as B, WHITE as W, QUEEN as Q, CORNER, COIN, piece, rack } from "./takhta.js";

const PI = Math.PI, D = 2 * COIN * 1.02;
/** So far from the far pocket on the left (-1) or right (1), on the way to the middle, and so far beside that way. */
const off = (s, d, side = 0) => { const c = CORNER - 0.5 - d * 0.7071; return [s * (c - side * 0.7071), c + side * 0.7071]; };
const row = (n, gap, y = 0, x = 0) => Array.from({ length: n }, (_, i) => [x + (i - (n - 1) / 2) * gap, y]), ring = (n, r, turn = 90, x = 0, y = 0) => Array.from({ length: n }, (_, i) => { const a = ((turn + (i * 360) / n) * PI) / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
/** n places from the middle to both sides, by turns left and right: f(how far out, which side) */
const pairs = (n, f) => Array.from({ length: n }, (_, i) => f(i >> 1, i % 2 ? 1 : -1)), two = (l) => l.map(([x, y], i) => [i % 2 ? B : W, x, y]), queen = (x = 0, y = 0) => [[Q, x, y]];
/** The first ones by hand: one new thing after the other. */
const FIRST = [
  () => two([off(1, 9)]), () => two([off(-1, 10), off(1, 10)]), () => two([off(-1, 13), off(1, 9), [0, 20]]), () => [...two([off(-1, 11), off(1, 11)]), ...queen(0, 14)], null,
  () => two([off(-1, 9), off(1, 9), off(-1, 21), off(1, 21)]), () => [...two(row(4, 13, 15)), ...queen(0, 25)], () => two([...ring(3, 2.24, 90, 0, 8), off(-1, 8), off(1, 8)]), () => [...two(ring(4, 13, 45, 0, 6)), ...queen(0, 6)], null,
];
/** The figures of all later ones. m: how many pieces, s: 0 to 1, makes each a little different. */
const SHAPES = [
  (m, s) => [...two(ring(m - 1, 11 + s * 5, 90 + s * 40, 0, 5)), ...queen(0, 5)],                                                      // a flower with the queen in it
  (m, s) => two([...row(Math.ceil(m / 2), 9 + s * 3, 20), ...row(m >> 1, 9 + s * 3, 8)]),                                              // two rows
  (m, s) => two(pairs(m, (e, q) => off(q, 8 + e * 10 + s * 4, q * e))),                                                              // on both ways to the pockets
  (m, s) => [...two(pairs(m - 1, (e, q) => [q * (e + 1) * (5.4 + s), 21 - (e + 1) * (5 + s)])), ...queen(0, 22)],                    // an arrow
  (m, s) => two(Array.from({ length: m }, (_, i) => { let r = 0, c = i; while (c > r) { c -= r + 1; r++; } return [(c - r / 2) * D, 6 + s * 5 + r * D * 0.866]; })),        // a heap that has to be broken up
  (m, s) => two(pairs(m, (e, q) => [q * (4 + e * (6 + s)), 3 + s * 3 + e * (5.5 + s)])),                                             // a V
  (m, s) => [...two(pairs(m - 1, (e, q) => { const a = ((90 + (e * 360) / Math.ceil((m - 1) / 2)) * PI) / 180, r = 14.4 + s * 3 + q * D * 0.51; return [r * Math.cos(a), 5 + r * Math.sin(a)]; })), ...queen(0, 5)],        // pairs around the queen
  (m, s) => two([[-9 - s * 2, 18], [9 + s * 2, 18], ...Array.from({ length: m - 2 }, (_, i) => { const a = ((235 + (i * 70) / (m - 3)) * PI) / 180; return [22 * Math.cos(a), 20 + 22 * Math.sin(a)]; })]),        // a face that smiles
  (m, s) => two(Array.from({ length: m }, (_, i) => { const e = i - (m - 1) / 2; return [e * (7 + s), 10 + e * (4 + s * 2) * (m % 2 ? 1 : -1)]; })),       // a stair
  (m, s) => [...two([...row(m - 3, 9 + s * 2, 24), [-10 - s * 3, 4], [10 + s * 3, 4]]), ...queen(0, 11 + s * 2)],                       // the queen under a roof
];
// for the levels 1 to 60 without those against the robot: how many shots there are, up to which the third star stays, up to which the second (printed by nishana.mjs, in base 36)
// (level 1 has two shots more than worked out: it is the first thing somebody sees of the game, and nobody should lose it)
const SHOTS = "623623935a46b46c58b58b47d47e7af8be8af8be7ab58e7bd6ad7ae8ad7ae8bd7ae8bd6ac7ag8bf8cd79e8cd7ad7ag9cf7cc69d7ac6af8cf8be9bd7be8bg9cf9ce8be7ad7ad7ae8b";
/** { coins: [[kind, x, y], …], shots, three, two } or { robot: 0 to 1, rack: 7, 13 or 19 pieces, need: so many points win } */
export function level(n) {
  if (n % 5 === 0) { const i = n / 5, size = i < 4 ? 7 : i < 8 ? 13 : 19; return { robot: 1 - Math.exp((1 - i) / 5), rack: size, need: size === 7 ? 8 : size === 13 ? 12 : 17 }; }
  if (n > 60) n = 11 + ((n - 61) % 50);
  const d = (m) => ((n * 7919 + m * 104729) % 1009) / 1009, k = 1 - Math.exp((1 - n) / 15), m = Math.round(3.7 + 2.5 * k + 0.9 * d(1)), i = n - 1 - ((n / 5) | 0), coins = FIRST[n - 1]?.() || SHAPES[(i * 3 + 1) % SHAPES.length](m, d(2)), s = [0, 1, 2].map((j) => parseInt(SHOTS[i * 3 + j] || "0", 36)), c = coins.length;
  return { coins, shots: s[0] || c * 2 + 1, three: s[1] || c, two: s[2] || c + 2 };
}
/** The pieces of a level on the board. */
export const lay = (job) => (job.coins ? job.coins.map((c) => piece(...c)) : rack(job.rack));

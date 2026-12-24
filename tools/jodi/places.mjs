// Where the finger of tools/art/mkjodi.py goes: some cards of a level on a screen of 412 x 915, never one twice. node tools/jodi/places.mjs <level> [how many] > places.json
import { LEVELS, wall } from "../../js/games/yaad.js";
const level = +(process.argv[2] || 0), { at, size } = wall(LEVELS[level][0] * 2, 412, 915), n = Math.min(+(process.argv[3] || 8), at.length), order = at.map((p, i) => [((i * 7919 + 13) * 104729) % 9973, p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
console.log(JSON.stringify({ level, size, at: order.slice(0, n).map((p) => p.map(Math.round)) }));

// How many fingers does the player show? Some views fool the tracker: of three fingers seen from behind it often makes four or two. So every finger is yes, no or doubtful, and a game,
// which knows the number it waits for, decides doubts for the player: at once if they are small, after a moment if they are big. A wrong "no" is worse than a wrong "yes" here.
import { hand } from "../core.js";
import { ptr } from "./pointer.js";
import { fingers } from "./signs.js";

const last = [], SMALL = 1, BIG = 1.6;
/** n: how many fingers are up. up: which ones, thumb first, as log odds (above 0 = up). steady: for how many seconds n has been the same. */
export const count = { on: false, n: 0, up: [-9, -9, -9, -9, -9], steady: 0 };
const range = [0, 0], span = (d) => { range[0] = range[1] = 0; for (const v of count.up) { if (v > d) range[0]++; if (v > -d) range[1]++; } return range; };
export function openCount() { last.length = 0; count.on = false; count.n = count.steady = 0; count.up.fill(-9); }
/** Call it once per frame. */
export function counting(dt) {
  count.steady += dt; count.on = ptr.on; if (!ptr.on) { if (last.length) { last.length = 0; count.n = count.steady = 0; count.up.fill(-9); } return count; } if (!ptr.fresh) return count;
  last.push([...fingers(hand.raw, hand.world)]); if (last.length > 5) last.shift(); let n = 0;
  for (let i = 0; i < 5; i++) { const v = last.map((l) => l[i]).sort((a, b) => a - b), m = v.length; count.up[i] = m % 2 ? v[m >> 1] : (v[m / 2 - 1] + v[m / 2]) / 2; if (count.up[i] > 0) n++; }          // the middle one of the last sightings: a single wrong one changes nothing
  if (n !== count.n) { count.n = n; count.steady = 0; } return count;
}
/** Is it this number? 2: yes, 1: it may be, 0: no. A fist is never a number, however doubtful one of its fingers is. */
export function shows(n) { if (!count.on || (!count.n && n)) return 0; let r = span(SMALL); if (n >= r[0] && n <= r[1]) return 2; r = span(BIG); return n >= r[0] && n <= r[1] ? 1 : 0; }
/** The fingers that are up, surest first, as many as n: first 1, middle 2, ring 3, little 4, thumb 0. */
export const which = (n) => [1, 2, 3, 4, 0].sort((a, b) => (count.up[b] > 1.5 ? 1.5 : count.up[b]) - (count.up[a] > 1.5 ? 1.5 : count.up[a])).slice(0, n);

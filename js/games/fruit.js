// The fruit of Phal Kaato: shape, size, shine and juice of each. The pictures are in assets/khel/phal3d (tools/art/skins.py, caps.py).
import { round, bar, stalk, leaf, workshop, skins, dropSkins, dropSolids } from "../engine/solid.js";
const e2 = (a, w) => Math.exp(-((a / w) ** 2)), P = Math.PI, cos = Math.cos, sin = Math.sin;
const ball = (x, y, z, f = 1) => [x * f, y * f, z * f];
const top = (z, r = 0.05, dx = 0.1, look = "stem") => stalk([[0, 0, z - 0.1], [0.02, 0, z + 0.1], [dx, 0, z + 0.3]], r, look, 0.8);
const curve = (R, half, lift) => (t) => { const a = (t - 0.5) * 2 * half; return [R * sin(a), 0, R * (cos(a) - 1) + lift]; };
// size: from the middle to the edge, px on a normal phone. gloss: sharp, wide, how much its pattern stands out. juice: colour. give: how much it fills the glass
export const FRUIT = {
  tarbooz: { size: 74, gloss: [0.55, 0.16, 0], juice: 0xff2f3f, give: 2, shape: round((x, y, z) => [x, y, z * 1.07]), parts: [stalk([[0, 0, 1.02], [0.02, 0, 1.14], [0.09, 0, 1.22]], 0.045, "sukha")] },
  santra: { size: 53, gloss: [0.34, 0.2, 5], juice: 0xff9414, give: 1, shape: round((x, y, z, a) => ball(x, y, z, 1 - 0.05 * e2(P - a, 0.25) - 0.08 * e2(a, 0.16))), parts: [leaf([0, 0, 0.92], [-0.8, 0.1, 0.55], 0.78, 0.2), stalk([[0, 0, 0.86], [0, 0, 1.0]], 0.05, "hara")] },
  nimbu: { size: 47, gloss: [0.42, 0.18, 4], juice: 0xf6e23a, give: 1, shape: round((x, y, z, a) => { const f = 1 + 0.13 * e2(a, 0.22) + 0.13 * e2(P - a, 0.2); return [x * f * 0.86, y * f * 0.86, z * f]; }) },
  kiwi: { size: 46, gloss: [0.02, 0.1, 5], juice: 0x9bd630, give: 1, shape: round((x, y, z) => [x * 0.88, y * 0.88, z]) },
  seb: { size: 54, gloss: [0.6, 0.18, 0], juice: 0xf8e7a4, give: 1, shape: round((x, y, z, a, b) => ball(x, y, z, 1 - 0.24 * e2(a, 0.3) - 0.13 * e2(P - a, 0.24) + 0.02 * cos(5 * b) * Math.max(0, -z))), parts: [stalk([[0, 0, 0.7], [0.02, 0, 0.95], [0.1, 0, 1.16]], 0.034, "stem"), leaf([0.03, 0, 0.93], [-0.85, 0.15, 0.5], 0.66, 0.18)] },
  aam: { size: 57, gloss: [0.3, 0.2, 0], juice: 0xffb01c, give: 1, shape: round((x, y, z) => { const t = (z + 1) / 2, r = 0.62 + 0.24 * sin(P * Math.min(1, Math.max(0, t * 0.92 + 0.06))) ** 0.8, c = 0.1 * sin(t * P * 0.9) - 0.08 * (1 - t) ** 2; return [x * r * 0.98 + c * 0.4, y * r * 0.9, z * 1.05]; }), parts: [stalk([[0, 0, 1.0], [0.02, 0, 1.12], [0.08, 0, 1.24]], 0.035, "sukha")] },
  nariyal: { size: 60, gloss: [0, 0.12, 6], juice: 0xf2f8f6, give: 2, hard: true, dish: 0.6, shape: round((x, y, z) => [x, y, z * 1.06]) },
  amrood: { size: 51, gloss: [0.22, 0.2, 4], juice: 0xff96a4, give: 1, shape: round((x, y, z, a, b) => ball(x, y, z, (1 - 0.1 * e2(a, 0.5) + 0.03 * cos(4 * b) * sin(a)) * (0.94 + 0.06 * (1 - z) / 2))), parts: [top(0.86, 0.036, 0.1), leaf([0.02, 0, 0.92], [-0.8, -0.2, 0.55], 0.7, 0.18)] },
  papita: { size: 57, gloss: [0.3, 0.2, 0], juice: 0xff7a22, give: 2, shape: round((x, y, z, a, b) => { const t = z * 0.5 + 0.5, k = 0.86 - 0.5 * Math.max(0, t - 0.38) ** 1.25 + 0.022 * cos(5 * b); return [x * k, y * k, z * 1.34]; }), parts: [stalk([[0, 0, 1.28], [0.02, 0, 1.42], [0.07, 0, 1.5]], 0.06, "halka")] },
  tamatar: { size: 50, gloss: [0.75, 0.16, 0], juice: 0xf2371c, give: 1, shape: round((x, y, z, a, b) => { const f = 1 + 0.03 * cos(5 * b + 0.4) * Math.sqrt(Math.max(0, sin(a))) * (a < 1.9 ? 1 : 0.4) - 0.14 * e2(a, 0.3); return [x * f, y * f, z * f * 0.86]; }), parts: [...[0, 1, 2, 3, 4, 5].map((k) => leaf([0, 0, 0.745], [cos(k * 1.047 + 0.2), sin(k * 1.047 + 0.2), 0.1], 0.5, 0.07, { bend: 0.24 + 0.1 * (k % 2), look: "hara" })), stalk([[0, 0, 0.7], [0.02, 0, 0.9], [0.09, 0, 1.04]], 0.045, "hara")] },
  anar: { size: 55, gloss: [0.34, 0.2, 0], juice: 0xd3153e, give: 1, shape: round((x, y, z, a, b) => ball(x, y, z, 1 + 0.025 * cos(6 * b) * sin(a) + 0.06 * e2(a, 0.25))), parts: [0, 1, 2, 3, 4, 5].map((k) => leaf([0.1 * cos(k * 1.047), 0.1 * sin(k * 1.047), 1.0], [cos(k * 1.047) * 0.42, sin(k * 1.047) * 0.42, 1], 0.3, 0.1, { bend: 0.35, look: "anarlal", up: [cos(k * 1.047), sin(k * 1.047), 0.01] })) },
  kela: { size: 92, gloss: [0.28, 0.2, 0], juice: 0xfcefae, give: 1, long: true, shape: bar(curve(1.02, 0.95, 0.17), (t, c) => 0.235 * Math.min(1, (t * 6.5 + 0.13) ** 0.75, ((1 - t) * 11 + 0.16) ** 0.6) * (1 + 0.055 * cos(5 * c)) * (t < 0.1 ? 0.72 + 2.8 * t : 1) * (t <= 0 || t >= 1 ? 0 : 1)) },
  mirchi: { size: 84, gloss: [0.85, 0.16, 0], juice: 0xff2a12, give: 0, hot: true, long: true, shape: bar((t) => [-0.92 + 1.92 * t, 0, 0.27 * sin(t * P * 1.02) - 0.14 + 0.08 * sin(t * 7)], (t, c) => (0.175 * Math.min(1, t * 9 + 0.35) ** 0.6 * (1 - Math.max(0, (t - 0.35) / 0.65) ** 2.1) + 0.004) * (1 + 0.05 * cos(3 * c + t * 5))), parts: [stalk([[-0.86, 0, -0.11], [-0.95, 0, -0.125]], 0.165, "hara", 0.62), stalk([[-0.93, 0, -0.12], [-1.1, 0, -0.12], [-1.26, 0, 0.0]], 0.038, "hara", 0.9)] },
};
export const NAMES = Object.keys(FRUIT).filter((n) => !FRUIT[n].hot);
/** Loads the pictures and builds all fruit, or only some. Returns { set, things } or null if the game was closed meanwhile. */
export async function orchard(alive, only = Object.keys(FRUIT)) {
  const s = await skins("khel/phal3d"); if (!alive()) { dropSkins(s); return null; }
  const shop = workshop(s.at, s.w, s.h), things = {};
  for (const n of only) { const f = FRUIT[n]; things[n] = shop.add(f.shape, n, n + "_", { parts: f.parts, dish: f.dish }); }
  return { set: shop.done(s), things, skins: s };
}
export function fell(o) { if (o) { dropSkins(o.skins); dropSolids(o.set); } }

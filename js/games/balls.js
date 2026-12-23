// The balls of Ball Uchhalo: shape, size, weight and sound of each. The pictures are in assets/khel/ball3d (tools/art/balls.py).
import { round, stalk, workshop, skins, dropSkins, dropSolids } from "../engine/solid.js";
const ball = round((x, y, z) => [x, y, z], { nu: 48, nv: 26 });
const drop = round((x, y, z) => { const t = Math.max(0, -z), k = 1 - 0.16 * t ** 1.5 - 0.10 * t ** 4; return [x * k, y * k, z < 0 ? z * (1 + 0.24 * t) : z * 0.98]; }, { nu: 40, nv: 24 });
// size: from the middle to the edge, px on a normal phone. gloss: sharp, wide, how much its pattern stands out. g: how fast it falls. lamp: light and dark side. jump: how much it bounces on the floor
export const BALLS = {
  gubbara: { size: 60, gloss: [0.95, 0.34, 0], g: 0.42, air: 1.5, jump: 0.35, lamp: [1.5, 0.42], shape: drop, parts: [stalk([[0, 0, -1.2], [0, 0, -1.26], [0, 0, -1.36]], 0.045, "safed", 2.6)] },
  beach: { size: 64, gloss: [0.8, 0.24, 0], g: 0.66, air: 0.5, jump: 0.62, lamp: [1.9, 0.2], shape: ball },
  football: { size: 50, gloss: [0.34, 0.2, 0], g: 0.86, air: 0, jump: 0.6, shape: ball },
  basket: { size: 55, gloss: [0.1, 0.18, 4], g: 0.95, air: 0, jump: 0.68, shape: ball },
  tennis: { size: 32, gloss: [0, 0.1, 3], g: 0.98, air: 0, jump: 0.66, shape: ball },
  leather: { size: 33, gloss: [0.5, 0.2, 1], g: 1.04, air: 0, jump: 0.4, shape: ball },
};
export const KINDS = Object.keys(BALLS);
export async function loadBalls(alive, only = KINDS) {
  const s = await skins("khel/ball3d"); if (!alive()) { dropSkins(s); return null; }
  const shop = workshop(s.at, s.w, s.h), things = {}; for (const n of only) things[n] = shop.add(BALLS[n].shape, n, null, { parts: BALLS[n].parts });
  return { set: shop.done(s), things, skins: s };
}
export function dropBalls(o) { if (o) { dropSkins(o.skins); dropSolids(o.set); } }

import { stage, begin, end, room } from "../engine/gl.js";
import { loadModel, dropModel, closeModels, models, facing, about, after, rotate } from "../engine/model.js";
export const look = { dim: 0 };
export const test = {};
let m = null, name = ""; const v = (test.view = { yaw: 2.5, tip: 0.24, size: 88, up: 0.9, dye: { paint: 0xc01818 }, glow: null, apart: 0, only: null });
test.load = async (n) => { dropModel(m); m = null; m = await loadModel((name = n)); };
export async function open() { await test.load("gaadi"); }
export function close() { dropModel(m); m = null; closeModels(); }
export const debug = () => ({ ready: !!m });
export function frame(now) {
  begin(now); room(0.4, []); if (m) {
    const Q = facing(v.yaw, v.tip), list = [], x = stage.W / 2, y = stage.H / 2, put = (part, p, a = 0) => { if (v.only && !v.only.includes(part)) return; const o = rotate(Q, p); list.push({ m, part, x: x + o[0] * v.size, y: y - (o[1] - v.up) * v.size, z: o[2] * v.size, size: v.size, Q: a ? after(Q, about(0, 0, 1, a)) : Q, dye: v.dye, glow: v.glow }); };
    if (name === "gaadi") { put("base", [0, 0, -v.apart]); put("body", [0, 0, 0]); put("front", [0, v.apart * 1.5, v.apart * 0.3]); put("roof", [0, 0, v.apart * 1.4]); }
    else for (const p in m.parts) if (!m.slots[p]) put(p, [0, 0, 0]);
    for (const p in m.slots) for (const s of m.slots[p]) put(p, [s[0] * (1 + v.apart), s[1], s[2]], s[3]);
    models(list, now);
  } end();
}

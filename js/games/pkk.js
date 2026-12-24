import { stage, begin, end, room } from "../engine/gl.js";
import { models, closeModels, loadModel, dropModel, facing, about, after } from "../engine/model.js";
import { loadHand, POSES } from "./haath.js";
let H = null, C = null, alive = false, extra = [], hide = false;
export async function open() { alive = true; H = null; const [h, c] = await Promise.all([loadHand(), loadModel("cheez")]); if (!alive) { h.drop(); return dropModel(c); } H = h; C = c; Object.assign(h.at, { x: stage.W / 2, y: stage.H * 0.14, size: 330, yaw: 0.35 }); }
export function close() { alive = false; H?.drop(); dropModel(C); H = C = null; closeModels(); }
export function frame(now, dt) { begin(now); room(0.4, []); if (H) { H.move(dt); const l = hide ? [] : H.list([]); for (const e of extra) l.push({ m: C, z: 0, size: 230, ...e }); models(l, now); } end(); }
export const debug = () => ({ ready: !!H }), look = { dim: 0 }, test = { get H() { return H; }, POSES, set extra(v) { extra = v; }, set hide(v) { hide = v; }, facing, about, after };

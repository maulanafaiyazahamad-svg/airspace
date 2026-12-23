// The app's own voice. Phrases of one subject sit in one sound file; a small list says where each begins.
import { audio, out } from "../core.js";
import { bytes, json } from "./assets.js";
const packs = new Map(), where = new Map(); let now = null, on = true;
export async function loadVoice(name) {
  if (packs.has(name)) return packs.get(name);
  const p = (async () => { const c = audio(); if (!c) return; const [list, data] = await Promise.all([json(`voice/${name}.json`), bytes(`voice/${name}.mp3`)]); const buf = await c.decodeAudioData(data.slice(0)); for (const k in list) where.set(k, [buf, ...list[k]]); })().catch(() => { packs.delete(name); });
  packs.set(name, p); return p;
}
export const canSay = (id) => where.has(id);
/** Say a phrase; a new one cuts off the old one. Returns how long it takes, in seconds. */
export const say = (id, delay = 0) => sayAll([id], 0, delay);
/** Several phrases, one after the other. */
export function sayAll(ids, gap = 0.12, delay = 0) {
  const c = audio(), list = ids.map((i) => where.get(i)).filter(Boolean); if (!list.length || !c || !on || c.state !== "running") return 0;
  hush(); const g = c.createGain(), me = { all: [], g }; g.gain.value = 1.5; g.connect(out()); let t = delay;
  for (const w of list) { const s = c.createBufferSource(); s.buffer = w[0]; s.connect(g); s.start(c.currentTime + t, w[1], w[2]); me.all.push(s); t += w[2] + gap; }
  now = me; me.all[me.all.length - 1].onended = () => { if (now === me) now = null; }; return t - gap;
}
export const talking = () => !!now;
export function hush() { if (!now) return; try { const c = audio(); now.g.gain.setTargetAtTime(0, c.currentTime, 0.015); for (const s of now.all) s.stop(c.currentTime + 0.08); } catch {} now = null; }

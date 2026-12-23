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
export function say(id, delay = 0) {
  const w = where.get(id), c = audio(); if (!w || !c || !on || c.state !== "running") return 0;
  hush(); const s = c.createBufferSource(), g = c.createGain(); s.buffer = w[0]; g.gain.value = 1.5; s.connect(g).connect(out()); s.start(c.currentTime + delay, w[1], w[2]); now = { s, g }; s.onended = () => { if (now?.s === s) now = null; };
  return delay + w[2];
}
export function hush() { if (!now) return; try { const c = audio(); now.g.gain.setTargetAtTime(0, c.currentTime, 0.015); now.s.stop(c.currentTime + 0.08); } catch {} now = null; }

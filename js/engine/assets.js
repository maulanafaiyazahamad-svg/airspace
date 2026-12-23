// Pictures, sounds and data. Each file is downloaded once and then kept on the phone.
// If a file's content changes, give it a new name or raise PACK, otherwise phones keep the old one.
import { region, part } from "./gl.js";
const PACK = 1, STORE = "shahzad-pack-" + PACK, waiting = new Map();
try { caches.keys().then((all) => all.forEach((k) => { if (k.startsWith("shahzad-pack-") && k !== STORE) caches.delete(k); })); } catch {}

export function bytes(path) {
  let p = waiting.get(path); if (p) return p;
  p = load(new URL("../../assets/" + path, import.meta.url).href).finally(() => waiting.delete(path));
  waiting.set(path, p); return p;
}
async function load(url) {
  let box = null; try { box = await caches.open(STORE); const old = await box.match(url); if (old) return await old.arrayBuffer(); } catch {}
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status);
      const b = await r.arrayBuffer(); try { box && await box.put(url, new Response(b.slice(0))); } catch {} return b;
    } catch (e) { if (i > 1) throw e; await new Promise((k) => setTimeout(k, 500 * (i + 1))); }
  }
}
export const json = async (path) => JSON.parse(new TextDecoder().decode(await bytes(path)));
export async function bitmap(path) { return createImageBitmap(new Blob([await bytes(path)], { type: "image/webp" }), { premultiplyAlpha: "premultiply" }); }
/** A picture ready to draw. */
export async function picture(path) { const b = await bitmap(path), r = region(b, { mip: true }); b.close?.(); return r; }
/** Many pictures in one file (made by tools/art/sheet.py), so that a game draws them all in one go: { name: picture }. */
export async function sheet(path) {
  const [all, at] = await Promise.all([picture(path + ".webp"), json(path + ".json")]), out = { all, at };
  for (const k in at) out[k] = part(all, ...at[k]); return out;
}

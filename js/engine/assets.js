// Pictures, sounds and data. In the finished app they lie in packs, a handful of files instead of two hundred (dist/, made by tools/build.mjs), because the Android app fetches live files
// one after the other. A pack is kept on the phone. Its name comes from what is in it, so an update brings only the packs that are new.
import { region, part } from "./gl.js";
import { FILES } from "../files.js";
const STORE = "shahzad-packs", BASE = document.baseURI, packs = new Map(), waiting = new Map(), links = new Map();
const sizes = new Map(); if (FILES) for (const [n, at, long] of Object.values(FILES)) sizes.set(n, Math.max(sizes.get(n) || 0, at + long)); const names = [...sizes.keys()];
const place = (name) => new URL("dist/" + name, BASE).href;
/** What is on the phone already, and what comes from the internet (for js/check.js). */
export const kept = { had: 0, came: 0, failed: 0, all: names.length };
let box = null; const store = () => (box ||= (async () => { try { return await caches.open(STORE); } catch { return null; } })());

/** size: a file that came only in part is not taken. */
async function fetched(url, size = 0) {
  for (let i = 0; ; i++) try { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); const b = await r.blob(); if (size && b.size !== size) throw new Error(url + " is cut off"); return b; } catch (e) { if (i > 1) { kept.failed++; throw e; } await new Promise((k) => setTimeout(k, 500 * (i + 1))); }
}
function pack(name) {
  let p = packs.get(name); if (p) return p;
  p = (async () => {
    const url = place(name), b = await store(); if (b) try { const r = await b.match(url); if (r) { const q = await r.blob(); if (q.size === sizes.get(name)) { kept.had++; return q; } } } catch {}
    const blob = await fetched(url, sizes.get(name)); kept.came++; if (b) try { await b.put(url, new Response(blob)); } catch {} return blob;
  })(); p.catch(() => packs.delete(name)); packs.set(name, p); return p;
}
async function piece(path, type = "") { const at = FILES?.[path]; return at ? (await pack(at[0])).slice(at[1], at[1] + at[2], type) : fetched(new URL("assets/" + path, BASE).href); }
export function bytes(path) {
  let p = waiting.get(path); if (p) return p;
  p = piece(path).then((b) => b.arrayBuffer()).finally(() => waiting.delete(path)); waiting.set(path, p); return p;
}
/** The address of a picture for an <img> or for CSS. */
export async function link(path) { let u = links.get(path); if (!u) { u = FILES ? URL.createObjectURL(await piece(path, "image/" + path.split(".").pop())) : new URL("assets/" + path, BASE).href; links.set(path, u); } return u; }
export const json = async (path) => JSON.parse(new TextDecoder().decode(await bytes(path)));
export async function bitmap(path) { return createImageBitmap(new Blob([await bytes(path)], { type: "image/webp" }), { premultiplyAlpha: "premultiply" }); }
/** A picture ready to draw. */
export async function picture(path) { const b = await bitmap(path), r = region(b, { mip: true }); b.close?.(); return r; }
/** Many pictures in one file (made by tools/art/sheet.py), so that a game draws them all in one go: { name: picture }. */
export async function sheet(path) {
  const [all, at] = await Promise.all([picture(path + ".webp"), json(path + ".json")]), out = { all, at };
  for (const k in at) out[k] = part(all, ...at[k]); return out;
}

/* ---------- everything comes to the phone while nobody plays ---------- */
let going = false;
/** Brings the packs that aren't on the phone yet, one after the other. calm() says whether now is a good moment; skip(name) which ones this phone never needs. */
export async function bringAll(calm, skip = () => false) {
  if (going || !names.length) return; going = true; const b = await store(); if (!b) { going = false; return; }
  try {
    const here = new Set((await b.keys()).map((k) => k.url)); for (const u of here) if (!names.some((n) => place(n) === u)) b.delete(u);
    caches.keys().then((all) => all.forEach((k) => { if (k.startsWith("shahzad-pack-")) caches.delete(k); }));       // the way it was kept up to v43
    for (const n of names) {
      if (skip(n) || here.has(place(n)) || packs.has(n)) continue; while (!calm()) await new Promise((k) => setTimeout(k, 700));
      try { const blob = await fetched(place(n), sizes.get(n)); await b.put(place(n), new Response(blob)); kept.came++; } catch { await new Promise((k) => setTimeout(k, 8000)); } await new Promise((k) => setTimeout(k, 120));
    }
  } catch {} going = false;
}

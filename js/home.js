// The home screen: every section of the catalogue as a row of pictures.
import { SECTIONS } from "./catalog.js";
import { link } from "./engine/assets.js";
const box = document.getElementById("tiles");
export function buildHome(go) {
  const all = [];
  for (const s of SECTIONS) {
    if (!s.items.length) continue;
    const h = document.createElement("h2"); h.textContent = s.name; const g = document.createElement("div"); g.className = "grid"; box.append(h, g);
    for (const e of s.items) {
      const b = document.createElement("button"); b.type = "button"; b.className = "tile" + (e.wide ? " wide" : ""); b.dataset.go = e.id;
      const p = new Image(), n = document.createElement("b"); p.alt = ""; p.decoding = "async"; n.textContent = e.name; b.append(p, n); b.addEventListener("click", () => go(e.id)); g.append(b);
      all.push(link(`tiles/${e.id}.webp`).then((u) => { p.src = u; }).catch(() => {}));
    }
  }
  return Promise.all(all);
}

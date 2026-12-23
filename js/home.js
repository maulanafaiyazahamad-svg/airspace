// The home screen: every section of the catalogue as a row of pictures.
import { SECTIONS } from "./catalog.js";
const box = document.getElementById("tiles");
export function buildHome(go) {
  for (const s of SECTIONS) {
    if (!s.items.length) continue;
    const h = document.createElement("h2"); h.textContent = s.name; const g = document.createElement("div"); g.className = "grid"; box.append(h, g);
    for (const e of s.items) {
      const b = document.createElement("button"); b.type = "button"; b.className = "tile" + (e.wide ? " wide" : ""); b.dataset.go = e.id;
      const p = new Image(), n = document.createElement("b"); p.alt = ""; p.loading = "lazy"; p.decoding = "async"; p.src = `assets/tiles/${e.id}.webp`; n.textContent = e.name; b.append(p, n); b.addEventListener("click", () => go(e.id)); g.append(b);
    }
  }
}

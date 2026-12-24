// The home screen: every section of the catalogue as a row of pictures.
import { SECTIONS } from "./catalog.js";
import { link } from "./engine/assets.js";
import { read, sum, listeners } from "./engine/progress.js";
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
  // the level and the stars of a game on its picture, as soon as it was won once
  const show = async (id) => { const t = box.querySelector(`[data-go="${id}"]`); if (!t || read(id).at < 2) return; const [star, badge] = await Promise.all([link("level/star.webp"), link("level/badge.webp")]); let e = t.querySelector(".lv-far"); if (!e) { e = document.createElement("span"); e.className = "lv-far"; t.append(e); } e.innerHTML = `<img class="st" src="${star}" alt="">${sum(id)}<u><img src="${badge}" alt=""><b>${read(id).at}</b></u>`; };
  listeners.add((id) => { show(id).catch(() => {}); }); for (const s of SECTIONS) for (const e of s.items) if (!e.mode) show(e.id).catch(() => {});
  return Promise.all(all);
}

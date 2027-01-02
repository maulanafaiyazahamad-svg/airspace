// The home screen: every section of the catalogue as a row of pictures.
import { SECTIONS, find } from "./catalog.js";
import { link } from "./engine/assets.js";
import { read, sum, total, listeners } from "./engine/progress.js";
import { EACH, towards } from "./engine/tohfa.js";
import { khazana, state } from "./khazana.js";
const box = document.getElementById("tiles"), LAST = "shahzad.last";
/** What somebody is called with so many stars in all games together. */
export const RANKS = [[0, "Naya khiladi"], [15, "Achha khiladi"], [45, "Tez khiladi"], [100, "Pakka khiladi"], [200, "Ustad"], [360, "Bada ustad"], [600, "Champion"]];
/** The card at the top: all stars together, the way to the next name, and the game played last, one tap away. It comes with the first star or the first game. */
async function mine(go) {
  const n = total(), e = document.getElementById("mine"); let last = null; try { last = find(localStorage.getItem(LAST)); } catch {} if (!n && !last) return;
  const [star, pic, star0, gift] = await Promise.all([link("level/star.webp"), last && link(`tiles/${last.id}.webp`), link("level/star0.webp"), n && link("things/gift.webp")]), k = state(), near = towards(), i = RANKS.filter(([from]) => n >= from).length - 1, [from, name] = RANKS[i], next = RANKS[i + 1], lvl = last && read(last.id).at;
  e.innerHTML = (n ? `<div class="all"><img src="${star}" alt=""><b>${n}</b><span>${name}<i><u style="width:${next ? Math.max(4, Math.round(((n - from) / (next[0] - from)) * 100)) : 100}%"></u></i></span></div><button type="button" class="shelf${k.wait ? " calls" : ""}"><img class="bx" src="${gift}" alt=""><span>${k.wait ? "Tohfa kholo" : "Khazana"}<em>${k.full ? "" : k.wait ? `Khazana ${k.got}/${k.all}` : Array.from({ length: EACH }, (_, j) => `<img src="${j < near ? star : star0}" alt="">`).join("")}</em></span><strong class="${k.wait ? "" : "far"}">${k.wait || `${k.got}/${k.all}`}</strong></button>` : "") + (last ? `<button type="button" class="again"><img src="${pic}" alt=""><span>Aage khelo<b>${last.name}${lvl > 1 ? `, level ${lvl}` : ""}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill="currentColor"/></svg></button>` : "");
  e.querySelector(".shelf")?.addEventListener("click", () => khazana(again));
  e.querySelector(".again")?.addEventListener("click", () => go(last.id)); e.hidden = false;
}
let again = () => {}; export const played = (id) => { try { localStorage.setItem(LAST, id); } catch {} again(); };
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
  again = () => { mine(go).catch(() => {}); }; listeners.add(again); again(); return Promise.all(all);
}

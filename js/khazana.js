// "Khazana": the shelf with everything that came out of the boxes (js/engine/tohfa.js). A tap on a thing says its name. What is still to come is only a dark shape.
import { THINGS, opened, waiting, complete, ready, box, named } from "./engine/tohfa.js";
import { link } from "./engine/assets.js";
import * as sfx from "./engine/sfx.js";
import { audio } from "./core.js";
let page = null, tell = () => {};
const shut = () => { if (!page) return; page.remove(); page = null; tell(); };
addEventListener("popstate", shut);
/** changed() is called when it closes: the home screen shows the new numbers. */
export async function khazana(changed = () => {}) {
  if (page) return; tell = changed; audio(); const e = page = document.createElement("section"); e.id = "khazana"; e.setAttribute("aria-label", "Khazana"); try { history.pushState({ k: 1 }, ""); } catch {}
  e.innerHTML = `<header><button type="button" class="kz-back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>Khazana</b><span></span></header><div class="kz-gift" hidden></div><div class="kz-shelf"></div>`; document.body.append(e);
  e.querySelector(".kz-back").addEventListener("click", () => { sfx.pop(1); try { history.back(); } catch { shut(); } });
  const shelf = e.querySelector(".kz-shelf"), count = e.querySelector("header span"), top = e.querySelector(".kz-gift"), say = () => { count.textContent = `${opened()}/${THINGS.length}`; };
  const cells = THINGS.map((t, i) => { const c = document.createElement("button"); c.type = "button"; c.className = i < opened() ? "got" : ""; c.disabled = i >= opened(); c.setAttribute("aria-label", i < opened() ? t.pic : "?"); const p = new Image(); p.alt = ""; p.decoding = "async"; link(`things/${t.pic}.webp`).then((u) => { p.src = u; }).catch(() => {});
    c.append(p); c.addEventListener("click", () => { c.classList.remove("hop"); void c.offsetWidth; c.classList.add("hop"); sfx.pop(1.2); named(t); }); shelf.append(c); return c; }); say();
  /** The next box, in front of the shelf. A tap opens it, and a second one puts the thing on the shelf. */
  async function gift() {
    if (!waiting() || page !== e) { top.hidden = true; top.replaceChildren(); return; } const g = await ready(); if (!g || page !== e) return; const at = opened(); top.hidden = false; top.replaceChildren(); const b = box(top, g); let t0 = 0; b.e.classList.add("calls");
    const on = async () => {
      if (!t0) { t0 = performance.now(); b.e.classList.remove("calls"); b.open(); say(); setTimeout(() => on(), 3600); return; } if (performance.now() - t0 < 900 || !b.e.isConnected) return;
      const c = cells[at]; c.className = "got new"; c.disabled = false; c.setAttribute("aria-label", g.t.pic); sfx.ding(7); if (!waiting()) c.scrollIntoView({ block: "center", behavior: "smooth" }); gift();
    }; top.onclick = on;
  }
  await gift();
}
/** What the home screen shows of it: a box that calls when it can be opened, or how near the next one is. */
export const state = () => ({ got: opened(), all: THINGS.length, wait: waiting(), full: complete() });
export const isOpen = () => !!page;

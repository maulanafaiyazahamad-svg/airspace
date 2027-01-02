// Gifts: every six stars, from whatever game, bring a box. It opens by itself after a level (levels.js) or with a tap on the home screen (js/khazana.js), and what was in it stays on the shelf for good.
// Nothing can be lost or bought: it is only the next nice thing to look forward to.
import { total } from "./progress.js";
import { link } from "./assets.js";
import { loadVoice, canSay, say } from "./voice.js";
import * as sfx from "./sfx.js";
import { buzz } from "../core.js";
export const EACH = 6, KEY = "shahzad.khazana";
/** What lies in the boxes, one after the other: the picture, and the line that says its name ("ye hai duck!" from the pack shabd, others from the letters). */
export const THINGS = ("duck w_DUCK|rocket w_ROCKET|crown w_CROWN|icecream I|football F|ship w_SHIP|yoyo w_YOYO|elephant E|watermelon W|kite w_KITE|horse w_HORSE|tara w_STAR|cake w_CAKE|sher w_LION|umbrella U|ghadi घ|xylophone X|apple w_APPLE|vase w_VASE|lattu ल|"
  + "grapes G|ball w_BALL|nest w_NEST|jhoola झ|orange w_ORANGE|doorbeen द|kamal w_कमल|jug w_JUG|dhanush ध|mango w_MANGO|oon w_ऊन|pencil w_PENCIL|anar अ|lemon w_LEMON|ainak w_ऐनक|nariyal न|thermos थ|tomato w_TOMATO|dibba ड|bhutta भ|"
  + "phool w_FLOWER|matar w_मटर|kharbuja ख|vriksh w_TREE|auzar औ|zip w_ZIP|thappa ठ|imli इ").split("|").map((w) => { const [pic, line] = w.split(" "); return { pic, line, pack: line.startsWith("w_") ? "shabd" : /^[A-Z]$/.test(line) ? "abc" : "hindi" }; });
let mem = null;
export const opened = () => { if (mem === null) { try { mem = Math.max(0, Math.min(THINGS.length, parseInt(localStorage.getItem(KEY), 10) || 0)); } catch { mem = 0; } } return mem; };
const keep = (n) => { mem = n; try { localStorage.setItem(KEY, String(n)); } catch {} };
/** How many boxes wait, and how many stars of the next one are there already. */
export const waiting = () => Math.max(0, Math.min(THINGS.length, Math.floor(total() / EACH)) - opened());
export const towards = () => (Math.floor(total() / EACH) >= THINGS.length ? EACH : total() % EACH);
export const complete = () => opened() >= THINGS.length;
/** Says what a thing is called. */
export async function named(t) { try { await loadVoice(t.pack); } catch {} return canSay(t.line) ? say(t.line) : 0; }
const img = (src, cls) => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
/** The pictures of the next box, so that nothing has to load when it opens. */
export async function ready() { const t = THINGS[opened()]; if (!t) return null; const [b, p] = await Promise.all([link("things/gift.webp"), link(`things/${t.pic}.webp`)]); loadVoice(t.pack).catch(() => {}); return { t, b, p }; }
/** A closed box that fills `parent`. open() opens it: the lid flies off, the thing rises out of it, its name is spoken. It counts from that moment on. */
export function box(parent, { t, b, p }) {
  const e = document.createElement("div"); e.className = "tf"; e.innerHTML = `<div class="tf-rays"></div><div class="tf-shade"></div><div class="tf-box"><i></i><div class="tf-rise">${img(p, "tf-thing")}</div>${img(b, "tf-low")}${img(b, "tf-lid")}</div>`; parent.append(e); let done = false;
  return { e, t, open() {
    if (done) return; done = true; keep(opened() + 1); e.classList.add("open"); sfx.pop(0.8); buzz(50);
    setTimeout(() => { if (!e.isConnected) return; sfx.hitBig(); }, 170); setTimeout(() => { if (e.isConnected) named(t); }, 820);
    for (let i = 0; i < 14; i++) { const q = document.createElement("u"), a = -1.57 + (i / 13 - 0.5) * 2.5, d = 120 + Math.random() * 90; q.style.cssText = `--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--r:${((Math.random() * 900) | 0) - 450}deg;background:${["#ff2f55", "#ffc21c", "#25c86a", "#2a8bff", "#ff7ac0", "#fff"][i % 6]};animation-delay:${(0.12 + Math.random() * 0.1).toFixed(2)}s`; e.append(q); }
  } };
}
/** For tests and tools: so many boxes are open. */
export const put = (n) => keep(n);

// The big numbers and the gold crown that several games show.
import { draw, drop, region, paint, part } from "./gl.js";
import { quality } from "./quality.js";
const SIGNS = "0123456789W"; let sheet = null, sign = {}, tall = 1, crown = null, users = 0;
export function openScore() {
  users++; if (sheet) return;
  const px = 200, k = Math.min(2, devicePixelRatio || 1) * (quality.level < 2 ? 0.6 : 1), m = document.createElement("canvas").getContext("2d"), font = `700 ${px * k}px Baloo, Geist, sans-serif`; m.font = font;
  const wide = [...SIGNS].map((s) => m.measureText(s).width), pad = 14 * k, cw = Math.ceil(Math.max(...wide.slice(0, 10)) + pad * 2), ww = Math.ceil(wide[10] + pad * 2), ch = Math.ceil(px * k * 0.86), at = (i) => (i === 10 ? [cw * 5, 0, ww] : [(i % 5) * cw, ((i / 5) | 0) * ch, cw]);
  sheet = region(paint(cw * 5 + ww, ch * 2, (c) => { c.font = font; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 9 * k; [...SIGNS].forEach((s, i) => { const [x, y, w] = at(i); c.fillText(s, x + w / 2, y + ch * 0.8); }); }), { mip: true });
  tall = ch; sign = {}; [...SIGNS].forEach((s, i) => { const [x, y, w] = at(i); sign[s] = { r: part(sheet, x, y, w, ch), adv: wide[i] - 2 * k }; });
  crown = region(paint(192, 132, (c) => {
    const g = c.createLinearGradient(0, 10, 0, 124); g.addColorStop(0, "#fff3b8"); g.addColorStop(0.35, "#ffd24a"); g.addColorStop(0.75, "#f09a12"); g.addColorStop(1, "#b86a06"); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 7; c.fillStyle = g;
    c.beginPath(); c.moveTo(26, 118); c.lineTo(14, 44); c.quadraticCurveTo(40, 74, 58, 66); c.quadraticCurveTo(80, 52, 96, 18); c.quadraticCurveTo(112, 52, 134, 66); c.quadraticCurveTo(152, 74, 178, 44); c.lineTo(166, 118); c.quadraticCurveTo(96, 130, 26, 118); c.fill(); c.shadowBlur = 0;
    const gem = (x, y, r, ...s) => { const q = c.createRadialGradient(x - r * 0.33, y - r * 0.4, 0.7, x, y, r); s.forEach(([t, h]) => q.addColorStop(t, h)); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    for (const [x, y, r] of [[14, 38, 9], [96, 14, 11], [178, 38, 9]]) gem(x, y, r, [0, "#fffbe0"], [0.5, "#ffcf3e"], [1, "#c27808"]);
    c.fillStyle = "rgba(120,60,0,.35)"; c.beginPath(); c.moveTo(27, 104); c.quadraticCurveTo(96, 116, 165, 104); c.lineTo(166, 109); c.quadraticCurveTo(96, 121, 26, 109); c.fill();
    for (const [x, y, r, h] of [[96, 88, 10, "#e8233c"], [58, 90, 7, "#1f86ff"], [134, 90, 7, "#1f86ff"]]) gem(x, y, r, [0, "#fff"], [0.35, h], [1, "#22060a"]);
  }), { mip: true });
}
export function closeScore() { if (!users || --users) return; drop(sheet); drop(crown); sheet = crown = null; }
/** A number (or W) with its middle at x, y ; size = height of the letters' box. */
export function number(n, x, y, size, a = 1, rot = 0, rgb = 0xffffff) {
  if (!sheet || a <= 0) return; const s = String(n), z = size / tall; let w = 0; for (const c of s) w += sign[c].adv; let px = -w / 2; const c = Math.cos(rot), q = Math.sin(rot);
  for (const ch of s) { const d = sign[ch], m = (px + d.adv / 2) * z; draw(d.r, x + m * c, y + m * q, d.r.w * z, d.r.h * z, rot, a, rgb); px += d.adv; }
}
export const crownAt = (x, y, w, rot = 0, a = 1) => { if (crown) draw(crown, x, y, w, (w * crown.h) / crown.w, rot, a); };

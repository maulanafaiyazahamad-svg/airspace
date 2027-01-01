// The big numbers, the gold crown and the heavy numbers of a trophy that several games show.
import { draw, drop, region, paint, part } from "./gl.js";
import { quality } from "./quality.js";
const SIGNS = "0123456789W/×+"; let sheet = null, sign = {}, tall = 1, crown = null, users = 0;
export function openScore() {
  users++; if (sheet) return;
  const px = 200, k = Math.min(2, devicePixelRatio || 1) * (quality.level < 2 ? 0.6 : 1), m = document.createElement("canvas").getContext("2d"), font = `700 ${px * k}px Baloo, Geist, sans-serif`; m.font = font;
  const wide = [...SIGNS].map((s) => m.measureText(s).width), pad = 14 * k, cw = Math.ceil(Math.max(...wide.slice(0, 10)) + pad * 2), ww = Math.ceil(Math.max(...wide.slice(10)) + pad * 2), ch = Math.ceil(px * k * 0.86), at = (i) => (i > 9 ? [cw * 5 + ((i - 10) >> 1) * ww, ((i - 10) & 1) * ch, ww] : [(i % 5) * cw, ((i / 5) | 0) * ch, cw]);
  sheet = region(paint(cw * 5 + ww * 2, ch * 2, (c) => { c.font = font; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 9 * k; [...SIGNS].forEach((s, i) => { const [x, y, w] = at(i); c.fillText(s, x + w / 2, y + ch * 0.8); }); }), { mip: true });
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
/** A number (or W, /, × or +) with its middle at x, y ; size = height of the letters' box. wide() tells how much room it takes. */
export const wide = (n, size) => { let w = 0; if (sheet) for (const c of String(n)) w += sign[c].adv; return (w * size) / tall; };
export function number(n, x, y, size, a = 1, rot = 0, rgb = 0xffffff) {
  if (!sheet || a <= 0) return; const s = String(n), z = size / tall; let w = 0; for (const c of s) w += sign[c].adv; let px = -w / 2; const c = Math.cos(rot), q = Math.sin(rot);
  for (const ch of s) { const d = sign[ch], m = (px + d.adv / 2) * z; draw(d.r, x + m * c, y + m * q, d.r.w * z, d.r.h * z, rot, a, rgb); px += d.adv; }
}
export const crownAt = (x, y, w, rot = 0, a = 1) => { if (crown) draw(crown, x, y, w, (w * crown.h) / crown.w, rot, a); };
export const GOLDEN = ["#fff6c4", "#ffc62e", "#f07d0a", "#a34a04", "#2b1204"], AZURE = ["#e2f8ff", "#45b4ff", "#1257e0", "#0b2f92", "#050f33"];
/** Big numbers with a thick edge and a shine, like the letters on a trophy. */
export function trophy(n, hi, mid, lo, side, edge) {
  const h = 370, px = 440, font = `700 ${px}px Baloo, Geist, sans-serif`, m = document.createElement("canvas").getContext("2d"); m.font = font; const w = Math.ceil(m.measureText(n).width + 76), face = paint(w, h, (c) => {
    c.font = font; c.textAlign = "center"; const y = h - 58, g = c.createLinearGradient(0, 40, 0, y); g.addColorStop(0, hi); g.addColorStop(0.42, mid); g.addColorStop(0.58, mid); g.addColorStop(1, lo); c.fillStyle = g; c.fillText(n, w / 2, y);
    c.globalCompositeOperation = "source-atop"; const q = c.createLinearGradient(0, 30, 0, h * 0.52); q.addColorStop(0, "rgba(255,255,255,.75)"); q.addColorStop(1, "rgba(255,255,255,.06)"); c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.36); c.quadraticCurveTo(w * 0.5, h * 0.56, 0, h * 0.47); c.fill();
  });
  return region(paint(w, h, (c) => {
    const y = h - 58; c.font = font; c.textAlign = "center"; c.lineJoin = "round"; c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 18; c.strokeStyle = edge; c.lineWidth = 30; c.strokeText(n, w / 2, y + 12); c.shadowBlur = 0; c.strokeText(n, w / 2, y);
    c.lineWidth = 13; for (let i = 15; i >= 0; i--) { c.strokeStyle = i ? side : hi; c.strokeText(n, w / 2, y + i); } c.drawImage(face, 0, 0);
  }), { mip: true });
}

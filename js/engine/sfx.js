// Short sounds, made on the phone. Every one ends by itself: nothing hums on, and there is no music.
import { audio, out, noise, ping, thump, boom } from "../core.js";
const T = () => { const c = audio(); return c && c.state === "running" ? c.currentTime : -1; };
const rnd = (a, b) => a + Math.random() * (b - a);
/** glass lighting up under the finger; k goes 0..1 along the line */
export function glint(k = 0) { const t = T(); if (t < 0) return; ping(t, 1300 + 900 * k + rnd(-20, 20), 0.09, 0.035); noise(t, 0.02, "highpass", 6000, 0, 0.05); }
/** a tube catches: the short crackle of a neon sign */
export function ignite() { const t = T(); if (t < 0) return; for (const d of [0, 0.045, 0.075, 0.13]) noise(t + d, 0.022, "bandpass", rnd(2600, 4200), 1.5, 0.22); ping(t + 0.13, 990, 0.3, 0.06); }
/** something finished: one hit with a bright edge, then silence */
export function hitBig() { const t = T(); if (t < 0) return; boom(0.55, 0.7); noise(t, 0.09, "highpass", 3000, 0, 0.3); for (const f of [784, 1175, 1568]) ping(t + 0.01, f, 0.7, 0.05); }
export function pop(f = 1) { const t = T(); if (t < 0) return; thump(t, 620 * f, 180 * f, 0.09, 0.45); noise(t, 0.03, "bandpass", 2400 * f, 0.8, 0.35); }
export function burstPop() { const t = T(); if (t < 0) return; noise(t, 0.05, "highpass", 900, 0, 0.9, 0.0008); noise(t, 0.12, "lowpass", 1400, 0, 0.5, 0.001); thump(t, 260, 70, 0.1, 0.5); }
export function snap() { const t = T(); if (t < 0) return; noise(t, 0.018, "bandpass", 2600, 1, 0.8, 0.0008); noise(t + 0.02, 0.03, "bandpass", 1500, 2, 0.4, 0.001); thump(t, 300, 120, 0.05, 0.3); }
export function thud(v = 1) { const t = T(); if (t < 0) return; thump(t, 150, 60, 0.13, 0.6 * v); noise(t, 0.05, "lowpass", 900, 0, 0.35 * v); }
export function knock(v = 1, f = 1) { const t = T(); if (t < 0) return; thump(t, 420 * f, 210 * f, 0.05, 0.5 * v); noise(t, 0.02, "bandpass", 1700 * f, 2, 0.5 * v, 0.001); }
export function swish(v = 1) { const t = T(); if (t < 0) return; const f = noise(t, 0.2, "bandpass", 700, 1.2, 0.3 * v, 0.05); f.frequency.exponentialRampToValueAtTime(3200, t + 0.12); f.frequency.exponentialRampToValueAtTime(900, t + 0.2); }
export function splat(v = 1) { const t = T(); if (t < 0) return; noise(t, 0.05, "bandpass", 3400, 0.7, 0.5 * v, 0.001); const f = noise(t + 0.015, 0.16, "lowpass", 1700, 3, 0.55 * v, 0.004); f.frequency.exponentialRampToValueAtTime(260, t + 0.17); thump(t, 190, 80, 0.08, 0.35 * v); }
export function clinkGlass() { const t = T(); if (t < 0) return; ping(t, rnd(1900, 2300), 0.35, 0.09); }
export function ding(k = 0) { const t = T(); if (t < 0) return; ping(t, 880 * 2 ** (Math.min(k, 12) / 12), 0.5, 0.12); }
export function bat() { const t = T(); if (t < 0) return; noise(t, 0.014, "bandpass", 2100, 1, 1, 0.0006); thump(t, 520, 190, 0.07, 0.9); noise(t + 0.004, 0.06, "lowpass", 1200, 0, 0.5); }
/** leaves brushing against each other */
export function rustle(v = 1) { const t = T(); if (t < 0) return; for (let i = 0; i < 6; i++) noise(t + rnd(0, 0.2), rnd(0.03, 0.08), "bandpass", rnd(3200, 7000), 0.9, 0.17 * v * rnd(0.5, 1), 0.006); }
/** wood or cane under strain */
export function creak(v = 1, f = 1) { const t = T(); if (t < 0) return; for (const d of [0, 0.028, 0.05]) noise(t + d, 0.02, "bandpass", rnd(700, 1100) * f, 9, 0.7 * v, 0.002); }
/** a fruit cut in two: a dry edge, then wet; hard = a coconut */
export function chop(v = 1, hard = false) { const t = T(); if (t < 0) return; noise(t, 0.016, "highpass", 4200, 0, 0.5 * v, 0.0008); if (hard) { thump(t, 380, 170, 0.06, 0.8 * v); noise(t, 0.03, "bandpass", 1500, 2, 0.8 * v, 0.001); } const f = noise(t + 0.012, 0.15, "lowpass", rnd(1900, 2500), 4, 0.6 * v, 0.003); f.frequency.exponentialRampToValueAtTime(300, t + 0.15); thump(t, rnd(210, 260), 85, 0.09, 0.5 * v); }
let dripT = 0;
/** a drop falling into a glass, higher the fuller it is (k 0..1) */
export function drip(k = 0) { const t = T(); if (t < 0 || t - dripT < 0.045) return; dripT = t; const f = 520 + 900 * k + rnd(-30, 30); thump(t, f, f * 1.7, 0.045, 0.16); }
/** a gulp */
export function glug(k = 1) { const t = T(); if (t < 0) return; thump(t, 210 * k, 470 * k, 0.075, 0.5); thump(t + 0.07, 430 * k, 230 * k, 0.05, 0.3); noise(t, 0.06, "lowpass", 700, 2, 0.25, 0.01); }
/** the last bit through a straw */
export function slurp() { const t = T(); if (t < 0) return; for (let i = 0; i < 9; i++) noise(t + i * 0.036, 0.03, "bandpass", 900 + i * 190 + rnd(-120, 120), 3, 0.5, 0.004); }
export function sizzle() { const t = T(); if (t < 0) return; noise(t, 0.55, "highpass", 5200, 0, 0.28, 0.02); for (let i = 0; i < 7; i++) noise(t + rnd(0, 0.35), 0.015, "bandpass", rnd(2500, 6000), 2, 0.3, 0.001); }
/** a ball on the hand or the floor, each with its own sound */
export function tap(n, v = 1) {
  const t = T(); if (t < 0) return;
  if (n === "gubbara") { thump(t, 250, 150, 0.08, 0.5 * v); noise(t, 0.03, "bandpass", 1000, 1, 0.28 * v, 0.002); }
  else if (n === "beach") { thump(t, 205, 104, 0.13, 0.7 * v); noise(t, 0.025, "bandpass", 1300, 1, 0.35 * v, 0.001); }
  else if (n === "football") { thump(t, 165, 62, 0.12, 0.95 * v); noise(t, 0.03, "lowpass", 1700, 0, 0.6 * v, 0.001); }
  else if (n === "basket") { thump(t, 138, 72, 0.15, 0.95 * v); ping(t, 392, 0.14, 0.05 * v); noise(t, 0.02, "lowpass", 1100, 0, 0.5 * v, 0.001); }
  else if (n === "tennis") { thump(t, 640, 330, 0.05, 0.65 * v); noise(t, 0.018, "bandpass", 2700, 1, 0.6 * v, 0.0008); }
  else { noise(t, 0.012, "highpass", 2300, 0, 0.7 * v, 0.0006); thump(t, 760, 310, 0.045, 0.75 * v); }
}
/** tight rubber */
export function squeak() { const t = T(); if (t < 0) return; const f = noise(t + 0.02, 0.13, "bandpass", 1150, 14, 0.9, 0.02); f?.frequency?.exponentialRampToValueAtTime(1750, t + 0.13); }
/** air leaving a balloon */
export function phuss() { const t = T(); if (t < 0) return; const f = noise(t, 0.34, "bandpass", 3400, 1.2, 0.5, 0.01); f?.frequency?.exponentialRampToValueAtTime(1500, t + 0.32); }
/** a balloon flies off and loses its air: a flapping squeal that falls */
export function whizz(len = 1.1) {
  const t = T(); if (t < 0) return; const c = audio(), env = c.createGain(), chop = c.createGain(), flap = c.createOscillator(), deep = c.createGain(), o = c.createOscillator(), og = c.createGain(), fall = (p, a, b) => { p.setValueAtTime(a, t); p.exponentialRampToValueAtTime(b, t + len); };
  flap.type = "square"; fall(flap.frequency, 46, 18); deep.gain.value = 0.42; chop.gain.value = 0.5; flap.connect(deep).connect(chop.gain);
  const f = noise(t, len, "bandpass", 2300, 4, 1, 0.01); f.disconnect(); f.connect(chop); fall(f.frequency, 2400, 640); o.type = "sawtooth"; fall(o.frequency, rnd(560, 700), 150); og.gain.value = 0.11; o.connect(og).connect(chop);
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.75, t + 0.03); env.gain.setValueAtTime(0.75, t + len * 0.55); env.gain.exponentialRampToValueAtTime(0.0001, t + len); chop.connect(env).connect(out()); for (const s of [flap, o]) { s.start(t); s.stop(t + len + 0.05); }
}
/** the machine lets a ball go */
export function thup() { const t = T(); if (t < 0) return; thump(t, 260, 90, 0.07, 0.45); noise(t, 0.05, "bandpass", 900, 1, 0.35, 0.002); }
/** stumps and bails knocked over: wood on wood, a few times, then quiet */
export function wicket() { const t = T(); if (t < 0) return; [0, 0.05, 0.13, 0.24, 0.42, 0.55].forEach((d, i) => { const f = rnd(0.8, 1.5), v = [1, 0.8, 0.6, 0.45, 0.3, 0.2][i]; thump(t + d, 620 * f, 330 * f, 0.05, 0.75 * v); noise(t + d, 0.02, "bandpass", 2100 * f, 3, 0.8 * v, 0.0008); }); }
const made = new Map();
/** A sound that comes many times in a second is worked out once and then only played. Built anew each time it took a slow phone a third of every picture. hits = [when, pitch, how long it rings, how loud] */
function baked(name, len, hits) {
  let b = made.get(name); if (b) return b; const R = 44100, n = Math.round(len * R), d = (b = audio().createBuffer(1, n, R)).getChannelData(0);
  for (const [at, freq, ring, vol] of hits()) {
    const s = Math.round(at * R); for (let i = 0, last = 0; i < 260 && s + i < n; i++) { const w = Math.random() * 2 - 1; d[s + i] += (w - last) * vol * 1.1 * Math.exp(-i / 45); last = w; }
    for (const [m, a] of [[1, 1], [1.54, 0.5], [2.76, 0.4]]) { const f = freq * m; if (f > 17000) continue; const w = (2 * Math.PI * f) / R, r = Math.exp(-6.4 / ((ring / m ** 0.4) * R)), c = 2 * r * Math.cos(w), q = r * r; let y1 = 0, y0 = vol * a * Math.sin(w); for (let i = s; i < n; i++) { d[i] += y0; const y = c * y0 - q * y1; y1 = y0; y0 = y; if (i - s > ring * R) break; } }
  }
  made.set(name, b); return b;
}
let khanT = 0;
/** bangles against each other: many tiny bright hits, glass or metal */
export function khanak(v = 1, metal = 0) {
  const t = T(); if (t < 0 || t - khanT < 0.05) return; khanT = t; const loud = v > 0.45, b = baked(`khan${metal ? 1 : 0}${loud ? 1 : 0}${(Math.random() * 4) | 0}`, 0.44, () => Array.from({ length: loud ? 6 : 3 }, (_, i) => { const m = metal && Math.random() < 0.45; return [i ? rnd(0.004, 0.11) : 0, m ? rnd(2700, 4300) : rnd(4200, 7600), m ? rnd(0.12, 0.3) : rnd(0.035, 0.09), 0.075 * rnd(0.35, 1)]; }));
  const c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rnd(0.94, 1.06); g.gain.value = v * rnd(0.8, 1.1); s.connect(g).connect(out()); s.start(t);
}
/** dry henna crumbling off */
export function crumble(v = 1) { const t = T(); if (t < 0) return; for (let i = 0; i < 9; i++) noise(t + rnd(0, 0.32), rnd(0.006, 0.016), "bandpass", rnd(2200, 5200), 2.2, 0.22 * v * rnd(0.3, 1), 0.001); }
/** the soft press of a button that brings something new */
export function soft() { const t = T(); if (t < 0) return; ping(t, 1250, 0.05, 0.05); noise(t, 0.05, "bandpass", 2600, 1, 0.12, 0.006); }

// Short sounds, made on the phone. Every one ends by itself: nothing hums on, and there is no music.
import { audio, noise, ping, thump, boom } from "../core.js";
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

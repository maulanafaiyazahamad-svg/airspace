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
/** a star lights up: a small bell, higher for each of the three; and one goes out */
export function star(i = 0) { const t = T(); if (t < 0) return; const f = [784, 988, 1319][i] || 1319; thump(t, 230, 90, 0.09, 0.4); noise(t, 0.05, "highpass", 5200, 0, 0.2, 0.001); ping(t, f, 0.75, 0.13); ping(t + 0.045, f * 1.5, 0.6, 0.07); ping(t + 0.09, f * 2, 0.6, 0.06); }
export function starOut() { const t = T(); if (t < 0) return; thump(t, 260, 105, 0.14, 0.4); noise(t, 0.05, "lowpass", 800, 0, 0.3); ping(t, 330, 0.25, 0.04); }
/** a level begins: something big flies in and stands */
export function level() { const t = T(); if (t < 0) return; const f = noise(t, 0.2, "bandpass", 500, 1.1, 0.4, 0.09); f.frequency.exponentialRampToValueAtTime(3000, t + 0.17); thump(t + 0.17, 170, 55, 0.17, 0.7); noise(t + 0.17, 0.05, "highpass", 2600, 0, 0.25, 0.001); ping(t + 0.17, 1175, 0.6, 0.05); }
/** lost: two soft steps down */
export function fail() { const t = T(); if (t < 0) return; ping(t, 392, 0.3, 0.08); thump(t, 200, 120, 0.12, 0.35); ping(t + 0.19, 294, 0.5, 0.08); thump(t + 0.19, 140, 55, 0.22, 0.55); }
/** the last seconds */
export function second() { const t = T(); if (t < 0) return; noise(t, 0.012, "bandpass", 2300, 3, 0.7, 0.0008); thump(t, 880, 520, 0.03, 0.22); }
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
/** A ring slides home on a finger: small, clean, over at once. */
export function ting(k = 0) { const t = T(); if (t < 0) return; const f = 3100 * 2 ** ((k * 2) / 12); ping(t, f, 0.22, 0.05); ping(t, f * 1.51, 0.13, 0.028); ping(t, f * 2.32, 0.07, 0.014); noise(t, 0.012, "highpass", 5200, 0.8, 0.1); }
export function soft() { const t = T(); if (t < 0) return; ping(t, 1250, 0.05, 0.05); noise(t, 0.05, "bandpass", 2600, 1, 0.12, 0.006); }
/** a thick card turns over in the air: a breath, then it stands with a small hard click */
export function palat(v = 1) { const t = T(); if (t < 0) return; const f = noise(t, 0.17, "bandpass", 800, 1, 0.24 * v, 0.05); f.frequency.exponentialRampToValueAtTime(3400, t + 0.13); noise(t + 0.17, 0.007, "highpass", 3000, 0, 0.32 * v, 0.0005); thump(t + 0.17, 640, 360, 0.022, 0.22 * v); ping(t + 0.17, rnd(2250, 2450), 0.05, 0.035 * v); }
/** two of them clap together, and gold rings for a moment */
export function taali(v = 1) { const t = T(); if (t < 0) return; noise(t, 0.012, "bandpass", 2300, 1, 0.8 * v, 0.0006); thump(t, 560, 250, 0.045, 0.5 * v); for (const [f, l, a] of [[1318, 0.5, 0.07], [1976, 0.42, 0.055], [2637, 0.32, 0.035], [3951, 0.16, 0.014]]) ping(t + 0.004, f, l, a * v); }
/** steel on steel: something heavy sits */
export function clunk(v = 1) { const t = T(); if (t < 0) return; thump(t, 210, 58, 0.16, 0.75 * v); thump(t, 520, 190, 0.05, 0.4 * v); noise(t, 0.016, "highpass", 2600, 0, 0.5 * v, 0.0006); noise(t + 0.004, 0.09, "bandpass", 820, 2.5, 0.6 * v, 0.001); for (const [f, l, a] of [[437, 0.26, 0.055], [1163, 0.2, 0.05], [1910, 0.12, 0.035], [2870, 0.08, 0.02]]) ping(t, f * rnd(0.97, 1.03), l, a * v); }
/** a wheel nut going tight */
export function ratchet() { const t = T(); if (t < 0) return; for (let i = 0; i < 9; i++) { const at = t + 0.06 + i * 0.03; noise(at, 0.012, "bandpass", rnd(2300, 2900), 3, 0.6, 0.0006); thump(at, 330, 210, 0.018, 0.22); } }
/** a piece is taken */
export function pick() { const t = T(); if (t < 0) return; noise(t, 0.012, "highpass", 3000, 0, 0.35, 0.0006); ping(t, 1480, 0.09, 0.045); thump(t, 330, 200, 0.03, 0.22); }
/** An engine for a moment: pitch and strength follow a line of [second, turns, loudness], then silence. */
function engine(line, rough = 1) {
  const t = T(); if (t < 0) return; const c = audio(), end = line[line.length - 1][0], o = c.createOscillator(), o2 = c.createOscillator(), shape = c.createWaveShaper(), low = c.createBiquadFilter(), g = c.createGain(), mix = c.createGain(), curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh(x * 3.2 + 0.35 * x * x); } shape.curve = curve; o.type = "sawtooth"; o2.type = "square"; low.type = "lowpass"; low.Q.value = 2.2; mix.gain.value = 0.55 * rough;
  for (const [i, [at, f, v]] of line.entries()) { const set = i ? "exponentialRampToValueAtTime" : "setValueAtTime"; o.frequency[set](f, t + at); o2.frequency[set](f * 0.503, t + at); low.frequency[set](260 + f * 9, t + at); g.gain[i ? "linearRampToValueAtTime" : "setValueAtTime"](v * 0.21, t + at); }
  o.connect(shape); o2.connect(mix).connect(shape); shape.connect(low).connect(g).connect(out()); for (const s of [o, o2]) { s.start(t); s.stop(t + end + 0.03); }
}
/** the starter turns, the engine catches and growls once */
export function starter() { const t = T(); if (t < 0) return; for (let i = 0; i < 4; i++) { noise(t + i * 0.085, 0.05, "bandpass", 620 + i * 40, 5, 0.75, 0.008); thump(t + i * 0.085, 120, 80, 0.06, 0.4); } setTimeout(() => { engine([[0, 38, 0.2], [0.1, 120, 1], [0.24, 74, 0.7], [0.52, 58, 0.4], [0.62, 160, 1], [0.95, 215, 1], [1.2, 70, 0.35], [1.42, 46, 0]]); noise(T(), 0.5, "lowpass", 500, 0, 0.5, 0.03); }, 350); }
/** off it goes: the engine races up, twice through the gears, and is gone */
export function vroom(v = 1) { engine([[0, 70, 0.5 * v], [0.3, 205, v], [0.42, 130, 0.8 * v], [0.95, 235, 0.9 * v], [1.08, 150, 0.6 * v], [1.7, 220, 0.35 * v], [2.1, 170, 0]]); }
/** Noise that holds for a while and then dies away evenly: attack, hold, end in seconds. */
function roar(t, type, from, to, q, vol, attack, hold, end) { const c = audio(), f = noise(t, end, type, from, q, 1), g = c.createGain(); f.disconnect(); f.frequency.exponentialRampToValueAtTime(to, t + end); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + hold); g.gain.linearRampToValueAtTime(vol * 0.3, t + hold + (end - hold) * 0.45); g.gain.linearRampToValueAtTime(0, t + end); f.connect(g).connect(out()); }
/** tyres that slide: rubber that grabs and lets go, a few tones that waver, and air */
export function screech(v = 1) {
  const t = T(); if (t < 0) return; const c = audio(), len = 0.34 + 0.2 * v, g = c.createGain(), band = c.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1350; band.Q.value = 0.9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.17 * v, t + 0.04); g.gain.linearRampToValueAtTime(0.12 * v, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len); band.connect(g).connect(out());
  const base = rnd(0.94, 1.07); for (const [f, a] of [[905, 1], [1232, 0.8], [1790, 0.45]]) { const o = c.createOscillator(), h = c.createGain(), way = new Float32Array(24); o.type = "sawtooth"; h.gain.value = a; for (let i = 0; i < 24; i++) way[i] = f * base * (1.05 - 0.17 * (i / 23) ** 1.6) * rnd(0.985, 1.015); o.frequency.setValueCurveAtTime(way, t, len); o.connect(h).connect(band); o.start(t); o.stop(t + len + 0.02); }
  noise(t, len, "bandpass", 1700, 1.2, 0.3 * v, 0.05);
}
/** a rocket leaves: a blast, and a roar that rolls away into silence */
export function launch() { const t = T(); if (t < 0) return; boom(0.75, 1.1); roar(t, "lowpass", 1500, 160, 0.4, 0.62, 0.12, 1.5, 4.3); roar(t, "bandpass", 1500, 420, 0.6, 0.3, 0.2, 1.1, 3.4); for (let i = 0; i < 34; i++) noise(t + 0.15 + i * 0.075 + rnd(0, 0.06), 0.06, "bandpass", rnd(350, 1300), 1, 0.75 * (1 - i / 38), 0.003); }
/** blades that begin to turn, faster and faster, and then only wind */
export function chopper() { const t = T(); if (t < 0) return; let at = 0, gap = 0.34; while (at < 4.2) { const v = Math.min(1, at / 1.6 + 0.25) * (at > 2.7 ? Math.max(0, 1 - (at - 2.7) / 1.5) : 1); if (v > 0.01) { noise(t + at, 0.075, "lowpass", 700, 1, 1.5 * v, 0.008); noise(t + at + 0.012, 0.06, "bandpass", 1250, 0.8, 0.6 * v, 0.01); thump(t + at, 170, 90, 0.07, 0.4 * v); } at += gap; gap = Math.max(0.072, gap * 0.9); } }
/** two strings rub against each other; f = how high */
export function zip(v = 0.5, f = 1) { const t = T(); if (t < 0) return; noise(t, 0.055, "bandpass", rnd(4300, 5600) * f, 5, 0.8 * v, 0.004); noise(t + 0.02, 0.03, "bandpass", rnd(2300, 2900) * f, 7, 0.5 * v, 0.003); }
/** a tight string is cut: one hard snap, its end whips away */
export function kaata(f = 1) { const t = T(); if (t < 0) return; noise(t, 0.02, "highpass", 2600, 0, 0.75, 0.0006); thump(t, 980 * f, 130 * f, 0.1, 0.55); ping(t + 0.004, 1240 * f, 0.13, 0.08); ping(t + 0.004, 1870 * f, 0.09, 0.05); const w = noise(t + 0.03, 0.26, "bandpass", 3000 * f, 1.4, 0.42, 0.01); w.frequency.exponentialRampToValueAtTime(520 * f, t + 0.28); }
/** paper caught in the hand */
export function catchPaper() { const t = T(); if (t < 0) return; for (let i = 0; i < 8; i++) noise(t + rnd(0, 0.15), rnd(0.008, 0.028), "bandpass", rnd(2000, 6200), 1.3, 0.42 * rnd(0.4, 1), 0.001); thump(t, 300, 150, 0.07, 0.5); }
/** a small motor turns a joint: short, then still again */
export function servo(v = 1, f = 1, len = 0.16) {
  const t = T(); if (t < 0) return; const c = audio(), g = c.createGain(), b = c.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 1.1; b.frequency.setValueAtTime(900 * f, t); b.frequency.exponentialRampToValueAtTime(1700 * f, t + len * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15 * v, t + 0.02); g.gain.setValueAtTime(0.15 * v, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [m, a] of [[1, 1], [1.51, 0.5]]) { const o = c.createOscillator(), q = c.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(210 * f * m, t); o.frequency.exponentialRampToValueAtTime(390 * f * m, t + len * 0.75); q.gain.value = a; o.connect(q).connect(b); o.start(t); o.stop(t + len + 0.02); }
  b.connect(g).connect(out()); noise(t + len * 0.8, 0.02, "bandpass", 2400, 2, 0.25 * v, 0.001);
}
let clankT = 0;
/** a light part of metal clicks into its place */
export function clank(v = 1) { const t = T(); if (t < 0 || t - clankT < 0.035) return; clankT = t; const b = baked("clank" + ((Math.random() * 5) | 0), 0.2, () => [[0, rnd(900, 1500), 0.07, 0.16], [0.003, rnd(2100, 3600), 0.12, 0.09], [0.016, rnd(1500, 2600), 0.05, 0.07]]), c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rnd(0.9, 1.12); g.gain.value = v; s.connect(g).connect(out()); s.start(t); }
/** scissors close */
export function snip(v = 1) { const t = T(); if (t < 0) return; const f = noise(t, 0.075, "highpass", 3600, 0, 0.32 * v, 0.02); f?.frequency?.exponentialRampToValueAtTime(7600, t + 0.07); noise(t + 0.07, 0.014, "bandpass", 5200, 3, 0.8 * v, 0.0006); ping(t + 0.07, 3350, 0.07, 0.05 * v); ping(t + 0.07, 5230, 0.05, 0.035 * v); }
/** steel breaks: one hard hit, then silence */
export function smash(v = 1) { const t = T(); if (t < 0) return; boom(0.42 * v, 0.5); noise(t, 0.012, "highpass", 2500, 0, v, 0.0005); noise(t + 0.004, 0.16, "bandpass", 1300, 1.2, 0.7 * v, 0.001); thump(t, 330, 60, 0.16, 0.5 * v); for (const [f, l, a] of [[1730, 0.34, 0.06], [2630, 0.25, 0.05], [3910, 0.17, 0.035]]) ping(t + 0.004, f * rnd(0.97, 1.03), l, a * v); }
/** a sheet of paper crumpled into a ball */
export function scrunch(v = 1) { const t = T(); if (t < 0) return; for (let i = 0; i < 16; i++) noise(t + rnd(0, 0.3), rnd(0.008, 0.035), "bandpass", rnd(1400, 6500), 1.1, 0.55 * v * rnd(0.3, 1), 0.001); thump(t + 0.05, 240, 120, 0.09, 0.3 * v); }
/** a lamp breaks: thin glass and a short crackle */
export function lampOut(v = 1) { const t = T(); if (t < 0) return; noise(t, 0.02, "highpass", 4200, 0, 0.7 * v, 0.0006); for (const f of [3100, 4700, 6100]) ping(t + rnd(0, 0.02), f * rnd(0.95, 1.05), rnd(0.06, 0.14), 0.045 * v); for (let i = 0; i < 4; i++) noise(t + 0.03 + i * rnd(0.018, 0.04), 0.012, "bandpass", rnd(1800, 3400), 2, 0.4 * v, 0.0008); }
/** a steam engine breathes out once; f = how high */
export function chuff(v = 1, f = 1) { const t = T(); if (t < 0) return; const n = noise(t, 0.17, "bandpass", 1150 * f, 0.6, 0.62 * v, 0.01); n.frequency.exponentialRampToValueAtTime(420 * f, t + 0.15); noise(t, 0.1, "lowpass", 260, 0, 0.7 * v, 0.008); }
/** wheels over the gap between two rails */
export function clack(v = 1) { const t = T(); if (t < 0) return; for (const [d, a] of [[0, 1], [0.082, 0.75]]) { thump(t + d, 360, 165, 0.045, 0.34 * v * a); noise(t + d, 0.012, "bandpass", 2100, 2, 0.4 * v * a, 0.0008); } }
/** a steam whistle: three pipes and a lot of air */
export function whistle(len = 0.45, v = 1) {
  const t = T(); if (t < 0) return; const c = audio(), g = c.createGain(), wave = c.createOscillator(), deep = c.createGain(); wave.frequency.value = 7.5; deep.gain.value = 0.035; wave.connect(deep).connect(g.gain); wave.start(t); wave.stop(t + len + 0.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * v, t + 0.05); g.gain.setValueAtTime(0.3 * v, t + len); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.14); g.connect(out());
  for (const [f, a, kind] of [[698, 0.5, "triangle"], [880, 0.42, "triangle"], [1047, 0.34, "triangle"], [2094, 0.05, "sine"]]) { const o = c.createOscillator(), h = c.createGain(); o.type = kind; o.frequency.setValueAtTime(f * 0.84, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.075); o.frequency.setValueAtTime(f, t + len); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + len + 0.14); h.gain.value = a; o.connect(h).connect(g); o.start(t); o.stop(t + len + 0.16); }
  noise(t, len + 0.1, "bandpass", 2500, 0.8, 0.1 * v, 0.03);
}
/** the train stops: a little iron on iron, then the steam goes out */
export function brakes(v = 1) { const t = T(); if (t < 0) return; for (const [f, a] of [[2380, 0.03], [3170, 0.018]]) { const c = audio(), o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.05, t); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.42); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.06); g.gain.linearRampToValueAtTime(0.0001, t + 0.42); o.connect(g).connect(out()); o.start(t); o.stop(t + 0.44); } const n = noise(t + 0.4, 0.55, "highpass", 2300, 0, 0.3 * v, 0.03); n.frequency.exponentialRampToValueAtTime(4200, t + 0.9); }
/** a crack runs through something hard: a dry knock and splinters. f: a small high thing or a big low one */
export function crack(v = 1, f = 1) { const t = T(); if (t < 0) return; noise(t, 0.012, "highpass", 2600 * f, 0, 0.9 * v, 0.0005); thump(t, 640 * f, 180 * f, 0.055, 0.6 * v); for (const d of [0.018, 0.034, 0.058]) noise(t + d * rnd(0.8, 1.2), 0.012, "bandpass", rnd(1500, 3600) * f, 2, 0.5 * v, 0.0006); }
/** ice or thin glass goes to pieces */
export function shatter(v = 1) { const t = T(); if (t < 0) return; noise(t, 0.05, "highpass", 4600, 0, 0.8 * v, 0.0006); thump(t, 420, 150, 0.05, 0.4 * v); for (let i = 0; i < 9; i++) ping(t + rnd(0, 0.2) * (i / 9), rnd(2300, 6800), rnd(0.05, 0.2), 0.035 * v); for (let i = 0; i < 7; i++) noise(t + 0.05 + rnd(0, 0.3), rnd(0.006, 0.014), "highpass", rnd(3500, 6500), 0, 0.28 * v * rnd(0.4, 1), 0.0008); }
/** a tin can is pressed flat */
export function crumple(v = 1) { const t = T(); if (t < 0) return; for (let i = 0; i < 8; i++) { const d = t + i * rnd(0.014, 0.026); noise(d, rnd(0.008, 0.02), "bandpass", rnd(1600, 4300), 3.5, 0.75 * v * rnd(0.5, 1), 0.0006); ping(d, rnd(640, 1500), 0.045, 0.05 * v); } thump(t, 330, 130, 0.07, 0.4 * v); }
/** an alarm clock, half a second */
export function trring(v = 1) { const t = T(); if (t < 0) return; const b = baked("trring", 0.7, () => Array.from({ length: 12 }, (_, i) => [i * 0.041, i & 1 ? 2310 : 1870, 0.16, 0.075])), c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(out()); s.start(t); }
/** a spring jumps out */
export function boing(v = 1) { const t = T(); if (t < 0) return; const c = audio(), o = c.createOscillator(), l = c.createOscillator(), d = c.createGain(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(410, t + 0.4); l.frequency.setValueAtTime(30, t); l.frequency.linearRampToValueAtTime(17, t + 0.45); d.gain.setValueAtTime(120, t); d.gain.exponentialRampToValueAtTime(8, t + 0.45); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); l.connect(d).connect(o.frequency); o.connect(g).connect(out()); o.start(t); l.start(t); o.stop(t + 0.52); l.stop(t + 0.52); }
/** out of the coal comes a diamond: one heavy blow, and clear bells over it */
export function jewel() { const t = T(); if (t < 0) return; boom(0.75, 0.8); noise(t, 0.06, "highpass", 3200, 0, 0.6, 0.0008); [1046.5, 1568, 2093, 3136, 4186].forEach((f, i) => ping(t + 0.02 + i * 0.035, f, 1.1 - i * 0.12, 0.07 - i * 0.009)); }
const once = (b, v, rate = 1) => { const c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(out()); s.start(T()); };
let tickT = 0, tickV = 0;
/** Carrom: two pieces against each other, or a piece against the wall. One short click of hard wood; of many at the same moment only the loudest is played. */
export function tick(v = 1, wall = false) {
  const t = T(); if (t < 0 || (t - tickT < 0.014 && v < tickV * 1.25)) return; tickT = t; tickV = v; const n = (Math.random() * 6) | 0;
  once(wall ? baked("rail" + n, 0.13, () => [[0, rnd(500, 640), 0.055, 0.34], [0, rnd(1180, 1480), 0.03, 0.2], [0.001, rnd(220, 280), 0.08, 0.26]]) : baked("tick" + n, 0.08, () => [[0, rnd(2250, 2850), 0.024, 0.3], [0, rnd(3900, 5100), 0.014, 0.16], [0.0005, rnd(1200, 1550), 0.034, 0.22]]), v, rnd(0.94, 1.07));
}
/** A piece falls over the edge of the pocket and into the net. */
export function pocket(v = 1) { const t = T(); if (t < 0) return; thump(t, 330, 130, 0.07, 0.6 * v); noise(t, 0.016, "bandpass", 1500, 1.5, 0.5 * v, 0.0008); thump(t + 0.085, 190, 90, 0.08, 0.4 * v); const f = noise(t + 0.06, 0.16, "bandpass", 2100, 1.2, 0.2 * v, 0.03); f.frequency.exponentialRampToValueAtTime(900, t + 0.22); }
/** The striker leaves the finger and hisses over the powdered wood. */
export function flick(v = 1) { const t = T(); if (t < 0) return; noise(t, 0.012, "highpass", 2600, 0, 0.45 * v, 0.0006); thump(t, 360, 170, 0.045, 0.5 * v); const f = noise(t + 0.004, 0.24, "bandpass", 2600, 0.8, 0.13 * v, 0.01); f.frequency.exponentialRampToValueAtTime(900, t + 0.24); }

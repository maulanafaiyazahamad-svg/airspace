// A made-up clock for the page. Time only goes on when a tool asks for it, picture by picture, so a slow machine sees exactly the same game as a fast one.
const real = { setImmediate, setTimeout, now: performance.now.bind(performance), date: Date.now.bind(Date) };
export const clock = { now: 200, step: 1000 / 60, real, pending: 0, frames: 0, work: [], onError: (e) => console.error(e), video: null, videoStep: 1000 / 30, before: null, after: null, calm: 0 };
const start = real.date(); let ids = 1, videoAt = 0; const timers = new Map(), raf = new Map();
const add = (f, ms, args, every) => { const id = ids++; timers.set(id, { id, at: clock.now + Math.max(every ? 4 : 0, +ms || 0), f, args, every: every ? Math.max(4, +ms || 0) : 0 }); return id; };
export function install(g) {
  g.setTimeout = (f, ms, ...a) => add(f, ms, a, false); g.setInterval = (f, ms, ...a) => add(f, ms, a, true); g.clearTimeout = g.clearInterval = (id) => { timers.delete(id); };
  g.requestAnimationFrame = (f) => { const id = ids++; raf.set(id, f); return id; }; g.cancelAnimationFrame = (id) => { raf.delete(id); };
  Object.defineProperty(performance, "now", { value: () => clock.now, configurable: true }); Date.now = () => start + Math.round(clock.now);
}
const settle = () => new Promise((k) => real.setImmediate(k)), run = (f, a) => { try { const r = typeof f === "function" ? f(...a) : (0, eval)(f); return r; } catch (e) { clock.onError(e); } };
/** Whatever waits for a file is waited for before the clock goes on. */
export async function drain() { await settle(); while (clock.pending > 0) await new Promise((k) => real.setTimeout(k, 1)); await settle(); }
/** One picture: timers that are due, the camera, then the page's own drawing. */
export async function frame() {
  const end = clock.now + clock.step;
  for (;;) { let t = null; for (const q of timers.values()) if (q.at <= end && (!t || q.at < t.at || (q.at === t.at && q.id < t.id))) t = q; if (!t) break;
    clock.now = Math.max(clock.now, t.at); if (t.every) t.at = clock.now + t.every; else timers.delete(t.id); run(t.f, t.args); await drain(); }
  clock.now = end; if (clock.video && end >= videoAt) { videoAt = end + clock.videoStep - 1; const t0 = real.now(); clock.video(end); clock.camWork = real.now() - t0; await drain(); } else clock.camWork = 0;
  clock.before?.(); const list = [...raf]; raf.clear(); const t0 = real.now(); for (const [, f] of list) run(f, [end]); clock.took = real.now() - t0 + clock.camWork; clock.frames++; clock.after?.(clock.took); await drain();
  if (clock.calm) await new Promise((k) => real.setTimeout(k, clock.calm));
}
export async function advance(ms) { const to = clock.now + ms; do await frame(); while (clock.now < to - 0.01); }

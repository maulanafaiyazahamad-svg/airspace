// How far the player has come in every game: the highest level that is open, and the stars of the levels before it. It stays on this phone.
const KEY = "shahzad.lv.", mem = new Map();
export const listeners = new Set();                    // the home screen shows the numbers on its pictures
/** { at: 7, stars: [3, 2, 3, 1, 3, 2] } */
export function read(id) {
  let p = mem.get(id); if (p) return p; try { p = JSON.parse(localStorage.getItem(KEY + id)); } catch {}
  p = p && p.at >= 1 && Array.isArray(p.stars) ? { at: Math.floor(p.at), stars: p.stars.map((s) => Math.max(0, Math.min(3, s | 0))) } : { at: 1, stars: [] }; mem.set(id, p); return p;
}
/** Level n was won with so many stars. The best result stays. Says whether a new level opened. */
export function write(id, n, stars) {
  const p = read(id), first = n >= p.at; p.stars[n - 1] = Math.max(p.stars[n - 1] || 0, stars); for (let i = 0; i < p.stars.length; i++) p.stars[i] ||= 0; if (first) p.at = n + 1;
  try { localStorage.setItem(KEY + id, JSON.stringify(p)); } catch {} listeners.forEach((f) => f(id)); return first;
}
/** The stars of all games and all their rows of levels together. */
export function total() {
  const ids = new Set(mem.keys()); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KEY)) ids.add(k.slice(KEY.length)); } } catch {} let n = 0; for (const id of ids) n += sum(id); return n;
}
export const sum = (id) => read(id).stars.reduce((a, b) => a + b, 0);
/** Puts a game on a level, for tests and for tools. */
export function put(id, at, stars = []) { mem.delete(id); try { localStorage.setItem(KEY + id, JSON.stringify({ at, stars })); } catch {} return read(id); }

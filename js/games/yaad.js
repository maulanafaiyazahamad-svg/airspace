// Jodi Milao without its pictures: how the cards hang in the room, and what the robot remembers of them.
// tools/jodi/tune.mjs plays thousands of games with it against players with a good or a bad memory.

// Pairs and the robot's memory for every level: how surely it notes a card that it sees, how surely it still knows it a turn later, and how many it keeps from the short look at all of them at the beginning.
// The number of pairs is always odd, so that nobody ends with as many as the other one.
export const LEVELS = [[3, 0.3, 0.6, 0], [5, 0.35, 0.7, 0], [7, 0.45, 0.76, 1], [7, 0.55, 0.82, 2], [9, 0.62, 0.86, 2], [11, 0.7, 0.88, 3], [13, 0.78, 0.9, 4], [15, 0.86, 0.92, 5]];

/** The best way to hang n cards into a space: rows that are the same from above and from below, in which the cards are as large as possible. Returns { size, at: [[x, y], …] } */
export function hang(n, x0, y0, x1, y1, gap, tall, most) {
  const w = x1 - x0, h = y1 - y0; let best = null;
  for (let r = 1; r <= n; r++) {
    const least = Math.floor(n / r), more = n - least * r, rows = new Array(r).fill(least), mid = (r - 1) / 2; if (more % 2 && !(r % 2)) continue;
    let left = more; if (left % 2) { rows[mid]++; left--; } for (let d = r % 2 ? 1 : 0.5; left > 0; d++) { rows[mid - d]++; rows[mid + d]++; left -= 2; }
    const c = Math.max(...rows), size = Math.min(most, (w - gap * (c - 1)) / c, (h - gap * (r - 1)) / r / tall); if (!best || size > best.size + 0.5) best = { size, rows };
  }
  const { size, rows } = best, r = rows.length, dy = Math.min(size * tall + gap * 1.8, r > 1 ? (h - size * tall) / (r - 1) : 0), dx = (c) => Math.min(size + gap * 1.8, c > 1 ? (w - size) / (c - 1) : 0), all = Math.max(...rows), at = [];
  rows.forEach((c, j) => { for (let i = 0; i < c; i++) at.push([(x0 + x1) / 2 + (i - (c - 1) / 2) * dx(all), (y0 + y1) / 2 + (j - (r - 1) / 2) * dy]); }); return { size, at };
}

/** What somebody remembers: see(id, pair) for every card that is shown, sleep() after every turn. */
export function memory(note, keep) {
  const known = new Map(), any = (l) => l[(Math.random() * l.length) | 0];
  return {
    known, see(id, pair) { if (Math.random() < note) known.set(id, pair); }, forget(id) { known.delete(id); }, sleep() { for (const id of [...known.keys()]) if (Math.random() > keep) known.delete(id); },
    /** The card to begin with: one of two that are known to belong together, else one that is new. ids = what still hangs there face down. */
    first(ids) { const seen = new Map(); for (const id of ids) { const p = known.get(id); if (p === undefined) continue; if (seen.has(p)) return id; seen.set(p, id); } const fresh = ids.filter((id) => !known.has(id)); return any(fresh.length ? fresh : ids); },
    /** The second card, when the first one shows that pair. */
    second(ids, pair) { for (const id of ids) if (known.get(id) === pair) return id; const fresh = ids.filter((id) => !known.has(id)); return any(fresh.length ? fresh : ids); },
  };
}
export const shuffled = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

import * as T from "../../js/games/takhta.js";
const bell = () => { let q = 0; for (let i = 0; i < 6; i++) q += Math.random(); return (q - 3) * 1.41; };
const [skill, err, tired, N] = process.argv.slice(2).map(Number); let shots = 0, hits = 0, turns = 0, pts = 0, longest = 0, lens = [];
// alone on the board, every miss = one turn
for (let n = 0; n < N; n++) { let L = T.rack(), k = 0, p = 0, run = 0; while (L.some((b) => b.k) && k++ < 90 && p < 17) { const g = T.thinks(L, T.LINE, skill); let r; do r = g.next(); while (!r.done); const w = r.value; if (!w) break; const q = T.play(L, w.x, T.LINE, w.a + bell() * err * (1 + tired * run), w.v, 1 / 600); shots++; if (q.points && !q.foul) { hits++; run++; } else { turns++; lens.push(run); longest = Math.max(longest, run); run = 0; } p += q.points; L = q.left.filter((b) => b.on && b.k); } lens.push(run); pts += p; }
console.log("skill", skill, "err", err, "tired", tired, "pockets", Math.round(100 * hits / shots) + "%", "turns to 17", (turns / N + 1).toFixed(1), "points a turn", (pts / (turns + N)).toFixed(2), "longest run", longest);

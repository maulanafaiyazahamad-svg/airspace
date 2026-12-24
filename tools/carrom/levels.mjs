// how often does the robot pocket something, and how long does a board last, at every level? node levels.mjs <boards>
import * as T from "../../js/games/takhta.js";
const LEVELS = [[0, 0.06], [0.1, 0.044], [0.25, 0.032], [0.4, 0.023], [0.6, 0.016], [0.8, 0.011], [1, 0.007]], N = +process.argv[2] || 12, only = process.argv[3];
const bell = () => { let q = 0; for (let i = 0; i < 6; i++) q += Math.random(); return (q - 3) * 1.41; };
LEVELS.forEach(([skill, err], l) => { if (only !== undefined && +only !== l) return; let shots = 0, hits = 0, fouls = 0, boards = 0, runs = 0, turns = 0;
  for (let n = 0; n < N; n++) { let L = T.rack(), pts = 0, k = 0; while (L.some((b) => b.k) && k++ < 90 && pts < 17) { const g = T.thinks(L, T.LINE, skill); let r; do r = g.next(); while (!r.done); const w = r.value; if (!w) break; const q = T.play(L, w.x, T.LINE, w.a + bell() * err, w.v, 1 / 600); shots++; if (q.points && !q.foul) hits++; else turns++; if (q.foul) fouls++; pts += q.points; L = q.left.filter((b) => b.on && b.k); } boards++; }
  console.log("level", l, "skill", skill, "err", err, "pockets", Math.round(100 * hits / shots) + "%", "fouls", Math.round(100 * fouls / shots) + "%", "shots to 17 alone", (shots / boards).toFixed(1), "turns", (turns / boards).toFixed(1)); });

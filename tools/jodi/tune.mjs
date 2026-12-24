// How often does somebody win at Jodi Milao against the robot of every level? Players with a poor, a normal and a very good memory: node tools/jodi/tune.mjs [games]
import { LEVELS, memory, shuffled } from "../../js/games/yaad.js";
const N = +(process.argv[2] || 4000), WHO = { "a small child": [0.5, 0.78, 2], "somebody": [0.75, 0.88, 4], "a good memory": [0.92, 0.95, 7] };              // how surely a card is noted, still known a turn later, and how many are kept from the short look at all of them
function game(pairs, me, robot) {
  let left = shuffled(Array.from({ length: pairs * 2 }, (_, i) => i)); const pair = (id) => id >> 1, M = [memory(...me), memory(...robot)], got = [0, 0]; let turn = 0, turns = 0;
  for (const [i, k] of [me[2], robot[2]].entries()) for (const id of shuffled(left).slice(0, k)) M[i].known.set(id, pair(id));
  while (left.length) {
    const a = M[turn].first(left); for (const m of M) m.see(a, pair(a)); const b = M[turn].second(left.filter((i) => i !== a), pair(a)); for (const m of M) m.see(b, pair(b)); turns++;
    if (pair(a) === pair(b)) { got[turn]++; left = left.filter((i) => i !== a && i !== b); for (const m of M) { m.forget(a); m.forget(b); } } else { turn = 1 - turn; M[0].sleep(); M[1].sleep(); }
  }
  return [got[0] > got[1], turns];
}
for (const [n, l] of LEVELS.entries()) { const [pairs, ...robot] = l; let line = `level ${n}: ${pairs} pairs, memory ${robot.join(" / ")}  `; for (const k in WHO) { let w = 0, s = 0; for (let i = 0; i < N; i++) { const [won, turns] = game(pairs, WHO[k], robot); w += won; s += turns; } line += `| ${k} wins ${Math.round((100 * w) / N)} %, ${(s / N).toFixed(1)} tries `; } console.log(line); }

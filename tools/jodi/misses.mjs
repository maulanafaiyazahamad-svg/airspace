// How many wrong looks does somebody need in a level of Jodi Milao without the robot? A child and a grown-up play each kind of level many times.
//   node tools/jodi/misses.mjs [games: 4000]        prints for 2 to 12 pairs the wrong looks of both (in 25, 50, 75, 90 of 100 games) and the row MISSES for js/games/yaad.js
import { memory, shuffled } from "../../js/games/yaad.js";
const N = +(process.argv[2] || 4000), WHO = { child: [0.6, 0.82, 2, 0.5], grown: [0.85, 0.92, 5, 0.85] }, KINDS = ["look", "blind", "swap"];              // how surely a card is noted, still known a turn later, how many are kept from the short look at the beginning, how surely the eye follows a card that changes its place
function game(pairs, kind, [note, keep, look, follow]) {
  let left = shuffled(Array.from({ length: pairs * 2 }, (_, i) => i)), wrong = 0; const pair = (id) => id >> 1, M = memory(note, keep); if (kind !== "blind") for (const id of shuffled(left).slice(0, look)) M.known.set(id, pair(id));
  while (left.length) {
    const a = M.first(left); M.see(a, pair(a)); const b = M.second(left.filter((i) => i !== a), pair(a)); M.see(b, pair(b)); if (pair(a) === pair(b)) { left = left.filter((i) => i !== a && i !== b); M.forget(a); M.forget(b); continue; }
    wrong++; M.sleep(); if (kind === "swap" && wrong % 2 === 0) for (const id of shuffled(left).slice(0, 2)) if (Math.random() > follow) M.forget(id);
  } return wrong;
}
const at = (l, q) => l[Math.floor(q * (l.length - 1))]; let out = "";
for (const kind of KINDS) for (let m = 2; m <= 12; m++) {
  const r = {}; for (const w in WHO) r[w] = Array.from({ length: N }, () => game(m, kind, WHO[w])).sort((a, b) => a - b); const three = Math.max(1, at(r.grown, 0.55)), two = Math.max(three + 1, at(r.child, 0.4)), all = Math.max(two + 2, at(r.child, 0.9) + 1); out += [all, three, two].map((v) => Math.min(35, v).toString(36)).join("");
  console.log(kind.padEnd(6), String(m).padStart(2), "pairs  child", [0.25, 0.5, 0.75, 0.9].map((q) => at(r.child, q)).join(" "), " grown", [0.25, 0.5, 0.75, 0.9].map((q) => at(r.grown, q)).join(" "), "  allowed", all, " third star up to", three, " second up to", two);
}
console.log("MISSES", out);

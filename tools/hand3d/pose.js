// node tools/hand3d/pose.js : finds where the thumb (and the first finger) lie in the poses of js/engine/hand3d.js, so that nothing goes through anything and what should touch does. Prints the numbers.
const { serve, launch, room } = require("../lib.js");
(async () => {
  const srv = await serve(), b = await launch(room()), p = await (await b.newContext({ viewport: { width: 400, height: 300 }, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 700)));
  await p.addInitScript(() => { window.__demo = true; }); await p.goto(srv.url + "?u=1"); await p.waitForTimeout(300);
  console.log(await p.evaluate(async (only) => {
    const g = await import("./js/engine/gl.js"), T = await import("./js/engine/hand3d.js"); g.openStage(); await T.loadHand3d(); const { add, sub, times, dot, cross, unit } = T.V, len = (a) => Math.hypot(...a), D = Math.PI / 180;
    const R = [[0.1, 0.09, 0.078], [0.095, 0.086, 0.074], [0.082, 0.072, 0.062], [0.075, 0.066, 0.058], [0.12, 0.1, 0.085]]; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const near = (a, b, c, d) => { let best = 9; for (let i = 0; i <= 8; i++) { const p = add(a, sub(b, a), i / 8), u = sub(d, c), t = Math.max(0, Math.min(1, dot(sub(p, c), u) / dot(u, u))); best = Math.min(best, len(sub(p, add(c, u, t)))); } return best; };
    // what is wanted: tip: where the end of the thumb should be, or a finger it touches; way: how its bones would like to lie
    const flat = (l) => Float32Array.from([...l[0].flat().map((a) => a * D), ...l[1].map((a) => a * D), ...l[2].map(unit).flat()]);
    const cases = {
      fist: { from: [[[80, 98, 52], [84, 100, 54], [86, 98, 54], [88, 94, 52]], [-4, 0, 4, 8], [[-0.42, 0.74, -0.52], [0.2, 0.62, -0.76], [0.8, 0.5, -0.3]]], tip: [0.05, 0.80, -0.53] },
      point: { from: [[[5, 8, 5], [78, 98, 52], [82, 98, 54], [84, 94, 52]], [-3, 0, 5, 9], [[-0.42, 0.74, -0.52], [0.2, 0.7, -0.68], [0.8, 0.55, -0.25]]], tip: [0.06, 0.86, -0.52] },
      v: { from: [[[4, 7, 5], [4, 7, 5], [82, 100, 54], [84, 94, 52]], [-13, 8, 5, 9], [[-0.36, 0.74, -0.56], [0.3, 0.62, -0.72], [0.85, 0.45, -0.28]]], tip: [0.15, 0.78, -0.51] },
      three: { from: [[[4, 7, 5], [4, 7, 5], [5, 8, 6], [84, 94, 52]], [-11, 0, 11, 11], [[-0.32, 0.74, -0.58], [0.42, 0.6, -0.68], [0.86, 0.42, -0.3]]], tip: [0.26, 0.68, -0.42] },
      four: { from: [[[4, 7, 5], [4, 7, 5], [5, 8, 6], [7, 9, 7]], [-9, 0, 9, 19], [[-0.32, 0.72, -0.6], [0.45, 0.68, -0.57], [0.88, 0.40, -0.26]]], tip: [0.14, 0.70, -0.27] },
      pinch: { from: [[[48, 46, 22], [30, 36, 20], [21, 31, 18], [15, 27, 16]], [-3, 2, 9, 17], [[-0.42, 0.7, -0.58], [-0.12, 0.8, -0.6], [0.02, 0.9, -0.42]]], touch: 0, free: 3 },
      check: { from: [[[62, 58, 30], [58, 60, 32], [60, 64, 34], [60, 62, 34]], [-3, 1, 4, 8], [[-0.42, 0.68, -0.6], [-0.05, 0.78, -0.62], [0.2, 0.9, -0.38]]], touch: 0, free: 3 },
    }, say = [];
    for (const [name, c] of Object.entries(cases)) {
      if (only && !only.split(",").includes(name)) continue; const p0 = flat(c.from), p = Float32Array.from(p0);
      const cost = (q) => {
        const j = T.jointsOf(q), t = [1, 2, 3, 4].map((i) => j[i]), end = add(t[3], unit(sub(t[3], t[2])), -0.075); let s = 0; const d = [16, 19, 22].map((i) => [q[i], q[i + 1], q[i + 2]]);
        for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) { const a = j[5 + f * 4 + i], b = i === 2 ? add(j[8 + f * 4], unit(sub(j[8 + f * 4], j[7 + f * 4])), -R[f][2]) : j[6 + f * 4 + i]; for (let k = 1; k < 3; k++) { if (c.touch === f && i === 2 && k === 2) continue; const w = (R[f][i] + R[4][k]) * 0.95 - near(t[k], k === 2 ? end : t[k + 1], a, b); if (w > 0) s += w * w * 90; } }
        for (const [a, b] of [[[-0.2, 0.3, -0.05], [-0.25, 0.95, -0.02]], [[0, 0.2, -0.05], [0, 0.95, -0.03]], [[0.1, 0.2, -0.05], [0.19, 0.9, -0.03]]]) { const w = 0.2 - near(t[2], end, a, b); if (w > 0) s += w * w * 90; }
        if (c.tip) s += len(sub(end, c.tip)) ** 2 * 6; else { const f = c.touch, e = add(j[8 + f * 4], unit(sub(j[8 + f * 4], j[7 + f * 4])), -R[f][2]), gap = len(sub(e, end)) - (R[f][2] + 0.08) * 0.93; s += gap * gap * 60; const a = unit(sub(j[8 + f * 4], j[7 + f * 4])), k = dot(a, d[2]); s += (k - 0.35) ** 2 * 0.25; }
        const bend = [Math.acos(Math.min(1, dot(d[0], d[1]))), Math.acos(Math.min(1, dot(d[1], d[2])))]; s += Math.max(0, bend[0] - 0.85) ** 2 * 3 + Math.max(0, bend[1] - 1.0) ** 2 * 3; const n1 = cross(d[0], d[1]), n2 = cross(d[1], d[2]); if (len(n1) > 0.1 && len(n2) > 0.1) s += (1 - dot(unit(n1), unit(n2))) * 0.10;
        for (let i = 0; i < 25; i++) s += (q[i] - p0[i]) ** 2 * (i < 12 ? 0.25 : i < 19 ? 0.05 : 0.05); const far = Math.acos(Math.min(1, dot(d[0], unit([-0.42, 0.72, -0.55])))); s += Math.max(0, far - 0.3) ** 2 * 4; return s;
      };
      let best = cost(p), step = 0.25; for (let n = 0; n < 24000; n++) { const q = Float32Array.from(p); const k = 16 + 3 * Math.floor(((rnd() + 1) / 2) * 2.999); for (let i = 0; i < 3; i++) q[k + i] += rnd() * step; const l = Math.hypot(q[k], q[k + 1], q[k + 2]); for (let i = 0; i < 3; i++) q[k + i] /= l; if (c.free) for (let i = 0; i < c.free; i++) q[i] += rnd() * step * 0.4; const e = cost(q); if (e < best) { best = e; p.set(q); } if (n % 2000 === 1999) step *= 0.7; }
      const r = (v) => Math.round(v / D); say.push(`P("${name}", [${[0, 1, 2, 3].map((f) => `[${[0, 1, 2].map((i) => r(p[f * 3 + i])).join(", ")}]`).join(", ")}], [${[12, 13, 14, 15].map((i) => r(p[i])).join(", ")}], [${[16, 19, 22].map((i) => `[${[0, 1, 2].map((k) => +p[i + k].toFixed(2)).join(", ")}]`).join(", ")}]);      // ${best.toFixed(4)}`);
    }
    // a stick in the fist, like the handle of the bat: way = where it points (to the side of the thumb), r = how thick. Also finds where in the hand it lies
    for (const [name, c] of Object.entries({ grip: { way: unit([-0.9, 0.42, -0.06]), r: 0.152, on: 0.014 } })) {
      if (only && !only.split(",").includes(name)) continue; const p = flat([[[58, 70, 40], [62, 74, 42], [66, 76, 42], [70, 74, 40]], [-3, 0, 3, 6], [[-0.4, 0.62, -0.68], [0.1, 0.72, -0.69], [0.45, 0.62, -0.64]]]), at = [0.05, 0.82, -0.32];
      const off = (a, b, A) => { let l = 9; for (let i = 0; i <= 4; i++) { const g = sub(add(a, sub(b, a), i / 4), A); l = Math.min(l, len(add(g, c.way, -dot(g, c.way)))); } return l; }, ends = (j, f, i) => [j[5 + f * 4 + i], i === 2 ? add(j[8 + f * 4], unit(sub(j[8 + f * 4], j[7 + f * 4])), -R[f][2]) : j[6 + f * 4 + i]];
      const cost = (q, A) => {
        const j = T.jointsOf(q), t = [1, 2, 3, 4].map((i) => j[i]), end = add(t[3], unit(sub(t[3], t[2])), -0.075), d = [16, 19, 22].map((i) => [q[i], q[i + 1], q[i + 2]]); let s = 0; const hug = (l, w, k) => { const e = l - w; s += e * e * (e < 0 ? 90 : k); };
        for (let f = 0; f < 4; f++) { for (let i = 0; i < 3; i++) hug(off(...ends(j, f, i), A), c.r + c.on + R[f][i], [1, 7, 9][i]); s += (q[f * 3 + 2] - 0.55 * q[f * 3 + 1]) ** 2 * 0.25 + (q[f * 3 + 1] - 1.35) ** 2 * 0.02; }
        for (const [a, b] of [[[-0.2, 0.3, -0.05], [-0.24, 0.86, -0.03]], [[0, 0.2, -0.05], [0, 0.88, -0.03]], [[0.1, 0.2, -0.05], [0.18, 0.82, -0.03]], [[0.14, 0.2, -0.06], [0.33, 0.72, -0.05]]]) hug(off(a, b, A), c.r + 0.135, 2.5);
        hug(off(t[1], t[2], A), c.r + c.on + R[4][1], 6); hug(off(t[2], end, A), c.r + c.on + R[4][2], 9); hug(off(t[0], t[1], A), c.r + c.on + R[4][0], 0.5);
        for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) { const [a, b] = ends(j, f, i); for (let k = 1; k < 3; k++) { const w = (R[f][i] + R[4][k]) * 1.02 + c.on - near(t[k], k === 2 ? end : t[k + 1], a, b); if (w > 0) s += w * w * 90; } }
        const bend = [Math.acos(Math.min(1, dot(d[0], d[1]))), Math.acos(Math.min(1, dot(d[1], d[2])))]; s += Math.max(0, bend[0] - 0.8) ** 2 * 3 + Math.max(0, bend[1] - 1.0) ** 2 * 3; const n1 = cross(d[0], d[1]), n2 = cross(d[1], d[2]); if (len(n1) > 0.1 && len(n2) > 0.1) s += (1 - dot(unit(n1), unit(n2))) * 0.12; const far = Math.acos(Math.min(1, dot(d[0], unit([-0.42, 0.72, -0.55])))); s += Math.max(0, far - 0.35) ** 2 * 4; for (let f = 0; f < 4; f++) s += (q[12 + f] - [-3, 0, 3, 6][f] * D) ** 2; return s;
      };
      let best = cost(p, at), step = 0.25; for (let n = 0; n < 60000; n++) { const q = Float32Array.from(p), A = at.slice(), w = (rnd() + 1) / 2; if (w < 0.6) { const i = Math.floor(((rnd() + 1) / 2) * 15.99); q[i] += rnd() * step * (i < 12 ? 1 : 0.3); if (rnd() > 0) q[Math.floor(((rnd() + 1) / 2) * 11.99)] += rnd() * step; } else if (w < 0.9) { const k = 16 + 3 * Math.floor(((rnd() + 1) / 2) * 2.999); for (let i = 0; i < 3; i++) q[k + i] += rnd() * step; const l = Math.hypot(q[k], q[k + 1], q[k + 2]); for (let i = 0; i < 3; i++) q[k + i] /= l; } else { A[1] += rnd() * step * 0.3; A[2] += rnd() * step * 0.3; } const e = cost(q, A); if (e < best) { best = e; p.set(q); for (let i = 0; i < 3; i++) at[i] = A[i]; } if (n % 4000 === 3999) step *= 0.75; }
      const r = (v) => Math.round(v / D); say.push(`P("${name}", [${[0, 1, 2, 3].map((f) => `[${[0, 1, 2].map((i) => r(p[f * 3 + i])).join(", ")}]`).join(", ")}], [${[12, 13, 14, 15].map((i) => r(p[i])).join(", ")}], [${[16, 19, 22].map((i) => `[${[0, 1, 2].map((k) => +p[i + k].toFixed(2)).join(", ")}]`).join(", ")}]);      // ${best.toFixed(4)}, the stick goes through ${at.map((v) => +v.toFixed(3))} towards ${c.way.map((v) => +v.toFixed(3))}`);
    } return say.join("\n");
  }, process.argv[2] || "")); await b.close(); srv.close();
})();

// Aam Todo: pull a mango off the branch and put it or throw it into the basket. The voice counts.
// Shaking the branch brings mangoes down too, and the basket can be carried under them.
import { stage, begin, end, room, draw, quad, glow, line, text, fingers, drop, pic, part as cut, openFingers } from "../engine/gl.js";
import { ptr, holding, grip, hit, near } from "../engine/pointer.js";
import { ui } from "../engine/ui.js";
import { quality } from "../engine/quality.js";
import { sheet } from "../engine/assets.js";
import { burst, moveParts, drawParts, clearParts, DUST } from "../engine/parts.js";
import * as sfx from "../engine/sfx.js";
import { loadVoice, say, hush } from "../engine/voice.js";
import { demoHand, loadDemo, dropDemo } from "../engine/demo.js";
import { buzz } from "../core.js";

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const FULL = 10, LAST = 50;                          // mangoes in a basket; the voice can count this far
let S = null, alive = false, U = 1, W = 0, H = 0, G = 2100, floor = 0, time = 0;
let main = null, back = null, bunches = [], spots = [], mangoes = [], leaves = [], bk = null;
let held = null, shake = null, target = null, count = 0, num = null, helped = false, calm = 0, ticks = 0, hush1 = 0, wonAt = -1;

/* ---------- the tree ---------- */
// middle of the branch in its picture, from the thick end to the tip
const MID = [[0, 0.62], [0.25, 0.53], [0.5, 0.51], [0.66, 0.6], [0.8, 0.67], [1, 0.95]];
const mid = (s) => { let i = 1; while (i < MID.length - 1 && s > MID[i][0]) i++; const [a, b] = MID[i - 1], [c, d] = MID[i]; return b + (d - b) * clamp((s - a) / (c - a), 0, 1); };
const branch = (x, y, len, dir) => ({ x, y, len, dir, h: (len * S.daal.h) / S.daal.w, bend: 0, vb: 0, sway: 0, vs: 0, pull: 0, push: 0, come: 1, ph: rand(0, 6) });
const at = (b, s, v = mid(s)) => [b.x + b.dir * (s * b.len - b.come * W * 1.25) + b.sway * s, b.y + (v - 0.5) * b.h + b.bend * s ** 1.6];
// bunches of leaves: place on the branch picture (along, down), size, picture, mirrored, turn, in front of the mangoes?
const LEAVES = [
  [0.05, 0.5, 158, 1, 1, 0.12, 0], [0.2, 0.45, 142, 3, -1, -0.08, 0], [0.313, 0.05, 150, 2, 1, 0.5, 0], [0.4, 0.45, 146, 1, -1, 0.1, 0], [0.55, 0.45, 150, 3, 1, 0, 0],
  [0.672, 0.23, 146, 1, 1, -0.55, 0], [0.8, 0.62, 146, 2, -1, 0.05, 0], [0.897, 0.56, 136, 3, 1, -0.5, 0], [0.99, 0.94, 128, 2, 1, -0.2, 0],
  [0.12, 0.6, 104, 2, -1, 0.1, 1], [0.436, 0.9, 100, 1, 1, -0.1, 1], [0.72, 0.93, 98, 3, -1, -0.12, 1], [0.985, 0.94, 104, 4, 1, 0.25, 1],
];
const FAR = [[0.12, 0.5, 150, 3, 1, 0.1], [0.313, 0.05, 140, 1, 1, 0.4], [0.5, 0.5, 144, 2, -1, 0], [0.7, 0.3, 140, 3, 1, 0.2], [0.98, 0.94, 130, 1, -1, -0.1]];
const NEAR = [[0.02, 0.055, 300, 1, 1], [1.0, 0.075, 330, 2, -1]];       // out of focus, close to the camera
const PIVOT = { 1: 0.656, 2: 0.633, 3: 0.522, 4: 0.617 };
const SPOTS = [[0.19, 150], [0.33, 60], [0.47, 164], [0.6, 62], [0.73, 152], [0.86, 56]];

function layout() {
  W = stage.W; H = stage.H; U = Math.min(W / 412, H / 760); G = 2100 * U; floor = H - Math.max(18, H * 0.028);
  const come = main ? 0 : 1; const old = main;
  main = branch(-0.1 * W, H * 0.172, W * 1.16, 1); back = branch(1.08 * W, H * 0.1, W * 0.86, -1); main.come = back.come = come; if (old) { main.bend = old.bend; }
  const bunch = (b, [s, v, size, n, flip, rot, front = 0]) => ({ b, s, v, w: size * U, r: S["patte" + n], pv: PIVOT[n], flip, rot, front, th: 0, om: 0, ph: rand(0, 6) });
  bunches = [...FAR.map((l) => bunch(back, l)), ...LEAVES.map((l) => bunch(main, l))];
  spots = SPOTS.map(([s, L]) => ({ b: main, s, L: L * U, m: null, wait: 0 }));
  mangoes = mangoes.filter((m) => m.state === "in"); for (const p of spots) grow(p, 1);
  const bw = Math.min(214 * U, W * 0.56), bh = (bw * S.tokri_front.h) / S.tokri_front.w, items = bk ? bk.items : [];
  bk = { x: W / 2, y: 0, vx: 0, vy: 0, w: bw, h: bh, half: bw * 0.46, rest: floor - bh * 0.778, items, sq: 0, vsq: 0, tilt: 0, held: false, mode: "stay", t: 0, dx: 0 }; bk.y = bk.rest;
  held = shake = target = null;
}
function grow(p, size = 0) {
  const w = 76 * U; p.m = { spot: p, state: "tree", w, h: (w * S.aam1.h) / S.aam1.w, kind: Math.random() < 0.6 ? 1 : 2, grow: size, ripe: size, ripeT: rand(2.5, 5), th: 0, om: size ? rand(0.5, 1.1) : 0, r: p.L, vr: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, ph: rand(0, 6), k: 1, age: 0 }; mangoes.push(p.m);
}
/** Leaves near x, y get a push. */
function stir(x, y, v, far = 150) { for (const l of bunches) { const [px, py] = at(l.b, l.s, l.v), d = Math.hypot(px - x, py + l.w * 0.4 - y); if (d < far * U) l.om += rand(-1, 1) * v * (1 - d / (far * U)) * 5; } }
function shed(x, y, n) { n = Math.round(n * Math.min(1, 0.4 + quality.parts * 0.6)); while (n-- > 0 && leaves.length < 22) leaves.push({ x: x + rand(-50, 50) * U, y: y + rand(-20, 30) * U, vx: rand(-60, 60) * U, vy: rand(-40, 40) * U, rot: rand(0, 6), vr: rand(-2, 2), ph: rand(0, 6), w: rand(24, 40) * U }); }

function moveTree(dt) {
  for (const b of [main, back]) {
    if (b.come > 0.001) { b.come *= Math.exp(-dt * 5.5); if (b.come < 0.001) b.come = 0; }
    let load = 2.6 * Math.sin(time * 0.8 + b.ph) + b.pull; if (b === main) for (const p of spots) if (p.m) load += 2.4 * U * p.s * p.m.grow;
    b.vb += ((load - b.bend) * 150 - b.vb * 6.2) * dt; b.bend += b.vb * dt; b.vs += ((b.push - b.sway) * 150 - b.vs * 6.2) * dt; b.sway += b.vs * dt; b.pull = b.push = 0;
  }
  for (const l of bunches) { l.om += (-(l.th - 0.035 * Math.sin(time * 1.25 + l.ph)) * 26 - l.om * 2.7 - l.b.vb * 0.0016 * l.flip) * dt; l.th += l.om * dt; }
  if (ptr.on && !held) {                             // the hand brushes through
    const v = Math.hypot(ptr.cvx, ptr.cvy); hush1 -= dt;
    if (v > 160 * U) for (const l of bunches) { const [px, py] = at(l.b, l.s, l.v), d = Math.hypot(px - ptr.cx, py + l.w * 0.4 - ptr.cy), far = l.w * 0.45 + ptr.size * 0.6; if (d < far) { l.om += clamp(-ptr.cvx * 0.006, -7, 7) * dt * 6 * (1 - d / far); if (hush1 < 0 && v > 420 * U) { hush1 = 0.2; sfx.rustle(clamp(v / (2200 * U), 0.15, 0.8)); } } }
  }
}

/* ---------- mangoes ---------- */
const SNAP = 58;                                     // the stem gives way after this much stretching, px on a normal phone
function free(m, vx, vy) { if (m.spot) { m.spot.m = null; m.spot.wait = rand(2.2, 4.5); m.spot = null; } m.state = "free"; m.vx = vx; m.vy = vy; m.age = 0; }
function pluck(m) {                                  // the stem breaks
  const [ax, ay] = at(m.spot.b, m.spot.s); m.spot.m = null; m.spot.wait = rand(2.2, 4.5); m.spot = null; m.state = "held"; sfx.snap(); sfx.rustle(0.9); buzz(18); stir(ax, ay, 2.6, 260); shed(ax, ay, 4); burst(ax, ay + 6, 7, 170 * U, [0xcfe27a, 0x8fb84a], { life: 0.4, size: 2.2 * U, kind: DUST }); helped = true; try { localStorage.setItem("shahzad.knows.take", "1"); } catch {}
}
function reach(x, y, extra) { let best = null, bd = 1e9; for (const m of mangoes) { if (m.state === "in" || m.state === "held" || m.grow < 0.7 || m.state === "gone") continue; const d = Math.hypot(m.x - x, m.y - y); if (d < m.h * 0.5 + extra && d < bd) { best = m; bd = d; } } return best; }
const G2 = [0, 0];
function take(m) { held = m; grip(m.h, G2); m.ox = m.x - G2[0]; m.oy = m.y - G2[1]; ticks = 0; calm = 0; if (m.state === "free") { m.state = "held"; sfx.pop(0.75); } else sfx.rustle(0.3); buzz(10); }
/** The hand opened: a mango that is still on its stem swings back, a loose one flies. */
function letGo() {
  const m = held; held = null; if (!m) return; calm = 0;
  if (m.spot) { const [ax, ay] = at(m.spot.b, m.spot.s); m.r = Math.hypot(m.x - ax, m.y - ay) - m.h / 2; m.vr = m.om = 0; sfx.rustle(0.4); return; }
  let vx = ptr.fx, vy = ptr.fy; const v = Math.hypot(vx, vy), top = 2300 * U; if (v > top) { vx *= top / v; vy *= top / v; }
  if (v < 260 * U) { vx *= 0.4; vy = Math.max(0, vy) * 0.4; } else if (v > 700 * U) sfx.swish(0.7);
  m.vrot = clamp(vx * 0.006, -9, 9); free(m, vx, vy);
  if (bk.mode === "stay" && m.y < bk.y) {            // a good throw is helped the last bit of the way
    const t = (Math.sqrt(vy * vy + 2 * G * (bk.y - m.y)) - vy) / G, off = m.x + vx * t - bk.x;
    if (Math.abs(off) < bk.half * (v < 260 * U ? 1.12 : 2.5) && t > 0) m.vx += (clamp(off, -bk.half * 0.3, bk.half * 0.3) - off) / t;
  }
}
// where the ten lie in the basket: across, down (parts of its width), turn
const PLACE = [[-0.2, 0.15, 1.25], [0.19, 0.16, -1.15], [0.0, 0.11, 1.8], [-0.29, 0.05, 0.7], [0.29, 0.05, -0.8], [-0.1, 0.0, -1.5], [0.13, -0.01, 1.2], [-0.21, -0.09, -1.0], [0.21, -0.1, 0.9], [0.01, -0.15, 1.65]];
function into(m) {
  m.state = "in"; const i = bk.items.length; m.bx = m.x - bk.x; m.by = m.y - bk.y; m.at = PLACE[Math.min(i, FULL - 1)]; m.at0 = m.at[2] + rand(-0.15, 0.15); m.rot = ((m.rot + 3.1416) % 6.2832 + 6.2832) % 6.2832 - 3.1416; bk.items.push(m); m.vy = Math.min(m.vy, 900 * U); bk.vsq += 5.5; calm = 0;
  if (++count > LAST) count = 1; num = { n: count, t: 0 }; sfx.thud(0.55); sfx.creak(0.5, 1.4); buzz(12); say("n" + count, 0.1); burst(m.x, bk.y - 4, 9, 260 * U, [0xffe08a, 0xffffff], { life: 0.45, size: 2.4 * U, up: 120 * U });
  if (bk.items.length >= FULL) { bk.mode = "full"; bk.t = 0; bk.held = false; }
}
function moveMangoes(dt) {
  for (let i = mangoes.length - 1; i >= 0; i--) {
    const m = mangoes[i]; m.age += dt;
    if (m.grow < 1) m.grow = Math.min(1, m.grow + dt / 1.3); else if (m.ripe < 1 && m.state === "tree") m.ripe = Math.min(1, m.ripe + dt / m.ripeT);
    if (m === held) {
      const f = Math.exp(-dt * 11), px = m.x; m.ox *= f; m.oy *= f; grip(m.h, G2); m.x = G2[0] + m.ox; m.y = G2[1] + m.oy;
      if (m.spot) {
        const p = m.spot, [ax, ay] = at(p.b, p.s), dx = m.x - ax, dy = m.y - ay, d = Math.hypot(dx, dy), pull = clamp((d - m.h / 2 - p.L) / (SNAP * U), 0, 1);
        if (d > p.L * 0.5) m.th = Math.atan2(dx, dy); m.r = d - m.h / 2; m.rot += (-m.th - m.rot) * Math.min(1, dt * 14); m.pull = pull;
        p.b.pull += pull * 56 * U * clamp(dy / d, -1, 1); p.b.push += pull * 30 * U * (dx / d);
        if (pull > 0.3 * (ticks + 1) && ticks < 2) { ticks++; sfx.creak(0.35 + ticks * 0.2, 0.9 + ticks * 0.25); stir(ax, ay, 0.6, 200); }
        if (pull >= 1) pluck(m);
      } else m.rot += (clamp((m.x - px) / Math.max(dt, 0.001) * -0.0006, -0.55, 0.55) - m.rot) * Math.min(1, dt * 8);
      continue;
    }
    if (m.state === "tree") {
      const p = m.spot, [ax, ay] = at(p.b, p.s), L = p.L + m.h / 2;
      m.om += (-(1500 / (L / U + 40)) * Math.sin(m.th) - 0.75 * m.om + 0.22 * Math.sin(time * 1.1 + m.ph)) * dt; m.th += m.om * dt; m.vr += ((p.L * (0.35 + 0.65 * m.grow) - m.r) * 210 - m.vr * 8) * dt; m.r += m.vr * dt;
      const d = m.r + (m.h / 2) * m.grow; m.x = ax + Math.sin(m.th) * d; m.y = ay + Math.cos(m.th) * d; m.rot = -m.th;
      if (ptr.slap > 1250 * U && !ptr.grab && m.grow > 0.8 && hit(m.x, m.y, m.w * 0.4)) { m.om += clamp((ptr.svx * Math.cos(m.th) - ptr.svy * Math.sin(m.th)) / d, -9, 9) * Math.min(1, dt * 14); if (ptr.slap > 2000 * U && m.ripe > 0.7) { sfx.snap(); shed(ax, ay, 3); stir(ax, ay, 2, 200); free(m, ptr.svx * 0.45, ptr.svy * 0.35); m.vrot = rand(-5, 5); } }
      continue;
    }
    if (m.state === "in") {
      const [sx, sy, r] = [m.at[0] * bk.w, m.at[1] * bk.w, m.at0]; m.vx += ((sx - m.bx) * 190 - m.vx * 15) * dt; m.vy += ((sy - m.by) * 190 - m.vy * 15) * dt; m.bx += m.vx * dt; m.by += m.vy * dt; m.rot += (r - m.rot) * Math.min(1, dt * 9); m.k += (0.76 - m.k) * Math.min(1, dt * 9); m.x = bk.x + m.bx; m.y = bk.y + m.by; continue;
    }
    /* loose: flying, bouncing, rolling */
    const R = m.w * 0.47, y0 = m.y; m.vy += G * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vrot * dt;
    if (m.state !== "gone") { if (m.x < R && m.vx < 0) { m.x = R; m.vx *= -0.5; m.vrot *= -0.6; if (m.vx > 90 * U) sfx.knock(0.35, 0.6); } else if (m.x > W - R && m.vx > 0) { m.x = W - R; m.vx *= -0.5; m.vrot *= -0.6; if (m.vx < -90 * U) sfx.knock(0.35, 0.6); } }
    else if (m.x < -m.h || m.x > W + m.h) { mangoes.splice(i, 1); continue; }
    if (bk.mode === "stay" && m.state === "free") {
      const dx = m.x - bk.x, rim = bk.y;
      if (m.vy > 0 && y0 <= rim + 6 * U && m.y > rim - 6 * U && Math.abs(dx) < bk.half * 0.92) { into(m); continue; }
      for (const s of [-1, 1]) { const ex = m.x - (bk.x + s * bk.half), ey = m.y - rim, d = Math.hypot(ex, ey), r = R + 5 * U; if (d < r && d > 0.1) { const nx = ex / d, ny = ey / d, vn = m.vx * nx + m.vy * ny; m.x += nx * (r - d); m.y += ny * (r - d); if (vn < 0) { m.vx -= 1.45 * vn * nx; m.vy -= 1.45 * vn * ny; m.vrot = rand(-4, 4); bk.vsq += Math.min(3, -vn * 0.004); if (vn < -160 * U) { sfx.creak(0.6, 1.2); sfx.thud(0.3); } } } }
      if (m.y > rim + 8 * U && Math.abs(dx) < bk.half * 0.86 + R) { const s = dx < 0 ? -1 : 1; m.x = bk.x + s * (bk.half * 0.86 + R); if (m.vx * s < 0) m.vx *= -0.3; }
    }
    const low = floor - R * 0.86;
    if (m.y > low) { if (m.vy > 130 * U) { sfx.thud(clamp(m.vy / (1500 * U), 0.12, 0.8)); if (m.vy > 700 * U) burst(m.x, floor, 6, 120 * U, 0xb9a78a, { life: 0.4, size: 4 * U, kind: DUST, spread: 3, dir: -1.57, g: 60 }); } m.y = low; m.vy *= m.vy > 130 * U ? -0.36 : 0; m.vx *= Math.exp(-dt * (m.state === "gone" ? 0.2 : 2.6)); m.vrot = m.vx / R; }
    if (ptr.slap > 800 * U && !ptr.grab && m.state === "free" && m.age > 0.25 && hit(m.x, m.y, R)) { const k = Math.min(1, dt * 22); m.vx += (ptr.svx * 0.8 - m.vx) * k; m.vy += (ptr.svy * 0.8 - m.vy) * k; }
  }
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {     // hanging ones push each other apart
    const a = spots[i].m, b = spots[j].m;                  // a hangs left of b
    if (!a || !b || a.grow < 0.8 || b.grow < 0.8) continue; const dx = b.x - a.x, dy = b.y - a.y, q = 1 - Math.hypot(dx / a.w, dy / a.h) / 0.97;
    if (q > 0) { const p = q * 70 * dt; if (a !== held) a.om -= p; if (b !== held) b.om += p; }
  }
  const down = mangoes.filter((m) => m.state === "free" && m.y > floor - m.h);
  for (let i = 0; i < down.length; i++) for (let j = i + 1; j < down.length; j++) { const a = down[i], b = down[j], dx = b.x - a.x, min = a.w * 0.9; if (Math.abs(dx) < min) { const p = (min - Math.abs(dx)) * 0.5 * Math.min(1, dt * 12) * (dx < 0 ? -1 : 1); a.x -= p; b.x += p; } }
  if (down.length > 6) { const m = down[0]; m.state = "gone"; m.vx = (m.x < W / 2 ? -1 : 1) * 260 * U; }
  for (const p of spots) if (!p.m && !p.b.come) { p.wait -= dt; if (p.wait <= 0) grow(p); }
}

/* ---------- the basket ---------- */
function moveBasket(dt) {
  bk.vsq += (-bk.sq * 420 - bk.vsq * 13) * dt; bk.sq += bk.vsq * dt; bk.sq = clamp(bk.sq, -0.12, 0.16); bk.t += dt; const px = bk.x;
  if (bk.mode === "stay") {
    if (bk.held) { const f = Math.exp(-dt * 11); bk.ox *= f; bk.oy *= f; bk.x = clamp(ptr.gx + bk.ox, bk.w * 0.3, W - bk.w * 0.3); bk.y = Math.min(bk.rest, ptr.gy + bk.oy + bk.h * 0.12); bk.vy = 0; }
    else if (bk.y < bk.rest) { bk.vy += G * dt; bk.y += bk.vy * dt; if (bk.y >= bk.rest) { bk.y = bk.rest; bk.vsq += clamp(bk.vy * 0.008, 0, 9); if (bk.vy > 200 * U) { sfx.thud(0.7); sfx.creak(0.6, 1); buzz(15); } bk.vy = 0; } }
    else bk.x += (clamp(bk.x, bk.w * 0.52, W - bk.w * 0.52) - bk.x) * Math.min(1, dt * 6);
  } else if (bk.mode === "full") {
    if (bk.t > 0.55 && wonAt < 0) { wonAt = time; bk.vy = -760 * U; party(); }
    if (wonAt >= 0) { bk.vy += G * dt; bk.y += bk.vy * dt; if (bk.y >= bk.rest) { bk.y = bk.rest; if (bk.vy > 200 * U) { bk.vsq += 8; sfx.thud(0.8); sfx.creak(0.7, 1); bk.vy = bk.vy > 560 * U ? -bk.vy * 0.45 : 0; } else bk.vy = 0; } if (time - wonAt > 1.7) { bk.mode = "out"; bk.t = 0; bk.vx = 0; sfx.swish(0.5); } }
  } else if (bk.mode === "out") { bk.vx += 2600 * U * dt; bk.x += bk.vx * dt; if (bk.x > W + bk.w) { bk.mode = "come"; bk.t = 0; bk.x = -bk.w; bk.y = bk.rest; wonAt = -1; mangoes = mangoes.filter((m) => m.state !== "in"); bk.items = []; } }
  else { const e = bk.t / 0.7; bk.x = -bk.w + (W / 2 + bk.w) * (1 - Math.exp(-e * 5) * Math.cos(e * 5)); if (e > 1.6) { bk.x = W / 2; bk.mode = "stay"; bk.vx = 0; } }
  bk.tilt += (clamp((bk.x - px) / Math.max(dt, 0.001) * 0.00022, -0.16, 0.16) - bk.tilt) * Math.min(1, dt * 9);
}
function party() {
  sfx.hitBig(); buzz(40); const x = bk.x, y = bk.y; say("wah" + (1 + ((Math.random() * 5) | 0)), 0.5); num = null;
  burst(x, y, 46, 900 * U, [0xfff0b0, 0xffc04a, 0xffffff], { life: 0.85, size: 3 * U, spread: 2.4, dir: -1.57, g: 900 * U, drag: 1.5 });
  for (let i = Math.round(16 * Math.min(1.4, 0.5 + quality.parts * 0.5)); i > 0; i--) { const a = -1.57 + rand(-1, 1), v = rand(500, 1150) * U; leaves.push({ x: x + rand(-40, 40) * U, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, 6), vr: rand(-6, 6), ph: rand(0, 6), w: rand(26, 46) * U }); }
  stir(W / 2, main.y, 2, 500); shed(W / 2, main.y + 60 * U, 8);
}

/* ---------- the hand ---------- */
function play(dt) {
  calm += dt; target = null;
  if (ptr.up || !ptr.on) { letGo(); if (bk.held) { bk.held = false; bk.vy = 0; } shake = null; }
  if (!ptr.on || ui.busy) return;
  const extra = 18 * near() * U;
  if (!held && !bk.held && !shake) {
    target = reach(ptr.gx, ptr.gy, ptr.grab && !ptr.down ? -14 * U : extra);
    if (ptr.grab && target) { take(target); target = null; }
    else if (ptr.down) {
      if (bk.mode === "stay" && Math.abs(ptr.gx - bk.x) < bk.w * 0.56 && ptr.gy > bk.y - 34 * U && ptr.gy < bk.y + bk.h) { bk.held = true; bk.ox = bk.x - ptr.gx; bk.oy = bk.y - ptr.gy; sfx.creak(0.6, 1.1); buzz(10); calm = 0; }
      else if (ptr.gy < main.y + 105 * U) { shake = { x: ptr.gx, y: ptr.gy, path: 0, next: 200 * U }; sfx.rustle(0.6); buzz(10); }
    }
  }
  if (shake) {
    main.pull += clamp(ptr.gy - shake.y, -70 * U, 120 * U) * 0.62; main.push += clamp(ptr.gx - shake.x, -90 * U, 90 * U) * 0.45; const v = Math.hypot(ptr.vx, ptr.vy); shake.path += v * dt; calm = 0;
    if (shake.path > shake.next) { shake.next += 210 * U; const [x, y] = at(main, rand(0.2, 0.9)); sfx.rustle(1); stir(x, y, 2.4, 400); shed(x, y, 3); const on = spots.filter((p) => p.m && p.m.grow >= 1 && p.m.ripe > 0.5 && p.m !== held); if (on.length) { const m = on[(Math.random() * on.length) | 0].m; sfx.snap(); free(m, main.vs * 0.25 + rand(-50, 50) * U, 40 * U); m.vrot = rand(-2, 2); } }
  }
}

/* ---------- drawing ---------- */
const lights = [];
function drawBranch(b, tint) {
  const r = S.daal, n = 9, off = b.come * W * 1.25;
  for (let i = 0; i < n; i++) { const s0 = i / n, s1 = (i + 1) / n, X = (s) => b.x + b.dir * (s * b.len - off) + b.sway * s, Y = (s) => b.y - b.h / 2 + b.bend * s ** 1.6, y0 = Y(s0), y1 = Y(s1); quad(r, X(s0), y0, X(s1), y1, X(s0), y0 + b.h, X(s1), y1 + b.h, 1, tint, 0, r.u0 + (r.u1 - r.u0) * s0, r.v0, r.u0 + (r.u1 - r.u0) * s1, r.v1); }
}
function drawBunch(l, tint) { const [x, y] = at(l.b, l.s, l.v), h = (l.w * l.r.h) / l.r.w, a = l.rot + l.th, c = Math.cos(a), s = Math.sin(a), dx = (0.5 - l.pv) * l.w * l.flip, dy = h / 2 - 5 * U; draw(l.r, x + dx * c - dy * s, y + dx * s + dy * c, l.w * l.flip, h, a, 1, tint); }
function drawMango(m, k = 1) { const w = m.w * m.k * m.grow * k, h = m.h * m.k * m.grow * k; draw(S["aam" + m.kind], m.x, m.y, w, h, m.rot); if (m.ripe < 1) draw(S.aam3, m.x, m.y, w, h, m.rot, 1 - m.ripe); }
function drawStem(m) {
  const p = m.spot, [ax, ay] = at(p.b, p.s), hh = (m.h / 2) * m.grow * 0.95, tx = m.x + Math.sin(m.rot) * hh, ty = m.y - Math.cos(m.rot) * hh, d = Math.hypot(tx - ax, ty - ay), slack = Math.max(0, p.L - d) * 0.5, thin = m === held ? 1 - 0.45 * (m.pull || 0) : 1;
  const cx = (ax + tx) / 2 + slack * 0.7 + 3 * U, cy = (ay + ty) / 2 + slack * 0.4; let x0 = ax, y0 = ay;
  for (let i = 1; i <= 5; i++) { const t = i / 5, q = 1 - t, x = q * q * ax + 2 * q * t * cx + t * t * tx, y = q * q * ay + 2 * q * t * cy + t * t * ty; line(x0, y0, x + (x - x0) * 0.08, y + (y - y0) * 0.08, 4.4 * U * thin, 1, 0xf2f0c0, 0, S.stem); x0 = x; y0 = y; }
}
const shadow = (x, y, w, h, a) => draw(S.soft, x, y, w, h, 0, a, 0);
export function frame(now, dt) {
  dt = Math.min(dt, 0.05); time += dt; if (!S || !main) { begin(now); end(); return; }
  play(dt); moveTree(dt); moveBasket(dt); moveMangoes(dt); moveParts(dt);
  for (let i = leaves.length - 1; i >= 0; i--) { const l = leaves[i]; l.ph += dt * 2.6; l.vy += ((78 + 40 * Math.abs(Math.sin(l.ph))) * U - l.vy) * dt * 2.2; l.vx += (Math.cos(l.ph) * 95 * U - l.vx) * dt * 2.4; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += (l.vr + Math.cos(l.ph) * 1.4) * dt; if (l.y > floor + 30) leaves.splice(i, 1); }

  lights.length = 0; lights.push([W * 0.78, H * 0.02, H * 0.42, 0xffd98a, 0.62]); if (held) lights.push([held.x, held.y, 150 * U, 0xffc46a, 0.3]);
  begin(now); room(0.36, lights);
  if (quality.level > 0) for (let i = 0; i < 4; i++) { const a = 0.075 + 0.035 * Math.sin(time * 0.5 + i * 1.9); draw(pic.dot, W * (0.98 - i * 0.24), H * (0.3 + i * 0.04), (90 + i * 26) * U, H * 1.25, 0.42 + i * 0.05, a, 0xffdf9c, 1); }
  drawBranch(back, 0x8b9088); for (const l of bunches) if (l.b === back) drawBunch(l, 0x8ea08a);
  for (const l of bunches) if (l.b === main && !l.front) drawBunch(l, 0xd2dccb);
  drawBranch(main, 0xffffff);
  for (const m of mangoes) if (m.state === "tree" && m !== held) { shadow(m.x + 9 * U, m.y + 10 * U, m.w * 1.35 * m.grow, m.h * 1.2 * m.grow, 0.3); }
  for (const m of mangoes) if (m.state === "tree") drawStem(m);
  for (const m of mangoes) if (m.state === "tree" && m !== held) { if (m === target) draw(S.soft, m.x, m.y, m.w * 2.3, m.h * 1.9, 0, 0.55, 0xffe9a8, 1); drawMango(m, m === target ? 1.05 : 1); }
  for (const l of bunches) if (l.front) drawBunch(l, 0xffffff);
  for (const [x, y, w, r, f] of NEAR) { const s = S["dhundh" + r], k = w * U; draw(s, x * W - main.come * W * 0.6 * f, y * H + main.bend * 0.35, k * f, (k * s.h) / s.w, 0.05 * Math.sin(time * 0.7 + x * 9) + f * 0.35, 1); }

  const over = (m) => m.state === "free" && m.vy > 0 && m.y > bk.y - m.h * 1.2 && m.y < bk.y + 20 * U && Math.abs(m.x - bk.x) < bk.half * 0.86;
  const bw = bk.w * (1 + bk.sq * 0.55), bh = bk.h * (1 - bk.sq), by = bk.y + bk.h * 0.778 - bh / 2 + (bk.sq < 0 ? 0 : 0), up = clamp(1 - (bk.rest - bk.y) / (260 * U), 0.25, 1);
  shadow(bk.x, floor - 1 * U, bk.w * 1.25 * (1.25 - up * 0.25), 44 * U, 0.75 * up);
  for (const m of mangoes) if (m.state === "free" || m.state === "gone") { const q = clamp(1 - (floor - m.y) / (320 * U), 0, 1); shadow(m.x, floor - 2 * U, m.w * 1.5, 24 * U, 0.6 * q); }
  draw(S.tokri_back, bk.x, by, bw, bh, bk.tilt); for (const m of bk.items) drawMango(m); for (const m of mangoes) if (over(m)) drawMango(m); draw(S.tokri_front, bk.x, by, bw, bh, bk.tilt);
  for (const m of mangoes) if ((m.state === "free" && !over(m)) || m.state === "gone") { if (m === target) draw(S.soft, m.x, m.y, m.w * 2.3, m.h * 1.9, 0, 0.55, 0xffe9a8, 1); drawMango(m); }
  for (const l of leaves) draw(S.ekpatta, l.x, l.y, l.w, (l.w * S.ekpatta.h) / S.ekpatta.w * (0.35 + 0.9 * Math.abs(Math.sin(l.ph * 0.9))), l.rot, 1, 0xffffff);
  if (held) { shadow(held.x + 6 * U, held.y + 12 * U, held.w * 1.4, held.h * 1.25, 0.35); if (held.spot) drawStem(held); drawMango(held, 1.04); }
  drawParts();
  if (held) fingers(holding(), [held.x, held.y, held.h * 0.56]); else if (bk.held || shake) fingers(holding());
  if (!held && !shake && !bk.held && ptr.on && !ptr.grab) { glow(ptr.gx, ptr.gy, 17 * U, 0xffe9a8, 0.55); }
  if (num) { num.t += dt; const t = num.t, k = t > 0.45 ? 1 : 1 - Math.exp(-t * 11) * Math.cos(t * 17), a = clamp((1.25 - t) * 4, 0, 1), r = text(String(num.n), 132, { fill: "#fffaf0", shadow: "rgba(60,20,0,.85)" }), y = bk.y - 104 * U - Math.max(0, t - 0.95) * 90 * U; if (a <= 0) num = null; else { glow(bk.x, y, 120 * U * k, 0xff9a1c, 0.5 * a); draw(r, bk.x, y, r.w * U * k, r.h * U * k, 0, a); } }
  if (!helped && calm > 2.4 && !main.come) teach();
  end();
}
/** Until the first mango is picked: a hand comes, takes one, pulls it off and puts it into the basket. */
function teach() {
  const p = spots.find((s) => s.m && s.m.grow >= 1 && s.L > 100 * U) || spots.find((s) => s.m); if (!p) return;
  const t = (calm - 2.4) % 4.6, m = p.m, k1 = ease(t / 0.9), k2 = ease((t - 1.25) / 0.5), k3 = ease((t - 1.75) / 0.95), a = clamp(t * 3, 0, 1) * clamp((3.6 - t) * 3, 0, 1); if (a <= 0) return;
  const x0 = W * 0.86, y0 = H * 0.86, lift = (1 - k3) * 0 + Math.sin(k3 * 3.14) * -26 * U; let x = x0 + (m.x - x0) * k1, y = y0 + (m.y - y0) * k1; y += k2 * 62 * U; x += (bk.x - x) * k3; y += (bk.y - 46 * U - y) * k3 + lift;
  const closed = t > 1.05 && t < 3.0, drop1 = clamp((t - 3.0) / 0.28, 0, 1);
  if (t > 1.05) draw(S["aam" + m.kind], t > 3 ? bk.x : x, y + drop1 * drop1 * 90 * U, m.w, m.h, 0, a * 0.85 * (1 - drop1));
  demoHand(x, y, closed, a);
}

/* ---------- screen ---------- */
export async function open() {
  alive = true; time = calm = 0; count = 0; mangoes = []; leaves = []; bk = main = null; num = null; wonAt = -1; clearParts(); helped = false; try { helped = localStorage.getItem("shahzad.knows.take") === "1"; } catch {}
  loadVoice("gino"); loadVoice("wah"); if (!helped) loadDemo();
  openFingers(); const s = await sheet("khel/aam"); if (!alive) { drop(s.all); return; }
  S = s; S.stem = cut(S.all, S.at.daal[0] + 90, S.at.daal[1] + 128, 70, 14); layout(); sfx.rustle(1);
}
export function close() { alive = false; hush(); clearParts(); if (S) { drop(S.all); S = null; } dropDemo(); mangoes = []; bunches = []; spots = []; leaves = []; main = back = bk = held = shake = target = num = null; }
export function resize() { if (S) layout(); }
export const look = { dim: 0 };
export const debug = () => ({ count, held: held ? (held.spot ? "stem" : "loose") : "", basket: bk && [bk.x, bk.y, bk.half, bk.items.length, bk.mode, bk.held], tree: mangoes.filter((m) => m.state === "tree").map((m) => [Math.round(m.x), Math.round(m.y), +m.grow.toFixed(2)]), loose: mangoes.filter((m) => m.state === "free").map((m) => [Math.round(m.x), Math.round(m.y)]), shake: !!shake, come: main && main.come });
export const test = { fill(n) { for (let i = 0; i < n && bk.items.length < FULL; i++) { const p = spots.find((q) => q.m && q.m.grow >= 1); if (!p) { grow(spots.find((q) => !q.m) || spots[0], 1); i--; continue; } const m = p.m; free(m, 0, 0); m.x = bk.x; m.y = bk.y; m.vy = 200; into(m); } } };

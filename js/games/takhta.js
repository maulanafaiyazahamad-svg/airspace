// The carrom board: where the pieces lie, how they slide and knock, where a shot will go, and how the robot finds its shots.
// Everything in cm from the middle of the board, x to the right, y away from the player. Nothing is drawn in here.
export const HALF = 37, COIN = 1.9, STRIKER = 2.5, POCKET = 3.3, CORNER = 33.9, LINE = 25.2, SIDE = 22.4, FRAME = 4.7;
export const GOTI = 0, BLACK = 1, WHITE = 2, QUEEN = 3, WORTH = [0, 1, 2, 5];
const DRAG = 95, AIR = 0.28, WALL = 0.76, BOUNCE = 0.94, HEAVY = 1 / 15, LIGHT = 1 / 5.4, hyp = Math.hypot, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** One piece. k: 0 the striker, 1 black, 2 white, 3 the queen. */
export const piece = (k, x, y) => ({ k, x, y, vx: 0, vy: 0, r: k ? COIN : STRIKER, w: k ? LIGHT : HEAVY, on: true, hole: 0 });
/** The nineteen pieces as every game begins: the queen in the middle, around her in turns, the white ones as a Y. Or only thirteen or seven of them. */
export function rack(n = 19) {
  const L = [piece(QUEEN, 0, 0)], put = (k, r, deg) => { const a = (deg * PI) / 180, j = () => (Math.random() - 0.5) * 0.05; L.push(piece(k, r * Math.cos(a) + j(), r * Math.sin(a) + j())); }, d = 2 * COIN * 1.016;
  for (let i = 0; i < 6; i++) put(i % 2 ? BLACK : WHITE, d, 90 + 60 * i); if (n === 13) for (let i = 0; i < 6; i++) put(i % 2 ? WHITE : BLACK, d * Math.sqrt(3), 120 + 60 * i); if (n === 19) for (let i = 0; i < 6; i++) { put(WHITE, d * 2, 90 + 60 * i); put(BLACK, d * Math.sqrt(3), 120 + 60 * i); } return L;
}
export const still = (L) => { for (const b of L) if (b.on && (b.vx || b.vy)) return false; return true; };
/** Moves everything by h seconds (h at most 1/400). ear(what, how hard, piece, other or place) hears "tak", "wall" and "hole". */
export function step(L, h, ear) {
  for (const b of L) {
    if (!b.on || (!b.vx && !b.vy)) continue; const v = hyp(b.vx, b.vy), s = v - (DRAG + AIR * v) * h; if (s <= 0) { b.vx = b.vy = 0; continue; } const q = s / v; b.vx *= q; b.vy *= q; b.x += b.vx * h; b.y += b.vy * h;
    const cx = Math.abs(b.x) - CORNER, cy = Math.abs(b.y) - CORNER;
    if (cx > -POCKET && cy > -POCKET) {                                              // over a pocket: a slow piece tips over its edge
      const d = hyp(cx, cy); if (d < POCKET * 0.84 && (v < 420 || d < POCKET * 0.5)) { b.on = false; b.hole = (b.x > 0 ? 1 : 0) + (b.y > 0 ? 2 : 0) + 1; ear?.("hole", v, b, b.hole - 1); continue; }
      if (d < POCKET && v < 160) { b.vx -= Math.sign(b.x) * (cx / d) * 420 * h; b.vy -= Math.sign(b.y) * (cy / d) * 420 * h; }
    }
    const m = HALF - b.r; if (b.x > m || b.x < -m) { const n = Math.sign(b.x); b.x = n * m; if (b.vx * n > 0) { ear?.("wall", Math.abs(b.vx), b, 0); b.vx *= -WALL; b.vy *= 0.985; } } if (b.y > m || b.y < -m) { const n = Math.sign(b.y); b.y = n * m; if (b.vy * n > 0) { ear?.("wall", Math.abs(b.vy), b, 0); b.vy *= -WALL; b.vx *= 0.985; } }
  }
  for (let i = 0; i < L.length; i++) {
    const a = L[i]; if (!a.on) continue;
    for (let j = i + 1; j < L.length; j++) {
      const b = L[j]; if (!b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= R * R || (!a.vx && !a.vy && !b.vx && !b.vy && d2 > R * R * 0.998)) continue;
      const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, sum = a.w + b.w, lap = (R - d) / sum; a.x -= nx * lap * a.w; a.y -= ny * lap * a.w; b.x += nx * lap * b.w; b.y += ny * lap * b.w;
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn <= 0) continue; const J = ((1 + (vn > 14 ? BOUNCE : 0.3)) * vn) / sum; a.vx -= nx * J * a.w; a.vy -= ny * J * a.w; b.vx += nx * J * b.w; b.vy += ny * J * b.w; ear?.("tak", vn, a, b);
    }
  }
}
export const copy = (L) => L.map((b) => ({ ...b }));
/** How fast something must start to have this speed left after d cm. */
const start = (v, d) => Math.sqrt(v * v + 2 * (DRAG + AIR * v) * d);

/** Where the striker goes from x, y in the direction a until it meets something, off up to "walls" walls: { path, hit, x, y, nx, ny: the way the hit piece takes, power: how much of the speed it gets, sx, sy: the way the striker takes } */
export function trace(L, x, y, a, walls = 1, far = 150) {
  const path = [[x, y]]; let dx = Math.cos(a), dy = Math.sin(a), left = far;
  for (let n = 0; ; n++) {
    let t = left, hit = null, wall = 0; const m = HALF - STRIKER, tx = dx > 1e-6 ? (m - x) / dx : dx < -1e-6 ? (-m - x) / dx : 1e9, ty = dy > 1e-6 ? (m - y) / dy : dy < -1e-6 ? (-m - y) / dy : 1e9;
    for (const b of L) { if (!b.on || !b.k) continue; const ex = b.x - x, ey = b.y - y, along = ex * dx + ey * dy, R = STRIKER + b.r, off = ex * ex + ey * ey - along * along; if (along <= 0 || off >= R * R) continue; const q = along - Math.sqrt(R * R - off); if (q > -0.5 && q < t) { t = Math.max(0, q); hit = b; } }
    if (Math.min(tx, ty) < t) { t = Math.max(0, Math.min(tx, ty)); hit = null; wall = tx < ty ? 1 : 2; }
    x += dx * t; y += dy * t; left -= t; path.push([x, y]); const over = Math.abs(x) - CORNER > -POCKET * 0.8 && Math.abs(y) - CORNER > -POCKET * 0.8;
    if (hit) { const R = STRIKER + hit.r, nx = (hit.x - x) / R, ny = (hit.y - y) / R, vn = dx * nx + dy * ny, J = ((1 + BOUNCE) * vn) / (LIGHT + HEAVY); return { path, hit, x, y, nx, ny, power: J * LIGHT, sx: dx - nx * J * HEAVY, sy: dy - ny * J * HEAVY }; }
    if (!wall || n >= walls || over) return { path, hit: null, x, y, hole: over }; if (wall === 1) dx = -dx; else dy = -dy;
  }
}
/** Is the way of a circle from a to b free, except for "but"? */
function free(L, ax, ay, bx, by, r, but) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1; for (const c of L) { if (!c.on || !c.k || c === but) continue; const t = clamp(((c.x - ax) * dx + (c.y - ay) * dy) / l2, 0, 1), ex = c.x - ax - dx * t, ey = c.y - ay - dy * t, R = r + c.r - 0.06; if (ex * ex + ey * ey < R * R) return false; } return true;
}
/** Where a piece has to go to fall into pocket i, seen from where it lies: a little in front of the corner. */
const mouth = (i) => [(i & 1 ? 1 : -1) * (CORNER - 0.5), (i & 2 ? 1 : -1) * (CORNER - 0.5)];
/** One way to pocket piece c into pocket i from x, y, or null: { a: direction, cut: 1 = straight on, room: how many radians may be wrong, v: speed } */
function way(L, x, y, c, i) {
  const [px, py] = mouth(i), dx = px - c.x, dy = py - c.y, d = hyp(dx, dy); if (d < 0.5) return null; const R = STRIKER + COIN, gx = c.x - (dx / d) * R, gy = c.y - (dy / d) * R, m = HALF - STRIKER; if (Math.abs(gx) > m || Math.abs(gy) > m) return null;
  const sx = gx - x, sy = gy - y, s = hyp(sx, sy) || 1, cut = (sx * dx + sy * dy) / (s * d); if (cut < 0.34 || !free(L, c.x, c.y, px, py, COIN, c) || !free(L, x, y, gx, gy, STRIKER, c)) return null;
  const v = start(70, d) / (cut * 1.43); return { a: Math.atan2(sy, sx), cut, room: ((POCKET * 0.72) / Math.max(d, 3)) * R * cut / s, v: clamp(start(v, s) * 1.12, 100, 460), c, i, x };
}
/** Pulls an aim towards the nearest line that sends a piece into a pocket: small hands in the air can't be that exact. */
export function magnet(L, x, y, a, wide = 0.06) {
  let best = null, bd = wide; for (const c of L) { if (!c.on || !c.k) continue; const t = Math.atan2(c.y - y, c.x - x); if (Math.abs(t - a) > wide + 4.4 / hyp(c.x - x, c.y - y)) continue; for (let i = 0; i < 4; i++) { const w = way(L, x, y, c, i); if (w && Math.abs(w.a - a) < bd) { bd = Math.abs(w.a - a); best = w; } } }
  if (!best) return a; const f = (1 - (bd / wide) ** 2) ** 1.5; return a + (best.a - a) * f;
}
/** Where on the line the hand began to pull back; before that it slid along or rested. way = [second, place on the line, x and y on the screen], ..., the newest last; down = how fast "back" is at least, u = a pixel. Null while it doesn't pull. */
export function began(way, down, u = 1) {
  const n = way.length - 1, off = (i, s) => { let j = i; if (s < 0) while (j > 0 && way[i][0] - way[j][0] < -s) j--; else while (j < n && way[j][0] - way[i][0] < s) j++; return j; }; let i = n;
  for (; i > 0; i--) { const a = way[off(i, -0.05)], b = way[i], h = b[0] - a[0] || 1, vy = (b[3] - a[3]) / h; if (vy < down || Math.abs(b[2] - a[2]) / h > 1.6 * vy) break; } if (i === n) return null;
  // that is a moment too late if the hand slid until then. The corner in its way is what lies farthest beside the straight line from shortly before to shortly after
  const p = off(i, -0.09), q = off(i, 0.09), a = way[p], dx = way[q][2] - a[2], dy = way[q][3] - a[3], l = hyp(dx, dy) || 1; let far = 3 * u; for (let k = p; k < q; k++) { const d = Math.abs((way[k][2] - a[2]) * dy - (way[k][3] - a[3]) * dx) / l; if (d > far) { far = d; i = k; } } return way[i][1];
}
/** The nearest place on the line y where the striker doesn't lie on another piece. */
export function spot(L, x, y) { const ok = (q) => Math.abs(q) <= SIDE && !L.some((b) => b.on && b.k && hyp(b.x - q, b.y - y) < b.r + STRIKER + 0.05); x = clamp(x, -SIDE, SIDE); for (let d = 0; d < 2 * SIDE; d += 0.3) { if (ok(x + d)) return x + d; if (ok(x - d)) return x - d; } return x; }
/** A free place near the middle, for a piece that has to come back. */
export function centre(L) { for (let r = 0; r < 20; r += 0.7) for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) { const x = r * Math.cos((i * 2 * PI) / n), y = r * Math.sin((i * 2 * PI) / n); if (!L.some((b) => b.on && hyp(b.x - x, b.y - y) < b.r + COIN + 0.05)) return [x, y]; } return [0, 0]; }

/** How the robot thinks: one call finds its ideas, then every call of next() plays one of them through in its head, so that no picture has to wait. */
export function* thinks(L, y, skill) {
  const ideas = [], sign = Math.random() < 0.5 ? 1 : -1; let lot = 0; for (const b of L) if (b.on && b.k) lot++;
  for (let n = -7; n <= 7; n++) { const x0 = sign * n * (SIDE / 7), x = spot(L, x0, y); for (const c of L) { if (!c.on || !c.k) continue; for (let i = 0; i < 4; i++) { const w = way(L, x, y, c, i); if (!w || (w.a > 0) === (y > 0)) continue; w.worth = WORTH[c.k] ** 0.6 * Math.min(1, w.room / (0.012 + 0.03 * (1 - skill))) * (0.75 + 0.25 * w.cut); ideas.push(w); } } }
  ideas.sort((p, q) => q.worth - p.worth); const best = ideas.slice(0, skill > 0.5 ? 9 : 6); yield null;
  let top = null; for (const w of best) { const r = play(L, w.x, y, w.a, w.v); w.gain = (r.points + (r.foul ? -3 : 0)) * (0.4 + 0.6 * Math.min(1, w.room / 0.03)); if (!top || w.gain > top.gain) top = w; yield null; }
  if (!top || top.gain <= 0) {                                                       // nothing falls straight: into the thick of it, or off a wall
    for (let k = 0; k < 7; k++) { const x = spot(L, (Math.random() * 2 - 1) * SIDE, y), t = L.filter((b) => b.on && b.k), c = t[(Math.random() * t.length) | 0]; if (!c) break; const a = Math.atan2(c.y - y, c.x - x) + (Math.random() - 0.5) * 0.06, v = lot > 14 ? 430 : 220 + Math.random() * 200, r = play(L, x, y, a, v), w = { x, a, v, c, gain: r.points + (r.foul ? -3 : 0) - 0.5 }; if (!top || w.gain > top.gain) top = w; yield null; }
  }
  return top;
}
/** Plays a shot through to its end on a copy. */
export function play(L, x, y, a, v, h = 1 / 420) { const M = copy(L).filter((b) => b.on && b.k), s = piece(GOTI, x, y); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; M.push(s); let points = 0, foul = false; const ear = (w, _, b) => { if (w !== "hole") return; if (b.k) points += WORTH[b.k]; else foul = true; }; for (let t = 0; t < 4 && !still(M); t += h) step(M, h, ear); return { points, foul, left: M }; }

/* ---------- from the player's seat ---------- */
const F = 2.46744, CY = 0.37191, D = 230, S = Math.sin(PI / 3), C = 0.5;
/** Where the picture of the board lies on the screen: left, top, width. The numbers above belong to that picture (tools/art/carrom/ prints them). */
export const seat = { x: 0, y: 0, w: 412, tall: 0.817 };
/** A place on the board (z cm above it) on the screen: [x, y, pixels per cm]. */
export function eye(x, y, z = 0) { const k = (seat.w * F) / (D + y * C - z * S); return [seat.x + seat.w / 2 + x * k, seat.y + seat.w * CY - (y * S + z * C) * k, k]; }
/** The place on the board under a point of the screen. */
export function below(sx, sy) { const v = (CY - (sy - seat.y) / seat.w) / F, y = (v * D) / (S - v * C); return [((sx - seat.x) / seat.w - 0.5) / F * (D + y * C), y]; }

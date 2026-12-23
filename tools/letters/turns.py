# Rounds the narrow turn before a letter's tail (इ, ई, झ, ज्ञ): a glass tube can't be folded. Changes assets/letters.json in place; run once after spec.py.
import json, math, sys
F = sys.argv[1] if len(sys.argv) > 1 else 'assets/letters.json'; D = json.load(open(F))
def at(p, c, s):
    s = max(0, min(c[-1], s)); i = next(k for k in range(1, len(c)) if c[k] >= s or k == len(c) - 1); f = (s - c[i-1]) / ((c[i] - c[i-1]) or 1); return (p[i-1][0] + (p[i][0] - p[i-1][0]) * f, p[i-1][1] + (p[i][1] - p[i-1][1]) * f)
def way(a, b): L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
def soft(p, before=15, after=11, out=3.5, k=11):
    c = [0]
    for a, b in zip(p, p[1:]): c.append(c[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    best, m = 0, 0; s = 8
    while s < c[-1] - 8:
        u, v = way(at(p, c, s - 7), at(p, c, s)), way(at(p, c, s), at(p, c, s + 7)); t = math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1])))
        if t > best: best, m = t, s
        s += .5
    if best < math.radians(95): return None
    A, B = at(p, c, m - before), at(p, c, m + after); ta, tb = way(at(p, c, m - before - 3), A), way(B, at(p, c, m + after + 4)); B = (B[0] - out, B[1]); C1, C2 = (A[0] + ta[0] * k, A[1] + ta[1] * k), (B[0] - tb[0] * k, B[1] - tb[1] * k)
    q = [x for x, l in zip(p, c) if l < m - before]
    for i in range(0, 11): t = i / 10; w = 1 - t; q.append(tuple(w**3 * A[j] + 3 * w * w * t * C1[j] + 3 * w * t * t * C2[j] + t**3 * B[j] for j in (0, 1)))
    return q + [(x[0] - out, x[1]) for x, l in zip(p, c) if l > m + after]
for k, i in {'इ': 0, 'ई': 0, 'झ': 1, 'ज्ञ': 0}.items():
    f = D[k][i]; r = soft(list(zip(f[::2], f[1::2])))
    if r: D[k][i] = [round(v, 1) for q in r for v in q]
    print(k, 'rounded' if r else 'already round')
json.dump(D, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))

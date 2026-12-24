#!/usr/bin/env python3
"""The things of the level system (js/engine/levels.js): star, empty star, badge, heart, lock and the round buttons.
    ../blend/bin/python level.py <folder> [px 512] [samples 64] [names]
    ../blend/bin/python level.py --pack <folder>      cuts them out, makes them small and puts them into assets/level/
kit.py wants a picture of a studio as light beside it (studio.hdr); Blender's own studio.exr from datafiles/studiolights/world works too.
Everything is lit the same way (kit.py), so that it looks like one family."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit

def seg(p, a, b): d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1)
def poly_sdf(P, pts):
    """distance to the outline, negative inside"""
    d = np.full(len(P), 1e9); inside = np.zeros(len(P), bool); n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]; d = np.minimum(d, seg(P, a, b)); c = (a[1] > P[:, 1]) != (b[1] > P[:, 1]); x = (b[0] - a[0]) * (P[:, 1] - a[1]) / (b[1] - a[1] + 1e-12) + a[0]; inside ^= c & (P[:, 0] < x)
    return np.where(inside, -d, d)
def star_pts(R=1., r=.5, n=5): return np.array([((R if i % 2 == 0 else r) * math.sin(math.pi * i / n), (R if i % 2 == 0 else r) * math.cos(math.pi * i / n)) for i in range(2 * n)])
def plate(sdf, height, mat, R=1.6, n=360, m=60, back=-.12, z0=0.):
    """A body over the area where sdf < 0. height(depth below the outline, points) gives the front. Lies in the xz plane and looks to -y."""
    ang = np.linspace(0, 2 * math.pi, n, endpoint=False); D = np.stack([np.sin(ang), np.cos(ang)], 1); lo = np.zeros(n); hi = np.full(n, R)
    for _ in range(40): mid = (lo + hi) / 2; s = sdf(D * mid[:, None]); lo = np.where(s < 0, mid, lo); hi = np.where(s < 0, hi, mid)
    rim = lo; vs = []; fs = []; us = 1 - (1 - np.linspace(0, 1, m)) ** 1.0; us = np.linspace(0, 1, m) ** 1.6
    for u in us:                                            # u = 0 at the outline
        P = D * (rim * (1 - u))[:, None]; h = height(-sdf(P), P); vs += [(p[0], -(z0 + q), p[1]) for p, q in zip(P, h)]
    P = D * rim[:, None]; vs += [(p[0], -(z0 + back), p[1]) for p in P]; b = len(us) * n
    for i in range(len(us) - 1):
        for j in range(n): k = (j + 1) % n; fs.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    for j in range(n): k = (j + 1) % n; fs.append((b + j, b + k, k, j))
    o = mesh(vs, fs, mat); me = o.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return shade(o)

GOLD = lambda r=.16: M(0xffbe26, r, 1, coat=.5)
def star_sdf(R=1., r=.56, soft=.13):
    pts = star_pts(R - soft * 1.7, r - soft * .8); return lambda P: poly_sdf(P, pts) - soft
def star():
    f = star_sdf(); up = lambda d, P: .20 * np.sqrt(np.clip(1 - (1 - np.clip(d / .15, 0, 1)) ** 2, 0, 1)) + .42 * np.clip(d - .05, 0, 1)
    plate(f, up, GOLD(.17), back=-.10); return .02
def star0():
    """the empty place of a star: a dark tray with a thin edge"""
    f = star_sdf(); edge = lambda d, P: .13 * np.sqrt(np.clip(1 - (1 - np.clip(d / .05, 0, 1)) ** 2, 0, 1)) * (1 - np.clip((d - .075) / .045, 0, 1)) - .05 * np.clip((d - .075) / .045, 0, 1) - .10 * np.clip(d - .1, 0, 1)
    plate(f, edge, M(0x2a3550, .32, .55, coat=.5), back=-.12); return .02
def badge(col=0x1b57e6, rim=GOLD):
    prof = [(1.0, -.16), (1.02, -.08), (1.02, .02), (.985, .085), (.93, .11), (.87, .095), (.835, .05), (.83, 0.)]; o = lathe(prof, rim(.18), n=160, rot=(pi / 2, 0, 0), sub=2)
    dome = [(.835, -.02), (.80, .035), (.70, .075), (.5, .11), (.25, .128), (0, .134)]; lathe(dome, M(col, .16, 0, coat=1, two=None), n=160, rot=(pi / 2, 0, 0), sub=2); return .02
def heart_sdf(P):
    x = np.abs(P[:, 0]) / 1.02; y = (P[:, 1] + .86) / 1.02 / 1.0; a = np.sqrt((x - .0) ** 2 + (y - 1.8) ** 2)
    q = np.stack([x, y], 1) / 1.55; x, y = q[:, 0], q[:, 1]; A = np.sqrt((x - .25) ** 2 + (y - .75) ** 2) - math.sqrt(2) / 4; k = np.maximum(x + y, 0) * .5; B = np.sqrt(np.minimum(x ** 2 + (y - 1) ** 2, (x - k) ** 2 + (y - k) ** 2)) * np.sign(x - y); return np.where(x + y > 1, A, B) * 1.55 * 1.02
def heart(col=0xf3172f, empty=False):
    soft = .10; f = lambda P: heart_sdf(P * 1.12) / 1.12 - soft * .3
    if empty: h = lambda d, P: .12 * np.sqrt(np.clip(1 - (1 - np.clip(d / .05, 0, 1)) ** 2, 0, 1)) * (1 - np.clip((d - .08) / .05, 0, 1)) - .06 * np.clip((d - .08) / .05, 0, 1); plate(f, h, M(0x2a3550, .32, .55, coat=.5), back=-.1)
    else: h = lambda d, P: .56 * np.sqrt(np.clip(1 - (1 - np.clip(d / .62, 0, 1)) ** 2, 0, 1)); plate(f, h, M(col, .14, 0, coat=1, sss=.12), back=-.1)
    return .02
def lock():
    box((1.25, .5, .98), (0, 0, -.36), mat=GOLD(.2), bevel=.13); tube([(-.40, 0, .06), (-.40, 0, .42), (-.33, 0, .72), (0, 0, .90), (.33, 0, .72), (.40, 0, .42), (.40, 0, .06)], .105, M(0xdfe6ee, .16, 1)); lathe([(0, .02), (.135, .02), (.15, 0)], M(0x3a2206, .4), rot=(pi / 2, 0, 0), loc=(0, -.262, -.28)); box((.11, .03, .34), (0, -.262, -.47), mat=M(0x3a2206, .4), bevel=.012); return .06
def button(col):
    prof = [(1.0, -.2), (1.02, -.1), (1.02, 0.), (.985, .07), (.93, .10), (.88, .085)]; lathe(prof, M(0xf4f7fb, .22, 0, coat=1), n=160, rot=(pi / 2, 0, 0), sub=2)
    dome = [(.90, .05), (.86, .10), (.76, .15), (.55, .20), (.28, .225), (0, .232)]; lathe(dome, M(col, .2, 0, coat=1), n=160, rot=(pi / 2, 0, 0), sub=2); return .02
O = { "star": star, "star0": star0, "badge": badge, "badge0": lambda: badge(0x39425a, lambda r: M(0x7d879a, .28, 1)), "badge1": lambda: badge(0x0f9d4e), "heart": heart, "heart0": lambda: heart(empty=True), "lock": lock, "b_green": lambda: button(0x17b84a), "b_blue": lambda: button(0x1f7bff), "b_orange": lambda: button(0xff8a12) }

def lamps(n):
    """metal shows what is around it: big soft lamps also from below and from the side, so that gold is golden all over"""
    for loc, size, power, col in (((0, -3.6, -3.4), 5.5, 120, 0xffc47c), ((-4.2, -2.6, .4), 3.4, 130, 0xfff0d2), ((4.2, -2.6, .2), 3.4, 80, 0xffdca8), ((-.6, -4.6, 4.2), 4.6, 330, 0xfffaf0)):
        a = bpy.data.lights.new('a', 'AREA'); a.size = size; a.energy = power * (1 if n in ("star", "lock") else .16); a.color = srgb(col)[:3]; q = link(bpy.data.objects.new('a', a)); q.location = loc; q.rotation_euler = (-V(loc)).to_track_quat('-Z', 'Y').to_euler()

if __name__ == "__main__":
    import time
    if sys.argv[1] == "--pack":
        from PIL import Image
        to = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/level")
        for n, w in {"star": 384, "star0": 384, "badge": 200, "badge0": 200, "lock": 120}.items():
            m = Image.open(f"{sys.argv[2]}/{n}.png").convert("RGBA"); m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()); q = max(m.size); b = Image.new("RGBA", (q, q)); b.paste(m, ((q - m.width) // 2, (q - m.height) // 2)); b.resize((w, w), Image.LANCZOS).save(f"{to}/{n}.webp", quality=88, method=6)
        sys.exit()
    out = sys.argv[1]; px = int(sys.argv[2]) if len(sys.argv) > 2 else 512; sm = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for n in sys.argv[4:] or O:
        t = time.time(); reset(); tilt = O[n](); frame(tilt=tilt, px=px, samples=sm, pad=1.04); lamps(n); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; shoot(f"{out}/{n}.png"); print("OK", n, round(time.time() - t, 1), flush=True)

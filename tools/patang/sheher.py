# The roofs of an old Indian city, seen from a terrace, for the kite game. All made here from boxes, domes and cloth.
#   python sheher.py <din|shaam|raat> <out.npy> [pixels per screen height] [samples]     (needs sky/<name>.exr, see skylib.py)
# The window is the one of the game: x sideways and y down in parts of the screen's height, HY the horizon, F the lens, the eye 11 m above the street
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix
from skylib import HY, F
which, out = sys.argv[1], sys.argv[2]; K = int(sys.argv[3]) if len(sys.argv) > 3 else 900; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 48
BOX = (-.35, .35, .58, 1.06); R = random.Random(11); pi = math.pi
SKY = dict(din=('kloofendal_48d_partly_cloudy_puresky', -45, 1.0), shaam=('kloppenheim_06_puresky', 27, 1.0), raat=('kloppenheim_02_puresky', 24, 1.0))[which]
LIT = dict(din=0, shaam=1.0, raat=1.0)[which]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection

# ---------- materials
M = {}
def node(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n
def base(name, rgb, rough=.85, metal=0., spec=.35):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec; M[name] = m; return m, m.node_tree, b
hexc = lambda h: tuple(((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in ((h >> 16) & 255, (h >> 8) & 255, h & 255))
def plaster(name, h, dirt=.5, scale=1.):
    m, nt, b = base(name, hexc(h), .9); L = nt.links; g = node(nt, 'ShaderNodeNewGeometry'); a = node(nt, 'ShaderNodeTexNoise'); a.inputs['Scale'].default_value = .55 * scale; a.inputs['Detail'].default_value = 7; a.inputs['Roughness'].default_value = .62; L.new(g.outputs['Position'], a.inputs['Vector'])
    mp = node(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3.4 * scale, 3.4 * scale, .22 * scale); L.new(g.outputs['Position'], mp.inputs['Vector']); s = node(nt, 'ShaderNodeTexNoise'); s.inputs['Scale'].default_value = 1.; s.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], s.inputs['Vector'])
    r1 = node(nt, 'ShaderNodeMapRange'); r1.inputs['From Min'].default_value = .35; r1.inputs['From Max'].default_value = .70; r1.inputs['To Min'].default_value = 1.10; r1.inputs['To Max'].default_value = 1 - .38 * dirt; L.new(a.outputs['Fac'], r1.inputs['Value'])
    r2 = node(nt, 'ShaderNodeMapRange'); r2.inputs['From Min'].default_value = .50; r2.inputs['From Max'].default_value = .74; r2.inputs['To Min'].default_value = 1.; r2.inputs['To Max'].default_value = 1 - .55 * dirt; L.new(s.outputs['Fac'], r2.inputs['Value'])
    mu = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); L.new(r1.outputs[0], mu.inputs[0]); L.new(r2.outputs[0], mu.inputs[1]); mx = node(nt, 'ShaderNodeVectorMath', operation='SCALE'); mx.inputs[0].default_value = hexc(h); L.new(mu.outputs[0], mx.inputs['Scale']); L.new(mx.outputs[0], b.inputs['Base Color']); return m
def glow(name, h, k):
    m, nt, b = base(name, hexc(h), .5); b.inputs['Emission Color'].default_value = (*hexc(h), 1); b.inputs['Emission Strength'].default_value = k; return m
WALLS = [('gulabi', 0xd9826a), ('peela', 0xe3b25c), ('safed', 0xe8e0d0), ('neela', 0x6fa6cf), ('narangi', 0xd9905a), ('hara', 0x9dbd93), ('cream', 0xe9d3a8), ('geru', 0xb9604a), ('aasmani', 0xa9cbd8)]
for n, h in WALLS: plaster(n, h)
plaster('trim', 0xf0e8da, .35); plaster('floor', 0xb8a793, .8, .8); plaster('floor2', 0xa65f48, .7, .8); plaster('stone', 0xc99a74, .6); plaster('hill', 0x6d6a4a, .8, .02); plaster('door_far', 0x9a8f82, .6, .05)
base('tank', hexc(0x17191c), .42); base('tankb', hexc(0x2f6fb5), .45); base('tankw', hexc(0xdfe3e6), .5); base('metal', hexc(0x9aa0a6), .35, .9); base('iron', hexc(0x2a2c30), .6, .3); base('wood', hexc(0x5a3a24), .7); base('shut_g', hexc(0x2f6a52), .6); base('shut_b', hexc(0x2a5d8a), .6); base('glass', hexc(0x10161e), .08, 0, .8); base('hair', hexc(0x0c0a0a), .5); base('skin', hexc(0x8a5a3c), .6); base('pot', hexc(0xa8502e), .8)
glow('lit', 0xffb45c, 7. * LIT if which == 'raat' else 2.4 * LIT); glow('lit2', 0xffd9a0, 5. * LIT if which == 'raat' else 1.6 * LIT); 
if not LIT:
    for n in ('lit', 'lit2'): b = M[n].node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*hexc(0x141a22), 1); b.inputs['Roughness'].default_value = .1
BULB = [0xffc46a, 0xff5a4a, 0x5ad0ff, 0x7aff7a, 0xff7ad0]
for i, h in enumerate(BULB): glow(f'bulb{i}', h, (26. if which == 'raat' else 6.) if LIT else 0.)
CLOTH = [0xd8263a, 0xf2a51f, 0x1f7fc4, 0x2f9f5a, 0xc23a8f, 0xf3ede0, 0x6a3fb0, 0xf26a2a, 0x18a0a0, 0xf4d13a]
for i, h in enumerate(CLOTH):
    m, nt, b = base(f'cloth{i}', hexc(h), .85); b.inputs['Transmission Weight'].default_value = 0; t = node(nt, 'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*hexc(h), 1); mx = node(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .35; o = nt.nodes['Material Output']; nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
for i, h in enumerate((0x3f6a2e, 0x55803a, 0x2f5628)):
    m, nt, b = base(f'leaf{i}', hexc(h), .7); t = node(nt, 'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*hexc(h), 1); mx = node(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .3; o = nt.nodes['Material Output']; nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
NAMES = list(M)

# ---------- geometry: everything is collected and becomes two objects, near things get soft edges
class Soup:
    def __init__(s): s.v, s.f, s.m, s.sm = [], [], [], []
    def add(s, vs, fs, m, smooth=False): n = len(s.v); s.v += [tuple(p) for p in vs]; s.f += [tuple(i + n for i in f) for f in fs]; s.m += [NAMES.index(m)] * len(fs); s.sm += [smooth] * len(fs)
    def build(s, name, bevel=0.):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); [me.materials.append(M[n]) for n in NAMES]; me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.sm); me.update(); o = bpy.data.objects.new(name, me); col.objects.link(o)
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = 1.0; b.use_clamp_overlap = True
        return o
hard, soft, far, hard0, soft0 = Soup(), Soup(), Soup(), Soup(), Soup(); S = hard0; tail = (hard, soft); soft = soft0
def box(x0, x1, y0, y1, z0, z1, m, s=None): (s or S).add([(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m)
def lathe(c, prof, m, n=20, ax=None, arc=1.):       # a turned thing: prof = [(radius, height), ...]
    A = Matrix.Identity(3) if ax is None else Vector((0, 0, 1)).rotation_difference(Vector(ax)).to_matrix(); vs = [Vector(c) + A @ Vector((r * math.cos(2 * pi * i / n * arc), r * math.sin(2 * pi * i / n * arc), z)) for r, z in prof for i in range(n)]
    fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]; soft.add(vs, fs, m, True)
def rod(a, b, r, m, n=6): a, b = Vector(a), Vector(b); d = b - a; lathe(a, [(r, 0), (r, d.length)], m, n, d)
def blob(c, r, m, sc=(1, 1, 1), n=14):
    k = n // 2; vs = [(c[0] + r * sc[0] * math.sin(pi * j / k) * math.cos(2 * pi * i / n), c[1] + r * sc[1] * math.sin(pi * j / k) * math.sin(2 * pi * i / n), c[2] + r * sc[2] * math.cos(pi * j / k)) for j in range(k + 1) for i in range(n)]
    soft.add(vs, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(k) for i in range(n)], m, True)
def sheet(a, b, drop, m, sag=.1, n=12, wave=.12, ph=0.):     # cloth that hangs from a line between a and b
    a, b = Vector(a), Vector(b); d = b - a; w = Vector((-d.y, d.x, 0)).normalized(); vs = []
    for j in range(7):
        t = j / 6
        for i in range(n + 1): u = i / n; p = a + d * u; vs.append(p + Vector((0, 0, -sag * 4 * u * (1 - u) - drop * t)) + w * wave * t * (math.sin(u * 9 + ph + t * 1.3) + .5 * math.sin(u * 17 + ph * 2)))
    q = n + 1; soft.add(vs, [(j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i) for j in range(6) for i in range(n)], m, True)
# a wall has its own way: u along it, z up, d out of it
class Wall:
    def __init__(s, side, x0, x1, y0, y1): s.side = side; s.a = (x0, x1, y0, y1); s.len = (x1 - x0) if side == 'S' else (y1 - y0)
    def box(s, u0, u1, z0, z1, d0, d1, m):
        x0, x1, y0, y1 = s.a
        if s.side == 'S': box(x0 + u0, x0 + u1, y0 - d1, y0 - d0, z0, z1, m)
        elif s.side == 'E': box(x1 + d0, x1 + d1, y0 + u0, y0 + u1, z0, z1, m)
        else: box(x0 - d1, x0 - d0, y0 + u0, y0 + u1, z0, z1, m)
    def at(s, u, d): x0, x1, y0, y1 = s.a; return (x0 + u, y0 - d) if s.side == 'S' else (x1 + d, y0 + u) if s.side == 'E' else (x0 - d, y0 + u)
def window(w, u, z, W, H, style, trim='trim'):
    lit = R.random() < .42; pane = ('lit' if R.random() < .6 else 'lit2') if lit else 'glass'; w.box(u - W / 2 - .09, u + W / 2 + .09, z - .09, z + H + .09, 0, .05, trim); w.box(u - W / 2, u + W / 2, z, z + H, .02, .055, pane)
    if style == 'shut': c = R.choice(('shut_g', 'shut_b', 'wood')); [w.box(u + s * W / 2 - .03 + (0 if s > 0 else -W * .46), u + s * W / 2 + .03 + (W * .46 if s > 0 else 0), z, z + H, .05, .10, c) for s in (-1, 1)]
    else: [w.box(u - W / 2 + W * i / 4 - .015, u - W / 2 + W * i / 4 + .015, z, z + H, .055, .085, 'iron') for i in range(1, 4)]; w.box(u - W / 2, u + W / 2, z + H * .5 - .02, z + H * .5 + .02, .055, .085, 'trim')
    w.box(u - W / 2 - .28, u + W / 2 + .28, z + H + .16, z + H + .23, 0, .52, trim)
def jharokha(w, u, z, m):                         # a little balcony with a dome
    w.box(u - .85, u + .85, z - .14, z, 0, .85, 'trim'); w.box(u - .62, u + .62, z - .42, z - .14, 0, .55, m); w.box(u - .72, u + .72, z, z + .72, .72, .80, m); w.box(u - .8, u - .72, z, z + .72, 0, .8, m); w.box(u + .72, u + .8, z, z + .72, 0, .8, m)
    for s in (-.74, 0, .74): x, y = w.at(u + s, .74); rod((x, y, z + .7), (x, y, z + 1.75), .05, 'trim', 8)
    w.box(u - .68, u + .68, z + .1, z + 1.8, .01, .03, 'lit' if R.random() < .6 else 'glass'); w.box(u - 1., u + 1., z + 1.75, z + 1.86, 0, 1.02, 'trim'); x, y = w.at(u, .42); lathe((x, y, z + 1.86), [(.70, 0), (.74, .12), (.66, .32), (.46, .52), (.20, .66), (.05, .74), (.04, .95), (0, 1.0)], m, 22)
def chhatri(x, y, z, r, m='trim', dome='stone'):
    lathe((x, y, z), [(0, 0), (r * 1.12, 0), (r * 1.12, .14), (0, .14)], m, 8)
    for i in range(8): a = pi / 8 + i * pi / 4; rod((x + r * .92 * math.cos(a), y + r * .92 * math.sin(a), z + .1), (x + r * .92 * math.cos(a), y + r * .92 * math.sin(a), z + r * 1.5), r * .065, m, 8)
    lathe((x, y, z + r * 1.5), [(0, 0), (r * 1.36, -.03), (r * 1.36, .05), (r * 1.04, .16), (r * 1.04, r * .24), (0, r * .24)], m, 24); lathe((x, y, z + r * 1.72), [(r * .96, 0), (r * 1.0, r * .16), (r * .93, r * .42), (r * .72, r * .70), (r * .40, r * .90), (r * .12, r * 1.0), (r * .05, r * 1.06), (r * .06, r * 1.14), (r * .03, r * 1.3), (0, r * 1.42)], dome, 26)
def tank(x, y, z, kind=0):
    for dx in (-.42, .42):
        for dy in (-.42, .42): box(x + dx - .06, x + dx + .06, y + dy - .06, y + dy + .06, z, z + .75, 'iron')
    box(x - .66, x + .66, y - .66, y + .66, z + .75, z + .85, 'floor'); p = [(0, 0), (.58, 0)]
    for i in range(6): h = .06 + i * .19; p += [(.60, h), (.60, h + .11), (.565, h + .125), (.565, h + .175)]
    p += [(.58, 1.22), (.40, 1.42), (.24, 1.46), (.24, 1.56), (0, 1.58)]; lathe((x, y, z + .85), p, ('tank', 'tankb', 'tankw')[kind], 24)
def dish(x, y, z): rod((x, y, z), (x, y, z + .5), .03, 'metal'); d = Vector((-.5, .35, .6)).normalized(); c = Vector((x, y, z + .62)); lathe(c, [(0, .0), (.16, .02), (.30, .07), (.42, .15)], 'tankw', 20, d); rod(c, c + d * .42, .012, 'metal')
def plant(x, y, z, r=.3): lathe((x, y, z), [(0, 0), (.13, 0), (.19, .26), (.21, .28), (.17, .28), (0, .25)], 'pot', 12); leaves((x, y, z + .3 + r * .6), r, 90, .09)
def leaves(c, r, n, s):
    for i in range(n): d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() * r * R.uniform(.55, 1); p = Vector(c) + Vector((d.x, d.y, d.z * .85)); a = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); b = a.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized(); k = s * R.uniform(.7, 1.3); soft.add([p - a * k, p + b * k * .55, p + a * k, p - b * k * .55], [(0, 1, 2, 3)], f'leaf{R.randrange(3)}')
def tree(x, y, z, h, r): rod((x, y, z), (x + .2, y, z + h), .16, 'wood', 8); [leaves((x + R.uniform(-.6, .6) * r, y + R.uniform(-.6, .6) * r, z + h + R.uniform(-.25, .6) * r), r * R.uniform(.45, .8), 700, .2) for _ in range(8)]
def washing(a, b): 
    a, b = Vector(a), Vector(b); [rod(p - Vector((0, 0, 1.75)), p + Vector((0, 0, .06)), .025, 'iron') for p in (a, b)]; n = max(2, int((b - a).length / .95)); rod(a, b, .008, 'iron', 4)
    for i in range(n):
        if R.random() < .88: u, v = (i + .1) / n, (i + R.uniform(.72, .92)) / n; sheet(a.lerp(b, u), a.lerp(b, v), R.choice((.75, 1.0, 1.35)), f'cloth{R.randrange(10)}', .02, 10, .09, R.uniform(0, 9))
def bulbs(a, b, sag, n):
    a, b = Vector(a), Vector(b); last = None
    for i in range(n + 1): u = i / n; p = a.lerp(b, u) - Vector((0, 0, sag * 4 * u * (1 - u))); (last is not None) and rod(last, p, .008, 'iron', 4); last = p; blob(p - Vector((0, 0, .07)), .055, f'bulb{(i + int(a.x)) % 5}', n=8)
def bunting(a, b, sag, n):                          # a string of little paper flags
    a, b = Vector(a), Vector(b); d = (b - a).normalized()
    for i in range(n): u = (i + .5) / n; p = a.lerp(b, u) - Vector((0, 0, sag * 4 * u * (1 - u))); k = .13; soft.add([p - d * k, p + d * k, p + Vector((R.uniform(-.04, .04), R.uniform(-.06, .06), -.30))], [(0, 1, 2)], f'cloth{R.randrange(10)}')
def person(x, y, z, turn=0., pose='fly', h=1.65):     # small people far away
    k = h / 1.7; A = Matrix.Rotation(turn, 3, 'Z'); P = lambda a, b, c: Vector((x, y, z)) + A @ Vector((a * k, b * k, c * k)); c = f'cloth{R.randrange(10)}'; leg = R.choice(('hair', 'shut_b', 'cloth5', 'wood', 'iron'))
    for s in (-1, 1): rod(P(s * .10, 0, 0), P(s * .085, 0, .86), .075 * k, leg, 8)
    lathe(P(0, 0, .62), [(.19 * k, 0), (.165 * k, .22 * k), (.15 * k, .40 * k), (.19 * k, .66 * k), (.17 * k, .78 * k), (.07 * k, .84 * k), (0, .85 * k)], c, 12); rod(P(0, 0, 1.4), P(0, 0, 1.52), .05 * k, 'skin', 8); blob(P(0, 0, 1.60), .105 * k, 'skin', (1, 1.05, 1.18), 12); blob(P(0, .02, 1.645), .112 * k, 'hair', (1.02, 1.08, .92), 12)
    up = {'fly': ((-.32, -.22, 1.42), (-.26, -.42, 1.85)), 'up': ((-.34, 0, 1.55), (-.40, -.04, 2.0)), 'low': ((-.30, -.05, 1.08), (-.24, -.24, .92))}; 
    for s, q in ((1, pose), (-1, 'fly' if pose != 'up' else 'up')): e, w = up[q if s > 0 or pose != 'fly' else 'low']; e, w = P(-s * e[0], e[1], e[2]), P(-s * w[0], w[1], w[2]); sh = P(s * .18, 0, 1.34); rod(sh, e, .052 * k, c, 8); rod(e, w, .040 * k, 'skin', 8); blob(w, .05 * k, 'skin', n=8)

# ---------- houses
def house(cx, cy, w, d, top, m, seed=0, para='solid', wins=True, extras=(), side=None, floor='floor', people=0, flat=False):
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2; ph = .95; zf = top - ph; box(x0, x1, y0, y1, -14, zf, m); box(x0 + .05, x1 - .05, y0 + .05, y1 - .05, zf, zf + .03, floor); t = .13
    edges = [(x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0 + t, y1 - t), (x1 - t, x1, y0 + t, y1 - t)]
    for a in edges:
        if para == 'solid': box(*a, zf, top, m)
        else:                                       # little pillars under a rail
            box(*a, zf, zf + .18, m); L = max(a[1] - a[0], a[3] - a[2]); n = max(2, int(L / .30)); hor = (a[1] - a[0]) > (a[3] - a[2])
            for i in range(n + 1): u = i / n; px = a[0] + (a[1] - a[0]) * u if hor else (a[0] + a[1]) / 2; py = (a[2] + a[3]) / 2 if hor else a[2] + (a[3] - a[2]) * u; rod((px, py, zf + .18), (px, py, top - .1), .05, 'trim', 6)
        box(a[0] - .05, a[1] + .05, a[2] - .05, a[3] + .05, top - .10, top, 'trim')
    sides = [Wall('S', x0, x1, y0, y1)] + ([Wall('E', x0, x1, y0, y1)] if cx < 1 else []) + ([Wall('W', x0, x1, y0, y1)] if cx > -1 else [])
    if wins:
        for W in sides:
            z = zf - 3.1; fl = 0
            while z > -13 and z > -11 - cy * .1:
                W.box(-.06 if W.side == 'S' else 0, W.len + (.06 if W.side == 'S' else 0), z + 2.98, z + 3.10, 0, .12, 'trim'); n = max(1, int(W.len / 2.1)); st = R.choice(('shut', 'grill', 'shut'))
                for i in range(n):
                    u = (i + .5) * W.len / n
                    if R.random() < .90: window(W, u, z + .95, .95, 1.35, st)
                z -= 3.1; fl += 1
    for e in extras:
        k = e[0]; X = lambda u: x0 + u * w; Y = lambda v: y0 + v * d
        if k == 'tank': tank(X(e[1]), Y(e[2]), zf + (e[4] if len(e) > 4 else 0), e[3])
        if k == 'room':
            rx, ry, rw, rd, rh = X(e[1]), Y(e[2]), e[3], e[4], 2.45; box(rx - rw / 2, rx + rw / 2, ry - rd / 2, ry + rd / 2, zf, zf + rh, m); box(rx - rw / 2 - .3, rx + rw / 2 + .3, ry - rd / 2 - .35, ry + rd / 2 + .3, zf + rh, zf + rh + .14, 'trim'); W = Wall('S', rx - rw / 2, rx + rw / 2, ry - rd / 2, ry + rd / 2); W.box(rw * .5 - .48, rw * .5 + .48, 0 + zf, zf + 2.05, 0, .05, 'trim'); W.box(rw * .5 - .4, rw * .5 + .4, zf, zf + 1.97, .02, .07, R.choice(('shut_g', 'shut_b', 'wood')))
            if rw > 3: window(W, rw * .84, zf + .9, .7, .9, 'grill')
            for q in e[5:]: q == 'tank' and tank(rx, ry, zf + rh + .14, R.randrange(2)); q == 'dish' and dish(rx + rw * .3, ry, zf + rh + .14); q == 'chhatri' and chhatri(rx, ry, zf + rh + .14, min(rw, rd) * .42)
        if k == 'wash': washing((X(e[1]), Y(e[2]), zf + 1.85), (X(e[3]), Y(e[4]), zf + 1.85))
        if k == 'dish': dish(X(e[1]), Y(e[2]), zf)
        if k == 'plants': [plant(X(e[1] + (e[2] - e[1]) * i / max(1, e[3] - 1)), Y(e[4]), top if e[4] < .1 or e[4] > .9 else zf, R.uniform(.2, .34)) for i in range(e[3])]
        if k == 'chhatri': chhatri(X(e[1]), Y(e[2]), top, e[3], 'trim', e[4] if len(e) > 4 else 'stone')
        if k == 'jhar': jharokha(sides[0], w * e[1], zf - e[2], m)
        if k == 'people': person(X(e[1]), Y(e[2]), zf, R.uniform(-.8, .8), e[3], R.uniform(1.45, 1.75))
        if k == 'bulbs': [rod((X(q[0]), Y(q[1]), zf), (X(q[0]), Y(q[1]), zf + 2.5), .03, 'iron') for q in ((e[1], e[2]), (e[3], e[4]))]; bulbs((X(e[1]), Y(e[2]), zf + 2.5), (X(e[3]), Y(e[4]), zf + 2.5), .35, 14)
        if k == 'bunt': [rod((X(q[0]), Y(q[1]), zf), (X(q[0]), Y(q[1]), zf + 2.6), .03, 'iron') for q in ((e[1], e[2]), (e[3], e[4]))]; bunting((X(e[1]), Y(e[2]), zf + 2.6), (X(e[3]), Y(e[4]), zf + 2.6), .3, 20)
        if k == 'tent': 
            a, b, c2, d2 = X(e[1]), X(e[2]), Y(e[3]), Y(e[4]); [rod((q, r, zf), (q, r, zf + 2.2), .035, 'wood') for q in (a, b) for r in (c2, d2)]; n = 8
            for i in range(n): u0, u1 = i / n, (i + 1) / n; hh = lambda u, v: zf + 2.2 + .5 * (1 - abs(2 * v - 1)) - .12 * math.sin(pi * u); soft.add([(a + (b - a) * u, c2 + (d2 - c2) * v, hh(u, v)) for v in (0, .5, 1) for u in (u0, u1)], [(0, 1, 3, 2), (2, 3, 5, 4)], f'cloth{(e[5], e[6])[i % 2]}')
    return x0, x1, y0, y1, zf

def city():
    global S, soft
    # our own neighbours, right below
    house(-3.4, 8.0, 5.6, 4.6, -2.7, 'peela', para='solid', floor='floor2', extras=[('plants', .08, .55, 4, .02), ('wash', .12, .75, .85, .75), ('tank', .73, .3, 0), ('plants', .80, .96, 2, .02)], wins=False)
    house(3.3, 8.8, 6.2, 5.2, -3.1, 'neela', para='rail', extras=[('room', .78, .72, 2.4, 2.2, 'dish'), ('plants', .1, .5, 3, .02), ('bunt', .05, .2, .62, .85), ('dish', .12, .82)], wins=False)
    # the roofs in the middle
    S, soft = tail
    house(-7.5, 15.5, 6.6, 6.5, .35, 'gulabi', extras=[('jhar', .5, 2.9), ('chhatri', .86, .2, .95), ('tank', .22, .5, 0), ('bulbs', .02, .02, .98, .02)], people=0)
    house(-3.0, 17.0, 5.2, 5.4, -1.9, 'safed', para='rail', extras=[('room', .24, .68, 2.3, 2.4, 'tank'), ('people', .62, .35, 'fly'), ('people', .80, .55, 'up'), ('bulbs', .04, .06, .96, .06)])
    house(2.6, 18.6, 5.0, 5.6, -2.5, 'narangi', floor='floor2', extras=[('wash', .1, .72, .9, .72), ('people', .3, .3, 'up'), ('plants', .5, .95, 4, .02), ('tank', .86, .8, 2)])
    house(7.5, 16.0, 6.4, 6.6, -.35, 'aasmani', extras=[('room', .66, .6, 3.2, 2.6, 'tank', 'dish'), ('plants', .05, .40, 4, .02), ('bulbs', .02, .1, .98, .1)])
    house(-15.5, 21, 6.5, 7, -.4, 'cream', extras=[('tank', .7, .5, 1), ('room', .3, .6, 2.6, 2.6)])
    house(15.4, 22, 6.0, 7, 1.2, 'geru', extras=[('chhatri', .22, .3, 1.0, 'trim'), ('tank', .7, .6, 0)])
    house(-6.6, 25.5, 6.6, 6, -1.1, 'aasmani', extras=[('tent', .12, .62, .25, .8, 1, 5), ('people', .75, .3, 'fly'), ('people', .86, .5, 'low'), ('people', .3, .16, 'up'), ('bulbs', .04, .04, .96, .04)])
    house(.6, 27.5, 6.0, 6, -.9, 'gulabi', para='rail', extras=[('people', .25, .3, 'fly'), ('people', .5, .45, 'up'), ('people', .68, .3, 'low'), ('bunt', .02, .06, .98, .06), ('bulbs', .02, .9, .98, .9), ('room', .82, .7, 2.2, 2.2, 'tank')])
    house(7.4, 27.0, 6.0, 6, -1.6, 'peela', floor='floor2', extras=[('wash', .1, .4, .9, .4), ('people', .6, .25, 'up'), ('tank', .15, .8, 1)])
    # the old palace
    house(8.6, 37.0, 11.0, 8, 4.2, 'gulabi', extras=[('jhar', .14, 3.0), ('jhar', .38, 3.0), ('jhar', .62, 3.0), ('jhar', .86, 3.0), ('jhar', .26, 6.1), ('jhar', .5, 6.1), ('jhar', .74, 6.1), ('chhatri', .10, .2, 1.05, 'stone'), ('chhatri', .90, .2, 1.05, 'stone'), ('chhatri', .5, .5, 1.75, 'trim'), ('chhatri', .3, .2, .7, 'stone'), ('chhatri', .7, .2, .7, 'stone')])
    house(-17.6, 36.0, 9, 8, 2.4, 'cream', extras=[('room', .3, .6, 3, 3, 'tank'), ('people', .6, .2, 'fly'), ('people', .78, .25, 'up'), ('bulbs', .02, .05, .98, .05)])
    house(-9.0, 38.0, 8, 7, .9, 'hara', extras=[('people', .2, .25, 'up'), ('people', .45, .25, 'fly'), ('tank', .85, .5, 0), ('tent', .5, .8, .4, .9, 0, 9)])
    house(-1.2, 40.0, 6.5, 7, 1.3, 'safed', para='rail', extras=[('room', .7, .6, 2.6, 2.6, 'chhatri'), ('people', .25, .3, 'fly')])
    tree(-20.0, 30, -12, 11.5, 2.6); tree(20.5, 31, -12, 11, 2.4); tree(-11.6, 32, -12, 9.6, 1.9); tree(2.2, 34, -12, 10.6, 1.5)
    # rows behind, smaller and smaller
    for y, n, lo, hi, wd in ((50, 11, -.5, 4.5, 7), (62, 13, .5, 6, 7.5), (76, 15, 0, 8, 8), (94, 17, 1, 9, 9), (116, 20, 2, 13, 10)):
        for i in range(n):
            x = (i - (n - 1) / 2) * wd * 1.06 + R.uniform(-1, 1); t = R.uniform(lo, hi); e = []
            if R.random() < .55: e.append(('tank', R.uniform(.2, .8), R.uniform(.3, .8), R.randrange(3)))
            if R.random() < .5: e.append(('room', R.uniform(.25, .75), .6, 2.6, 2.6))
            if y < 80: e += [('people', R.uniform(.1, .9), R.uniform(.1, .4), R.choice(('fly', 'up', 'low'))) for _ in range(R.randrange(0, 4))]
            if R.random() < .2: e.append(('chhatri', R.choice((.15, .85)), .2, 1.0))
            house(x, y + R.uniform(-2, 2), wd * R.uniform(.82, 1.0), 7, t, R.choice(WALLS)[0], extras=e)
        for i in range(n // 3): tree((R.random() - .5) * n * wd, y + 6, -10, R.uniform(8, 12), R.uniform(1.8, 2.8))
    # far away: blocks and towers
    S = far
    for i in range(260):
        y = 150 * (1 + 4.2 * R.random() ** 1.4); x = (R.random() - .5) * y * 1.35; h = R.choice((8, 10, 12, 13, 15, 18, 22, 27)) * (.7 + .5 * R.random()); w = R.uniform(9, 18); m = R.choice(('safed', 'cream', 'gulabi', 'peela', 'door_far', 'aasmani')); box(x - w / 2, x + w / 2, y, y + w, -14, h - 9, m); box(x - w * .2, x + w * .1, y + 2, y + 6, h - 9, h - 6, m)
        for q in range(int((h) / 3.2)):
            for r in range(int(w / 2.6)):
                if R.random() < .8: u = x - w / 2 + 1.3 + r * 2.6; box(u - .65, u + .65, y - .12, y, h - 9 - 2.6 - q * 3.2, h - 9 - 1.1 - q * 3.2, ('lit' if R.random() < .7 else 'lit2') if R.random() < .45 else 'glass')
    # the hill with the fort
    n, k = 220, 16; vs = []; D = 1500
    ridge = lambda u: 120 * math.exp(-((u + .34) / .22) ** 2) + 215 * math.exp(-((u - .10) / .20) ** 2) + 70 * math.exp(-((u - .5) / .22) ** 2) + 9 * math.sin(u * 23) + 5 * math.sin(u * 51 + 1)
    for j in range(k + 1):
        for i in range(n + 1): u = i / n * 2 - 1; t = j / k; vs.append((u * D * .95, D - 260 + 260 * t, -16 + (ridge(u) + 14) * math.sin(t * pi / 2) + R.uniform(-1.6, 1.6)))
    soft.add(vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(k) for i in range(n)], 'hill', True)
    top = lambda u: -2 + ridge(u); u = -.10
    while u < .30: x = u * D * .95; z = top(u); box(x - 9, x + 9, D - 30, D - 10, z - 14, z + 9, 'stone'); [box(x + q - 1, x + q + 1, D - 30, D - 26, z + 9, z + 11, 'stone') for q in (-7, -3, 1, 5)]; u += .0122
    for u, h, w in ((-.09, 24, 15), (-.01, 30, 18), (.07, 46, 46), (.15, 32, 18), (.26, 26, 16)):
        x = u * D * .95; z = top(u); box(x - w / 2, x + w / 2, D - 40, D - 12, z - 10, z + h, 'stone'); [lathe((x + q * w * .36, D - 30, z + h), [(w * .13, 0), (w * .13, 4), (w * .15, 5), (w * .12, 9), (w * .05, 12), (0, 15)], 'stone', 14) for q in (-1, 0, 1)]
    box(-900, 900, 40, 1400, -14.5, -14, 'floor')
city()
part = {'near': [hard0.build('hard0', .018), soft0.build('soft0')], 'rest': [hard.build('hard', .018), soft.build('soft'), far.build('far')]}

# ---------- light and camera
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; e = node(nt, 'ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.abspath(f'sky/{SKY[0]}.exr')); mp = node(nt, 'ShaderNodeMapping'); tc = node(nt, 'ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, -math.radians(SKY[1]) - pi / 2)
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], e.inputs['Vector']); nt.links.new(e.outputs[0], bg.inputs[0])
if which == 'raat':
    for x, y, z, k in ((-4.6, 7.6, -2.4, .55), (2.2, 8.0, -2.9, .5), (4.9, 7.4, -1.2, .4), (-4.6, 14.6, -1.0, 1), (-1.6, 16, -1.4, 1.2), (2.6, 17.4, -1.8, 1.3), (6.0, 14.2, .4, .9), (-7.2, 14.5, 1.0, 1), (-6.6, 23.4, -.6, 1.6), (.6, 25.4, -.3, 1.6), (7.4, 25, -1.0, 1.6), (4.6, 32.4, 5.2, 1.8), (12.4, 32.4, 5.2, 1.8), (8.6, 35, 6.4, 2.6), (-17, 35, 3.4, 2), (-9, 36, 2.0, 2), (-1.2, 38, 2.4, 2)):
        l = bpy.data.lights.new('p', 'POINT'); l.energy = 190 * k; l.color = (1, .60, .28); l.shadow_soft_size = .15; o = bpy.data.objects.new('p', l); o.location = (x, y, z + .5); col.objects.link(o)
    for x in (3.6, 6.1, 8.6, 11.1, 13.6): l = bpy.data.lights.new('s', 'SPOT'); l.energy = 9500; l.color = (1, .56, .30); l.spot_size = 1.3; o = bpy.data.objects.new('s', l); o.location = (x, 27.5, -5); o.rotation_euler = (math.radians(118), 0, 0); col.objects.link(o)
    R.seed(5)
    for i in range(46): y = R.uniform(45, 125); l = bpy.data.lights.new('q', 'POINT'); l.energy = R.uniform(300, 1100); l.color = (1, R.uniform(.5, .75), .3); l.shadow_soft_size = .3; o = bpy.data.objects.new('q', l); o.location = (R.uniform(-.55, .55) * y, y, R.uniform(1, 6)); col.objects.link(o)
cam = bpy.data.cameras.new('c'); W0, H0 = BOX[1] - BOX[0], BOX[3] - BOX[2]; cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = W0 * 50; cam.lens = F * 50; cam.shift_y = -((BOX[2] + BOX[3]) / 2 - HY) / W0; cam.clip_end = 5000; co = bpy.data.objects.new('c', cam); co.rotation_euler = (pi / 2, 0, 0); col.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.sample_clamp_indirect = 6; sc.render.film_transparent = True; sc.render.resolution_x = round(W0 * K); sc.render.resolution_y = round(H0 * K); sc.render.resolution_percentage = 100; sc.view_settings.view_transform = 'Raw'
vl = sc.view_layers[0]; vl.use_pass_z = True; sc.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if False else 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.color_mode = 'RGBA'; tmp = os.path.abspath(out + '.exr'); sc.render.filepath = tmp
def shot(): bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp, check_existing=False); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); return a
def only(k): [setattr(o, 'visible_camera', n == k) for n in part for o in part[n]]
pics = {}
for k in part: only(k); pics[k] = shot()
# how far everything is: a second quick picture with the distance as colour
for m in M.values():
    nt = m.node_tree; nt.nodes.clear(); o = node(nt, 'ShaderNodeOutputMaterial'); em = node(nt, 'ShaderNodeEmission'); cd = node(nt, 'ShaderNodeCameraData'); dv = node(nt, 'ShaderNodeMath', operation='DIVIDE'); dv.inputs[1].default_value = 1000; nt.links.new(cd.outputs['View Z Depth'], dv.inputs[0]); nt.links.new(dv.outputs[0], em.inputs['Color']); nt.links.new(em.outputs[0], o.inputs[0])
sc.cycles.samples = 8; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
for k in part: only(k); z = shot(); z = np.where(z[..., 3] > .01, z[..., 0] / np.maximum(z[..., 3], .01) * 1000, 1e5); np.save(f'{out}_{k}.npy', np.dstack([pics[k], z]).astype(np.float32))
os.remove(tmp); print('done', pics['rest'].shape)

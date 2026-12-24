import sys, time, os; HERE = os.getcwd(); sys.path.insert(0, HERE)
from kit import *; from plane_tree import *
import plane_tree
sc = reset(); rnd = random.Random(2024); npr = np.random.default_rng(7)
# ——— matters
def worn(name, c1, c2, rough=.85, dirt="#6d6251", amount=.55, scale=1.2, bump=.003):
    m = Mat(name); geo = m.node("NewGeometry").outputs["Position"]
    col = m.mix(m.noise(scale, 7, .6, co=geo), c1, c2)
    z = m.node("SeparateXYZ", {0: geo}).outputs[2]
    streak = m.ramp(m.noise(3, 6, .65, co=m.scaled((3.5, 3.5, .5), geo)), (.45, 0.), (.75, 1.))
    ao = 1
    f = m.math("MULTIPLY", m.math("MAXIMUM", streak, 0), amount)
    col = m.mix(f, col, dirt)
    return m.finish(col, rough, m.bump(m.noise(45, 8, .7, co=geo), bump, .6))
def wood(name, c1, c2, axis=(1, 12, 12), rough=.7):
    m = Mat(name); co = m.node("Mapping", {"Vector": m.node("NewGeometry").outputs["Position"], "Scale": axis}).outputs[0]
    g = m.noise(2.2, 9, .65, .6, co=co)
    col = m.mix(m.ramp(g, (.3, 0.), (.7, 1.)), c1, c2)
    col = m.mix(m.ramp(m.noise(1.3, 4, co=m.node("NewGeometry").outputs["Position"]), (.45, 0.), (.75, .45)), col, "#7d5f3c")
    return m.finish(col, rough, m.bump(g, .004, .7))
plaster = worn("plaster", "#ddd0b4", "#c9b998"); white = worn("white", "#e6ddc9", "#d2c6ac", amount=.4)
boards = worn("boards", "#e9e1cf", "#d5cab3", amount=.45, scale=3)
orange = worn("orange", "#e2571f", "#cf4a1b", amount=.3, bump=.002); stone = worn("stone", "#9d9484", "#80786a", .9, "#4c4a38", .7, 2.5, .006)
plank = wood("plank", "#d6a45c", "#b57f3d"); chair = wood("chair", "#8e5a30", "#6e4322")
metal = Mat("metal"); metal = metal.finish("#9aa0a4", .38, Metallic=1.)
dark = Mat("dark"); dark = dark.finish("#2b241f", .8)
line = Mat("line"); line = line.finish(line.mix(line.ramp(line.noise(30, 6, .7), (.4, 0.), (.6, 1.)), "#d8c9b2", "#fbf7ee"), .9)
m = Mat("tile"); f = m.math("ADD", m.math("MULTIPLY", m.node("ObjectInfo").outputs["Random"], .75), m.math("MULTIPLY", m.noise(9, 5), .25))
tile = m.finish(m.mix(m.ramp(m.noise(14, 6, .7), (.52, 0.), (.68, .7)), m.ramp(f, (.1, "#5e3a2a"), (.4, "#8a5338"), (.7, "#a96b47"), (.95, "#7c6a55")), "#575440"), .85, m.bump(m.noise(60, 6), .004))
m = Mat("sand"); geo = m.node("NewGeometry").outputs["Position"]
c = m.mix(m.noise(.7, 6, .6, co=geo), "#c79a74", "#ddb893"); c = m.mix(m.ramp(m.noise(220, 3, .8, co=geo), (.35, .55), (.6, 0.)), c, "#7d5f48"); c = m.mix(m.ramp(m.noise(330, 2, .8, co=geo), (.6, 0.), (.72, .6)), c, "#f6e4cc")
sand = m.finish(c, .95, m.bump(m.noise(160, 6, .8, co=geo), .006, .8, m.bump(m.noise(6, 5, co=geo), .012, .6)))
m = Mat("soil"); geo = m.node("NewGeometry").outputs["Position"]; soil = m.finish(m.mix(m.noise(1.2, 6, co=geo), "#3f5a1f", "#5d7a2c"), .95)
m = Mat("blade"); geo = m.node("NewGeometry").outputs["Position"]
col = m.ramp(m.math("ADD", m.math("MULTIPLY", m.node("ObjectInfo").outputs["Random"], .5), m.math("MULTIPLY", m.noise(.5, 5, co=geo), .6)), (.2, "#3f6b1d"), (.5, "#5f8f2a"), (.8, "#86a83c"), (1, "#b0b058"))
a = m.node("BsdfPrincipled", {"Base Color": col, "Roughness": .5}); b = m.node("BsdfTranslucent", {"Color": col}); mx = m.node("MixShader", {0: .35, 1: a.outputs[0], 2: b.outputs[0]}); m.L.new(mx.outputs[0], m.out.inputs[0]); blade = m.m
def cloth(name):
    m = Mat("cloth-" + name, "UV"); im = m.image(f"tex/{name}.png", m.co)
    return m.finish(im.outputs[0], .55, m.bump(m.noise(5, 3), .02, .4))
# ——— trees
leaf = foliage(); sprays = collection("sprays", True)
for i in range(7): spray(rnd, leaf, sprays)
skin = bark()
kinds, tops = [], []
for i, seed in enumerate([3, 8, 21, 34]):
    c = collection(f"tree{i}"); tops.append(tree(f"tree{i}", seed, skin, sprays, c, .78, 5.2, thin=.62, keep_leaves=False)); kinds.append(c)
# The trees of the wood behind: the same, with all their leaves.
full = []
for i in range(4):
    c = collection(f"full{i}"); full.append(c)
    for o in kinds[i].objects: o = o.copy(); c.objects.link(o); o.visible_shadow = False
    P, R, S, tw = tops[i]; twigs(f'twigs{i}', tw, skin, c).visible_shadow = False; scatter(f"leaves{i}", P, R, S, sprays, c).visible_shadow = False
for c in kinds + full: bpy.context.view_layer.layer_collection.children[c.name].exclude = True
def plant(source, x, y, z=0, s=1, turn=0, col=None):
    o = bpy.data.objects.new("plant", None); o.instance_type, o.instance_collection = "COLLECTION", source
    o.location, o.scale, o.rotation_euler = (x, y, z), (s, s, s), (0, 0, turn); return link(o, col)
rise = lambda x: max(0, (abs(x) - 4.7)) * .07
from mathutils import noise
SUN = Vector((-.62, .5, .74))
near = collection("near trees"); PLACED, CROWN, TWIGS = [], [], []
for i, (x, y, r) in enumerate([(-5.9, 3.1, .62), (6.1, 5.6, .72), (-6.5, 11.2, .78), (5.9, 13.6, .62), (-7.1, 19.4, .66), (8.3, 20.2, .74), (9.6, -2.6, .72), (-9.5, -1.7, .74), (-13.4, 7, .85), (13.8, 10.2, .85), (-13, 16.5, .7), (14.2, 1.2, .75)]):
    turn, k, z = rnd.random() * tau, r / .74, rise(x) - .05
    plant(kinds[i % 4], x, y, z, k, turn, near); PLACED.append((i % 4, x, y, z, k, turn))
    spin = Matrix.Rotation(turn, 3, "Z"); at = lambda p: Vector((x, y, z)) + k * (spin @ p)
    def bare(v):
        gap = noise.noise(v * .42) + .35 * noise.noise(v * 1.1)
        return gap < -.12 or abs(v.x) < 2.0 + .8 * noise.noise(v * .5) or (v.y < 4 and v.z < 6.2 and abs(v.x) < 3.6)
    # Where the sun reaches the ground: pools of light, a few metres wide, with ragged edges. The leaves above
    # them are drawn, but stop no light.
    def sunny(v):
        g = v - SUN * (v.z / SUN.z)
        return noise.noise(Vector((g.x * .45, g.y * .3, 3))) + .55 * noise.noise(Vector((g.x * 1.5, g.y * 1.1, 9))) > -.2
    dark_, bright = ([], [], []), ([], [], [])
    P, R, S, tw = tops[i % 4]
    for p, q, s_ in zip(P, R, S):
        v = at(p)
        if bare(v): continue
        for l, e in zip(bright if sunny(v) else dark_, (v, (q[0], q[1], q[2] + turn), s_ * k)): l.append(e)
    CROWN += [(*map(float, p_), k_, l_) for l_, (P_, _, K_) in enumerate((dark_, bright)) for p_, k_ in zip(P_, K_)]
    TWIGS.append([[(at(q), a * k) for q, a in pts] for pts in tw if not bare(at(pts[-1][0]))])
    scatter("crown", *dark_, sprays, near); scatter("crown-lit", *bright, sprays, near).visible_shadow = False
    twigs("twigs", [[(at(q), a * k) for q, a in pts] for pts in tw if not bare(at(pts[-1][0]))], skin, near)
back = collection("back trees")
for i in range(58):
    a = i * tau / 58 + .05 * rnd.random(); d = 27 + 13 * rnd.random()
    if -1.1 < math.atan2(math.sin(a - math.pi / 2), math.cos(a - math.pi / 2)) < 1.1: continue # the arcades come here
    x, y = d * math.cos(a), 4 + d * math.sin(a)
    plant(full[i % 4], x, y, rise(x) * .8 - 1.2 - rnd.random() * 2.2, .8 + .4 * rnd.random(), rnd.random() * tau, back)
# Shrubs: sprays packed on domes.
def shrub(x, y, z, r, h, n, col=back):
    P = npr.normal(size=(n, 3)); P /= np.linalg.norm(P, axis=1)[:, None]; P[:, 2] = np.abs(P[:, 2]); k = .75 + .3 * npr.random((n, 1))
    lump = 1 + .22 * np.sin(P[:, :1] * 5 + x) * np.cos(P[:, 1:2] * 6 + y)
    Q = P * k * lump * (r, r, h) + (x, y, z)
    scatter("shrub", Q, np.c_[npr.random(n) * .9 - .1, npr.normal(size=n) * .4, np.arctan2(-P[:, 0], P[:, 1])], .55 + .4 * npr.random(n), sprays, col)
for i in range(30):
    a = math.pi + i * math.pi / 29; shrub(21 * math.cos(a), -3 + 14 * math.sin(a), .4, 2.2 + rnd.random(), 2 + 1.6 * rnd.random(), 520)
# ——— ground
mesh("sand", [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)], sand)
edge = lambda s, y: 4.55 + .16 * math.sin(y * 1.3 + s) + .09 * math.sin(y * 3.7)
for s in (-1, 1):
    V, Fc = [], []; ys = np.arange(-30, 46, .5); xs = [0, .12, .5, 2, 6, 14, 40]
    for y in ys:
        e = edge(s, y) if y > -3.6 else edge(s, y) + (-3.6 - y) * 2.5 if y > -5.4 else 9.2
        for d in xs: V.append((s * (e + d), y, .035 * min(1, d / .12) + d * .07 + (.05 * math.sin(y * .7 + d) if d > 1 else 0)))
    k = len(xs)
    for j in range(len(ys) - 1):
        for i in range(k - 1):
            q = (j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i); Fc.append(q if s > 0 else q[::-1])
    mesh("lawn", V, Fc, soil, smooth=True)
mesh("lawn", [(-30, -40, .05), (30, -40, .05), (30, -10.5, .05), (-30, -10.5, .05)], [(0, 1, 2, 3)], soil)
tufts = collection("tufts", True)
for i in range(6):
    V, Fc = [], []
    for _ in range(46):
        px, py = .11 * rnd.gauss(0, 1), .11 * rnd.gauss(0, 1); h = .05 + .06 * rnd.random(); a = rnd.random() * tau; l = h * (.2 + .7 * rnd.random()); w = .0032
        cx, cy = math.cos(a), math.sin(a); o = len(V)
        V += [(px - cy * w, py + cx * w, 0), (px + cy * w, py - cx * w, 0), (px + cx * l * .4 + cy * w * .8, py + cy * l * .4 - cx * w * .8, h * .65), (px + cx * l * .4 - cy * w * .8, py + cy * l * .4 + cx * w * .8, h * .65), (px + cx * l, py + cy * l, h)]
        Fc += [(o, o + 1, o + 2, o + 3), (o + 3, o + 2, o + 4)]
    mesh("tuft", V, Fc, blade, tufts)
P = []
for s in (-1, 1):
    n = 105000; y = -12 + 34 * npr.random(n); d = 15 * npr.random(n) ** 1.35 - .05
    e = np.array([edge(s, v) if v > -3.6 else edge(s, v) + (-3.6 - v) * 2.5 if v > -5.4 else 9.2 for v in y])
    P.append(np.c_[s * (e + d), y, .03 * np.clip(d / .12, 0, 1) + np.maximum(d, 0) * .07 + np.where(d > 1, .05 * np.sin(y * .7 + d), 0)])
P = np.concatenate(P); n = len(P)
scatter("grass", P, np.c_[np.zeros((n, 2)), npr.random(n) * tau], .8 + .6 * npr.random(n), tufts)
# Dead leaves and small stones, off the court.
dl = collection("dead", True); m = Mat("dead"); dead = m.finish(m.ramp(m.node("ObjectInfo").outputs["Random"], (0, "#6d3f1c"), (.5, "#a8692c"), (1, "#c99a4a")), .8)
for i in range(4):
    V = []; Fc = []
    for sx in (1, -1):
        o = len(V); V += [(sx * x * .13, y * .13 - .06, .035 * abs(x) + .03 * (y - .4) ** 2 + .012 * rnd.random()) for x, y in half]; Fc += [tuple(o + k for k in (f if sx > 0 else f[::-1])) for f in tris]
    mesh("dead", V, Fc, dead, dl, True)
n = 420; s = np.sign(npr.random(n) - .5); X = np.where(npr.random(n) < .8, s * (2.75 + 2.3 * npr.random(n) ** 1.6), 9 * (npr.random(n) - .5)); Y = -4 + 21 * npr.random(n); ok = (np.abs(X) > 2.75) | (Y < -1.2)
P = np.c_[X, Y, np.full(n, .006)][ok]; n = len(P); scatter("fallen", P, np.c_[npr.normal(size=(n, 2)) * .25, npr.random(n) * tau], .6 + .6 * npr.random(n), dl)
# ——— the court
for s in (-1, 1):
    box(s * 2, 7.5, .004, .03, 15, .008, line, bevel=0)
    y = -1.05
    while y < 16:
        box(s * 2.62, y + 1.22, .13, .05, 2.41, .26, plank, rz=.004 * rnd.gauss(0, 1)); box(s * 2.7, y + .06, .13, .08, .08, .3, plank); y += 2.45
for y in (0, 15): box(0, y, .0045, 4.03, .03, .008, line, bevel=0)
for y in (-1.05, 16.06):
    for i in (-1, 1): box(i * 1.32, y, .13, 2.63, .05, .26, plank)
# ——— the pavilion
F0, Y0 = .66, -5.4
bend = lambda x: Y0 - 1.7 + .055 * x * x
def deck(x0, x1, y0, y1): box((x0 + x1) / 2, (y0 + y1) / 2, F0 / 2, x1 - x0, y1 - y0, F0, plaster); box((x0 + x1) / 2, (y0 + y1) / 2, F0 + .02, x1 - x0 + .06, y1 - y0 + .06, .06, stone)
for i in range(-14, 14):
    x = (i + .5) * .3; y = bend(x); box(x, y - 1.7, F0 / 2, .31, 3.5, F0, plaster, bevel=0); box(x, y - 1.68, F0 + .02, .31, 3.56, .06, stone, bevel=0)
    box(x, y - .12, F0 + 3.0, .31, .26, .3, white, bevel=0); box(x, y + .02, F0 + 2.82, .31, .06, .1, white, bevel=0)
for i in range(8):
    x = (i - 3.5) * 1.12; y = bend(x) - .1
    lathe([(.17, 0), (.17, .08), (.14, .1), (.15, .16), (.125, .2), (.12, 1.2), (.1, 2.5), (.12, 2.53), (.12, 2.58), (.16, 2.68), (.17, 2.7), (.17, 2.78)], x, y, F0 + .05, white)
arch = lambda x, w, z0, z1: [(x - w, z0), (x + w, z0), *((x + w * math.cos(t * math.pi / 14), z1 + w * math.sin(t * math.pi / 14)) for t in range(15))]
wall = cutout([(-7.6, 0), (7.6, 0), (7.6, 3.3), (-7.6, 3.3)], [arch(0, .48, .02, 2.0)] + [arch(x, .3, .75, 2.0) for x in (-6.3, -4.9, -2.9, -1.5, 1.5, 2.9, 4.9, 6.3)], .18, orange); wall.location = (0, -9.6, F0)
for x in (-6.3, -4.9, -2.9, -1.5, 1.5, 2.9, 4.9, 6.3):
    o = cutout(arch(x, .38, .67, 2.0), [arch(x, .3, .75, 2.0)], .24, white); o.location = (0, -9.55, F0)
box(0, -9.7, F0 + 1.2, 1., .06, 2.5, dark)
box(0, -9, F0 + 3.32, 15.4, 5, .06, boards, bevel=0) # ceiling
tiles = collection("tiles", True)
V, Fc = [], []; N = 8
for j, (y, k) in enumerate(((0, 1), (.46, .82))):
    for o in (1, .86):
        for i in range(N + 1): a = math.pi * i / N; V.append((.105 * k * o * math.cos(a), y, .075 * k * o * math.sin(a)))
for i in range(N): Fc += [(i, i + 1, i + 1 + 2 * N + 2, i + 2 * N + 2), (i, i + N + 1, i + N + 2, i + 1)]
mesh("tile", V, Fc, tile, tiles, True); TILES = []
def tiled(a, b, c, d, cols, rows):
    """Tiles on a slope: a, b the low edge, c, d the high one (c above a)."""
    a, b, c, d = map(Vector, (a, b, c, d)); P, R = [], []
    for i in range(cols):
        for j in range(rows):
            u = (i + .5) / cols; lo, hi = a.lerp(b, u), c.lerp(d, u); v = (hi - lo)
            q = lo + v * (j / rows) ; ax = v.normalized(); e = (b - a).normalized(); up = e.cross(ax).normalized()
            if up.z < 0: up = -up
            M = Matrix((ax.cross(up), ax, up)).transposed(); r = M.to_euler()
            P.append(q + up * (.03 + .012 * rnd.random())); R.append((r.x + .05 + .02 * rnd.gauss(0, 1), r.y, r.z + .025 * rnd.gauss(0, 1)))
    scatter("tiles", P, R, [1] * len(P), tiles); TILES.append((P, R, 1))
    v = [a, b, d, c]; mesh("under", [p - Vector((0, 0, .02)) for p in v], [(0, 1, 2, 3)], chair)
for i in range(-12, 12):
    x0, x1 = i * .36, (i + 1) * .36
    tiled((x0, bend(x0) + .45, F0 + 3.18), (x1, bend(x1) + .45, F0 + 3.18), (x0, -9.7, F0 + 4.75), (x1, -9.7, F0 + 4.75), 2, 11)
for s in (-1, 1):
    cx = s * 6.0; deck(cx - 1.75, cx + 1.75, Y0 - 4.3, Y0 + .35)
    box(cx + s * 1.68, Y0 - 2, F0 + 1.6, .2, 4.4, 3.2, plaster)
    for e in (-1.62, 1.62): box(cx + e, Y0 + .2, F0 + 1.55, .26, .26, 3.05, white); box(cx + e, Y0 + .2, F0 + .1, .34, .34, .2, white); box(cx + e, Y0 + .2, F0 + 3.0, .36, .36, .1, white)
    # Gable in white boards, each with a pointed foot.
    H, W = 1.45, 2.15; w = .145; k = int(2 * W / w)
    for i in range(k):
        x = -W + (i + .5) * w; t = H * (1 - abs(x) / W)
        o = cutout([(-w * .47, -.12), (0, -.2), (w * .47, -.12), (w * .47, max(0, t - .07 * (1 if x > 0 else -1))), (-w * .47, max(0, t + .07 * (1 if x > 0 else -1)))], [], .03, boards); o.location = (cx + x, Y0 + .5, F0 + 3.14)
    box(cx, Y0 + .46, F0 + 3.16, 4.3, .1, .16, white)
    for e in (-1, 1):
        o = box(cx + e * 1.13, Y0 + .6, F0 + 3.14 + H / 2 + .09, 2.75, .06, .2, white); o.rotation_euler[1] = e * math.atan2(H, W)
        for y in np.arange(Y0 - 4.2, Y0 + .7, .62):
            o = box(cx + e * 1.15, y, F0 + 3.14 + H / 2 + .03, 2.7, .08, .1, chair); o.rotation_euler[1] = e * math.atan2(H, W)
        lo, hi = F0 + 3.06, F0 + 3.14 + H + .12
        tiled((cx + e * 2.42, Y0 + .72, lo - .02), (cx + e * 2.42, Y0 - 4.6, lo - .02), (cx, Y0 + .72, hi), (cx, Y0 - 4.6, hi), 25, 6)
    P = [(cx, Y0 + .7 - .4 * j, F0 + 3.14 + H + .17) for j in range(14)]; scatter("ridge", P, [(0, 0, math.pi)] * 14, [1.35] * 14, tiles); TILES.append((P, [(0, 0, math.pi)] * 14, 1.35))
    # Balustrade and steps.
    bx = cx + s * .55
    box(bx, Y0 + .2, F0 + .86, 2.2, .24, .1, white); box(bx, Y0 + .2, F0 + .1, 2.2, .2, .1, white)
    for i in range(9): lathe([(.055, 0), (.055, .04), (.035, .07), (.075, .22), (.07, .3), (.035, .5), (.04, .56), (.055, .6), (.055, .66)], bx + (i - 4) * .235, Y0 + .2, F0 + .15, white, n=16)
    for i in range(4): box(s * 4.75, Y0 + .42 + i * .32, F0 * (4 - i) / 10, 1.15, .36, F0 * (4 - i) / 5, stone, bevel=.015)
    for e in (-.65, .65):
        o = cutout([(-.1, 0), (1.6, 0), (1.6, .16), (.0, F0 + .06), (-.1, F0 + .06)], [], .14, plaster); o.rotation_euler = (math.pi / 2, 0, math.pi / 2); o.location = (s * 4.75 + e, Y0 + .25, 0)
# ——— barriers with their banners
def sheet(name, w, h, sag=.0, wave=.02):
    nx, nz = 40, 8; V = []; Fc = []; uv = []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz; V.append(((u - .5) * w, wave * math.sin(u * 19 + v * 2 + w) * (.4 + v * .6), (v - .5) * h - sag * 4 * u * (1 - u)))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; Fc.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(name, V, Fc, cloth(name), smooth=True); l = o.data.uv_layers.new()
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): l.data[li].uv = ((vi % (nx + 1)) / nx, (vi // (nx + 1)) / nz)
    return o
def barrier(x, y, turn, name):
    o = sheet(name, 1.98, .5, 0, .012); o.location = (x, y + (.04 if turn else -.04), .58); o.rotation_euler[2] = math.pi if turn else 0
    for z in (1.06, .2): r = lathe([(.018, -1.04), (.018, 1.04)], x, y, z, metal, n=10); r.rotation_euler[1] = math.pi / 2
    for i in range(-8, 9): lathe([(.018 if abs(i) == 8 else .007, .06 if abs(i) == 8 else .2), (.018 if abs(i) == 8 else .007, 1.06)], x + i * .128, y, 0, metal, n=8)
    for e in (-.95, .95): r = lathe([(.018, -.24), (.018, .24)], x + e, y, .02, metal, n=8); r.rotation_euler[0] = math.pi / 2
for i, name in enumerate(["mineur", "terril", "kasse"]): barrier((i - 1) * 2.12, -1.55, True, name)
barrier(4.3, -1.75, True, "galerie"); barrier(-4.3, -1.75, True, "grisou")
o = sheet("title", 6.6, .82, .12, .03); o.location = (0, -3.6, 5.05); o.rotation_euler[2] = math.pi
rope = lambda a, b: (lambda cu: (setattr(cu, "dimensions", "3D"), setattr(cu, "bevel_depth", .008), cu.splines.new("POLY"), cu.splines[0].points.add(1), [setattr(p, "co", (*q, 1)) for p, q in zip(cu.splines[0].points, (a, b))], cu.materials.append(dark), link(bpy.data.objects.new("rope", cu))))(bpy.data.curves.new("rope", "CURVE"))
for s in (-1, 1): rope((s * 3.3, -3.6, 5.46), (s * 9.4, -2.2, 6.1)); rope((s * 3.3, -3.6, 4.64), (s * 9.4, -2.2, 5.1))
# ——— flower beds
fl = collection("flowers", True)
for i, colr in enumerate(("#c01226", "#d8283a", "#e23b2e", "#f0b020", "#f5d040")):
    m = Mat("petal%d" % i); mt = m.finish(colr, .5, **{"Subsurface Weight": .15, "Subsurface Scale": .01}); V = []; Fc = []
    for ring_, (k, r, h) in enumerate(((7, .045, .012), (6, .032, .026), (4, .018, .034))):
        for j in range(k):
            a = j * tau / k + ring_ * .5; o = len(V); c_, s_ = math.cos(a), math.sin(a)
            V += [(0, 0, h * .3), (r * .7 * c_ - r * .42 * s_, r * .7 * s_ + r * .42 * c_, h), (r * c_, r * s_, h * 1.1), (r * .7 * c_ + r * .42 * s_, r * .7 * s_ - r * .42 * c_, h)]; Fc.append((o, o + 1, o + 2, o + 3))
    mesh("flower%d" % i, V, Fc, mt, fl, True)
sets = [collection("reds", True), collection("golds", True)]
for i, o in enumerate(list(fl.objects)): sets[0 if i < 3 else 1].objects.link(o)
small = collection("small", True); lf2 = foliage("bed", "#6f9a35", "#2f5a1c")
for i in range(4): spray(rnd, lf2, small, 12, .2, .07)
for k, (x, y, long) in enumerate([(-4.95, 1.2, 1.9), (-5.0, 13.6, 2.3), (5.05, .1, 1.8), (5.0, 11.9, 1.6), (-4.95, 7.1, 1.4), (5.05, 6.9, 1.2), (-3.6, -4.6, 1.2), (3.6, -4.6, 1.2)]):
    n = int(330 * long); a = npr.random(n) * tau; d = np.sqrt(npr.random(n)); X = x + .42 * d * np.cos(a); Y = y + long / 2 * d * np.sin(a); Z = .06 + .24 * (1 - d ** 2)
    scatter("bed", np.c_[X, Y, Z], np.c_[npr.random(n) * .8, npr.normal(size=n) * .4, npr.random(n) * tau], .8 + .5 * npr.random(n), small)
    q = npr.random(n) < .55; j = q.sum(); scatter("bloom", np.c_[X, Y, Z + .09 + .06 * npr.random(n)][q], np.c_[npr.normal(size=(j, 2)) * .5, npr.random(j) * tau], .9 + .6 * npr.random(j), sets[k % 2])
exec(open(os.path.join(HERE, "arcades.py")).read())
# ——— light: a summer afternoon, sun on the side and a little behind the player
sun = bpy.data.lights.new("sun", "SUN"); sun.energy, sun.angle, sun.color = 11, .012, (1, .88, .7)
o = link(bpy.data.objects.new("sun", sun)); o.rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; T = w.node_tree; bg = T.nodes["Background"]
tc = T.nodes.new("ShaderNodeTexCoord"); se = T.nodes.new("ShaderNodeSeparateXYZ"); T.links.new(tc.outputs["Generated"], se.inputs[0]); rp = T.nodes.new("ShaderNodeValToRGB"); T.links.new(se.outputs[2], rp.inputs[0])
rp.color_ramp.elements[0].color = (.86, .93, 1, 1); rp.color_ramp.elements[1].position = .7; rp.color_ramp.elements[1].color = (.22, .47, .95, 1); T.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.35
sc.render.engine = "CYCLES"; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.use_fast_gi = True; sc.cycles.ao_bounces_render = 2; w.light_settings.distance = 6; sc.cycles.transparent_max_bounces = 8; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.sample_clamp_indirect = 6
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = 1.0
lit = bpy.data.collections.new("casts")
for c in bpy.context.scene.collection.children:
    if c.name.startswith("near"): lit.children.link(c)
for ob in sc.collection.objects:
    if ob.type != "LIGHT": lit.objects.link(ob)
def camera(x, y, z, yaw, pitch, fov):
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); o = link(bpy.data.objects.new("c", cam))
    o.location = (x, y, z); o.rotation_euler = (math.pi / 2 - pitch, 0, -yaw); sc.camera = o; return o
def render(path, w, h, samples):
    sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = w, h, samples; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print("render", path, round(time.time() - t), "s", flush=True)

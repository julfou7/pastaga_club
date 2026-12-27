"""The Vieux-Port on the day of a big contest: a court of sand laid on the quay, stands on the left and low ones on the
right, and across the water the long pale fronts, the boats and the Bonne Mère. Metres, in the frame of the court: x to
the right, y from the first circle. Rows and seats are also in lib/port.js: change them in both places."""
import sys, os, time; HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path[:0] = [HERE, os.path.join(HERE, "..", "candou")]
from matters import *; import pine as pines; from harbour import *
from mathutils import noise
sc = reset(); rnd = random.Random(1899); npr = np.random.default_rng(13)
SUN = Vector((.62, -.56, .56)).normalized()   # a late afternoon in summer: over the water, on the right, behind the player
NIGHT = bool(os.environ.get("NIGHT"))   # the same evening, two hours later: floodlights on the court
near, far = collection("near"), collection("far")
town = Town(NIGHT); stone = worn("stone", "#d9c4a0", "#bfa67f", .9, "#6f5f48", .55, 2.2, .008); pale = worn("pale", "#ece0c6", "#d8c8a6", .85, "#8c7a5e", .45, 2)
beam = wood("beam", "#a9703c", "#7f4d27", (12, 1, 12)); plank = wood("plank", "#c08a4e", "#955f31", (12, 1, 12), .6); iron = paint("ironwork", "#24413f", .5, "#7a5a3c", .5); rope = flat("rope", "#cdb88f", .9)
blue = paint("blue", "#1f6fa3", .55); yellow = paint("yellow", "#e5a526", .55); white = paint("white", "#f3ecdc", .55, "#b8ab93", .3); red = paint("red", "#c5402c", .55); steel = flat("steel", "#a9b0b4", .35, Metallic=.9); dark = flat("dark", "#28221e", .8); zinc = flat("zinc", "#9da4a6", .4, Metallic=.7)
line = Mat("line"); line = line.finish(line.mix(line.ramp(line.noise(26, 6, .75, co=place(line)), (.42, 0.), (.6, 1.)), "#cdb48e", "#fbf5e6"), .9)
# ——— ground, quay, water. The sand only covers the court: around it, the granite of the quay.
EDGE_X, EDGE_Y = 11, 24
soil = earth(); V, Fc = [], []; nx, ny = 54, 180
for j in range(ny + 1):
    for i in range(nx + 1): x, y = -2.7 + 5.4 * i / nx, -1.2 + 17.4 * j / ny; V.append((x, y, .012))
mesh("earth", V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], soil, near, True)
paving = slabs("paving", "#c3bbab", "#aea594", "#6f6758", 1.2, .6, bump=.004); curb = worn("curb", "#d6cbb5", "#bfb39b", .85, "#75664f", .5, 1.6, .006)
mesh("paving", [(-60, -90, 0), (EDGE_X, -90, 0), (EDGE_X, EDGE_Y, 0), (-60, EDGE_Y, 0)], [(0, 1, 2, 3)], paving, near)
for x in np.arange(-14, EDGE_X, 1.5): box(x, EDGE_Y + .2, -.12, 1.48, .62, .34, curb, near, 0, .03)
for y in np.arange(-40, EDGE_Y, 1.5): box(EDGE_X + .2, y, -.12, .62, 1.48, .34, curb, near, 0, .03)
box(-2, EDGE_Y + .35, -2, 26, .3, 3.6, stone, near, 0, 0); box(EDGE_X + .35, -8, -2, .3, 64.8, 3.6, stone, near, 0, 0)
water = sea(); mesh("sea", [(-400, 24.4, SEA), (900, 24.4, SEA), (900, 900, SEA), (-400, 900, SEA)], [(0, 1, 2, 3)], water, far); mesh("sea", [(11.4, -300, SEA), (900, -300, SEA), (900, 24.4, SEA), (11.4, 24.4, SEA)], [(0, 1, 2, 3)], water, far)
for x, y in ((-5.5, 23.2), (1.6, 23.2), (8, 23.2), (10.2, 17), (10.2, 9), (10.2, 1)):
    lathe([(.2, 0), (.2, .04), (.13, .1), (.11, .3), (.12, .36), (.2, .42), (.21, .5), (.14, .56), (.0, .58)], x, y, 0, iron, near)
    b = Build(); a = Vector((x, y, .3)); t = Vector((x + (2 if x > 9 else .5), y + (.4 if x > 9 else 2.4), -1.1)); q = [a.lerp(t, u) - Vector((0, 0, .5 * math.sin(u * math.pi) * .6)) for u in np.linspace(0, 1, 9)]
    for p1, p2 in zip(q, q[1:]): b.tube(p1, p2, .022, .022, rope, 6)
    for k in range(3): b.turned([(.15, 0), (.16, .02), (.15, .045)], x, y, .1 + .045 * k, rope, 16)
    b.done(col=near, smooth=True)
# ——— the court, inside its white boards
board = worn("board", "#f4f0e6", "#e3dccd", .6, "#9b8d76", .5, 3)
for s in (-1, 1):
    box(s * 2, 7.5, .017, .024, 15, .008, line, near, bevel=0)
    for i in range(7):
        y = -1.15 + 2.46 * (i + .5); box(s * 2.62, y, .135, .045, 2.44, .27, board, near, .003 * rnd.gauss(0, 1), .008)
        for q in (-1, 0, 1): box(s * 2.68, y + q, .11, .05, .06, .22, plank, near)
for y in (0, 15): box(0, y, .0175, 4.02, .024, .008, line, near, bevel=0)
for y in (-1.15, 16.07):
    for i in (-1, 1): box(i * 1.31, y, .135, 2.6, .045, .27, board, near, 0, .008)
# ——— tables under their parasols
glass = flat("glass", "#dfeaea", .05, **{"Transmission Weight": .9, "IOR": 1.4}); anis = flat("anis", "#efe3a0", .1, **{"Transmission Weight": .35, "IOR": 1.35}); water_ = flat("carafe", "#cfe3e8", .05, **{"Transmission Weight": .85, "IOR": 1.33})
def cloth(name, path):
    m = Mat(name, "UV"); return m.finish(m.image(path, m.co).outputs[0], .7)
def drinks(x, y, z, n=2):
    for k in range(n):
        a = k * tau / n + rnd.random(); gx, gy = x + .26 * math.cos(a), y + .26 * math.sin(a); lathe([(.028, 0), (.03, .005), (.036, .13), (.033, .13), (.028, .01)], gx, gy, z, glass, near, 16); lathe([(.026, 0), (.031, .085), (.0, .086)], gx, gy, z + .01, anis, near, 16)
    lathe([(.05, 0), (.055, .02), (.05, .14), (.026, .19), (.034, .25), (.03, .25), (.022, .19), (.045, .13)], x, y, z, water_, near, 18)
def table(x, y, colr, top=True):
    lathe([(.0, 0), (.33, 0), (.345, .012), (.33, .03), (.0, .03)], x, y, .73, colr, near, 36); lathe([(.21, 0), (.2, .02), (.03, .05), (.024, .7), (.09, .72)], x, y, .01, iron, near, 20)
def chair(x, y, turn, colr):
    b = Build(); b.box(0, 0, .44, .4, .4, .02, colr)
    for i in range(5): b.box(-.15 + .075 * i, -.205, .56, .035, .012, .28, colr)
    b.box(0, -.205, .82, .4, .016, .05, colr); b.box(0, -.205, .54, .4, .016, .04, colr)
    for a in (-1, 1): b.tube((a * .19, -.19, .44), (a * .2, -.21, .86), .011, .011, colr); b.tube((a * .19, .18, .44), (a * .21, -.24, 0), .011, .011, colr); b.tube((a * .19, -.18, .44), (a * .21, .24, 0), .011, .011, colr)
    b.done((x, y, 0), turn, col=near, name="chair")
def parasol(x, y, c1, c2, high=2.62, r=1.45, n=8, valance=None):
    lathe([(.29, 0), (.29, .07), (.2, .1), (.045, .12), (.045, .4)], x, y, 0, iron, near, 24); lathe([(.021, 0), (.021, high + .06), (.03, high + .07), (.0, high + .14)], x, y, 0, plank, near, 12)
    b = Build()
    for k in range(n):
        a0, a1 = k * tau / n, (k + 1) * tau / n; m = c1 if k % 2 else c2; g = 6
        for i in range(g):
            for j in range(4):
                def at(u, v):
                    a = a0 + (a1 - a0) * u; rr = r * v * (1 - .055 * math.sin(math.pi * u) * v); return (x + rr * math.cos(a), y + rr * math.sin(a), high - .52 * v ** 1.12 - .035 * math.sin(math.pi * u) * v)
                p = [at((i + p_) / g, (j + q_) / 4) for p_, q_ in ((0, 0), (1, 0), (1, 1), (0, 1))]; b.faces(p, [(0, 3, 2, 1)], m)
            p = at(i / g, 1), at((i + 1) / g, 1); w_ = .16 + .02 * math.sin(i * 2.1); b.faces([p[0], p[1], (p[1][0], p[1][1], p[1][2] - w_), (p[0][0], p[0][1], p[0][2] - w_)], [(0, 3, 2, 1)], m)
        a = a0; b.tube((x, y, high - .06), (x + r * .98 * math.cos(a), y + r * .98 * math.sin(a), high - .55), .009, .007, plank, 5); b.tube((x, y, high - .85), (x + r * .55 * math.cos(a), y + r * .55 * math.sin(a), high - .33), .007, .007, plank, 5)
    b.done(col=near, name="parasol", smooth=True)
canvas = lambda n, c: (lambda m: (lambda b_, t: (m.L.new(m.node("MixShader", {0: .35, 1: b_.outputs[0], 2: t.outputs[0]}).outputs[0], m.out.inputs[0]), m.m)[1])(m.node("BsdfPrincipled", {"Base Color": c, "Roughness": .85}), m.node("BsdfTranslucent", {"Color": c})))(Mat(n))
cy, cb, cw, cr = canvas("canvas-y", "#efb02c"), canvas("canvas-b", "#2a78ad"), canvas("canvas-w", "#f6efdf"), canvas("canvas-r", "#c94a32")
for x, y, c in ((4.5, 13.2, cy), (6.9, 14.6, cb)): parasol(x, y, c, cw); table(x, y, yellow if x < 5 else blue); drinks(x, y, .76)
# ——— the stands: the same rows as in lib/port.js
seatm = [flat("seat%d" % i, c, .45) for i, c in enumerate(("#5d6b62", "#66746a", "#56635b"))]; deckm = worn("deckm", "#8f8f8a", "#7c7c78", .8, "#55524b", .5, 3); tube_ = flat("scaffold", "#a4a9ab", .4, Metallic=.8)
STEP = dict(first=3.5, depth=.78, rise=.4, low=.42); STANDS = [("left", -1, 6, -1.4, 14.6), ("right", 1, 3, -1.4, 10.4), ("end", 0, 5, -9.6, -3.5)]; END = dict(first=18.9, low=.62)
def seat(b, M, m):
    """A shell of plastic, folded over its two feet. It faces -y."""
    pr = [(-.2, .44), (-.19, .46), (-.02, .43), (.14, .45), (.19, .52), (.235, .82), (.24, .85)]; V = []
    for sx in (-1, 1): V += [M @ Vector((sx * .215, y, z - .44)) for y, z in pr]
    k = len(pr); b.faces(V, [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], m); b.faces([p - (M.to_3x3() @ Vector((0, .0, .02))) for p in V], [(i, k + i, k + i + 1, i + 1) for i in range(k - 1)], m)
def stand(side, count, a, e):
    b = Build(); lo, d, r = (END if not side else STEP)["low"], STEP["depth"], STEP["rise"]; first = END["first"] if not side else STEP["first"]
    def P(along, out, z): return Vector((along, first + out, z)) if not side else Vector((side * (first + out), along, z))
    turn = 0 if not side else (-math.pi / 2 if side > 0 else math.pi / 2)
    for row in range(count):
        z = lo + row * r; top = z - .42; c = P((a + e) / 2, row * d + .06, 0); w, t = e - a, d
        if top > .05: b.box(c.x, c.y, top - .05, w if not side else t, t if not side else w, .05, deckm); f = P((a + e) / 2, row * d - .33, 0)
        if row: b.box(f.x, f.y, top - .4, w if not side else .02, .02 if not side else w, .4, deckm)
        n = int((e - a - .5) / .58) + 1
        for i in range(n):
            if i % 10 == 9: continue
            q = P(a + .45 + i * .58, row * d, z); seat(b, Matrix.Translation(q) @ Matrix.Rotation(turn, 4, "Z"), seatm[rnd.randrange(3)])
    for u in np.arange(a, e + .1, (e - a) / round((e - a) / 2)):
        for row in range(0, count, 1): b.tube(P(u, row * d + .3, 0), P(u, row * d + .3, max(.05, lo + row * r - .45)), .024, .024, tube_, 6)
        b.tube(P(u, 0, .05), P(u, count * d, lo + (count - 1) * r - .5), .02, .02, tube_, 5); b.tube(P(u, count * d - .3, 0), P(u, count * d - .3, lo + count * r + .5), .024, .024, tube_, 6)
    for k in (.25, .65, 1.05): b.tube(P(a, count * d - .3, lo + (count - 1) * r - .42 + k), P(e, count * d - .3, lo + (count - 1) * r - .42 + k), .02, .02, tube_, 6)
    for u in (a, e):
        for k in (.55, 1.0): b.tube(P(u, -.2, lo + k - .42), P(u, count * d - .3, lo + (count - 1) * r + k - .42), .02, .02, tube_, 6)
        for row in range(0, count + 1, 2): b.tube(P(u, row * d - .2, 0), P(u, row * d - .2, lo + row * r + .55 - (.2 if row else 0)), .02, .02, tube_, 6)
    b.done(col=near, name="stand")
for _, side, count, a, e in STANDS: stand(side, count, a, e)
# ——— the quay on the left: long houses of pale stone, their awnings, and the bar at the corner
def house(y0, w, floors, wall, shut, **k): b, top = front(town, rnd, w, floors, wall, shut, near=True, **k); b.done((-24, y0, 0), math.pi / 2, col=near, name="house"); return top
pale_ = [town.walls[i] for i in (3, 7, 5, 1)]
for y0, w, f, i, j, aw in ((-32, 22, 4, 0, 3, None), (-10, 21, 4, 1, 1, (cb, cw)), (11, 12, 4, 2, 0, (cr, cw))): house(y0, w, f, pale_[i], town.shut[j], awning=aw)
for k, (x, y) in enumerate(((-20.6, 12.4), (-20.4, 15.6), (-20.8, 18.8), (-20.5, 22))):
    parasol(x, y, cr, cw, 2.5, 1.3); table(x, y, white); drinks(x, y, .76)
    for a in (.4, 2.4, 4.4): chair(x + .62 * math.cos(a), y + .62 * math.sin(a), a + math.pi / 2, red)
# ——— signs. Names invented, and checked on the web.
def panel(x, y, z, w, h, path, turn=0, back=blue, legs=True):
    o = mesh("panel", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], cloth("sign-" + os.path.basename(path), path), near); l = o.data.uv_layers.new()
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = uv
    o.location, o.rotation_euler[2] = (x, y, z), turn; d = Vector((math.sin(turn), -math.cos(turn), 0)); q = Vector((x, y, z)) - d * .022; box(*q, w + .06, .035, h + .06, back, near, turn, .008)
    if legs:
        for e in (-1, 1): p = q + Vector((math.cos(turn), math.sin(turn), 0)) * e * w * .42; box(p.x, p.y, (z - h / 2) / 2, .05, .05, z - h / 2, plank, near, turn)
TEX = os.path.join(HERE, "tex", "")
panel(-23.86, 17, 3.42, 9, .72, TEX + "bar.png", math.pi / 2, town.dark, False)
def sheet(name, w, h, wave=.02, sag=0):
    nx, nz = 40, 8; V, Fc = [], []
    for j in range(nz + 1):
        for i in range(nx + 1): u, v = i / nx, j / nz; V.append(((u - .5) * w, wave * math.sin(u * 19 + v * 2 + w) * (.4 + v * .6), (v - .5) * h - sag * 4 * u * (1 - u)))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; Fc.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(name, V, Fc, cloth("cloth-" + name, TEX + name + ".png"), near, True); l = o.data.uv_layers.new()
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): l.data[li].uv = ((vi % (nx + 1)) / nx, (vi // (nx + 1)) / nz)
    return o
# Low covers at the far end: the water and the hill stay in sight above them.
for i, name in enumerate(("savon", "cagnard", "navettes")):
    x = (i - 1) * 2.12; o = sheet(name, 2.06, .62, .012); o.location = (x, 16.62, .37); b = Build()
    for z in (.06, .7): b.tube((x - 1.05, 16.66, z), (x + 1.05, 16.66, z), .018, .018, tube_, 8)
    for q in (-1.05, 1.05): b.tube((x + q, 16.66, 0), (x + q, 16.66, .72), .018, .018, tube_, 8); b.tube((x + q, 16.5, .02), (x + q, 16.95, .02), .018, .018, tube_, 6)
    b.done(col=near, name="barrier")
def feather(x, y, name, high=4.9, turn=0):
    """A tall curved flag on its bent pole, with the words running up."""
    b = Build(); pole = [Vector((0, 0, 0)), Vector((0, 0, high * .72)), Vector((.06, 0, high * .86)), Vector((.22, 0, high * .96)), Vector((.5, 0, high)), Vector((.74, 0, high * .985))]
    for p, q in zip(pole, pole[1:]): b.tube(p, q, .02, .015, dark, 6)
    b.box(0, 0, 0, .5, .5, .05, iron); b.done((x, y, 0), turn, col=near, name="pole")
    V, Fc, uv = [], [], []; nz = 24
    for j in range(nz + 1):
        v = j / nz; z = .55 + (high - .57) * v; e = .02 if v < .7 else .02 + .7 * ((v - .7) / .3) ** 2.2; wide = .8 * min(1, .55 + v * .9)
        for i in range(7): u = i / 6; V.append((e + (max(.04, wide - e)) * u, .06 * math.sin(v * 6 + u * 3) * u, z - .1 * u)); uv.append((v, 1 - (e + (wide - e) * u) / .8))
    for j in range(nz):
        for i in range(6): a = j * 7 + i; Fc.append((a, a + 1, a + 8, a + 7))
    o = mesh("feather", V, Fc, cloth("feather-" + name, TEX + "tall-" + name + ".png"), near, True); l = o.data.uv_layers.new()
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): l.data[li].uv = uv[vi]
    o.location, o.rotation_euler[2] = (x, y, 0), turn
for x, y, name, t in ((-3.15, 17.6, "yellow", .2), (4.15, 17.7, "blue", .1), (5.5, 18.2, "yellow", .15), (6.6, 11.6, "blue", -.2), (-9.4, 16.2, "blue", .3), (7.6, 19.8, "red", .1)): feather(x, y, name, 4.9 if abs(x) < 7 else 5.3, t)
def flag(x, y, high, m1, m2, k=6, turn=.4):
    lathe([(.05, 0), (.045, high * .5), (.032, high), (.05, high + .01), (.0, high + .08)], x, y, 0, white, near, 10); b = Build(); w_, h_ = 1.7, 1.1; nu = 24
    for r in range(k):
        for i in range(nu):
            def at(u, v): return (u * w_ * math.cos(turn), u * w_ * math.sin(turn) + .16 * math.sin(u * 7 + v * 1.2) * u, high - .1 - v * h_ - .35 * u * u)
            b.faces([at(i / nu, r / k), at((i + 1) / nu, r / k), at((i + 1) / nu, (r + 1) / k), at(i / nu, (r + 1) / k)], [(0, 1, 2, 3)], m1 if r % 2 else m2)
    b.done((x, y, 0), 0, col=near, name="flag", smooth=True)
flag(-10.4, 19.5, 6.6, yellow, red); flag(8.8, 21.4, 6.2, blue, white, 4, .3); flag(-10.8, 9, 6.8, white, blue, 4, .5)
lampm = glow("lampm", "#fff4dc", 60) if NIGHT else white
def truss(x, y, high, way=-1):
    """`way`: -1 lights towards the first circle, 1 away from it."""
    b = Build(); r = .15
    for sx in (-1, 1):
        for sy in (-1, 1): b.tube((x + sx * r, y + sy * r, 0), (x + sx * r, y + sy * r, high), .024, .024, tube_, 6)
    k = int(high / .36)
    for i in range(k):
        z0, z1 = i * high / k, (i + 1) * high / k; f = 1 if i % 2 else -1
        for sx, sy, ex, ey in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)): b.tube((x + sx * r, y + sy * r, z0 if f > 0 else z1), (x + ex * r, y + ey * r, z1 if f > 0 else z0), .011, .011, tube_, 4)
    b.box(x, y, 0, .8, .8, .06, iron)
    if way:
        for q in (-.62, -.21, .21, .62): b.box(x + q, y + .22 * way, high - .1, .3, .22, .3, dark, -.5 * way); b.box(x + q, y + .345 * way, high - .06, .25, .02, .22, lampm, -.5 * way)
        b.box(x, y, high + .02, 1.7, .08, .08, tube_)
        for k_ in range(3): b.box(x, y + .3 * way, high - 1.0 - .34 * k_, .5, .3, .32, dark, -.08 * way * k_)
    b.done(col=near, name="truss")
for x, y, way in ((-3.05, 18.0, -1), (7.0, 17.2, -1), (7.2, -6.2, 1), (-6.8, -3.9, 1)): truss(x, y, 5.4, way)   # also in lib/port.js
def mast(x, y):
    """The tall grey masts of the quay, with their four lamps."""
    lathe([(.16, 0), (.15, 3), (.11, 9), (.07, 14), (.0, 14.1)], x, y, 0, iron, near, 14); b = Build()
    for i in range(4): z = 8.2 + .62 * i; b.tube((x, y, z), (x + .55, y - .2, z + .1), .035, .035, iron, 6); b.turned([(.0, 0), (.13, .02), (.17, .2), (.1, .3), (.0, .32)], x + .66, y - .22, z - .05, iron, 12)
    b.done(col=near, name="mast")
mast(-11.4, 14); mast(-12.2, 26.5) if False else None; mast(9.6, 20.6)
# A camera on its tripod, and the referee's chair.
b = Build(); cx, cy_ = 3.55, 15.7
for a in (.4, 2.5, 4.6): b.tube((cx, cy_, 1.35), (cx + .42 * math.cos(a), cy_ + .42 * math.sin(a), 0), .02, .014, dark, 6)
b.box(cx, cy_, 1.38, .17, .5, .24, dark); b.tube((cx, cy_ - .25, 1.5), (cx, cy_ - .52, 1.5), .075, .09, dark, 14); b.box(cx, cy_ + .1, 1.62, .1, .2, .07, dark); b.box(cx - .13, cy_ + .16, 1.55, .05, .12, .1, dark); b.done(col=near, name="camera", smooth=True)
# ——— lifebuoy, crates and nets
flags = [flat(f"flag{i}", c, .8) for i, c in enumerate(("#cf3f2d", "#f4ecd9", "#e9a92c", "#22699b", "#f4ecd9"))]
def garland(a, b, sag, n):
    b_ = Build(); a, b = Vector(a), Vector(b); q = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * i / n * (1 - i / n))) for i in range(n + 1)]
    for i, (p1, p2) in enumerate(zip(q, q[1:])):
        b_.tube(p1, p2, .006, .006, rope, 4); d = p2 - p1; u = p1 + d * .12; v = p1 + d * .88; b_.faces([u, v, (u + v) / 2 + Vector((0, .05 * math.sin(i * 1.7), -.32))], [(0, 1, 2)], flags[i % 5])
    b_.done(col=near, name="garland")
b = Build(); R0 = .3; X0, Y0 = 6.4, 22.4
for k in range(24):
    a0, a1 = k * tau / 24, (k + 1) * tau / 24; b.tube((X0 + R0 * math.cos(a0), Y0, 1.25 + R0 * math.sin(a0)), (X0 + R0 * math.cos(a1), Y0, 1.25 + R0 * math.sin(a1)), .062, .062, red if k % 6 < 2 else white, 10)
b.box(X0, Y0 + .07, 0, .07, .07, 1.7, plank); b.done(col=near, name="buoy", smooth=True)
def crate(x, y, z, turn, m):
    b = Build()
    for s in (-1, 1):
        for k in range(3): b.box(0, s * .19, .03 + .09 * k, .6, .014, .075, m); b.box(s * .3, 0, .03 + .09 * k, .014, .38, .075, m)
        for t in (-1, 1): b.box(s * .28, t * .175, 0, .035, .035, .29, m)
    for k in range(5): b.box(-.24 + .12 * k, 0, .01, .1, .38, .012, m)
    b.done((x, y, z), turn, col=near, name="crate")
for x, y, z, t, m in ((-1.6, 22.6, 0, .1, plank), (-1.55, 22.58, .3, -.05, blue), (-.9, 22.7, 0, .3, plank)): crate(x, y, z, t, m)
net = flat("net", "#3d7f86", .95); b = Build()
for k in range(300):
    a, d = rnd.random() * tau, rnd.random() ** .6; p = Vector((3.6 + .55 * d * math.cos(a), 22.6 + .4 * d * math.sin(a), .03 + .33 * (1 - d) + .03 * rnd.random())); q = p + Vector((rnd.gauss(0, .16), rnd.gauss(0, .13), rnd.gauss(0, .05))); q.z = max(q.z, .02); b.tube(p, q, .007, .007, net, 4)
for k in range(9): a = rnd.random() * tau; b.turned([(.0, 0), (.05, .02), (.06, .05), (.05, .08), (.0, .1)], 3.6 + .45 * math.cos(a), 22.6 + .33 * math.sin(a), .12, flat(f"cork{k}", "#d98a3a", .8), 10)
b.done(col=near, name="net")
# Small grit, in drifts, on the sand and spilled over the boards.
grits = collection("grits", True); gm = Mat("grit"); gm = gm.finish(gm.ramp(gm.node("ObjectInfo").outputs["Random"], (0, "#7d6a55"), (.4, "#b7a184"), (.8, "#d9c8a8"), (1, "#efe4cc")), .9)
for i in range(6):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); o = bpy.context.object; o.name = "gritstone"
    for v in o.data.vertices: v.co *= .75 + .5 * rnd.random(); v.co.z *= .7
    o.data.materials.append(gm); [c.objects.unlink(o) for c in list(o.users_collection)]; grits.objects.link(o)
n = 120000; X, Y = -2.6 + 5.2 * npr.random(n), -1.1 + 17 * npr.random(n); d = np.array([noise.noise(Vector((a * .9, b_ * .7, 2))) for a, b_ in zip(X, Y)]); ok = npr.random(n) < np.clip(.22 + 1.7 * d, .07, 1); G = np.c_[X, Y, np.full(n, .012)][ok]; k = len(G); scatter("grit", G, npr.random((k, 3)) * 6, .0018 + .0022 * npr.random(k) ** 3.2, grits, near)
# ——— two umbrella pines on the quay. Their shade falls on the court in pools.
skin = pines.bark(); green = pines.needles(); tufts = collection("tufts", True); crowns = collection("crowns")
for i in range(5): pines.tuft(rnd, green, tufts)
CROWN, WOODS = [], []
for x, y, seed, lean, k in ((8.7, 7.2, 5, (-1.5, -.4), 1.05), (7.3, -5.2, 14, (-1.2, .5), 1.05)):
    lines, P, U = pines.pine(seed, 6.2, lean, wide=3.9); P = np.array((x, y, 0)) + P * k; ln = [[(Vector((x, y, 0)) + q * k, r * k) for q, r in pts] for pts in lines]; WOODS.append(ln)
    pines.wood_of("pine", ln, skin, crowns); g = P - np.array(SUN)[None] * (P[:, 2:] / SUN.z)
    lit = np.array([noise.noise(Vector((a * .55, b_ * .4, 5))) + .5 * noise.noise(Vector((a * 1.7, b_ * 1.3, 8))) > -.02 for a, b_, _ in g]); R = pines.turned_up(U, npr); S = .85 + .5 * npr.random(len(P))
    scatter("needles", P[~lit], R[~lit], S[~lit], tufts, crowns); scatter("needles-lit", P[lit], R[lit], S[lit], tufts, crowns).visible_shadow = False; CROWN.append(np.c_[P, S, lit])
CROWN = np.concatenate(CROWN); print("tufts", len(CROWN), flush=True)
# ——— across the water
QUAY = 116
def row(x0, x1, at, turn, floors=(3, 5)):
    """Houses side by side from x0 to x1 along a quay. `at` puts a point of the front in the scene."""
    x = x0
    while x < x1:
        w = 7 + 7 * rnd.random(); f = rnd.randint(*floors); b, _ = front(town, rnd, w, f, rnd.choice(town.walls), rnd.choice(town.shut), storey=3.1); b.done(at(x), turn, col=far, name="front"); x += w + (.0 if rnd.random() < .9 else 3)
# The long fronts of the far quay: wide, pale and regular, five storeys high.
long_ = [town.walls[i] for i in (3, 1, 5, 7, 1, 3)]; x, i = -118., 0
while x < 160:
    w = 24 + 18 * rnd.random(); b, _ = front(town, rnd, w, rnd.choice((4, 4, 4, 3)), long_[i % 6], town.shut[(3, 5, 1, 3)[i % 4]], storey=3.2, ground=4.4, deep=13); b.done((x, QUAY + 9, 0), col=far, name="front"); x += w + (0 if i % 3 else 5); i += 1
x = 24.
while x < QUAY + 6:
    w = 14 + 9 * rnd.random(); b, _ = front(town, rnd, w, 4, rnd.choice(pale_), rnd.choice(town.shut)); b.done((-24, x, 0), math.pi / 2, col=far, name="front"); x += w
x = -60.
while x < QUAY + 20:
    w = 8 + 7 * rnd.random(); b, _ = front(town, rnd, w, rnd.randint(3, 5), rnd.choice(town.walls), rnd.choice(town.shut)); b.done((168, x + w, 0), -math.pi / 2, col=far, name="front"); x += w
quaym = worn("quay", "#cdbb99", "#b5a07b", .9, "#6d5e48", .6, .8)
box(20, QUAY + 30, -1.9, 420, 60, 3.8, quaym, far, bevel=0); box(-80, 70, -1.9, 128.5, 99, 3.8, quaym, far, bevel=0); box(228, 40, -1.9, 128, 260, 3.8, quaym, far, bevel=0)
# Behind the fronts, the town climbs the hill.
HX, HY = 24, 370
def height(x, y):
    d = math.hypot((x - HX) / 1.45, (y - HY) / 1.); h = 78 * math.exp(-(d / 92) ** 2.) + 20 * math.exp(-(((x + 120) / 130) ** 2 + ((y - 380) / 110) ** 2)); r = min(1, max(0, (y - QUAY - 22) / 60)); return max(0, (h + 5 * noise.noise(Vector((x * .021, y * .021, 0))) + 2.2 * noise.noise(Vector((x * .07, y * .07, 3)))) * r + .5)
m = Mat("hill"); geo = place(m); up = axis(m, m.node("NewGeometry").outputs["Normal"], 2)
col = m.mix(m.ramp(m.noise(.05, 8, .7, co=geo), (.42, 0.), (.56, 1.)), "#d8c8a4", "#5d7038"); col = m.mix(m.ramp(m.noise(.35, 6, .7, co=geo), (.5, 0.), (.62, .7)), col, "#48602c"); col = m.mix(m.ramp(up, (.62, 1.), (.8, 0.)), col, "#e6dabe"); hill = m.finish(col, .95, m.bump(m.noise(.3, 8, .7, co=geo), 1.2, .8))
gx, gy = np.arange(-330, 400, 5.), np.arange(QUAY + 20, 620, 5.); V = [(a, b_, height(a, b_)) for b_ in gy for a in gx]; k = len(gx); mesh("hill", V, [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(len(gy) - 1) for i in range(k - 1)], hill, far, True)
models = []
for i in range(16): b, _ = front(town, rnd, 6 + 7 * rnd.random(), rnd.randint(1, 3), rnd.choice(town.walls), rnd.choice(town.shut), shop=False, ground=3.); models.append(b.done((0, 0, -500), col=far, name="model"))
concrete = worn("concrete", "#e6dfcf", "#d3cab7", amount=.4, scale=.4, dirt="#9a907e")
def tower(x, y, w, d, f):
    """A block of flats of the sixties, with its balconies."""
    b = Build(); H = f * 2.9; b.box(0, d / 2, 0, w, d, H, concrete); b.box(0, d / 2, H, w * .4, d * .4, 2.2, concrete)
    for k in range(f):
        b.box(0, -.02, k * 2.9 + .9, w * .94, .1, 1.5, town.glass); b.box(0, -.6, k * 2.9 - .1, w * .96, 1.2, .16, concrete); b.box(0, -1.18, k * 2.9 + .05, w * .96, .05, .85, concrete)
        for u in np.linspace(-.47, .47, int(w / 3.4) + 1): b.box(u * w, -.5, k * 2.9, .2, 1.1, 2.9, concrete)
    b.done((x, y, height(x, y) - 1), .1 * rnd.gauss(0, 1), col=far, name="tower")
for x, y, w_, d_, f in ((112, 178, 24, 14, 12), (84, 215, 20, 14, 9), (140, 205, 26, 14, 10), (-6, 205, 22, 13, 7), (62, 248, 18, 12, 8), (-70, 190, 26, 14, 7)): tower(x, y, w_, d_, f)
b = Build(); b.box(0, 0, 0, 1.4, 1.4, 42, yellow); b.box(14, 0, 40, 46, 1, 1, yellow); b.box(-6, 0, 38, 4, 1.6, 2.4, concrete); b.tube((0, 0, 46), (30, 0, 41), .12, .12, yellow, 4); b.box(0, 0, 42, .8, .8, 4.4, yellow); b.done((96, 200, 14), -.5, col=far, name="crane")
spots = []
def free(x, y, d): return all((x - a) ** 2 + (y - b_) ** 2 > d * d for a, b_ in spots)
for _ in range(6000):
    x, y = -210 + 480 * rnd.random(), QUAY + 24 + 190 * rnd.random() ** 1.2
    if height(x, y) > 47 + 8 * noise.noise(Vector((x * .03, y * .03, 7))) or not free(x, y, 11.5) or len(spots) > 420: continue
    spots.append((x, y)); copy_of(rnd.choice(models), (x, y, height(x, y) - 1.2), .5 * rnd.gauss(0, .5), .9 + .25 * rnd.random(), far)
crag = worn("crag", "#e3d6b8", "#c9b893", .95, "#8b7d60", .5, .2, .05); ram = worn("rampart", "#e0d0ad", "#cdb98f", .9, "#8f7c59", .45, .15, .02); cream = worn("cream", "#f1e8d4", "#e4d8bf", .85, "#a4967b", .25, .2); green_ = flat("verte", "#8f9a86", .8); gold = flat("gold", "#e9b23a", .25, Metallic=.85); lead = flat("lead", "#aeb7b4", .5)
basilica(cream, green_, gold, lead, flat("opening", "#4a4a48", .8), crag, ram).done((HX - 4, HY - 6, height(HX, HY) - 8), .1, 1.0, far, "basilica")
# Pines, cypresses and bushes on the hill: domes of leaves, seen from afar.
m = Mat("far-green"); geo = place(m); fg = m.finish(m.mix(m.noise(1.4, 6, .75, co=geo), "#2f4d20", m.ramp(m.node("ObjectInfo").outputs["Random"], (0, "#4c6f2c"), (.6, "#5f8235"), (1, "#7d9343"))), .9, m.bump(m.noise(1.7, 6, .8, co=geo), .9, 1))
def lump(name, sx, sz, trunk):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = bpy.context.object; o.name = name
    for v in o.data.vertices: q = v.co.copy(); v.co = Vector((q.x * sx, q.y * sx, q.z * sz)) * (1 + .3 * noise.noise(q * 2.2 + Vector((sx, sz, trunk))) + .16 * noise.noise(q * 6)); v.co.z += trunk
    o.data.shade_smooth(); o.data.materials.append(fg); [c.objects.unlink(o) for c in list(o.users_collection)]; far.objects.link(o); o.location = (0, 0, -500); return o
kinds = [lump("umbrella", 4.6, 1.5, 7), lump("umbrella2", 3.6, 1.6, 6), lump("cypress", 1.0, 5.2, 4.6), lump("oak", 3.2, 2.7, 2.2), lump("oak2", 2.3, 2, 1.6)]
tr = Build(); tr.tube((0, 0, -1), (.4, 0, 6.6), .34, .22, town.iron, 6); tr = tr.done((0, 0, -500), col=far, name="stem")
for _ in range(1500):
    x, y = -230 + 520 * rnd.random(), QUAY + 26 + 260 * rnd.random(); h = height(x, y)
    if not free(x, y, 6.5) or (h < 20 and rnd.random() < .55) or (abs(x - HX) < 44 and abs(y - HY) < 40): continue
    i = rnd.choices(range(5), (3, 3, 2, 4, 5))[0]; s = .8 + .6 * rnd.random(); copy_of(kinds[i], (x, y, h), rnd.random() * tau, s, far)
    if i < 2: copy_of(tr, (x, y, h), 0, s, far)
# The trees of the far quay.
for x in np.arange(-100, 150, 11): copy_of(kinds[3], (x + 2 * rnd.random(), QUAY + 3.4, 1.6), rnd.random() * tau, .85, far); copy_of(tr, (x + .6, QUAY + 3.4, 0), 0, .4, far)
# ——— boats
hulls = [flat("hull%d" % i, c, .3) for i, c in enumerate(("#f4f2ea", "#1f4f7d", "#f0ead9", "#2f7f74", "#c9452f", "#f5f3ec"))]; bands = [flat("band%d" % i, c, .4) for i, c in enumerate(("#1d5c94", "#c23b2a", "#e2a22c", "#2a7d68"))]; under = flat("under", "#7c2f28", .7); sails = [flat("sail%d" % i, c, .85) for i, c in enumerate(("#2b5f8f", "#e9e0c9", "#a8432f"))]
deck = wood("deck", "#b98a55", "#9b6c3b", (1, 12, 12)); gw = flat("gel", "#f3f1ea", .3); fleet = []
for i in range(9): kind = ("yacht", "yacht", "yacht", "yacht", "motor", "yacht", "pointu", "pointu", "pointu")[i]; h = rnd.randrange(6); fleet.append(boat(rnd, kind, {"yacht": 10.5 + 1.1 * (i % 5), "motor": 9.5, "pointu": 6.4 + .3 * i % 1}[kind], hulls[(0, 1, 2, 5, 0, 5, 0, 3, 4)[i]], (bands[i % 4], under), deck, sails[i % 3], steel, gw, dark, town.glass).done((0, 0, -500), col=far, name="boat", smooth=True))
wharf = worn("wharf", "#b7a78c", "#9c8c70", .9, "#5f5340", .5, 1.2)
for py, x0, x1 in ((68, -14, 16), (88, -14, 60), (104, -14, 120)):
    box((x0 + x1) / 2, py, SEA + .45, x1 - x0, 2.2, .3, wharf, far, bevel=0)
    for x in np.arange(x0 + 3, x1, 4.1):
        for s in (-1, 1):
            if rnd.random() < .25: continue
            i = rnd.choices(range(9), (3, 3, 2, 3, 8, 2, 2, 2, 2))[0]; l = 6.2 if i < 6 else 4.4; copy_of(fleet[i], (x + .4 * rnd.gauss(0, 1), py + s * l, SEA), s * math.pi / 2 + .03 * rnd.gauss(0, 1), .9 + .15 * rnd.random(), far)
for x in np.arange(-100, 150, 4.4):
    if rnd.random() < .8: copy_of(fleet[rnd.randrange(9)], (x, QUAY - 6.4, SEA), -math.pi / 2 + .03 * rnd.gauss(0, 1), .9, far)
# The shuttle of the harbour, moored on the right, and a few close boats.
b = Build(); L_, B_ = 17, 4.6; prof = lambda u: B_ / 2 * min(1, (1 - u) * 5 + .12) ** .6
V = []; nn = 16
for j in range(nn + 1):
    u = j / nn; hw = prof(u)
    for s_ in (-1, 1):
        for r, z in ((.72, -.3), (.95, .25), (1, .9), (1.02, 1.35)): V.append(((u - .5) * L_ + (z * .35 if u > .85 else 0), s_ * hw * r, z))
for r, m in ((0, under_ := flat("antifoul", "#7c2f28", .7)), (1, gelm := flat("hullw", "#f1eee6", .3)), (2, blue)): b.faces(V, [q for j in range(nn) for q in ((j * 8 + r, (j + 1) * 8 + r, (j + 1) * 8 + r + 1, j * 8 + r + 1), (j * 8 + 4 + r, j * 8 + 5 + r, (j + 1) * 8 + 5 + r, (j + 1) * 8 + 4 + r))], m)
b.faces(V, [(j * 8 + 3, (j + 1) * 8 + 3, (j + 1) * 8 + 7, j * 8 + 7) for j in range(nn)] + [(0, 1, 2, 3, 7, 6, 5, 4)], gelm); b.box(-1.2, 0, 1.3, 11, 3.5, 1.95, gelm); b.box(-1.4, 0, 1.95, 10.2, 3.56, .85, town.glass)
for q in np.arange(-6.2, 4, 1.3): b.box(q, 0, 1.9, .16, 3.6, 1, gelm)
b.box(-1.2, 0, 3.25, 11.6, 3.9, .1, gelm); b.box(2.9, 0, 3.35, 2.3, 2.4, 1.6, gelm); b.box(3.0, 0, 3.95, 2.34, 2.44, .7, town.glass); b.box(2.9, 0, 4.95, 2.7, 2.7, .08, gelm); b.tube((2.4, 0, 5), (2.4, 0, 6.6), .04, .02, steel, 6)
for q in np.arange(-6.6, 1.6, .9):
    for s_ in (-1, 1): b.tube((q, s_ * 1.85, 3.35), (q, s_ * 1.85, 4.2), .015, .015, steel, 5)
for s_ in (-1, 1): b.tube((-6.6, s_ * 1.85, 4.2), (1.2, s_ * 1.85, 4.2), .02, .02, steel, 5); b.tube((-6.6, s_ * 1.85, 3.8), (1.2, s_ * 1.85, 3.8), .012, .012, steel, 5)
b.done((14.4, 13.5, SEA + .1), math.pi / 2, col=near, name="shuttle")
CLOSE = [copy_of(fleet[7], (4.6, 27.2, SEA + .05), math.pi - .05, 1.1, near), copy_of(fleet[2], (14.2, -4, SEA + .05), math.pi / 2 + .02, .95, near), copy_of(fleet[6], (14, 27.5, SEA + .05), math.pi / 2 + .3, 1.05, near)]
for i in range(9): copy_of(fleet[(0, 4, 6, 1, 4, 5, 7, 2, 8)[i]], (34 + 11 * (i % 3) + 2 * rnd.random(), -14 + 13 * i, SEA), math.pi / 2 * rnd.choice((1, -1)) + .05 * rnd.gauss(0, 1), 1, far)
gull = Build(); gull.faces([(0, 0, 0), (.5, .1, .16), (1.1, 0, .05), (.5, -.12, .14), (-.5, .1, .16), (-1.1, 0, .05), (-.5, -.12, .14), (0, .3, 0), (0, -.35, 0)], [(8, 3, 1, 7), (3, 2, 1), (7, 4, 6, 8), (4, 5, 6)], gw); gull = gull.done((0, 0, -500), col=far, name="gull")
for x, y, z, t in ((-14, 62, 19, .4), (-10, 66, 21, .7), (22, 80, 27, -.5), (3, 58, 23, .2)): copy_of(gull, (x, y, z), t, 1, far)
# ——— light and sky
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; T = w.node_tree; bg = T.nodes["Background"]
class W(Mat):
    def __init__(self, t): self.t, self.N, self.L = t, t.nodes, t.links
wm = W(T); co = T.nodes.new("ShaderNodeTexCoord").outputs["Generated"]; x_, y_, z_ = (axis(wm, co, i) for i in range(3)); zz = wm.math("MAXIMUM", z_, .06)
flatco = wm.node("CombineXYZ", {0: wm.math("DIVIDE", x_, zz), 1: wm.math("DIVIDE", y_, zz), 2: 4.2}).outputs[0]
veil = wm.noise(.42, 9, .62, .9, co=wm.scaled((1, .42, 1), flatco)); cloud = wm.math("MULTIPLY", wm.ramp(veil, (.5, 0.), (.72, .85)), wm.ramp(z_, (.05, 0.), (.2, 1.)))
def light(kind, at, to, power, color, **k):
    l = bpy.data.lights.new("light", kind); l.energy, l.color = power, color
    for a, v in k.items(): setattr(l, a, v)
    o = link(bpy.data.objects.new("light", l)); o.location = at; o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat("Z", "Y").to_euler(); o.visible_camera = o.visible_glossy = False; return o
if NIGHT:
    # The evening of a final: the court under the floodlights, the town almost out, lit windows, strings of bulbs on the boats.
    dusk = wm.mix(wm.ramp(wm.math("ADD", wm.math("MULTIPLY", x_, .5), .5), (.2, 0.), (.95, 1.)), wm.ramp(z_, (.0, "#4a6a9c"), (.12, "#2f528c"), (.6, "#12285a")), wm.ramp(z_, (.0, "#e08a55"), (.1, "#8a7a94"), (.35, "#2a4a86"), (.8, "#12285a")))
    T.links.new(wm.mix(wm.math("MULTIPLY", cloud, .5), dusk, "#5a6488"), bg.inputs[0]); bg.inputs[1].default_value = .3
    white_, warm = (1, .95, .86), (1, .62, .3)
    for x, y, tx, ty, p in ((-3.05, 17.8, -.4, 9, 4600), (7, 17, .5, 10, 4600), (7.2, -5.8, 0, 6, 7600), (-6.8, -3.5, 0, 7, 5200)): light("SPOT", (x, y, 5.6), (tx, ty, 0), p * 1.2, white_, spot_size=1.35, spot_blend=.8, shadow_soft_size=.12)
    for x, y in ((-11.4, 14), (9.6, 20.6)): light("SPOT", (x, y, 10), (x * .2, 9, 0), 4200, white_, spot_size=.95, spot_blend=.9, shadow_soft_size=.15)
    light("AREA", (20, QUAY - 1, 1.5), (20, QUAY + 14, 17), 1500, warm, shape="RECTANGLE", size=290, size_y=2); light("AREA", (-15, 60, 1.5), (-26, 60, 12), 650, warm, shape="RECTANGLE", size=110, size_y=2); light("AREA", (-17, 2, 3), (-25, 2, 10), 240, warm, shape="RECTANGLE", size=44, size_y=1)
    light("AREA", (14, 52, 15), (14, 60, 0), 1500, (1, .8, .58), shape="RECTANGLE", size=60, size_y=30)   # the masts of the harbour
    hz = height(HX, HY)
    for dx, dy, p in ((-46, -46, 75000), (8, -58, 60000), (52, -40, 30000)): light("SPOT", (HX + dx, HY + dy, hz - 6), (HX + dx * .1 + 4, HY, hz + 26), p, (1, .74, .4), spot_size=1.5, spot_blend=.6, shadow_soft_size=2)
    for x in np.arange(-10, 200, 34): light("POINT", (x, 178, height(x, 178) + 16), (0, 0, 0), 9000, warm, shadow_soft_size=2)
    lampb = glow("bulb", "#ffc37a", 90); q = Build()
    for x in np.arange(-100, 160, 13): q.box(x, QUAY + 1.2, 0, .12, .12, 5.2, town.iron); q.turned([(.0, 0), (.24, .1), (.3, .3), (.2, .5), (.0, .56)], x, QUAY + 1.2, 5.2, lampb, 8)
    for y in np.arange(27, 112, 12): q.box(-15.2, y, 0, .12, .12, 5, town.iron); q.turned([(.0, 0), (.2, .1), (.25, .25), (.16, .42), (.0, .46)], -15.2, y, 5, lampb, 8)
    for _ in range(46): x, y = -14 + 130 * rnd.random(), 60 + 50 * rnd.random(); q.turned([(.0, 0), (.09, .07), (.0, .14)], x, y, 1.2 + 3 * rnd.random(), lampb, 6)
    q.done(col=far, name="lamps")
    # What the floodlights and the strings of bulbs throw on the covers and on those behind them. The game shows the bulbs.
    light("AREA", (0, 15.1, 3.6), (0, 17.1, .4), 230, (1, .86, .62), shape="RECTANGLE", size=6.5, size_y=.3); light("AREA", (0, -.4, 3.6), (0, -2.1, .4), 230, (1, .86, .62), shape="RECTANGLE", size=6.5, size_y=.3)
    for y in (14.3, 16, 19): light("AREA", (0, y, 4.5), (0, y, 0), 60, (1, .7, .36), shape="RECTANGLE", size=11, size_y=.3)
    # On the boats: bulbs from the top of the mast to both ends, and light in the cabin. Apart from the hulls, which the game also shows close by.
    party = []; chance = random.Random(5); small_ = glow("party", "#ffcf86", 26); cabin = glow("cabin", "#ffb35c", 5)
    for ob in fleet:
        lo = Vector([min(v.co[k] for v in ob.data.vertices) for k in range(3)]); hi = Vector([max(v.co[k] for v in ob.data.vertices) for k in range(3)]); top = max(ob.data.vertices, key=lambda v: v.co.z).co; b = Build(); long_b = hi.x - lo.x
        if hi.z > 4:
            for end in (Vector((hi.x * .96, 0, 1.5)), Vector((lo.x * .96, 0, 1.4))):
                k = max(6, int((top - end).length / .85))
                for i in range(k + 1): p = top.lerp(end, i / k) - Vector((0, 0, .5 * math.sin(math.pi * i / k))); b.box(p.x, p.y, p.z - .06, .13, .13, .13, small_)
        else: b.box(0, 0, 1.0 + long_b * .125, long_b * .2, .06, .22, cabin)
        for s_ in (-1, 1): b.box(-.02 * long_b, s_ * (hi.y - lo.y) * .262, long_b * .103, long_b * .22, .03, long_b * .012, cabin)
        party.append(b.done((0, 0, -500), col=far, name="party"))
    for ob in [o for o in far.objects if o.name.startswith("boat")]:
        i = next((i for i, f in enumerate(fleet) if f.data == ob.data), None)
        if i is not None and ob.location.z > -100 and chance.random() < (.9 if ob.location.y < 80 else .4): o = copy_of(party[i], ob.location, 0, 1, far); o.rotation_euler, o.scale = ob.rotation_euler, ob.scale
else:
    o = bpy.data.lights.new("sun", "SUN"); o.energy, o.angle, o.color = 9.5, .009, (1, .76, .48); link(bpy.data.objects.new("sun", o)).rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
    sky = T.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"; sky.sun_disc = False; sky.sun_elevation = math.asin(SUN.z); sky.sun_rotation = math.atan2(SUN.x, SUN.y); sky.air_density, sky.aerosol_density = 1.3, .3
    T.links.new(wm.mix(cloud, sky.outputs[0], (7.2, 7., 6.8, 1)), bg.inputs[0]); bg.inputs[1].default_value = .14
sc.render.engine = "CYCLES"; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.use_fast_gi = True; sc.cycles.ao_bounces_render = 2; w.light_settings.distance = 8; sc.cycles.transparent_max_bounces = 8; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.sample_clamp_indirect = 6
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .55
def camera(x, y, z, yaw, pitch, fov):
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 2000; o = link(bpy.data.objects.new("c", cam)); o.location = (x, y, z); o.rotation_euler = (math.pi / 2 - pitch, 0, -yaw); sc.camera = o; return o
def render(path, w, h, samples):
    sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = w, h, samples; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print("render", path, round(time.time() - t), "s", flush=True)

# ——— the other end, behind the first circle
exec(open(os.path.join(HERE, "cityhall.py")).read())

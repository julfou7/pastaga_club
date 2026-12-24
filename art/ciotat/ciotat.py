"""The boulodrome Jules Le Noir, in La Ciotat, where the game was born: pruned plane trees on pale grit, a high wall of
rubble stone at one end, the bar and its terrace at the other. Metres, in the frame of the court: x to the right, y from
the first circle. The scenery turns round with the teams, like the parc du Candou."""
import sys, os, time; HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path[:0] = [HERE, os.path.join(HERE, "..", "port"), os.path.join(HERE, "..", "candou")]
from matters import *; import pine as pines; from harbour import Town, front; from plane_tree import *
from mathutils import noise
sc = reset(); rnd = random.Random(1910); npr = np.random.default_rng(1910)
SUN = Vector((.5, -.42, .72)).normalized()
near, back = collection("near"), collection("back"); TEX = os.path.join(HERE, "tex", "")
town = Town(); render_ = worn("render", "#e8dcc6", "#d8c9ae", amount=.3, dirt="#a08f74", scale=1.4); rose = worn("rose", "#c05a50", "#a94a42", amount=.3); white = paint("white", "#f3efe4", .5, "#b8ab93", .25); steel = flat("steel", "#8d9396", .4, Metallic=.8); iron = paint("ironwork", "#3a3f42", .5, "#6a5a4a", .4); greenm = paint("trim-green", "#3f9a72", .5); dark = flat("dark", "#26221f", .8)
plank = wood("plank", "#c3a27a", "#94744f", (12, 1, 12), .8); red = flat("red", "#c23a30", .4); green_p = flat("green-plastic", "#2f6b4c", .35); white_p = flat("white-plastic", "#efeee8", .35); steelm = steel
line = Mat("line"); line = line.finish(line.mix(line.ramp(line.noise(26, 6, .75, co=place(line)), (.42, 0.), (.6, 1.)), "#c9b89c", "#f6f1e4"), .9)
def cloth(name, path): m = Mat(name, "UV"); return m.finish(m.image(path, m.co).outputs[0], .7)
# ——— the ground: pale grit, packed, with a few stones
soil = earth("grit-soil", ("#a59174", "#bca98a", "#cebc9e", "#ddceb2"), "#8f7b60"); V, Fc = [], []; nx, ny = 150, 190
for j in range(ny + 1):
    for i in range(nx + 1): x, y = -22 + 44 * i / nx, -26 + 50 * j / ny; V.append((x, y, .02 * noise.noise(Vector((x * .5, y * .5, 1))) * (abs(x) > 2.8)))
mesh("earth", V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], soil, near, True)
mesh("earth-far", [(-90, -90, -.03), (90, -90, -.03), (90, 90, -.03), (-90, 90, -.03)], [(0, 1, 2, 3)], soil, near)
for s in (-1, 1):
    box(s * 2, 7.5, .004, .024, 15, .008, line, near, bevel=0); y = -1.1
    while y < 16: w = 3.2 + 1.2 * rnd.random(); w = min(w, 16.1 - y); box(s * 2.62, y + w / 2, .085, .15, w - .02, .17, plank, near, .003 * rnd.gauss(0, 1), .014); y += w
for y in (0, 15): box(0, y, .0045, 4.02, .024, .008, line, near, bevel=0)
for y in (-1.18, 16.18): box(-1.3, y, .085, 2.7, .15, .17, plank, near, .004, .014); box(1.4, y, .085, 2.7, .15, .17, plank, near, -.006, .014)
# ——— the wall of rubble stone
WALL, HIGH = 21.6, 3.9
m = Mat("rubble"); geo = place(m); wob = m.node("Mix", {0: .1, 4: geo, 5: m.node("TexNoise", {"Vector": geo, "Scale": 3}).outputs[1]}, data_type="VECTOR").outputs[1]
v = m.scaled((3.1, 1, 5.2), wob); e = m.node("TexVoronoi", {"Vector": v, "Scale": 1, "Randomness": .85}, feature="DISTANCE_TO_EDGE").outputs[0]; c = m.node("SeparateColor", {0: m.node("TexVoronoi", {"Vector": v, "Scale": 1, "Randomness": .85}).outputs["Color"]}).outputs[0]
col = m.ramp(c, (0, "#7d6c56"), (.3, "#9a866a"), (.55, "#b19c7e"), (.8, "#8e8576"), (1, "#c4b294")); col = m.mix(m.ramp(m.noise(7, 7, .7, co=geo), (.42, .55), (.62, 0.)), col, "#5d5242"); col = m.mix(m.ramp(e, (.0, 1.), (.07, 0.)), col, "#c3b498")
col = m.mix(m.ramp(m.noise(.7, 6, .65, co=m.scaled((1, 1, .4), geo)), (.55, 0.), (.75, .5)), col, "#5a5140"); rubble = m.finish(col, .95, m.bump(m.ramp(e, (.0, 0.), (.12, 1.)), .06, .9, m.bump(m.noise(30, 7, .7, co=geo), .012, .7)))
box(0, WALL + .3, HIGH / 2, 60, .6, HIGH, rubble, near, 0, .0); cap = worn("cap", "#b9a98c", "#9d8d72", .9, "#5e533f", .6, 2)
x = -30.
while x < 30: w = .6 + .6 * rnd.random(); box(x + w / 2, WALL + .3, HIGH + .05 + .02 * rnd.random(), w - .01, .72, .13, cap, near, .01 * rnd.gauss(0, 1), .02); x += w
for x in np.arange(-28, 29, 2.6): lathe([(.028, 0), (.028, 2.1), (.0, 2.12)], x, WALL + .35, HIGH + .1, steel, near, 8)
fence = Build()
for z in np.arange(HIGH + .2, HIGH + 2.2, .32): fence.tube((-28, WALL + .35, z), (28, WALL + .35, z), .004, .004, steel, 3)
for x in np.arange(-28, 28, .34): fence.tube((x, WALL + .35, HIGH + .15), (x, WALL + .35, HIGH + 2.1), .003, .003, steel, 3)
fence.done(col=near, name="fence")
def panel(x, y, z, w, h, name, turn=0, frame=white, t=.035):
    # The picture stands 3 cm in front of its frame: closer, the frame shows through it from far away in the game.
    o = mesh("panel", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], cloth("sign-" + name, TEX + name + ".png"), near); l = o.data.uv_layers.new()
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = uv
    d = Vector((math.sin(turn), -math.cos(turn), 0)); o.location, o.rotation_euler[2] = Vector((x, y, z)) + d * .03, turn; q = Vector((x, y, z)) - d * .024; box(*q, w + .1, t, h + .1, frame, near, turn, .008)
panel(-7.6, WALL - .04, 1.75, 2.7, .95, "chantier"); panel(-3.9, WALL - .04, 1.85, 2.9, .95, "mutuelle"); panel(.9, WALL - .05, 2.25, 2.2, 1.5, "pointeur", 0, greenm); panel(5.2, WALL - .05, 1.95, 2.1, 2.1, "mer", 0, plank); panel(9.6, WALL - .04, 1.9, 3.2, .95, "cine")
tr = Build()
for i in range(5): tr.box(2.95 + .13 * i, WALL - .05, .9, .022, .02, 2.3, white)
for i in range(17): tr.box(3.21, WALL - .07, .95 + .135 * i, .56, .015, .02, white)
tr.done(col=near, name="trellis")
# The planted trough at its foot.
trough = worn("trough", "#c9b99c", "#b3a183", .9, "#6d5f49", .6, 2); box(2.4, WALL - .75, .26, 8.4, .16, .52, trough, near); box(-1.7, WALL - .4, .26, .16, .7, .52, trough, near); box(6.5, WALL - .4, .26, .16, .7, .52, trough, near); box(2.4, WALL - .4, .4, 8, .6, .06, soil, near, bevel=0)
leafy = pines.needles("leafy", "#3b6428", "#6b9a3c", "#a5c25a"); leafs = collection("leafs", True)
for i in range(4):
    V, Fc, tn = [], [], []
    for _ in range(26):
        a, up = rnd.random() * tau, .2 + 1.2 * rnd.random(); d = Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up))); s = d.cross(Vector((0, 0, 1))).normalized() * .014; l = .1 + .09 * rnd.random(); o = len(V); V += [Vector((0, 0, 0)), d * l * .5 + s, d * l, d * l * .5 - s]; Fc.append((o, o + 1, o + 2, o + 3)); tn += [rnd.random()] * 4
    ob = mesh("leaf", V, Fc, leafy, leafs); ob.data.attributes.new("tone", "FLOAT", "POINT").data.foreach_set("value", np.array(tn, np.float32))
def bush(x, y, z, rx, ry, rz, n, name="bush"):
    q = npr.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; k = (.55 + .5 * npr.random((n, 1))) * (1 + .22 * np.sin(q[:, :1] * 6 + x) * np.cos(q[:, 2:] * 5 + y)); P = np.array((x, y, z)) + q * k * (rx, ry, rz); P = P[P[:, 2] > .02]
    scatter(name, P, pines.turned_up(P - np.array((x, y, z)), npr, .9), .9 + .6 * npr.random(len(P)), leafs, near)
for x in np.arange(-1.3, 6.3, .62): bush(x, WALL - .4, .62 + .2 * rnd.random(), .45, .33, .3 + .28 * rnd.random(), 260)
# ——— beyond the wall: the pale building of the seventies, cypresses and pines
flatb = worn("flatb", "#e6d5b0", "#d6c39b", amount=.35, scale=.5, dirt="#a3916f"); b = Build(); B0 = 2.2
b.box(9, 38, B0, 34, 10, 8.2, flatb); b.box(9, 37.6, B0 + 8.2, 35.4, 12.4, .4, flatb); b.box(9, 32.95, B0 + 5.3, 32.4, .12, 1.9, dark)
for u in np.arange(-6.8, 25, 1.62): b.box(u + .81, 32.9, B0 + 5.42, 1.28, .1, 1.66, town.glass); b.box(u, 32.86, B0 + 5.3, .3, .2, 1.9, flatb); b.box(u + .81, 32.84, B0 + 5.42, .05, .08, 1.66, white)
b.box(9, 32.6, B0 + 4.9, 33.6, .9, .3, flatb); b.box(9, 32.6, B0 + 7.3, 33.6, .7, .25, flatb)
for u in np.arange(-5, 24, 3.2): b.box(u, 32.95, B0 + 1.6, 1.8, .12, 1.9, town.glass); b.box(u, 32.9, B0 + 1.4, 2.1, .14, .16, flatb)
b.done(col=back, name="flats")
b = Build(); b.box(-26, 44, 1, 22, 10, 9, town.walls[5]); b.box(-26, 44, 10, 23, 11, .3, town.trim)
for f in range(3):
    for u in np.arange(-35.5, -16, 2.6): b.box(u, 38.95, 2 + 2.9 * f, 1.3, .1, 1.6, town.glass); b.box(u - .95, 38.9, 2 + 2.9 * f, .5, .08, 1.6, town.shut[3]); b.box(u + .95, 38.9, 2 + 2.9 * f, .5, .08, 1.6, town.shut[3])
b.done(col=back, name="flats2")
cyp = pines.needles("cypress", "#16301a", "#25492a", "#44683a"); ct = collection("ctufts", True)
for i in range(4): pines.tuft(rnd, cyp, ct, 40, .3, .009)
def cypress(x, y, z, h, r):
    n = int(5200 * h / 9); t = npr.random(n) ** .8; a = npr.random(n) * tau; rr = r * (np.sin(np.clip(t * 1.02 + .05, 0, 1) * math.pi) ** .55) * (1 - .55 * t) * (.8 + .3 * npr.random(n)) * (1 + .12 * np.sin(a * 5 + t * 9)); P = np.c_[x + rr * np.cos(a), y + rr * np.sin(a), z + .3 + h * t]
    scatter("cypress", P, np.c_[-.55 * np.sin(a), .55 * np.cos(a), npr.random(n) * 6], .9 + .7 * npr.random(n), ct, back); lathe([(.2, 0), (.15, h * .5), (.0, h * .7)], x, y, z, iron, back, 8)
for x, y, h, r in ((-9.6, 26.5, 11.5, 1.15), (-12.6, 28, 12, 1.35), (-1.9, 26, 12.5, 1.2), (-4.2, 27.5, 11, 1.05), (-15.6, 27, 9.5, 1.2)): cypress(x, y, 1.6, h, r)
pskin, green = pines.bark(), pines.needles(); pt = collection("ptufts", True)
for i in range(4): pines.tuft(rnd, green, pt)
for x, y, seed, k in ((-20, 25, 4, 1.7), (-25, 14, 7, 1.6), (-24, 2, 11, 1.8), (21, 26, 13, 1.5), (24, 10, 17, 1.7), (25, -4, 19, 1.6), (-22, -9, 23, 1.6)):
    lines, P, U = pines.pine(seed, 5.4, (rnd.gauss(0, .6), rnd.gauss(0, .5)), wide=4.2, thick=2.3, cushions=60); P = np.array((x, y, 0)) + P * k; pines.wood_of("backpine", [[(Vector((x, y, 0)) + q * k, r * k) for q, r in pts] for pts in lines], pskin, back, 2); scatter("backneedles", P, pines.turned_up(U, npr), k * (.9 + .5 * npr.random(len(P))), pt, back)
# The rest of the block: houses, hedges and walls all around, so that no horizon shows.
for x, y, t, w_, f in ((-34, 30, math.pi / 2, 16, 2), (-36, 8, math.pi / 2, 20, 2), (-33, -16, math.pi / 2, 17, 3), (34, 22, -math.pi / 2, 15, 2), (36, 4, -math.pi / 2, 16, 3), (33, -14, -math.pi / 2, 18, 2), (27, -30, math.pi, 22, 3), (-20, -34, math.pi, 22, 2)):
    b, _ = front(town, rnd, w_, f, town.walls[rnd.choice((0, 1, 3, 5, 7))], rnd.choice(town.shut), shop=False, ground=3.2); b.done((x, y, 0), t, col=back, name="house")
hedge = pines.needles("hedge", "#2a4a1f", "#4c7230", "#7d9a45"); ht = collection("htufts", True)
for i in range(3): pines.tuft(rnd, hedge, ht, 40, .3, .011)
def row_of(x0, y0, x1, y1, h, n):
    t = npr.random(n); q = npr.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q[:, 2] = np.abs(q[:, 2]); P = np.c_[x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, np.zeros(n)] + q * np.array((1.1, 1.1, h)) * (1 + .25 * np.sin(t * 60))[:, None]; scatter("hedge", P, pines.turned_up(q, npr), 1 + .8 * npr.random(n), ht, back)
for a in ((-19, -24, -19, 24, 3.0, 9000), (20, -24, 20, 21, 3.2, 9000), (12, -20, 24, -20, 3.4, 4000), (-24, -20, -12, -20, 3.2, 4000)): row_of(*a)
# ——— on the left: the low shelter with its green edge, scooters, a bench
b = Build(); b.box(-15.2, 9, 0, .25, 17, 2.6, render_); b.box(-13.2, 17.4, 0, 4, .25, 2.6, render_); b.box(-13.2, .6, 0, 4, .25, 2.6, render_); b.box(-13.1, 9, 2.55, 4.9, 17.6, .16, render_); b.box(-10.66, 9, 2.53, .06, 17.6, .2, greenm)
for y in (4.8, 9, 13.2): b.box(-13.2, y, 0, 4, .16, 2.6, render_)
for y in np.arange(.8, 17.6, 2.76): b.tube((-10.9, y, 0), (-10.9, y, 2.55), .045, .045, steel, 8)
b.box(-15.0, 11, .9, .2, 2.4, 1.5, dark); b.box(-14.6, 6.8, 0, .7, 2.6, .8, plank); b.done(col=near, name="shelter")
panel(-10.62, 3.4, 2.15, 2.3, .7, "pain", math.pi / 2)
def scooter(x, y, turn, m):
    b = Build(); tyre = dark
    for q in (-.62, .62): b.tube((q, -.055, .25), (q, .055, .25), .25, .25, tyre, 20); b.tube((q, -.06, .25), (q, .06, .25), .13, .13, steel, 14)
    b.box(-.38, 0, .36, .72, .3, .34, m, 0); b.box(-.35, 0, .7, .74, .27, .11, dark); b.box(.08, 0, .24, .5, .32, .08, m); b.box(-.78, 0, .55, .2, .2, .1, m); b.box(-.82, 0, .78, .3, .34, .3, dark)
    b.tube((.38, 0, .28), (.55, 0, .98), .11, .08, m, 10); b.box(.46, 0, .3, .1, .4, .62, m); b.box(.6, 0, .86, .16, .26, .22, m); b.tube((.62, 0, .3), (.55, 0, .9), .035, .035, steel, 8); b.box(.62, 0, .5, .4, .13, .07, m)
    b.tube((.5, -.32, 1.0), (.5, .32, 1.0), .018, .018, dark, 8); [b.tube((.5, q * .26, 1.0), (.45, q * .34, 1.22), .008, .008, dark, 5) or b.box(.44, q * .36, 1.2, .02, .12, .08, dark) for q in (-1, 1)]; b.box(.62, 0, 1.02, .03, .3, .34, town.glass, 0)
    b.done((x, y, 0), turn, col=near, name="scooter", smooth=True)
for x, y, t, c in ((-9.2, 5.2, 2.7, "#2f3338"), (-9.3, 6.4, 2.6, "#8f979c"), (-9.1, 7.7, 2.75, "#9c2f2a"), (-9.3, 12.9, 2.6, "#e3e0d6")): scooter(x, y, t, flat("scoot" + c, c, .25))
def bench(x, y, turn, long=1.9):
    b = Build(); b.box(0, 0, .42, long, .34, .05, plank)
    for q in (-.75, .75): b.box(q * long / 2, 0, 0, .08, .3, .42, trough)
    b.done((x, y, 0), turn, col=near, name="bench")
bench(-6.2, 9.6, math.pi / 2); bench(6.1, 15.2, math.pi / 2); bench(-3.6, 19, 0); bench(3.7, -4.6, 0); bench(7.6, WALL - 1.5, .05)
def chair(x, y, turn, colr):
    """The moulded garden chair of every bar."""
    b = Build(); b.box(0, 0, .4, .44, .43, .03, colr); b.box(0, .21, .42, .43, .03, .42, colr, .16)
    for q in (-1, 1):
        for w in (-1, 1): b.tube((q * .19, w * .18, .41), (q * .23, w * .23, 0), .022, .016, colr, 6)
        b.box(q * .235, .02, .62, .05, .4, .03, colr); b.tube((q * .235, -.17, .41), (q * .235, -.17, .62), .02, .02, colr, 6)
    b.done((x, y, 0), turn, col=near, name="chair")
def table(x, y, m=white_p): lathe([(.0, 0), (.42, 0), (.43, .012), (.42, .03), (.0, .03)], x, y, .7, m, near, 32); lathe([(.2, 0), (.19, .02), (.035, .05), (.03, .68), (.1, .7)], x, y, .01, iron, near, 16)
# ——— on the right: the pergola of reeds above its low walls
X0, X1, Y0, Y1 = 6.6, 11.6, 1.2, 8.2; slab = worn("slab", "#c3b8a4", "#ada18c", .85, "#7d715d", .5, 1.5); box((X0 + X1) / 2, (Y0 + Y1) / 2, .07, X1 - X0, Y1 - Y0, .14, slab, near)
for a, b_ in ((Y0, Y0 + 2.3), (Y1 - 2.4, Y1)): box(X0, (a + b_) / 2, .5, .22, b_ - a, .86, render_, near, 0, .012)
for y in (Y0, Y1): box((X0 + X1) / 2, y, .5, X1 - X0, .22, .86, render_, near, 0, .012)
rail = Build()
for y in np.arange(Y0 + 2.4, Y1 - 2.4, .16): rail.tube((X0, y, .14), (X0, y, 1.0), .009, .009, iron, 5); rail.turned([(.0, 0), (.022, .02), (.0, .05)], X0, y, .55, iron, 8)
rail.tube((X0, Y0 + 2.3, 1.02), (X0, Y1 - 2.4, 1.02), .017, .017, iron, 6); rail.tube((X0, Y0 + 2.3, .2), (X0, Y1 - 2.4, .2), .012, .012, iron, 6)
high = lambda u: 2.3 + .62 * math.sin(u * math.pi * .62)
for y in (Y0, (Y0 + Y1) / 2, Y1):
    rail.tube((X0, y, .1), (X0, y, high(0)), .035, .035, steel, 8); rail.tube((X1, y, .1), (X1, y, high(1)), .035, .035, steel, 8)
    for i in range(10): rail.tube((X0 + (X1 - X0) * i / 10, y, high(i / 10)), (X0 + (X1 - X0) * (i + 1) / 10, y, high((i + 1) / 10)), .03, .03, steel, 6)
rail.done(col=near, name="pergola")
reed = [flat("reed%d" % i, c, .85) for i, c in enumerate(("#a9793f", "#8a5d2e", "#c19555", "#75502b"))]; r_ = Build(); u = 0.
while u < 1:
    if rnd.random() > .06: r_.tube((X0 - .15 + (X1 - X0 + .3) * u, Y0 - .25 + .12 * rnd.random(), high(u) + .05 + .01 * rnd.random()), (X0 - .15 + (X1 - X0 + .3) * u + .02 * rnd.gauss(0, 1), Y1 + .25 - .12 * rnd.random(), high(u) + .05 + .01 * rnd.random()), .0105, .0105, reed[rnd.randrange(4)], 5)
    u += .0036 + .0018 * rnd.random()
r_.done(col=near, name="reeds")
for x, y in ((8.2, 2.9), (8.3, 6.4), (10.3, 4.7)):
    table(x, y)
    for a in (.3, 2.2, 4.3): chair(x + .72 * math.cos(a), y + .72 * math.sin(a), a - math.pi / 2, green_p)
# ——— at the other end: the bar, its roof of tiles, its terrace, the flats above
YB = -13.; b = Build(); W0 = 19; b.box(0, YB - 4, 0, W0, 8, 3.35, render_); b.box(0, YB - .02, 0, W0, .1, .35, rose)
for x, w in ((-7.2, 3.2), (-3.0, 3.8), (2.7, 6.4), (7.7, 2.4)):
    b.box(x, YB + .05, .35 if w < 5 else 0, w, .1, 2.1 if w < 5 else 2.45, dark); b.box(x, YB + .08, .42 if w < 5 else .06, w - .12, .1, 1.96 if w < 5 else 2.32, town.glass)
    for q in np.linspace(-.5, .5, max(3, int(w / 1.1) + 1)): b.box(x + q * (w - .06), YB + .1, .35 if w < 5 else 0, .06, .12, 2.1 if w < 5 else 2.45, white)
b.box(-3.0, YB + .12, 2.0, 3.8, .14, .5, steel)
b.done(col=near, name="bar"); rf = Build(); rf.faces([(-W0 / 2 - .4, 0, 0), (W0 / 2 + .4, 0, 0), (W0 / 2 + .4, 4.6, 1.25), (-W0 / 2 - .4, 4.6, 1.25)], [(0, 1, 2, 3)], town.roof); rf.box(0, -.04, -.16, W0 + .8, .1, .18, town.trim); rf.box(0, .3, -.12, W0 + .7, .6, .06, town.trim); rf.done((0, YB + .6, 3.42), math.pi, col=near, name="barroof")
panel(1.2, YB + .16, 2.86, 7.2, .72, "bar", math.pi, render_, .02); panel(-8.95, YB + .14, 1.75, 1.35, .98, "plaque", math.pi)
low = lambda x0, x1, y: (box((x0 + x1) / 2, y, .62, x1 - x0, .2, .62, render_, near, 0, .012), box((x0 + x1) / 2, y + .02, .17, x1 - x0 + .02, .24, .34, rose, near, 0, .01)); low(-9.4, -.9, YB + 4); low(.9, 9.4, YB + 4)
box(0, YB + 2, .06, 18.6, 4, .12, slab, near)
for i, x in enumerate((-7.6, -5.2, -2.8, 2.6, 5, 7.4)):
    table(x, YB + 2.2)
    for k, a in enumerate((.2, 2.1, 4.2)): chair(x + .72 * math.cos(a), YB + 2.2 + .72 * math.sin(a), a - math.pi / 2, (red, white_p)[(i + k) % 2])
b = Build(); b.box(-2, YB - 12, 0, 40, 9, 15, white)
for f in range(4):
    z = 3.9 + 2.9 * f; b.box(-2, YB - 6.7, z, 40, 1.8, .2, white); b.box(-2, YB - 5.85, z + .2, 39.6, .06, .95, town.glass); b.box(-2, YB - 7.45, z + .2, 39.4, .1, 2.5, town.walls[7])
    for u in np.arange(-21, 18, 5.2): b.box(u, YB - 6.7, z, .25, 1.8, 2.9, white)
    for u in np.arange(-19.6, 17, 2.6): b.box(u, YB - 7.38, z + .25, 1.6, .1, 2.2, town.glass)
b.done(col=back, name="balconies")
# ——— plane trees, pruned every winter: a short trunk, then limbs that open like a candlestick
skin = bark(); leaf = foliage("leaf", "#93b23f", "#4a7a27"); sprays = collection("sprays", True)
for i in range(6): spray(rnd, leaf, sprays, 22, .62, .115)
KINDS, tops = [], []
for i, seed in enumerate((4, 12, 27, 33)): c = collection(f"tree{i}"); KINDS.append(c); tops.append(tree(f"tree{i}", seed, skin, sprays, c, .33, 3.0, voxel=.045, thin=.62, reach=1.0, keep_leaves=False))
for c in KINDS: bpy.context.view_layer.layer_collection.children[c.name].exclude = True
def plant(source, x, y, z, s, turn): o = bpy.data.objects.new("plant", None); o.instance_type, o.instance_collection = "COLLECTION", source; o.location, o.scale, o.rotation_euler = (x, y, z), (s, s, s), (0, 0, turn); return link(o, crowns)
crowns = collection("crowns"); PLACED, CROWN, TWIGS = [], [], []
def sunny(v): g = v - SUN * (v.z / SUN.z); return noise.noise(Vector((g.x * .5, g.y * .36, 3))) + .6 * noise.noise(Vector((g.x * 1.6, g.y * 1.2, 9))) > -.02
for i, (x, y, r) in enumerate(((-5.3, 6.4, 1.), (4.9, 11.6, 1.05), (-5.1, 15.4, .98), (5.3, 19, .92), (5.4, -3.4, 1.), (-5.3, -6.6, 1.05), (-9.6, 19.4, .95), (11.4, 14.8, 1.), (-14, -3, 1.05), (12.6, -7.4, 1.))):
    turn = rnd.random() * tau; k = r; plant(KINDS[i % 4], x, y, -.03, k, turn); PLACED.append((i % 4, x, y, -.03, k, turn)); spin = Matrix.Rotation(turn, 3, "Z"); at = lambda p: Vector((x, y, -.03)) + k * (spin @ p); P, R, S, tw = tops[i % 4]; sets_ = (([], [], []), ([], [], []))
    for p, q, s_ in zip(P, R, S):
        v = at(p)
        if v.z < 4.7 + .5 * noise.noise(v * .8) or noise.noise(v * .55) + .3 * noise.noise(v * 1.4) < -.16 or (abs(v.x) < 2.2 + .9 * noise.noise(v * .5) and v.z < 7): continue
        for l, e_ in zip(sets_[sunny(v)], (v, (q[0], q[1], q[2] + turn), s_ * k)): l.append(e_)
    CROWN += [(*map(float, p_), k_, l_) for l_, (P_, _, K_) in enumerate(sets_) for p_, k_ in zip(P_, K_)]
    scatter("crown", *sets_[0], sprays, crowns); scatter("crown-lit", *sets_[1], sprays, crowns).visible_shadow = False; TWIGS.append([[(at(q), a * k) for q, a in pts] for pts in tw]); twigs("twigs", TWIGS[-1], skin, crowns)
print("sprays", len(CROWN), flush=True)
# ——— dead leaves and grit
grits = collection("grits", True); gm = Mat("grit"); gm = gm.finish(gm.ramp(gm.node("ObjectInfo").outputs["Random"], (0, "#80735f"), (.4, "#b3a68c"), (.8, "#d6cab0"), (1, "#efe8d6")), .9)
for i in range(5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); o = bpy.context.object; o.name = "gritstone"
    for v in o.data.vertices: v.co *= .75 + .5 * rnd.random(); v.co.z *= .7
    o.data.materials.append(gm); [c.objects.unlink(o) for c in list(o.users_collection)]; grits.objects.link(o)
n = 90000; X, Y = 14 * (npr.random(n) - .5), -5 + 24 * npr.random(n); d = np.array([noise.noise(Vector((a * .8, b_ * .6, 2))) for a, b_ in zip(X, Y)]); ok = npr.random(n) < np.clip(.3 + 1.2 * d, .1, 1) * np.where(np.abs(X) < 2.5, .55, 1); G = np.c_[X, Y, np.zeros(n)][ok]; k = len(G); scatter("grit", G, npr.random((k, 3)) * 6, .002 + .0045 * npr.random(k) ** 3, grits, near)
dl = collection("dead", True); m = Mat("dead"); dead = m.finish(m.ramp(m.node("ObjectInfo").outputs["Random"], (0, "#6d3f1c"), (.5, "#a8692c"), (1, "#c9a04a")), .8)
for i in range(4):
    V = []; Fc = []
    for sx in (1, -1): o = len(V); V += [(sx * x * .12, y * .12 - .05, .035 * abs(x) + .03 * (y - .4) ** 2 + .01 * rnd.random()) for x, y in half]; Fc += [tuple(o + k for k in (f if sx > 0 else f[::-1])) for f in tris]
    mesh("dead", V, Fc, dead, dl, True)
n = 420; s = np.sign(npr.random(n) - .5); P = np.c_[s * (2.75 + 4.5 * npr.random(n) ** 1.8), -4 + 25 * npr.random(n), np.full(n, .008)]; scatter("fallen", P, np.c_[npr.normal(size=(n, 2)) * .25, npr.random(n) * tau], .6 + .6 * npr.random(n), dl, near)
# ——— light and sky: a clear summer morning
o = bpy.data.lights.new("sun", "SUN"); o.energy, o.angle, o.color = 9, .009, (1, .87, .7); link(bpy.data.objects.new("sun", o)).rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; T = w.node_tree; bg = T.nodes["Background"]; sky = T.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"; sky.sun_disc = False; sky.sun_elevation = math.asin(SUN.z); sky.sun_rotation = math.atan2(SUN.x, SUN.y); sky.air_density, sky.aerosol_density = 1.6, .1; T.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .17
sc.render.engine = "CYCLES"; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.use_fast_gi = True; sc.cycles.ao_bounces_render = 2; w.light_settings.distance = 8; sc.cycles.transparent_max_bounces = 8; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.sample_clamp_indirect = 6
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .62
def camera(x, y, z, yaw, pitch, fov):
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 1000; o = link(bpy.data.objects.new("c", cam)); o.location = (x, y, z); o.rotation_euler = (math.pi / 2 - pitch, 0, -yaw); sc.camera = o; return o
def render(path, w, h, samples):
    sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = w, h, samples; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print("render", path, round(time.time() - t), "s", flush=True)

"""The waste ground of the housing estate: beaten earth and yellow grass at the end of a summer afternoon. At one end the
houses that were built, at the other the works that stopped. Metres, in the frame of the court: x to the right, y from
the first circle. The scenery turns round with the teams, like the parc du Candou."""
import sys, os, time; HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path[:0] = [HERE, os.path.join(HERE, "..", "port"), os.path.join(HERE, "..", "candou")]
from matters import *; from plane_tree import *; from objects import *; from estate import Estate
import zones; from mathutils import noise
sc = reset(); rnd = random.Random(2009); npr = np.random.default_rng(2009)
SUN = Vector((-.80, -.27, .47)).normalized()   # low, on the left, and a little behind who looks at the houses
near, back = collection("near"), collection("back"); TEX = os.path.join(HERE, "tex", ""); GAME = "GAME" in os.environ; MASK = zones.mask(TEX + "zones.png", court="bare" if GAME else "zones")   # GAME: the zones and their grass are drawn by the game
def cloth(name): m = Mat("sign-" + name, "UV"); return m.finish(m.image(TEX + name + ".png", m.co).outputs[0], .7)
estate = Estate(rnd); steel = flat("steel", "#9a9d9c", .42, Metallic=.75); rust = worn("rust", "#7d4a2c", "#5b3521", .9, "#a5673a", .6, 6)
dark = flat("rubber", "#26241f", .85); white_p = paint("white-plastic", "#ece9de", .4, "#a89c84", .3); green_p = paint("green-plastic", "#3c7355", .45, "#8d9a7a", .3); blue_p = paint("blue-plastic", "#2f6f9e", .45, "#8fa7b0", .3)
yellow = worn("digger-yellow", "#dd8f00", "#c97a00", .5, "#7a4522", .55, 2); orange = paint("mixer-orange", "#c9562a", .55, "#6b4a35", .9); concrete = estate.concrete; blocks = worn("block", "#aaa498", "#969084", .95, "#6b655a", .5, 5, .004)
plank = wood("plank", "#b99a6c", "#8d7049", (12, 1, 12), .85, "#5d4a33"); sleeper = wood("sleeper", "#6b5540", "#463728", (14, 1, 14), .9, "#2d241b"); pale = wood("pale", "#c9b085", "#a58a5f", (2, 12, 12), .85)
chalk = Mat("line"); line = chalk.finish(chalk.mix(chalk.ramp(chalk.noise(22, 6, .75, co=place(chalk)), (.42, 0.), (.6, 1.)), "#bda680", "#f6f1e4"), .9)

# ——— the ground
def dirt():
    """Beaten earth. The mask says where it is hard (pale, smooth, cracked) and where it is soft (dark, loose)."""
    m = Mat("dirt"); geo = place(m); x, y = axis(m, geo, 0), axis(m, geo, 1)
    uv = m.node("CombineXYZ", {0: m.math("DIVIDE", m.math("SUBTRACT", x, zones.X0), zones.X1 - zones.X0), 1: m.math("DIVIDE", m.math("SUBTRACT", y, zones.Y0), zones.Y1 - zones.Y0)}).outputs[0]
    im = m.image(TEX + "zones.png", uv); im.image.colorspace_settings.name = "Non-Color"; im.extension = "EXTEND"
    s = m.node("SeparateColor", {0: im.outputs[0]}); hard, soft = s.outputs[0], s.outputs[1]
    big, mid, fine = m.noise(.6, 7, .62, .5, co=geo), m.noise(2.6, 7, .66, .4, co=geo), m.noise(150, 4, .8, co=geo)
    base = m.ramp(big, (.28, "#94744e"), (.45, "#a98760"), (.6, "#ba9970"), (.78, "#c9aa80")); base = m.mix(m.ramp(mid, (.46, 0.), (.7, .6)), base, "#80613e")
    base = m.mix(m.ramp(fine, (.36, .6), (.56, 0.)), base, "#5f452c"); base = m.mix(m.ramp(m.noise(240, 2, .8, co=geo), (.6, 0.), (.72, .6)), base, "#e2cda8")
    # Hard: polished by the sun and the soles, split in plates.
    warp = m.node("Mix", {0: .1, 4: geo, 5: m.node("TexNoise", {"Vector": geo, "Scale": 4, "Detail": 4}).outputs[1]}, data_type="VECTOR").outputs[1]
    e = m.node("TexVoronoi", {"Vector": warp, "Scale": 9, "Randomness": 1}, feature="DISTANCE_TO_EDGE").outputs[0]; e2 = m.node("TexVoronoi", {"Vector": warp, "Scale": 19, "Randomness": 1}, feature="DISTANCE_TO_EDGE").outputs[0]
    split = m.math("MAXIMUM", m.ramp(e, (.0, 1.), (.028, 0.)), m.math("MULTIPLY", m.ramp(e2, (.0, .7), (.05, 0.)), m.ramp(m.noise(1.7, 3, co=geo), (.45, 0.), (.6, 1.))))
    top = m.mix(m.noise(1.5, 6, .6, co=geo), "#cdb084", "#e4cba0"); top = m.mix(m.ramp(m.noise(120, 4, .8, co=geo), (.35, .3), (.55, 0.)), top, "#a88c64"); top = m.mix(m.math("MULTIPLY", split, .62), top, "#75583a")
    # Soft: turned over, crumbly, still damp underneath.
    crumb = m.node("TexVoronoi", {"Vector": geo, "Scale": 46}); clod = m.ramp(crumb.outputs["Distance"], (.1, 1.), (.6, 0.)); lump = m.noise(11, 7, .72, co=geo)
    loose = m.mix(m.noise(3, 6, .65, co=geo), "#684a2f", "#866443"); loose = m.mix(m.ramp(lump, (.38, .7), (.58, 0.)), loose, "#4a3320"); loose = m.mix(m.math("MULTIPLY", clod, .35), loose, "#9a774f")
    col = m.mix(soft, m.mix(hard, base, top), loose)
    v = m.node("TexVoronoi", {"Vector": geo, "Scale": 62}); grit = m.math("MULTIPLY", m.ramp(v.outputs["Distance"], (.2, 1.), (.34, 0.)), m.ramp(m.noise(1.3, 6, .7, .3, co=geo), (.45, .1), (.62, 1.)))
    col = m.mix(m.math("MULTIPLY", grit, .8), col, m.ramp(m.node("SeparateColor", {0: v.outputs["Color"]}).outputs[0], (0, "#7f7160"), (.5, "#ab9a80"), (1, "#ddd0b6")))
    calm = m.math("SUBTRACT", 1, m.math("MULTIPLY", hard, .8))
    h = m.math("MULTIPLY", m.math("ADD", m.math("MULTIPLY", fine, .35), m.math("MULTIPLY", grit, .9)), calm)
    h = m.math("ADD", h, m.math("MULTIPLY", soft, m.math("ADD", m.math("MULTIPLY", lump, 3.2), m.math("MULTIPLY", clod, 1.1)))); h = m.math("SUBTRACT", h, m.math("MULTIPLY", m.math("MULTIPLY", split, hard), .9))
    return m.finish(col, .95, m.bump(h, .011, 1, m.bump(m.noise(14, 6, .7, co=geo), .02, .6, m.bump(mid, .06, .6))))
soil = dirt()
RUTS = lambda x, y: min(abs(abs(x - (5.6 + .9 * math.sin(y * .17 + .6))) - .85), 9)   # the tracks of the lorries, on the right
def high(x, y):
    """Height of the ground: flat on the court, uneven around it."""
    k = min(1, max(0, (abs(x) - 2.75) / 1.2) if -1.3 < y < 16.3 else 1); r = RUTS(x, y)
    h = .05 * noise.noise(Vector((x * .45, y * .45, 1))) + .02 * noise.noise(Vector((x * 1.7, y * 1.7, 5))) - .055 * math.exp(-(r / .2) ** 2) + .03 * math.exp(-((r - .32) / .12) ** 2)
    return k * h + (.05 * max(0, abs(x) - 9) ** 1.1 if abs(x) > 9 else 0)
def sheet(name, x0, x1, y0, y1, nx, ny, mat, z=lambda x, y: 0, col=near):
    V = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    return mesh(name, [(x, y, z(x, y)) for x, y in V], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], mat, col, True)
sheet("earth", -22, 22, -26, 21.2, 300, 330, soil, high)
m = Mat("field"); geo = place(m); field = m.finish(m.mix(m.ramp(m.noise(.05, 5, co=geo), (.4, 0.), (.6, 1.)), "#a58f52", "#7f8446"), .95)
sheet("earth-far", -420, 420, -420, 420, 4, 4, field, lambda x, y: -.35, back)

# ——— the court: whatever was lying about, around white string
for s in (-1, 1): box(s * 2, 7.5, .004, .024, 15, .008, line, near, bevel=0)
for y in (0, 15): box(0, y, .0045, 4.02, .024, .008, line, near, bevel=0)
def edging(x0, y0, x1, y1, kinds):
    """Sleepers, scaffold boards and kerbs, end to end, none of them straight."""
    long = math.hypot(x1 - x0, y1 - y0); turn = math.atan2(-(x1 - x0), y1 - y0); u = 0
    while u < long - .3:
        kind = rnd.choice(kinds); w = min({"sleeper": 2.6, "board": 3.4, "kerb": 1.}[kind] * (.9 + .15 * rnd.random()), long - u); q = (u + w / 2) / long; x, y = x0 + (x1 - x0) * q, y0 + (y1 - y0) * q; t = turn + .006 * rnd.gauss(0, 1)
        if kind == "sleeper": o = box(x, y, .085, .24, w - .03, .19, sleeper, near, t, .018)
        elif kind == "board":
            o = box(x, y, .1, .05, w - .02, .22, plank, near, t, .006)
            for p in (.12, .88): px, py = x0 + (x1 - x0) * (u + w * p) / long, y0 + (y1 - y0) * (u + w * p) / long; box(px + .05 * math.copysign(1, x or 1) * abs(math.cos(t)), py + .05 * math.copysign(1, y - 7) * abs(math.sin(t)), .13, .045, .045, .34, pale, near, t, .004)
        else: o = box(x, y, .08, .15, w - .02, .2, concrete, near, t, .02)
        o.name = "edging"; u += w
edging(-2.68, -1.15, -2.68, 16.15, ("sleeper", "sleeper", "board")); edging(2.68, -1.15, 2.68, 16.15, ("board", "board", "kerb", "sleeper")); edging(-2.6, 16.2, 2.6, 16.2, ("sleeper",)); edging(-2.6, -1.2, 2.6, -1.2, ("board", "kerb"))

# ——— grass: straw, green tufts, wild oats, a few flowers
def straw(name, a_, b_, c_):
    m = Mat(name); own = m.node("ObjectInfo").outputs["Random"]; f = m.math("ADD", m.math("MULTIPLY", own, .55), m.math("MULTIPLY", m.noise(.35, 5, co=place(m)), .5))
    col = m.ramp(f, (.2, a_), (.5, b_), (.85, c_)); d = m.node("BsdfPrincipled", {"Base Color": col, "Roughness": .55}); t = m.node("BsdfTranslucent", {"Color": col}); m.L.new(m.node("MixShader", {0: .4, 1: d.outputs[0], 2: t.outputs[0]}).outputs[0], m.out.inputs[0]); return m.m
dry, green = straw("dry", "#9c8238", "#cfab58", "#ecd28c"), straw("green", "#4f6a24", "#73893a", "#a3a24e")
def tuft(col, mat, blades, h0, h1, wide, w=.0035, ear=None):
    V, Fc, E = [], [], []
    for _ in range(blades):
        x, y = wide * rnd.gauss(0, 1), wide * rnd.gauss(0, 1); h = h0 + (h1 - h0) * rnd.random(); a = rnd.random() * tau; l = h * (.12 + .5 * rnd.random()); c, s = math.cos(a), math.sin(a); o = len(V)
        for u, k in ((0, 1), (.4, .9), (.75, .6)): V += [(x + c * l * u * u - s * w * k, y + s * l * u * u + c * w * k, h * u * (1 - .12 * u)), (x + c * l * u * u + s * w * k, y + s * l * u * u - c * w * k, h * u * (1 - .12 * u))]
        V.append((x + c * l, y + s * l, h * .87)); Fc += [(o, o + 1, o + 3, o + 2), (o + 2, o + 3, o + 5, o + 4), (o + 4, o + 5, o + 6)]; E.append(V[-1])
    if ear:   # the ears of the wild oats, hanging
        for x, y, z in E:
            for k in range(7):
                a = rnd.random() * tau; q = Vector((x + .03 * math.cos(a), y + .03 * math.sin(a), z - .02 - .022 * k + .03)); o = len(V); V += [q, q + Vector((.005, 0, -.012)), q + Vector((0, 0, -.034)), q + Vector((-.005, 0, -.012))]; Fc.append((o, o + 1, o + 2, o + 3))
    return mesh("tuft", V, Fc, mat, col)
short, tall, lush = collection("short", True), collection("tall", True), collection("lush", True)
for i in range(5): tuft(short, dry if i < 4 else green, 44, .04, .15, .07)
for i in range(5): tuft(tall, dry, 34, .35, .8, .08, .003, True)
for i in range(4): tuft(lush, green if i else dry, 60, .1, .32, .09, .005)
def mask_at(X, Y, k): h, w = MASK.shape[:2]; i = np.clip(((zones.Y1 - Y) * 40).astype(int), 0, h - 1); j = np.clip(((X - zones.X0) * 40).astype(int), 0, w - 1); return MASK[i, j, k]
TUFTS = []
def grow(name, source, n, box_, keep, lo, hi):
    x0, x1, y0, y1 = box_; X, Y = x0 + (x1 - x0) * npr.random(n), y0 + (y1 - y0) * npr.random(n); d = np.array([noise.noise(Vector((a * .33, b * .33, 4))) + .5 * noise.noise(Vector((a * 1.2, b * 1.2, 8))) for a, b in zip(X, Y)])
    out = np.maximum(np.maximum(np.abs(X) - 2.85, -1.35 - Y), Y - 16.35); ruts = np.array([RUTS(a, b) for a, b in zip(X, Y)]); ok = (out > 0) & (npr.random(n) < keep(out, d) * np.clip(ruts / .35, .06, 1) * (1 - .8 * mask_at(X, Y, 0))); X, Y = X[ok], Y[ok]
    TUFTS.append((name, X, Y)); scatter(name, np.c_[X, Y, [high(a, b) - .005 for a, b in zip(X, Y)]], np.c_[npr.normal(size=(len(X), 2)) * .09, npr.random(len(X)) * tau], lo + (hi - lo) * npr.random(len(X)), source, near); print(name, len(X), flush=True)
grow("grass", short, 150000, (-16, 16, -18, 21), lambda o, d: np.clip(.32 + .9 * d + .05 * o, .02, 1), .7, 1.7); grow("grass-lush", lush, 30000, (-18, 18, -20, 21), lambda o, d: np.clip(1.6 * d - .25 + .03 * o, 0, .8), .7, 1.4); grow("grass-tall", tall, 26000, (-18, 18, -20, 21), lambda o, d: np.clip(1.5 * d - .55 + .11 * np.clip(o, 0, 9), 0, .75) * (o > 1), .7, 1.25)
# Along the edges, and in tufts on the court itself: they are part of the game.
n = 900; s = np.sign(npr.random(n) - .5); Y = -1 + 17 * npr.random(n); X = s * (2.86 + .1 * np.abs(npr.normal(size=n))); scatter("grass", np.c_[X, Y, np.zeros(n)], np.c_[np.zeros((n, 2)), npr.random(n) * tau], .6 + 1.1 * npr.random(n), short, near)
P = []
for x, y in ((-1.62, 5.6), (.35, 8.9), (1.72, 12.1), (-1.75, 14.2), (1.7, 3.9), (-.2, 13.2)): P += [(x + .11 * rnd.gauss(0, 1), y + .11 * rnd.gauss(0, 1), -.004) for _ in range(16)]
if not GAME: scatter("grass-court", P, np.c_[np.zeros((len(P), 2)), npr.random(len(P)) * tau], .5 + .6 * npr.random(len(P)), short, near)
petals = [flat("petal%d" % i, c, .6) for i, c in enumerate(("#c8261c", "#e9bc28", "#8f9fd6", "#f0ecdc"))]; blooms = [collection("bloom%d" % i, True) for i in range(4)]
for i, c in enumerate(blooms):
    b = Build(); h = (.36, .24, .5, .3)[i]; b.tube((0, 0, 0), (.02, .01, h), .0025, .002, green, 4); k = (4, 11, 9, 8)[i]; r = (.036, .017, .021, .02)[i]
    for j in range(k): a = j * tau / k; q = lambda u, t, z: (.02 + u * math.cos(a + t), .01 + u * math.sin(a + t), h + z); b.faces([q(0, 0, 0), q(r * .8, -.42 * 4 / k * 1.6, .012), q(r, 0, .016), q(r * .8, .42 * 4 / k * 1.6, .012)], [(0, 1, 2, 3)], petals[i])
    b.turned([(.0, .0), (.006, .003), (.0, .008)], .02, .01, h, (dark, petals[1], petals[2], petals[1])[i], 8); b.done(col=c, name="bloom")
    n = (170, 420, 130, 260)[i]; cx = [(rnd.uniform(-10, 10), rnd.uniform(-12, 20)) for _ in range(9)]; Q = np.array([(a + 1.1 * rnd.gauss(0, 1), b_ + 1.1 * rnd.gauss(0, 1)) for a, b_ in (rnd.choice(cx) for _ in range(n))]); Q = Q[(np.abs(Q[:, 0]) > 3.3) | (Q[:, 1] < -1.8) | (Q[:, 1] > 16.8)]; scatter("bloom", np.c_[Q, [high(*q) for q in Q]], np.c_[npr.normal(size=(len(Q), 2)) * .15, npr.random(len(Q)) * tau], .8 + .5 * npr.random(len(Q)), c, near)
# Stones, bits of brick and of block.
grits = collection("grits", True); gm = Mat("grit"); gm = gm.finish(gm.ramp(gm.node("ObjectInfo").outputs["Random"], (0, "#7a6d58"), (.4, "#a3957c"), (.75, "#cfc2a6"), (.93, "#a8573a")), .92)
for i in range(6):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); o = bpy.context.object; o.name = "gritstone"
    for v in o.data.vertices: v.co *= .7 + .6 * rnd.random(); v.co.z *= .7
    o.data.materials.append(gm); [c.objects.unlink(o) for c in list(o.users_collection)]; grits.objects.link(o)
n = 80000; X, Y = 18 * (npr.random(n) - .5), -8 + 29 * npr.random(n); d = np.array([noise.noise(Vector((a * .7, b * .6, 2))) for a, b in zip(X, Y)]); ok = npr.random(n) < np.clip(.3 + 1.2 * d, .06, 1) * np.where(np.abs(X) < 2.5, .5, 1) * (1 - .75 * mask_at(X, Y, 0)); X, Y = X[ok], Y[ok]; k = len(X); scatter("grit", np.c_[X, Y, [high(a, b) for a, b in zip(X, Y)]], npr.random((k, 3)) * 6, np.where(np.abs(X) < 2.7, .002 + .0025 * npr.random(k), .0025 + .011 * npr.random(k) ** 5 + .03 * npr.random(k) ** 12), grits, near)   # on the court, only the game draws stones that count

# ——— where the regulars sit, on the right; the sofa on the left, under the tree
def up(x, y): return (x, y, high(x, y) - .01)
spool(3.95, 4.3, near, pale, steel); parasol(up(4.55, 5.1), (.05, -.1), near, flat("awn-r", "#b9543f", .85), flat("awn-w", "#e6dcc3", .85), white_p)
chair(up(3.75, 3.35), 2.7, near, white_p); chair(up(4.75, 3.9), 1.3, near, green_p); chair(up(4.2, 5.35), -.25, near, white_p); chair(up(4.1, 9.3), 1.45, near, white_p); chair(up(-3.7, 13.4), -1.9, near, green_p, True)
cooler(up(3.45, 4.95), .35, near, blue_p, white_p, dark); b = Build(); b.turned([(.0, 0), (.045, 0), (.05, .1), (.042, .2), (.05, .22), (.0, .2)], 3.85, 4.4, .69, estate.glass, 16)
for x, y in ((4.12, 4.22), (3.98, 4.05), (4.1, 4.5)): b.turned([(.0, 0), (.026, 0), (.032, .1), (.029, .1), (.0, .02)], x, y, .69, white_p, 12)
b.done(col=near, name="glasses"); sofa(up(-4.0, 5.2), math.pi / 2 + .12, near, worn("velvet", "#7d4a34", "#5e3526", .95, "#a68a6a", .5, 4, .002), flat("foam", "#d9b95e", .95), sleeper)
tyres(-3.65, 9.0, near, dark, rnd); tyres(4.1, 12.2, near, dark, rnd, 2)
def panel(x, y, z, w, h, name, turn=0, frame=pale, t=.03, tilt=0):   # 3 cm in front of its board: closer, they mix when seen from far
    o = mesh("panel", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], cloth(name), near); l = o.data.uv_layers.new()
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = uv
    o.location, o.rotation_euler = (x, y, z), (0, tilt, turn); d = Vector((math.sin(turn), -math.cos(turn), 0)); q = box(*(Vector((x, y, z)) - d * (t / 2 + .03)), w + .04, t, h + .04, frame, near, turn, .004); q.rotation_euler[1] = tilt
# The club's board, painted by hand, on two stakes.
panel(-4.3, 1.3, 1.25, 1.5, .58, "boulodrome", .62, pale, .025, .04)
for q in (-.55, .55): box(-4.3 + q * math.cos(.62), 1.3 + q * math.sin(.62) + .05, .6, .06, .05, 1.35, pale, near, .62)

# ——— the houses, beyond the fence and the street
tar = Mat("tar"); tar = tar.finish(tar.mix(tar.ramp(tar.noise(.8, 6, .65, co=place(tar)), (.4, 0.), (.7, 1.)), "#6d6a66", "#85807a"), .92, tar.bump(tar.noise(150, 4, .8, co=place(tar)), .006, .8))
box(0, 24.6, -.13, 90, 5.4, .2, tar, near, 0, 0)
for y in (21.8, 27.4): box(0, y, -.02, 90, .18, .2, concrete, near, 0, .015); box(0, y + (.75 if y > 25 else -.75), -.04, 90, 1.35, .2, concrete, near, 0, 0)
W = estate.walls; S = estate.shut; HOUSES = ((-27.5, 30.9, 0, W[2], S[1], False, True), (-14.6, 30.9, 0, W[1], S[0], True, False), (-1.7, 30.9, 0, W[0], S[3], False, False), (24.6, 30.9, 0, W[3], S[2], False, False))
for x, y, t, wall, shut, mirror, tall_ in HOUSES: estate.house((x, y, .05), t, wall, shut, near, mirror, tall_)
estate.unfinished((11.4, 30.7, .05), 0, near)
for i in range(9): estate.house((-46 + 12.6 * i, 55 + 1.5 * (i % 2), .3), 0, W[(i * 2 + 1) % 5], S[(i * 3) % 5], back, i % 2 == 0, i % 3 == 1)
for x, y, t in ((-24, 26, math.pi / 2), (-24, 12, math.pi / 2), (-25, -3, math.pi / 2)): estate.house((x, y, .4), t, W[rnd.randrange(5)], S[rnd.randrange(5)], back, rnd.random() < .5, y == 12)
# Low walls in front, one of them never rendered, and the hedges.
for x0, x1, m_ in ((-28, -24.5, W[2]), (-21.5, -14.8, W[2]), (-14.4, -8.2, W[1]), (-4.6, -1.9, W[1]), (3.6, 9.4, estate.blocks), (17.6, 22.8, estate.blocks), (28.5, 36, W[3])): box((x0 + x1) / 2, 28.7, .45, x1 - x0, .2, .9, m_, near, 0, .01); box((x0 + x1) / 2, 28.7, .93, x1 - x0 + .04, .28, .06, concrete, near, 0, .01)
leaf_h = foliage("thuya", "#6f8f3a", "#2f4f1f"); sprig = collection("sprig", True)
for i in range(4): spray(rnd, leaf_h, sprig, 16, .26, .05)
def leafy(name, P, out, source, lo, hi, col): n = len(P); scatter(name, P, np.c_[.2 + npr.normal(size=n) * .45, npr.normal(size=n) * .4, np.arctan2(-out[:, 0], out[:, 1])], lo + (hi - lo) * npr.random(n), source, col)
def hedge(x0, x1, y, h, d=.8, n_=700):
    n = int(n_ * (x1 - x0)); f = npr.random(n); X = x0 + (x1 - x0) * npr.random(n); T = f < .3; Z = np.where(T, h, h * npr.random(n)); D = np.where(T, npr.random(n) - .5, -.5) * d; D += npr.normal(size=n) * .05; leafy("hedge", np.c_[X, y + D, Z + npr.normal(size=n) * .05 + .06 * np.sin(X * 3)], np.c_[npr.normal(size=n) * .5, np.where(T, npr.normal(size=n), -1)], sprig, .8, 1.5, near); box((x0 + x1) / 2, y, h / 2, x1 - x0 - .15, d * .8, h - .1, flat("hedge-core", "#1f2f16", .95), near, 0, 0)
hedge(-21.5, -14.8, 29.5, 1.7); hedge(-14.2, -8.4, 29.5, 1.45); hedge(28.6, 36, 29.5, 1.6)
# Chain-link fence, slack between its concrete posts, lying down where people walk through.
def fence_at(x): return 0 if 1.9 < x < 4.3 else 1
f = Build(); GY = 19.4
for i, x in enumerate(np.arange(-21, 22, 2.4)):
    t = .05 * rnd.gauss(0, 1) + (.55 if abs(x - 3) < 1.3 else 0); f.box(x, GY + .08, -.1, .1, .1, 1.75, concrete, -t, 0)
f.done(col=near, name="posts"); f = Build(); wire = flat("wire", "#8f968f", .45, Metallic=.7); H = 1.45; g = .085
sag = lambda x, z: (x, GY + .06 * math.sin(x * 2.6) * z + .04 * math.sin(x * .9), z * (1 - .05 * abs(math.sin((x + 21) * math.pi / 2.4))) + .06)
for i in range(int(43 / g)):
    x = -21 + i * g
    for s in (-1, 1):
        a, c = x, x + s * H
        if min(a, c) < -21 or max(a, c) > 21.5: continue
        for k in range(4):
            u0, u1 = k / 4, (k + 1) / 4; p, q = a + (c - a) * u0, a + (c - a) * u1
            if fence_at((p + q) / 2): f.tube(sag(p, H * u0), sag(q, H * u1), .0022, .0022, wire, 3)
for z in (.05, .72, H): [f.tube(sag(x, z), sag(x + .3, z), .003, .003, wire, 3) for x in np.arange(-21, 21, .3) if fence_at(x)]
f.done(col=near, name="fence")
# The developer's board, on its posts since 2009.
panel(-4.3, 18.2, 2.6, 4.6, 2.85, "promolot", .1, plank, .05, .035)
for q in (-1.7, 1.7): box(-4.3 + q * math.cos(.1), 18.32 + q * math.sin(.1), 1.9, .14, .14, 4.0, sleeper, near, .1, .01); o = box(-4.3 + q * math.cos(.1), 19.1 + q * math.sin(.1), 1.05, .09, .09, 2.7, sleeper, near, .1, .01); o.rotation_euler[0] = .62
van((9.3, 23.0, .07), math.pi, near, paint("van-white", "#e8e6de", .3, "#b0a48e", .2), estate.glass, dark, steel, flat("lamp-red", "#a52a1c", .3)); panel(20.2 - 13.4, 19.25, .82, 1.9, .67, "garage", -.03, steel, .02)
# Street lamps, and the line that brings the current on its wooden poles.
for x in (-10.2, 12.8): b = Build(); b.tube((x, 22.4, 0), (x, 22.4, 6.4), .07, .045, steel, 10); b.tube((x, 22.4, 6.35), (x, 23.6, 6.7), .035, .03, steel, 8); b.box(x, 23.85, 6.62, .22, .62, .12, steel); b.done(col=near, name="lamp")
poles = [(-34, 20.9), (-12.5, 20.7), (15.6, 20.8), (38, 21.1)]
for x, y in poles: b = Build(); b.tube((x, y, -.3), (x + .06, y, 8.2), .14, .095, sleeper, 12); b.box(x + .06, y, 7.7, 1.5, .09, .11, sleeper); [b.turned([(.02, 0), (.05, .03), (.03, .06), (.045, .09), (.0, .13)], x + .06 + q, y, 7.81, white_p, 10) for q in (-.65, 0, .65)]; b.done(col=near, name="pole")
def cable(a, c, drop, r=.011, col=near):
    b = Build(); a, c = Vector(a), Vector(c); pt = lambda u: a.lerp(c, u) - Vector((0, 0, 4 * drop * u * (1 - u)))
    for k in range(18): b.tube(pt(k / 18), pt((k + 1) / 18), r, r, dark, 4)
    b.done(col=col, name="cable")
for (x0, y0), (x1, y1) in zip(poles, poles[1:]):
    for q in (-.65, 0, .65): cable((x0 + q, y0, 7.9), (x1 + q, y1, 7.9), .75)
cable((-12.5, 20.7, 7.5), (-9.6, 31.4, 3.6), .35); cable((15.6, 20.8, 7.5), (4.5, 31.4, 3.7), .5)

# ——— the other end: the works that stopped
digger(up(3.9, -8.3), 2.5, near, yellow, dark, steel, estate.glass, rust, flat("seat", "#2b2b2b", .8))
caravan(up(-5.4, -9.4), math.pi - .16, near, paint("caravan", "#e9e2cf", .45, "#a08c6c", .3), flat("band", "#a8623a", .6), estate.glass, dark, steel, estate.curtain)
toilet(up(-9.3, -7.6), math.pi - .35, near, paint("toilet", "#2f7fb5", .5, "#a9bcc2", .35), white_p, dark); mixer(up(.5, -5.0), 2.2, near, orange, steel, dark, blocks)
one = block(blocks, near); one.location = (0, 0, -50); one.hide_render = True
def lay(x, y, z, turn, col=near): o = copy_of(one, (x, y, z), turn, 1, col); m = o.modifiers.new("b", "BEVEL"); m.width, m.segments, m.limit_method = .004, 1, "ANGLE"; return o
def stack(x, y, turn, layers, drop=0):
    b = Build(); pallet(b, x, y, high(x, y), pale, turn); b.done(col=near, name="pallet"); c, s = math.cos(turn), math.sin(turn); z = high(x, y) + .122
    for l in range(layers):
        for i in range(2):
            for j in range(4):
                if l == layers - 1 and (i * 4 + j) < drop: continue
                u, v = (i - .5) * .52 + .006 * rnd.gauss(0, 1), (j - 1.5) * .205; lay(x + c * u - s * v, y + s * u + c * v, z + .2 * l, turn + .015 * rnd.gauss(0, 1))
stack(-1.3, -6.0, .15, 5, 3); stack(-.1, -7.4, -.1, 4, 5); stack(-6.9, -6.2, .5, 2, 5)
for x, y, z, t in ((-2.35, -5.2, 0, .9), (-2.0, -4.7, 0, 2.2), (.95, -6.4, 0, .4), (-.3, -5.0, 0, 1.3)): lay(x, y, high(x, y), t)
pipe(8.4, -4.9, high(8.4, -4.9), .5, 2.3, .35, concrete, near); pipe(9.5, -5.3, high(9.5, -5.3), .5, 2.3, .35, concrete, near); pipe(8.96, -5.1, .86, .5, 2.3, .35, concrete, near)
# Sand and gravel, tipped and forgotten: weeds have started on them.
def heap(x, y, r, h, mat):
    n, k = 60, 18; V = [(x + r * u * math.cos(a) * (1 + .13 * noise.noise(Vector((2 * math.cos(a), 2 * math.sin(a), x)))), y + r * u * math.sin(a) * .85, high(x, y) - .08 + h * (1 - u) ** .85 * (1 + .1 * noise.noise(Vector((u * 4, a, y)))) + .05 * noise.noise(Vector((x + r * u * math.cos(a), r * u * math.sin(a), 1)) * 3) * (u > .05)) for u in [j / k for j in range(k + 1)] for a in [i * tau / n for i in range(n)]]
    return mesh("heap", V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)][::1], mat, near, True)
sand = earth("sand-heap", ("#b89868", "#c9a975", "#d8bb88", "#e5cc9d"), "#a08254"); heap(-2.9, -10.9, 1.9, 1.15, sand); heap(9.9, -10.8, 2.6, 1.5, soil)
P = [(-2.9 + 1.7 * math.cos(a) * u, -10.9 + 1.45 * math.sin(a) * u, 1.1 * (1 - u) ** .85) for a, u in ((rnd.random() * tau, .55 + .45 * rnd.random()) for _ in range(70))]; scatter("grass", P, np.c_[np.zeros((70, 2)), npr.random(70) * tau], 1 + npr.random(70), lush, near)
# Site fence: steel panels in their concrete feet, some of them leaning, tied with whatever was at hand.
galva = flat("galva", "#a9adab", .4, Metallic=.8)
def heras(x, y, turn, lean=0):
    b = Build(); w, h = 3.4, 2.0
    for s in (-1, 1): b.tube((s * w / 2, 0, .02), (s * w / 2, 0, h), .021, .021, galva, 8)
    for z in (.18, h - .02): b.tube((-w / 2, 0, z), (w / 2, 0, z), .019, .019, galva, 8)
    for k in range(1, 34): b.tube((-w / 2 + k * .1, 0, .18), (-w / 2 + k * .1, 0, h), .0024, .0024, galva, 3)
    for z in np.arange(.38, h - .1, .24): b.tube((-w / 2, 0, z), (w / 2, 0, z), .0028, .0028, galva, 3)
    o = b.done((x, y, high(x, y)), turn, col=near, name="site-fence"); o.rotation_euler = (lean, 0, turn)
    for s in (-1, 1): q = box(x + s * w / 2 * math.cos(turn), y + s * w / 2 * math.sin(turn), high(x, y) + .06, .22, .68, .13, concrete, near, turn, .02); q.name = "foot"
FY = -13.4
for i, (x, t, l) in enumerate(((-12.6, .06, 0), (-9.1, -.03, .06), (-5.6, .04, 0), (-2.1, .0, -.03), (1.4, -.05, .0), (4.9, .06, .13), (8.4, .0, 0), (11.9, -.08, -.02))): heras(x, FY + .12 * math.sin(i * 2), t, l)
panel(1.0, FY + .1, 1.22, .92, 1.18, "interdit", math.pi - .05, steel, .012)
# An unfinished wall on the right: five courses, then nothing, and the rods of the corner.
for l in range(6):
    n_ = 13 - 2 * l - (l > 3)
    for k in range(n_): lay(10.4 + .012 * rnd.gauss(0, 1), 1.2 + .51 * k + (.25 if l % 2 else 0), high(10.4, 3) + .2 * l, math.pi / 2)
b = Build(); [b.tube((10.4 + q, .9 + r, 0), (10.4 + q + .06, .9 + r, 2.1), .007, .007, rust, 5) for q in (-.06, .06) for r in (-.06, .06)]; b.done(col=near, name="rods")

# ——— the only tree, on the left, and bushes all around
bark_ = bark(); leaf = foliage("leaf", "#a3b04a", "#4a6a24"); sprays = collection("sprays", True)
for i in range(6): spray(rnd, leaf, sprays, 30, .62, .075)
KINDS, tops = [], []
for i, seed in enumerate((14, 41)): c = collection(f"tree{i}"); KINDS.append(c); tops.append(tree(f"tree{i}", seed, bark_, sprays, c, .3, 2.6, voxel=.045, thin=.8, reach=.8, keep_leaves=False)); bpy.context.view_layer.layer_collection.children[c.name].exclude = True
crowns = collection("crowns"); PLACED, CROWN, TWIGS = [], [], []
def plant(source, x, y, z, s, turn): o = bpy.data.objects.new("plant", None); o.instance_type, o.instance_collection = "COLLECTION", source; o.location, o.scale, o.rotation_euler = (x, y, z), (s, s, s), (0, 0, turn); return link(o, crowns)
for i, x, y, k in ((0, -7.7, 11.6, .92), (1, -14.5, 18.6, .85), (0, 12.8, 15.4, .8), (1, -14.6, -9.5, .9), (0, 14.4, -3.2, .85)):
    turn = rnd.random() * tau; plant(KINDS[i], x, y, -.03, k, turn); PLACED.append((i, x, y, -.03, k, turn)); spin = Matrix.Rotation(turn, 3, "Z"); at = lambda p: Vector((x, y, -.03)) + k * (spin @ p); P, R, S_, tw = tops[i]; Q = ([], [], [])
    for p, q, s_ in zip(P, R, S_):
        v = at(p)
        if noise.noise(v * .6) + .3 * noise.noise(v * 1.5) < -.2: continue
        for l, e_ in zip(Q, (v, (q[0], q[1], q[2] + turn), s_ * k)): l.append(e_)
    CROWN += [(*map(float, p_), k_, 0) for p_, k_ in zip(Q[0], Q[2])]; scatter("crown", *Q, sprays, crowns); TWIGS.append([[(at(q), a * k) for q, a in pts] for pts in tw]); twigs("twigs", TWIGS[-1], bark_, crowns)
bush_leaf = foliage("bramble", "#8c9f45", "#33521f"); bushes = collection("bushes", True)
for i in range(4): spray(rnd, bush_leaf, bushes, 18, .5, .085)
BUSHES = []
def inside(x, y): return abs(x) < 15.6 and -13.2 < y < 18.8   # what the game shows as leaves, and not in the picture all around
def bush(x, y, r, h, n, col=near):
    q = npr.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q[:, 2] = np.abs(q[:, 2]); k = (.6 + .45 * npr.random((n, 1))) * (1 + .25 * np.sin(q[:, :1] * 6 + x) * np.cos(q[:, 1:2] * 5 + y)); P = q * k * (r, r, h) + (x, y, high(x, y) if abs(x) < 22 else 0); BUSHES.append(P) if inside(x, y) else None; leafy("bush-in" if inside(x, y) else "bush", P, q, bushes, .7, 1.5, col)
for x, y, r, h in ((-8.6, 14.6, 1.3, 1.3), (-10.2, 5.2, 1.7, 1.6), (-11.4, 11.6, 1.8, 1.9), (-9.2, -.6, 1.2, 1.1), (12.2, 7.4, 1.5, 1.5), (13.6, 12.4, 1.9, 1.8), (10.6, 17.6, 1.3, 1.1), (12.8, -7.4, 1.6, 1.4), (-12.4, -7.2, 1.7, 1.8), (-17, 3, 2.4, 2.6), (-17, 9, 2.2, 2.3), (-17.5, 15, 2.5, 2.4), (-17, -8, 2.4, 2.6), (17.5, 4, 2.4, 2.4), (18, 10, 2.6, 2.8), (17.6, -8, 2.5, 2.4), (18.5, 16, 2.3, 2.2), (-10, 20.3, 1.1, .9), (8.9, 18.7, .9, .8)): bush(x, y, r, h, int(620 * r))
# The countryside behind the works: hedges, poplars, the water tower, hills.
for i in range(46): a = math.pi + math.pi * (i + .5) / 46; d = 34 + 26 * rnd.random(); bush(d * math.cos(a) * 1.5, -12 + d * math.sin(a), 3 + 2.4 * rnd.random(), 2.6 + 2.6 * rnd.random(), 900, back)
pop_leaf = foliage("poplar", "#b3b255", "#5d7530"); pops = collection("pops", True)
for i in range(3): spray(rnd, pop_leaf, pops, 26, .8, .13)
for i in range(17):
    x, y, h = -75 + 7.6 * i + rnd.gauss(0, 1.6), -104 - .5 * i + rnd.gauss(0, 2), 17 + 9 * rnd.random(); n = 3400
    if rnd.random() < .16: continue   # one of them fell
    t = npr.random(n) ** .8; a = npr.random(n) * tau; r = 1.9 * np.sin(np.clip(t * .97 + .05, 0, 1) * math.pi) ** .75 * (1 - .45 * t) * (.45 + .75 * npr.random(n) ** .6) * (1 + .3 * np.sin(t * 23 + a * 2 + i)); lean = rnd.gauss(0, .025)
    scatter("poplar", np.c_[x + r * np.cos(a) + lean * h * t, y + r * np.sin(a), .5 + h * t], np.c_[1.1 + .3 * npr.normal(size=n), .3 * npr.normal(size=n), a - math.pi / 2], .7 + .7 * npr.random(n), pops, back); lathe([(.3, 0), (.2, h * .5), (.05, h * .95)], x, y, 0, sleeper, back, 8)
tower = worn("tower", "#d9d2c2", "#c4bcab", amount=.4, scale=.2); lathe([(3.1, 0), (2.7, 14), (2.9, 21), (7.4, 26), (7.7, 27), (7.7, 31.5), (7.2, 32.3), (0, 33.4)], 44, -128, -1, tower, back, 40)
def ridge(y, z0, h, c, seed, far):
    n = 160; V = []
    for i in range(n + 1): x = -far + 2 * far * i / n; V += [(x, y, z0), (x, y, z0 + h * (.55 + .5 * noise.noise(Vector((x / far * 3.1, seed, 0))) + .16 * noise.noise(Vector((x / far * 13, seed, 3)))))]
    e = Mat("ridge%d" % seed); q = e.node("Emission", {"Color": c, "Strength": 1}); e.L.new(q.outputs[0], e.out.inputs[0]); o = mesh("ridge", V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], e.m, back); o.visible_shadow = False; o.visible_diffuse = False
for s in (1, -1): ridge(s * 390, -1, 46, "#8f9a9a" if s < 0 else "#8b9c9f", 3 + s, 700); ridge(s * 320, -1, 22, "#7f8a6c" if s < 0 else "#76865f", 7 + s, 600)

# ——— light and sky: the end of a summer afternoon, a few high clouds
o = bpy.data.lights.new("sun", "SUN"); o.energy, o.angle, o.color = 13, .011, (1, .77, .5); link(bpy.data.objects.new("sun", o)).rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; T = w.node_tree; bg = T.nodes["Background"]; N, L = T.nodes, T.links
sky = N.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"; sky.sun_disc = False; sky.sun_elevation = math.asin(SUN.z); sky.sun_rotation = math.atan2(SUN.x, SUN.y); sky.air_density, sky.aerosol_density = 1.3, .8
tc = N.new("ShaderNodeTexCoord"); xyz = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], xyz.inputs[0])
def op(kind, a, b): n = N.new("ShaderNodeMath"); n.operation = kind; [L.new(v, s) if isinstance(v, bpy.types.NodeSocket) else setattr(s, "default_value", v) for s, v in zip(n.inputs, (a, b))]; return n.outputs[0]
z = op("ADD", op("MAXIMUM", xyz.outputs[2], 0), .12); at_ = N.new("ShaderNodeCombineXYZ"); L.new(op("DIVIDE", xyz.outputs[0], z), at_.inputs[0]); L.new(op("DIVIDE", xyz.outputs[1], op("MULTIPLY", z, .45)), at_.inputs[1])
cl = N.new("ShaderNodeTexNoise"); L.new(at_.outputs[0], cl.inputs[0]); cl.inputs["Scale"].default_value, cl.inputs["Detail"].default_value, cl.inputs["Roughness"].default_value, cl.inputs["Distortion"].default_value = .55, 9, .62, .5
rp = N.new("ShaderNodeValToRGB"); L.new(cl.outputs[0], rp.inputs[0]); rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .47, .7; mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(op("MULTIPLY", rp.outputs[0], .75), mx.inputs[0]); L.new(sky.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (11, 9, 7, 1); L.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = .15
sc.render.engine = "CYCLES"; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.use_fast_gi = True; sc.cycles.ao_bounces_render = 2; w.light_settings.distance = 8; sc.cycles.transparent_max_bounces = 8; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.sample_clamp_indirect = 6
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .62
def camera(x, y, z, yaw, pitch, fov):
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 1500; o = link(bpy.data.objects.new("c", cam)); o.location = (x, y, z); o.rotation_euler = (math.pi / 2 - pitch, 0, -yaw); sc.camera = o; return o
def render(path, w, h, samples):
    sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = w, h, samples; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print("render", path, round(time.time() - t), "s", flush=True)

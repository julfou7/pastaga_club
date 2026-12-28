"""The other end of the court, behind the first circle: teams face it every other mène. A stand full of people, then the
quay, a baroque town hall between two long blocks of stone with their loggias, and the old town that climbs behind.
Read by port.py, once everything else is there: its own draws, so that nothing moves on the other side."""
rng = random.Random(2600); STAND0 = ("near", 2, 4, -5.6, 5.6)   # also in lib/port.js
# ——— close to the court: covers on the barriers, the stand, flags. Meshes of the game, under the name "bout".
def bout(b, **k): return b.done(col=near, name="bout", **k)
for i, name in enumerate(("cover-red", "cover-yellow", "cover-blue")):
    x = (1 - i) * 2.12; o = sheet(name, 2.06, .62, .012); o.name = "bout"; o.location, o.rotation_euler[2] = (x, -1.62, .47), math.pi; b = Build()
    for z in (.06, .7): b.tube((x - 1.05, -1.66, z), (x + 1.05, -1.66, z), .018, .018, tube_, 8)
    for q in (-1.05, 1.05): b.tube((x + q, -1.66, 0), (x + q, -1.66, .72), .018, .018, tube_, 8); b.tube((x + q, -1.5, .02), (x + q, -1.95, .02), .018, .018, tube_, 6)
    bout(b)
_, _, rows0, a0, e0 = STAND0; b = Build(); first, lo, d, r = 5.4, .62, STEP["depth"], STEP["rise"]
for row_ in range(rows0):
    z = lo + row_ * r; top = z - .42; y = -first - row_ * d; b.box(0, y - .06, top - .05, e0 - a0, d, .05, deckm); b.box(0, y + .33, top - .4 if row_ else 0, e0 - a0, .02, .4 if row_ else top, deckm)
    for i in range(int((e0 - a0 - .5) / .58) + 1):
        if i % 10 == 9: continue
        seat(b, Matrix.Translation((a0 + .45 + i * .58, y, z)) @ Matrix.Rotation(math.pi, 4, "Z"), seatm[rng.randrange(3)])
back0, top0 = -first - rows0 * d + .3, lo + (rows0 - 1) * r - .42
for u in np.linspace(a0, e0, 7):
    for row_ in range(rows0): b.tube((u, -first - row_ * d - .3, 0), (u, -first - row_ * d - .3, max(.05, lo + row_ * r - .45)), .024, .024, tube_, 6)
    b.tube((u, back0, 0), (u, back0, top0 + 1.4), .024, .024, tube_, 6)
for k in (.25, .65, 1.05, 1.38): b.tube((a0, back0, top0 + k), (e0, back0, top0 + k), .02, .02, tube_, 6)
for u in (a0, e0):
    for k in (.55, 1.): b.tube((u, -first + .2, lo + k - .42), (u, back0, top0 + k), .02, .02, tube_, 6)
    for row_ in range(rows0): b.tube((u, -first - row_ * d + .2, 0), (u, -first - row_ * d + .2, lo + row_ * r + .55), .02, .02, tube_, 6)
bout(b)
before = set(near.objects)
for x, y, name, t in ((-6.3, -5.2, "yellow", math.pi - .15), (6.5, -5.0, "red", math.pi + .1), (9.4, -7.6, "blue", math.pi), (-8.9, -6.6, "blue", math.pi + .1)): feather(x, y, name, 5.1, t)
flag(-7.9, -8.4, 6.8, blue, white, 4, math.pi + .4); flag(8.6, -8.8, 6.6, yellow, red, 6, math.pi - .5)
for o in set(near.objects) - before: o.name = "bout"
# ——— the quay goes round the end of the harbour, on the side of the town
LINE = -64; TX = 1.5
mesh("quayland", [(EDGE_X, -400, .0), (420, -400, .0), (420, -24, .0), (EDGE_X, -24, .0)], [(0, 1, 2, 3)], paving, far); box(EDGE_X + 205, -23.8, -1.1, 410, .5, 2.4, curb, far, bevel=0); mesh("quayland", [(-420, -400, 0), (-60, -400, 0), (-60, -30, 0), (-420, -30, 0)], [(0, 1, 2, 3)], paving, far)
for y0, w in ((-46, 14), (-61, 15)): b, _ = front(town, rng, w, 4, pale_[2 if w == 14 else 0], town.shut[1], awning=(cb, cw)); b.done((-24, y0, 0), math.pi / 2, col=far, name="front")
hall, hall2, trim2 = worn("hall", "#efd6b4", "#e2c096", .85, "#a08059", .4, .6), worn("hall2", "#e3c39a", "#d3ad80", .85, "#927149", .45, .5), worn("hall3", "#f7ecd6", "#e9d8b8", .8, "#a8906a", .35, 1.2)
gild = flat("gild", "#d9a93f", .3, Metallic=.8); tri = [flat("tri%d" % i, c, .8) for i, c in enumerate(("#24498f", "#f4f0e6", "#c5392f"))]
def arch(b, x, z, w, h, m, y=-.02, n=14):
    """A round-headed opening: `h` up to the spring of the arch."""
    P = [(x - w / 2, z), (x + w / 2, z), (x + w / 2, z + h)] + [(x + w / 2 * math.cos(t), z + h + w / 2 * math.sin(t)) for t in np.linspace(0, math.pi, n)[1:-1]] + [(x - w / 2, z + h)]
    b.faces([(p, y, q) for p, q in P], [tuple(range(len(P)))], m)
def pediment(b, x, z, w, h, m, out=.35):
    b.faces([(x - w / 2, -out, z), (x + w / 2, -out, z), (x, -out, z + h), (x - w / 2, .1, z), (x + w / 2, .1, z), (x, .1, z + h)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], m)
def town_hall():
    """Two storeys and an attic, in pink stone: a wide middle with its balcony on columns, two wings under their pediments.
    Its front looks towards -y. About 31 m by 18 m, 17.5 m to the ridge."""
    b = Build(); W, D, G, N, A = 31, 18, 5.4, 11.4, 13.4
    b.box(0, D / 2, 0, W - .3, D, A, hall)
    for s in (-1, 1): b.box(s * 11.4, -.45, 0, 8.2, 1.2, A, hall)           # the wings stand out a little
    def out(x): return -1.05 if abs(x) > 7.3 else 0
    # Courses of cut stone on the ground floor.
    for k in range(9):
        for x, w in ((0, 14.6), (-11.4, 8.26), (11.4, 8.26)): b.box(x, out(x) + .02, .2 + k * .58, w, .14, .5, hall2)
    for z, h, o in ((G - .1, .34, .3), (N - .15, .3, .28), (N + .15, .22, .5), (A - .15, .24, .36), (A + .09, .16, .55)):
        b.box(0, -o / 2 + .02, z, 14.9, o, h, trim2)
        for s in (-1, 1): b.box(s * 11.4, -1.05 - o / 2, z, 8.3 + o, o + .2, h, trim2)
        b.box(0, D / 2, z, W + 2 * o, D, h, trim2)
    xs = [-13.4, -9.4, -5.2, -2.6, 0, 2.6, 5.2, 9.4, 13.4]
    for i, x in enumerate(xs):
        o = out(x); mid = abs(x) < 7
        # Ground floor: a great door in the middle, arches on both sides.
        b.box(x, o - .1, 0, 1.9 if x else 2.7, .16, 4.4 if x else 4.7, trim2); arch(b, x, .1, 1.35 if x else 2.1, 3.0, town.pane(.6) if x else town.dark, o - .2)
        b.box(x, o - .24, 3.8 if x else 4.25, .4, .14, .6, hall2)
        # The noble floor: tall windows, round and pointed pediments in turn.
        b.box(x, o - .1, G + .9, 1.95, .16, 3.95, trim2); b.box(x, o - .2, G + 1.0, 1.4, .06, 3.4, town.pane(.8)); b.box(x, o - .24, G + 1.0, .07, .06, 3.4, trim2)
        for u in (.36, .68): b.box(x, o - .24, G + 1. + 3.4 * u, 1.4, .06, .06, trim2)
        for q in (-1, 1): b.box(x + q * .98, o - .3, G + .9, .16, .2, 3.6, hall2)
        b.box(x, o - .26, G + 4.55, 2.3, .4, .18, trim2)
        if i % 2: pediment(b, x, G + 4.73, 2.3, .62, trim2, .45 - o)
        else: b.turned([(1.15, -.2), (1.15, .2)], x, o - .05, G + 4.75, trim2, 20, 1, .3); b.faces([(x + 1.15 * math.cos(t), o - .46, G + 4.73 + .6 * math.sin(t)) for t in np.linspace(0, math.pi, 12)], [tuple(range(12))], trim2)
        # The attic, with its small square windows.
        b.box(x, o - .06, N + .55, 1.5, .1, 1.2, trim2); b.box(x, o - .12, N + .68, 1.1, .05, .95, town.pane(.3))
    # Pilasters with their leaves, between the windows.
    for x in (-15.2, -11.4, -7.6, -6.5, -3.9, -1.35, 1.35, 3.9, 6.5, 7.6, 11.4, 15.2):
        o = out(x); b.box(x, o - .12, G + .3, .62, .22, N - G - .5, trim2); b.box(x, o - .18, N - .85, .82, .34, .6, hall2); b.box(x, o - .18, G + .3, .78, .32, .3, trim2)
    # The balcony of the middle, on four pairs of columns, its balusters, the arms above the door.
    for x in (-5.9, -4.6, -2.0, -1.5, 1.5, 2.0, 4.6, 5.9): b.turned([(.34, 0), (.34, .3), (.24, .4), (.22, 3.9), (.34, 4.3), (.36, 4.6)], x, -1.75, 0, trim2, 16)
    b.box(0, -1.1, 4.6, 13.6, 2.1, .5, trim2); b.box(0, -2.12, 6.05, 13.6, .22, .16, trim2)
    for q in np.linspace(-6.65, 6.65, 45): b.turned([(.06, 0), (.1, .3), (.05, .55), (.07, .95)], q, -2.12, 5.1, trim2, 8)
    for q in (-6.7, -3.4, 0, 3.4, 6.7): b.box(q, -2.12, 5.1, .34, .34, 1.15, trim2)
    # Above the middle: two garlands, and the bust that everyone greets, a boule in its arms.
    b.box(0, -.25, N + .3, 3.2, .5, 2.4, trim2); arch(b, 0, N + .5, 1.8, 1.1, hall2, -.53)
    b.turned([(.62, 0), (.6, .35), (.3, .55), (.22, .7), (.3, .85), (.33, 1.1), (.2, 1.32), (.0, 1.38)], 0, -.62, N + .5, trim2, 18, 1, .7); b.turned([(.0, -.26), (.18, -.18), (.26, 0), (.18, .18), (.0, .26)], .3, -.98, N + .85, steel, 14)
    for s in (-1, 1): b.tube((s * 1.75, -.35, N + 1.9), (s * 2.9, -.3, N + .7), .3, .1, trim2, 8); b.turned([(.0, 0), (.3, .1), (.36, .4), (.14, .7), (.2, .85), (.0, 1.05)], s * 6.6, -.1, A + .2, trim2, 12)
    pediment(b, 0, N + 2.7, 4.2, 1.1, trim2, .6)
    for s in (-1, 1):
        pediment(b, s * 11.4, A + .25, 9.1, 2.0, trim2, 1.7); pediment(b, s * 11.4, A + .52, 7.0, 1.4, hall2, 1.78); b.turned([(.62, 0), (.62, .06)], s * 11.4, -1.82, A + 1.0, trim2, 20, 1, .1)
        for x in (7.6, 11.4, 15.2): b.turned([(.0, 0), (.3, .1), (.36, .4), (.14, .7), (.2, .85), (.0, 1.05)], s * x, -1.2, A + (.3 if x != 11.4 else 2.2), trim2, 12)
    # A low hipped roof of tiles, two chimneys.
    e = .7; z = A + .25; R = 3.4
    b.faces([(-W / 2 - e, -.4, z), (W / 2 + e, -.4, z), (W / 2 + e, D + e, z), (-W / 2 - e, D + e, z), (-W / 2 + 8, D / 2, z + R), (W / 2 - 8, D / 2, z + R)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], town.roof)
    for x in (-6, 6): b.box(x, D / 2 + 1, z + 1.8, 1.4, .8, 2.6, hall)
    # Three flags on the balcony.
    for x, cs in ((-1.1, (tri[0], tri[1], tri[2])), (0, (tri[1], tri[0], tri[1])), (1.1, (cb, cy, cb))):
        b.tube((x, -2.1, 6.1), (x * 1.5, -3.6, 9.0), .035, .03, trim2, 6)
        for k, c in enumerate(cs):
            p = lambda u, v: (x * 1.5 + .05 + (.55 * u) * (1 if x >= 0 else -1), -3.55 + .5 * v + .1 * math.sin(u * 3 + v * 4), 8.85 - 1.75 * v - .1 * u)
            for j in range(4): b.faces([p(k, j / 4), p(k + 1, j / 4), p(k + 1, (j + 1) / 4), p(k, (j + 1) / 4)], [(0, 1, 2, 3)], c)
    return b
town_hall().done((TX, LINE, 0), math.pi, col=far, name="hall")
ashlar = slabs("ashlar", "#e8cfa2", "#d9b985", "#9c8159", 1.9, .85, bump=.01, co=None); block_, slab_ = worn("block", "#ecd5ab", "#dcbd8b", .85, "#a3855c", .4, .7), worn("slab", "#f0e2c6", "#dfcba6", .85, "#a08a66", .4, .9)
wood2 = flat("blinds", "#a8693a", .7); wood3 = flat("blinds2", "#c08a52", .7)
def long_block(w, floors=5):
    """The blocks rebuilt after the war: solid stone, a public gallery at the foot, deep loggias in regular order, a set-back floor under the tiles."""
    b = Build(); G, S, D = 4.6, 3.05, 13; H = G + floors * S; n = round(w / 3.5); p = w / n; b.box(w / 2, D / 2 + 1.7, 0, w - .3, D - 3.6, H - .1, block_)
    for s in (0, w): b.box(s + (.42 if not s else -.42), D / 2, 0, .96, D + .04, H + .02, block_)   # a little proud of what they hold, or they fight for the same plane
    for i in range(n + 1): b.box(min(w - .35, max(.35, i * p)), .4, 0, .7, .8, H, block_)
    b.box(w / 2, .5, G - .7, w, 1., .7, block_); b.box(w / 2, .35, H - .5, w + .5, 1.6, .5, slab_)
    for i in range(n):
        x = (i + .5) * p; b.box(x, 3.3, .1, p * .8, .1, 3.1, town.pane(.75)); b.box(x, 3.2, 3.0, p * .84, .3, .5, town.cloths[rng.choice((0, 2, 3, 4))])
        for f in range(floors):
            z = G + f * S; b.box(x, .88, z - .12, p, 1.68, .26, slab_); b.box(x, 1.66, z + .1, p * .78, .08, 2.45, town.pane(.35)); b.box(x, .12, z + 1.08, p - .7, .06, .05, town.iron)
            for q in np.linspace(-.5, .5, 9): b.box(x + q * (p - .8), .12, z + .14, .03, .03, .95, town.iron)
            k = rng.random()
            if k < .62: s = rng.choice((-1, 1)); b.box(x + s * p * .19, .62, z + .13, p * .36, .07, 2.62, rng.choice((wood2, wood3)))
            if k > .8: b.box(x, .3, z + 2.05, p - .74, .5, .06, town.cloths[rng.choice((0, 1, 3))])
    b.box(w / 2, D / 2 + 2, H, w - 3, D - 5, 2.9, block_)
    for i in range(n - 1): b.box((i + 1) * p, 4.42, H + .3, p * .55, .1, 2.2, town.pane(.4))
    e = .7; z = H + 2.9; b.faces([(1.5 - e, 4.5 - e, z), (w - 1.5 + e, 4.5 - e, z), (w - 1.5 + e, D - .5 + e, z), (1.5 - e, D - .5 + e, z), (6, D / 2 + 2, z + 1.9), (w - 6, D / 2 + 2, z + 1.9)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], town.roof)
    return b
# From the left of the players who face the town, then on.
for x1, w, f in ((-19, 38, 5), (-61, 40, 5), (-105, 42, 4)): long_block(w, f).done((x1, LINE - 1, 0), math.pi, col=far, name="block")
for x0, w, f in ((22, 40, 5), (66, 42, 5), (112, 40, 5), (156, 44, 4), (204, 44, 5)): long_block(w, f).done((x0 + w, LINE - 1, 0), math.pi, col=far, name="block")
# ——— the old town, on its hill
def rise(x, y): t = min(1, max(0, (-y - 88) / 90)); return 27 * t * t * (3 - 2 * t) * (.75 + .25 * math.cos((x + 25) / 95)) + 1.2 * noise.noise(Vector((x * .03, y * .03, 9)))
gx, gy = np.arange(-260, 300, 7.), np.arange(-330, -80, 7.); k = len(gx); mesh("hill", [(a, b_, rise(a, b_)) for b_ in gy for a in gx], [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(len(gy) - 1) for i in range(k - 1)], hill, far, True)
taken = []
def hospital():
    """The old hospital above the town hall: three rows of round arches, eleven bays, two wings that come forward."""
    b = Build(); W, H = 78, 21; b.box(0, 9, -6, W, 14, H + 6, hall2); b.box(0, 1, -6, W + 34, 3, 6.4, block_)
    for s in (-1, 1): b.box(s * (W / 2 + 6), 4, -6, 14, 26, H + 6, hall); b.faces([(s * (W / 2 + 6) - 7.8, -9.8, H), (s * (W / 2 + 6) + 7.8, -9.8, H), (s * (W / 2 + 6) + 7.8, 17.8, H), (s * (W / 2 + 6) - 7.8, 17.8, H), (s * (W / 2 + 6), -3, H + 3.6), (s * (W / 2 + 6), 11, H + 3.6)], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], town.roof)
    for f in range(3):
        z = .6 + f * 6.6; b.box(0, 1.8, z - .7, W, .5, .5, trim2)
        for i in range(17): x = (i - 8) * 4.55; b.box(x, 1.93, z, 3.9, .1, 5.4, trim2); arch(b, x, z, 2.9, 3.3, town.pane(.55) if f % 2 else town.dark, 1.82)
        for s in (-1, 1):
            for q in (-4, 0, 4): x = s * (W / 2 + 6) + q; b.box(x, -9.06, z + .8, 2., .1, 3.6, trim2); b.box(x, -9.14, z + .95, 1.4, .06, 3.2, town.pane(.4))
    e = 1; b.faces([(-W / 2, 1, H), (W / 2, 1, H), (W / 2, 17, H), (-W / 2, 17, H), (-W / 2, 9, H + 3.8), (W / 2, 9, H + 3.8)], [(0, 1, 5, 4), (2, 3, 4, 5)], town.roof); return b
hospital().done((TX + 9, -142, 15.5), math.pi, 1, far, "hospital"); taken.append((TX + 9, -142, 60))
def belfry():
    """An old square tower of brown stone, one bay of bells, and its eight-sided spire."""
    b = Build(); b.box(0, 0, 0, 8, 8, 22, crag); b.box(0, 0, 22, 8.8, 8.8, .7, trim2); b.box(0, 0, 22.7, 6.6, 6.6, 8.6, hall2); b.box(0, 0, 31.3, 7.4, 7.4, .6, trim2)
    for s in (-1, 1):
        for q in (-1.5, 1.5):
            arch(b, q, 24, 1.5, 4.6, town.dark, -3.33); b.box(s * 3.32, q, 24, .04, 1.5, 5.4, town.dark)
        for q in (-1, 1): b.turned([(.5, 0), (.4, .8), (.0, 2.4)], s * 3.1, q * 3.1, 31.9, trim2, 8)
    for z in (6, 13): b.box(0, -4.02, z, .9, .06, 2.4, town.dark)
    b.turned([(2.9, 0), (2.7, .4), (.12, 12.6), (.0, 13)], 0, 0, 31.9, crag, 8); b.tube((0, 0, 44.5), (0, 0, 47), .07, .07, town.iron, 5); b.box(0, 0, 46, 1.1, .08, .08, town.iron); return b
belfry().done((-31, -121, rise(-31, -121) - 1), math.pi + .15, 1, far, "belfry"); taken.append((-31, -121, 9))
olds = []
for i in range(14): b, _ = front(town, rng, 6 + 6 * rng.random(), rng.randint(2, 4), rng.choice(town.walls), rng.choice(town.shut), shop=False, ground=3.); olds.append(b.done((0, 0, -500), col=far, name="old"))
put = 0
for _ in range(9000):
    x, y = -230 + 480 * rng.random(), -86 - 200 * rng.random() ** 1.3
    if any((x - a) ** 2 + (y - b_) ** 2 < q * q for a, b_, q in taken): continue
    taken.append((x, y, 11)); copy_of(rng.choice(olds), (x, y, rise(x, y) - 1), math.pi + .35 * rng.gauss(0, .6), .9 + .2 * rng.random(), far); put += 1
for _ in range(500):
    x, y = -230 + 480 * rng.random(), -84 - 200 * rng.random()
    if any((x - a) ** 2 + (y - b_) ** 2 < (q * .62) ** 2 for a, b_, q in taken): continue
    i = rng.choice((2, 2, 3, 4)); copy_of(kinds[i], (x, y, rise(x, y)), rng.random() * tau, .7 + .5 * rng.random(), far)
print("old town", put, flush=True)
# ——— the esplanade: trees on both sides, tall masts, tables along the gallery
for x, y in ((-24, -56), (-32, -57), (-41, -56), (26, -57), (35, -56), (44, -57), (54, -56), (64, -57)): copy_of(kinds[3], (x, y, 1.6), rng.random() * tau, .95, far); copy_of(tr, (x, y, 0), 0, .45, far)
b = Build()
for x, y in ((-15.5, -30), (19.5, -30), (44, -30), (72, -30)):
    b.turned([(.16, 0), (.15, 3), (.11, 9), (.07, 14), (.0, 14.1)], x, y, 0, iron, 12)
    for i in range(4): z = 8.2 + .62 * i; b.tube((x, y, z), (x - .55, y + .2, z + .1), .035, .035, iron, 6); b.turned([(.0, 0), (.13, .02), (.17, .2), (.1, .3), (.0, .32)], x - .66, y + .22, z - .05, iron, 12)
b.done(col=far, name="masts")
for x in (-34, -29.5, -25, 27, 31.5, 36, 40.5, 45):
    b = Build(); c1 = rng.choice((cr, cb, cy))
    for k in range(8): a, c = k * tau / 8, (k + 1) * tau / 8; b.faces([(0, 0, 2.75), (1.7 * math.cos(a), 1.7 * math.sin(a), 2.2), (1.7 * math.cos(c), 1.7 * math.sin(c), 2.2)], [(0, 1, 2)], c1 if k % 2 else cw)
    b.tube((0, 0, 0), (0, 0, 2.7), .03, .03, plank, 6); b.box(0, 0, .72, .8, .8, .04, white); b.done((x, -60.5, 0), rng.random(), col=far, name="umbrella")
if NIGHT:
    # The town hall under its lamps, like the hill opposite.
    light("AREA", (TX, LINE + 9, .6), (TX, LINE, 9), 1500, (1, .68, .38), shape="RECTANGLE", size=30, size_y=1.5); light("AREA", (TX, LINE + 3.4, 6.6), (TX, LINE, 12), 260, (1, .76, .48), shape="RECTANGLE", size=13, size_y=.4)
    for x in (-38, 42, 88): light("AREA", (x, LINE + 6, 1), (x, LINE, 10), 500, warm, shape="RECTANGLE", size=36, size_y=1.5)
    light("AREA", (TX + 9, -122, 17), (TX + 9, -142, 28), 1000, (1, .72, .42), shape="RECTANGLE", size=76, size_y=2); light("SPOT", (-25, -104, rise(-25, -104) + 2), (-31, -121, 36), 42000, (1, .74, .42), spot_size=.9, spot_blend=.6, shadow_soft_size=1)
    for x in np.arange(-150, 210, 40): light("POINT", (x, -108, rise(x, -108) + 11), (0, 0, 0), 4200, warm, shadow_soft_size=2)
    for x in (-34, 46): light("AREA", (x, -46, 5), (x, -57, 3), 300, warm, shape="RECTANGLE", size=34, size_y=2)   # the trees, from the masts
    q = Build()
    for x, y in [(x, -30) for x in (-15.5, 19.5, 44, 72)] + [(x, -59) for x in np.arange(-60, 120, 12) if abs(x - TX) > 17]: q.turned([(.0, 0), (.24, .1), (.3, .3), (.2, .5), (.0, .56)], x - (.66 if y == -30 else 0), y, 9 if y == -30 else 4.6, lampb, 8)
    q.done(col=far, name="lamps")
def morning():
    """By day the low sun stands behind the town: its fronts would be in the shade. The picture of that side, far enough from the court, takes a sun that grazes them."""
    o = bpy.data.objects.get("sun")
    if o: o.rotation_euler = Vector((.78, .3, .52)).normalized().to_track_quat("Z", "Y").to_euler()

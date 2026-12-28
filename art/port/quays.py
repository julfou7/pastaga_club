"""Life on the quays around the water: walls of cut stone, lamps, stalls of the fish market, terraces, people, vans, and more
boats. Read by port.py after the boats. It has its own draws, so that nothing else moves. All of it is far: in the pictures only."""
qrng = random.Random(4413)
def ashlar_wall():
    """Big blocks along a quay, weed and wet stone near the water."""
    m = Mat("quaywall"); geo = place(m); x, y, z = (axis(m, geo, i) for i in range(3)); co = m.node("CombineXYZ", {0: m.math("ADD", x, y), 1: z}).outputs[0]
    n = m.node("TexBrick", {"Vector": co, "Color1": "#c9b894", "Color2": "#ae9a76", "Mortar": "#75664c", "Scale": 1, "Mortar Size": .018, "Mortar Smooth": .3, "Brick Width": 1.5, "Row Height": .42})
    col = m.mix(m.ramp(m.noise(.8, 7, .65, co=geo), (.4, .55), (.66, 0.)), n.outputs[0], "#7f7054"); wet = m.math("ADD", z, m.math("MULTIPLY", m.noise(1.1, 5, .6, co=geo), .5))
    col = m.mix(m.ramp(m.math("ADD", wet, 1.9), (.35, 1.), (.75, 0.)), col, "#3f4a35"); return m.finish(col, .85, m.bump(n.outputs[1], .02, -.8))
wallm = ashlar_wall(); cope = worn("cope", "#ddd0b6", "#c6b797", .85, "#7f7058", .4, 1.4)
# (from, to, side of the water): the left quay, the far one, the right one, the one of the town.
EDGES = ((Vector((-15.75, 24.6, 0)), Vector((-15.75, 119.5, 0)), Vector((1, 0, 0))), (Vector((-15.75, 116, 0)), Vector((164, 116, 0)), Vector((0, -1, 0))), (Vector((164, 116, 0)), Vector((164, -23.5, 0)), Vector((-1, 0, 0))), (Vector((164, -23.5, 0)), Vector((12, -23.5, 0)), Vector((0, 1, 0))))
lampg = glow("lampg", "#ffcf8c", 14) if NIGHT else flat("lampg", "#f3efe2", .3); posts = Build(); stones = Build(); hw = paints
def lamp_post(b, x, y, h=5.6):
    b.turned([(.2, 0), (.2, .12), (.11, .3), (.08, .9), (.055, 1.1), (.05, h - .5), (.09, h - .45), (.05, h - .3)], x, y, 0, iron, 8); b.box(x, y, h - .62, 1.5, .05, .05, iron)
    for s in (-1, 1): b.turned([(.0, 0), (.1, .04), (.17, .4), (.2, .42), (.05, .6), (.0, .7)], x + s * .72, y, h - .58, iron, 8); b.turned([(.09, .05), (.155, .38), (.0, .39)], x + s * .72, y, h - .59, lampg, 8)
for a, c, out in EDGES:
    d = (c - a); long_ = d.length; d.normalize(); face = [a + out * .06 + Vector((0, 0, -2.4)), c + out * .06 + Vector((0, 0, -2.4)), c + out * .06, a + out * .06]
    mesh("quaywall", face, [(0, 1, 2, 3) if d.cross(Vector((0, 0, 1))).dot(out) > 0 else (3, 2, 1, 0)], wallm, far)
    n = int(long_ / 1.6)
    for i in range(n): p = a + d * (i + .5) * 1.6 - out * .28; stones.box(p.x, p.y, -.1, 1.57 if abs(d.x) > .5 else .8, .8 if abs(d.x) > .5 else 1.57, .18, cope)
    for i in range(int(long_ / 7)):
        p = a + d * (3 + 7 * i) - out * .35; posts.turned([(.2, 0), (.2, .04), (.12, .1), (.11, .32), (.2, .42), (.2, .5), (.0, .56)], p.x, p.y, .08, iron, 8); q = p + out * .5; ring(posts, (q.x, q.y, -.75), .16, .03, iron, "y" if abs(out.y) > .5 else "x", 8)
        if i % 2: ring(posts, (q.x, q.y, -1.15), .32, .12, hw.rubber, "y" if abs(out.y) > .5 else "x", 10)
        if i % 4 == 2:
            for s in (-1, 1): r = q + d * .22 * s; posts.tube((r.x, r.y, .35), (r.x, r.y, -2), .03, .03, red, 5)
            for k in range(8): posts.tube(q + d * .22 + Vector((0, 0, .1 - .27 * k)), q - d * .22 + Vector((0, 0, .1 - .27 * k)), .02, .02, red, 4)
stones.done(col=far, name="copings"); mesh("quayland", [(-24, 24.6, .006), (-16.2, 24.6, .006), (-16.2, 125, .006), (-24, 125, .006)], [(0, 1, 2, 3)], paving, far); mesh("quayland", [(-16.2, 116.5, .006), (168, 116.5, .006), (168, 125, .006), (-16.2, 125, .006)], [(0, 1, 2, 3)], paving, far); mesh("quayland", [(164.6, -23, .006), (168, -23, .006), (168, 116.5, .006), (164.6, 116.5, .006)], [(0, 1, 2, 3)], paving, far)
for y in np.arange(31, 112, 13): lamp_post(posts, -17.2, y)
for x in np.arange(-6, 160, 15): lamp_post(posts, x, 117.8)
for y in np.arange(-14, 112, 15): lamp_post(posts, 165.6, y)
for x in np.arange(20, 160, 15): lamp_post(posts, x, -25.4)
posts.done(col=far, name="posts", smooth=True)
# ——— people, standing or walking: figures in summer clothes, none closer than 40 m, where they would look like dolls
skins = [flat("skn%d" % i, c, .7) for i, c in enumerate(("#d9a27c", "#b97f58", "#7d5237", "#e6b997"))]; clothes = [flat("clo%d" % i, c, .9) for i, c in enumerate(("#f1ede2", "#2f5f8d", "#b8402f", "#dfae3a", "#4a7d62", "#86a4bb", "#d8c9ab", "#3a3f49", "#c9718a", "#6fb0c4"))]
def walker(k):
    b = Build(); sk, top, low, hr = skins[k % 4], clothes[k % 10], clothes[(k * 3 + 7) % 10], (hw.dark, hw.varnish, clothes[6])[k % 3]; go = .16 if k % 2 else .04
    for s in (-1, 1): kn = (s * .09, -s * go * .8, .5); b.tube((s * .09, 0, .92), kn, .085, .065, low, 7); b.tube(kn, (s * .09, s * go * 1.4, .06), .055, .04, sk if k % 3 else low, 7); b.box(s * .09, s * go * 1.4 - .05, 0, .09, .25, .08, clothes[7])
    b.turned([(.14, 0), (.16, .08), (.145, .22), (.17, .42), (.18, .5), (.12, .57), (.05, .6), (.05, .68)], 0, 0, .86, top, 10, 1.1, .68); b.turned([(.0, 0), (.07, .04), (.09, .13), (.075, .22), (.0, .25)], 0, 0, 1.5, sk, 9); b.turned([(.095, 0), (.1, .06), (.07, .13), (.0, .15)], 0, .015, 1.62, hr, 9)
    if k % 4 == 0: b.turned([(.19, 0), (.19, .012), (.1, .02), (.095, .1), (.0, .11)], 0, 0, 1.68, clothes[6], 12)
    for s in (-1, 1): e = (s * .25, s * go * .6, 1.13); b.tube((s * .2, 0, 1.36), e, .05, .042, top, 6); b.tube(e, (s * .24, s * go * 1.2 - .08, .9), .036, .03, sk, 6)
    if k % 5 == 1: b.box(.32, 0, .5, .12, .34, .38, clothes[(k + 2) % 10])
    return b.done((0, 0, -500), col=far, name="walker", smooth=True)
walkers = [walker(k) for k in range(12)]
def people_at(x, y, n, spread):
    for _ in range(n): copy_of(qrng.choice(walkers), (x + spread[0] * qrng.gauss(0, 1), y + spread[1] * qrng.gauss(0, 1), .01), qrng.random() * tau, .94 + .1 * qrng.random(), far)
for y in np.arange(46, 112, 5): people_at(-19 + qrng.random(), y, qrng.randint(1, 3), (.9, 1.6))
for x in np.arange(-10, 160, 5): people_at(x, 119.8, qrng.randint(1, 3), (2, .7))
for y in np.arange(-18, 112, 7): people_at(166, y, qrng.randint(0, 2), (.4, 2))
for x in np.arange(16, 150, 5): people_at(x, -30 - 6 * qrng.random(), qrng.randint(1, 3), (2, 3))
# ——— the fish market: blue tubs on trestles under striped canvas; then tables and parasols along the fronts
fish = flat("fish", "#b9c4c8", .3); ice = flat("ice", "#e9f2f4", .5); tub = flat("tub", "#2f7fb5", .5)
def stall(k):
    b = Build(); c1 = (cb, cr, cy)[k % 3]
    for x in (-1.5, 1.5):
        for y in (-.9, .9): b.tube((x, y, 0), (x, y, 2.35 if y < 0 else 2.7), .03, .03, steel, 5)
    for i in range(10): xa, xb = -1.7 + .34 * i, -1.36 + .34 * i; b.faces([(xa, -1.25, 2.25), (xb, -1.25, 2.25), (xb, 1.1, 2.8), (xa, 1.1, 2.8), (xa, -1.25, 2.02), (xb, -1.25, 2.02)], [(0, 1, 2, 3), (4, 5, 1, 0)], c1 if i % 2 else cw)
    b.box(0, -.3, .72, 3, 1.1, .06, white); b.box(0, -.86, .2, 3, .02, .52, c1)
    for i in range(4):
        x = -1.1 + .74 * i; b.box(x, -.35, .78, .66, .85, .14, tub); b.box(x, -.35, .9, .58, .77, .035, ice)
        for j in range(5): b.turned([(.0, -.17), (.045, -.05), (.05, .04), (.02, .13), (.05, .2), (.0, .2)], x - .22 + .11 * j, -.35, .95, (fish, red, fish)[(i + k) % 3], 5, 1, 2.4)
    b.box(1.1, .8, .0, .6, .4, .5, tub); return b.done((0, 0, -500), col=far, name="stall")
stalls = [stall(k) for k in range(3)]
for i, y in enumerate((40, 44.2, 48.4, 52.6, 58.5, 62.7)): copy_of(stalls[i % 3], (-17.9, y, 0), math.pi / 2 + .04 * qrng.gauss(0, 1), 1, far); people_at(-19.3, y, 2, (.4, .8))
def terrace(k):
    b = Build(); c1 = (cr, cy, cb)[k % 3]; b.turned([(.26, 0), (.26, .07), (.04, .1), (.03, 2.5), (.0, 2.55)], 0, 0, 0, iron, 8)
    for i in range(8): a, c = i * tau / 8, (i + 1) * tau / 8; p, q = (1.45 * math.cos(a), 1.45 * math.sin(a)), (1.45 * math.cos(c), 1.45 * math.sin(c)); b.faces([(0, 0, 2.6), (*p, 2.12), (*q, 2.12), (*p, 1.95), (*q, 1.95)], [(0, 1, 2), (1, 3, 4, 2)], c1 if i % 2 else cw)
    for s in (-1, 1):
        b.turned([(.2, 0), (.03, .04), (.03, .7), (.36, .72), (.36, .75), (.0, .75)], s * .85, .1, 0, white, 10)
        for a in (.3, 2.2, 4.2): x, y = s * .85 + .62 * math.cos(a), .1 + .62 * math.sin(a); b.box(x, y, .42, .4, .4, .04, c1, 0, a); b.box(x + .19 * math.cos(a), y + .19 * math.sin(a), .46, .04, .38, .42, c1, 0, a); b.box(x, y, 0, .32, .32, .42, iron, 0, a)
    return b.done((0, 0, -500), col=far, name="terrace")
terraces = [terrace(k) for k in range(3)]
for y in np.arange(66, 112, 3.6): copy_of(terraces[int(y / 15) % 3], (-21.9, y, 0), math.pi / 2, 1, far)
for x in np.arange(-8, 156, 3.7):
    if qrng.random() < .75: copy_of(terraces[int((x + 20) / 22) % 3], (x, 122.4, 0), 0, 1, far)
# ——— vans and small cars, parked along the far and the right quays
tyre = hw.rubber
def car(k):
    b = Build(); c = (white, blue, red, clothes[6], zinc)[k % 5]; van = k % 3 == 0; L_, W_, h1, h2 = (4.9, 1.9, 1.05, 2.05) if van else (4., 1.7, .82, 1.45)
    prof = ([(-L_ / 2, .3), (-L_ / 2, 2), (1.2, h2), (1.75, h1 + .1), (L_ / 2 - .05, h1 - .1), (L_ / 2, .3)] if van else [(-L_ / 2, .3), (-L_ / 2 + .05, h1), (-1.5, h1 + .08), (-1.05, h2), (.45, h2), (1.05, h1 + .06), (L_ / 2 - .1, h1 - .1), (L_ / 2, .3)]); n = len(prof)
    for s in (-1, 1): b.faces([(x, s * W_ / 2 * (.86 if z > h1 + .1 else 1), z) for x, z in prof], [tuple(range(n))], c)
    b.faces([(x, s * W_ / 2 * (.86 if z > h1 + .1 else 1), z) for x, z in prof for s in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], c); g = hw.pane
    a, d = ((1.0, 1.62) if van else (.42, 1.02)); y = W_ / 2 * .8; b.faces([(a + .08, -y, h2 - .06), (a + .08, y, h2 - .06), (d + .03, y * 1.1, h1 + .16), (d + .03, -y * 1.1, h1 + .16)], [(0, 1, 2, 3)], g)
    for s in (-1, 1):
        for x0_, x1_ in (((.2, 1.2),) if van else ((-1.1, -.35), (-.25, .75))): b.faces([(x0_, s * (W_ / 2 * .97 + .01), h1 + .1), (x1_, s * (W_ / 2 * .97 + .01), h1 + .1), (x1_ - .3 if x1_ > .5 else x1_, s * (W_ / 2 * .87 + .01), h2 - .12), (x0_ + (.1 if van or x0_ > -1 else .25), s * (W_ / 2 * .87 + .01), h2 - .12)], [(0, 1, 2, 3)], g)
        for x in (-L_ * .3, L_ * .31): b.tube((x, s * (W_ / 2 - .16), .31), (x, s * (W_ / 2 + .02), .31), .31, .31, tyre, 14); b.tube((x, s * (W_ / 2 + .0), .31), (x, s * (W_ / 2 + .035), .31), .18, .18, steel, 10)
        b.box(L_ / 2 - .03, s * W_ * .36, h1 - .28, .08, .3, .14, hw.gel); b.box(-L_ / 2 + .0, s * W_ * .4, h1 - .2, .06, .16, .22, red)
    b.box(L_ / 2, 0, .28, .1, W_ * .96, .2, hw.engine); return b.done((0, 0, -500), col=far, name="car")
cars = [car(k) for k in range(6)]
for y in np.arange(-16, 112, 5.6):
    if qrng.random() < .7: copy_of(cars[qrng.randrange(6)], (167.0, y, 0), math.pi / 2, 1, far)
for x in np.arange(16, 150, 6.2):
    if qrng.random() < .45: copy_of(cars[qrng.randrange(6)], (x, -42 + .3 * qrng.gauss(0, 1), 0), qrng.choice((0, math.pi)), 1, far)
# ——— more boats: along the quay of the town and of the right, on a pontoon in the middle; buoys
def moored(x, y, turn, kinds_): copy_of(fleet[qrng.choice(kinds_)], (x, y, SEA), turn + .03 * qrng.gauss(0, 1), .9 + .15 * qrng.random(), far)
for x in np.arange(52, 158, 4.7):
    if qrng.random() < .82: moored(x, -16.9, -math.pi / 2, (4, 9, 10, 9, 6, 7, 8, 13, 0, 5, 11))
for y in np.arange(-10, 108, 4.8):
    if qrng.random() < .8: moored(157.6, y, 0, (4, 9, 10, 0, 1, 3, 11, 12, 7))
box(96, 24, SEA + .45, 2.4, 62, .3, wharf, far, bevel=0)
for y in np.arange(-4, 54, 4.4):
    for s in (-1, 1):
        if qrng.random() < .78: moored(96 + s * 6.6, y, 0 if s < 0 else math.pi, (0, 1, 2, 3, 4, 5, 9, 10, 11, 12))
b = Build()
for y in np.arange(-5, 54, 8.8): b.tube((96, y, -2.4), (96, y, .9), .14, .14, plank, 7); b.box(97, y + 1.5, SEA + .75, .22, .22, 1, hw.gel); b.box(97, y + 1.5, SEA + 1.6, .24, .24, .14, blue)
for x, y, m in ((72, 40, yellow), (80, 2, red), (66, 74, yellow), (58, 88, red)): b.turned([(.0, 0), (.34, .06), (.42, .32), (.3, .58), (.07, .72), (.05, 1.0), (.0, 1.02)], x, y, SEA - .12, m, 12)
b.done(col=far, name="buoys", smooth=True)

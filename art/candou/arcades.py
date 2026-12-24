# ——— The arcades, beyond the far line: steps, a wall of arches, two pergolas under the ivy, and the white building.
salmon = worn("salmon", "#d9693b", "#c4552b", amount=.35); steel = metal
FOOT, TOP = 20.4, 1.05
for i in range(6):
    box(0, FOOT + i * .42 + (4.6 - i * .42) / 2, (i + .5) * TOP / 6, 22, 4.6 - i * .42, TOP / 6 - .012, stone, bevel=.02)
moss = Mat("moss"); moss = moss.finish(moss.mix(moss.noise(9, 6), "#3f5426", "#62743a"), .95)
for i in range(6): box(0, FOOT + i * .42 + .39, (i + 1) * TOP / 6 - .004, 22, .07, .03, moss, bevel=.01)
AT, PITCH, NB = FOOT + 3.9, 1.5, 9; half_w = NB * PITCH / 2
wall = cutout([(-half_w, 0), (half_w, 0), (half_w, 3.05), (-half_w, 3.05)], [arch((i - 4) * PITCH, .52, .002, 1.75) for i in range(NB)], .42, plaster); wall.location = (0, AT, TOP)
for i in range(NB):
    x = (i - 4) * PITCH
    o = cutout(arch(x, .62, -.0, 1.75), [arch(x, .518, .003, 1.75)], .5, salmon); o.location = (0, AT, TOP)
    if i < NB - 1:
        o = box(x + PITCH / 2, AT - .22, TOP + 2.62, .15, .03, .15, salmon, bevel=0); o.rotation_euler[1] = math.pi / 4
    box(x + PITCH / 2, AT, TOP + .12, .5, .52, .24, stone); box(x + PITCH / 2, AT, TOP + 1.75, .47, .5, .07, white)
box(0, AT, TOP + 3.09, half_w * 2 + .1, .56, .1, white); 
P = [(x, AT - .34, TOP + 3.17) for x in np.arange(-half_w, half_w, .2)]; scatter("ridge", P, [(.0, 0, 0)] * len(P), [1.5] * len(P), tiles); TILES.append((P, [(0, 0, 0)] * len(P), 1.5))
IVY = []
for s in (-1, 1):
    for i in range(4):
        for y in (AT - 1.7, AT - .1): box(s * (half_w + .35 + i * 1.15), y, TOP + 1.25, .26, .26, 2.5, plaster)
    for y in (AT - 1.7, AT - .1): box(s * (half_w + 2.1), y, TOP + 2.62, 4.4, .3, .26, plaster)
    for i in range(12): box(s * (half_w + .15 + i * .36), AT - .9, TOP + 2.82, .09, 2.3, .14, chair)
    n = 900; x = s * (half_w + 2.1 + 2.3 * (2 * npr.random(n) - 1)); y = AT - .9 + 1.3 * (2 * npr.random(n) - 1); hang = npr.random(n) ** 3 * 1.6 * (np.abs(y - AT + .9) > .75)
    IVY.append(np.c_[x, y, TOP + 2.95 + .25 * npr.random(n) - hang])
    scatter("bed-ivy", IVY[-1], np.c_[-.3 * npr.random(n), npr.normal(size=n) * .5, npr.random(n) * tau], 1.5 + 1.2 * npr.random(n), small)
# The only stand: three rows on the right, as in lib/candou.js.
SX, SN, SP, SZ = 3.05, 7, .6, 17.7; cx = SX + (SN - 1) * SP / 2; wide = SN * SP + .3
for row in range(3):
    y, z = SZ + row * .74, .42 + row * .36
    box(cx, y, z - .025, wide, .32, .05, plank); box(cx, y + .36, z - .4, wide, .5, .04, steel)
    for e in (-1, 0, 1): box(cx + e * wide / 2, y + .1, z / 2, .05, .05, z, steel, bevel=0)
for z in (.35, .7): box(cx, SZ + 2.16, 1.14 + z, wide, .04, .04, steel, bevel=0)
for e in (-1, 1): box(cx + e * wide / 2, SZ + 2.16, .95, .05, .05, 1.8, steel, bevel=0)
for i, name in enumerate(["kasse", "galerie", "grisou"]): barrier((i - 1) * 2.12, 16.5, False, name)
barrier(-4.3, 16.7, False, "terril"); barrier(4.3, 16.7, False, "mineur")
o = sheet("ville", 5.6, .7, .1, .03); o.location = (-1.2, 18.9, 5.25)
rope((-4, 18.9, 5.6), (-6.9, 19.3, 6.0)); rope((-4, 18.9, 4.9), (-6.9, 19.3, 5.3)); rope((1.6, 18.9, 5.6), (8.1, 20.1, 6.3)); rope((1.6, 18.9, 4.9), (8.1, 20.1, 5.6))
# The building and its orange balconies: far away, so it is part of the picture of the wood.
far_ = collection("far"); render_white = worn("render", "#f2eee4", "#e3dccd", amount=.3, scale=.6); rail = worn("rail", "#d85a28", "#c04a1f", amount=.2)
m = Mat("glass"); glass = m.finish("#2c3a44", .08, **{"Specular IOR Level": .8})
for x, w, y, h in ((-13, 6, 37, 10.4), (-6.4, 6.6, 36, 10), (.6, 7, 35.4, 9.7), (7.2, 5.6, 36, 9.7)):
    box(x, y, h / 2, w, 4, h, render_white, far_, bevel=.02); box(x, y, h + .1, w + .2, 4.2, .22, rail, far_)
    for z in np.arange(.4, h - 1.6, 2.55):
        box(x + w * .1, y - 2.0, z + 1.15, w * .6, .08, 2.0, glass, far_); box(x + w * .1, y - 2.5, z + .55, w * .66, .08, .95, rail, far_); box(x + w * .1, y - 2.3, z + .06, w * .66, .6, .12, render_white, far_)
        for i in range(4): box(x + w * (.1 + (i - 1.5) * .2), y - 2.05, z + 1.15, .07, .08, 2.0, render_white, far_, bevel=0)
        box(x - w * .37, y - 2.02, z + 1.4, w * .12, .08, 1.2, glass, far_)
for i, (x, y, z, s_) in enumerate(((-17, 30, -1, .8), (17, 29, -1, .85), (-24, 36, -1, 1), (14, 40, -2, 1), (22, 38, -1, 1.1), (-9, 47, -1, 1.1), (3, 49, -1, 1.15), (-19, 45, 0, 1.1), (11, 48, 0, 1.1), (-23, 26, -1, .9), (23, 25, -1, .9), (28, 32, 0, 1.1), (-29, 31, 0, 1.1))):
    plant(full[i % 4], x, y, z, s_, rnd.random() * tau, back)
for x in list(range(-22, -9, 3)) + list(range(12, 24, 3)): shrub(x, 27 + rnd.random() * 2, .9, 1.9, 2.2 + rnd.random(), 480)
# A hedge on both sides closes the view under the trees.
for s in (-1, 1):
    for y in range(-6, 28, 2): shrub(s * (23.5 + 1.5 * rnd.random()), y, 1.1, 1.9, 2.3 + .9 * rnd.random(), 480)

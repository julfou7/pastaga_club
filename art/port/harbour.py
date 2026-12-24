"""What stands around the water: fronts with their shutters, boats, and the hill with the Bonne Mère."""
from matters import *
import random
SEA = -1.7

def glow(name, c, strength):
    m = Mat(name); e = m.node("Emission", {"Color": c, "Strength": strength}); m.L.new(e.outputs[0], m.out.inputs[0]); return m.m
class Town:
    """The matters of the fronts, made once. `night`: one window in three is lit."""
    def __init__(self, night=False):
        far = [("#e0b063", "#d29c4c"), ("#e3c48c", "#d5b177"), ("#d98d66", "#c97b55"), ("#ecd3a2", "#dfbf86"), ("#dba27c", "#ce9069"), ("#e8cf9f", "#dabb86"), ("#cf7f58", "#bd6d49"), ("#f0dfb8", "#e2cc9c")]
        self.walls = [worn(f"wall{i}", a, b, amount=.35, scale=.5, dirt="#8a7559") for i, (a, b) in enumerate(far)]
        self.shut = [shutter(f"shut{i}", c) for i, c in enumerate(("#3f7fae", "#5b93b5", "#5d8f7c", "#8aa7ad", "#2f6690", "#7f9a6a"))]
        self.trim = worn("trim", "#efe5cf", "#dccfb2", amount=.3); self.glass = flat("pane", "#22303a", .07, **{"Specular IOR Level": .9}); self.roof = roofing(); self.pick = random.Random(77); self.lit = [glow("lit%d" % i, c, s) for i, (c, s) in enumerate((("#ffa64a", 2.8), ("#ffc47a", 2.1), ("#ff9238", 1.8)))] if night else [self.glass]; self.dark = flat("inside", "#241d1a", .8)
        self.pane = lambda share=.3: self.pick.choice(self.lit) if self.pick.random() < share else self.glass
        self.iron = flat("iron", "#26302f", .5); self.cloths = [flat("awn%d" % i, c, .8) for i, c in enumerate(("#c43d2c", "#f3ead6", "#2c6f9e", "#e0a530", "#3e7d5d"))]; self.curtain = flat("curtain", "#cfc6b4", .9)
def front(town, rnd, w, floors, wall, shut, near=False, ground=3.6, storey=3.05, deep=9, shop=True, awning=None, flowers=None):
    """A house: its front looks towards -y, from x = 0 to w, foot at z = 0."""
    b = Build(); H = ground + floors * storey; b.box(w / 2, deep / 2, 0, w, deep, H, wall); b.box(w / 2, -.03, ground - .16, w, .14, .16, town.trim); b.box(w / 2, -.02, 0, w, .1, .45, town.trim)
    # Two courses of tiles under the roof, then the slope.
    for k, (o, z) in enumerate(((.16, 0), (.32, .14))): b.box(w / 2, -o / 2, H + z, w + .1, o, .13, town.trim)
    s = .32; rise = (deep / 2 + .55) * s; e, m = -.55, deep / 2; z = H + .27
    b.faces([(-.1, e, z), (w + .1, e, z), (w + .1, m, z + rise), (-.1, m, z + rise), (w + .1, deep + .5, z), (-.1, deep + .5, z)], [(0, 1, 2, 3), (3, 2, 4, 5)], town.roof); b.faces([(-.1, e, z - .07), (w + .1, e, z - .07), (w + .1, e, z), (-.1, e, z)], [(0, 1, 2, 3)], town.roof)
    for x in (.02, w - .02): b.faces([(x, 0, H), (x, deep, H), (x, deep, z), (x, m, z + rise - .05), (x, 0, z)], [(0, 1, 2, 3, 4)], wall)
    for _ in range(rnd.randint(1, 2)):
        x, y = w * (.15 + .7 * rnd.random()), deep * (.35 + .4 * rnd.random()); b.box(x, y, H + .8, .7, .5, 1.6 + rnd.random(), wall)
        for q in (-.18, .18): b.box(x + q, y, H + 2.6, .2, .2, .5, town.roof)
    n = max(2, round(w / 2.7)); pitch = w / n; ww, wh = .98, 1.72
    for f in range(floors):
        last = f == floors - 1 and floors > 3; hh = wh * (.62 if last else 1); z0 = ground + f * storey + (.62 if not last else .8)
        for i in range(n):
            x = (i + .5) * pitch; mode = rnd.random(); balcony = f == 0 and floors > 2 and rnd.random() < .75
            zb, h = (z0 - .55, hh + .55) if balcony else (z0, hh)
            b.box(x, -.03, zb - .09, ww + .3, .1, .09, town.trim); b.box(x, -.02, zb + h, ww + .3, .08, .16, town.trim)
            for q in (-1, 1): b.box(x + q * (ww / 2 + .07), -.02, zb, .14, .07, h, town.trim)
            if mode < .22:
                for q in (-1, 1): b.box(x + q * ww / 4, -.045, zb, ww / 2 - .015, .05, h, shut)
            else:
                b.box(x, -.005, zb, ww, .03, h, town.pane()); b.box(x, -.03, zb, .07, .04, h, town.trim)
                for u in (.36, .7): b.box(x, -.028, zb + h * u, ww, .03, .035, town.trim)
                if near and mode > .6: b.box(x - ww * .3, -.018, zb, ww * .34, .012, h, town.curtain)
                for q in (-1, 1): b.box(x + q * (ww * .75 + .08), -.075, zb, ww / 2 + .02, .05, h, shut)
            if balcony:
                b.box(x, -.4, zb - .14, ww + .9, .8, .12, town.trim); b.box(x, -.78, zb + .92, ww + .86, .035, .035, town.iron); b.box(x, -.78, zb + .06, ww + .86, .025, .025, town.iron)
                for q in np.linspace(-.5, .5, 15 if near else 9): b.box(x + q * (ww + .84), -.78, zb, .016, .016, .94, town.iron)
                for q in (-1, 1): b.box(x + q * (ww / 2 + .42), -.4, zb + .92, .03, .76, .035, town.iron)
            elif flowers and rnd.random() < .45: flowers.append((x, -.2, zb + .02, ww))
    if shop:
        k = max(1, round(w / 3.4)); p = w / k; c1, c2 = awning or (town.cloths[rnd.choice((0, 2, 3, 4))], town.cloths[1])
        for i in range(k):
            x = (i + .5) * p; b.box(x, -.02, .1, p * .74, .1, 2.65, town.dark); b.box(x, -.05, .1, p * .7, .06, 2.45, town.pane(.75))
            for q in (-.35, 0, .35): b.box(x + q * p, -.09, .1, .08, .06, 2.6, town.trim)
            b.box(x, -.08, .1, p * .7, .08, .55, shut)
        if awning or rnd.random() < .8:
            m = int(w / .32); d = 1.9
            for i in range(m):
                a, c = i * w / m, (i + 1) * w / m; q = c1 if i % 2 else c2; b.faces([(a, -.08, 3.15), (c, -.08, 3.15), (c, -d, 2.5), (a, -d, 2.5), (a, -d, 2.27), (c, -d, 2.27)], [(0, 3, 2, 1), (3, 4, 5, 2)], q)
    return b, H + .27 + rise
def boat(rnd, kind, long, hull, band, wood_, sail, metal, white, dark, glass):
    """Kinds: `yacht`, with its mast; `pointu`, the pointed fishing boat of the coast; `motor`. The bow is towards +x, the water at z = 0."""
    b = Build(); n = 18; wide = long * (.3 if kind == "yacht" else .34); free = long * (.085 if kind == "yacht" else .1)
    def section(u):
        full = math.sin(min(1, (1 - u) * 1.35 + .02) * math.pi / 2) ** .8 if kind != "pointu" else math.sin(math.pi * (.06 + .88 * u)) ** .62
        if kind != "pointu": full *= .82 + .18 * min(1, u * 3)
        sheer = free * (1 + .5 * (u - .4) ** 2 * 4 * (1.3 if kind == "pointu" else .6)); return wide / 2 * full, sheer
    rows = [(.0, -.25), (.62, -.1), (.86, .04), (.93, .5), (.97, .78), (1, 1)]; V = []
    for j in range(n + 1):
        u = j / n; hw, sh = section(u); x = (u - .5) * long
        for s in (-1, 1):
            for r, t in rows: V.append((x + (.12 * long * (t - .3) if u > .8 else 0) * (u - .8) * 4 * (kind != "pointu"), s * hw * r, sh * t if t > 0 else t * long * .12))
    k = len(rows); mats = [band[1], band[1], hull, band[0], hull]
    for r in range(k - 1): 
        F = []
        for j in range(n):
            for s in (0, 1):
                a = (j * 2 + s) * k + r; q = (a, a + 1, a + 2 * k + 1, a + 2 * k); F.append(q if s else q[::-1])
        b.faces(V, F, mats[r])
    b.faces(V, [(j * 2 * k + k - 1, j * 2 * k + 2 * k - 1, (j + 1) * 2 * k + 2 * k - 1, (j + 1) * 2 * k + k - 1) for j in range(n)] + [tuple([r for r in range(k)] + [k + r for r in range(k)][::-1])], wood_ if kind == "pointu" else white)
    if kind == "yacht":
        b.box(-.02 * long, 0, free * 1.0, long * .36, wide * .5, long * .045, white); b.box(-.02 * long, 0, free * 1.0 + long * .012, long * .3, wide * .515, long * .018, glass); b.box(-.3 * long, 0, free * .95, long * .2, wide * .5, .06, wood_)
        H = long * 1.28; mx = .08 * long; b.tube((mx, 0, free), (mx, 0, H), long * .0085, long * .0055, metal, 8); z = free + long * .13
        b.tube((mx, 0, z), (-.36 * long, 0, z), long * .006, long * .006, metal, 6); b.tube((mx - .02 * long, 0, z + long * .022), (-.35 * long, 0, z + long * .014), long * .021, long * .011, sail, 8)
        for u in (.42, .7):
            for s in (-1, 1): b.tube((mx, 0, H * u), (mx, s * wide * .3, H * u + .05), .02, .015, metal, 5); b.tube((mx, s * wide * .3, H * u + .05), (mx - .1, s * wide * .46, free * 1.1), .007, .007, dark, 3); b.tube((mx, s * wide * .3, H * u + .05), (mx, 0, H * .98), .007, .007, dark, 3)
        b.tube((mx, 0, H * .99), (long * .5, 0, free * 1.35), long * .0085, long * .003, white, 6); b.tube((mx, 0, H), (-.49 * long, 0, free * 1.05), .008, .008, dark, 3)
        for s in (-1, 1):
            for u in np.linspace(.08, .93, 8): hw, sh = section(u); b.tube(((u - .5) * long, s * hw * .95, sh), ((u - .5) * long, s * hw * .95, sh + .6), .013, .013, metal, 4)
    elif kind == "pointu":
        b.box(-.05 * long, 0, free * .9, long * .3, wide * .42, long * .06, white); b.box(-.05 * long, 0, free * .9 + long * .06, long * .32, wide * .46, .04, wood_)
        b.tube((.12 * long, 0, free), (.13 * long, 0, long * .62), long * .012, long * .008, wood_, 8); b.tube((-.36 * long, 0, long * .23), (.4 * long, 0, long * .33), long * .009, long * .005, wood_, 6); b.tube((-.34 * long, 0, long * .255), (.36 * long, 0, long * .345), long * .02, long * .009, sail, 8)
        b.tube((.13 * long, 0, long * .62), (.49 * long, 0, free * 1.6), .008, .008, dark, 3)
        for s in (-1, 1): 
            for u in np.linspace(.1, .9, 14): hw, sh = section(u); hw2, sh2 = section(u + .058); b.tube(((u - .5) * long, s * hw, sh + .03), ((u - .442) * long, s * hw2, sh2 + .03), .035, .035, band[0], 5)
        b.box(.47 * long, 0, free * 1.1, .1, .12, .5, band[0])
    else:
        b.box(-.02 * long, 0, free, long * .34, wide * .62, long * .1, white); b.box(.0, 0, free + long * .1, long * .22, wide * .58, long * .085, white); b.box(.01 * long, 0, free + long * .115, long * .225, wide * .6, long * .045, glass); b.box(-.01 * long, 0, free + long * .185, long * .27, wide * .64, .06, white)
        b.tube((-.08 * long, 0, free + long * .18), (-.08 * long, 0, free + long * .42), .03, .015, metal, 5)
    for u in (.3, .5, .7):
        for s in (-1, 1): hw, sh = section(u); b.tube(((u - .5) * long, s * (hw + .06), sh * .85), ((u - .5) * long, s * (hw + .06), sh * .85 - .42), .09, .09, white if rnd.random() < .6 else dark, 8)
    return b
def basilica(cream, green, gold, lead, dark, rock, ram):
    """The Bonne Mère, in its real sizes: ramparts, nave in stripes, dome, bell tower and the golden statue. Front towards -y."""
    b = Build()
    def striped(x, y, z, w, d, h, step=1.25):
        k = int(h / step)
        for i in range(k): b.box(x, y, z + i * h / k, w, d, h / k, green if i % 3 == 2 else cream)
    for x, y, w, d, h in ((0, 14, 74, 56, 9), (-32, -10, 24, 16, 6), (12, -17, 40, 14, 1.5), (36, 6, 20, 36, 10)): b.box(x, y, -10, w, d, h + 10, ram); b.box(x, y, h - .4, w + .8, d + .8, .9, cream)
    # The nave runs to the left of the tower, as seen from the port.
    striped(-9, 6, 9, 38, 15, 13); striped(-9, 6, 22, 38, 11, 6); b.faces([(-28, 0, 28), (10, 0, 28), (10, 6, 31), (-28, 6, 31), (10, 12, 28), (-28, 12, 28)], [(0, 1, 2, 3), (3, 2, 4, 5)], lead); striped(-24, 6, 9, 16, 27, 15)
    for i in range(7): x = -24 + i * 5; b.box(x, -1.7, 13, 1.7, .3, 6, dark); b.turned([(.85, 0), (.8, .1)], x, -1.6, 19, dark, 12, 1, .2); b.box(x + 2.5, -1.9, 9, .8, .8, 13, cream)
    b.turned([(6.4, 0), (6.4, 5.5), (6.9, 5.6), (6.9, 6.3)], -24, 6, 24, cream, 28); [b.box(-24 + 6.3 * math.cos(a), 6 + 6.3 * math.sin(a), 25, 1.1, 1.1, 3.6, dark, 0, a) for a in np.linspace(0, tau, 13)[:-1]]
    b.turned([(6.3 * math.cos(t), 6.6 * math.sin(t)) for t in np.linspace(0, 1.45, 10)], -24, 6, 30.2, lead, 28); b.turned([(1, 0), (1, 2), (.3, 2.6), (.15, 5)], -24, 6, 36.6, cream, 12)
    T = 14; striped(T, 4, 9, 11, 11, 25)
    for z, h in ((15, 5), (24, 6)):
        for q in (-2.6, 0, 2.6): b.box(T + q, -1.6, z, 1.5, .4, h, dark); b.turned([(.75, 0), (.7, .1)], T + q, -1.45, z + h, dark, 12, 1, .3)
        for q in (-2.6, 0, 2.6): b.box(T + 5.6, 4 + q, z, .4, 1.5, h, dark); b.box(T - 5.6, 4 + q, z, .4, 1.5, h, dark)
    b.box(T, 4, 34, 13, 13, 1.2, cream); striped(T, 4, 35.2, 8.6, 8.6, 9)
    for q in (-1.8, 1.8): b.box(T + q, -.45, 36.5, 1.5, .4, 5.6, dark); b.box(T + 4.4, 4 + q, 36.5, .4, 1.5, 5.6, dark); b.box(T - 4.4, 4 + q, 36.5, .4, 1.5, 5.6, dark)
    b.box(T, 4, 44.2, 10, 10, 1, cream); b.turned([(3.6, 0), (3.6, 6.5), (4, 6.6), (4, 7.4), (2.4, 8), (2.4, 9.4)], T, 4, 45.2, cream, 20)
    for a in np.linspace(0, tau, 9)[:-1]: b.box(T + 3.5 * math.cos(a), 4 + 3.5 * math.sin(a), 46.4, .9, .9, 4.4, dark, 0, a)
    # Mother and child, in gold leaf.
    b.turned([(1.75, 0), (1.9, .6), (1.6, 3), (1.35, 5.4), (1.5, 7), (1.25, 8), (.5, 8.5), (.62, 9), (.66, 9.6), (.5, 10.3), (.62, 10.5), (.4, 11.1)], T, 4, 54.6, gold, 18); b.turned([(.5, 0), (.6, 1.2), (.35, 1.8), (.4, 2.2), (.2, 2.7)], T - 1.35, 3.1, 60, gold, 10); b.tube((T - 1.3, 3.1, 61.3), (T - 2.5, 2.7, 62), .2, .14, gold)
    return b

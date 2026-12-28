"""What stands around the water: fronts with their shutters, boats, and the hill with the Bonne Mère."""
from matters import *
from boats import *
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
        self.trim = worn("trim", "#efe5cf", "#dccfb2", amount=.3); self.glass = flat("pane", "#22303a", .07, **{"Specular IOR Level": .9}); self.roof = roofing(); self.pick = random.Random(77); self.lit = [glow("lit%d" % i, c, s) for i, (c, s) in enumerate((("#ffa64a", 4.2), ("#ffc47a", 3.2), ("#ff9238", 2.6)))] if night else [self.glass]; self.dark = flat("inside", "#241d1a", .8)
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

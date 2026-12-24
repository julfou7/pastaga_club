"""The housing estate: the same small house, again and again, and the one that nobody finished."""
from matters import *

def blockwork(name="blockwork"):
    """Bare walls of hollow blocks, 50 x 20 cm, with their thick joints."""
    m = Mat(name); geo = place(m); x, y, z = (axis(m, geo, i) for i in range(3))
    n = m.node("TexBrick", {"Vector": m.node("CombineXYZ", {0: m.math("ADD", x, y), 1: z}).outputs[0], "Color1": "#a7a196", "Color2": "#918b80", "Mortar": "#b9b3a6",
                            "Scale": 1, "Mortar Size": .011, "Mortar Smooth": .4, "Brick Width": .5, "Row Height": .2})
    col = m.mix(m.ramp(m.noise(1.1, 6, .65, co=m.scaled((1, 1, .35), geo)), (.45, 0.), (.72, .55)), n.outputs[0], "#6d675c")
    col = m.mix(m.ramp(m.noise(70, 5, .8, co=geo), (.5, 0.), (.68, .45)), col, "#6e695f")
    return m.finish(col, .95, m.bump(n.outputs[1], .012, -.8, m.bump(m.noise(60, 6, .8, co=geo), .006, .8)))

def render_wall(name, c, dirt="#94805f"):
    """Rough render, thrown on with a machine, streaked under the sills and green at the foot."""
    m = Mat(name); geo = place(m)
    col = m.mix(m.noise(.7, 6, .6, co=geo), c, m.mix(.18, c, "#6f5d43"))
    col = m.mix(m.ramp(m.noise(2.2, 6, .7, co=m.scaled((3.4, 3.4, .28), geo)), (.5, 0.), (.76, .5)), col, dirt)
    foot = m.math("MULTIPLY", m.ramp(axis(m, geo, 2), (.0, 1.), (.9, 0.)), m.ramp(m.noise(3, 5, .7, co=geo), (.35, .1), (.65, .75)))
    col = m.mix(foot, col, "#7b7355")
    return m.finish(col, .95, m.bump(m.noise(110, 5, .8, co=geo), .012, .9))

class Estate:
    def __init__(self, rnd):
        self.rnd = rnd
        self.walls = [render_wall(f"render{i}", c) for i, c in enumerate(("#e9cfa6", "#e3b98f", "#ecdcc0", "#dda98a", "#e6c78f"))]
        self.shut = [shutter(f"shut{i}", c) for i, c in enumerate(("#6f8fa6", "#8a5a3c", "#7c9478", "#a5493a", "#e6e0d2"))]
        self.roof = roofing(); self.white = worn("pvc", "#efece2", "#e0dbcd", .45, amount=.2)
        self.glass = flat("pane", "#25323b", .06, **{"Specular IOR Level": .9}); self.dark = flat("inside", "#241d1a", .85)
        self.zinc = flat("zinc", "#9b9a92", .45, Metallic=.6); self.brown = wood("door", "#7a4d2c", "#5e3a20")
        self.blocks = blockwork(); self.concrete = worn("concrete", "#a9a497", "#918c80", .92, "#5f5a4f", .6, 2.2, .006)
        self.pine = wood("truss", "#d3ab70", "#b98d54"); self.curtain = flat("curtain", "#d8cfbd", .9)
        self.tank = flat("dish", "#c9c6bd", .5)

    def shell(self, b, w, d, h, wall, roof=True, slope=.36):
        """Walls, gables and the two slopes of the roof. The front looks towards -y."""
        b.box(w / 2, d / 2, -.3, w, d, h + .3, wall)
        rise = (d / 2) * slope
        for x in (.0, w - .2):
            b.faces([(x, 0, h), (x, d, h), (x, d / 2, h + rise), (x + .2, 0, h), (x + .2, d, h), (x + .2, d / 2, h + rise)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)], wall)
        if not roof:
            return rise
        o, t = .5, .09
        z0, z1 = h - o * slope + .06, h + rise + .06
        for s in (0, 1):
            y0, y1 = (-o, d / 2) if not s else (d + o, d / 2)
            q = [(-.35, y0, z0), (w + .35, y0, z0), (w + .35, y1, z1), (-.35, y1, z1)]
            b.faces(q + [(x, y, z + t) for x, y, z in q], [(4, 5, 6, 7) if not s else (7, 6, 5, 4)], self.roof)
            b.faces(q + [(x, y, z + t) for x, y, z in q], [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], self.white)
            b.tube((-.35, y0 - .05 * (1 - 2 * s), z0 + .02), (w + .35, y0 - .05 * (1 - 2 * s), z0 + .02), .07, .07, self.zinc, 8)
        for k in range(int((w + .7) / .36)):
            b.tube((-.35 + .36 * k, d / 2, z1 + t), (-.02 + .36 * k, d / 2, z1 + t + .02), .11, .125, self.roof, 8)
        b.tube((.12, -.07, 0), (.12, -.07, h - .1), .045, .045, self.zinc, 8)
        return rise

    def opening(self, b, x, z, w, h, shut, wide_open=True, y=0):
        b.box(x, y - .01, z - .09, w + .22, .16, .08, self.concrete)
        b.box(x, y - .008, z, w, .05, h, self.white)
        for s in (-1, 1):
            b.box(x + s * w / 4, y - .025, z + .06, w / 2 - .1, .04, h - .12, self.glass)
            b.box(x + s * w * .36, y - .03, z + .06, w * .16, .038, h - .12, self.curtain)
            if wide_open:
                b.box(x + s * (w * .75 + .03), y - .05, z - .02, w / 2, .045, h + .04, shut)

    def house(self, at, turn, wall, shut, col, mirrored=False, floor=False, w=10.5, d=8):
        b = Build(); rnd = self.rnd; h = 5.3 if floor else 2.75
        f = (lambda x: w - x) if mirrored else (lambda x: x)
        self.shell(b, w, d, h, wall)
        # Garage door, front door under its little roof, windows.
        b.box(f(1.75), -.01, 0, 2.5, .06, 2.15, self.white)
        for k in range(6):
            b.box(f(1.75), -.035, .06 + .345 * k, 2.4, .03, .32, self.white)
        b.box(f(4.35), -.01, .0, 1.05, .07, 2.2, self.white); b.box(f(4.35), -.03, .02, .88, .06, 2.1, self.brown)
        b.box(f(4.35), -.045, 1.5, .4, .05, .4, self.glass)
        b.box(f(4.35), -.6, -.1, 1.8, 1.2, .22, self.concrete)
        b.box(f(4.35), -.5, 2.42, 1.9, 1.1, .07, self.roof, .25)
        self.opening(b, f(7.6), .95, 1.35, 1.3, shut)
        if floor:
            for x in (1.75, 4.6, 7.6):
                self.opening(b, f(x), 3.55, 1.15, 1.2, shut, rnd.random() < .8)
        # The gables have one small window each.
        for x in (-.02, w + .02):
            b.box(x, d * .4, 1.3 if not floor else 3.7, .05, .7, .8, self.white); b.box(x, d * .4, 1.36 if not floor else 3.76, .07, .58, .68, self.glass)
        b.box(f(8.8), d * .55, h, .75, .55, 2.35, wall); b.box(f(8.8), d * .55, h + 2.35, .9, .7, .1, self.concrete)
        for q in (-.17, .17):
            b.tube((f(8.8) + q, d * .55, h + 2.45), (f(8.8) + q, d * .55, h + 2.8), .11, .1, self.roof, 10)
        if rnd.random() < .7:   # the dish for the matches
            b.tube((f(9.6), .1, h + .1), (f(9.6), .1, h + .95), .025, .025, self.zinc, 6)
            o = Vector((f(9.6), -.12, h + .95)); n = 18
            V = [o + Vector((.4 * r * math.cos(k * tau / n), -.12 * r * r + .12, .4 * r * math.sin(k * tau / n))) for r in (0, .5, 1) for k in range(n)]
            b.faces(V, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(2) for k in range(n)], self.tank)
        return b.done(at, turn, col=col, name="house")

    def unfinished(self, at, turn, col, w=10.5, d=8, h=2.75):
        """Walls of blocks, holes for the windows, and half of the roof frame, grey after years of rain."""
        b = Build(); t = .2
        holes = [(.6, 3.1, 0, 2.15), (3.85, 4.85, 0, 2.15), (6.8, 8.3, .95, 2.15)]
        x = 0
        for x0, x1, z0, z1 in holes:
            b.box((x + x0) / 2, t / 2, 0, x0 - x, t, h, self.blocks)
            if z0: b.box((x0 + x1) / 2, t / 2, 0, x1 - x0, t, z0, self.blocks)
            b.box((x0 + x1) / 2, t / 2, z1, x1 - x0, t, h - z1, self.concrete); x = x1
        b.box((x + w) / 2, t / 2, 0, w - x, t, h, self.blocks)
        b.box(w / 2, d - t / 2, 0, w, t, h, self.blocks)
        slope = .36; rise = d / 2 * slope
        for u in (0, w - t):
            b.box(u + t / 2, d / 2, 0, t, d, h, self.blocks)
            # The gable climbs in steps, one block after the other.
            for k in range(7):
                y = .5 * k + .25; b.box(u + t / 2, d / 2, h + .2 * k, t, d - 2 * y / .9, .2, self.blocks)
        b.box(w * .62, d / 2, 0, t, d, h, self.blocks)
        for y in (t / 2, d - t / 2): b.box(w / 2, y, h, w, t + .01, .2, self.concrete)
        for k in range(9):
            x = .75 + 1.02 * k; z = h + .2
            if k in (6, 7): continue
            b.box(x, d / 2, z, .045, d + .9, .14, self.pine)
            for s in (-1, 1):
                b.tube((x, d / 2 - s * (d / 2 + .5), z), (x, d / 2, z + rise + .22), .06, .06, self.pine, 4)
                b.tube((x, d / 2 - s * d * .22, z + .1), (x, d / 2 - s * d * .25, z + (rise + .2) * .5), .04, .04, self.pine, 4)
            b.tube((x, d / 2, z), (x, d / 2, z + rise + .2), .04, .04, self.pine, 4)
        for k in range(5):
            u = (k + .5) / 6; b.tube((.4, d / 2 * u - .4, h + .3 + (rise + .2) * u), (6.1, d / 2 * u - .4, h + .3 + (rise + .2) * u), .025, .025, self.pine, 4)
        # Props under the lintels, rods sticking out of the corners.
        for x in (1.2, 1.85, 2.5): b.tube((x, .1, 0), (x, .1, 2.15), .03, .03, self.zinc, 8)
        for u in (.1, w - .1):
            for q in (-.05, .05):
                for r in (.06, .15): b.tube((u + q, r, h), (u + q + .02, r, h + .75), .007, .007, self.brown, 5)
        return b.done(at, turn, col=col, name="house")

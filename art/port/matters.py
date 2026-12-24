"""Matters shared by the terrains by the sea: plaster, wood, stone, tiles, water, earth."""
from kit import *

def place(m): return m.node("NewGeometry").outputs["Position"]
def axis(m, co, i): return m.node("SeparateXYZ", {0: co}).outputs[i]
def worn(name, c1, c2, rough=.85, dirt="#6d6251", amount=.55, scale=1.2, bump=.003, co=None):
    """Two tones, and the streaks left by the rain."""
    m = Mat(name); geo = place(m) if co is None else m.co
    col = m.mix(m.noise(scale, 7, .6, co=geo), c1, c2)
    streak = m.ramp(m.noise(3, 6, .65, co=m.scaled((3.5, 3.5, .5), geo)), (.45, 0.), (.75, 1.))
    col = m.mix(m.math("MULTIPLY", streak, amount), col, dirt)
    return m.finish(col, rough, m.bump(m.noise(45, 8, .7, co=geo), bump, .6))
def wood(name, c1, c2, grain=(1, 12, 12), rough=.7, dirt="#7d5f3c"):
    m = Mat(name); geo = place(m); co = m.scaled(grain, geo); g = m.noise(2.2, 9, .65, .6, co=co)
    col = m.mix(m.ramp(g, (.3, 0.), (.7, 1.)), c1, c2)
    col = m.mix(m.ramp(m.noise(1.3, 4, co=geo), (.45, 0.), (.75, .45)), col, dirt)
    return m.finish(col, rough, m.bump(g, .004, .7))
def paint(name, c, rough=.55, chips="#8a7a66", amount=.35):
    """Old paint: chipped at places, faded at others."""
    m = Mat(name); geo = place(m)
    col = m.mix(m.noise(1.6, 5, co=geo), c, m.mix(.25, c, "#ffffff"))
    col = m.mix(m.ramp(m.noise(26, 6, .75, co=geo), (.6, 0.), (.66, amount)), col, chips)
    return m.finish(col, rough, m.bump(m.noise(60, 5, co=geo), .001, .5))
def flat(name, c, rough=.6, **more): return Mat(name).finish(c, rough, **more)
def roofing(name="roof"):
    """Round tiles seen from afar: ribs down the slope, courses across it. x along the front of the house."""
    m = Mat(name); co = m.co; x, y = axis(m, co, 0), axis(m, co, 1)
    rib = m.math("ABSOLUTE", m.math("SINE", m.math("MULTIPLY", x, math.pi / .24)))
    course = m.math("FRACT", m.math("DIVIDE", y, .34))
    one = m.node("TexWhiteNoise", {"Vector": m.node("CombineXYZ", {0: m.math("FLOOR", m.math("DIVIDE", x, .24)), 1: m.math("FLOOR", m.math("DIVIDE", y, .34)), 2: m.math("MULTIPLY", m.node("ObjectInfo").outputs["Random"], 90)}).outputs[0]}).outputs[0]
    col = m.ramp(m.math("ADD", m.math("MULTIPLY", one, .6), m.math("MULTIPLY", m.noise(.9, 5, co=co), .5)), (.15, "#7d4129"), (.4, "#a9603a"), (.65, "#c47c4e"), (.95, "#cfa071"))
    col = m.mix(m.ramp(rib, (.0, .75), (.5, 0.)), col, "#4a281b")
    return m.finish(col, .9, m.bump(m.math("ADD", rib, m.math("MULTIPLY", course, .4)), .05, .9))
def shutter(name, c):
    m = Mat(name); z = axis(m, place(m), 2); l = m.math("FRACT", m.math("DIVIDE", z, .075))
    geo = place(m); col = m.mix(m.noise(.8, 4, co=geo), c, m.mix(.3, c, "#ffffff")); col = m.mix(m.ramp(l, (.0, .55), (.3, 0.)), col, "#10202c")
    return m.finish(col, .6, m.bump(l, .012, .8))
def slabs(name, c1, c2, joint, w=.9, h=.6, co=None, bump=.006):
    m = Mat(name); geo = place(m)
    n = m.node("TexBrick", {"Vector": geo, "Color1": c1, "Color2": c2, "Mortar": joint, "Scale": 1, "Mortar Size": .012, "Mortar Smooth": .3, "Brick Width": w, "Row Height": h})
    col = m.mix(m.ramp(m.noise(2.6, 7, .65, co=geo), (.35, .5), (.62, 0.)), n.outputs[0], "#7d6f5a")
    col = m.mix(m.ramp(m.noise(60, 5, .7, co=geo), (.55, 0.), (.7, .3)), col, "#5e5443")
    return m.finish(col, .8, m.bump(n.outputs[1], bump, -.8, m.bump(m.noise(35, 7, .7, co=geo), .003, .6)))
def sea(name="sea"):
    """A quiet harbour: short waves, long swell, the sky and the fronts on it."""
    m = Mat(name); geo = place(m)
    h = m.math("ADD", m.noise(.55, 4, .5, .6, co=m.scaled((1, 2.2, 1), geo)), m.math("MULTIPLY", m.noise(2.6, 4, .55, .4, co=m.scaled((1, 2.4, 1), geo)), .35))
    n = m.bump(h, .22, .55)
    col = m.mix(m.noise(.03, 3, co=geo), "#0d5268", "#176f80")
    return m.finish(col, .06, n, **{"IOR": 1.33, "Specular IOR Level": .6})
def earth(name="earth", tones=("#ab8457", "#c19b6e", "#d2b086", "#e0c59c"), low="#91693f"):
    """Ochre earth of an old square: sand on top, darker where it is worn, grey and white grit in drifts."""
    m = Mat(name); geo = place(m)
    big = m.noise(.55, 7, .62, .5, co=geo); mid = m.noise(2.3, 7, .65, .4, co=geo); fine = m.noise(170, 4, .8, co=geo)
    col = m.ramp(big, *zip((.28, .45, .6, .78), tones))
    col = m.mix(m.ramp(mid, (.46, 0.), (.68, .62)), col, low)
    col = m.mix(m.ramp(m.noise(1.1, 5, .6, co=m.scaled((1.6, .5, 1), geo)), (.55, 0.), (.72, .5)), col, "#e6c795")
    col = m.mix(m.ramp(fine, (.36, .6), (.56, 0.)), col, "#75512f"); col = m.mix(m.ramp(m.noise(260, 2, .8, co=geo), (.6, 0.), (.72, .65)), col, "#f1ddba")
    drift = m.ramp(m.noise(1.3, 6, .7, .3, co=geo), (.47, .12), (.62, 1.))
    v = m.node("TexVoronoi", {"Vector": geo, "Scale": 75}); grit = m.math("MULTIPLY", m.ramp(v.outputs["Distance"], (.22, 1.), (.36, 0.)), drift)
    col = m.mix(m.math("MULTIPLY", grit, .85), col, m.ramp(m.node("SeparateColor", {0: v.outputs["Color"]}).outputs[0], (0, "#8b7a66"), (.5, "#b9a68a"), (1, "#e4d8c0")))
    h = m.math("ADD", m.math("MULTIPLY", fine, .35), m.math("MULTIPLY", grit, .9))
    return m.finish(col, .95, m.bump(h, .009, 1, m.bump(m.noise(14, 6, .7, co=geo), .02, .6, m.bump(mid, .05, .6))))

class Build:
    """One house, one boat: boxes and faces gathered in a single mesh. x along the front, y towards the back, z up."""
    def __init__(self): self.v, self.f, self.i, self.mats = [], [], [], []
    def mat(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def faces(self, v, f, m):
        o = len(self.v); self.v += [tuple(p) for p in v]; self.f += [tuple(o + k for k in q) for q in f]; self.i += [self.mat(m)] * len(f)
    def box(self, x, y, z, w, d, h, m, tilt=0, turn=0):
        """Centre in x and y, foot in z."""
        M = Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
        self.faces([M @ Vector((a * w / 2, b * d / 2, c * h / 2)) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    def tube(self, a, b, r0, r1, m, n=8):
        a, b = Vector(a), Vector(b); w = (b - a).normalized(); u = w.orthogonal().normalized(); t = w.cross(u); V = []
        for p, r in ((a, r0), (b, r1)): V += [p + r * (math.cos(k * tau / n) * u + math.sin(k * tau / n) * t) for k in range(n)]
        self.faces(V, [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], m)
    def turned(self, profile, x, y, z, m, n=20, sx=1, sy=1):
        V = [(x + sx * r * math.cos(k * tau / n), y + sy * r * math.sin(k * tau / n), z + h) for r, h in profile for k in range(n)]
        F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(profile) - 1) for k in range(n)]
        self.faces(V, F + [tuple(range(n))[::-1], tuple(range(len(V) - n, len(V)))], m)
    def data(self, name="build"):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in self.v], [], self.f)
        for m in self.mats: me.materials.append(m)
        me.polygons.foreach_set("material_index", self.i); me.update(); return me
    def done(self, at=(0, 0, 0), turn=0, scale=1, col=None, name="build", smooth=False):
        me = self.data(name)
        if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=.6)
        ob = bpy.data.objects.new(name, me); ob.location, ob.rotation_euler[2], ob.scale = at, turn, (scale,) * 3; return link(ob, col)
def copy_of(ob, at, turn=0, scale=1, col=None):
    o = bpy.data.objects.new(ob.name, ob.data); o.location, o.rotation_euler[2], o.scale = at, turn, (scale,) * 3; return link(o, col)

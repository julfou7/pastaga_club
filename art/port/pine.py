"""An umbrella pine: a leaning trunk in red plates, limbs that open like ribs, and a flat crown of needles."""
from matters import *
import random

def bark():
    m = Mat("pine-bark"); co = m.scaled((1, 1, .42))
    v = m.node("TexVoronoi", {"Vector": m.node("Mix", {0: .12, 4: co, 5: m.node("TexNoise", {"Vector": co, "Scale": 5}).outputs[1]}, data_type="VECTOR").outputs[1], "Scale": 7}, feature="DISTANCE_TO_EDGE").outputs[0]
    crack = m.ramp(v, (.0, 1.), (.09, 0.)); one = m.node("TexVoronoi", {"Vector": co, "Scale": 7}).outputs["Color"]
    col = m.mix(m.noise(9, 7, .7), "#8c5a3c", "#b98a66"); col = m.mix(m.math("MULTIPLY", m.node("SeparateColor", {0: one}).outputs[0], .55), col, "#7d6a5a")
    col = m.mix(m.ramp(m.noise(40, 6, .75), (.4, .5), (.6, 0.)), col, "#5b3a28"); col = m.mix(crack, col, "#2f1c14")
    h = m.math("ADD", m.ramp(v, (.0, 0.), (.12, 1.)), m.math("MULTIPLY", m.noise(45, 7, .7), .3))
    return m.finish(col, .9, m.bump(h, .035, .9))
def needles(name="needles", deep="#23461d", mid="#4a7a2c", light="#8fae45"):
    m = Mat(name); own = m.node("Attribute", attribute_name="tone").outputs["Fac"]
    f = m.math("ADD", m.math("MULTIPLY", m.node("ObjectInfo").outputs["Random"], .5), m.math("MULTIPLY", own, .5)); col = m.ramp(f, (.05, deep), (.5, mid), (.95, light))
    d = m.node("BsdfPrincipled", {"Base Color": col, "Roughness": .45, "Specular IOR Level": .35}); t = m.node("BsdfTranslucent", {"Color": m.mix(.5, col, "#a9c94a")})
    m.L.new(m.node("MixShader", {0: .3, 1: d.outputs[0], 2: t.outputs[0]}).outputs[0], m.out.inputs[0]); return m.m
def tuft(rnd, mat, col, n=46, long=.2, w=.0042):
    """Needles around the end of a twig, thrown upwards."""
    V, F, tone = [], [], []
    for _ in range(n):
        a, up = rnd.random() * tau, .15 + 1.25 * rnd.random(); d = Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up))); s = d.cross(Vector((0, 0, 1))).normalized() * w
        l = long * (.6 + .5 * rnd.random()); b = Vector((rnd.gauss(0, .03), rnd.gauss(0, .03), .04 * rnd.random())); o = len(V)
        V += [b - s, b + s, b + d * l * .6 + s * .9, b + d * l * .6 - s * .9, b + d * l - Vector((0, 0, .02))]; F += [(o, o + 1, o + 2, o + 3), (o + 3, o + 2, o + 4)]; tone += [rnd.random()] * 5
    ob = mesh("tuft", V, F, mat, col); ob.data.attributes.new("tone", "FLOAT", "POINT").data.foreach_set("value", np.array(tone, np.float32)); return ob
def pine(seed, high=6.2, lean=(.5, .2), r=.27, wide=4.2, thick=1.5, cushions=46):
    """Lines of the wood as [(point, radius)], and the tufts as points with their upward direction."""
    rnd = random.Random(seed); npr = np.random.default_rng(seed); lines = []; top = Vector((lean[0], lean[1], high))
    def path(a, b, bend, r0, r1, n=9):
        a, b = Vector(a), Vector(b); s = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, .3))) * bend; pts = []
        for i in range(n + 1): u = i / n; pts.append((a.lerp(b, u) + s * math.sin(u * math.pi) + Vector((rnd.gauss(0, .012), rnd.gauss(0, .012), 0)) * (0 < i < n), r0 + (r1 - r0) * u))
        lines.append(pts); return pts
    trunk = path((0, 0, -.2), top, .35, r, r * .62, 16); trunk[0] = (trunk[0][0], r * 1.5); trunk[1] = (trunk[1][0], r * 1.12)
    limbs = []
    for k in range(7):
        a = k * tau / 7 + rnd.gauss(0, .2); d = wide * (.42 + .16 * rnd.random()); limbs.append(path(trunk[-1 - rnd.randrange(5)][0], top + Vector((d * math.cos(a), d * math.sin(a), thick * (.55 + .35 * rnd.random()))), .16, r * .42, r * .2))
    limbs.append(path(trunk[-1][0], top + Vector((0, 0, thick * .95)), .15, r * .5, r * .2)); C = []
    for k in range(cushions):
        q = math.sqrt((k + .5) / cushions); a = k * 2.39996 + rnd.gauss(0, .12); x, y = wide * q * math.cos(a), wide * q * math.sin(a); z = thick * (1.25 - .95 * q ** 2.4) + rnd.gauss(0, .1); s = .62 + .3 * rnd.random()
        c = top + Vector((x, y, z)); C.append((c, s)); near = min((p for l in limbs for p in l[3:]), key=lambda p: (p[0] - c).length); path(near[0], c - Vector((0, 0, .15)), .1, min(near[1] * .7, .06), .018, 5)
    P, U = [], []
    for c, s in C:
        n = int(130 * s * s / .55); q = npr.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q[:, 2] = np.where(q[:, 2] < -.15, -q[:, 2], q[:, 2]); k = .72 + .33 * npr.random((n, 1))
        P.append(np.array(c) + q * k * (s * 1.12, s * 1.12, s * .55)); U.append(q)
    return lines, np.concatenate(P), np.concatenate(U)
def wood_of(name, lines, skin, col=None, res=4, least=0):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", 1, res, True
    for pts in lines:
        if pts[0][1] < least: continue
        s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u, s.order_u, s.resolution_u = True, 3, 3
        for p, (q, rad) in zip(s.points, pts): p.co, p.radius = (*q, 1), rad
    cu.materials.append(skin); return link(bpy.data.objects.new(name, cu), col)
def turned_up(U, npr, k=.75):
    """Angles that send the top of a tuft along U."""
    return np.c_[-np.arcsin(np.clip(U[:, 1], -1, 1)) * k, np.arctan2(U[:, 0], np.maximum(U[:, 2], .05)) * k, npr.random(len(U)) * .6]

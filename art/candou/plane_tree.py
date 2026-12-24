"""A big plane tree: a skeleton that forks, one skin around trunk and limbs, and sprays of leaves."""
import math, random, bpy, numpy as np
from mathutils import Vector, Matrix
from kit import *

def bark():
    m = Mat("bark")
    co = m.scaled((1, 1, .5))
    wob = m.node("Mix", {0: .2}, data_type="VECTOR")
    m.L.new(co, wob.inputs[4]); m.L.new(m.node("TexNoise", {"Vector": co, "Scale": 2.2, "Detail": 4}).outputs[1], wob.inputs[5])
    w = wob.outputs[1]
    # Three layers of plates, each one flaked off where a slow noise says so.
    a = m.noise(3.4, 5, .6, .5, w)
    b = m.noise(6.5, 5, .6, .7, m.scaled((1.1, .9, 1.3), w))
    c = m.noise(11, 4, .62, .4, m.scaled((.9, 1.2, .8), w))
    base = m.mix(m.noise(1.1, 3), "#a89f86", "#c3b897")
    cream = m.ramp(a, (.50, 0.), (.53, 1.))
    grey = m.ramp(b, (.54, 0.), (.565, 1.))
    olive = m.ramp(c, (.57, 0.), (.60, 1.))
    col = m.mix(cream, base, m.mix(m.noise(4), "#d9cfae", "#e9e2ca"))
    col = m.mix(grey, col, m.mix(m.noise(7), "#7f7765", "#958c76"))
    col = m.mix(olive, col, m.mix(m.noise(5), "#8b8a63", "#6f6b50"))
    fine = m.noise(60, 8, .7)
    col = m.mix(m.ramp(fine, (.35, .55), (.6, 0.)), col, "#5d5343")
    # Dark and mossy near the ground, darker in the hollows.
    z = m.node("SeparateXYZ", {0: m.co}).outputs[2]
    low = m.math("MULTIPLY", m.ramp(m.math("DIVIDE", z, 3), (0, 1.), (.55, 0.)), m.ramp(m.noise(5, 6, .7), (.36, 0.), (.62, 1.)))
    col = m.mix(m.math("MULTIPLY", low, .75), col, "#54513a")
    h = m.math("ADD", m.math("MULTIPLY", cream, -.5), m.math("MULTIPLY", grey, .55))
    h = m.math("ADD", h, m.math("MULTIPLY", olive, .4))
    n = m.bump(h, .012, .8)
    n = m.bump(fine, .006, .5, n)
    return m.finish(col, .82, n)

def foliage(name="leaf", light="#86a83a", deep="#3f6b22"):
    m = Mat(name)
    rnd = m.node("ObjectInfo").outputs["Random"]
    own = m.node("Attribute", attribute_name="tone").outputs["Fac"]
    f = m.math("ADD", m.math("MULTIPLY", rnd, .45), m.math("MULTIPLY", own, .55))
    col = m.ramp(f, (0, deep), (.5, "#5d8a2c"), (.86, light), (1, "#b3b04a"))
    d = m.node("BsdfPrincipled", {"Base Color": col, "Roughness": .42, "Specular IOR Level": .4})
    lit = m.node("BsdfTranslucent", {"Color": m.mix(.5, col, "#b9d43c")})
    mx = m.node("MixShader", {0: .42, 1: d.outputs[0], 2: lit.outputs[0]})
    m.L.new(mx.outputs[0], m.out.inputs[0])
    return m.m

half = [(0, 0), (0, .32), (0, .6), (0, 1), (.2, -.1), (.42, .1), (.27, .27), (.52, .55), (.24, .58), (.13, .8)]
tris = [(0, 4, 5), (0, 5, 6), (0, 6, 1), (1, 6, 7), (1, 7, 8), (1, 8, 2), (2, 8, 9), (2, 9, 3)]
def spray(rnd, mat, col, leaves=20, long=.8, size=.15):
    """A twig and its leaves."""
    V, F, tone = [], [], []
    for i in range(leaves):
        u = (i + .5) / leaves
        at = Vector((0, long * u, -.18 * long * u * u))
        side = 1 if i % 2 else -1
        s = size * (.65 + .6 * rnd.random())
        a = side * (1.25 - .9 * u) + .5 * (rnd.random() - .5)
        M = Matrix.Translation(at) @ Matrix.Rotation(-a, 4, "Z") @ Matrix.Rotation(-.35 - .6 * rnd.random(), 4, "X") @ Matrix.Rotation(1.1 * (rnd.random() - .5), 4, "Y")
        stalk, t = .35 * s, rnd.random()
        for sx in (1, -1):
            o = len(V)
            for x, y in half:
                V.append(M @ Vector((sx * x * s, stalk + y * s, s * (.22 * abs(x) - .22 * y * y))))
                tone.append(t)
            F += [tuple(o + k for k in (f if sx > 0 else f[::-1])) for f in tris]
    ob = mesh("spray", V, F, mat, col, True)
    at = ob.data.attributes.new("tone", "FLOAT", "POINT")
    at.data.foreach_set("value", np.array(tone, np.float32))
    return ob

def skeleton(seed, r=.75, fork=4.6, reach=1.):
    rnd = random.Random(seed)
    lines, tips = [], []
    def grow(p, d, long, r0, level):
        n = max(3, int(long / (.45 if level < 2 else .3)))
        pts, q, v = [(p.copy(), r0)], p.copy(), d.normalized()
        end = r0 * (.62 if level else .8)
        turn = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, .5))) * (.05 if level < 2 else .11)
        for i in range(n):
            u = (i + 1) / n
            v = (v + turn * (1 if level else .25) + Vector((rnd.gauss(0, .07), rnd.gauss(0, .07), rnd.gauss(0, .05) + (.035 if level in (1, 2) else -.01 if level > 3 else .01)))).normalized()
            q = q + v * long / n
            pts.append((q.copy(), r0 + (end - r0) * u))
            if level >= 3 or (level == 2 and u > .55):
                for _ in range(2 if level > 3 else 1):
                    tips.append((q.copy(), v.copy()))
        lines.append((level, pts))
        if level == 5 or r0 < .012:
            return
        kids = {0: 5, 1: 3, 2: 3, 3: 3, 4: 2}[level]
        spin = rnd.random() * tau
        for k in range(kids):
            a = spin + k * tau / kids + rnd.gauss(0, .25)
            ax = v.orthogonal().normalized()
            ax.rotate(Matrix.Rotation(a, 3, v))
            open_ = {0: .62, 1: .62, 2: .72, 3: .8, 4: .85}[level] * (.7 + .6 * rnd.random())
            if level == 0 and k == 0:
                open_ = .16
            nd = (v * math.cos(open_) + ax * math.sin(open_)).normalized()
            grow(q - v * end * .6, nd, long * {0: .95, 1: .72, 2: .68, 3: .66, 4: .7}[level] * (.8 + .4 * rnd.random()) * (reach if level == 0 else 1), end * (.74 if level == 0 else .68) * (.85 + .25 * rnd.random()), level + 1)
        # Branches along the limbs, not only at their end.
        if level in (1, 2, 3):
            for k in range(3 if level < 3 else 2):
                i = rnd.randrange(n // 3, n)
                q2, r2 = pts[i]
                ax = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(.1, .6))).normalized()
                grow(q2, (v * .5 + ax).normalized(), long * .58, r2 * .42, level + 1)
    grow(Vector((0, 0, -.2)), Vector((rnd.gauss(0, .05), rnd.gauss(0, .05), 1)), fork + .2, r, 0)
    tips = [(q, v) for q, v in tips if q.z > fork + .9 + .35 * rnd.random()]
    lines = [(l, p) for l, p in lines if l < 2 or min(q.z for q, _ in p) > fork + .5]
    return lines, tips

def tree(name, seed, skin, sprays, col, r=.75, fork=4.6, voxel=.05, thin=1., reach=1., keep_leaves=True):
    rnd = random.Random(seed + 1)
    lines, tips = skeleton(seed, r, fork, reach)
    big, small = [], []
    for level, pts in lines:
        (big if level < 3 else small).append((level, pts))
    def curve(items, res, foot):
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", 1, res, True
        for level, pts in items:
            s = cu.splines.new("POLY")
            s.points.add(len(pts) - 1)
            for p, (q, rad) in zip(s.points, pts):
                p.co = (*q, 1)
                p.radius = rad * (1 + (.55 * math.exp(-max(0, q.z) * 2.6) if foot and level == 0 else 0))
        return cu
    ob = link(bpy.data.objects.new(name + "-wood", curve(big, 7, True)), col)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    ob = link(bpy.data.objects.new(name + "-wood", me), col)
    me.materials.clear(); me.materials.append(skin)
    x = ob.modifiers.new("r", "REMESH"); x.mode, x.voxel_size, x.use_smooth_shade = "VOXEL", voxel, True
    x = ob.modifiers.new("s", "SMOOTH"); x.factor, x.iterations = .6, 7
    # Ribs down the trunk, bumps and old scars.
    t = bpy.data.textures.new("lumps", "CLOUDS"); t.noise_scale = .6
    x = ob.modifiers.new("d", "DISPLACE"); x.texture, x.strength, x.mid_level = t, .16, .5
    if keep_leaves:
        twig = link(bpy.data.objects.new(name + "-twigs", curve(small, 1, False)), col)
        twig.data.materials.append(skin)
    P, R, S = [], [], []
    for q, v in tips:
        for _ in range(1):
            if rnd.random() > thin: continue
            d = (v + Vector((rnd.gauss(0, .55), rnd.gauss(0, .55), rnd.gauss(-.12, .35)))).normalized()
            P.append(q); R.append((math.asin(max(-1, min(1, d.z))), .5 * rnd.gauss(0, 1), math.atan2(-d.x, d.y))); S.append(.8 + .6 * rnd.random())
    if keep_leaves: scatter(name + "-leaves", P, R, S, sprays, col)
    top = max(q.z for q, _ in tips); wide = max(math.hypot(q.x, q.y) for q, _ in tips)
    print(name, "sprays", len(P), "top %.1f wide %.1f" % (top, wide), flush=True)
    return P, R, S, [pts for _, pts in small]

def twigs(name, lines, skin, col):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 1, 1
    for pts in lines:
        s = cu.splines.new("POLY"); s.points.add(len(pts) - 1)
        for p, (q, rad) in zip(s.points, pts): p.co, p.radius = (*q, 1), rad
    cu.materials.append(skin)
    return link(bpy.data.objects.new(name, cu), col)

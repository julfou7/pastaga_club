"""Dresses a body in Blender: skin, face, hair, clothes that hang for real (cloth simulation), hats, glasses."""
import math, os, sys
import bpy  # first: it brings the others
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "../candou")]
import corps
from kit import Mat, hexa, link, reset

NAMES = corps.rig()[0]
index = NAMES.index
ARMS = [i for i, n in enumerate(NAMES) if n.startswith(("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky"))]
TEX = corps.PACKS + "textures/"
tau = 2 * math.pi


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- Objects

def piece(name, v, faces, w, mat, places=None, uvs=None):
    """An object with its weights on the bones, and its first shape kept in `rest` for the patterns of the fabrics."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(v, float).tolist(), [], [list(map(int, f)) for f in faces])
    if uvs is not None:
        l = me.uv_layers.new(name="UVMap")
        l.data.foreach_set("uv", uvs[np.concatenate(places)].astype(np.float32).ravel())
    me.shade_smooth()
    if mat:
        me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    for i in np.flatnonzero(w.max(0) > 0.01):
        g = ob.vertex_groups.new(name=NAMES[i])
        for j in np.flatnonzero(w[:, i] > 0.01):
            g.add([int(j)], float(w[j, i]), "REPLACE")
    rest(ob)
    return ob


def rest(ob):
    me = ob.data
    a = me.attributes.get("rest") or me.attributes.new("rest", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", points(ob).astype(np.float32).ravel())


def points(ob):
    c = np.empty(len(ob.data.vertices) * 3, np.float32)
    ob.data.vertices.foreach_get("co", c)
    return c.reshape(-1, 3).astype(float)


def move(ob, v):
    ob.data.vertices.foreach_set("co", np.asarray(v, np.float32).ravel())
    ob.data.update()


def normals(ob):
    n = np.empty(len(ob.data.vertices) * 3, np.float32)
    ob.data.vertex_normals.foreach_get("vector", n)
    return n.reshape(-1, 3)


def weights(ob):
    w = np.zeros((len(ob.data.vertices), len(NAMES)), np.float32)
    at = [index(g.name) if g.name in NAMES else -1 for g in ob.vertex_groups]
    for i, v in enumerate(ob.data.vertices):
        for g in v.groups:
            if at[g.group] >= 0:
                w[i, at[g.group]] = g.weight
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)


def apply(ob):
    """Freezes the modifiers of an object, as they are now."""
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    ob.data = me
    return ob


# ---- Materials

def tinted(name, file, tint=None, grey=False, rough=0.8, alpha=False, gain=1.0):
    """A picture of MakeHuman, dyed. `grey`: only its light and dark are kept, `tint` gives the colour."""
    m = Mat(name, "UV")
    im = m.image(TEX + file, m.co)
    col = im.outputs[0]
    if grey:
        px = np.empty(im.image.size[0] * im.image.size[1] * 4, np.float32)
        im.image.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        mean = max(1e-3, float((px[:, :3] @ [0.3, 0.6, 0.1])[px[:, 3] > 0.5].mean()) ** 2.2)
        col = m.node("RGBToBW", {"Color": col}).outputs[0]
        col = m.math("MULTIPLY", col, gain / mean)
        col = m.math("ADD", m.math("MULTIPLY", col, 0.7), 0.3)
    if tint:
        col = m.mix(1.0, col, tint, "MULTIPLY")
    mat = m.finish(col, rough, **({"Alpha": im.outputs[1]} if alpha else {}))
    return mat


def fabric(name, spec):
    """`spec`: a colour, or a pattern: ("rayures", a, b, step), ("carreaux", a, b, step), ("fleurs", ground, a, b), ("lin", a)."""
    m = Mat(name)
    at = m.node("Attribute", attribute_name="rest").outputs["Vector"]
    if isinstance(spec, str):
        spec = ("uni", spec)
    kind, a, *more = spec
    sep = m.node("SeparateXYZ", {"Vector": at})
    x, y, z = sep.outputs

    def bands(v, step, share=0.5):
        f = m.math("FRACT", m.math("DIVIDE", m.math("ADD", v, 40), step))
        return m.math("LESS_THAN", f, share)

    # Round the chest, the threads follow the body, the same on both sides. A sleeve is nearly flat.
    round_ = m.math("MULTIPLY", m.math("ABSOLUTE", m.math("ARCTAN2", x, m.math("SUBTRACT", 0.02, y))), 0.17)
    sleeve = m.math("LESS_THAN", z, -5)
    x = m.math("ADD", m.math("MULTIPLY", sleeve, x), m.math("MULTIPLY", m.math("SUBTRACT", 1, sleeve), round_))
    if kind == "rayures":
        col = m.mix(bands(z, more[1], more[2] if len(more) > 2 else 0.5), a, more[0])
    elif kind == "verticales":
        col = m.mix(bands(x, more[1], more[2] if len(more) > 2 else 0.4), a, more[0])
    elif kind == "carreaux":
        k = m.math("MULTIPLY", m.math("ADD", bands(x, more[1]), bands(z, more[1])), 0.5)
        col = m.mix(k, a, more[0])
    elif kind == "fleurs":
        cells = m.node("TexVoronoi", {"Vector": at, "Scale": more[2] if len(more) > 2 else 26})
        petals = m.math("LESS_THAN", m.math("ADD", cells.outputs["Distance"], m.math("MULTIPLY", m.noise(160, 1, co=at), 0.25)), 0.44)
        hue = m.math("GREATER_THAN", m.node("SeparateColor", {"Color": cells.outputs["Color"]}).outputs[0], 0.5)
        col = m.mix(petals, a, m.mix(hue, more[0], more[1]))
        col = m.mix(m.math("LESS_THAN", cells.outputs["Distance"], 0.13), col, "#f2d36b")
    else:
        col = m.mix(0.0, a, a)
    worn_ = m.ramp(m.noise(9, 5, co=at), (0.3, 0.9), (0.7, 1.04))
    grain = m.ramp(m.noise(420, 2, co=at), (0.3, 0.93), (0.7, 1.04))
    col = m.mix(1.0, m.mix(1.0, col, worn_, "MULTIPLY"), grain, "MULTIPLY")
    return m.finish(col, 0.9)


def plain(name, color, rough=0.6, metal=0.0, **more):
    m = Mat(name)
    return m.finish(m.mix(0.0, color, color), rough, Metallic=metal, **more)


# ---- Clothes

class Tailor:
    """Cuts clothes on one body, then lets them fall on it."""

    def __init__(self, v, flesh):
        self.v, self.flesh = v, flesh
        self.j = corps.joints(v)
        faces = corps.base()[2]["helper-tights"]
        self.ids = np.unique([i for f in faces for i, _ in f])
        back = np.full(corps.COUNT, -1)
        back[self.ids] = np.arange(len(self.ids))
        self.faces = [[back[i] for i, _ in f] for f in faces]
        self.w = corps.rig()[2][self.ids]
        self.size = np.ptp(v[:13380, 2]) / 1.72
        self.under = [flesh]
        n = v[:13380]
        self.trunk = n[corps.rig()[2][:13380][:, ARMS].sum(1) < 0.3]

    def cloth(self, name, mat):
        return piece(name, self.v[self.ids], self.faces, self.w, mat)

    def cut(self, ob, at, normal, groups=None):
        """Removes what is beyond the plane, only on the limbs named by `groups`."""
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        deform = bm.verts.layers.deform.active
        keep = None
        if groups:
            keep = {ob.vertex_groups[g].index for g in groups if g in ob.vertex_groups}
        faces = [f for f in bm.faces if not keep or sum(v[deform].get(g, 0) for v in f.verts for g in keep) > 0.42 * len(f.verts)]
        geom = {e for f in faces for e in (*f.verts, *f.edges)} | set(faces)
        bmesh.ops.bisect_plane(bm, geom=list(geom), plane_co=Vector(at), plane_no=Vector(normal).normalized(), clear_outer=True)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        bm.to_mesh(ob.data)
        bm.free()
        return ob

    def drop(self, ob, groups, share=0.5):
        w = weights(ob)[:, [index(g) for g in groups]].sum(1)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in np.flatnonzero(w > share)], context="VERTS")
        bm.to_mesh(ob.data)
        bm.free()

    def fall(self, ob, pinned, frames=26, stiff=6, shrink=0.0, fine=1):
        """Cloth simulation. `pinned`: how firmly each point is held, once the mesh is refined."""
        if fine:
            m = ob.modifiers.new("fine", "SUBSURF")
            m.levels = m.render_levels = fine
            apply(ob)
        rest(ob)
        g = ob.vertex_groups.new(name="pin")
        for i, k in enumerate(pinned(points(ob))):
            if k > 0.01:
                g.add([i], float(k), "REPLACE")
        for other in self.under:
            if not any(m.type == "COLLISION" for m in other.modifiers):
                other.modifiers.new("hit", "COLLISION")
                other.collision.thickness_outer = 0.004
                other.collision.cloth_friction = 12
        m = ob.modifiers.new("cloth", "CLOTH")
        s = m.settings
        s.quality, s.mass, s.air_damping = 7, 0.25, 3
        s.tension_stiffness = s.compression_stiffness = 18
        s.shear_stiffness, s.bending_stiffness = 6, stiff * 0.05
        s.vertex_group_mass, s.pin_stiffness = "pin", 1
        s.shrink_min = shrink
        m.collision_settings.distance_min = 0.004
        m.collision_settings.collision_quality = 3
        sc = bpy.context.scene
        sc.frame_start, sc.frame_end = 1, frames
        m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
        for f in range(1, frames + 1):
            sc.frame_set(f)
        apply(ob)
        sc.frame_set(1)
        ob.vertex_groups.remove(ob.vertex_groups["pin"])
        ob.data.shade_smooth()
        self.sleeves(ob)
        self.under.append(ob)
        return ob

    def top(self, mat, sleeve=0.55, hem=0.09, ease=0.016, neck=0.0, tucked=False, frames=26):
        """T-shirt, polo, shirt. `sleeve`: share of the upper arm covered. `hem`: how far below the hips, in metres."""
        ob, j, s = self.cloth("haut", mat), self.j, self.size
        for side in "lr":
            a, b = j["upperarm_" + side]
            if sleeve > 0:
                self.cut(ob, a + (b - a) * sleeve, b - a, [n + side for n in ("upperarm_", "lowerarm_", "hand_")])
            else:
                out = 1 if side == "l" else -1
                self.cut(ob, a + np.array([out * -0.012, 0, 0]) * s, (out, 0, 0.12), [n + side for n in ("upperarm_", "lowerarm_", "hand_", "thumb_01_", "index_01_", "middle_01_", "ring_01_", "pinky_01_", "index_02_", "middle_02_", "ring_02_", "pinky_02_", "thumb_02_")])
        z = j["pelvis"][0][2] + 0.03 * s
        z = max(z, z - (hem + 0.03) * s)
        self.cut(ob, (0, 0, z), (0, 0, -1))
        nape = j["neck_01"][0]
        self.cut(ob, nape + np.array([0, 0, 0.022 - neck]) * s, (0, -0.55 - 3 * neck, 1), ["neck_01", "head", "spine_03", "clavicle_l", "clavicle_r"])
        v, n = points(ob), normals(ob)
        w = weights(ob)
        arm = w[:, ARMS].sum(1)
        low = smooth(j["spine_03"][0][2], z, v[:, 2])
        grow = ease * (0.35 + 0.9 * low + 0.7 * arm) * s
        move(ob, v + n * grow[:, None])
        if hem > -0.03:
            self.lengthen(ob, z, (hem + 0.03) * s)
            # Below, the shirt moves with the hips, as the shorts do.
            q = points(ob)
            low = np.flatnonzero(q[:, 2] < z - 0.002)
            new = self.nearest(q[low], False)
            for g in ob.vertex_groups:
                g.remove(low.tolist())
            for i in np.flatnonzero(new.max(0) > 0.01):
                g = ob.vertex_groups.get(NAMES[i]) or ob.vertex_groups.new(name=NAMES[i])
                for a, k in zip(low, new[:, i]):
                    if k > 0.01:
                        g.add([int(a)], float(k), "REPLACE")
        top = j["neck_01"][0][2]
        return self.fall(ob, lambda q: np.where((q[:, 2] > top - 0.035 * s) & (np.abs(q[:, 0]) < 0.085 * s), 1, 0), frames)

    def sleeves(self, ob):
        """On the sleeves, the pattern of the fabric follows the arm, as if they had been sewn on."""
        w = weights(ob)
        arms = [w[:, [index(n + side) for n in ("upperarm_", "lowerarm_")]].sum(1) for side in "lr"]
        if max(a.max() for a in arms) < 0.6:
            return
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        part = bm.verts.layers.int.new("sleeve")
        own = [next((k + 1 for k, a in enumerate(arms) if np.mean([a[v.index] for v in f.verts]) > 0.6), 0) for f in bm.faces]
        bm.faces.index_update()
        seam = [e for e in bm.edges if len(e.link_faces) == 2 and own[e.link_faces[0].index] != own[e.link_faces[1].index]]
        for f in bm.faces:
            f.material_index = own[f.index]
        bmesh.ops.split_edges(bm, edges=seam)
        for f in bm.faces:
            for v in f.verts:
                v[part] = f.material_index
            f.material_index = 0
        bm.to_mesh(ob.data)
        bm.free()
        ids = np.empty(len(ob.data.vertices), np.int32)
        ob.data.attributes["sleeve"].data.foreach_get("value", ids)
        ob.data.attributes.remove(ob.data.attributes["sleeve"])
        q = np.empty(len(ids) * 3, np.float32)
        ob.data.attributes["rest"].data.foreach_get("vector", q)
        q = q.reshape(-1, 3)
        for k, side in enumerate("lr"):
            a, b = self.j["upperarm_" + side]
            on = ids == k + 1
            d = (b - a) / np.linalg.norm(b - a)
            along = (q[on] - a) @ d
            q[on] = np.c_[q[on][:, 1], q[on][:, 0], -along - 10]  # far below: `fabric` knows a sleeve by it
        ob.data.attributes["rest"].data.foreach_set("vector", q.astype(np.float32).ravel())

    def lengthen(self, ob, z, d, steps=5):
        """Goes on straight down from the edge at height `z`, round the hips: a shirt has no crotch."""
        under = np.concatenate([self.trunk, *(points(o) for o in self.under[1:])])
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        edge = [e for e in bm.edges if e.is_boundary and all(abs(q.co.z - z) < 0.02 * self.size and abs(q.co.x) < 0.3 * self.size for q in e.verts)]
        for k in range(steps):
            new = bmesh.ops.extrude_edge_only(bm, edges=edge)["geom"]
            low = [q for q in new if isinstance(q, bmesh.types.BMVert)]
            edge = [e for e in new if isinstance(e, bmesh.types.BMEdge) and all(q in low for q in e.verts)]
            for q in low:
                q.co.z -= d / steps
                near = under[np.abs(under[:, 2] - q.co.z) < 0.03 * self.size][:, :2]
                r = Vector((q.co.x, q.co.y))
                u = r.normalized()
                need = float((near @ np.array(u)).max()) + 0.016 * self.size if len(near) else 0
                if r.length < need:
                    q.co.x, q.co.y = u * need
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()

    def pants(self, mat, length=0.9, ease=0.012, waist=0.055, frames=20):
        """Shorts to trousers. `length`: 1 stops at the knee, 2 at the ankle."""
        ob, j, s = self.cloth("bas", mat), self.j, self.size
        self.drop(ob, [n for n in NAMES if index(n) in ARMS])
        z = j["pelvis"][0][2] + waist * s
        self.cut(ob, (0, 0, z), (0, -0.12, 1))
        for side in "lr":
            a, b = j["thigh_" + side] if length <= 1 else j["calf_" + side]
            t = length if length <= 1 else length - 1
            self.cut(ob, a + (b - a) * t, b - a, ["thigh_" + side, "calf_" + side, "foot_" + side, "ball_" + side])
        v, n = points(ob), normals(ob)
        d = np.clip((z - v[:, 2]) / (z - v[:, 2].min()), 0, 1)
        flat = n * [1, 1, 0.2]
        crotch = smooth(0.0, 0.05 * s, np.abs(v[:, 0]))
        move(ob, v + flat * ((0.004 + ease * smooth(0, 0.35, d) * (1 + 0.6 * d)) * (0.35 + 0.65 * crotch) * s)[:, None])
        return self.fall(ob, lambda q: smooth(z - 0.05 * s, z - 0.02 * s, q[:, 2]), frames, stiff=10)

    def skirt(self, mat, top=0.1, length=0.55, flare=0.35, frames=34, n=72):
        """A tube round the hull of the hips, wider and wider. `top` above the hips, `length` in metres."""
        j, s = self.j, self.size
        z0 = j["pelvis"][0][2] + top * s
        mid = self.trunk[np.abs(self.trunk[:, 2] - z0) < 0.04].mean(0)
        a = np.arange(n) * tau / n
        dirs = np.c_[np.cos(a), np.sin(a)]
        rows, radius = [], np.zeros(n)
        steps = 20
        for k in range(steps + 1):
            z = z0 - length * s * k / steps
            near = self.trunk[np.abs(self.trunk[:, 2] - z) < 0.025 * s][:, :2] - mid[:2]
            if len(near):
                # Radius of the hull in every direction, from its support lines.
                h = (near @ dirs.T).max(0)
                r = np.min([np.roll(h, m) / math.cos(m * tau / n) for m in range(-n // 5, n // 5 + 1)], axis=0)
                radius = np.maximum(radius, r + 0.007 * s)
            f = 1 + flare * (k / steps) * (0.6 + 0.4 * np.cos(a * 9) * (k / steps))
            rows.append(np.c_[mid[0] + dirs[:, 0] * radius * f, mid[1] + dirs[:, 1] * radius * f, np.full(n, z)])
        v = np.concatenate(rows)
        faces = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(steps) for i in range(n)]
        ob = piece("jupe", v, faces, self.nearest(v, False), mat)
        return self.fall(ob, lambda q: smooth(z0 - 0.05 * s, z0 - 0.02 * s, q[:, 2]), frames, stiff=3, fine=0)

    def nearest(self, v, arms=True):
        """Weights of the closest points of the body: for what is not cut on it."""
        from mathutils.kdtree import KDTree
        w = corps.rig()[2][:13380]
        ok = np.arange(13380) if arms else np.flatnonzero(w[:, ARMS].sum(1) < 0.3)
        t = KDTree(len(ok))
        for i, q in enumerate(self.v[ok]):
            t.insert(q, i)
        t.balance()
        out = np.zeros((len(v), len(NAMES)), np.float32)
        for i, q in enumerate(v):
            for _, k, d in t.find_n(q, 6):
                out[i] += w[ok[k]] / (d + 0.01)
        return out / out.sum(1, keepdims=True)


def thicken(ob, d=0.004):
    m = ob.modifiers.new("thick", "SOLIDIFY")
    m.thickness, m.offset, m.use_rim_only = d, 1, True
    return apply(ob)


# ---- Head

def lathe(name, rows, mat, centre, radii, w, n=40, tilt=0.0):
    """A hat: rows of (share of the radius, height, extra radius), around the head."""
    v, faces = [], []
    for k, h, extra in rows:
        a = np.arange(n) * tau / n
        x, y = np.sin(a) * (radii[0] * k + extra), np.cos(a) * (radii[1] * k + extra)
        z = np.full(n, h)
        v.append(np.c_[x, y * math.cos(tilt) - z * math.sin(tilt), y * math.sin(tilt) + z * math.cos(tilt)] + centre)
    for k in range(len(rows) - 1):
        faces += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    v = np.concatenate(v)
    return piece(name, v, faces, np.repeat(w[None], len(v), 0), mat)


class Head:
    def __init__(self, v, tailor):
        self.v, self.t = v, tailor
        w = np.zeros(len(NAMES), np.float32)
        w[index("head")] = 1
        self.w = w
        skull = v[:13380][corps.rig()[2][:13380][:, index("head")] > 0.9]
        self.skull = skull
        top = skull[:, 2].max()
        eyes = [v[14598:14670].mean(0), v[14670:14742].mean(0)]
        self.eyes = eyes
        self.brow = eyes[0][2] + 0.043 * (top - eyes[0][2]) / 0.115
        self.top = top
        ears = corps.target("ears/l-ear-scale-incr")[:13380]
        # The head without its ears, at the height of a hat band.
        band = skull[(np.abs(skull[:, 2] - self.brow - 0.02) < 0.012)]
        self.centre = np.array([0, (band[:, 1].min() + band[:, 1].max()) / 2, self.brow])
        self.radii = np.array([np.abs(band[:, 0]).max(), np.ptp(band[:, 1]) / 2])
        self.tall = top - self.brow

    def hat(self, kind, mat, band=None, tilt=0.06):
        r, h, c = self.radii + 0.008, self.tall + 0.012, self.centre
        parts = []
        if kind in ("paille", "capeline", "bob"):
            wide = {"paille": 0.055, "capeline": 0.1, "bob": 0.045}[kind]
            dip = {"paille": -0.004, "capeline": -0.022, "bob": -0.026}[kind]
            crown = [(1.0, 0.0, 0), (1.0, h * 0.3, 0), (0.97, h * 0.7, 0), (0.92, h * 0.93, 0), (0.74, h * 1.03, 0), (0.4, h * (1.03 if kind == "paille" else 1.14), 0), (0.02, h * (1.0 if kind == "paille" else 1.15), 0)]
            brim = [(1.0, dip - 0.006, wide), (1.0, dip, wide), (1.0, dip * 0.4, wide * 0.5), (1.0, 0.003, 0.004)]
            ob = lathe("chapeau", brim + crown, mat, c, r, self.w, tilt=-tilt)
            v = points(ob)
            if kind != "bob":  # the brim turns up a little on the sides
                side = np.abs(v[:, 0]) - r[0]
                v[:, 2] += np.clip(side, 0, None) ** 2 * (2.2 if kind == "paille" else 0.6)
                move(ob, v)
            rest(ob)
            parts.append(ob)
            if band:
                parts.append(lathe("ruban", [(1.0, 0.004, 0.0025), (1.0, 0.03, 0.0025)], band, c, r, self.w, tilt=-tilt))
        elif kind == "casquette":
            rows = [(1.0, -0.004, 0), (1.0, h * 0.3, 0), (0.96, h * 0.62, 0), (0.82, h * 0.88, 0), (0.55, h * 1.03, 0), (0.25, h * 1.08, 0), (0.02, h * 1.09, 0)]
            parts.append(lathe("casquette", rows, mat, c, r, self.w, tilt=-tilt))
            n, v, faces = 17, [], []
            for k in range(6):
                for i in range(n):
                    a = (i / (n - 1) - 0.5) * 2.1
                    out = 0.074 * math.sin(math.pi * min(1, 0.5 + 0.5 * k / 5)) * k / 5 * (1 - (2 * i / (n - 1) - 1) ** 4) ** 0.5
                    x, y = math.sin(a) * (r[0] + 0.001), -math.cos(a) * (r[1] + 0.001) - out
                    v.append([x, y, 0.004 - out * 0.32 - x * x * 1.6])
            for k in range(5):
                faces += [(k * n + i, k * n + i + 1, (k + 1) * n + i + 1, (k + 1) * n + i) for i in range(n - 1)]
            v = np.array(v) + c
            ob = piece("visiere", v, faces, np.repeat(self.w[None], len(v), 0), band or mat)
            thicken(ob, 0.004)
            rest(ob)
            parts.append(ob)
        elif kind == "beret":
            rows = [(1.0, 0.0, 0), (1.0, 0.014, 0.001), (1.0, 0.022, 0.014), (1.0, 0.032, 0.026), (1.0, 0.045, 0.031), (0.98, 0.058, 0.028), (0.9, 0.072, 0.02), (0.7, 0.086, 0.014), (0.4, 0.094, 0.006), (0.02, 0.097, 0)]
            parts.append(lathe("beret", rows, mat, c, r, self.w, tilt=-tilt * 0.5))
        return parts

    def glasses(self, frame, glass=None):
        """Round-cornered frames in front of the eyes, arms to the ears."""
        v, faces, at = [], [], 0
        front = min(self.eyes[0][1], self.eyes[1][1]) - 0.026
        tube = 0.0017

        def wire(path, closed):
            nonlocal at
            path = np.array(path)
            m = len(path)
            for i, q in enumerate(path):
                d = path[(i + 1) % m if closed or i < m - 1 else i] - path[i - 1 if closed or i else 0]
                d = d / np.linalg.norm(d)
                s = np.cross(d, [0.05, 0.1, 1.0]); s /= np.linalg.norm(s)
                u = np.cross(s, d)
                v.extend(q + tube * (math.cos(t) * s + math.sin(t) * u) for t in (0.79, 2.36, 3.93, 5.5))
            for i in range(m if closed else m - 1):
                for k in range(4):
                    faces.append((at + i * 4 + k, at + i * 4 + (k + 1) % 4, at + (i + 1) % m * 4 + (k + 1) % 4, at + (i + 1) % m * 4 + k))
            at += 4 * m

        lenses = []
        for e in self.eyes:
            s = 1 if e[0] > 0 else -1
            ring = []
            for i in range(18):
                a = i * tau / 18
                x = 0.0225 * np.sign(math.cos(a)) * abs(math.cos(a)) ** 0.75
                z = 0.0175 * np.sign(math.sin(a)) * abs(math.sin(a)) ** 0.75
                ring.append([e[0] + x, front + 0.12 * abs(e[0] + x) ** 1.3, e[2] - 0.003 + z])
            wire(ring, True)
            lenses.append(ring)
            hinge = [e[0] + s * 0.0235, front + 0.006, e[2] + 0.005]
            ear = self.radii[0] - 0.004
            wire([hinge, [s * ear, front + 0.03, e[2] + 0.007], [s * ear, front + 0.095, e[2] + 0.006], [s * ear, front + 0.115, e[2] - 0.012]], False)
        inner = sorted(abs(q[0]) for q in lenses[0])[0]
        wire([[-inner, front, self.eyes[0][2] + 0.003], [0, front - 0.003, self.eyes[0][2] + 0.006], [inner, front, self.eyes[0][2] + 0.003]], False)
        v = np.array(v)
        obs = [piece("lunettes", v, faces, np.repeat(self.w[None], len(v), 0), frame)]
        if glass:
            q = np.concatenate(lenses)
            obs.append(piece("verres", q, [list(range(18)), list(range(18, 36))], np.repeat(self.w[None], 36, 0), glass))
        return obs

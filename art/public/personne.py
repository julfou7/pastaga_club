"""One person, from a recipe (see gens.py) to a set of objects dressed in the resting pose."""
from atelier import *

SMILE = "expression/units/caucasian/"


def build(p):
    v0 = corps.body({**p, "traits": {**nature(p), **p.get("traits", {}), **smile(p.get("sourire", 0.5))}})
    v = corps.metres(v0)
    uvs = corps.base()[1]
    faces = [f for f in corps.base()[2]["body"] if not inside(uvs[[t for _, t in f]].mean(0))]
    skin = tinted("peau", "skin_" + p["peau"] + ("" if (p.get("cheveux") or p.get("crane")) and not p.get("couronne") else "_bare") + ".jpg", p.get("teint"), rough=0.6, gain=p.get("clair", 1.0))
    flesh = piece("corps", v[:13380], [[i for i, _ in f] for f in faces], corps.rig()[2][:13380], skin,
                  [np.array([t for _, t in f]) for f in faces], uvs)
    t, h = Tailor(v, flesh), Head(v, None)
    out = {"corps": flesh}

    def wear(name, mat, key=None):
        q, f, places, uv, w, _ = corps.worn(name, v0)
        ob = piece(key or name, corps.metres(q), f, w, mat, places, uv)
        out[key or name] = ob
        return ob

    wear("eyes_low-poly", tinted("yeux", "eyes_" + p.get("yeux", "brown") + ".png", rough=0.2), "yeux")
    hair = p.get("cheveux")
    grey = p.get("couleur", "#5a4632")
    wear("eyebrows_eyebrow" + p.get("sourcils", "001"), tinted("sourcils", "eyebrows_eyebrow" + p.get("sourcils", "001") + ".png", p.get("sourcil", grey), True, alpha=True), "sourcils")

    wear("eyelashes_eyelashes0" + ("1" if p["homme"] else "2"), tinted("sourcils", "eyelashes_eyelashes0" + ("1" if p["homme"] else "2") + ".png", "#241a16", True, alpha=True), "cils")

    # Clothes: the lower half first, so that the top falls over it.
    for key in ("bas", "jupe", "haut"):
        if key in p:
            spec = dict(p[key])
            extra = {k: spec.pop(k) for k in ("boutons", "plis", "bretelles") if k in spec}
            if spec.pop("poche", None):
                extra["poche"] = t.j["spine_03"][0][2] + 0.075 * t.size
            cloth = spec.pop("tissu")
            if cloth[0] == "maillot":
                a, b = t.j["upperarm_l"]
                cloth = (*cloth, t.j["spine_03"][0][2] + 0.035 * t.size, float(np.linalg.norm(b - a)) * spec.get("sleeve", 0.55))
            mat = fabric(key, cloth, **extra)
            ob = {"bas": t.pants, "jupe": t.skirt, "haut": t.top}[key](mat, **spec)
            out[key] = ob
    if p.get("col"):
        out["col"] = collar(t, out["haut"], fabric("col", p["col"]))
    if p.get("chaussures"):
        name, tint = p["chaussures"]
        shoes = wear("shoes_" + name, tinted("chaussures", "outfit_" + name + ".jpg", tint, True, depth=0.55), "chaussures")
        if not p.get("chaussettes"):
            no_socks(shoes)

    if hair:
        meta = corps.pack("proxies/hair_" + hair + ".pack")[0]
        file = meta["material"]["diffuse"]
        ob = wear("hair_" + hair, tinted("cheveux", file, grey, True, rough=0.7, alpha=file.endswith("png"), gain=p.get("eclat", 1.0)), "cheveux")
        q = points(ob)
        gone = np.zeros(len(q), bool)
        if p.get("chapeau"):
            gone = q[:, 2] > h.brow + 0.012
        elif p.get("couronne"):  # bald on top: only the sides and the back are left
            back = smooth(h.centre[1] - 0.03, h.centre[1] + 0.09, q[:, 1])
            gone = q[:, 2] > h.brow + 0.004 + 0.035 * back
            gone |= (q[:, 1] < h.centre[1] - 0.035)
        if gone.any():
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bm.verts.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in np.flatnonzero(gone)], context="VERTS")
            bm.to_mesh(ob.data)
            bm.free()
    if p.get("barbe") or p.get("moustache"):
        for name, ob in beard(p, v, v0, flesh).items():
            out[name] = ob
    if p.get("chapeau"):
        kind, *cols = p["chapeau"]
        mats = [straw(c) if kind in ("paille", "capeline") and i == 0 else fabric("chapeau", c) for i, c in enumerate(cols)]
        for i, ob in enumerate(h.hat(kind, *mats)):
            out["chapeau%d" % i] = ob
    if p.get("lunettes"):
        frame, dark = p["lunettes"]
        for i, ob in enumerate(h.glasses(plain("monture", frame, 0.35), plain("verres", dark, 0.1) if dark else None)):
            out["lunettes%d" % i] = ob
    if "bas" in out and "haut" in out:
        conceal(out["bas"], [out["haut"]], 2)
    conceal(flesh, [out[k] for k in ("bas", "jupe", "haut", "chaussures") if k in out], 2, t.j)
    conceal(flesh, [ob for k, ob in out.items() if k.startswith("chapeau")], 2)
    return out, v


def inside(uv):
    """Inside of the mouth and behind the eyes: never seen, but large on the picture."""
    x, y = uv
    return (x > 0.745 and y < 0.145) or (x < 0.15 and 0.53 < y < 0.65)


def nature(p):
    """What makes a face nobody else's: its two halves differ, its nose, mouth and chin are its own, age marks it."""
    rng = np.random.default_rng(sum(ord(c) * 31 ** i for i, c in enumerate(p["nom"])) % 2 ** 32)
    out = {}
    for part, n in (("brown", 2), ("cheek", 2), ("eye", 8), ("jaw", 3), ("mouth", 2), ("nose", 4), ("temple", 2), ("ear", 4)):
        out[f"asym/asym-{part}-{rng.integers(1, n + 1)}-{rng.choice(['l', 'r'])}"] = rng.uniform(0.25, 0.6)
    pairs = ("nose/nose-scale-vert", "nose/nose-width2", "nose/nose-point-width", "mouth/mouth-scale-horiz", "mouth/mouth-lowerlip-volume", "mouth/mouth-upperlip-volume",
             "chin/chin-height", "chin/chin-prominent", "forehead/forehead-scale-vert", "eyes/@eye-scale", "cheek/@cheek-bones")
    for pair in pairs:
        k = rng.normal(0, 0.28)
        out[pair + ("-incr" if k > 0 else "-decr")] = min(abs(k), 0.6)
    old = np.clip((p["age"] - 40) / 35, 0, 1)
    out.update({"eyes/@eye-bag-incr": 0.6 * old, "mouth/mouth-laugh-lines-in": 0.5 * old})
    return out


def smile(k):
    return {SMILE + "mouth-corner-puller": 1.1 * k, SMILE + "mouth-elevation": 0.3 * k, SMILE + "eye-left-slit": 0.1 + 0.25 * k,
            SMILE + "eye-right-slit": 0.1 + 0.25 * k, SMILE + "eyebrows-left-inner-up": 0.7, SMILE + "eyebrows-right-inner-up": 0.7,
            SMILE + "eyebrows-left-up": 0.35, SMILE + "eyebrows-right-up": 0.35}


def no_socks(ob):
    """MakeHuman's shoes come with socks: they have their own corner of the picture."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    uv = bm.loops.layers.uv.active
    gone = [f for f in bm.faces if all(l[uv].uv.x > 0.82 and l[uv].uv.y > 0.7 for l in f.loops)]
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    bm.to_mesh(ob.data)
    bm.free()


def straw(color):
    m = Mat("paille")
    at = m.node("Attribute", attribute_name="rest").outputs["Vector"]
    z = m.node("SeparateXYZ", {"Vector": at}).outputs[2]
    rows = m.math("SINE", m.math("MULTIPLY", z, 900))
    col = m.mix(1.0, color, m.ramp(m.math("ADD", m.math("MULTIPLY", rows, 0.25), m.noise(260, 3, co=at)), (0.2, 0.68), (0.85, 1.06)), "MULTIPLY")
    return m.finish(col, 0.85)


def conceal(flesh, clothes, margin=3, joints=None):
    """Removes the skin nobody can see, so that it never shows through the clothes."""
    dg = bpy.context.evaluated_depsgraph_get()
    trees = []
    for ob in clothes:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        trees.append(BVHTree.FromBMesh(bm))
        bm.free()
    flesh.modifiers.clear()
    v, n = points(flesh), normals(flesh)
    hidden = np.array([any(t.ray_cast(Vector(a - b * 0.012), Vector(b), 0.09)[0] for t in trees) for a, b in zip(v, n)])
    # The arms stay whole: one that goes up must not show an empty sleeve.
    arms = weights(flesh)[:, [index("upperarm_l"), index("upperarm_r")]].sum(1) > 0.35
    if joints:  # except close to the shoulder: under the armpit, the skin would cross the cloth
        for side in "lr":
            a, b = (np.array(q) for q in joints["upperarm_" + side])
            arms &= ~((v[:, 0] * a[0] > 0) & ((v - a) @ (b - a) / ((b - a) @ (b - a)) < 0.3))
    bm = bmesh.new()
    bm.from_mesh(flesh.data)
    bm.verts.ensure_lookup_table()
    for q in bm.verts:  # what is kept under an edge goes a little deeper: once simpler, the cloth could let it through
        if hidden[q.index]:
            q.co -= Vector(n[q.index]) * (0.011 if arms[q.index] else 0.006)
    hidden &= ~arms
    for _ in range(margin):
        hidden = np.array([hidden[q.index] and all(hidden[e.other_vert(q).index] for e in q.link_edges) for q in bm.verts])
    bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in np.flatnonzero(hidden)], context="VERTS")
    bm.to_mesh(flesh.data)
    bm.free()


def collar(t, top, mat):
    """A turned-down collar, on the edge of the neck of the top."""
    bm = bmesh.new()
    bm.from_mesh(top.data)
    edge = [e for e in bm.edges if e.is_boundary and min(q.co.z for q in e.verts) > t.j["neck_01"][0][2] - 0.07 * t.size]
    around = {}
    for e in edge:
        for a, b in (e.verts, reversed(e.verts)):
            around.setdefault(a, []).append(b)
    start = min(around, key=lambda q: q.co.y)
    ring, last = [start], None
    while True:
        nxt = [q for q in around[ring[-1]] if q is not last and q not in ring[1:]]
        if not nxt or nxt[0] is start:
            break
        last = ring[-1]
        ring.append(nxt[0])
    r = np.array([q.co[:] for q in ring])
    bm.free()
    n = 48
    at = np.linspace(0, len(r), n, endpoint=False)
    r = np.array([np.interp(at, np.arange(len(r) + 1), np.r_[r[:, k], r[0, k]]) for k in range(3)]).T
    c = r.mean(0)
    out = (r - c) * [1, 1, 0]
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    a = np.arange(n) / n
    front = np.exp(-(np.minimum(a, 1 - a) / 0.09) ** 2)[:, None]
    s = t.size
    rows = [r + out * 0.001, r - out * 0.003 * s + np.array([0, 0, 0.014]) * s * (1 - 0.75 * front), r + out * 0.004 * s + np.array([0, 0, 0.018]) * s * (1 - 0.75 * front),
            r + out * 0.015 * s + np.array([0, 0, 0.004]) * s, r + out * (0.023 + 0.012 * front) * s - np.array([0, 0, 0.012]) * s - np.array([0, 0, 0.03]) * s * front]
    v = np.concatenate(rows)
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(4) for i in range(n) if not (i == n - 1 or i == 0) or k == 0]
    return piece("col", v, faces, t.nearest(v, False), mat)


def beard(p, v, v0, flesh):
    """Hair on the face: a shell over the skin, uneven like real tufts."""
    w = corps.rig()[2][:13380][:, index("head")]
    lip = np.linalg.norm(corps.target("mouth/mouth-philtrum-volume-incr")[:13380], axis=1)
    mouth = np.maximum(*[np.linalg.norm(corps.target("mouth/mouth-" + k)[:13380], axis=1) for k in ("lowerlip-volume-incr", "upperlip-volume-incr")])
    q = v[:13380]
    corner = q[np.argmax(np.linalg.norm(corps.target("mouth/mouth-angles-up")[:13380], axis=1) * (q[:, 0] > 0))]
    middle = q[np.argmax(lip)]
    eye = v[14598:14670].mean(0)
    out = {}
    n = np.empty(len(flesh.data.vertices) * 3, np.float32)
    flesh.data.vertex_normals.foreach_get("vector", n)
    n = n.reshape(-1, 3)
    rng = np.random.default_rng(p.get("graine", 1))

    def shell(name, level, thick, color):
        ok = level > 0.05
        fs = [[i for i, _ in f] for f in corps.base()[2]["body"]]
        fs = [f for f in fs if all(ok[i] for i in f)]
        ids = np.unique(np.concatenate(fs))
        back = np.full(13380, -1)
        back[ids] = np.arange(len(ids))
        m = Mat(name)
        at = m.node("Attribute", attribute_name="rest").outputs["Vector"]
        strands = m.noise(1.0, 3, co=m.scaled((520, 520, 90), at))
        mat = m.finish(m.mix(1.0, color, m.ramp(strands, (0.3, 0.5), (0.7, 1.15)), "MULTIPLY"), 0.9,
                       # Thinner and thinner on the edges, hair by hair.
                       Alpha=m.math("ADD", m.math("MULTIPLY", m.node("Attribute", attribute_name="poil").outputs["Fac"], 2.4), m.math("MULTIPLY", m.math("SUBTRACT", strands, 0.72), 2.2)))
        ob = piece(name, q[ids] + n[ids] * 0.0005, [[back[i] for i in f] for f in fs], corps.rig()[2][ids], mat)
        g = ob.vertex_groups.new(name="thick")
        for i, k in enumerate(np.clip(level[ids], 0, 1)):
            g.add([i], float(k), "REPLACE")
        s = ob.modifiers.new("fine", "SUBSURF")
        s.levels = 2
        apply(ob)
        c, nn = points(ob), normals(ob)
        gi = ob.vertex_groups["thick"].index
        k = np.array([next((e.weight for e in a.groups if e.group == gi), 0) for a in ob.data.vertices])
        c += nn * (thick * smooth(0, 0.8, k) * (0.8 + 0.4 * rng.random(len(k))) + 0.0006)[:, None]
        c[:, 2] -= thick * 0.7 * smooth(0.2, 1, k)
        move(ob, c)
        rest(ob)
        ob.vertex_groups.remove(ob.vertex_groups["thick"])
        ob.data.attributes.new("poil", "FLOAT", "POINT").data.foreach_set("value", k.astype(np.float32))
        return ob

    front = q[:, 1] < eye[1] + 0.075
    if p.get("moustache"):
        x = np.abs(q[:, 0]) / (corner[0] * 1.35)
        z = q[:, 2] - (middle[2] - 0.003 - 0.012 * x ** 2)
        level = (1 - smooth(0.75, 1.1, x)) * (1 - smooth(0.004, 0.0095, np.abs(z))) * (q[:, 1] < corner[1] + 0.02) * (mouth < mouth.max() * 0.5)
        out["moustache"] = shell("moustache", level, 0.007, p["moustache"])
    if p.get("barbe"):
        thick, color = p["barbe"]
        up = corner[2] + 0.012 + 0.55 * np.clip(np.abs(q[:, 0]) - corner[0], 0, None)
        chin = q[(np.abs(q[:, 0]) < 0.01) & (q[:, 1] < corner[1] + 0.012) & (q[:, 2] < corner[2])][:, 2].min() - 0.0
        jaw = corner[2] - 0.055
        level = (1 - smooth(up - 0.008, up + 0.004, q[:, 2])) * smooth(jaw - 0.035, jaw - 0.012, q[:, 2]) * (1 - smooth(eye[1] + 0.05, eye[1] + 0.075, q[:, 1])) * (w > 0.5)
        level *= 1 - smooth(0.12, 0.3, mouth / mouth.max())
        out["barbe"] = shell("barbe", level, thick, color)
    return out

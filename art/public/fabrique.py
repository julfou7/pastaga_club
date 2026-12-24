"""Makes one person for the game: python fabrique.py out rene josette...
Few triangles, one picture with the colours, the soft shade of the folds and what is cut out, and the attitude."""
import json, time
from personne import *
import objets, pose
from gens import GENS

SIZE = 1024
# Triangles kept near the camera, and share of the picture for one square centimetre.
SHARE = {"corps": (2300, 1.0), "haut": (1000, 0.75), "bas": (750, 0.6), "jupe": (700, 0.7), "cheveux": (1100, 0.8), "chaussures": (480, 0.7), "barbe": (420, 1.2), "moustache": (160, 1.4),
         "yeux": (172, 2.0), "sourcils": (120, 1.3), "col": (200, 0.9), "tubes": (200, 0.3), "toile": (60, 0.4), "canne": (120, 0.5), "boule": (160, 0.8)}

ATTITUDES = {
    "assis1": dict(bras=("cuisse", "cuisse"), assis=0.45, penche=0.16, tete=(0.05, 0.02, 0)),
    "assis2": dict(bras=("croise", "croise_dessus"), assis=0.45, penche=0.02, tete=(-0.08, 0, 0.03)),
    "assis3": dict(bras=("cuisse", "ventre"), assis=0.45, penche=0.08, tete=(0.1, 0, -0.04)),
    "applaudit1": dict(bras=(("applaudit", {"ecart": 0.012}),) * 2, hanche=0.3, tete=(0, 0, 0)),
    "applaudit2": dict(bras=(("applaudit", {"ecart": 0.11}),) * 2, hanche=0.3, tete=(0, 0, 0)),
}


def pick(obs):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def triangles(ob):
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def lighter(ob, most):
    n = triangles(ob)
    if n > most:
        before = pattern(ob)
        m = ob.modifiers.new("less", "DECIMATE")
        m.ratio = most / n
        apply(ob)
        if before:
            fabric_place(ob, *before)
    ob.data.shade_smooth()


def pattern(ob):
    """Where each point was cut in the fabric: DECIMATE keeps it badly, and stripes would swim."""
    if "rest" not in ob.data.attributes or "place" in ob.data.uv_layers:
        return None
    ob.data.calc_loop_triangles()
    q = np.empty(len(ob.data.vertices) * 3, np.float32)
    ob.data.attributes["rest"].data.foreach_get("vector", q)
    t = np.empty(len(ob.data.loop_triangles) * 3, np.int32)
    ob.data.loop_triangles.foreach_get("vertices", t)
    p, t = points(ob), t.reshape(-1, 3)
    return p, q.reshape(-1, 3), t, BVHTree.FromPolygons(p.tolist(), t.tolist())


def fabric_place(ob, p, q, t, tree):
    out = np.empty((len(ob.data.vertices), 3), np.float32)
    middle = {}  # the sleeves have their own place: never mix the two sides of a seam
    for f in ob.data.polygons:
        for v in f.vertices:
            middle.setdefault(v, []).append(f.center)
    for i, v in enumerate(points(ob)):
        c = sum(middle.get(i, [Vector(v)]), Vector()) / len(middle.get(i, [0]))
        at, _, k, _ = tree.find_nearest(Vector(v).lerp(c, 0.15))
        a, b, d = p[t[k]]
        n = np.cross(b - a, d - a)
        s = n @ n + 1e-20
        at = np.array(at)
        u, w = np.cross(b - at, d - at) @ n / s, np.cross(d - at, a - at) @ n / s
        out[i] = u * q[t[k][0]] + w * q[t[k][1]] + (1 - u - w) * q[t[k][2]]
    ob.data.attributes["rest"].data.foreach_set("vector", out.ravel())


def unwrap(ob, k):
    pick([ob])
    me = ob.data
    fresh = not me.uv_layers
    if fresh:
        me.uv_layers.new(name="UVMap")
    me.uv_layers.new(name="place")
    me.uv_layers.active = me.uv_layers["place"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    if fresh:
        bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    me = ob.data
    layer = me.uv_layers["place"]
    uv = np.empty(len(me.loops) * 2, np.float32)
    layer.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    me.calc_loop_triangles()
    t = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", t)
    t = t.reshape(-1, 3)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", vi)
    q = points(ob)[vi]
    solid = np.linalg.norm(np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]), axis=1).sum()
    e, f = uv[t[:, 1]] - uv[t[:, 0]], uv[t[:, 2]] - uv[t[:, 0]]
    flat = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum()
    uv = uv * k * math.sqrt(solid / max(flat, 1e-12))
    if ob.name.startswith("corps"):  # the face deserves more than the legs
        head = weights(ob)[vi][:, index("head")] > 0.5
        me2 = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get("loop_total", me2)
        start = np.r_[0, np.cumsum(me2)[:-1]]
        face = np.repeat(np.maximum.reduceat(head, start), me2)
        uv[face] *= 1.7
    layer.data.foreach_set("uv", uv.ravel())


def join(obs):
    pick(obs)
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.data.uv_layers.active = ob.data.uv_layers["place"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=0.004, margin_method="FRACTION", rotate=True, scale=True, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def bake(ob, kind, size, samples, **more):
    im = bpy.data.images.new(kind, size, size, float_buffer=True, alpha=True)
    im.generated_color = (0, 0, 0, 0)
    for s in ob.material_slots:
        t = s.material.node_tree
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = im
        t.nodes.active = n
    pick([ob])
    bpy.context.scene.cycles.samples = samples
    bpy.ops.object.bake(type=kind, margin=6, use_clear=False, **more)
    a = np.empty(size * size * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(size, size, 4)


def shine(ob, key):
    """Every material sends out its bare colour, or how solid it is."""
    for m in {s.material for s in ob.material_slots}:
        t = m.node_tree
        b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
        e = t.nodes.get("shine") or t.nodes.new("ShaderNodeEmission")
        e.name = "shine"
        s = b.inputs[key]
        for l in list(e.inputs[0].links):
            t.links.remove(l)
        if s.links:
            t.links.new(s.links[0].from_socket, e.inputs[0])
        else:
            e.inputs[0].default_value = s.default_value if key == "Base Color" else (s.default_value,) * 3 + (1,)
        t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])


def shaded(ob):
    for m in {s.material for s in ob.material_slots}:
        t = m.node_tree
        t.links.new(next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED").outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])


def dome(sc):
    """The light of the open air, without sun: bright above, sand below."""
    w = bpy.data.worlds.new("ciel")
    sc.world = w
    t = w.node_tree
    if not t:
        w.use_nodes = True
        t = w.node_tree
    N, L = t.nodes, t.links
    g, s, r = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeMapRange")
    L.new(g.outputs["Generated"], s.inputs[0])
    L.new(s.outputs[2], r.inputs[0])
    r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = -0.6, 0.9, 0.5, 1.5
    b = next(n for n in N if n.type == "BACKGROUND")
    L.new(r.outputs[0], b.inputs[1])
    b.inputs[0].default_value = (1, 1, 1, 1)


def mesh_of(ob):
    me = ob.data
    me.calc_loop_triangles()
    nl = len(me.loops)
    vi, uv = np.empty(nl, np.int32), np.empty(nl * 2, np.float32)
    me.loops.foreach_get("vertex_index", vi)
    me.uv_layers["place"].data.foreach_get("uv", uv)
    t = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", t)
    # What each point belongs to: 1 for the top, 2 for the lower half, whose colours change in the game.
    names = [s.material.name.split(".")[0] for s in ob.material_slots]
    mi, count = np.empty(len(me.polygons), np.int32), np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    me.polygons.foreach_get("loop_total", count)
    kind = np.repeat(np.array([{"haut": 1, "col": 1, "bas": 2, "jupe": 2}.get(n, 0) for n in names])[mi], count)
    key = np.c_[vi, np.round(uv.reshape(-1, 2) * 16383).astype(np.int64), kind]
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    w = weights(ob)
    still = w.sum(1) < 0.5
    w = np.c_[pose.fold(w), still]
    return dict(p=points(ob)[vi[first]], n=normals(ob)[vi[first]], uv=uv.reshape(-1, 2)[first], w=w[vi[first]], kind=kind[first], i=inv.ravel()[t])


def make(name, out):
    t0, p = time.time(), GENS[name]
    sc = reset()
    sc.render.engine = "CYCLES"
    sc.cycles.use_denoising = False
    sc.render.threads_mode, sc.render.threads = "FIXED", int(os.environ.get("FILS", "2"))
    obs, v = build(p)
    fingers = {}
    for side, how in zip("lr", p.get("main", ("souple", "souple"))):
        fingers.update(pose.curl(v, corps.rig()[2], side, how))
    thing = p.get("objet", ("",))
    if thing[0] not in ("", "canne"):
        obs.update(objets.held(*thing, v))
    trunk = np.concatenate([points(obs[k])[weights(obs[k])[:, ARMS].sum(1) < 0.3] for k in ("haut", "bas", "jupe") if k in obs])
    move(obs["corps"], pose.bend(points(obs["corps"]), weights(obs["corps"]), fingers))
    b = pose.Body(v, trunk)
    R, shift = b.solve(p["pose"])
    _, at = pose.follow(b, R, shift, np.zeros((1, 3)), np.zeros((1, len(pose.BONES))))
    # Standing objects are put where the attitude takes the person: they do not follow any bone.
    if p.get("assis"):
        obs.update(objets.standing("chaise", b, at))
    if thing[0] == "canne":
        obs.update(objets.standing("canne", b, at))
    parts = []
    for k, ob in obs.items():
        ob.modifiers.clear()
        most, share = SHARE.get(k, (260, 0.8))
        lighter(ob, most)
        unwrap(ob, share)
        parts.append(ob)
    print(name, {k: triangles(o) for k, o in obs.items()}, round(time.time() - t0), flush=True)
    ob = join(parts)
    dome(sc)
    light = bake(ob, "DIFFUSE", SIZE // 2, 24, pass_filter={"DIRECT", "INDIRECT"})[..., :3].mean(-1)
    shine(ob, "Base Color")
    color = bake(ob, "EMIT", SIZE, 2)
    shine(ob, "Alpha")
    solid = bake(ob, "EMIT", SIZE, 2)[..., 0]
    near = mesh_of(ob)
    save = {"color": color.astype(np.float16), "light": light.astype(np.float16), "alpha": solid.astype(np.float16)}
    for level, most in enumerate((None, 2100, 650)):
        if most:
            lighter(ob, most)
        m = mesh_of(ob)
        save.update({f"{k}{level}": a for k, a in m.items()})
    J = np.array([b.j[k][0] for k in pose.BONES])
    save.update(joints=J, floor=b.floor)
    # The same person in the other attitudes: they serve in the stand, and to react to a shot.
    seen = {"soi": p["pose"], **ATTITUDES}
    for k, a in seen.items():
        if p.get("assis") and k != "soi":
            continue
        R, shift = b.solve(a)
        save["turns_" + k], save["shift_" + k] = np.array([R[k] for k in pose.BONES]), shift
    np.savez(f"{out}/{name}.npz", **save)
    print(name, "ok", [len(save[f"i{l}"]) // 3 for l in range(3)], round(time.time() - t0), "s", flush=True)


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:]:
        make(n, sys.argv[1])

"""Makes one person for the game: python fabrique.py out rene josette... rene@marseille: the same person in the clothes of Marseille.
Few triangles, one picture with the colours, the soft shade of the folds and what is cut out, and the attitude."""
import json, time
from personne import *
import maillot, objets, pose
from gens import recipe

os.environ["MAILLOT"] = maillot.make()

SIZE = 1024
# Triangles of the whole person at the two lighter levels.
LIGHT = (4000, 2000)
HANDS = [i for i, n in enumerate(corps.rig()[0]) if n.startswith(("hand",) + pose.FINGERS)]
# Triangles kept near the camera, and share of the picture for one square centimetre.
SHARE = {"corps": (4000, 1.0), "haut": (1150, 0.95), "bas": (750, 0.6), "jupe": (700, 0.7), "cheveux": (1500, 0.8), "chaussures": (600, 0.7), "barbe": (800, 1.2), "moustache": (420, 1.6),
         "yeux": (172, 2.0), "lunettes0": (520, 0.8), "chapeau0": (440, 0.8), "col": (200, 0.9), "tubes": (200, 0.3), "toile": (60, 0.4), "canne": (120, 0.5), "boule": (160, 0.8)}

ATTITUDES = {
    "assis1": dict(bras=("cuisse", "cuisse"), assis=0.45, penche=0.16, tete=(0.05, 0.02, 0)),
    "assis2": dict(bras=("croise", "croise_dessus"), assis=0.45, penche=0.02, tete=(-0.08, 0, 0.03)),
    "assis3": dict(bras=("cuisse", "ventre"), assis=0.45, penche=0.08, tete=(0.1, 0, -0.04)),
    "bravo": dict(bras=("bravo", "bravo"), tete=(0, 0, 0)),
    "tempe": dict(bras=("tempe", "tempe"), tete=(0, 0, 0)),
    "boit": dict(bras=("boit", "boit"), tete=(0, 0, 0)),
    "applaudit1": dict(bras=(("applaudit", {"ecart": 0.0}),) * 2, hanche=0.3, tete=(0, 0, 0)),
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
    if ob.name.startswith("haut"):  # its seams only matter to the full model, which gives the colours
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(ob.data)
        bm.free()
    n = triangles(ob)
    if n > most:
        m = ob.modifiers.new("less", "DECIMATE")
        m.ratio = most / n
        if ob.name.startswith("corps"):  # the face goes last, and the fingers: without them, a hand that claps is a paddle
            g = ob.vertex_groups.new(name="less")
            w = weights(ob)
            head, hand, arm = w[:, index("head")] > 0.5, w[:, HANDS].sum(1) > 0.5, w[:, ARMS].sum(1) > 0.5
            v = points(ob)
            face = head & (v[:, 1] < np.median(v[head, 1])) if head.any() else head
            for i, k in enumerate(np.where(face, 0.12, np.where(hand, 0.3, np.where(arm, 0.55, 1.0)))):
                g.add([i], float(k), "REPLACE")
            m.vertex_group, m.vertex_group_factor = "less", 1.0
        apply(ob)
        if "less" in ob.vertex_groups:
            ob.vertex_groups.remove(ob.vertex_groups["less"])
    ob.data.shade_smooth()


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
        uv[face] *= 2.1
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


# Parts painted from their full model: folds, seams and stripes stay sharp on few triangles. The others are too thin.
FINE = ("corps", "haut", "bas", "jupe", "col", "barbe", "moustache", "chapeau", "casquette", "beret", "chaussures", "toile")


def twin(ob):
    """The full model of a part, kept beside its light one."""
    o = link(ob.copy())
    o.data = ob.data.copy()
    o.modifiers.clear()
    return o


def bake(ob, full, owners, kind, size, samples, **more):
    """One picture for the whole person. `full`: the full models, `owners`: the materials of each part."""
    im = bpy.data.images.new(kind, size, size, float_buffer=True, alpha=True)
    im.generated_color = (0, 0, 0, 0)
    none = bpy.data.images.new("none", 4, 4)
    bpy.context.scene.cycles.samples = samples
    fine = [k for k in full if k.startswith(FINE)]
    for part in [None, *fine]:
        mine = owners[part] if part else {m for k in full if k not in fine for m in owners[k]}
        for m in {s.material for s in ob.material_slots}:
            t = m.node_tree
            n = t.nodes.get("target") or t.nodes.new("ShaderNodeTexImage")
            n.name, n.image = "target", im if m.name in mine else none
            t.nodes.active = n
        for o in full.values():
            o.hide_render = part is None
        pick([ob] + ([full[part]] if part else []))
        bpy.context.view_layer.objects.active = ob
        far = dict(use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.04) if part else {}
        bpy.ops.object.bake(type=kind, margin=0, use_clear=False, **far, **more)
    a = np.empty(size * size * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(size, size, 4)


def printed(ob, over, owners, color):
    """Eyebrows and eyelashes, printed on the skin: as cut-out strips they would crumble into dots."""
    none = bpy.data.images.new("none", 4, 4)
    for o in over:
        got = []
        for key in ("Base Color", "Alpha"):
            shine(o, key)
            im = bpy.data.images.new("print", SIZE, SIZE, float_buffer=True, alpha=True)
            im.generated_color = (0, 0, 0, 0)
            for m in {s.material for s in ob.material_slots}:
                m.node_tree.nodes["target"].image = im if m.name in owners["corps"] else none
            pick([ob, o])
            bpy.context.scene.cycles.samples = 12
            bpy.ops.object.bake(type="EMIT", margin=0, use_clear=False, use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.02)
            a = np.empty(SIZE * SIZE * 4, np.float32)
            im.pixels.foreach_get(a)
            got.append(a.reshape(SIZE, SIZE, 4))
        k = np.clip(got[1][..., :1] * 1.25, 0, 1) * (got[1][..., 3:] > 0)
        color[..., :3] = color[..., :3] * (1 - k) + got[0][..., :3] * k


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
    # What each point belongs to: 1 for the top, 2 for the lower half, whose colours change in the game, 3 for the skin, 4 for the hair, 5 for the eyes.
    names = [s.material.name.split(".")[0] for s in ob.material_slots]
    mi, count = np.empty(len(me.polygons), np.int32), np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    me.polygons.foreach_get("loop_total", count)
    kind = np.repeat(np.array([{"haut": 1, "col": 1, "bas": 2, "jupe": 2, "peau": 3, "cheveux": 4, "yeux": 5}.get(n, 0) for n in names])[mi], count)
    key = np.c_[vi, np.round(uv.reshape(-1, 2) * 16383).astype(np.int64), kind]
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    w = weights(ob)
    still = w.sum(1) < 0.5
    w = np.c_[pose.fold(w), still]
    return dict(p=points(ob)[vi[first]], n=normals(ob)[vi[first]], uv=uv.reshape(-1, 2)[first], w=w[vi[first]], kind=kind[first], i=inv.ravel()[t])


def make(name, out):
    t0, p = time.time(), {**recipe(name), "nom": name.split("@")[0]}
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
    b.holds = thing[1] if len(thing) > 1 and thing[0] != "canne" else ""
    R, shift = b.solve(p["pose"])
    _, at = pose.follow(b, R, shift, np.zeros((1, 3)), np.zeros((1, len(pose.BONES))))
    # Standing objects are put where the attitude takes the person: they do not follow any bone.
    if p.get("assis"):
        obs.update(objets.standing("chaise", b, at))
    if thing[0] == "canne":
        obs.update(objets.standing("canne", b, at))
    over = [obs.pop(k) for k in ("sourcils", "cils")]
    for o in over:
        o.hide_render = True
    parts, full, owners = [], {}, {}
    for k, ob in obs.items():
        ob.modifiers.clear()
        full[k], owners[k] = twin(ob), {s.material.name for s in ob.material_slots}
        most, share = SHARE.get(k, (260, 0.8))
        lighter(ob, most)
        unwrap(ob, share)
        parts.append(ob)
    print(name, {k: triangles(o) for k, o in obs.items()}, round(time.time() - t0), flush=True)
    ob = join(parts)
    dome(sc)
    light = bake(ob, full, owners, "DIFFUSE", SIZE // 2, 20, pass_filter={"DIRECT", "INDIRECT"})[..., :3].mean(-1)
    relief = bake(ob, full, owners, "NORMAL", SIZE, 1, normal_space="OBJECT")
    shine(ob, "Base Color")
    color = bake(ob, full, owners, "EMIT", SIZE, 8)
    for o in over:
        o.hide_render = False
    printed(ob, over, owners, color)
    for o in over:
        o.hide_render = True
    shine(ob, "Alpha")
    solid = bake(ob, full, owners, "EMIT", SIZE, 6)[..., 0]
    near = mesh_of(ob)
    save = {"color": color.astype(np.float16), "light": light.astype(np.float16), "alpha": solid.astype(np.float16), "relief": relief.astype(np.float16)}
    for o in (*full.values(), *over):
        bpy.data.objects.remove(o)
    for level, most in enumerate((None, *LIGHT)):
        if most:
            lighter(ob, most)
        m = mesh_of(ob)
        save.update({f"{k}{level}": a for k, a in m.items()})
    J = np.array([b.j[k][0] for k in pose.BONES])
    save.update(joints=J, floor=b.floor)
    save.update(attitudes(p, b))
    np.savez(f"{out}/{name}.npz", **save)
    print(name, "ok", [len(save[f"i{l}"]) // 3 for l in range(3)], round(time.time() - t0), "s", flush=True)


def attitudes(p, b):
    """The same person in the other attitudes: they serve in the stand, and to react to a shot."""
    save = {}
    seen = {"soi": p["pose"], **ATTITUDES}
    for k, a in seen.items():
        if p.get("assis"):  # already on a chair: only the gestures of the arms change
            if k.startswith("assis"):
                continue
            a = {**p["pose"], "bras": a["bras"]}
        R, shift = b.solve(a)
        save["turns_" + k], save["shift_" + k] = np.array([R[k] for k in pose.BONES]), shift
    return save


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:]:
        make(n, sys.argv[1])

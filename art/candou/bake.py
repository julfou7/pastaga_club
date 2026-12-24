"""Turns the park modelled in candou.py into files for the game: meshes with their light painted on, the shade of the
ground, sprays of leaves, beds of flowers, and the wood all around."""
import os; exec(open(os.path.join(os.getcwd(), "candou.py")).read())
import json, pickle
OUT = "out/"; os.makedirs(OUT, exist_ok=True)
what = sys.argv[1:]
sc.cycles.use_denoising = True
def log(*a): print("BAKE", round(time.time() - T0), *a, flush=True)
T0 = time.time(); dg = lambda: bpy.context.evaluated_depsgraph_get()
def real(ob):
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg())); me.transform(ob.matrix_world); return me
def solo(me, name="b"):
    o = link(bpy.data.objects.new(name, me)); return o
def pick(obs):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
def unwrap(o, weight):
    pick([o]); 
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0]) if o.data.uv_layers[0].name != "UVMap" or not o.get("cloth") else None
    o.data.uv_layers.new(name="light"); o.data.uv_layers.active = o.data.uv_layers["light"]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=.5, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    me = o.data; n = len(me.polygons); a3 = np.empty(n); me.polygons.foreach_get("area", a3)
    uv = np.empty(len(me.loops) * 2, np.float32); l = me.uv_layers["light"]; l.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t); t = t.reshape(-1, 3)
    e, f = uv[t[:, 1]] - uv[t[:, 0]], uv[t[:, 2]] - uv[t[:, 0]]; a2 = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / 2
    uv *= .01 * weight * math.sqrt(a3.sum() / max(a2, 1e-9)); l.data.foreach_set("uv", uv.ravel())
def merge(obs, margin):
    pick(obs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    o.data.uv_layers.active = o.data.uv_layers["light"]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=margin, margin_method="FRACTION", rotate=True, scale=True, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT"); return o
def weigh(o, w_):
    at = o.data.attributes.new("weight", "FLOAT", "FACE"); at.data.foreach_set("value", np.full(len(o.data.polygons), w_, np.float32))
    if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
def gather(obs, margin):
    """All the objects in one, unwrapped in one go. Each keeps its share of the picture."""
    pick(obs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; me = o.data
    me.uv_layers.new(name="light"); me.uv_layers.active = me.uv_layers["light"]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT"); me = o.data
    w_ = np.empty(len(me.polygons), np.float32); me.attributes["weight"].data.foreach_get("value", w_); n = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_total", n)
    l = me.uv_layers["light"]; uv = np.empty(len(me.loops) * 2, np.float32); l.data.foreach_get("uv", uv); l.data.foreach_set("uv", (uv.reshape(-1, 2) * np.repeat(w_, n)[:, None]).ravel())
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=margin, margin_method="FRACTION", rotate=True, scale=True, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT"); return o
def paint(o, name, size, light, samples):
    def shot(kind, px, spp, **k):
        im = bpy.data.images.new(kind + name, px, px, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
        for m in {s.material for s in o.material_slots}:
            n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n
        pick([o]); sc.cycles.samples = spp; bpy.ops.object.bake(type=kind, margin=max(2, px // 256), use_clear=False, **k)
        a = np.empty(px * px * 4, np.float32); im.pixels.foreach_get(a); log(name, kind, px); return a.reshape(px, px, 4)
    np.save(OUT + name + "-albedo.npy", shot("DIFFUSE", size, 4, pass_filter={"COLOR"})[..., :3].astype(np.float16))
    np.save(OUT + name + "-light.npy", shot("DIFFUSE", light, samples, pass_filter={"DIRECT", "INDIRECT"})[..., :3].astype(np.float16))
def export(o, name):
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", vi); uv = np.empty(nl * 2, np.float32); me.uv_layers["light"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t)
    key = np.c_[vi, np.round(uv * 65535).astype(np.int64)]; u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    np.savez(OUT + name + ".npz", p=co[vi[first]], uv=uv[first], i=inv[t]); log(name, "vertices", len(first), "triangles", len(t) // 3)
if "trunks" in what:
    obs = []
    for n, (i, x, y, z, k, turn) in enumerate(PLACED):
        src = next(o for o in kinds[i].objects if "wood" in o.name)
        c = bpy.data.objects.new("trunk", src.data); link(c)
        for m in src.modifiers:
            q = c.modifiers.new(m.name, m.type)
            for p in ("mode", "voxel_size", "use_smooth_shade", "factor", "iterations", "texture", "strength", "mid_level"):
                if hasattr(m, p):
                    try: setattr(q, p, getattr(m, p))
                    except Exception: pass
        far = abs(x) > 9; d = c.modifiers.new("dec", "DECIMATE"); bpy.context.view_layer.update()
        nf = len(c.evaluated_get(dg()).data.polygons) * 2; d.ratio = min(1, (2600 if far else 6500) / nf); bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(c.evaluated_get(dg())); bpy.data.objects.remove(c)
        # The bark needs the place in the tree, not in the park.
        at = me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); at.data.foreach_set("vector", co)
        me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(k, 4)); o = solo(me); unwrap(o, .55 if far else 1); obs.append(o)
        cu = twigs("tw", [p[::2] + p[-1:] for p in TWIGS[n] if p[0][1] > .035], skin, None); cu.data.bevel_resolution = 0; bpy.context.view_layer.update(); me = real(cu); bpy.data.objects.remove(cu)
        if len(me.polygons):
            at = me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); at.data.foreach_set("vector", co); o = solo(me); unwrap(o, .3); obs.append(o)
    sk = skin.copy(); N = sk.node_tree; a = N.nodes.new("ShaderNodeAttribute"); a.attribute_name = "rest"
    for l in [l for l in N.links if l.from_node.type == "TEX_COORD"]: s_ = l.to_socket; N.links.new(a.outputs["Vector"], s_)
    for o in obs: o.data.materials.clear(); o.data.materials.append(sk)
    o = merge(obs, .0012); export(o, "trunks")
    for q in near.objects:
        if q.type == "EMPTY" or q.name.startswith("twigs"): q.hide_render = True
    paint(o, "trunks", 4096, 2048, 18); o.hide_render = True
# Metal has no colour of its own, only reflections: painted as grey.
next(n for n in metal.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Metallic"].default_value = 0
for part in [w_ for w_ in ("built", "arcades") if w_ in what]:
    obs, src = [], []
    for c in (near, back): bpy.context.view_layer.layer_collection.children[c.name].exclude = True # quicker
    for ob in list(sc.collection.objects):
        if ob.type in ("MESH", "CURVE") and not ob.name.startswith(("sand", "lawn", "scatter", "grass", "fallen", "tiles", "ridge", "bed", "bloom", "under")) and ob.name.split(".")[0] not in ("trunk", "b"): src.append(ob)
    for ob in src:
        for m in ob.modifiers:
            if m.type == "BEVEL": m.segments = 1
        me = real(ob); ys = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", ys)
        if (ys[1::3].mean() > 16.3) != (part == "arcades"): continue
        c = me.materials[0].name.startswith("cloth") if me.materials else False
        if c: me.uv_layers[0].name = "UVMap"
        o = solo(me); o["cloth"] = c; b = ob.location; big = max(ob.dimensions)
        weigh(o, 1.5 if c else .3 if big < .02 or me.materials[0] == metal else .5 if (b.y < -8 or b.y > 24 or me.materials[0] in (dark, chair)) else 1); obs.append(o); ob.hide_render = True
    V, Fc = [], []; t0 = tiles.objects[0].data
    n4 = 5; prof = [(.105 * math.cos(math.pi * i / n4), .075 * math.sin(math.pi * i / n4)) for i in range(n4 + 1)]
    for P, R, s_ in TILES:
        for p, q in zip(P, R):
            if (p[1] > 16) != (part == "arcades"): continue
            M = Matrix.LocRotScale(Vector(p), __import__("mathutils").Euler(q), Vector((s_, s_, s_))); b = len(V)
            for y, k in ((0, 1), (.46, .82)): V += [M @ Vector((a * k, y, h * k)) for a, h in prof]
            V += [M @ Vector((a * .84, 0, h * .8)) for a, h in prof]
            for i in range(n4): Fc += [(b + i, b + i + n4 + 1, b + i + n4 + 2, b + i + 1), (b + i, b + i + 1, b + i + 2 * n4 + 3, b + i + 2 * n4 + 2)]
    m2 = tile.copy(); N = m2.node_tree; a = N.nodes.new("ShaderNodeAttribute"); a.attribute_name = "tone"
    for l in [l for l in N.links if l.from_node.type == "OBJECT_INFO"]: s_ = l.to_socket; N.links.new(a.outputs["Fac"], s_)
    o = mesh("rooftiles", V, Fc, m2, smooth=True); at = o.data.attributes.new("tone", "FLOAT", "POINT"); at.data.foreach_set("value", np.repeat(npr.random(len(V) // (3 * n4 + 3)), 3 * n4 + 3).astype(np.float32)); weigh(o, .8); obs.append(o)
    for ob in sc.collection.objects:
        if ob.name.startswith(("tiles", "ridge")): ob.hide_render = True
    o = gather(obs, .0008); log(part, "unwrapped")
    for c in (near, back): bpy.context.view_layer.layer_collection.children[c.name].exclude = False
    export(o, part); paint(o, part, 4096, 2048, 30)
def ortho(x, y, w, h, z=60):
    o = camera(x, y, z, 0, math.pi / 2, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", max(w, h), "AUTO"; o.rotation_euler = (0, 0, 0); o.data.clip_end = 200
def flatlit(on):
    for ob in bpy.data.objects:
        if ob.type != "LIGHT": ob.visible_camera = ob.name.startswith(("sand", "lawn"))
if "ground" in what:
    # Mean colours only: the grain comes from small textures repeated by the game.
    for ob in sc.collection.objects:
        if ob.name.startswith(("grass", "fallen", "line", "bed", "bloom")): ob.hide_render = True
    for m, c in ((sand, "#d2a983"), (soil, "#5c842a")):
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); s_ = b.inputs["Base Color"]
        for l in list(s_.links) + list(b.inputs["Normal"].links): nt.links.remove(l)
        s_.default_value = hexa(c); b.inputs["Specular IOR Level"].default_value = 0
    flatlit(True); ortho(0, 6, 40, 40); render(OUT + "ground.png", 2048, 2048, 14); log("ground")
if "wood" in what:
    for c in (near,): c.hide_render = True
    for ob in sc.collection.objects:
        if ob.type != "LIGHT" and not ob.name.startswith(("sand", "lawn", "grass")): ob.hide_render = True
    o = camera(0, 7.5, 2.2, math.pi, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"
    o.data.latitude_min, o.data.latitude_max = math.radians(-8), math.radians(62); render(OUT + "wood.png", 6144, 1195, 10); log("wood")

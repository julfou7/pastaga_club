"""Turns the park modelled in candou.py into files for the game: meshes with their light painted on, the shade of the
ground, sprays of leaves, beds of flowers, and the wood all around."""
import os; exec(open(os.path.join(os.getcwd(), "candou.py")).read())
OUT = "out/"; os.makedirs(OUT, exist_ok=True)
what = sys.argv[1:]
from baking import *; import baking; baking.start(sc, OUT)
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

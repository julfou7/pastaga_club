"""Tools shared by the scripts that turn a terrain modelled in Blender into files for the game: meshes unwrapped, then
painted with their own colour and with the light they receive. `start` first."""
import bpy, math, time, numpy as np
from mathutils import Matrix
from kit import link
__all__ = ["start", "log", "dg", "real", "solo", "pick", "unwrap", "merge", "weigh", "gather", "paint", "shine", "export", "trunks_of"]
sc, OUT, T0 = None, "out/", time.time()
def start(scene, out="out/"):
    global sc, OUT; sc, OUT = scene, out; sc.cycles.use_denoising = True
def log(*a): print("BAKE", round(time.time() - T0), *a, flush=True)
def dg(): return bpy.context.evaluated_depsgraph_get()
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
def paint(o, name, size, light, samples, colour=True):
    """`colour` False: only the light, when another run has already saved the bare colour."""
    def shot(kind, px, spp, **k):
        im = bpy.data.images.new(kind + name, px, px, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
        for m in {s.material for s in o.material_slots}:
            n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n
        pick([o]); sc.cycles.samples = spp; bpy.ops.object.bake(type=kind, margin=max(2, px // 256), use_clear=False, **k)
        a = np.empty(px * px * 4, np.float32); im.pixels.foreach_get(a); log(name, kind, px); return a.reshape(px, px, 4)
    if colour: np.save(OUT + name + "-albedo.npy", shot("DIFFUSE", size, 4, pass_filter={"COLOR"})[..., :3].astype(np.float16))
    np.save(OUT + name + "-light.npy", shot("DIFFUSE", light, samples, pass_filter={"DIRECT", "INDIRECT"})[..., :3].astype(np.float16))
def shine(o, name, size, samples):
    """What varnish and chrome reflect, seen from the camera of the scene. After `paint`: tone.py adds it."""
    im = bpy.data.images.new("shine" + name, size, size, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0); sc.render.bake.view_from = "ACTIVE_CAMERA"
    for m in {s.material for s in o.material_slots}: n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n
    pick([o]); sc.cycles.samples = samples; bpy.ops.object.bake(type="GLOSSY", margin=max(2, size // 256), use_clear=False, pass_filter={"COLOR", "DIRECT", "INDIRECT"}); sc.render.bake.view_from = "ABOVE_SURFACE"
    a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); log(name, "shine"); np.save(OUT + name + "-shine.npy", a.reshape(size, size, 4)[..., :3].astype(np.float16))
def export(o, name):
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", vi); uv = np.empty(nl * 2, np.float32); me.uv_layers["light"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t)
    key = np.c_[vi, np.round(uv * 65535).astype(np.int64)]; u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    np.savez(OUT + name + ".npz", p=co[vi[first]], uv=uv[first], i=inv[t]); log(name, "vertices", len(first), "triangles", len(t) // 3)
def trunks_of(kinds, placed, lines, skin, afar):
    """One mesh for each plane tree, lighter where `afar(x, y)`, then its twigs. `lines`: the twigs of each tree."""
    from plane_tree import twigs
    obs = []
    for n, (i, x, y, z, k, turn) in enumerate(placed):
        src = next(o for o in kinds[i].objects if "wood" in o.name)
        c = bpy.data.objects.new("trunk", src.data); link(c)
        for m in src.modifiers:
            q = c.modifiers.new(m.name, m.type)
            for p in ("mode", "voxel_size", "use_smooth_shade", "factor", "iterations", "texture", "strength", "mid_level"):
                if hasattr(m, p):
                    try: setattr(q, p, getattr(m, p))
                    except Exception: pass
        far = afar(x, y); d = c.modifiers.new("dec", "DECIMATE"); bpy.context.view_layer.update()
        nf = len(c.evaluated_get(dg()).data.polygons) * 2; d.ratio = min(1, (2600 if far else 6500) / nf); bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(c.evaluated_get(dg())); bpy.data.objects.remove(c)
        # The bark needs the place in the tree, not in the park.
        at = me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); at.data.foreach_set("vector", co)
        me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(k, 4)); o = solo(me); unwrap(o, .55 if far else 1); obs.append(o)
        cu = twigs("tw", [p[::2] + p[-1:] for p in lines[n] if p[0][1] > .035], skin, None); cu.data.bevel_resolution = 0; bpy.context.view_layer.update(); me = real(cu); bpy.data.objects.remove(cu)
        if len(me.polygons):
            at = me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); at.data.foreach_set("vector", co); o = solo(me); unwrap(o, .3); obs.append(o)
    sk = skin.copy(); N = sk.node_tree; a = N.nodes.new("ShaderNodeAttribute"); a.attribute_name = "rest"
    for l in [l for l in N.links if l.from_node.type == "TEX_COORD"]: s_ = l.to_socket; N.links.new(a.outputs["Vector"], s_)
    for o in obs: o.data.materials.clear(); o.data.materials.append(sk)
    return obs

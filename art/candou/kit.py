"""Tools shared by the scripts that model a terrain in Blender (bpy). Metres. x: right of the court, y: from
the first circle to the far line, z: up."""
import math, bpy, numpy as np
from mathutils import Vector, Matrix
tau = 2 * math.pi

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene

def link(ob, col=None):
    (col or bpy.context.scene.collection).objects.link(ob)
    return ob

def collection(name, hidden=False):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    if hidden:
        c.hide_render = c.hide_viewport = True
    return c

def mesh(name, verts, faces, mat=None, col=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if smooth:
        me.shade_smooth()
    me.update()
    ob = bpy.data.objects.new(name, me)
    if mat:
        me.materials.append(mat)
    return link(ob, col)

def box(x, y, z, w, d, h, mat, col=None, rz=0, bevel=.006):
    """Centre x, y, z. A bevelled edge catches the light, as real ones do."""
    v = [(sx * w / 2, sy * d / 2, sz * h / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    ob = mesh("box", v, f, mat, col)
    ob.location = (x, y, z)
    ob.rotation_euler[2] = rz
    if bevel:
        m = ob.modifiers.new("b", "BEVEL")
        m.width, m.segments = min(bevel, min(w, d, h) * .3), 2
    return ob

def lathe(profile, x, y, z, mat, col=None, n=28):
    v, f = [], []
    for r, h in profile:
        v += [(r * math.cos(i * tau / n), r * math.sin(i * tau / n), h) for i in range(n)]
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    f.append(tuple(range(n))[::-1])
    f.append(tuple(range((len(profile) - 1) * n, len(profile) * n)))
    ob = mesh("lathe", v, f, mat, col, True)
    ob.data.set_sharp_from_angle(angle=.7)
    ob.location = (x, y, z)
    return ob

def cutout(outline, holes, thick, mat, col=None):
    """A flat shape with holes, standing up: outline in (x, z), `thick` along y."""
    cu = bpy.data.curves.new("cut", "CURVE")
    cu.dimensions, cu.fill_mode, cu.extrude = "2D", "BOTH", thick / 2
    for pts in [outline, *holes]:
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, (a, b) in zip(s.points, pts):
            p.co = (a, b, 0, 1)
        s.use_cyclic_u = True
    ob = bpy.data.objects.new("cut", cu)
    ob.rotation_euler[0] = math.pi / 2
    cu.materials.append(mat)
    return link(ob, col)

def scatter(name, pts, rots, scales, source, col=None):
    """Instances of the objects of the collection `source`, drawn at random, on `pts`."""
    n = len(pts)
    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.vertices.foreach_set("co", np.asarray(pts, np.float32).ravel())
    a = me.attributes.new("rot", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", np.asarray(rots, np.float32).ravel())
    a = me.attributes.new("size", "FLOAT_VECTOR", "POINT")
    s = np.asarray(scales, np.float32)
    if s.ndim == 1:
        s = np.repeat(s[:, None], 3, 1)
    a.data.foreach_set("vector", s.ravel())
    ob = link(bpy.data.objects.new(name, me), col)
    t = bpy.data.node_groups.new(name, "GeometryNodeTree")
    t.is_modifier = True
    t.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    t.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N, L = t.nodes, t.links
    gi, go = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    info = N.new("GeometryNodeCollectionInfo")
    info.inputs["Collection"].default_value = source
    info.inputs["Separate Children"].default_value = True
    info.inputs["Reset Children"].default_value = True
    on = N.new("GeometryNodeInstanceOnPoints")
    on.inputs["Pick Instance"].default_value = True
    for key, sock in (("rot", "Rotation"), ("size", "Scale")):
        at = N.new("GeometryNodeInputNamedAttribute")
        at.data_type = "FLOAT_VECTOR"
        at.inputs["Name"].default_value = key
        L.new(at.outputs["Attribute"], on.inputs[sock])
    L.new(gi.outputs[0], on.inputs["Points"])
    L.new(info.outputs[0], on.inputs["Instance"])
    L.new(on.outputs[0], go.inputs[0])
    ob.modifiers.new("scatter", "NODES").node_group = t
    return ob

class Mat:
    """A material built in a few lines: m.noise(...), m.mix(...), m.ramp(...), then m.finish(...)."""
    def __init__(self, name, coords="Object"):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.N, self.L = self.t.nodes, self.t.links
        self.N.clear()
        self.out = self.N.new("ShaderNodeOutputMaterial")
        self.co = self.N.new("ShaderNodeTexCoord").outputs[coords]
    def node(self, kind, inputs=None, **props):
        n = self.N.new("ShaderNode" + kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.set(n.inputs[k], v)
        return n
    def set(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.L.new(v, sock)
        else:
            if isinstance(v, str):
                v = hexa(v)
            sock.default_value = v
    def scaled(self, s, co=None):
        return self.node("Mapping", {"Vector": co or self.co, "Scale": s}).outputs[0]
    def noise(self, scale, detail=6, rough=.55, warp=0, co=None):
        return self.node("TexNoise", {"Vector": co or self.co, "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": warp}).outputs[0]
    def ramp(self, v, *stops, ease="LINEAR"):
        r = self.node("ValToRGB", {"Fac": v})
        r.color_ramp.interpolation = ease
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(.5)
        for el, (p, c) in zip(e, stops):
            el.position, el.color = p, hexa(c) if isinstance(c, str) else (c, c, c, 1)
        return r.outputs[0]
    def mix(self, f, a, b, how="MIX"):
        n = self.node("Mix", data_type="RGBA", blend_type=how)
        self.set(n.inputs[0], f); self.set(n.inputs[6], a); self.set(n.inputs[7], b)
        return n.outputs[2]
    def math(self, op, a, b=0, c=0):
        n = self.node("Math", operation=op)
        for s, v in zip(n.inputs, (a, b, c)):
            self.set(s, v)
        return n.outputs[0]
    def bump(self, h, dist, strength=1, normal=None):
        n = self.node("Bump", {"Height": h, "Distance": dist, "Strength": strength})
        if normal:
            self.L.new(normal, n.inputs["Normal"])
        return n.outputs[0]
    def image(self, path, co=None):
        n = self.node("TexImage")
        n.image = bpy.data.images.load(path)
        if co:
            self.L.new(co, n.inputs[0])
        return n
    def finish(self, color, rough=.8, normal=None, **more):
        b = self.node("BsdfPrincipled", {"Base Color": color, "Roughness": rough, **more})
        if normal:
            self.L.new(normal, b.inputs["Normal"])
        self.L.new(b.outputs[0], self.out.inputs[0])
        return self.m

def hexa(s):
    c = [int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [*(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c), 1]

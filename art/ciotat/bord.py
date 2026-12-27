"""What the regulars left around the court: garden chairs, a folding table and a radio, ready-made models from Poly Haven
(CC0), made lighter and placed in the scene of ciotat.py. python bord.py [still] paints them with their light, then their
shadow on the ground. Fetches the models by itself."""
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ciotat.py")).read())
import json, urllib.request; from PIL import Image
from baking import *; import baking; OUT = "out/"; os.makedirs(OUT, exist_ok=True); baking.start(sc, OUT)
def fetch(name):
    d = os.path.join(TEX, "polyhaven", name); f = os.path.join(d, name + ".gltf")
    if not os.path.exists(f):
        get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "blender-script"})).read()
        g = json.loads(get("https://api.polyhaven.com/files/" + name))["gltf"]["1k"]["gltf"]
        for path, url in ((k, v["url"]) for k, v in [*g["include"].items(), (name + ".gltf", g)]): p = os.path.join(d, path); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "wb").write(get(url))
    return f
def model(name, faces, clean=(), gain=1.):
    """Its meshes, at most `faces` triangles each. `clean`: patches of the picture to hide, copied from the one beside.
    `gain`: more light on its colour."""
    f = fetch(name)
    for path, box_, frm in clean:
        p = os.path.join(os.path.dirname(f), "textures", path); im = Image.open(p).convert("RGB"); x, y, X, Y = box_; im.paste(im.crop((frm[0], frm[1], frm[0] + X - x, frm[1] + Y - y)), (x, y)); im.save(p, quality=95)
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in old]; out = {}
    bpy.context.view_layer.update()
    for o in [o for o in new if o.type == "MESH"]:
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons); d = o.modifiers.new("d", "DECIMATE"); d.ratio = min(1, faces / tris); me = real(o); out[o.name.replace(name, "").strip("_") or name] = me; print(o.name, tris, "->", len(me.polygons), flush=True)
    for m in {m for me in out.values() for m in me.materials}:
        # Painted with their colour alone, as the metal of the other things here.
        n = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        for l in list(n.inputs["Metallic"].links): m.node_tree.links.remove(l)
        n.inputs["Metallic"].default_value = 0
        if gain != 1: c = n.inputs["Base Color"]; k = m.node_tree.nodes.new("ShaderNodeVectorMath"); k.operation = "SCALE"; k.inputs["Scale"].default_value = gain; old_ = c.links[0].from_socket; m.node_tree.links.new(old_, k.inputs[0]); m.node_tree.links.new(k.outputs[0], c)
    for o in new: bpy.data.objects.remove(o)
    return out
props = []
def put(me, x, y, z=0., turn=0., size=1., share=1., tilt=0.):
    me = me.copy(); c = sum((v.co for v in me.vertices), Vector()) / len(me.vertices); low = min(v.co.z for v in me.vertices)
    me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "X") @ Matrix.Scale(size, 4) @ Matrix.Translation((-c.x, -c.y, -low)))
    o = link(bpy.data.objects.new("prop", me), near); props.append((o, share)); return o
facing = lambda x, y, X, Y: math.atan2(X - x, y - Y)
plastic = model("plastic_monobloc_chair_01", 1500, gain=1.6)["plastic_monobloc_chair_01"]
teak = model("outdoor_table_chair_set_01", 1300); print(list(teak))
radio = model("boombox", 1800, [("boombox_diff_1k.jpg", (550, 375, 690, 510), (360, 375)), ("boombox_diff_1k.jpg", (740, 510, 850, 635), (740, 640)), ("boombox_diff_1k.jpg", (715, 775, 840, 890), (715, 893)), ("boombox_diff_1k.jpg", (10, 115, 110, 132), (150, 200))])["boombox"]
# Clear of the bags and of the players who wait: nothing along the boards, 3.4 m or more from the middle on the sides.
folding = [me for k, me in teak.items() if "chair" in k]; top = next(me for k, me in teak.items() if "table" in k)
TX, TY = 1.25, 17.85
put(top, TX, TY, turn=.12); put(radio, TX, TY, .731, .2, .8, 2.)
put(folding[0], TX - .82, TY + .3, turn=facing(TX - .82, TY + .3, .1, 9)); put(folding[0], TX + .8, TY + .45, turn=facing(TX + .8, TY + .45, TX, TY - .3))
# In the sun: white plastic turns grey in the shade.
put(plastic, -2.8, 17.3, turn=facing(-2.8, 17.3, 0, 11)); put(plastic, 4., -.1, turn=facing(4., -.1, 0, 5))
for i in range(4): put(plastic, -3.8 + .012 * i, -1.7 + .01 * i, .075 * i, facing(-3.8, -1.7, 0, 3) + .03 * math.sin(i * 5), share=1 if i == 3 else .7)
bpy.context.view_layer.update()
if "still" in sys.argv:
    for i, v in enumerate(((0, 11, 1.9, 0, -.14, 60), (0, 4, 1.9, math.pi, -.14, 60), (1.2, 14.8, 1.5, 0, -.2, 40))): camera(*v); render(OUT + "bord-%d.png" % i, 480, 640, 24)
    sys.exit()
# Their shadow: the ground seen from above, without them then with them. web.py lays the difference on the ground of the game.
ground = lambda ob: ob.name.startswith("earth") or (ob.type == "MESH" and line in ob.data.materials[:])
for ob in bpy.data.objects: ob.visible_camera = ob.type != "LIGHT" and ground(ob)
for i, (x, y) in enumerate(((0, 17.2), (0, -1.2))):
    o = camera(x, y, 60, 0, math.pi / 2, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", 11, "AUTO"; o.rotation_euler = (0, 0, 0); o.data.clip_end = 200
    for k, hide in (("bare", True), ("full", False)):
        for p, _ in props: p.hide_render = hide
        render(OUT + "shadow-%s-%d.png" % (k, i), 1024, 512, 24)
obs = []
for p, share in props: o = solo(real(p)); weigh(o, share); obs.append(o); p.hide_render = True
o = gather(obs, .003); export(o, "bord"); paint(o, "bord", 1024, 1024, 32)

"""Turns the waste ground modelled in vague.py into files for the game: python bake.py court ground around trunks props works
The zones of the court are drawn by the game, which mixes three pictures of it: bare, hard all over, soft all over."""
import os; os.environ["GAME"] = "1"; exec(open(os.path.join(os.getcwd(), "vague.py")).read())
OUT = "out/"; os.makedirs(OUT, exist_ok=True); what = sys.argv[1:]
from baking import *; import baking; baking.start(sc, OUT)
bpy.context.view_layer.update()
def middle(ob): return sum([ob.matrix_world @ Vector(c) for c in ob.bound_box], Vector()) / 8
FLOOR = ("earth", "grass", "grit", "bloom")
floor = lambda ob: ob.name.startswith(FLOOR) or (ob.type == "MESH" and ob.data.materials and ob.data.materials[0] == line)
AFAR = ("house", "hedge", "van", "lamp", "pole", "cable", "fence", "posts", "site-fence", "foot", "ridge", "bush", "tuft")
# What stands around the court is a mesh, so that it turns as the camera moves. The rest is in the picture all around.
close = [ob for ob in near.objects if ob.type == "MESH" and not floor(ob) and not ob.name.startswith(AFAR) and ob.location.z > -40 and middle(ob).y < 19.2 and middle(ob).y > -13.2 and abs(middle(ob).x) < 15.8]
def unseen(obs):
    """The camera only misses these ones. Their shadows stay."""
    obs = list(obs)
    for ob in bpy.data.objects: ob.visible_camera = ob.type != "LIGHT"
    for ob in obs: ob.visible_camera = False
def bare():
    """Metal and glass have no colour of their own, only reflections: painted as grey."""
    for m in bpy.data.materials:
        for n in m.node_tree.nodes if m.node_tree else ():
            if n.type == "BSDF_PRINCIPLED": n.inputs["Metallic"].default_value = 0; n.inputs["Transmission Weight"].default_value = 0
def ortho(x, y, w, h):
    o = camera(x, y, 60, 0, math.pi / 2, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", max(w, h), "AUTO"; o.rotation_euler = (0, 0, 0); o.data.clip_end = 200
def trees_seen(on):
    for c in KINDS:
        for o in c.objects: o.visible_camera = on
if "court" in what:
    unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not (floor(o) and not o.name.startswith(("grass", "bloom")))); trees_seen(False); ortho(0, 7.5, 5.4, 17.4)
    render(OUT + "court-trees.png", 768, 2475, 24); crowns.hide_render = True; im = next(i for i in bpy.data.images if "zones" in i.name)
    for kind in ("bare", "hard", "soft"):
        zones.mask(TEX + f"zones-{kind}.png", court=kind); im.filepath = TEX + f"zones-{kind}.png"; im.reload(); render(OUT + f"court-{kind}.png", 1024, 3300, 20)
    crowns.hide_render = False; im.filepath = TEX + "zones-bare.png"; im.reload(); log("court")
if "ground" in what: unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not floor(o) and not o.name.startswith("tuft")); trees_seen(False); ortho(0, 6, 40, 40); render(OUT + "ground.png", 2048, 2048, 12); log("ground")
if "around" in what:
    # Two halves, from the middle of the court: the houses, then the works.
    unseen([*close, *crowns.objects, *(o for o in near.objects if o.name.startswith("bush-in"))]); trees_seen(False); r = math.radians
    for name, turn in (("around-houses", 0), ("around-works", math.pi)):
        o = camera(0, 7.5, 2.2, turn, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"; o.data.longitude_min, o.data.longitude_max, o.data.latitude_min, o.data.latitude_max = r(-90), r(90), r(-14), r(56); render(OUT + name + ".png", 5120, 1991, 10); log(name)
    unseen(()); trees_seen(True); o = camera(0, 7.5, 2.2, 0, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"; render(OUT + "round.png", 1024, 512, 20)   # what the boules reflect
if "trunks" in what:
    obs = trunks_of(KINDS, PLACED, TWIGS, bark_, lambda x, y: abs(x) > 10); o = merge(obs, .0012); export(o, "trunks")
    for q in crowns.objects:
        if q.type == "EMPTY" or q.name.startswith("twigs"): q.hide_render = True
    paint(o, "trunks", 2048, 2048, 18); o.hide_render = True
for part in [p for p in ("props", "works") if p in what]:
    bare(); obs = []
    for ob in close:
        m = middle(ob)
        if (m.y < -3.5) != (part == "works"): continue
        for q in ob.modifiers:
            if q.type == "BEVEL": q.segments = 1; q.show_viewport = not ob.name.startswith("block")
            if q.type == "SUBSURF": q.levels = 1
        bpy.context.view_layer.update(); o = solo(real(ob)); big = max(ob.dimensions)
        weigh(o, 1.6 if ob.name.startswith("panel") else 1.3 if ob.name.startswith(("sofa", "edging")) else .5 if big < .3 else .7 if abs(m.x) > 9 or m.y < -9.5 else 1); obs.append(o); ob.hide_render = True
    o = gather(obs, .0008); log(part, "unwrapped"); export(o, part); paint(o, part, 4096, 2048, 24); o.hide_render = True
    for ob in close: ob.hide_render = False
print("close", sorted({o.name.split(".")[0] for o in close}))

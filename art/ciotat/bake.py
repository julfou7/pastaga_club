"""Turns the boulodrome modelled in ciotat.py into files for the game: python bake.py court ground trunks wall bar scooters around
"""
import os; exec(open(os.path.join(os.getcwd(), "ciotat.py")).read())
OUT = "out/"; os.makedirs(OUT, exist_ok=True); what = sys.argv[1:]
from baking import *; import baking; baking.start(sc, OUT)
bpy.context.view_layer.update()
def middle(ob): return sum([ob.matrix_world @ Vector(c) for c in ob.bound_box], Vector()) / 8
# Leaves, grit and wires are not meshes in the game: bunches, pictures, or nothing.
ground = lambda ob: ob.name.startswith(("earth", "grit", "fallen")) or (ob.type == "MESH" and ob.data.materials and ob.data.materials[0] == line)
close = [ob for ob in near.objects if ob.type == "MESH" and not ground(ob) and not ob.name.startswith(("bush", "fence"))]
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
if "court" in what:
    # Twice: without the trees, then with them. The game makes the difference sway.
    unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not (ground(o) and not o.name.startswith("fallen"))); ortho(0, 7.5, 5.4, 17.4)
    render(OUT + "court-trees.png", 768, 2475, 24); crowns.hide_render = True; render(OUT + "court.png", 768, 2475, 24); crowns.hide_render = False; log("court")
if "ground" in what: unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not ground(o)); ortho(0, 4, 44, 44); render(OUT + "ground.png", 2048, 2048, 18); log("ground")
if "around" in what:
    # Two halves, from the middle of the court: the wall's side, then the bar's side.
    unseen([*close, *crowns.objects, *(o for o in near.objects if ground(o) and not o.name.startswith("earth") or o.name.startswith("bush"))]); r = math.radians
    for c in KINDS:
        for o in c.objects: o.visible_camera = False
    for name, turn in (("around-wall", 0), ("around-bar", math.pi)):
        o = camera(0, 7.5, 2.2, turn, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"; o.data.longitude_min, o.data.longitude_max, o.data.latitude_min, o.data.latitude_max = r(-90), r(90), r(-8), r(62); render(OUT + name + ".png", 4096, 1593, 12); log(name)
    o = camera(0, 7.5, 2.2, 0, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"
    unseen([])
    render(OUT + "round.png", 1024, 512, 20)   # what the boules reflect
if "trunks" in what:
    obs = trunks_of(KINDS, PLACED, TWIGS, skin, lambda x, y: abs(x) > 8); o = merge(obs, .0012); export(o, "trunks")
    for q in crowns.objects:
        if q.type == "EMPTY" or q.name.startswith("twigs"): q.hide_render = True
    paint(o, "trunks", 4096, 2048, 18); o.hide_render = True
if "scooters" in what:
    # Apart from the walls: a picture of their own, with the shine that they have seen from the court.
    old = [ob for ob in close if ob.name.startswith("scooter")]; obs = [solo(real(ob)) for ob in old]
    for o, ob in zip(obs, old): weigh(o, 2.5 if "plate" in ob.name else 1); ob.hide_render = True
    o = gather(obs, .0015); export(o, "scooters"); paint(o, "scooters", 2048, 2048, 48); camera(0, 7.5, 1.9, -math.pi / 2, 0, 50); shine(o, "scooters", 2048, 64); o.hide_render = True
    for ob in old: ob.hide_render = False
for part in [p for p in ("wall", "bar") if p in what]:
    bare(); obs = []
    for ob in close:
        if ob.name.startswith("scooter"): continue
        m = middle(ob)
        if (m.y > 5) != (part == "wall"): continue
        o = solo(real(ob)); big = max(ob.dimensions)
        weigh(o, 1.5 if ob.name.startswith("panel") else .4 if big < .5 or ob.name.startswith("reeds") or m.y < -14 else .7 if ob.name.startswith(("chair", "pergola")) else 1); obs.append(o); ob.hide_render = True
    o = gather(obs, .0008); log(part, "unwrapped"); export(o, part); paint(o, part, 4096, 2048, 26); o.hide_render = True
    for ob in close: ob.hide_render = False

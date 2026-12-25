"""Turns the hall modelled in hall.py into files for the game: run.py -- bake.py court ground round gradins decor grill"""
exec(open("hall.py", encoding="utf-8").read())
from baking import *; import baking
what = sys.argv[1:]; OUT = "out/"; os.makedirs(OUT, exist_ok=True); baking.start(sc, OUT); bpy.context.view_layer.update()
def only(*names):
    """The camera sees only these ones. The others keep their shadows and their light."""
    for ob in bpy.data.objects: ob.visible_camera = ob.name.startswith(names)
def ortho(w, h):
    o = camera(0, C, 60, 0, math.pi / 2, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", max(w, h), "AUTO"; o.rotation_euler = (0, 0, 0); o.data.clip_end = 200
if "court" in what: only("earth"); ortho(5.4, 17.4); render(OUT + "court.png", 1024, 3300, 128); log("court")
if "ground" in what: only("floor"); ortho(26, 26); render(OUT + "ground.png", 2048, 2048, 128); log("ground")
if "round" in what:
    # What the boules reflect, from the height of a player's knee.
    faces(); only("floor", "earth", "stand", "up", "lit", "decor", "truss"); o = camera(0, C, 1.0, 0, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"; render(OUT + "round.png", 1024, 512, 256); log("round")
groups = {"gradins": ("stand", "up"), "decor": ("decor",), "grill": ("truss",)}
for part, names in groups.items():
    if part not in what: continue
    obs = []
    for ob in [ob for ob in sc.objects if ob.type == "MESH" and ob.name.startswith(names)]:
        o = solo(real(ob)); weigh(o, .3 if ob.name.startswith("up") else .6 if ob.name.startswith("decor-plant") else 1); obs.append(o); ob.hide_render = True
    o = gather(obs, .001); log(part, "unwrapped"); export(o, part); paint(o, part, *((1024, 1024) if part == "grill" else (2048, 2048)), 96)

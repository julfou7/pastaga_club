"""Turns the harbour modelled in port.py into files for the game: python bake.py court ground trunks stands props boats bout far sides town round
With NIGHT=1, the same things under the floodlights, in out-night/. The meshes are the same: only the light changes."""
import os; exec(open(os.path.join(os.getcwd(), "port.py")).read())
OUT = "out-night/" if NIGHT else "out/"; os.makedirs(OUT, exist_ok=True); what = sys.argv[1:]
from baking import *; import baking; baking.start(sc, OUT)
bpy.context.view_layer.update()
def middle(ob):
    q = [ob.matrix_world @ Vector(c) for c in ob.bound_box]; return sum(q, Vector()) / 8
FLOOR = ("earth", "paving", "sea", "line", "grit"); floor = lambda ob: ob.name.startswith(FLOOR) or (ob.type == "MESH" and ob.data.materials and ob.data.materials[0] in (line, curb, stone))
# What stands close enough to turn as the camera moves is a mesh. The rest is in the picture all around.
close = [ob for ob in near.objects if ob.type == "MESH" and not floor(ob) and middle(ob).x > -15]
behind = [ob for ob in close if ob.name.startswith("bout")]   # the end of the first circle, on its own picture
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
def few_lamps():
    """At night, hundreds of far lamps and windows only bring noise to what stands near the court: the floodlights and the glow of the fronts do the light."""
    for ob in bpy.data.objects:
        if ob.type == "LIGHT" and (ob.data.type == "POINT" or (ob.data.type == "SPOT" and ob.location.y > QUAY + 5)): ob.hide_render = True
    for m in bpy.data.materials:
        if m.node_tree and any(n.type == "EMISSION" for n in m.node_tree.nodes): m.cycles.emission_sampling = "NONE"
def ortho(x, y, w, h):
    o = camera(x, y, 60, 0, math.pi / 2, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", max(w, h), "AUTO"; o.rotation_euler = (0, 0, 0); o.data.clip_end = 200
def round_(name, wide, high, lon, lat, spp):
    """A picture from the middle of the court. `lon` from the far line, to the right; `lat` above the horizon. Degrees."""
    o = camera(0, 7.5, 2.2, 0, 0, 50); o.data.type = "PANO"; o.data.panorama_type = "EQUIRECTANGULAR"; r = math.radians
    o.data.longitude_min, o.data.longitude_max, o.data.latitude_min, o.data.latitude_max = r(lon[0]), r(lon[1]), r(lat[0]), r(lat[1]); render(OUT + name, wide, high, spp); log(name)
if "court" in what:
    # Twice: without the pines, then with them. The game makes the difference sway.
    unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not o.name.startswith(("earth", "grit")) and not (o.type == "MESH" and o.data.materials and o.data.materials[0] == line)); ortho(0, 7.5, 5.4, 17.4)
    render(OUT + "court-pines.png", 768, 2475, 24); crowns.hide_render = True; render(OUT + "court.png", 768, 2475, 24); crowns.hide_render = False; log("court")
if "ground" in what: unseen(o for o in bpy.data.objects if o.type != "LIGHT" and not floor(o)); ortho(-4, 6, 40, 40); render(OUT + "ground.png", 2048, 2048, 24); log("ground")
if "far" in what:
    unseen([*close, *crowns.objects, *(o for o in near.objects if o.name.startswith(("earth", "grit")))])
    round_("front.png", 4096, 2048, (-50, 50), (-16, 34), 14)
if "sides" in what:
    # What is left between the two: the open water on the right, the houses on the left. By day twice, under the sun of the harbour then
    # under the one of the town: web.py goes from one to the other, so that both ends of each picture match their neighbour.
    unseen([*close, *crowns.objects, *(o for o in near.objects if o.name.startswith(("earth", "grit")))])
    for sun in ("",) if NIGHT else ("", "-town"):
        if sun: morning()
        round_("right" + sun + ".png", 3072, 2208, (50, 125), (-20, 34), 12); round_("left" + sun + ".png", 3072, 2624, (-125, -50), (-20, 44), 12)
    sys.exit()   # alone: the sun has moved
if "town" in what:
    unseen([*close, *crowns.objects, *(o for o in near.objects if o.name.startswith(("earth", "grit")))]); morning()
    round_("town.png", 4096, 1638, (125, 235), (-12, 32), 14); round_("back.png", 3072, 768, (-180, 180), (-20, 70), 14); sys.exit()   # alone: the sun has moved
if "round" in what: round_("round.png", 1024, 512, (-180, 180), (-90, 90), 24)   # what the boules reflect
rays = 40 if NIGHT else 24; bare_ = not (NIGHT and os.path.exists("out/" + (what or [""])[0] + "-albedo.npy"))   # the bare colour is the same day and night
if NIGHT and {"trunks", "stands", "props", "boats", "bout"} & set(what): few_lamps()
if "trunks" in what:
    bare(); obs = []
    for ob in [o for o in crowns.objects if o.name.startswith("pine")]:
        ob.data.bevel_resolution = 2; ob.data.resolution_u = 2
        for s in ob.data.splines: s.resolution_u = 2
        bpy.context.view_layer.update(); o = solo(real(ob)); weigh(o, 1); obs.append(o); ob.hide_render = True
    o = gather(obs, .002); export(o, "trunks"); paint(o, "trunks", 2048, 1024, rays, bare_); o.hide_render = True
afloat = ("shuttle", "gangway", "boat")   # on their own picture
for part in [p for p in ("stands", "props", "boats", "bout") if p in what]:
    bare(); obs = []
    for ob in close:
        if ("bout" if ob in behind else "stands" if ob.name.startswith("stand") else "boats" if ob.name.startswith(afloat) else "props") != part: continue
        o = solo(real(ob)); m = middle(ob); big = max(ob.dimensions); words = ob.name.startswith(("savon", "cagnard", "navettes", "feather", "panel")) or any("tex" in n.image.filepath for m_ in ob.data.materials for n in m_.node_tree.nodes if n.type == "TEX_IMAGE")
        weigh(o, 1.5 if words else 1 if part == "boats" else .4 if m.x > 11 or big < .4 else .55 if m.y > 19 or ob.name.startswith(("mast", "truss")) else 1); obs.append(o); ob.hide_render = True
    o = gather(obs, .0008); log(part, "unwrapped"); export(o, part); paint(o, part, *({"bout": (2048, 1024), "boats": (3072, 1536)}.get(part, (4096, 2048))), rays, bare_); o.hide_render = True
    for ob in close: ob.hide_render = False

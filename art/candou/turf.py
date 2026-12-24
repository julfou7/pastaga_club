"""The small repeated textures of the park: bunches of leaves, beds of flowers, turf."""
import os; exec(open(os.path.join(os.getcwd(), "candou.py")).read())
OUT = "out/"; os.makedirs(OUT, exist_ok=True)
for ob in list(bpy.data.objects):
    if ob.type != "LIGHT" : ob.hide_render = True
for c in (sprays, tufts, small, *sets):
    for o_ in c.objects: o_.hide_render = False
near.hide_render = back.hide_render = True
sc.render.film_transparent = True; sc.render.image_settings.color_mode = "RGBA"
lamp = bpy.data.objects["sun"]; lamp.data.energy = 4.2; sc.view_settings.exposure = .1; sc.cycles.use_fast_gi = False; w.node_tree.nodes['Background'].inputs[1].default_value = .55; lamp.rotation_euler = Vector((-.45, -.45, .9)).to_track_quat("Z", "Y").to_euler()
def front(x, y, z, w, h, tilt=0):
    o = camera(x, y, z, 0, 0, 50); o.data.type, o.data.ortho_scale, o.data.sensor_fit = "ORTHO", max(w, h), "AUTO"
    o.rotation_euler = (math.pi / 2 - tilt, 0, 0); d = 20; o.location = (x, y - d * math.cos(tilt), z + d * math.sin(tilt)); return o
made = []
# Turf: a square of 1.6 m that repeats, seen at an angle, as a player sees it.
sc.cycles.use_fast_gi = True; n = 420; X, Y = 1.6 * npr.random(n), 1.6 * npr.random(n); P = np.concatenate([np.c_[X + i * 1.6, Y + j * 1.6, np.zeros(n)] for i in (-1, 0, 1) for j in (-1, 0, 1)]) + (100, 0, 100)
made.append(scatter("turf", P, np.tile(np.c_[np.zeros((n, 2)), npr.random(n) * tau], (9, 1)), np.tile(.8 + .6 * npr.random(n), 9), tufts))
g = mesh("under", [(90, -20, 99.995), (110, -20, 99.995), (110, 20, 99.995), (90, 20, 99.995)], [(0, 1, 2, 3)], soil)
tilt = math.radians(38); o = front(100.8, .8, 100, 1.6, 1.6, tilt); sc.render.pixel_aspect_y = 1; o.data.ortho_scale = 1.6
render(OUT + "turf.png", 1024, round(1024 * math.sin(tilt)), 24)

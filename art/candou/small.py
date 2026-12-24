"""The small repeated textures of the park: bunches of leaves, beds of flowers."""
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
R_ = random.Random(5); made = []
def clear():
    for o_ in made: o_.hide_render = True
    made.clear()
# Four bunches, side by side, 100 m away from the park.
for k in range(4):
    P, R, S = [], [], []
    for i in range(34):
        a, d = R_.random() * tau, .42 * R_.random() ** .7
        q = Vector((100 + (k % 2) * 2 + d * math.cos(a), R_.gauss(0, .3), 100 - (k // 2) * 2 + d * math.sin(a) * .8 + .06))
        P.append(q); yaw = -a + math.pi / 2 if False else R_.random() * tau
        a = R_.random() * tau; q -= Vector((.2 * math.cos(a), 0, .1 * math.sin(a)))
        out = Vector((math.cos(a), R_.gauss(-.3, .5), math.sin(a) * .5 + .1)).normalized()
        R.append((math.asin(out.z), .4 * R_.gauss(0, 1), math.atan2(-out.x, out.y))); S.append(.42 + .16 * R_.random())
    made.append(scatter("bunch", P, R, S, sprays))
front(101, 0, 99, 4, 4); render(OUT + "leaves.png", 1024, 1024, 96); clear()
# Two beds, seen from the front, 2.4 m wide.
for k in range(2):
    n = 560; a = npr.random(n) * tau; d = np.sqrt(npr.random(n)); X = 100 + 1.02 * d * np.cos(a); Y = .5 * d * np.sin(a); Z = 100 + .05 + .3 * (1 - d ** 2)
    made.append(scatter("bed", np.c_[X, Y, Z], np.c_[npr.random(n) * .8, npr.normal(size=n) * .4, npr.random(n) * tau], .8 + .5 * npr.random(n), small))
    q = npr.random(n) < .6; j = q.sum(); made.append(scatter("bloom", np.c_[X, Y, Z + .09 + .06 * npr.random(n)][q], np.c_[npr.normal(size=(j, 2)) * .5 + (.5, 0), npr.random(j) * tau], .9 + .6 * npr.random(j), sets[k]))
    front(100, 0, 100.18, 2.4, 1.2, .16); render(OUT + f"bed{k}.png", 1024, 512, 40); clear()

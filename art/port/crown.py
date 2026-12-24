"""The needles of the pines for the game: four bunches in a picture, then where each bunch is, how big, and its light."""
import os; exec(open(os.path.join(os.getcwd(), "port.py")).read())
OUT = "out/"; os.makedirs(OUT, exist_ok=True)
A = np.array(CROWN, np.float32); X, lit = A[:, :3], A[:, 4] > 0
from leaves import *
c, inv, cnt = bunches(X, .52); n = len(c)
every = field(X, np.ones(len(X), np.float32), .3, .3, 8); s_ = np.array(SUN)
sun_ = np.exp(-every(c, s_) * .42); sky_ = np.mean([np.exp(-every(c, d) * .3) for d in ABOVE], 0)
print("sun", np.percentile(sun_, [10, 50, 90]), "sky", np.percentile(sky_, [10, 50, 90]), "bunches", n, "tufts in each", np.median(cnt))
np.savez(OUT + "crown.npz", p=c, size=.62 + .13 * np.minimum(cnt, 12) ** .7, sun=sun_, sky=sky_)
# Four bunches side by side, 100 m away from the harbour, under an even light.
for ob in list(bpy.data.objects):
    if ob.type != "LIGHT": ob.hide_render = True
for ob in tufts.objects: ob.hide_render = False
for k in range(4):
    P, R, S = [], [], []
    for i in range(64):
        a = rnd.random() * tau; d = .46 * rnd.random() ** .6; q = Vector((1000 + (k % 2) * 2 + d * math.cos(a) * 1.25, rnd.gauss(0, .2), 1000 - (k // 2) * 2 + d * math.sin(a) * .72 - .1)); P.append(q); out = np.array([[math.cos(a) * .8, rnd.gauss(-.2, .3), .55 + .45 * abs(math.sin(a))]]); out /= np.linalg.norm(out); R.append(tuple(pines.turned_up(out, npr)[0])); S.append(1.15 + .4 * rnd.random())
    scatter("bunch", P, R, S, tufts)
sc.render.film_transparent = True; sc.render.image_settings.color_mode = "RGBA"; sc.cycles.use_fast_gi = False; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .3
lamp = bpy.data.objects["sun"]; lamp.data.energy = 4; lamp.rotation_euler = Vector((-.4, -.5, .9)).to_track_quat("Z", "Y").to_euler()
o = camera(1001, -20, 999, 0, 0, 50); o.data.type, o.data.ortho_scale = "ORTHO", 4; render(OUT + "leaves.png", 1024, 1024, 64)

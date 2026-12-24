"""Leaves and grass for the game: where the bunches are, how big, the light on each one, and their pictures."""
import os; os.environ["GAME"] = "1"; exec(open(os.path.join(os.getcwd(), "vague.py")).read())
from leaves import *; OUT = "out/"; os.makedirs(OUT, exist_ok=True); r_ = np.random.default_rng(4); s_ = np.array(SUN)
T_ = np.array(CROWN, np.float32)[:, :3]; B_ = np.concatenate(BUSHES); a, _, na = bunches(T_, .66); b, _, nb = bunches(B_, .55); c = np.r_[a, b]
every = field(np.r_[T_, B_], np.r_[np.ones(len(T_)), np.full(len(B_), .45)].astype(np.float32))
sun_ = np.exp(-every(c, s_) * .42); sky_ = np.mean([np.exp(-every(c, d) * .32) for d in ABOVE], 0)
np.savez(OUT + "crown.npz", p=c, size=np.r_[.92 + .2 * np.minimum(na, 6) ** .7, .74 + .12 * np.minimum(nb, 8) ** .6], sun=sun_, sky=sky_)
print("bunches", len(a), len(b), "sun", np.percentile(sun_, [10, 50, 90]))
# Grass: one card for all the tufts of a small square. 0, 1: wild oats; 2: short straw; 3: green tufts.
P, K, S = [], [], []
for name, X, Y in TUFTS:
    kind, cell = {"grass": (2, .36), "grass-lush": (3, .5), "grass-tall": (0, .52)}[name]
    ok = (np.abs(X) < (11 if kind == 2 else 15.4)) & (Y > (-9 if kind == 2 else -13)) & (Y < 18.7); g, _, n = bunches(np.c_[X, Y, np.zeros(len(X))][ok], cell); full = np.minimum(n / np.median(n), 1.6)
    keep = full > .45; g, full = g[keep], full[keep]; g[:, 2] = [high(*q[:2]) - .02 for q in g]; m = len(g); P.append(g); K.append(np.where(kind == 0, r_.integers(0, 2, m), kind)); S.append((.62 + .3 * full) * (.85 + .3 * r_.random(m)))
P, K, S = map(np.concatenate, (P, K, S)); up_ = P + (0, 0, .25); near_ = field(np.r_[T_, B_], np.r_[np.ones(len(T_)), np.full(len(B_), .45)].astype(np.float32), .35, .35, 14)
np.savez(OUT + "grass.npz", p=P, size=S, sun=np.exp(-near_(up_, s_) * .55), sky=np.mean([np.exp(-near_(up_, d) * .2) for d in ABOVE], 0), pick=(K + .04 + .9 * r_.random(len(K))) / 4)
print("grass", len(P), np.bincount(K))
# The pictures, 100 m away, under an even light.
for ob in list(bpy.data.objects):
    if ob.type != "LIGHT": ob.hide_render = True
for ob in sprays.objects: ob.hide_render = False
for k in range(4):
    Q, R, Z = [], [], []
    for i in range(17):
        a_ = rnd.random() * tau; d = .36 * rnd.random() ** .6; Q.append((1000 + (k % 2) * 2 + d * math.cos(a_) * 1.1, rnd.gauss(0, .15), 1000 - (k // 2) * 2 + d * math.sin(a_))); R.append((.2 + .5 * rnd.gauss(0, 1), .5 * rnd.gauss(0, 1), a_ - math.pi / 2 if abs(math.sin(a_)) < .7 else rnd.random() * tau)); Z.append(.75 + .35 * rnd.random())
    scatter("bunch", Q, R, Z, sprays)
cards = [collection("card%d" % i, True) for i in range(3)]; rnd = random.Random(5)
for i in range(4): tuft(cards[0], dry, 20, .34, .74, .06, .0052, True); tuft(cards[1], dry, 44, .07, .2, .07, .0052); tuft(cards[2], green if i else dry, 44, .12, .36, .08, .0065)
for k in range(4):
    x0, z0 = 2000 + (k % 2), 1000 - (k // 2)
    for group, n, wide in {0: ((0, 11, .3), (1, 14, .34)), 1: ((0, 7, .27), (1, 16, .36), (2, 3, .25)), 2: ((1, 22, .37),), 3: ((2, 13, .33), (1, 7, .36))}[k]:
        X = np.array([rnd.uniform(-1, 1) * wide for _ in range(n)]); scatter("clump", np.c_[x0 + X, [rnd.uniform(-.12, .12) for _ in X], np.full(n, z0)], [(0, 0, rnd.random() * tau) for _ in X], (.75 + .35 * np.array([rnd.random() for _ in X])) * (1 - .45 * (np.abs(X) / .4) ** 2), cards[group])
sc.render.film_transparent = True; sc.render.image_settings.color_mode = "RGBA"; sc.cycles.use_fast_gi = False; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .3
lamp = bpy.data.objects["sun"]; lamp.data.energy = 4; lamp.data.color = (1, .95, .85); lamp.rotation_euler = Vector((-.5, -.5, .8)).to_track_quat("Z", "Y").to_euler()
o = camera(1001, -20, 999, 0, 0, 50); o.data.type, o.data.ortho_scale = "ORTHO", 4; render(OUT + "leaves.png", 1024, 1024, 48)
# Each clump stands on the bottom of its square, 95 cm wide.
o = camera(2000.5, -20, 999.965 , 0, 0, 50); o.data.type, o.data.ortho_scale = "ORTHO", 2; render(OUT + "grass.png", 2048, 2048, 48)

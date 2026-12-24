"""Bunches of leaves for the game: where they are, how big, and the light each one receives."""
import os; exec(open(os.path.join(os.getcwd(), "candou.py")).read())
A = np.array(CROWN, np.float32); X, k, lit = A[:, :3], A[:, 3], A[:, 4] > 0; print("sprays", len(A), lit.mean())
cell = .85; key = np.floor(X / cell).astype(int); u, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); n = len(u)
c = np.stack([np.bincount(inv, X[:, i]) for i in range(3)], 1) / cnt[:, None]; share = np.bincount(inv, lit) / cnt
def field(P, w, s=.5):
    lo = P.min(0) - 2; dims = np.ceil((P.max(0) + 2 - lo) / s).astype(int); g = np.zeros(dims, np.float32); i = ((P - lo) / s).astype(int); np.add.at(g, tuple(i.T), w)
    for ax in range(3): g = (np.roll(g, 1, ax) + 2 * g + np.roll(g, -1, ax)) / 4
    def through(p, d, far=12):
        t = 0
        for j in np.arange(.5, far, s):
            q = ((p + np.array(d) * j - lo) / s).astype(int); ok = ((q >= 0) & (q < dims)).all(1); v = np.zeros(len(p)); v[ok] = g[tuple(q[ok].T)]; t = t + v * s
        return t
    return through
every = field(X, np.ones(len(X), np.float32)); block = field(X, np.where(lit, .3, 1.).astype(np.float32))
s_ = np.array(SUN) / np.linalg.norm(SUN)
sun_ = np.exp(-block(c, s_) * .55); sky_ = np.mean([np.exp(-every(c, d) * .4) for d in ((0, 0, 1), (.6, 0, .8), (-.6, 0, .8), (0, .6, .8), (0, -.6, .8))], 0)
print("sun", np.percentile(sun_, [10, 50, 90]), "sky", np.percentile(sky_, [10, 50, 90]), "cards", n, "median sprays", np.median(cnt))
# The ivy of the pergolas, in small bunches.
I = np.concatenate(IVY); _, first = np.unique(np.floor(I / .42).astype(int), axis=0, return_index=True); I = I[first]; r_ = np.random.default_rng(4); print("ivy", len(I))
c = np.r_[c, I]; cnt = np.r_[cnt, np.zeros(len(I))]; sun_ = np.r_[sun_, .15 + .6 * r_.random(len(I)) ** 2]; sky_ = np.r_[sky_, .35 + .4 * r_.random(len(I))]
np.savez(OUT + "crown.npz" if "OUT" in globals() else "out/crown.npz", p=c, size=np.where(cnt > 0, 1.1 + .24 * np.minimum(cnt, 6) ** .7, .75), sun=sun_, sky=sky_)

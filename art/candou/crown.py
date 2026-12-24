"""Bunches of leaves for the game: where they are, how big, and the light each one receives."""
import os; exec(open(os.path.join(os.getcwd(), "candou.py")).read())
from leaves import *
A = np.array(CROWN, np.float32); X, k, lit = A[:, :3], A[:, 3], A[:, 4] > 0; print("sprays", len(A), lit.mean())
c, inv, cnt = bunches(X, .85); n = len(c)
every = field(X, np.ones(len(X), np.float32)); block = field(X, np.where(lit, .3, 1.).astype(np.float32))
s_ = np.array(SUN) / np.linalg.norm(SUN)
sun_ = np.exp(-block(c, s_) * .55); sky_ = np.mean([np.exp(-every(c, d) * .4) for d in ABOVE], 0)
print("sun", np.percentile(sun_, [10, 50, 90]), "sky", np.percentile(sky_, [10, 50, 90]), "cards", n, "median sprays", np.median(cnt))
# The ivy of the pergolas, in small bunches.
I = np.concatenate(IVY); _, first = np.unique(np.floor(I / .42).astype(int), axis=0, return_index=True); I = I[first]; r_ = np.random.default_rng(4); print("ivy", len(I))
c = np.r_[c, I]; cnt = np.r_[cnt, np.zeros(len(I))]; sun_ = np.r_[sun_, .15 + .6 * r_.random(len(I)) ** 2]; sky_ = np.r_[sky_, .35 + .4 * r_.random(len(I))]
np.savez(OUT + "crown.npz" if "OUT" in globals() else "out/crown.npz", p=c, size=np.where(cnt > 0, 1.1 + .24 * np.minimum(cnt, 6) ** .7, .75), sun=sun_, sky=sky_)

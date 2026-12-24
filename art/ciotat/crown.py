"""Bunches of leaves for the game: where they are, how big, and the light each one receives. Their picture is the one of
the parc du Candou."""
import os; exec(open(os.path.join(os.getcwd(), "ciotat.py")).read())
from leaves import *; os.makedirs("out", exist_ok=True)
A = np.array(CROWN, np.float32); X, lit = A[:, :3], A[:, 4] > 0; c, inv, cnt = bunches(X, .72); n = len(c)
every = field(X, np.ones(len(X), np.float32)); block = field(X, np.where(lit, .3, 1.).astype(np.float32)); s_ = np.array(SUN)
sun_ = np.exp(-block(c, s_) * .5); sky_ = np.mean([np.exp(-every(c, d) * .36) for d in ABOVE], 0)
# The shrubs of the trough, at the foot of the wall.
r_ = np.random.default_rng(4); m_ = 90; B = np.c_[-1.5 + 7.8 * r_.random(m_), WALL - .4 + .3 * (r_.random(m_) - .5), .6 + .45 * r_.random(m_)]
c = np.r_[c, B]; size = np.r_[1.0 + .22 * np.minimum(cnt, 6) ** .7, np.full(m_, .62)]; sun_ = np.r_[sun_, .1 + .4 * r_.random(m_) ** 2]; sky_ = np.r_[sky_, .3 + .4 * r_.random(m_)]
print("bunches", n, "sprays in each", np.median(cnt), "sun", np.percentile(sun_, [10, 50, 90]))
np.savez("out/crown.npz", p=c, size=size, sun=sun_, sky=sky_)

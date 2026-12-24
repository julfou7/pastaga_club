"""Bunches of leaves for the game: where the light gets through a crown."""
import numpy as np
def bunches(X, cell):
    """Gathers the leaves `X` in cells. Gives the middle of each bunch, the bunch of each leaf, and how many leaves it has."""
    u, inv, cnt = np.unique(np.floor(X / cell).astype(int), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()
    return np.stack([np.bincount(inv, X[:, i]) for i in range(3)], 1) / cnt[:, None], inv, cnt
def field(P, w, s=.5, first=.5, far=12):
    """How many leaves a ray meets: `through(points, direction)`. `s`: size of a step, in metres."""
    lo = P.min(0) - 2; dims = np.ceil((P.max(0) + 2 - lo) / s).astype(int); g = np.zeros(dims, np.float32); i = ((P - lo) / s).astype(int); np.add.at(g, tuple(i.T), w)
    for ax in range(3): g = (np.roll(g, 1, ax) + 2 * g + np.roll(g, -1, ax)) / 4
    def through(p, d):
        t = 0
        for j in np.arange(first, far, s):
            q = ((p + np.array(d) * j - lo) / s).astype(int); ok = ((q >= 0) & (q < dims)).all(1); v = np.zeros(len(p)); v[ok] = g[tuple(q[ok].T)]; t = t + v * s
        return t
    return through
ABOVE = ((0, 0, 1), (.6, 0, .8), (-.6, 0, .8), (0, .6, .8), (0, -.6, .8))

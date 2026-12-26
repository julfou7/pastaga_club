"""Les os du lanceur et ce qu'ils portent. Une pose donne à chaque os un tour dans le monde (R, neutre au repos) et une place.
Tout est calculé pour toutes les images à la fois : un tableau (images, 3) par point, (images, 3, 3) par tour."""
import numpy as np
import perso  # d'abord : il montre où est corps.py
import corps

DOIGTS = ("thumb", "index", "middle", "ring", "pinky")
SENS = {"l": 1.0, "r": -1.0}  # côté des x : + vers sa gauche


def _os():
    out = [("pelvis", None), ("spine_01", "pelvis"), ("spine_02", "spine_01"), ("spine_03", "spine_02"), ("neck_01", "spine_03"), ("head", "neck_01"),
           ("eye_l", "head"), ("eye_r", "head"), ("ventre", "pelvis")]
    for s in ("_l", "_r"):
        out += [("clavicle" + s, "spine_03"), ("upperarm" + s, "clavicle" + s), ("upperarm_tw" + s, "upperarm" + s), ("lowerarm" + s, "upperarm_tw" + s),
                ("lowerarm_tw1" + s, "lowerarm" + s), ("lowerarm_tw2" + s, "lowerarm" + s), ("hand" + s, "lowerarm" + s)]
        out += [(f"{d}_0{k}{s}", f"{d}_0{k - 1}{s}" if k > 1 else "hand" + s) for d in DOIGTS for k in (1, 2, 3)]
        out += [("thigh" + s, "pelvis"), ("calf" + s, "thigh" + s), ("foot" + s, "calf" + s), ("ball" + s, "foot" + s)]
    return out


OS = [n for n, _ in _os()]
PARENT = dict(_os())
NUM = {n: i for i, n in enumerate(OS)}


# ---- petits outils, une ligne par image

def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def dot(a, b):
    return (np.asarray(a) * np.asarray(b)).sum(-1, keepdims=True)


def tour(axe, a):
    """Tour d'angle `a` (radians) autour de `axe`."""
    a = np.atleast_1d(np.asarray(a, float))
    u = np.broadcast_to(unit(axe), (len(a), 3)) if np.ndim(axe) == 1 else unit(axe)
    a = np.broadcast_to(a, (len(u),))
    x, y, z = u.T
    c, s = np.cos(a), np.sin(a)
    t = 1 - c
    return np.stack([np.stack([c + x * x * t, x * y * t - z * s, x * z * t + y * s], -1), np.stack([y * x * t + z * s, c + y * y * t, y * z * t - x * s], -1),
                     np.stack([z * x * t - y * s, z * y * t + x * s, c + z * z * t], -1)], -2)


def cadre(d, p):
    """Repère dont le premier axe suit `d`, le deuxième va vers `p`."""
    d = unit(d)
    p = unit(p - d * dot(p, d))
    return np.stack([d, p, np.cross(d, p)], -1)


def vise(d0, p0, d1, p1):
    """Le tour qui mène la direction `d0` (et son appui `p0`) sur `d1` (et `p1`)."""
    return cadre(d1, p1) @ np.swapaxes(cadre(d0, p0), -1, -2)


def mul(R, v):
    return np.einsum("...ij,...j->...i", R, v)


def quat(R):
    """Tours vers quaternions (x, y, z, w), sans saut d'une image à l'autre."""
    m = R.reshape(-1, 3, 3)
    k = np.stack([m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], m[:, 1, 1] - m[:, 0, 0] - m[:, 2, 2], m[:, 2, 2] - m[:, 0, 0] - m[:, 1, 1], m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], -1)
    i = k.argmax(-1)
    q = np.empty((len(m), 4))
    b = np.sqrt(np.maximum(k.max(-1) + 1, 1e-12)) / 2
    d = 0.25 / b
    a = {(0, 1): m[:, 0, 1] + m[:, 1, 0], (0, 2): m[:, 0, 2] + m[:, 2, 0], (1, 2): m[:, 1, 2] + m[:, 2, 1], (0, 3): m[:, 2, 1] - m[:, 1, 2], (1, 3): m[:, 0, 2] - m[:, 2, 0], (2, 3): m[:, 1, 0] - m[:, 0, 1]}
    for c in range(4):
        q[:, c] = np.where(i == c, b, 0)
        for o in range(4):
            if o != c:
                q[:, c] += np.where(i == o, a[(min(c, o), max(c, o))] * d, 0)
    q = q.reshape(R.shape[:-2] + (4,))
    if q.ndim == 2:
        for t in range(1, len(q)):
            if q[t] @ q[t - 1] < 0:
                q[t] *= -1
    return q


def depuis(q):
    x, y, z, w = np.moveaxis(unit(q), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def entre(A, B, k):
    """À mi-chemin entre deux tours : k=0 donne A, 1 donne B."""
    q, r = quat(A), quat(B)
    r = np.where(dot(q, r) < 0, -r, r)
    return depuis(q * (1 - np.reshape(k, (-1, 1))) + r * np.reshape(k, (-1, 1)))


def vrille(R, axe):
    """La part de `R` qui tourne autour de `axe` (angle)."""
    q = quat(R)
    return 2 * np.arctan2(dot(q[..., :3], unit(axe))[..., 0], q[..., 3])


class Squelette:
    def __init__(self, v=None):
        self.v = perso.points() if v is None else v
        j = corps.joints(self.v)
        J = {}
        for n in OS:
            if n in j:
                J[n] = j[n][0]
        for s in ("_l", "_r"):
            J["upperarm_tw" + s] = J["upperarm" + s]
            J["lowerarm_tw1" + s] = J["lowerarm_tw2" + s] = J["lowerarm" + s]
        J["eye_l"], J["eye_r"] = self.v[14598:14670].mean(0), self.v[14670:14742].mean(0)
        w = self.v[:perso.BODY]
        bas = J["pelvis"][2] + 0.09
        J["ventre"] = np.array([0, w[np.abs(w[:, 2] - bas) < 0.03][:, 1].min() + 0.06, bas])
        self.J, self.bout = J, {n: j[n][1] for n in j}
        self.haut = w[:, 2].max()
        # Longueurs et repères au repos
        self.bras = {s: (np.linalg.norm(J["lowerarm_" + s] - J["upperarm_" + s]), np.linalg.norm(J["hand_" + s] - J["lowerarm_" + s])) for s in "lr"}
        self.jambe = {s: (np.linalg.norm(J["calf_" + s] - J["thigh_" + s]), np.linalg.norm(J["foot_" + s] - J["calf_" + s])) for s in "lr"}
        self.main = {}
        for s in "lr":
            long = unit(J["middle_01_" + s] - J["hand_" + s])
            large = unit(J["index_01_" + s] - J["pinky_01_" + s])
            paume = np.cross(long, large) * SENS[s]
            self.main[s] = (long, unit(paume - long * dot(paume, long)))  # vers les doigts, puis hors de la paume

    # ---- la peau

    def poids(self, w0):
        """Des poids de MakeHuman (sur ses os) à ceux du lanceur : le bras et l'avant-bras se vrillent peu à peu."""
        names = corps.rig()[0]
        n = len(w0)
        out = np.zeros((n, len(OS)), np.float32)
        for i, b in enumerate(names):
            if b in NUM:
                out[:, NUM[b]] += w0[:, i]
            elif w0[:, i].max() > 0:
                out[:, NUM["pelvis"]] += w0[:, i]
        return out

    def vriller(self, w, q):
        """Partage le poids du bras et de l'avant-bras selon la place du point `q` le long de l'os."""
        w = w.copy()
        for s in "lr":
            for a, b, parts in (("upperarm_", "lowerarm_", ("upperarm_", "upperarm_tw_")), ("lowerarm_", "hand_", ("lowerarm_", "lowerarm_tw1_", "lowerarm_tw2_"))):
                A, B = self.J[a + s], self.J[b + s]
                t = np.clip((q - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1)
                k = w[:, NUM[a + s]].copy()
                if len(parts) == 2:
                    t = np.clip((t - 0.1) / 0.75, 0, 1)
                    parts_k = (1 - t, t)
                else:
                    t = np.clip((t - 0.12) / 0.8, 0, 1)
                    parts_k = (np.clip(1 - 2 * t, 0, 1), 1 - np.abs(2 * t - 1), np.clip(2 * t - 1, 0, 1))
                for p, kk in zip(parts, parts_k):
                    w[:, NUM[p + s]] = k * kk
        return w

    def ventre(self, w, q):
        """Un os de plus pour le ventre, qui a son propre poids : il suit avec un léger retard."""
        J = self.J["ventre"]
        d = (q - J) / np.array([0.17, 0.13, 0.15])
        k = np.exp(-(d ** 2).sum(1) * 1.1) * (q[:, 1] < J[1] + 0.1)
        tronc = w[:, [NUM[b] for b in ("pelvis", "spine_01", "spine_02", "spine_03")]].sum(1)
        k = 0.85 * k * tronc
        w = w * (1 - k[:, None])
        w[:, NUM["ventre"]] += k
        return w

    def peau(self, ids=None):
        """Poids des points du corps (ou de `ids`)."""
        ids = np.arange(perso.BODY) if ids is None else ids
        w = self.poids(corps.rig()[2][ids])
        q = self.v[ids]
        w = self.ventre(self.vriller(w, q), q)
        return w / np.maximum(w.sum(1, keepdims=True), 1e-6)

    # ---- une pose

    def place(self, R, bassin, pousse=None):
        """Où vont les os quand on connaît leurs tours. `pousse` : décalage du ventre."""
        at = {"pelvis": bassin}
        for n in OS[1:]:
            p = PARENT[n]
            at[n] = at[p] + mul(R[p], self.J[n] - self.J[p])
        if pousse is not None:
            at["ventre"] = at["ventre"] + pousse
        return at

    def suivre(self, R, at, q, w, k):
        """La peau à l'image `k` : poids mélangés, comme la carte graphique le fera."""
        out = np.zeros_like(q, float)
        for i, n in enumerate(OS):
            c = w[:, i:i + 1]
            if c.max() > 0:
                out += c * ((q - self.J[n]) @ R[n][k].T + at[n][k])
        return out


def deux_os(racine, but, a, b, pole):
    """Coude ou genou : où il se place, et où la main ou la cheville arrive vraiment."""
    d = but - racine
    n = np.linalg.norm(d, axis=-1, keepdims=True)
    m = np.clip(n, abs(a - b) + 0.02, (a + b) * 0.9985)
    d = d / np.maximum(n, 1e-9)
    p = unit(pole - d * dot(pole, d))
    k = (m * m + a * a - b * b) / (2 * m)
    coude = racine + d * k + p * np.sqrt(np.maximum(a * a - k * k, 0))
    return coude, racine + d * m

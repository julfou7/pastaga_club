"""La tête de quelqu'un, vue par son coiffeur : où est le crâne dans chaque direction, où commencent les cheveux, où pousse la barbe.
peau.py y lit ce qu'il peint sous les cheveux, coiffer.py où il les plante, et où il pose les chapeaux et les lunettes."""
import numpy as np
import corps
import perso
from sculpte import Reperes, lisse
from squelette import unit

PAS = 2.0  # degrés entre deux directions

# La lisière des cheveux : à chaque azimut (0 devant, 90 l'oreille, 180 la nuque), sa hauteur au-dessus des yeux, en mètres.
# « o » : comptée depuis le haut de l'oreille.
LISIERES = {
    "femme": ((0, 0.054), (18, 0.056), (36, 0.051), (50, 0.036), (57, 0.016), (63, -0.004), (74, -0.012), (80, "o", -0.019), (92, "o", -0.015), (106, "o", -0.020), (116, -0.022), (124, -0.048), (140, -0.066), (180, -0.072)),
    "homme": ((0, 0.064), (18, 0.067), (32, 0.068), (43, 0.052), (52, 0.038), (57, 0.016), (64, -0.018), (74, -0.030), (80, "o", -0.021), (92, "o", -0.017), (106, "o", -0.022), (116, -0.022), (124, -0.046), (140, -0.060), (180, -0.066)),
}
# Quand le dessus est dégarni : jusqu'où montent les cheveux qui restent.
COURONNE = ((0, -0.03), (40, 0.0), (55, 0.030), (75, 0.058), (105, 0.066), (140, 0.056), (180, 0.044))


class Crane:
    def __init__(self, sq):
        self.v = b = sq.v[:perso.BODY]
        self.r = r = Reperes(sq.v)
        self.oeil = e = (r.oeil["l"] + r.oeil["r"]) / 2
        gauche, droite = (perso.oreille(c)[:perso.BODY] for c in "lr")
        nu, o = ~(gauche | droite), b[gauche]
        self.oreille = {"haut": o[:, 2].max() - e[2], "devant": b[perso.oreille("l", 0.99)[:perso.BODY], 1].min(), "derriere": o[:, 1].max(), "large": o[:, 0].max()}
        k = nu & (np.abs(b[:, 2] - e[2] - 0.05) < 0.012)
        self.O = np.array([0, (b[k, 1].min() + b[k, 1].max()) / 2, e[2] + 0.02])  # le milieu du crâne
        garde = nu & (b[:, 2] > r.menton[2] - 0.09) & (np.abs(b[:, 0]) < 0.12)
        f = [[i for i, _ in q] for q in corps.base()[2]["body"]]
        f = np.array([[q[0], q[a], q[a + 1]] for q in f for a in range(1, len(q) - 1)])
        self.f = f[garde[f].all(1)]
        self.r_ = self._rayons()

    def _rayons(self):
        """La distance du milieu du crâne à la peau, sans les oreilles, dans toutes les directions."""
        az, el = np.radians(np.arange(-180, 180, PAS)), np.radians(np.arange(-80, 90.1, PAS))
        E, A = np.meshgrid(el, az, indexing="ij")
        D = self.direction(A.ravel(), E.ravel())
        # Une direction s'écrit avec les trois coins de chaque triangle : tous positifs, elle le traverse
        M = np.linalg.pinv(np.swapaxes(self.v[self.f] - self.O, 1, 2))
        M = np.concatenate([M[:, 0], M[:, 1], M[:, 2]]).T.astype(np.float32)
        out = np.full(len(D), np.nan)
        for i in range(0, len(D), 1500):
            k = (D[i:i + 1500].astype(np.float32) @ M).reshape(-1, 3, len(self.f))
            s = k.sum(1)
            t = np.where((k.min(1) > -1e-5 * np.abs(s)) & (s > 1), 1 / np.maximum(s, 1), 0).max(1)
            out[i:i + 1500] = np.where(t > 0, t, np.nan)
        r = out.reshape(E.shape)
        # Là où manquent les oreilles, la moyenne des voisins, de proche en proche
        vide = np.isnan(r)
        x = np.where(vide, np.nanmean(r), r)
        for _ in range(400):
            m = (np.roll(x, 1, 1) + np.roll(x, -1, 1) + np.concatenate([x[:1], x[:-1]]) + np.concatenate([x[1:], x[-1:]])) / 4
            x = np.where(vide, m, r)
        for _ in range(2):  # les facettes du maillage
            m = (np.roll(x, 1, 1) + np.roll(x, -1, 1) + np.concatenate([x[:1], x[:-1]]) + np.concatenate([x[1:], x[-1:]])) / 4
            x = np.maximum(x, 0.5 * x + 0.5 * m)
        return x

    @staticmethod
    def direction(az, el):
        """L'azimut tourne de devant (0) vers sa gauche ; l'élévation monte."""
        return np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)

    def rayon(self, d):
        d = unit(d)
        x = (np.degrees(np.arctan2(d[..., 0], -d[..., 1])) + 180) / PAS
        y = np.clip((np.degrees(np.arcsin(np.clip(d[..., 2], -1, 1))) + 80) / PAS, 0, len(self.r_) - 1.001)
        n = self.r_.shape[1]
        i, j = y.astype(int), np.floor(x).astype(int)
        u, w = y - i, x - j
        j, k = j % n, (j + 1) % n
        R = self.r_
        return (R[i, j] * (1 - w) + R[i, k] * w) * (1 - u) + (R[i + 1, j] * (1 - w) + R[i + 1, k] * w) * u

    def poser(self, d, haut=0.0):
        """Le point du crâne dans la direction `d`, et `haut` au-dessus."""
        d = unit(d)
        return self.O + d * (self.rayon(d) + haut)[..., None]

    def hors(self, p):
        """De combien un point dépasse du crâne (négatif : dedans), compté depuis le milieu."""
        q = p - self.O
        return np.linalg.norm(q, axis=-1) - self.rayon(q)

    def vers(self, depuis, d, loin=0.3):
        """En partant d'un point à l'intérieur dans la direction `d` : à quelle distance on sort."""
        d = unit(d)
        a, b = np.zeros(d.shape[:-1]), np.full(d.shape[:-1], loin)
        for _ in range(24):
            m = (a + b) / 2
            dehors = self.hors(depuis + d * m[..., None]) > 0
            a, b = np.where(dehors, a, m), np.where(dehors, m, b)
        return (a + b) / 2

    # ---- cheveux et barbe

    def ligne(self, points, azimut):
        a = [p[0] for p in points]
        h = [p[1] if len(p) == 2 else self.oreille["haut"] + p[2] for p in points]
        fin = np.arange(0, 181, 1.0)
        y = np.interp(fin, a, h)
        for _ in range(3):
            y = np.convolve(np.r_[y[3:0:-1], y, y[-2:-5:-1]], [0.1, 0.2, 0.25, 0.25, 0.2], "same")[3:-3]
        return np.interp(np.abs(azimut), fin, y)

    def azimut(self, p):
        return np.degrees(np.arctan2(p[..., 0], -(p[..., 1] - self.O[1])))

    def dedans(self, p, genre="homme", couronne=False):
        """À quelle distance du bord des cheveux est chaque point, en mètres : positif dans les cheveux."""
        a, z = self.azimut(p), p[..., 2] - self.oeil[2]
        d = z - self.ligne(LISIERES[genre], a)
        # Devant l'oreille la lisière descend à pic : l'écart se compte aussi en travers
        pente = np.abs(self.ligne(LISIERES[genre], np.abs(a) + 1.5) - self.ligne(LISIERES[genre], np.maximum(np.abs(a) - 1.5, 0))) / 0.0042
        d = d / np.sqrt(1 + pente ** 2)
        return np.minimum(d, self.ligne(COURONNE, a) - z) if couronne else d

    def barbe(self, p):
        """Où pousse la barbe, de 0 à 1 : des pattes au menton, et sous la mâchoire. Jamais derrière l'oreille."""
        x, y, z = np.moveaxis(p, -1, 0)
        e, r = self.oeil[2], self.r
        s = np.clip((y + 0.04) / -0.095, 0, 1)
        ligne = (e - 0.014) * (1 - s) + (r.aile["l"][2] - 0.0135) * s - 0.014 * np.sin(np.pi * s) + 0.026 * lisse(0.022, 0.006, self.oreille["devant"] - y)  # près de l'oreille elle monte rejoindre les pattes
        fond = self.oreille["devant"] + 0.006 - 0.012 * np.clip((e - 0.05 - z) / 0.06, 0, 1)
        dessous = r.menton[2] - 0.040 + 0.050 * lisse(-0.080, -0.025, y)  # sa limite dans le cou suit la mâchoire
        return lisse(-0.002, 0.013, ligne - z) * lisse(-0.006, 0.012, z - dessous) * lisse(0.004, -0.007, y - fond)

    def moustache(self, p, demi):
        """Où pousse la moustache, de 0 à 1 : entre le nez et la lèvre, un peu plus bas sur les côtés. `demi` : sa demi-largeur."""
        x, y, z = np.moveaxis(p, -1, 0)
        r, e = self.r, np.abs(x) / demi
        haut, bas = (r.aile["l"][2] + r.aile["r"][2]) / 2 - 0.0040, (r.bouche["l"][2] + r.bouche["r"][2]) / 2 + 0.0048
        return lisse(1.08, 0.88, e) * lisse(-0.0030, 0.0010, z - bas + 0.005 * e ** 2) * lisse(0.0030, -0.0010, z - haut + 0.004 * e ** 2) * (y < r.bouche["l"][1] + 0.008)

    def levres(self, p, plus=0.0):
        """1 sur les lèvres, 0 à côté."""
        r = self.r
        m = (r.bouche["l"] + r.bouche["r"]) / 2
        demi = abs(r.bouche["l"][0]) + plus
        ourlet = np.sqrt(np.clip(1 - (p[..., 0] / demi) ** 2, 0, 1))
        return lisse(1.15, 0.85, np.abs(p[..., 2] - m[2] + 0.0008) / np.maximum((0.0072 + plus) * ourlet, 1e-4)) * (p[..., 1] < m[1] + 0.006)

"""Coud et range les bas de bas.py : ourlets, bords-côtes, poches, coutures, puis le relief et le paquet du jeu.
python habiller_bas.py dossier_des_coupes ../../public/lanceur/habits [coupes]   puis : node loin.mjs ../../public/lanceur/habits
La couleur n'est pas ici : le jeu la peint sur le patron (lib/peinture-bas.js), d'après lib/garde-robe-bas.mjs."""
import sys
import numpy as np
from alleger import proches
from apercu import C
from couture import loin
from habiller import COTE, JEU, Feuille2, Piece, images, paquet
from joueurs import Lu
from sculpte import bruit, lisse
from squelette import OS, Squelette

LEG = ("jambe_g", "jambe_d")
SOL = 0.03  # sur la feuille, la hauteur du sol


def monter(d, pas=1):
    """Un point sur `pas` : le vêtement léger est exactement le vêtement fin, vu de plus loin. La feuille : la jambe gauche à gauche,
    la droite à droite, le côté au milieu de chacune, l'avant à gauche pour l'une et à droite pour l'autre."""
    num, U, i0 = d["num"], d["plat"], int(d["i0"])
    R, C_ = U.shape[:2]
    rangs = sorted({*range(i0, R, pas), *range(i0, -1, -pas), 0, R - 1})
    cols = list(range(0, C_, pas))
    src, uv, f, uf, piece = [], [], [], [], []
    lieu = {}
    bas = float(d["bas"])
    for s in (0, 1):
        for a, i in enumerate(rangs):
            for b, j in enumerate(cols):
                lieu[s, a, b] = len(src)
                src.append(num[s, i, j])
                u, z = U[i, j]
                uv.append([(0.377 if s == 0 else 1.123) + (u if s == 0 else -u), z - bas + SOL])
        for a in range(len(rangs) - 1):
            for b in range(len(cols) - 1):
                q = [(a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1)]
                q = [lieu[(s, *x)] for x in (q if s == 0 else q[::-1])]
                # La diagonale qui casse le moins
                p = d["v"][[src[k] for k in q]]
                q = q if np.linalg.norm(p[0] - p[2]) < np.linalg.norm(p[1] - p[3]) else q[1:] + q[:1]
                uf += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
                piece += [s, s]
    src, uf = np.array(src), np.array(uf)
    utile, inv = np.unique(src, return_inverse=True)
    return {"v": d["v"][utile], "w": d["w"][utile], "f": inv[uf], "src": inv, "uf": uf, "uv": np.array(uv) / COTE, "piece": np.array(piece), "patron": COTE}


def suivre(V, h):
    """Trois points de la peau du jeu, jamais ceux d'un bras qui pend à côté."""
    b = Lu(JEU + "corps.bin")
    Q, m = b.reels("peau.points") @ C, b.entiers("peau.normales") / 127 @ C
    ok = np.flatnonzero((np.abs(Q[:, 0]) < np.interp(Q[:, 2], [0.6, 1.0], [0.27, 0.20])) & (Q[:, 2] < 1.15))
    n = normales_de(V, h)
    qui, part = np.zeros((len(V), 6), int), np.zeros((len(V), 6))
    for a in range(0, len(V), 2000):
        p = V[a:a + 2000]
        j, d = proches(p, Q[ok], 14)
        j = ok[j]
        d = d + 0.0012 * np.clip(0.3 - np.einsum("pc,pkc->pk", n[a:a + 2000], m[j]), 0, 1.3) + 0.05 * (Q[j][..., 0] * p[:, :1] < -0.0002)
        o = np.argsort(d, 1)[:, :3]
        qui[a:a + 2000, 3:] = np.take_along_axis(j, o, 1)
        w = 1 / (np.take_along_axis(d, o, 1) + 2e-4)
        part[a:a + 2000, 3:] = w / w.sum(1, keepdims=True)
    return qui, part


def normales_de(V, h):
    return h._n


class Dessin:
    """Où l'on est sur une jambe : `a`, depuis le côté, vers l'arrière (+) ; `z`, la hauteur au-dessus du sol, au repos."""

    def __init__(self, F, bas):
        s = np.where(F.piece == 0, 1.0, -1.0)
        self.F, self.a, self.z = F, (F.x - np.where(F.piece == 0, 0.377, 1.123)) * s, F.y - SOL + bas

    def poche(self, dd, relief=0.0016, ombre=0.36, double=True, zone=True):
        """Une pièce rapportée : `dd` la distance au bord, positive dedans."""
        F = self.F
        F.H += relief * lisse(-0.0008, 0.0010, dd)
        F.clair *= 1 - ombre * np.exp(-(((dd + 0.0009) / 0.0013) ** 2))
        F.piqure(dd - 0.0035, F.x + F.y)
        if double:
            F.piqure(dd - 0.0085, F.x + F.y)
        if zone:
            F.zone[:, 1] = np.maximum(F.zone[:, 1], lisse(-0.0004, 0.0004, dd))

    def ligne(self, p, q):
        """La distance à un trait droit, d'un point (a, z) à un autre."""
        p, q = np.array(p), np.array(q)
        r = np.stack([self.a, self.z], -1) - p
        t = np.clip(r @ (q - p) / ((q - p) @ (q - p)), 0, 1)
        return np.linalg.norm(r - t[:, None] * (q - p), axis=1)

    def boite(self, a0, a1, z0, z1):
        return np.minimum(np.minimum(self.a - a0, a1 - self.a), np.minimum(self.z - z0, z1 - self.z))


def ourlet(D, bas, haut=0.022, double=False):
    F = D.F
    F.piqure(bas - haut, F.x)
    if double:
        F.piqure(bas - haut - 0.0045, F.x + 0.0017)
    F.H += 0.0005 * lisse(haut + 0.0015, haut - 0.0005, bas)
    F.zone[:, 0] = np.maximum(F.zone[:, 0], lisse(haut + 0.0004, haut - 0.0004, bas))


def cote(D, d, haut, pas=0.0044):
    F = D.F
    k = lisse(haut + 0.0006, haut - 0.0006, d)
    c = np.sin(F.x * 2 * np.pi / pas)
    F.zone[:, 0] = np.maximum(F.zone[:, 0], k)
    F.H += k * (0.0011 * np.clip(c * 1.5, -1, 1) - 0.0004)
    F.clair *= 1 - k * 0.20 * lisse(0.1, -0.9, c)
    F.fente(d - haut, 0.0011, 0.0013, 0.36)
    F.piqure(d - haut - 0.004, F.x)


def cotes_du_cote(D, haut, double):
    """La couture du côté, et une surpiqûre."""
    F = D.F
    F.fente(D.a, 0.0007, 0.0012, 0.28)
    F.piqure(D.a - 0.004, F.y)
    if double:
        F.piqure(D.a - 0.0085, F.y)


def biais(D, haut):
    """Une poche en biais, devant."""
    d = D.ligne((-0.105, haut - 0.035), (-0.012, haut - 0.165))
    D.F.fente(d, 0.0014, 0.0013, 0.45)
    D.F.piqure(d - 0.005, D.F.x + D.F.y)
    D.F.piqure(d - 0.010, D.F.x + D.F.y)


def jogging(D, bas, haut, serre):
    if serre:
        cote(D, bas, serre)
    else:
        ourlet(D, bas, 0.02, True)
    cotes_du_cote(D, haut, False)
    biais(D, haut)


def ville(D, bas, haut, serre):
    ourlet(D, bas, 0.030 if D.z.min() > 0.3 else 0.024)
    cotes_du_cote(D, haut, True)
    biais(D, haut)
    # Deux poches derrière, une patte et son bouton
    dd = D.boite(0.085, 0.205, haut - 0.215, haut - 0.085)
    dd = np.minimum(dd, D.z - (haut - 0.215) - 0.16 * np.abs(D.a - 0.145) * (D.z < haut - 0.19) * 0)
    D.poche(dd)


def cargo(D, bas, haut, serre):
    ville(D, bas, haut, serre)
    F = D.F
    z0, z1 = 0.555, 0.745
    dd = D.boite(-0.082, 0.082, z0, z1)
    D.poche(dd, 0.0032, 0.5)
    F.H += 0.0014 * lisse(0.010, 0.0, np.abs(D.a)) * (dd > 0) * (D.z < z1 - 0.06)
    F.fente(np.where(dd > 0.002, np.abs(D.a) - 0.011, 1.0), 0.0006, 0.0011, 0.3)
    # Le rabat, deux pressions
    r = D.boite(-0.087, 0.087, z1 - 0.052, z1 + 0.006)
    F.H += 0.0024 * lisse(-0.0008, 0.0010, r)
    F.clair *= 1 - 0.45 * np.exp(-(((r + 0.0012) / 0.0018) ** 2))
    F.piqure(r - 0.004, F.x + F.y)
    F.zone[:, 1] = np.maximum(F.zone[:, 1], lisse(-0.0004, 0.0004, r))
    for x in (-0.055, 0.055):
        k = np.hypot(D.a - x, D.z - (z1 - 0.034))
        F.H += 0.0014 * lisse(0.0068, 0.0052, k)
        F.zone[:, 2] = np.maximum(F.zone[:, 2], lisse(0.0068, 0.0060, k))
        F.clair *= 1 - 0.3 * np.exp(-(((k - 0.0070) / 0.0010) ** 2))
    # Les pinces du genou
    if D.z.min() < 0.3:
        for z in (0.46, 0.50):
            F.piqure(np.where(np.abs(D.a) < 0.13, D.z - z, 1.0), F.x)


FAIRE = {"jogging": jogging, "short": jogging, "pantalon": ville, "bermuda": ville, "cargo": cargo}

if __name__ == "__main__":
    src, sortie, noms = sys.argv[1], sys.argv[2], sys.argv[3:] or list(FAIRE)
    sq = Squelette()
    for nom in noms:
        d, N = dict(np.load(f"{src}/{nom}.npz")), 2048
        l, fin = monter(d, 2), monter(d)
        q = lambda e: (np.zeros(2), (e[0], e[1], e[2] - e[0], e[3] - e[1]))
        boites = {}
        for s in (0, 1):
            u = l["uv"][np.unique(l["uf"][l["piece"] == s])] * COTE
            boites[s] = q((*u.min(0), *u.max(0)))
        h = Piece(l, sq, boites, {"bas": float(d["bas"]), "manche": 2, "ouvert": False})
        for i, b in enumerate(h.bords):
            if i != h.i_haut:  # la taille est sous le haut : un bord retourné y percerait
                h.ourler(b, fin=True)
        F = Feuille2(h, N)
        F.plis_fins(fin)
        P = F.P
        fro = bruit(P, 30, 3, 3)
        c = F.coutures()
        F.H += 0.00045 * fro * np.exp(-((c / 0.011) ** 2))
        F.fente(c, 0.0006, 0.0012, 0.26)
        F.piqure(c - 0.0052, F.x + F.y, 0.00014)
        bas = F.champ(np.min([loin(h.v, h.v[b]) for i, b in enumerate(h.bords) if i != h.i_haut], 0))
        haut = float(d["haut"])
        D = Dessin(F, float(d["bas"]))
        FAIRE[nom](D, bas, haut, float(d["serre"]))
        cote(D, np.maximum(haut - D.z, 0), 0.038, 0.006)
        images("bas-" + nom, h, F, fro, sortie, N)
        h.finir()
        V, h._n = h.poser(h.v)
        paquet("bas-" + nom, h, V, h._n, sortie, {LEG[s]: b for s, (_, b) in boites.items()}, {LEG[s]: [0.377 if s == 0 else 1.123, round(SOL - float(d["bas"]), 4), 1 - 2 * s] for s in (0, 1)}, suivre(V, h))

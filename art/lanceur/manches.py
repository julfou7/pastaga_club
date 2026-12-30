"""Les manches du polo dans un geste dont le tissu n'a pas été simulé : elles suivent le bras au lieu de garder les plis de `tire`,
faits pour un autre bras. On cherche les doses des plis (tissu.py, alleger.py) qui posent chaque manche autour de son bras."""
import numpy as np

lisse = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
PLIS, ZONES = 24, {"l": 0, "r": 1}  # par point ; la manche de chaque côté est une zone du polo
PRUDENCE = 3e4  # des doses petites plutôt qu'une manche parfaite


def voisins(P, nom):
    """Une table prédite par les points voisins : l'inverse de `Paquet.entiers(voisins=...)` (alleger.py), comme lib/tables.mjs."""
    T = P.tete["tables"][nom]
    n, c = T["forme"]
    faces = P.entiers(nom.split(".")[0] + ".faces")
    pres = [set() for _ in range(n)]
    for a, b, d in faces:
        for i, j in ((a, b), (b, d), (d, a)):
            pres[max(i, j)].add(min(i, j))
    b = np.frombuffer(P.octets(nom), np.uint8).astype(np.int64)
    z = b if T["genre"][1] == "1" else b[:n * c] | b[n * c:] << 8
    e = ((z >> 1) ^ -(z & 1)).reshape(c, n).T
    genre = {"i1": np.int8, "u1": np.uint8, "i2": np.int16, "u2": np.uint16}[T["genre"]]
    out = np.zeros((n, c), np.int64)
    for i in range(n):
        avant = out[list(pres[i])].sum(0) // len(pres[i]) if pres[i] else out[i - 1] if i else 0
        out[i] = (avant + e[i]).astype(genre)
    return out


class Manches:
    def __init__(self, P, J, os, C):
        """`P` : le paquet du polo, `J` : les os au repos, `os` : leurs noms dans l'ordre, `C` : du monde de geste.py à celui du jeu."""
        T = P.tete["tables"]["polo.points"]
        lire = lambda q: voisins(P, "polo." + q) if "voisins" in P.tete["tables"]["polo." + q] else P.entiers("polo." + q)
        points = lire("points") * np.array(T["pas"]) + np.array(T.get("bas", 0))
        poids, qui = lire("poids").astype(float), lire("os")
        poids /= poids.sum(1, keepdims=True)
        zones, plis = lire("zones") / 255, lire("plis_p").reshape(len(points), PLIS, 3).astype(float)
        self.os, self.C, self.J = os, C, np.array([C @ J[o] for o in os])
        self.cote = {}
        for s, z in ZONES.items():
            S = np.flatnonzero(zones[:, z] > 0.02)
            e, tw, co = (os.index(o + s) for o in ("upperarm_", "upperarm_tw_", "lowerarm_"))
            axe = self.J[co] - self.J[e]
            axe /= np.linalg.norm(axe)
            v = points[S] - self.J[e]
            long = v @ axe
            X = (plis[S] * zones[S, z][:, None, None]).transpose(0, 2, 1).reshape(-1, PLIS)
            self.cote[s] = dict(e=e, tw=tw, axe=axe, v=v, p=points[S], qui=qui[S], poids=poids[S], bras=lisse(-0.02, 0.13, long), vrille=0.5 * lisse(-0.03, 0.16, long),
                                pose=np.linalg.solve(X.T @ X + PRUDENCE * np.eye(PLIS), X.T))

    def doses(self, R, at):
        """Une ligne par image : les doses de la manche gauche, puis celles de la droite."""
        C, n = self.C, len(at["pelvis"])
        M = np.stack([C @ R[o] @ C.T for o in self.os], 1)
        A = np.stack([at[o] @ C.T for o in self.os], 1)
        out = np.zeros((n, 2 * PLIS))
        for z, s in enumerate("lr"):
            q = self.cote[s]
            a = q["axe"]
            K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
            for i in range(n):
                Mv = np.einsum("nkij,nk->nij", M[i][q["qui"]], q["poids"])
                base = ((np.einsum("nkij,nkj->nki", M[i][q["qui"]], q["p"][:, None] - self.J[q["qui"]]) + A[i][q["qui"]]) * q["poids"][..., None]).sum(1)
                # La vrille du bras, dont la manche ne prend que la moitié
                rel = M[i, q["e"]].T @ M[i, q["tw"]]
                th = np.arctan2(a @ [rel[2, 1] - rel[1, 2], rel[0, 2] - rel[2, 0], rel[1, 0] - rel[0, 1]], np.trace(rel) - 1) * q["vrille"]
                tourne = np.eye(3) + np.sin(th)[:, None, None] * K + (1 - np.cos(th))[:, None, None] * (K @ K)
                bras = np.einsum("ij,njk,nk->ni", M[i, q["e"]], tourne, q["v"]) + A[i, q["e"]]
                manque = np.einsum("nij,nj->ni", np.linalg.pinv(Mv, rcond=0.2), (bras - base) * q["bras"][:, None])
                out[i, z * PLIS:(z + 1) * PLIS] = q["pose"] @ manque.ravel()
        return out

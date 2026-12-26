"""Ce que la page de contrôle lit : le corps nu et les gestes. python apercu.py dossier"""
import json, os, sys
import numpy as np
import perso
import corps
from squelette import NUM, OS, PARENT, Squelette, quat
from geste import GESTES, Mains

C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # Blender (z en haut) vers three (y en haut)


def tourne(q):
    return np.stack([q[..., 0], q[..., 2], -q[..., 1], q[..., 3]], -1)


def ecrire(chemin, tables, plus=None):
    """Un fichier : l'en-tête en JSON, puis les tableaux bout à bout."""
    tete, brut = {"tables": {}, **(plus or {})}, b""
    for nom, a in tables.items():
        a = np.ascontiguousarray(a)
        tete["tables"][nom] = [len(brut), list(a.shape), a.dtype.str[1:]]
        brut += a.tobytes() + b"\0" * (-a.nbytes % 4)
    j = json.dumps(tete).encode()
    j += b" " * (-len(j) % 4)
    open(chemin, "wb").write(np.uint32([len(j)]).tobytes() + j + brut)


def quatre(w, n=4):
    """Les quatre os les plus forts de chaque point."""
    i = np.argsort(-w, 1)[:, :n]
    k = np.take_along_axis(w, i, 1)
    return i.astype(np.uint16), (k / k.sum(1, keepdims=True)).astype(np.float32)


def gestes(sq, dossier, pas=2):
    m = Mains(sq)
    for nom, f in GESTES.items():
        g = f(sq, m)
        k = slice(None, None, pas)
        q = np.stack([tourne(quat(g["R"][o]))[k] for o in OS], 1)
        at = np.stack([(g["at"][o] @ C.T)[k] for o in OS], 1)
        tables = {"t": g["t"][k].astype("<f4"), "tours": q.astype("<f4"), "places": at.astype("<f4"), "boule": (g["boule"] @ C.T)[k].astype("<f4"), "boule_g": (g["boule_g"] @ C.T)[k].astype("<f4")}
        tables.update({"mine_" + n: v[k].astype("<f4") for n, v in g["mines"].items()})
        ecrire(f"{dossier}/{nom}.bin", tables, {"impact": float(g["impact"]), "os": OS})
        i = int(np.argmin(np.abs(g["t"])))
        print("%-7s lâcher à %.2f m, bras %.1f m/s vers %.0f°, il faut %.1f m/s, arrivée après %.2f s" % (
            nom, g["boule"][i, 2], np.linalg.norm(g["bras"]), np.degrees(np.arctan2(g["bras"][2], np.hypot(*g["bras"][:2]))), np.linalg.norm(g["v0"]), g["impact"]))


def habits(dossier, source, noms=("polo", "bermuda")):
    """Le tissu simulé, brut, pour le regarder avant de l'alléger."""
    for nom in noms:
        for geste in GESTES:
            p = f"{source}/{nom}_{geste}.npy"
            if os.path.exists(p):
                a = np.load(p)
                ecrire(f"{dossier}/{nom}_{geste}.bin", {"images": (a @ C.T.astype(np.float32)).astype("<f4"), "faces": np.load(f"{source}/{nom}.npz")["f"].astype(np.uint32)}, {"n": int(a.shape[1]), "ips": 60})


if __name__ == "__main__":
    dossier = sys.argv[1]
    os.makedirs(dossier, exist_ok=True)
    sq = Squelette()
    fs = corps.base()[2]["body"]
    tri = np.array([[f[a][0] for a in q] for f in fs for q in ((0, 1, 2), (0, 2, 3)) if len(f) > q[2]], np.uint32)
    i, k = quatre(sq.peau())
    v = sq.v[:perso.BODY]
    repos = np.array([sq.J[o] for o in OS])
    ecrire(f"{dossier}/corps.bin", {"points": (v @ C.T).astype("<f4"), "faces": tri, "os": i, "poids": k, "repos": (repos @ C.T).astype("<f4")}, {"noms": OS})
    gestes(sq, dossier)
    if len(sys.argv) > 2:
        habits(dossier, sys.argv[2])

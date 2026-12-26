"""Rassemble le lanceur pour la page : chaque pièce (peau, habits, accessoires) avec ses points, ses os et sa texture.
python exporter.py dossier_des_pieces dossier_de_la_page
Version de travail, sans rien alléger : alleger.py en fait la version du téléphone."""
import glob, os, shutil, sys
import numpy as np
from PIL import Image
from squelette import OS, Squelette
from apercu import C, ecrire, gestes, quatre
from texture import normales


def piece(chemin, sortie, sq):
    d = np.load(chemin, allow_pickle=False)
    i, k = quatre(d["w"])
    T = {"points": (d["v"] @ C.T).astype("<f4"), "normales": (d["n"] @ C.T).astype("<f4"), "uv": d["uv"].astype("<f4"), "faces": d["f"].astype("<u4"), "os": i, "poids": k}
    for n in d.files:
        if n.startswith("mine_"):  # une mimique : de combien bougent les points, puis les normales
            T[n] = (d[n] @ C.T).astype("<f4")
            soude = d["src"] if "src" in d.files else None
            T["normale_" + n[5:]] = ((normales(d["v"] + d[n], d["f"], soude) - normales(d["v"], d["f"], soude)) @ C.T).astype("<f4")
        elif n.startswith("a_"):
            T[n] = d[n].astype("<f4")
    nom = os.path.basename(chemin)[:-4]
    ecrire(f"{sortie}/{nom}.bin", T, {"nom": nom})
    print("%-12s %6d points %6d triangles" % (nom, len(d["v"]), len(d["f"])))


if __name__ == "__main__":
    source, sortie = sys.argv[1:3]
    os.makedirs(sortie, exist_ok=True)
    sq = Squelette()
    seul = sys.argv[3].split(",") if len(sys.argv) > 3 else None
    for p in sorted(glob.glob(source + "/*.npz")):
        if seul is None or os.path.basename(p)[:-4] in seul:
            piece(p, sortie, sq)
    for p in glob.glob(source + "/*.png") + glob.glob(source + "/*.webp"):
        if seul is None or any(os.path.basename(p).startswith(n) for n in seul):
            shutil.copy(p, sortie)
    ecrire(sortie + "/os.bin", {"repos": (np.array([sq.J[o] for o in OS]) @ C.T).astype("<f4")}, {"noms": OS})

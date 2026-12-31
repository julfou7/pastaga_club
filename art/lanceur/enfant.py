"""L'enfant du mode enfant : un seul paquet, public/lanceur/enfant.bin, comme ceux des ordis, et ses images de peau.
PERSONNAGES=<sources> python3 enfant.py ../../public/lanceur [dossier_final]
Son corps est celui d'un enfant de MakeHuman (CC0), avec la tête, le cou et les épaules de son âge, jamais un adulte rétréci. Il se
fait sans Blender ni les paquets de photos : les fichiers du jeu sont relus, et sa peau vient de celle de Fanny, sans grain de beauté ni
rouge à lèvres. Personne d'autre que l'enfant ne porte ce corps : voir `figureOf` et `kidFigure` dans lib/people.mjs."""
import gzip, os, sys
os.environ.setdefault("LANCEUR_SANS_PACKS", "1")
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree
import perso
import corps
from alleger import Paquet
from apercu import C
from joueurs import Lu, Tailleur, ecart, grosseur
from peau import maillage
from squelette import OS, Squelette
from texture import normales

# Neuf ans, ni maigre ni rond, 1,32 m. `tete` : sa tête, un peu plus grosse encore que la moyenne de cet âge (six fois dans sa taille), pour qu'il se
# lise comme un enfant de loin et de dos. `epaule` : de combien ses épaules rentrent, en mètres.
ENFANT = {
    "haut": 1.32, "main": 0.84, "epaule": -0.02, "tete": 1.09,
    "homme": 0.5, "age": 10, "muscle": 0.3, "poids": 0.42, "taille": 0.5, "proportions": 0.6,
    "traits": {
        "legs/@lowerleg-muscle-decr": 0.4, "arms/@lowerarm-muscle-decr": 0.3, "neck/neck-scale-horiz-decr": 0.3,
        "head/head-round": 0.45, "cheek/@cheek-volume-incr": 0.55, "chin/chin-width-decr": 0.3, "chin/chin-height-decr": 0.25,
        "nose/nose-point-up": 0.4, "nose/nose-scale-horiz-decr": 0.15, "nose/nose-scale-vert-decr": 0.2, "nose/nose-hump-decr": 0.3,
        "eyes/@eye-scale-incr": 0.55, "eyes/@eye-height2-incr": 0.1, "eyebrows/eyebrows-trans-up": 0.5, "eyebrows/eyebrows-trans-backward": 0.5, "eyebrows/eyebrows-angle-up": 0.9,
        "mouth/mouth-angles-up": 0.45, "mouth/mouth-upperlip-volume-incr": 0.2, "ears/@ear-shape-round": 0.35, "ears/@ear-wing-incr": 0.3,
    },
}


def grandir(v):
    """La tête, grossie d'un bloc autour du haut du cou, avec ses yeux et ses repères."""
    noms, os_, w = corps.rig()
    p = v[os_["head"][0]].mean(0)
    k = w[:, noms.index("head")].copy()
    k[perso.BODY:] = v[perso.BODY:, 2] > p[2]
    for e in os_["head"][:2]:
        k[e] = 1
    return v + (v - p) * (k * (ENFANT["tete"] - 1))[:, None]


TENUE = {"couleurs": {"sourcils": "#6b4a30", "bermuda": "#3f5f86", "chaussures": "#f2f2ee"}, "sans": ["cheveux", "meches"]}


def peau(source, sortie):
    """La peau de Fanny, unie : les grains de beauté s'en vont, les lèvres reprennent leur couleur, les joues sont roses."""
    im = Image.open(source + "/fanny_peau_couleur.webp").convert("RGB")
    n = im.width
    a = np.asarray(im, np.float32) / 255
    uni = np.asarray(im.filter(ImageFilter.MedianFilter(11)), np.float32) / 255
    y, x = np.mgrid[0:n, 0:n] / n
    bosse = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))
    # Les yeux, le nez, la bouche, les oreilles et les cases de l'œil et des dents gardent leur dessin.
    garde = np.clip(sum(bosse(*k) for k in ((0.40, 0.278, 0.045, 0.02), (0.60, 0.278, 0.045, 0.02), (0.5, 0.38, 0.04, 0.02), (0.5, 0.46, 0.09, 0.035), (0.165, 0.29, 0.025, 0.09), (0.835, 0.29, 0.025, 0.09))) * 1.5, 0, 1)
    garde = np.maximum(garde, (x > 0.745) & (y > 0.555))[..., None]
    taches = np.clip((uni - a).max(-1) * 14, 0, 1)[..., None]
    a = a + (uni - a) * np.maximum(taches, 0.5) * (1 - garde)
    # Les lèvres : bien plus rouges que la peau autour
    rouge = np.clip((a[..., 0] - a[..., 1] - 0.26) / 0.08, 0, 1) * ((y > 0.41) & (y < 0.51) & (x > 0.4) & (x < 0.6))
    rouge = np.asarray(Image.fromarray((rouge * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(n / 300)), np.float32)[..., None] / 255
    gris = a.mean(-1, keepdims=True)
    a = a + (np.array([0.80, 0.50, 0.44]) * (0.72 + 0.62 * gris) - a) * rouge
    joues = (bosse(0.335, 0.375, 0.06, 0.05) + bosse(0.665, 0.375, 0.06, 0.05))[..., None]
    a = a * (1 - joues * np.array([-0.01, 0.045, 0.035]))
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(sortie + "/enfant_peau_couleur.webp", quality=84, method=6)
    r = Image.open(source + "/fanny_peau_relief.webp").convert("RGB")
    doux = (np.asarray(r, np.float32) - [128, 128, 255]) * [0.45, 0.45, 0.45] + [128, 128, 255]
    Image.fromarray(np.clip(doux, 0, 255).astype(np.uint8)).save(sortie + "/enfant_peau_relief.webp", quality=74, method=6)
    Image.open(source + "/fanny_peau_matiere.webp").save(sortie + "/enfant_peau_matiere.webp", quality=74, method=6)


def paquet(source, sortie):
    base, sq = Squelette(perso.points(perso.GENS["base"])), Squelette(grandir(perso.points(ENFANT)))
    P, lu = Paquet(), Lu(source + "/corps.bin")
    P.tete["taille"] = round(ENFANT["haut"] / sq.haut, 4)
    P.tete["couleurs"], P.tete["sans"], P.tete["pieces"] = TENUE["couleurs"], TENUE["sans"], {}
    P.reels("repos", np.array([base.J[o] if o == "ventre" else sq.J[o] for o in OS]) @ C.T, "u2")
    T, lots = Tailleur(base, sq, serre=1), []

    def poids(h, x, n):
        w = np.zeros((n, len(OS)))
        np.put_along_axis(w, h.entiers(x + ".os"), h.entiers(x + ".poids") / 255, 1)
        return w

    for x in ("polo", "bermuda"):
        h = Lu(f"{source}/{x}.bin")
        avant, f = h.reels(x + ".points"), h.entiers(x + ".faces")
        w = poids(h, x, len(avant))
        apres, tourne = T.tailler(x, avant @ C, w, f)
        lots.append((avant @ C, apres, w))
        print("%-10s jusqu'à %5.1f mm" % (x, 1000 * ecart(P, x, h, avant, apres @ C.T, (h.entiers(x + ".normales") / 127 @ C + tourne) @ C.T)))

    # La peau : chaque point du jeu retrouve celui de MakeHuman dont il vient, comme dans traits.py.
    V, uv, N = lu.reels("peau.points"), lu.reels("peau.uv"), lu.entiers("peau.normales") / 127
    m = maillage(base)
    A, B = base.v @ C.T, sq.v @ C.T
    src = m["src"][cKDTree(np.c_[m["uv"], A[m["src"]]]).query(np.c_[uv, V])[1]]
    tri = np.array([[q[0], q[a], q[a + 1]] for q in [[i for i, _ in q] for q in corps.base()[2]["body"]] for a in range(1, len(q) - 1)])
    tourne = (normales(sq.v[:perso.BODY], tri) - normales(base.v[:perso.BODY], tri))[src]
    va = V @ C
    vb = T.cacher(va, va + (sq.v - base.v)[src], N @ C)
    lots.append((va, vb, poids(lu, "peau", len(V))))
    print("peau       jusqu'à %5.1f mm" % (1000 * ecart(P, "peau", lu, V, vb @ C.T, (N @ C + tourne) @ C.T)))
    d = vb @ C.T - V

    # L'œil est une boule : il avance et grossit d'un bloc.
    Y = lu.reels("yeux.points")
    neuf = Y.copy()
    for s, a, b in ((1, 14598, 14670), (-1, 14670, 14742)):
        ici = Y[:, 0] * s > 0
        c0, c1 = A[a:b].mean(0), B[a:b].mean(0)
        r = np.linalg.norm(B[a:b] - c1, axis=1).mean() / np.linalg.norm(A[a:b] - c0, axis=1).mean()
        neuf[ici] = c1 + (Y[ici] - c0) * r
    ecart(P, "yeux", lu, Y, neuf, lu.entiers("yeux.normales") / 127)
    # Les dents suivent les lèvres, d'un bloc elles aussi.
    levres = (np.abs(V[:, 0]) < 0.03) & (np.linalg.norm(V - lu.reels("dents.points").mean(0), axis=1) < 0.045)
    D, L0, L1 = lu.reels("dents.points"), V[levres], (V + d)[levres]
    r = L1.std(0)[0] / L0.std(0)[0]
    ecart(P, "dents", lu, D, L1.mean(0) + (D - L0.mean(0)) * r, lu.entiers("dents.normales") / 127)
    tete = np.flatnonzero(V[:, 1] > 1.36)
    pres = cKDTree(V[tete])
    for x in ("ombre_yeux", "cils", "sourcils"):
        q = lu.reels(x + ".points")
        k, i = pres.query(q, 6)
        w = 1 / (k + 1e-3) ** 2
        e = (d[tete][i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)
        ecart(P, x, lu, q, q + e, lu.entiers(x + ".normales") / 127)
    P.tete["gros"] = grosseur(base, sq, lots, np.zeros((0, 3)))
    P.tete["haut"] = P.tete["taille"]
    P.tete["images"] = {"peau_couleur": 1, "peau_relief": 0, "peau_matiere": 0}
    P.ecrire(sortie + "/enfant.bin")
    brut = open(sortie + "/enfant.bin", "rb").read()
    open(sortie + "/enfant.bin", "wb").write(gzip.compress(brut, 9, mtime=0))
    print("taille %s, gros %s, %d Ko" % (P.tete["taille"], P.tete["gros"], len(open(sortie + "/enfant.bin", "rb").read()) // 1024))


if __name__ == "__main__":
    source = sys.argv[1]
    sortie = sys.argv[2] if len(sys.argv) > 2 else source
    paquet(source, sortie)
    peau(source, sortie)

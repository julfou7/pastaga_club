"""Des coupes toutes prêtes de Mint (https://mint.gg/free-3d-hair-models, CC0 1.0), posées sur la tête du jeu.
MESHOPT=<dossier de meshoptimizer> python3 mint.py ../../public/lanceur dossier_des_glb [crete bol ...]   (sans nom : toutes)
Chaque .glb se télécharge à https://mint.gg/free-3d-models/download/<nom>.glb : il contient la coupe et la tête sur laquelle elle a été
faite. On cale cette tête sur la nôtre, puis chaque cheveu suit la peau qui est dessous. L'image passe en gris : la couleur est un
réglage du joueur. Sans Blender. La seconde liste de triangles, pour les joueurs vus de loin, est faite ici aussi : loin.mjs n'y touche pas."""
import gzip, io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from alleger import Paquet, ranger
from apercu import C
from joueurs import Lu
from squelette import NUM, OS, unit

# nom : (fichier de Mint, triangles gardés, tombe sur les épaules)
COUPES = {
    "mulet": ("mullet-hairstyle", 13000, True),
    "rockeur": ("pompadour-hairstyle", 13000, False),
    "gomine": ("mens-slicked-back-hairstyle", 11000, False),
    "rideau": ("mens-curtain-hairstyle", 12000, False),
    "frisettes": ("mens-short-curly-hairstyle", 15000, False),
    "crete": ("mohawk-hairstyle", 11000, False),
    "bol": ("bowl-cut-hairstyle", 11000, False),
    "ebouriffe": ("wolf-cut-hairstyle", 13000, True),
    "nattes": ("cornrows-hairstyle", 15000, True),
    "garconne": ("pixie-cut-hairstyle", 12000, False),
    "frange": ("bob-hairstyle-with-bangs", 12000, True),
    "ondulee": ("beach-waves-hairstyle", 14000, True),
    "pompons": ("afro-puffs-hairstyle", 15000, False),
    "couettes": ("braided-pigtails-hairstyle", 14000, True),
    "frisee": ("curly-ponytail-hairstyle", 14000, True),
}
LOIN = 2600  # triangles d'une tête vue du bout du terrain
HAUT = np.array([[1.0, 0, 0], [0, 0, 1], [0, -1, 0]])  # de leur repère (y en haut) à celui de Blender


def lire_glb(chemin):
    b = open(chemin, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    tete, brut = json.loads(b[20:20 + n]), b[28 + n:]

    def tableau(i):
        a = tete["accessors"][i]
        v = tete["bufferViews"][a["bufferView"]]
        c = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        return np.frombuffer(brut, {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]], a["count"] * c, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, c)
    out = {}
    for noeud in tete["nodes"]:
        if "mesh" in noeud:
            p = tete["meshes"][noeud["mesh"]]["primitives"][0]
            out[noeud["name"]] = {**{k: tableau(i).astype(float) for k, i in p["attributes"].items()}, "f": tableau(p["indices"]).reshape(-1, 3).astype(int)}
    matiere = tete["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    v = tete["bufferViews"][tete["images"][tete["textures"][matiere]["source"]]["bufferView"]]
    return out["Hair"], out["Head"], Image.open(io.BytesIO(brut[v["byteOffset"]:v["byteOffset"] + v["byteLength"]]))


class Tete:
    """La peau de la tête du jeu, et comment y amener la leur."""

    def __init__(self, sortie):
        L = Lu(sortie + "/corps.bin")
        self.v, self.n = L.reels("peau.points") @ C, unit(L.entiers("peau.normales") / 127.0) @ C
        w = np.zeros((len(self.v), len(OS)))
        np.put_along_axis(w, L.entiers("peau.os"), L.entiers("peau.poids") / 255, 1)
        self.qui = np.flatnonzero(w[:, [NUM["head"], NUM["neck_01"]]].sum(1) > 0.4)
        self.S, self.N = self.v[self.qui], self.n[self.qui]
        self.arbre = cKDTree(self.S)
        yeux = L.reels("yeux.points") @ C
        self.oeil = yeux[:, 2].mean()
        oreille = self.S[np.abs(self.S[:, 0]) > np.abs(self.S[:, 0]).max() - 0.008, 1].mean()
        # Devant l'oreille et sous l'œil : la joue, où aucun cheveu ne pousse
        self.joue = lambda p: (p[:, 2] < self.oeil + 0.005) & ((p[:, 1] - oreille) / (yeux[:, 1].mean() - oreille) > 0.22)

    def caler(self, leur):
        """Taille, place et bascule de leur tête, sans la tourner, puis ce qu'il reste à bouger autour de chaque point."""
        S, s, q = self.S, 1.0, np.eye(3)
        t = np.array([0, np.median(S[S[:, 2] > self.oeil, 1]) - np.median(leur[leur[:, 2] > 0, 1]), S[:, 2].max() - leur[:, 2].max()])
        sert = leur[leur[:, 2] > -0.11]
        for _ in range(60):
            d, i = self.arbre.query(s * sert @ q.T + t)
            ok = d < np.quantile(d, 0.85)
            a, b = sert[ok], S[i[ok]]
            ma, mb = a.mean(0), b.mean(0)
            u, _, vt = np.linalg.svd((b - mb).T @ (a - ma))
            q = u @ vt
            penche = np.arctan2(q[2, 1], q[1, 1])
            q = np.array([[1, 0, 0], [0, np.cos(penche), -np.sin(penche)], [0, np.sin(penche), np.cos(penche)]])
            s = np.trace((b - mb).T @ ((a - ma) @ q.T)) / ((a - ma) ** 2).sum()
            t = mb - s * q @ ma
        pose = s * leur @ q.T + t
        d, i = self.arbre.query(pose)
        ecart, sur, la = S[i] - pose, np.exp(-(d / 0.012) ** 2), cKDTree(pose)

        def aller(p, k=60, large=0.012):
            p = s * p @ q.T + t
            d, i = la.query(p, k=k)
            g = np.exp(-(d ** 2 - d[:, :1] ** 2) / (2 * large ** 2)) * sur[i]
            return p + (g[..., None] * ecart[i]).sum(1) / np.maximum(g.sum(1), 1e-6)[:, None]
        return aller, q


def fil_de(p, uv, f):
    """Le sens des cheveux : celui où monte l'image."""
    e1, e2, u1, u2 = p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]], uv[f[:, 1]] - uv[f[:, 0]], uv[f[:, 2]] - uv[f[:, 0]]
    g = (e2 * u1[:, :1] - e1 * u2[:, :1]) * np.sign(u1[:, 0] * u2[:, 1] - u1[:, 1] * u2[:, 0])[:, None]
    out = np.zeros_like(p)
    for k in range(3):
        np.add.at(out, f[:, k], g)
    return unit(out + 1e-9)


def lisse_normale(tete, k):
    return unit(tete.N[k].mean(1))


def alleger(p, f, combien, *loin):
    with tempfile.TemporaryDirectory() as ici:
        p.astype("<f4").tofile(ici + "/p"), f.astype("<u4").tofile(ici + "/f")
        subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "mint.mjs"), ici + "/p", ici + "/f", ici + "/g", str(combien), *loin], check=True)
        return np.fromfile(ici + "/g", "<u4").reshape(-1, 3).astype(int)


def poser(nom, tete, sortie, dossier):
    fichier, combien, longue = COUPES[nom]
    cheveux, leur, image = lire_glb(f"{dossier}/{fichier}.glb")
    aller, q = tete.caler(leur["POSITION"] @ HAUT)
    p, n, uv, f = aller(cheveux["POSITION"] @ HAUT), unit(cheveux["NORMAL"] @ HAUT @ q.T), cheveux["TEXCOORD_0"], cheveux["f"]
    fil = fil_de(p, uv, f)
    f = alleger(p, f, combien)
    qui, f = np.unique(f, return_inverse=True)
    f, p, n, uv, fil = f.reshape(-1, 3), p[qui], n[qui], uv[qui], fil[qui]
    # Le crâne ne perce nulle part, même entre deux points
    _, k = tete.arbre.query(p, k=4)
    haut = ((p[:, None] - tete.S[k]) * tete.N[k]).sum(-1).mean(1)
    f = f[~((haut < 0.004) & tete.joue(p))[f].any(1)]  # une mèche entrée dans la joue en ressortirait en tache
    # Ce qui est trop bas remonte sans que les mèches changent d'ordre : elles se mêleraient
    monte = np.where(haut < 0.008, 0.002 + 0.006 * (np.maximum(haut, -0.008) + 0.008) / 0.016 - haut, 0) * (haut > -0.03)
    p = p + monte[:, None] * lisse_normale(tete, k)
    # La peau cachée dessous prend la couleur des cheveux : aucun trou ne laisse voir un crâne nu. Elle s'arrête à la lisière, là où
    # tous les cheveux proches sont du même côté
    pres = cKDTree(p)
    d, _ = pres.query(tete.S)
    autour = [p[q].mean(0) - x if len(q) else np.full(3, 1.0) for q, x in zip(pres.query_ball_point(tete.S, 0.03), tete.S)]
    autour = np.array(autour) - (np.array(autour) * tete.N).sum(1, keepdims=True) * tete.N
    sous = ~tete.joue(tete.S) * np.clip((0.022 - d) / 0.010, 0, 1) * np.clip((0.0125 - np.linalg.norm(autour, axis=1)) / 0.005, 0, 1) * 0.92
    w = np.zeros((len(p), len(OS)))
    w[:, NUM["head"]] = 1
    if longue:  # ce qui descend sous la nuque suit à moitié le dos
        k = 0.75 * np.clip((tete.oeil - 0.115 - p[:, 2]) / 0.125, 0, 1)
        w[:, NUM["head"]], w[:, NUM["spine_03"]] = 1 - k, k
    gris = np.asarray(image.convert("L").resize((512, 512), Image.LANCZOS), float) / 255
    gris = np.clip(0.50 * gris / np.median(gris), 0, 1)
    dessin = "mint-" + nom
    Image.fromarray((np.dstack([gris] * 3) * 255).astype(np.uint8)).save(f"{sortie}/coiffes/{dessin}.webp", quality=80, method=6)
    Q = Paquet()
    Q.tete["pieces"], Q.tete["images"] = {"cheveux": {"matiere": "sculptee", "image": dessin}}, {dessin: 1}
    ranger(Q, "cheveux", p, n, uv - np.floor(uv.min(0)), f, w, None, {"fil": fil @ C.T, "ton": np.full((len(p), 1), 0.95)})
    ici = np.flatnonzero(sous > 0.01)
    Q.entiers("sous.qui", tete.qui[ici], "u2")
    Q.entiers("sous.fort", np.round(sous[ici] * 255), "u1")
    chemin = f"{sortie}/coiffes/coupe-{nom}.bin"
    Q.ecrire(chemin)
    range_ = Lu(chemin)  # les points ont changé d'ordre en se rangeant
    loin = alleger(range_.reels("cheveux.points"), range_.entiers("cheveux.faces"), LOIN, "loin")
    Q.entiers("cheveux.loin", loin, "u2")
    Q.ecrire(chemin)
    b = open(chemin, "rb").read()
    open(chemin, "wb").write(gzip.compress(b, 9, mtime=0))
    print("%-12s %6d triangles, %5d de loin, %4d Ko, image %3d Ko" % (nom, len(f), len(loin), os.path.getsize(chemin) // 1024, os.path.getsize(f"{sortie}/coiffes/{dessin}.webp") // 1024), flush=True)


if __name__ == "__main__":
    T = Tete(sys.argv[1])
    for nom in sys.argv[3:] or COUPES:
        poser(nom, T, sys.argv[1], sys.argv[2])

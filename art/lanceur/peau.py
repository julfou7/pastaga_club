"""La peau du lanceur : ce qui se voit du corps (tête, cou, bras, jambes), et ses textures peintes point par point.
python peau.py dossier  ->  peau.npz, peau_couleur.png, peau_relief.png, peau_matiere.png (ombre, éclat, lumière à travers)"""
import os, sys, time
import numpy as np
from PIL import Image, ImageDraw
import perso
import corps
import sculpte
import visage
from crane import Crane
from geste import piste
from sculpte import Reperes, Sculpture, bruit, courbe, lisse
from squelette import NUM, OS, Squelette, unit
from texture import Toile, bruit_blanc, cueillir, ecrire, flou, flou_dans, lire, normales, remplir

N = int(os.environ.get("PEAU_N", 2048))  # 1024 pour un essai rapide
GRAIN = dict(perso.LANCEUR["peau"])  # ce qui change d'une personne à l'autre
if not os.environ.get("PEAU_PEINTE"):
    # Ni cheveux ni barbe peints : c'est le jeu qui teinte la peau sous ce que chacun porte (lib/coiffe.js), de la même couleur.
    GRAIN["crane"] = {"genre": "homme", "teinte": (0.5, 0.5, 0.5), **GRAIN.get("crane", {}), "force": 0, "points": 0}
    GRAIN.pop("sous_barbe", None)
    GRAIN["barbe"], GRAIN["cheveux"] = min(GRAIN["barbe"], 0.12), 0
PHOTO = perso.SOURCES + "makehuman_system_assets/skins/%s.png" % GRAIN["photo"]
# Chaque morceau : le coin de sa place d'origine, son agrandissement, puis sa place dans la texture. La tête est tournée d'un quart.
PLACES = {
    "tete": ((0.149, 0.994), 1.46, (0.010, 0.405)),
    "main": ((0.361, 0.012), 2.0, (0.008, 0.014)),
    "bras": ((0.009, 0.752), 1.85, (0.405, 0.172)),
    "jambe": ((0.120, 0.138), 0.8, (0.396, 0.008)),
    "cou": ((0.237, 0.695), 0.57, (0.560, 0.010)),
    "bouche": ((0.758, 0.012), 0.5, (0.905, 0.325)),
    "orbite_r": ((0.012, 0.547), 0.55, (0.905, 0.265)),
    "orbite_l": ((0.086, 0.547), 0.55, (0.948, 0.265)),
}
LARGE, HAUT = 0.98, 0.588  # la place de la tête


def morceaux(sq):
    """Les faces visibles : (morceau, faces). Le côté gauche des bras et des jambes reprend l'image du droit."""
    v, uv = sq.v, corps.base()[1]
    w = corps.rig()[2][:perso.BODY]
    names = corps.rig()[0]
    part = lambda *k: w[:, [i for i, n in enumerate(names) if n.startswith(k)]].sum(1)
    J = sq.J
    fs = corps.base()[2]["body"]
    bras, jambe, tete = part("upperarm", "lowerarm", "hand"), part("thigh", "calf"), part("head", "neck")
    long = {}
    for s in "lr":
        a, b = J["upperarm_" + s], J["lowerarm_" + s]
        long[s] = (v[:perso.BODY] - a) @ (b - a) / ((b - a) @ (b - a))
    cou = np.linalg.norm((v[:perso.BODY] - J["neck_01"] - [0, -0.02, -0.04]) * [1, 1, 0.9], axis=1)
    out = {k: [] for k in PLACES}
    out.update(main_l=[], bras_l=[], jambe_l=[])
    for f in fs:
        i = np.array([a for a, _ in f])
        t = uv[[b for _, b in f]].mean(0)
        s = "l" if v[i, 0].mean() > 0 else "r"
        g = "_l" if s == "l" else ""
        membre = part_hand(i, w, names) or bras[i].min() > 0.3  # à gauche, le bras et la main sont rangés tout près du visage et de la bouche
        if t[0] > 0.63 and t[1] > 0.145 and not membre:
            out["tete"].append(f)
        elif t[0] > 0.756 and t[1] < 0.14 and not membre:
            out["bouche"].append(f)
        elif 0.36 < t[0] < 0.77 and t[1] < 0.2 and part_hand(i, w, names):
            out["main" + g].append(f)
        elif t[0] < 0.153 and 0.54 < t[1] < 0.64:
            if v[i, 1].mean() < J["eye_" + s][1] + 0.002:
                out["orbite_" + s].append(f)
        elif bras[i].min() > 0.45 and long[s][i].min() > 0.4 and t[1] > 0.7:
            out["bras" + g].append(f)
        elif jambe[i].min() > 0.5 and J["calf_" + s][2] + 0.22 > v[i, 2].mean() and v[i, 2].mean() > 0.12 and t[1] > 0.13:  # accroupi, on voit loin dans le bermuda
            out["jambe" + g].append(f)
        elif 0.23 < t[0] < 0.53 and t[1] > 0.70 and (tete[i].min() > 0 and cou[i].max() < 0.17 or (np.abs(v[i, 0]).max() < 0.07 and v[i, 1].max() < -0.05 and cou[i].max() < 0.215)):  # le cou, et ce que montre le V du col
            out["cou"].append(f)
    return out


def part_hand(i, w, names):
    k = [n for n, b in enumerate(names) if b.startswith(("hand", "thumb", "index", "middle", "ring", "pinky"))]
    return w[i][:, k].sum(1).mean() > 0.2


def placer(nom, t):
    """D'une place dans l'image de MakeHuman à la nôtre."""
    base = nom[:-2] if nom.endswith("_l") and nom[:-2] in PLACES else nom
    if base != nom:
        t = np.stack([(1.124 if base == "main" else 0.761) - t[:, 0], t[:, 1]], -1)
    (a, b), k, (x, y) = PLACES[base]
    if base == "tete":  # le visage est agrandi, le crâne et la nuque se contentent de moins
        p, q = (t[:, 1] - a) / 0.669, (b - t[:, 0]) / 0.353
        p = piste(p, (0, 0, 0.6), (0.35, 0.235, 1.35), (0.5, 0.5, 1.9), (0.65, 0.765, 1.35), (1, 1, 0.6))
        q = piste(q, (0, 0, 0.7), (0.15, 0.10, 1.15), (0.4, 0.475, 1.5), (0.65, 0.82, 1.0), (1, 1, 0.45))
        return np.stack([x + p * LARGE, y + q * HAUT], -1)
    return np.stack([x + (t[:, 0] - a) * k, y + (t[:, 1] - b) * k], -1)


def maillage(sq):
    """Points, triangles, places dans la texture, et d'où vient chaque point."""
    uv0 = corps.base()[1]
    M = morceaux(sq)
    cle, src, uv, vieux, tris, reg = {}, [], [], [], [], []
    for r, (nom, fs) in enumerate(M.items()):
        ts = np.array([b for f in fs for _, b in f])
        neuf = placer(nom, uv0[ts])
        k = 0
        for f in fs:
            ids = []
            for i, b in f:
                c = (int(i), tuple(np.round(neuf[k], 5)))
                if c not in cle:
                    cle[c] = len(src)
                    src.append(int(i)), uv.append(neuf[k]), vieux.append(uv0[b])
                ids.append(cle[c])
                k += 1
            p = sq.v[[src[i] for i in ids]]
            if len(ids) == 4 and np.linalg.norm(p[0] - p[2]) > np.linalg.norm(p[1] - p[3]):
                ids = ids[1:] + ids[:1]
            for a in range(1, len(ids) - 1):
                tris.append([ids[0], ids[a], ids[a + 1]])
                reg.append(r)
    return {"src": np.array(src), "uv": np.array(uv, float), "uv0": np.array(vieux, float), "f": np.array(tris, np.int32), "reg": np.array(reg), "noms": list(M)}


def pli_du_genou(sq, m, w, tours=8):
    """Des poids plus doux derrière le genou : accroupi, la cuisse et le mollet se touchent sans que leurs triangles se croisent."""
    ids, u = np.unique(m["src"], return_inverse=True)
    W, f = np.zeros((len(ids), w.shape[1])), u[m["f"]]
    W[u] = w
    e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    combien = np.bincount(e.ravel(), minlength=len(ids))[:, None]
    fort = np.zeros(len(ids))
    for s in "lr":
        J = sq.J["calf_" + s]
        q = sq.v[ids] - J
        fort = np.maximum(fort, lisse(0.12, 0.054, np.abs(q[:, 2])) * lisse(-0.05, -0.01, q[:, 1]) * (sq.v[ids, 0] * J[0] > 0))
    for _ in range(tours):
        voisins = np.zeros_like(W)
        np.add.at(voisins, e[:, 0], W[e[:, 1]])
        np.add.at(voisins, e[:, 1], W[e[:, 0]])
        W += 0.6 * fort[:, None] * (voisins / combien - W)
    return W[u]


class Peintre:
    def __init__(self, sq, dossier):
        self.sq, self.dossier, self.t0 = sq, dossier, time.time()
        self.m = m = maillage(Squelette(perso.points(perso.GENS["base"])))  # le maillage de la base, pour tous
        self.r = Reperes(sq.v)
        self.v = sq.v[m["src"]].copy()
        self.n = normales(self.v, m["f"], m["src"])
        self.noms = m["noms"]
        droite = ~np.isin(m["reg"], [self.noms.index(k) for k in ("main_l", "bras_l", "jambe_l")])
        self.toile = T = Toile(self.v, m["f"][droite], m["uv"], self.n, N)
        self.reg = m["reg"][droite][T.t]
        self.P, self.N = T.P, T.n
        self.dire("%d points, %d triangles, %.0f %% de l'image" % (len(self.v), len(m["f"]), 100 * T.masque.mean()))

    def dire(self, texte):
        print("%5.1f s  %s" % (time.time() - self.t0, texte), flush=True)

    def dans(self, *noms):
        return np.isin(self.reg, [self.noms.index(k) for k in noms])

    # ---- le relief

    def sculpter(self):
        T, m, sq = self.toile, self.m, self.sq
        h = np.zeros(len(self.P))
        self.creux = {}
        for quoi, noms in (("visage", ("tete", "cou")), ("main", ("main", "bras")), ("jambe", ("jambe",))):
            k = np.flatnonzero(self.dans(*noms))
            S = Sculpture(self.P[k], self.N[k])
            if quoi == "visage":
                sculpte.visage(S, self.r, GRAIN["rides"])
                sculpte.cou(S, corps.joints(sq.v), self.r, GRAIN["cou"])
            elif quoi == "main":
                sculpte.mains(S, sq, GRAIN["mains"])
            else:
                sculpte.genoux(S, sq, GRAIN["mains"])
            sculpte.pores(S, self.r)
            h[k] = S.h
        self.dire("sculpté, de %.1f à %.1f mm" % (h.min() * 1000, h.max() * 1000))
        # Les grandes formes déplacent le maillage, le reste va dans la carte de relief
        im = T.image(h)
        gros = flou_dans(im, T.masque, 7 * N / 2048)
        uv = np.clip(m["uv"], 0, 1)
        dv = cueillir(remplir(gros, T.masque), uv)
        # Les points jumeaux (aux coutures) bougent pareil, et le côté gauche comme le droit
        nb = np.bincount(m["src"], minlength=perso.BODY)
        moy = np.bincount(m["src"], dv, minlength=perso.BODY) / np.maximum(nb, 1)
        dv = moy[m["src"]]
        self.v = self.v + self.n * dv[:, None]
        self.dv = dv
        self.n = normales(self.v, m["f"], m["src"])
        self.h = h - T.donner(dv)
        self.h_tout = h
        # Ce qui est creux est plus sombre
        fin = T.image(self.h)
        c = (flou_dans(fin, T.masque, 5 * N / 2048) - fin).ravel()[T.ou]
        # Les morceaux peints plus petit ont un flou plus large : leurs creux comptent moins
        k = np.where(self.dans("tete", "main"), 1.0, np.where(self.dans("bras"), 0.6, 0.3))
        self.cavite = np.clip(c / 0.0004, -1, 1) * k

    def grain(self):
        """Les pores : plus gros sur le nez et les joues."""
        T, P, r = self.toile, self.P, self.r
        mm = 1000 / (self.toile.echelle * N) * 1.0  # taille d'un point, en mm
        a, b = bruit_blanc(N, 3, 0.8, 1.9).ravel()[T.ou], bruit_blanc(N, 4, 1.6, 3.6).ravel()[T.ou]
        nez = np.exp(-(((P - (r.aile["l"] + r.aile["r"]) / 2 - [0, -0.02, 0.006]) / [0.022, 0.03, 0.02]) ** 2).sum(1))
        joue = sum(np.exp(-(((P - np.array([o * 0.043, -0.125, r.oeil["l"][2] - 0.032])) / [0.024, 0.04, 0.02]) ** 2).sum(1)) for o in (1, -1))
        self.nez, self.joue = nez, joue
        visage = self.dans("tete")
        amp = np.where(visage, 0.018 + 0.03 * nez + 0.018 * joue, np.where(self.dans("main", "bras"), 0.02, 0.022))
        gros = np.where(visage, 0.6 * nez + 0.35 * joue, 0.45)
        t = a * (1 - gros) + b * gros
        pore = -np.maximum(t - 0.4, 0) * 1.4 + 0.25 * t  # des trous, pas des bosses
        # La peau des mains et des bras est quadrillée de petits plis
        if True:
            k = self.dans("main", "bras", "jambe", "cou")
            c = bruit_blanc(N, 5, 1.0, 2.6).ravel()[T.ou]
            pore = np.where(k, -np.abs(c) * 0.9 + 0.5, pore)
        self.h = self.h + pore * amp * 1e-3 * np.clip(mm / 0.28, 0.6, 1.6)
        self.pore = np.clip(-pore, 0, 2)

    # ---- la couleur

    def taches(self, k, combien, rayons, graine):
        """Des taches de soleil, là où `k` est vrai."""
        rng = np.random.default_rng(graine)
        ou = np.flatnonzero(k)
        out = np.zeros(len(self.P), np.float32)
        P = self.P
        forme = 1 + 0.35 * bruit(P[ou], 900, graine, 2)
        for i in rng.choice(ou, combien):
            r = rng.uniform(*rayons) / 1000 * rng.choice([1, 1, 0.6])
            c = P[i]
            q = ou[(np.abs(P[ou] - c) < 2 * r).all(1)]
            if len(q):
                d = np.linalg.norm(P[q] - c, axis=1) / r
                d = d * forme[np.searchsorted(ou, q)]
                out[q] = np.maximum(out[q], rng.uniform(0.25, 1) * lisse(1.15, 0.55, d))
        return out

    def poils(self, densite, combien, direction, longueur, teintes, graine, epais=1.0, courbure=0.3):
        """Des poils peints un à un : rend leur couleur et leur place (0 à 1)."""
        T, rng = self.toile, np.random.default_rng(graine)
        if not combien:
            return np.zeros((len(self.P), 3)), np.zeros(len(self.P))
        Z = 2
        a = Image.new("L", (N * Z, N * Z), 0)
        c = Image.new("RGB", (N * Z, N * Z), tuple(int(255 * x) for x in np.mean(teintes, 0)))
        da, dc = ImageDraw.Draw(a), ImageDraw.Draw(c)
        p = np.clip(densite, 0, None).astype(float)
        # Un point de l'image couvre plus ou moins de peau : on compte par surface
        p = p / np.maximum(T.echelle, 1e-6) ** 2
        ks = rng.choice(len(p), combien, p=p / p.sum())
        d = direction(self.P[ks], self.N[ks])
        d = d + rng.normal(0, 0.28, d.shape)
        d = unit(d - self.N[ks] * (d * self.N[ks]).sum(1, keepdims=True))
        L = rng.uniform(*longueur, combien) / 1000
        v = T.vers(d, ks) * L[:, None]
        q = T.xy(ks) + 0.5
        plie = rng.normal(0, courbure, combien)
        for i in range(combien):
            A = q[i] * Z
            V = v[i] * Z
            W = np.array([-V[1], V[0]]) * plie[i]
            pts = [tuple(A), tuple(A + V * 0.5 + W * 0.5), tuple(A + V)]
            t = teintes[rng.integers(len(teintes))]
            da.line(pts, fill=int(255 * rng.uniform(0.55, 1)), width=max(1, int(round(epais * Z * 0.75))))
            dc.line(pts, fill=tuple(int(255 * x) for x in t), width=max(2, int(round(epais * Z * 1.6))))
        a = np.asarray(a.resize((N, N), Image.BOX), np.float32) / 255
        c = np.asarray(c.resize((N, N), Image.BOX), np.float32) / 255
        return c.reshape(-1, 3)[T.ou], a.ravel()[T.ou]

    def peindre(self):
        T, P, r, sq = self.toile, self.P, self.r, self.sq
        J = sq.J
        uv0 = T.donner(self.m["uv0"])
        photo = lire(PHOTO)
        brut = cueillir(photo, uv0)
        doux = cueillir(flou(photo, 34), uv0)
        detail = np.clip(brut / np.maximum(doux, 0.05), 0.55, 1.35)
        tete, cou_ = self.dans("tete"), self.dans("cou")
        # Sous les cheveux et sous la barbe qu'il porte : la photo n'y compte plus, la peau y prend leur teinte
        dessous = []
        if "crane" in GRAIN or "sous_barbe" in GRAIN:
            c, flou_ = Crane(sq), 0.0016 * bruit(P, 420, 81, 2) + 0.0012 * bruit(P, 1500, 82, 1)
            if "crane" in GRAIN:
                k = GRAIN["crane"]
                dessous.append((lisse(-0.001, 0.006, c.dedans(P, k["genre"], k.get("couronne", False)) + flou_) * (tete | cou_), k))
                detail = 1 + (detail - 1) * (1 - lisse(-0.012, 0.002, c.dedans(P, k["genre"])) * (tete | cou_))[:, None]
            if "sous_barbe" in GRAIN:
                k = GRAIN["sous_barbe"]
                m = np.maximum(c.barbe(P) * k.get("barbe", 1), c.moustache(P, k["moustache"]))
                dessous.append((np.clip(m * 1.3 - 0.25 + 60 * flou_, 0, 1) * (1 - c.levres(P, 0.0006)) * (tete | cou_), k))
        x, y, z = P.T
        e = (r.oeil["l"] + r.oeil["r"]) / 2
        # Le hâle : le visage et les avant-bras vivent dehors, le reste sous le polo et le bermuda
        a, b = J["upperarm_r"], J["lowerarm_r"]
        t_bras = (P - a) @ (b - a) / ((b - a) @ (b - a))
        hale = np.ones(len(P))
        k = self.dans("bras")
        m = 1 - GRAIN["marque"]
        hale[k] = m + (1 - m) * lisse(0.68, 0.84, t_bras[k] + 0.02 * bruit(P[k], 40, 8, 1))
        k = self.dans("jambe")
        hale[k] = (m + (0.8 - m) * lisse(J["calf_r"][2] + 0.10, J["calf_r"][2] + 0.04, z[k])) * (m + (1 - m) * lisse(0.12, 0.17, z[k]))
        k = cou_ | tete
        bas = J["neck_01"][2]
        col = lisse(0.075, 0.14, np.linalg.norm((P - J["neck_01"] - [0, 0.0, -0.05]) * [1, 1, 1], axis=1)) * lisse(bas + 0.0, bas - 0.05, z)
        devant = np.exp(-((x / 0.055) ** 2)) * lisse(-0.0, -0.05, y)
        hale[k] = 1 - GRAIN["marque"] * col[k] * (1 - 0.85 * devant[k])
        self.hale = hale
        pale, dore = np.array(GRAIN["pale"]), np.array(GRAIN["dore"])
        base = pale + (dore - pale) * hale[:, None]
        nuance = bruit(P, 55, 21, 3)[:, None] * [0.02, 0.022, 0.018] + bruit(P, 190, 22, 2)[:, None] * [0.012, 0.014, 0.012]
        base = base * (1 + nuance)
        k = GRAIN["detail"] * np.where(tete, 1.0, np.where(self.dans("main"), 0.7, 0.3))[:, None]
        base = base * (1 - k + k * detail)
        # Le rouge : nez, joues, oreilles, coudes, genoux, articulations
        rouge = 0.62 * self.nez + 0.5 * self.joue
        oreille = sum(np.exp(-(((P - [o * 0.095, -0.035, e[2] - 0.012]) / [0.022, 0.03, 0.036]) ** 2).sum(1)) for o in (1, -1)) * tete
        menton = np.exp(-(((P - r.menton) / [0.02, 0.02, 0.014]) ** 2).sum(1))
        front = np.exp(-(((P - [0, -0.14, r.arcade + 0.03]) / [0.05, 0.04, 0.022]) ** 2).sum(1))
        rouge = rouge + 0.55 * oreille + 0.22 * menton + 0.16 * front
        for o, c, k in (("lowerarm_r", 0.03, 0.4), ("calf_r", 0.045, 0.3)):
            rouge = rouge + k * np.exp(-((np.linalg.norm(P - J[o], axis=1) / c) ** 2)) * (self.N @ (np.array([0, 1.0, 0]) if o == "lowerarm_r" else np.array([0, -1.0, 0])) > 0)
        for d in ("index", "middle", "ring", "pinky", "thumb"):
            for i in (1, 2, 3):
                rouge = rouge + 0.35 * np.exp(-((np.linalg.norm(P - J[f"{d}_0{i}_r"], axis=1) / 0.0115) ** 2)) * self.dans("main")
            bout = sq.bout[f"{d}_03_r"]
            rouge = rouge + 0.3 * np.exp(-((np.linalg.norm(P - bout, axis=1) / 0.014) ** 2)) * self.dans("main")
        rouge = np.clip(rouge * GRAIN["rouge"] * (1 + 0.35 * bruit(P, 130, 31, 2)), 0, 1)
        self.rouge = rouge
        base = base * (1 + rouge[:, None] * [0.035, -0.20, -0.21])
        # Sous les yeux, un peu violet ; les paupières plus sombres
        cerne = sum(np.exp(-(((P - (r.oeil[s] + np.array([0, -0.012, -0.0155]))) / [0.017, 0.02, 0.0075]) ** 2).sum(1)) for s in "lr")
        creux = sum(np.exp(-(((P - (r.dedans[s] + np.array([0, 0.004, 0.0]))) / [0.007, 0.014, 0.011]) ** 2).sum(1)) for s in "lr")
        base = base * (1 - (cerne * 0.75)[:, None] * [0.09, 0.14, 0.09]) * (1 - (creux * 0.6)[:, None] * [0.14, 0.2, 0.18])
        # Les petits vaisseaux du nez et des joues
        rng = np.random.default_rng(77)
        S = Sculpture(P, self.N, 60000)
        zone = np.flatnonzero((self.nez * 1.1 + self.joue * 0.8) * tete > 0.42)
        for i in rng.choice(zone, int(46 * GRAIN["vaisseaux"])):
            p, d = P[i].astype(float), unit(rng.normal(size=3))
            pts = [p]
            for _ in range(rng.integers(5, 11)):
                nn = self.N[i]
                d = unit(d - nn * (d @ nn) + rng.normal(0, 0.55, 3))
                p = p + d * 0.0011
                pts.append(p)
            S.veine(np.array(pts), 1.0, 0.24)
        base = base * (1 - np.clip(S.h * 1000, 0, 1)[:, None] * [0.05, 0.20, 0.18])
        # Les taches de soleil
        n_ = lambda n: max(4, int(n * GRAIN["taches"]))
        haut_front = tete & (z > e[2] - 0.01) & (z < e[2] + 0.09) & (y < 0.02)
        tache = self.taches(haut_front & (np.abs(x) > 0.034), n_(70), (0.7, 2.6), 5) + self.taches(tete & (np.abs(x) > 0.045) & (z < e[2] + 0.03) & (z > e[2] - 0.05), n_(60), (0.6, 2.4), 6)
        dos_main = self.dans("main") & (self.N @ -sq.main["r"][1] > 0.2)
        tache = tache + self.taches(dos_main, n_(60), (0.8, 2.6), 7) + self.taches(self.dans("bras") & (t_bras > 0.85), n_(150), (0.6, 2.2), 8) + self.taches(self.dans("jambe"), n_(60), (0.6, 1.8), 9)
        base = base * (1 - np.clip(tache, 0, 1)[:, None] * hale[:, None] * (np.array([0.20, 0.31, 0.38]) * (0.55 + 0.45 * GRAIN["taches"])))
        # Les lèvres
        L_ = (r.bouche["l"] + r.bouche["r"]) / 2
        lv = np.array([0, y[tete].min(), L_[2]])
        rougeur = np.clip((brut[:, 0] - brut[:, 1]) - (doux[:, 0] - doux[:, 1]), 0, 0.2) / 0.2
        demi = abs(r.bouche["l"][0])
        ourlet = np.sqrt(np.clip(1 - (x / (demi * 1.02)) ** 2, 0, 1))
        levre = lisse(1.15, 0.8, np.abs(z - L_[2] + 0.0008) / np.maximum(0.0072 * ourlet, 1e-4)) * (y < r.bouche["l"][1] + 0.004) * tete
        base = base * (1 - levre[:, None] * [0.10, 0.22, 0.20])
        if "levres" in GRAIN:  # la couleur de ses lèvres, ou de son rouge à lèvres, et combien il couvre
            teinte, k = np.array(GRAIN["levres"][:3]), GRAIN["levres"][3] * levre[:, None]
            base = base * (1 - k) + teinte * (base / np.maximum(base.mean(1, keepdims=True), 0.05) ** 0.7).mean(1, keepdims=True) ** 0.6 * k
        self.h = self.h + levre * 0.00005 * np.sin(x * 4400 + 2.5 * bruit(P, 260, 41, 2))  # les petits plis des lèvres
        # Dans les rides : plus sombre, sauf la patte-d'oie, restée blanche à force de plisser les yeux
        c = np.clip(self.cavite, 0, 1)
        patte = sum(np.exp(-(((P - (r.dehors[s] + np.array([(1 if s == "l" else -1) * 0.013, 0.012, 0]))) / [0.016, 0.02, 0.016]) ** 2).sum(1)) for s in "lr")
        patte = np.clip(patte * 1.6, 0, 1)
        base = base * (1 - (c * (1 - patte))[:, None] * [0.10, 0.17, 0.18]) * (1 + (c * patte)[:, None] * [0.08, 0.12, 0.15])
        base = base * (1 + np.clip(-self.cavite, 0, 1)[:, None] * 0.05) * (1 - (np.clip(self.pore, 0, 1.6) * np.where(tete, 0.04 + 0.05 * self.nez, 0.035))[:, None] * [0.7, 1, 1])
        self.dire("couleur de fond")

        # La barbe de deux jours : grise, plus drue au menton
        s_ = np.clip((y + 0.04) / -0.095, 0, 1)
        ligne = (e[2] - 0.014) * (1 - s_) + (r.aile["l"][2] - 0.0135) * s_ - 0.014 * np.sin(np.pi * s_)
        barbe = lisse(-0.002, 0.013, ligne - z) * lisse(r.menton[2] - 0.06, r.menton[2] - 0.03, z) * lisse(0.012, -0.012, y) * (1 - levre) * (tete | cou_) * GRAIN["barbe"]
        nu = np.exp(-(((np.abs(x) - 0.034) / 0.012) ** 2 + ((z - L_[2] + 0.004) / 0.012) ** 2))  # le creux de la joue, presque sans poil
        barbe = barbe * (1 - 0.6 * nu)
        self.barbe = barbe
        base = base * (1 - barbe[:, None] * [0.13, 0.09, 0.03])
        gris = [(0.86, 0.85, 0.83), (0.78, 0.76, 0.73), (0.62, 0.59, 0.56), (0.36, 0.31, 0.28), (0.9, 0.9, 0.9)]
        bas_ = lambda p, n: np.repeat([[0, -0.25, -1.0]], len(p), 0) + np.sign(p[:, :1]) * [0.25, 0, 0]
        c1, a1 = self.poils(barbe * tete, int(15000 * GRAIN["barbe"]), bas_, (0.4, 1.0), gris if GRAIN["cheveux"] else [(0.36, 0.27, 0.21), (0.45, 0.35, 0.27), (0.28, 0.21, 0.17)], 51, 0.7)
        # Le crâne : des cheveux gris rasés près des tempes et sur la nuque
        bord = 0.006 * bruit(P, 210, 71, 2) + 0.004 * bruit(P, 700, 72, 1)
        derriere = lisse(-0.062, -0.028, y + bord - 0.25 * np.clip(e[2] + 0.02 - z, 0, 0.05)) * lisse(r.menton[2] - 0.012, r.menton[2] + 0.02, z + 0.35 * np.minimum(0.0, 0.05 - y)) * (tete | cou_) * GRAIN["cheveux"]
        oreille_z = np.clip(oreille * 1.5, 0, 1)
        cheveux = derriere * (1 - oreille_z) * lisse(e[2] - 0.075 - 0.4 * np.clip(y - 0.02, 0, 0.1), e[2] - 0.045 - 0.4 * np.clip(y - 0.02, 0, 0.1), z)
        self.cheveux = cheveux
        base = base * (1 - cheveux[:, None] * [0.25, 0.2, 0.12]) + cheveux[:, None] * [0.05, 0.055, 0.06]
        c2, a2 = (base * 0, np.zeros(len(P))) if not GRAIN["cheveux"] else self.poils(cheveux, 26000, lambda p, n: np.repeat([[0, 0.55, -1.0]], len(p), 0), (1.6, 3.4), gris + gris[:2], 52, 0.9)
        for m, k in dessous:
            # points : des poils coupés ras, qui laissent voir la peau entre eux
            grain = 1 - k.get("points", 0) * lisse(-0.4, 0.9, bruit_blanc(N, 83, 0.8, 2.2).ravel()[T.ou])
            m = (m * k["force"] * grain)[:, None]
            base = base * (1 - m) + np.array(k["teinte"]) * (1 + 0.12 * nuance[:, :1] / 0.02 * 0.3) * m
            self.cheveux = np.maximum(self.cheveux, m[:, 0])
        # Les poils des bras et des jambes, blondis par le soleil
        dos_bras = lisse(-0.35, 0.5, self.N @ unit(-sq.main["r"][1] + np.array([0, 0.5, 0])))
        axe = unit(J["hand_r"] - J["lowerarm_r"])
        brun = [(0.42, 0.31, 0.22), (0.55, 0.43, 0.32), (0.72, 0.62, 0.5), (0.8, 0.76, 0.7)]
        c3, a3 = self.poils(self.dans("bras") * dos_bras * lisse(0.95, 1.1, t_bras) + 0.10 * dos_main, int(2600 * GRAIN["poils"]), lambda p, n: np.repeat(axe[None], len(p), 0) + 0.7 * unit(np.cross(axe, n)), (4, 9), brun, 53, 0.7, 0.35)
        tibia = self.dans("jambe") * lisse(J["calf_r"][2] + 0.03, J["calf_r"][2] - 0.05, z)
        c4, a4 = self.poils(tibia, int(1500 * GRAIN["poils"]), lambda p, n: np.repeat([[0, 0.15, -1.0]], len(p), 0), (5, 11), brun, 54, 0.7, 0.4)
        self.poil = np.zeros(len(P))
        for c, a, fort in ((c1, a1, 0.62), (c2, a2, 0.8), (c3, a3, 0.42), (c4, a4, 0.45)):
            base = base * (1 - (a * fort)[:, None]) + c * (a * fort)[:, None]
            self.poil = np.maximum(self.poil, a)
        self.h = self.h + a1 * 0.00006 + a2 * 0.0001 + a3 * 0.00003 + a4 * 0.00003
        # L'intérieur de la bouche et des orbites
        k = self.dans("bouche")
        self.gorge = lisse(-0.146, -0.108, y) * k  # de plus en plus sombre vers la gorge
        base[k] = np.array([0.46, 0.15, 0.13]) * (0.4 + 0.6 * detail[k]) * (1 - 0.65 * self.gorge[k])[:, None]
        k = self.dans("orbite_l", "orbite_r")
        base[k] = np.array([0.74, 0.47, 0.41])
        self.levre = levre
        self.couleur = np.clip(base, 0.01, 1)
        self.dire("barbe, cheveux et poils")

    def matiere(self):
        """Éclat (0 lisse, 1 mat), et lumière qui traverse : les oreilles, le nez, les doigts."""
        P, r = self.P, self.r
        tete = self.dans("tete")
        gras = np.clip(self.nez * 1.0 + 0.7 * np.exp(-(((P - [0, -0.15, r.arcade + 0.02]) / [0.045, 0.04, 0.026]) ** 2).sum(1)) + 0.35 * self.joue, 0, 1)
        e = np.where(tete, 0.56 - 0.17 * gras, 0.57)
        e = e - 0.16 * self.levre + 0.08 * self.barbe + 0.1 * self.cheveux + 0.10 * np.clip(self.cavite, 0, 1) + 0.03 * bruit(P, 260, 61, 2) + 0.05 * np.clip(self.pore, 0, 1)
        ongle = 0
        oreille = sum(np.exp(-(((P - [o * 0.1, -0.03, r.oeil["l"][2] - 0.012]) / [0.02, 0.03, 0.036]) ** 2).sum(1)) for o in (1, -1)) * tete
        doigts = np.zeros(len(P))
        for d in ("index", "middle", "ring", "pinky", "thumb"):
            for i in (2, 3):
                doigts = np.maximum(doigts, np.exp(-((np.linalg.norm(P - self.sq.J[f"{d}_0{i}_r"], axis=1) / 0.02) ** 2)))
        travers = np.clip(0.22 + 0.78 * np.clip(oreille * 1.4, 0, 1) + 0.4 * self.nez + 0.35 * doigts * self.dans("main"), 0, 1)
        return np.clip(e, 0.2, 1), travers

    def finir(self):
        T, m, d = self.toile, self.m, self.dossier
        rel = T.relief(self.h)
        e, tr = self.matiere()
        cav = (1 - 0.45 * np.clip(self.cavite, 0, 1)) * (1 - 0.8 * self.gorge) * np.where(self.dans("bouche"), 0.6, 1)
        images = [T.pleine(self.couleur), T.pleine(rel * 0.5 + 0.5), T.pleine(np.stack([cav, e, tr], -1))]
        visage.poser_oeil(*images, GRAIN.get("yeux", "noisette"))
        visage.poser_dents(*images)
        for nom, im in zip(("couleur", "relief", "matiere"), images):
            ecrire(f"{d}/peau_{nom}.png", im)
        w = pli_du_genou(self.sq, m, self.sq.peau(m["src"]))
        mines = {"mine_" + k: visage.mine(k)[m["src"]] for k in visage.MINES}
        mines = {k: v for k, v in mines.items() if np.abs(v).max() > 1e-5}
        np.savez(d + "/peau.npz", v=self.v, n=self.n, f=m["f"], uv=m["uv"], w=w, src=m["src"], reg=m["reg"], noms=np.array(self.noms), **mines)
        self.dire("écrit, pente la plus forte %.2f" % np.abs(rel[:, :2]).max())


if __name__ == "__main__":
    dossier = sys.argv[1]
    os.makedirs(dossier, exist_ok=True)
    p = Peintre(Squelette(), dossier)
    p.sculpter()
    p.grain()
    p.peindre()
    p.finir()

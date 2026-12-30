"""Les autres joueurs. Chacun reprend le corps de base point par point : mêmes os, mêmes gestes, mêmes plis d'habits. Son paquet ne
contient que ce qui change : de combien chaque point bouge, puis ses pièces à lui (cheveux, barbe, chapeau, lunettes).
LANCEUR_FORME=<nom> python joueurs.py peau_de_base leger_de_base dossier_de_la_personne dossier_final
Dans « dossier_de_la_personne » : ce que peau.py, visage.py et coiffer.py y ont écrit."""
import gzip, json, os, sys
import numpy as np
import perso
import corps
from alleger import Avant, Paquet, Voisins, image, lisse, morton, ranger, simple, sous_les_habits
from apercu import C
from squelette import NUM, OS, Squelette, unit
from texture import normales

COMMUNES = ("peau", "yeux", "dents", "ombre_yeux", "cils", "sourcils")
PAS = 5e-5  # la précision d'un écart, en mètres


class Lu:
    """Relit un paquet d'alleger.py, dans l'ordre où le jeu le lira."""

    def __init__(self, chemin):
        b = open(chemin, "rb").read()
        if b[:2] == b"\x1f\x8b":  # un paquet de public/lanceur, déjà compressé
            b = gzip.decompress(b)
        n = int(np.frombuffer(b, "<u4", 1)[0])
        self.tables, self.brut, self.avant = json.loads(b[4:4 + n])["tables"], np.frombuffer(b, np.uint8, offset=4 + n), {}

    def entiers(self, nom):
        t = self.tables[nom]
        (lignes, colonnes), genre, ou = t["forme"], t["genre"], t["ou"]
        total, deux = lignes * colonnes, genre[1] == "2"
        z = self.brut[ou:ou + total].astype(np.int64)
        if deux:
            z = z | self.brut[ou + total:ou + 2 * total].astype(np.int64) << 8
        e = ((z >> 1) ^ -(z & 1)).reshape(colonnes, lignes).T
        bits = 16 if deux else 8
        borne = lambda x: (x & (1 << bits) - 1) if genre[0] == "u" else ((x + (1 << bits - 1)) & (1 << bits) - 1) - (1 << bits - 1)
        if not t.get("voisins"):
            for _ in range(t.get("ordre", 1)):
                e = np.cumsum(e, 0)
            return borne(e)
        A = self.voisins(nom.split(".")[0], lignes)
        o = np.argsort(A.a, kind="stable")
        qui, fin = A.b[o], np.cumsum(A.d)
        out = np.zeros_like(e)
        for i in range(lignes):
            k = qui[fin[i] - A.d[i]:fin[i]]
            out[i] = borne((out[k].sum(0) // len(k) if len(k) else out[i - 1] if i else 0) + e[i])
        return out

    def voisins(self, piece, n):
        if piece not in self.avant:
            self.avant[piece] = Avant(self.entiers(piece + ".faces"), n)
        return self.avant[piece]

    def reels(self, nom):
        t = self.tables[nom]
        return np.array(t.get("bas", 0)) + self.entiers(nom) * np.array(t["pas"])


# ---- Les habits : le tissu simulé reste celui de la base. On l'écarte là où ce corps-ci est plus fort, on le resserre un peu où il
# est plus fin, et il tombe droit sous ce qui dépasse.

ANGLES = np.linspace(-np.pi, np.pi, 72, endpoint=False)


def coupes(v, f, hauteurs, axe):
    """Le tour d'un corps à chaque hauteur : son rayon dans chaque direction autour de `axe(z)`, un tissu tendu passant par-dessus les creux."""
    e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    a, b = v[e[:, 0]], v[e[:, 1]]
    phi = np.linspace(-np.pi, np.pi, 144, endpoint=False)
    vers = np.stack([np.cos(phi), np.sin(phi)])
    c = np.cos(phi[None] - ANGLES[:, None])
    out = np.zeros((len(hauteurs), len(ANGLES)))
    for i, z in enumerate(hauteurs):
        k = (a[:, 2] - z) * (b[:, 2] - z) < 0
        t = ((z - a[k, 2]) / (b[k, 2] - a[k, 2]))[:, None]
        p = (a[k] + t * (b[k] - a[k]))[:, :2] - axe(z)
        if len(p) < 3:
            out[i] = out[i - 1] if i else 0
            continue
        appui = (p @ vers).max(0)
        out[i] = np.where(c > 0.05, appui[None] / np.maximum(c, 0.05), 9).min(1)
    return out


def tomber(r, pas, pente, depuis=0):
    """Le tissu pend sous ce qui dépasse. `r` va de haut en bas ; `pente` : de combien il rentre par mètre."""
    r = r.copy()
    for i in range(max(1, depuis), len(r)):
        r[i] = np.maximum(r[i], r[i - 1] - pente * pas)
    return r


def flou_angles(d, tours=3):
    for _ in range(tours):
        d = 0.5 * d + 0.25 * (np.roll(d, 1, 1) + np.roll(d, -1, 1))
        h = np.concatenate([d[:1], d, d[-1:]])
        d = 0.5 * d + 0.25 * (h[:-2] + h[2:])
    return d


def lire_tour(d, hauteurs, z, a):
    """`d` à la hauteur `z` et dans la direction `a`, entre les cases."""
    i = np.clip((z - hauteurs[0]) / (hauteurs[1] - hauteurs[0]), 0, len(hauteurs) - 1.001)
    j = (a - ANGLES[0]) / (ANGLES[1] - ANGLES[0]) % len(ANGLES)
    i0, j0 = i.astype(int), j.astype(int)
    u, w, j1 = i - i0, j - j0, (j0 + 1) % len(ANGLES)
    return (d[i0, j0] * (1 - w) + d[i0, j1] * w) * (1 - u) + (d[i0 + 1, j0] * (1 - w) + d[i0 + 1, j1] * w) * u


def souder(q, pres=8e-4):
    """Un numéro par endroit : les deux bords d'une couture sont au même, et bougent ensemble."""
    g = np.arange(len(q))
    a, b = [], []
    for i in range(0, len(q), 1000):
        d = ((q[i:i + 1000, None] - q[None]) ** 2).sum(-1)
        x, y = np.nonzero(d < pres * pres)
        a.append(x + i), b.append(y)
    a, b = np.concatenate(a), np.concatenate(b)
    while True:
        h = g.copy()
        np.minimum.at(h, a, g[b])
        if (h == g).all():
            return np.unique(g, return_inverse=True)[1].ravel()
        g = h


class Tailleur:
    def __init__(self, base, sq, serre=0.6):
        self.B, self.P, self.J, self.serre, self.fait = base.v[:perso.BODY], sq.v[:perso.BODY], base.J, serre, {}
        f = np.array([[q[0], q[a], q[a + 1]] for q in [[i for i, _ in q] for q in corps.base()[2]["body"]] for a in range(1, len(q) - 1)])
        noms, _, w = corps.rig()
        part = lambda *k: w[:perso.BODY][:, [i for i, n in enumerate(noms) if n.startswith(k)]].sum(1)
        self.bras = part("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")
        # La peau sous les habits, et de quel côté elle regarde
        z = self.B[:, 2]
        self.dessous = np.flatnonzero((z > 0.42) & (z < 1.56) & (part("hand", "thumb", "index", "middle", "ring", "pinky") < 0.1))
        self.nB, self.nP = normales(self.B, f)[self.dessous], normales(self.P, f)[self.dessous]
        J = self.J
        tronc = f[(self.bras[f] < 0.4).all(1) & (self.B[f][:, :, 2] < J["neck_01"][2] - 0.03).all(1)]
        pas = 0.01
        # Le tronc, de haut en bas
        self.h = h = np.arange(1.40, 0.70, -pas)
        axe = lambda z: np.array([0, 0.0])
        rb, rp = (coupes(v, tronc, h, axe) for v in (self.B, self.P))
        ceinture = int(np.argmin(np.abs(h - 1.02)))
        ajuste = lambda d: flou_angles(np.where(d < 0, serre * d, d))
        self.polo = ajuste(tomber(rp, pas, 0.10) - tomber(rb, pas, 0.10))
        self.berm = ajuste(tomber(rp, pas, 0.05, ceinture) - tomber(rb, pas, 0.05, ceinture))
        self.polo = np.maximum(self.polo, np.where(h[:, None] < 1.04, self.berm, -9))  # le polo reste par-dessus
        # Les jambes, autour de leur os
        self.hj = hj = np.arange(J["thigh_l"][2] - 0.02, J["calf_l"][2] - 0.06, -pas)
        self.jambe = {}
        for s, c in (("l", 1), ("r", -1)):
            a, b = J["thigh_" + s], J["calf_" + s]
            axe = lambda z: (a + (b - a) * (z - a[2]) / (b[2] - a[2]))[:2]
            cote = f[(self.B[f][:, :, 0] * c > -0.004).all(1) & (self.bras[f] < 0.4).all(1)]
            r0, r1 = (tomber(coupes(v, cote, hj, axe), pas, 0.04) for v in (self.B, self.P))
            self.jambe[s] = (axe, ajuste(r1 - r0))

    def suivre(self, q, combien=14):
        """De combien bouge le corps sous chaque point `q`."""
        out = np.zeros_like(q)
        for i in range(0, len(q), 800):
            d = ((q[i:i + 800, None] - self.B[None]) ** 2).sum(-1)
            k = np.argpartition(d, combien, 1)[:, :combien]
            w = 1 / (np.take_along_axis(d, k, 1) + 1e-5) ** 1.5
            out[i:i + 800] = ((self.P - self.B)[k] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)
        return out

    def hauteur(self, q, peau, n, combien=5):
        """À quelle hauteur au-dessus de la peau est chaque point `q`, et la normale de cette peau."""
        haut, vers = np.zeros(len(q)), np.zeros_like(q)
        for i in range(0, len(q), 800):
            d = ((q[i:i + 800, None] - peau[None]) ** 2).sum(-1)
            k = np.argpartition(d, combien, 1)[:, :combien]
            w = 1 / (np.take_along_axis(d, k, 1) + 2e-6)
            w /= w.sum(1, keepdims=True)
            vers[i:i + 800] = unit((n[k] * w[..., None]).sum(1))
            haut[i:i + 800] = (((q[i:i + 800, None] - peau[k]) * n[k]).sum(-1) * w).sum(1)
        return haut, vers

    def tour(self, d, h, q, axe):
        """Le déplacement vers le dehors, autour d'un axe."""
        c = np.array([axe(z) for z in q[:, 2]])
        r = q[:, :2] - c
        n = np.linalg.norm(r, axis=1)
        k = lire_tour(d, h, q[:, 2], np.arctan2(r[:, 1], r[:, 0]))
        return np.c_[r / np.maximum(n, 1e-4)[:, None] * k[:, None], np.zeros(len(q))]

    def tailler(self, nom, q, w, f):
        """Les points d'un habit pour cette personne. `w` : leurs poids sur les os."""
        J, z = self.J, q[:, 2]
        droit = lambda z_: np.array([0, 0.0])
        if nom == "polo":
            manche = w[:, [NUM[o + c] for o in ("upperarm_", "upperarm_tw_", "lowerarm_") for c in "lr"]].sum(1)
            haut = np.maximum(lisse(1.24, 1.36, z), lisse(0.15, 0.6, manche))
            suivi = self.suivre(q)
            # Une manche ne se resserre qu'à moitié sur un bras plus fin
            for s, c in (("l", 1), ("r", -1)):
                a, b = J["upperarm_" + s], J["lowerarm_" + s]
                axe = unit(b - a)
                r = q - a
                r = r - (r @ axe)[:, None] * axe
                n = unit(r)
                k = (suivi * n).sum(1) - (np.array([c * self.epaule(s), 0, 0]) * n).sum(1)
                suivi = suivi - np.where(k < 0, (1 - self.serre) * k, 0)[:, None] * n * ((q[:, 0] * c > abs(a[0])) * lisse(0.3, 0.8, manche))[:, None]
            d = self.tour(self.polo, self.h, q, droit) * (1 - haut)[:, None] + suivi * haut[:, None]
        else:
            bas = lisse(0.88, 0.78, z)
            d = self.tour(self.berm, self.h, q, droit) * (1 - bas)[:, None]
            for s, c in (("l", 1), ("r", -1)):
                d += self.tour(self.jambe[s][1], self.hj, q, self.jambe[s][0]) * (bas * (q[:, 0] * c > 0))[:, None]
        s = souder(q)
        combien = np.bincount(s)[:, None]
        moyen = lambda x: np.stack([np.bincount(s, c) for c in x.T], 1) / combien
        g = s[f]
        V = Voisins(g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 2] != g[:, 0])], len(combien))
        Q, d = moyen(q), moyen(d)
        for _ in range(12):
            d = 0.4 * d + 0.6 * V.moyenne(d)
        # Le col est plié et sa patte est doublée : deux épaisseurs qui se touchent bougent ensemble, sinon l'une traverse l'autre
        ensemble = lambda d: d
        if nom == "polo":
            pli = lisse(1.21, 1.25, Q[:, 2]) * lisse(0.19, 0.16, np.linalg.norm(Q[:, :2] - J["neck_01"][:2], axis=1))
            ici = np.flatnonzero(pli > 0)
            e = np.stack([((Q[ici] - a) ** 2).sum(1) for a in Q[ici]])
            pres = np.argpartition(e, 40, 1)[:, :40]
            poids = np.exp(-np.take_along_axis(e, pres, 1) / (2 * 0.007 ** 2))
            poids = (poids / poids.sum(1, keepdims=True))[..., None]

            def ensemble(d):
                out = d.copy()
                out[ici] += ((d[ici][pres] * poids).sum(1) - d[ici]) * pli[ici][:, None]
                return out
        d = ensemble(d)
        # Il reste au moins aussi loin de cette peau-ci que de l'autre, tant qu'il en est près
        avant, _ = self.hauteur(Q, self.B[self.dessous], self.nB)
        marge = np.clip(avant, 0.002, 0.014 if nom == "polo" else 0.02)
        for _ in range(6):
            h, n = self.hauteur(Q + d, self.P[self.dessous], self.nP)
            pousse = n * (np.clip(marge - h, 0, 0.02) * (h > -0.05))[:, None]
            for _ in range(2):
                doux = V.moyenne(pousse)
                pousse = np.where(np.linalg.norm(doux, axis=1, keepdims=True) > np.linalg.norm(pousse, axis=1, keepdims=True), doux, pousse)
            d = d + ensemble(pousse)
        h, _ = self.hauteur(Q + d, self.P[self.dessous], self.nP)
        print("%-12s à %.1f mm de la peau au plus près (%.1f sur la base), %d points sous la marge" % (nom, 1000 * h.min(), 1000 * avant.min(), (h < marge - 0.002).sum()))
        neuf = q + d[s]
        if nom == "bermuda":  # une jambe ne passe pas du côté de l'autre
            for c in (1, -1):
                k = (q[:, 0] * c > 0.004) & (z < 0.80)
                neuf[k, 0] = c * np.maximum(neuf[k, 0] * c, 0.004)
        self.fait[nom] = q, neuf - q
        return neuf, normales(neuf, f, s) - normales(q, f, s)

    def cacher(self, va, vb, n):
        """La peau `vb` de cette personne là où un habit la couvre. Le tissu glisse le long de la jambe quand on s'accroupit : elle ne
        dépasse donc jamais celle de la base (`va`, normales `n`) de plus que le tissu ne s'est écarté dans les parages."""
        J, out = self.J, vb.copy()
        for s, c in (("l", 1), ("r", -1)):
            a, b = J["upperarm_" + s], J["lowerarm_" + s]
            t = (va - a) @ (b - a) / ((b - a) @ (b - a))
            cote, jambe = va[:, 0] * c > 0, va[:, 2] < J["thigh_l"][2]
            for nom, k, os_, glisse in (("bermuda", lisse(0.44, 0.515, va[:, 2]) * (cote & jambe), J["calf_" + s] - J["thigh_" + s], 0), ("polo", lisse(0.74, 0.64, t) * (cote & ~jambe & (np.abs(va[:, 0]) > abs(a[0]))), b - a, c * self.epaule(s))):
                qui = np.flatnonzero(k > 0)
                q, d = self.fait[nom]
                pres = (q[:, 0] * c > 0) & (nom == "bermuda" or (np.abs(q[:, 0]) > abs(a[0]) - 0.02))
                q, d = q[pres], d[pres] - [glisse, 0, 0]
                # Des voisins pris en long : trois fois plus loin le long de l'os qu'autour
                os_ = unit(os_)
                serre = lambda x: x - (x @ os_)[:, None] * os_ * (1 - 1 / 3)
                e = ((serre(va[qui])[:, None] - serre(q)[None]) ** 2).sum(-1)
                i = np.argpartition(e, 24, 1)[:, :24]
                libre = np.sort((d[i] * n[qui][:, None]).sum(-1), 1)[:, :6].mean(1) - 0.001
                if nom == "bermuda":  # le genou plié écrase l'épaisseur du tissu autour de lui
                    libre = np.minimum(libre, 0.3 * libre + 0.02 * lisse(0.6, 0.72, va[qui, 2]))
                r = vb[qui] - va[qui] - [glisse, 0, 0]
                trop = np.maximum((r * n[qui]).sum(1) - libre, 0)
                out[qui] -= n[qui] * (trop * k[qui])[:, None]
        # Accroupi, le mollet touche l'ourlet, et le tissu pend contre son côté intérieur ; les chaussettes sont les mêmes pour tous
        z = va[:, 2]
        libre = np.where(z > 0.3, 0.002 + 0.03 * lisse(0.45, 0.33, z), 0.001 + 0.03 * lisse(0.19, 0.27, z))
        dedans = lisse(0.35, 0.05, n[:, 0] * np.sign(va[:, 0]))
        libre = np.minimum(libre, 0.001 + 0.03 * (1 - dedans))
        trop = np.maximum(((out - va) * n).sum(1) - libre, 0) * (z < 0.5) * (np.abs(va[:, 0]) < 0.3)
        return out - n * trop[:, None]

    def epaule(self, s):
        return (self.P - self.B)[(self.bras > 0.98) & (self.B[:, 0] * (1 if s == "l" else -1) > 0)][:, 0].mean() * (1 if s == "l" else -1)


# ---- Le paquet

def ecart(P, nom, lu, avant, apres, n):
    """Une pièce qui a les mêmes points que celle de la base : `avant` et `apres` dans l'ordre du jeu, repère de three.js."""
    A = lu.voisins(nom, len(avant))
    d = apres - avant
    P.entiers(nom + ".ecart", np.round(d / PAS), "i2", voisins=A, pas=PAS)
    P.entiers(nom + ".normales", np.round(unit(n) * 127), "i1", voisins=A)
    return np.linalg.norm(d, axis=1).max()


def grosseur(base, sq, lots, tete):
    """Combien il est plus large que l'homme de la base autour de chaque os, vu de dos et tout habillé : le jeu s'en sert pour
    savoir ce qu'il cache (`outline` dans lib/lanceur.js). `lots` : (points de la base, les siens, poids des os). `tete` : les
    points de ses cheveux et de son chapeau."""
    A, B, W = (np.concatenate([l[k] for l in lots]) for k in range(3))
    bras = sum(W[:, OS.index(f"{o}_{s}")] for o in ("upperarm", "lowerarm", "hand") for s in "lr")
    dit = {}
    for o in ("neck_01", "spine_02", "pelvis"):
        # Ce que l'on voit de dos : sa demi-largeur à la hauteur de l'os.
        k = (np.abs(A[:, 2] - base.J[o][2]) < 0.035) & (bras < 0.2)
        dit[o] = np.percentile(np.abs(B[k, 0]), 95) / np.percentile(np.abs(A[k, 0]), 95)
    for o, suite in (("upperarm", "lowerarm"), ("lowerarm", "hand"), ("thigh", "calf"), ("calf", "foot")):
        r = []
        for s in "lr":
            k = W[:, OS.index(f"{o}_{s}")] > 0.6
            for S, X in ((base, A), (sq, B)):
                a, b = S.J[f"{o}_{s}"], S.J[f"{suite}_{s}"]
                u = unit((b - a)[None])[0]
                d = X[k] - a
                r.append(np.percentile(np.linalg.norm(d - (d @ u)[:, None] * u, axis=1), 80))
        dit[o + "_l"] = dit[o + "_r"] = (r[1] + r[3]) / (r[0] + r[2])
    if len(tete):
        # Le crâne du jeu : une boule de 12 cm autour d'un point au-dessus de l'os de la tête. Ses cheveux la dépassent ou non.
        c = sq.J["head"] + [0, -0.02, 0.1]
        dit["head"] = max(1, np.percentile(np.linalg.norm((tete - c)[:, [0, 2]], axis=1), 90) / 0.12)
    return {o: round(float(x), 3) for o, x in dit.items() if abs(x - 1) > 0.03}


def paquet(peau, leger, dossier, sortie, nom):
    os.makedirs(sortie, exist_ok=True)
    p = perso.GENS[nom]
    base, sq = Squelette(perso.points(perso.GENS["base"])), Squelette(perso.points(p))
    P = Paquet()
    tenue = p.get("tenue", {})
    P.tete["taille"] = round(p.get("haut", sq.haut) / sq.haut, 4)
    P.tete["couleurs"], P.tete["sans"] = tenue.get("couleurs", {}), tenue.get("sans", [])
    P.reels("repos", np.array([base.J[o] if o == "ventre" else sq.J[o] for o in OS]) @ C.T, "u2")
    T, lots = Tailleur(base, sq), []
    for x in ("polo", "bermuda"):
        h = Lu(f"{leger}/{x}.bin")
        avant, f = h.reels(x + ".points"), h.entiers(x + ".faces")
        q, w = avant @ C, np.zeros((len(avant), len(OS)))
        np.put_along_axis(w, h.entiers(x + ".os"), h.entiers(x + ".poids") / 255, 1)
        apres, tourne = T.tailler(x, q, w, f)
        lots.append((q, apres, w))
        n = h.entiers(x + ".normales") / 127 @ C + tourne
        print("%-12s jusqu'à %5.1f mm de la base" % (x, 1000 * ecart(P, x, h, avant, apres @ C.T, n @ C.T)))
    lu = Lu(leger + "/corps.bin")
    propres = []
    for x in COMMUNES:
        a, b = np.load(f"{peau}/{x}.npz"), np.load(f"{dossier}/{x}.npz")
        if len(a["v"]) != len(b["v"]) or (a["f"] != b["f"]).any():
            propres.append(x)
            continue
        va, vb = a["v"].astype(float), b["v"].astype(float)
        if x == "peau":
            fin = sous_les_habits(va, base.J)[:, None]
            va, vb = va - a["n"] * fin, T.cacher(va, vb, a["n"]) - b["n"] * fin
            lots.append((va, vb, a["w"]))
        o = morton(np.concatenate([va, 0.0 * va[:, :1]], 1)[:, :3])
        avant = lu.reels(x + ".points")
        faux = np.abs((va @ C.T)[o] - avant).max()
        assert faux < 1e-4, f"{x} : l'ordre des points n'est pas celui du jeu ({faux * 1000:.2f} mm)"
        print("%-12s jusqu'à %5.1f mm de la base" % (x, 1000 * ecart(P, x, lu, avant, (vb @ C.T)[o], (b["n"] @ C.T)[o])))
    # Ses pièces à lui, faites par coiffer.py, puis ses images
    P.tete["pieces"] = {x: m for x, m in tenue.get("pieces", {}).items() if os.path.exists(f"{dossier}/{x}.npz")}
    for x in P.tete["pieces"]:
        simple(P, [dossier], x)
    tete = np.concatenate([np.zeros((0, 3))] + [np.load(f"{dossier}/{x}.npz")["v"] for x in P.tete["pieces"] if x in ("coupe", "chapeau")])
    P.tete["gros"] = grosseur(base, sq, lots, tete)
    # Pour les caméras : sa taille avec ce qu'il a sur la tête, à côté de l'homme de la base et de ses cheveux.
    sommet = 1.7345  # le haut des cheveux courts de coiffes.py
    P.tete["haut"] = round(P.tete["taille"] * max([1, *tete[:, 2] / sommet]), 4)
    print("plus gros que la base :", P.tete["gros"], "; taille", P.tete["taille"], "et", P.tete["haut"], "avec sa coiffe")
    P.tete["images"] = {}
    for x, (cote, q) in {"peau_couleur": (1024, 82), "peau_relief": (1024, 74), "peau_matiere": (512, 72), **tenue.get("images", {})}.items():
        if os.path.exists(f"{dossier}/{x}.png"):
            P.tete["images"][x] = int(not x.endswith(("relief", "matiere")))
            image([dossier], x, sortie, cote, q, sous=f"{nom}_{x}")
    P.ecrire(f"{sortie}/{nom}.bin")
    if propres:
        print("ATTENTION, d'autres points que la base :", propres)


if __name__ == "__main__":
    paquet(*sys.argv[1:5], os.environ["LANCEUR_FORME"])

"""La version du téléphone : le tissu simulé devient quelques dizaines de plis à mélanger, et tout est rangé au plus serré.
python alleger.py plis <geste> dossier_habits dossier_travail [0/2]   une fois par geste ; 0/2 puis 1/2 : partagé entre deux processus
python alleger.py paquet dossier_habits dossier_travail dossier_final
python alleger.py fixe dossiers_des_pieces dossier_final, puis images, puis peser
python alleger.py jeu dossier_final ../../public/lanceur   en dernier : les seuls fichiers que le jeu lit
À l'écran, un habit = sa forme moyenne + une somme de plis (morph targets), puis les os, comme la peau."""
import glob, json, os, sys, time
import numpy as np
from PIL import Image
import perso
import corps
from apercu import C, quatre, tourne
from couture import Bermuda, Polo
from geste import GESTES, Mains
from squelette import NUM, OS, PARENT, Squelette, quat, unit
from texture import normales
from tissu import flexion

FIN = (0.0005, 0.018, 0.0004)  # précision gardée : la place d'un pli (m), sa normale (rad), sa dose (m)
IPS = 30  # images par seconde gardées ; les tissus sont simulés à 60, les gestes calculés à 120
PLIS = {"polo": 24, "bermuda": 18}  # par point ; un habit a huit zones, chacune avec ses propres doses
MAILLE = {"polo": 0, "bermuda": 0.0165}  # écart voulu entre deux points ; 0 : on garde tout


def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- Étape 1 : le tissu, image par image, propre et ramené à la pose de repos

class Voisins:
    def __init__(self, f, n):
        e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
        e = np.unique(np.sort(e, 1), axis=0)
        self.a, self.b, self.n = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]], n
        self.d = np.maximum(np.bincount(self.a, minlength=n), 1)
        o = np.argsort(self.a, kind="stable")
        self.vers, (self.qui, self.debut) = self.b[o], np.unique(self.a[o], return_index=True)

    def moyenne(self, x):
        out = np.zeros_like(x)
        d = self.d[self.qui].astype(x.dtype)
        out[self.qui] = np.add.reduceat(x[self.vers], self.debut, axis=0) / (d if x.ndim == 1 else d.reshape(-1, *[1] * (x.ndim - 1)))
        return out

    def mini(self, x):
        out = x.copy()
        np.minimum.at(out, self.a, x[self.b])
        return out


def proches(P, Q, k):
    d = (P * P).sum(1)[:, None] + (Q * Q).sum(1)[None] - 2 * P @ Q.T
    i = np.argpartition(d, k, 1)[:, :k]
    return i, np.maximum(np.take_along_axis(d, i, 1), 0)


class Repassage:
    """Le tissu coincé se froisse en pointes : là où deux triangles voisins font un angle trop vif, on le lisse. Les vrais plis, plus larges, restent."""

    def __init__(self, f, n):
        cote = {}
        for i, t in enumerate(f.tolist()):
            for k in range(3):
                a, b = t[k], t[(k + 1) % 3]
                cote.setdefault((min(a, b), max(a, b)), []).append((i, t[(k + 2) % 3]))
        bord = np.array([e for e, q in cote.items() if len(q) == 1])
        self.f, self.n = f, n
        self.e = np.array([(*e, q[0][1], q[1][1]) for e, q in cote.items() if len(q) == 2])
        self.t = np.array([(q[0][0], q[1][0]) for q in cote.values() if len(q) == 2])
        au_bord = np.zeros(n, bool)
        au_bord[bord] = True
        e = np.array(list(cote))
        a, b = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]]
        garde = ~au_bord[a]  # un point du bord ne glisse que le long du bord
        a, b = np.r_[a[garde], bord[:, 0], bord[:, 1]], np.r_[b[garde], bord[:, 1], bord[:, 0]]
        o = np.argsort(a, kind="stable")
        self.vers, (self.qui, self.debut) = b[o], np.unique(a[o], return_index=True)
        self.d = np.diff(np.r_[self.debut, len(o)])

    def moyenne(self, x):
        out = x.copy()
        out[self.qui] = np.add.reduceat(x[self.vers], self.debut, axis=0) / self.d.reshape(-1, *[1] * (x.ndim - 1))
        return out

    def vif(self, X):
        """À quel point le tissu est froissé autour de chaque point : 0 lisse, 1 en pointe."""
        a, b, c = (X[self.f[:, k]] for k in range(3))
        n = np.cross(b - a, c - a)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        k = lisse(0.72, 0.10, (n[self.t[:, 0]] * n[self.t[:, 1]]).sum(1))
        out = np.zeros(self.n)
        for j in range(4):
            np.maximum.at(out, self.e[:, j], k)
        return out

    def passer(self, X, tours=4, doux=10, partout=0.0):
        for i in range(tours):
            c = self.vif(X)
            for _ in range(3):
                c = np.maximum(c, 0.92 * self.moyenne(c))
            c = np.maximum(self.moyenne(self.moyenne(c)), partout)[:, None] * 0.62
            for _ in range(doux):
                X = X + c * (self.moyenne(X) - X)
        return X


def decoller(P, Q, N, marge, rayon=0.035, maxi=0.02, fond=-0.03):
    """De combien repousser les points `P` pour rester à `marge` au-dessus de la surface des points `Q` (normales `N`).
    Un point enfoncé de plus de `fond` y est voulu (le polo dans le pli de l'aine) : on le laisse."""
    P, Q, N = P.astype(np.float32), Q.astype(np.float32), N.astype(np.float32)
    i, d = proches(P, Q, 5)
    w = 1 / (d + 2e-6)
    w /= w.sum(1, keepdims=True)
    n = unit((N[i] * w[..., None]).sum(1))
    h = (((P[:, None] - Q[i]) * N[i]).sum(-1) * w).sum(1)
    pousse = np.clip(marge - h, 0, maxi) * (np.sqrt(d.min(1)) < rayon) * lisse(fond, fond * 0.35, h)
    return n * pousse[:, None]


def tendre(X, f, V, ou, tours=70):
    """Un tissu tendu enjambe un creux au lieu d'y descendre : là où `ou` le dit, chaque point sort vers la moyenne de ses voisins, et ne rentre jamais."""
    n = normales(X, f) * ou[:, None]
    for _ in range(tours):
        d = (V.moyenne(X) - X) * n
        X = X + n * np.maximum(d.sum(1), 0)[:, None]
    return X


def dans_le_temps(X, s):
    """Lisse `X` (images, ...) par une gaussienne d'écart `s` images."""
    r = int(np.ceil(3 * s))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k = (k / k.sum()).astype(np.float32)
    Y = np.concatenate([np.repeat(X[:1], r, 0), X, np.repeat(X[-1:], r, 0)]).astype(np.float32)
    out = np.zeros_like(X, np.float32)
    for i, a in enumerate(k):
        out += a * Y[i:i + len(X)]
    return out


def calmer(X, repos, V):
    """Le tissu simulé tremble là où il est coincé (entre la cuisse et le ventre). `X` : (images, points, 3), au repos, 60 par seconde.
    On mesure ce tremblement, et on lisse d'autant plus ; ce qui bouge vraiment, sans trembler, garde son élan."""
    X = X.astype(np.float32)
    d = X[4:] - 4 * X[3:-1] + 6 * X[2:-2] - 4 * X[1:-3] + X[:-4]
    J = np.linalg.norm(d, axis=2) / 8.4 * 1000  # en millimètres
    J = dans_le_temps(np.concatenate([J[:1], J[:1], J, J[-1:], J[-1:]]), 12).T
    for _ in range(5):
        J = 0.4 * J + 0.6 * V.moyenne(J)
    J = J.T
    echelle, seuils = (1.5, 4.0, 10.0, 22.0), np.log([0.12, 0.45, 1.3, 3.5])
    niveau = np.interp(np.log(J + 1e-6), seuils, np.arange(4)).astype(np.float32)
    out = np.zeros_like(X)
    for i, e in enumerate(echelle):
        out += np.clip(1 - np.abs(niveau - i), 0, 1)[..., None] * dans_le_temps(X, e)
    # Et on défroisse : l'écart à la forme qui suit le corps devient plus doux d'un point à l'autre
    U = (out - repos.astype(np.float32)).transpose(1, 0, 2)
    k = (0.75 * lisse(0.25, 1.6, J)).T[..., None].astype(np.float32)
    k0 = np.maximum(k, 0.12)
    for i in range(10):
        U = U + (k if i > 1 else k0) * (V.moyenne(U) - U)
    return U.transpose(1, 0, 2) + repos.astype(np.float32), J


class Os:
    """Les os d'un geste, et le chemin inverse : d'un point posé à sa place au repos."""

    def __init__(self, sq, g):
        self.R = np.stack([g["R"][o] for o in OS], 1)
        self.T = np.stack([g["at"][o] for o in OS], 1) - np.einsum("koij,oj->koi", self.R, np.array([sq.J[o] for o in OS]))

    def melange(self, k, i, w):
        return np.einsum("pj,pjab->pab", w, self.R[k][i]), np.einsum("pj,pja->pa", w, self.T[k][i])

    def poser(self, k, q, i, w):
        M, T = self.melange(k, i, w)
        return np.einsum("pab,pb->pa", M, q) + T, M


def arrondi(w):
    """Quatre os par point, avec les poids tels que le téléphone les lira (en 255e)."""
    i, k = quatre(w)
    k = np.round(k * 255)
    k[:, 0] += 255 - k.sum(1)
    return i, (k / 255).astype(np.float64)


class Propre:
    """Une image du tissu simulé, nettoyée : calmée, repassée, hors du corps, le polo par-dessus le bermuda, puis cousue."""

    def __init__(self, geste, habits):
        self.geste, self.sq = geste, Squelette()
        sq = self.sq
        J = sq.J
        polo, berm = self.polo, self.berm = Polo(np.load(habits + "/polo.npz"), sq, True), Bermuda(np.load(habits + "/bermuda.npz"), sq, True)
        g = self.g = GESTES[geste](sq, Mains(sq))
        self.os = Os(sq, g)
        plie = flexion(sq, self.os.R)
        self.debout = 1 - np.maximum(plie["l"], plie["r"])
        A = {k: np.load(f"{habits}/{k}_{geste}.npy", mmap_mode="r") for k in ("polo", "bermuda")}
        self.n = (len(A["polo"]) - 1) // 2 + 1
        v = sq.v[:perso.BODY]
        f = np.array([[q[0], q[a], q[a + 1]] for q in [[i for i, _ in q] for q in corps.base()[2]["body"]] for a in range(1, len(q) - 1)])
        nr, w = normales(v, f), sq.peau()
        pris = lambda *o: w[:, [NUM[x + s] for x in o for s in "lr"]].sum(1)
        bras, jambe = pris("upperarm_", "upperarm_tw_", "lowerarm_"), pris("thigh_", "calf_")
        morceaux = {"bras": (bras > 0.6) & (v[:, 2] > J["lowerarm_l"][2] - 0.10), "jambe": (jambe > 0.6) & (v[:, 2] > J["calf_l"][2] - 0.10),
                    "cou": (np.linalg.norm(v - J["neck_01"], axis=1) < 0.20) & (v[:, 2] > J["neck_01"][2] - 0.13) & (bras < 0.2)}
        self.corps = {k: (v[m], nr[m], *arrondi(w[m])) for k, m in morceaux.items()}
        self.bas_polo = np.flatnonzero(polo.v[:, 2] < J["pelvis"][2] + 0.14)
        self.manche = np.flatnonzero(np.abs(polo.v[:, 0]) > np.abs(J["upperarm_l"][0]) + 0.02)
        self.jambes = np.flatnonzero(berm.v[:, 2] < J["thigh_l"][2] - 0.10)
        self.haut_b = np.flatnonzero(berm.v[:, 2] > polo.v[polo.bas][:, 2].mean() - 0.26)
        self.Vp, self.Vb = Voisins(polo.f, len(polo.v)), Voisins(berm.f, len(berm.v))
        self.fer = {"polo": Repassage(polo.f, len(polo.v)), "bermuda": Repassage(berm.f, len(berm.v))}
        self.au_bord = np.zeros(len(polo.v), bool)
        self.au_bord[polo.bas] = True
        # Le creux des fesses, que le tissu enjambe
        self.creux = {}
        for nom, h in (("polo", polo), ("bermuda", berm)):
            x, _, z = h.v.T
            derriere = lisse(0.1, 0.5, normales(h.v, h.f)[:, 1])
            self.creux[nom] = derriere * lisse(0.085, 0.045, np.abs(x)) * lisse(0.80, 0.86, z) * lisse(1.08, 1.00, z)
        # Et le bas du polo, devant : debout, il tombe droit d'une cuisse à l'autre
        x, _, z = polo.v.T
        self.devant = lisse(0.15, -0.35, normales(polo.v, polo.f)[:, 1]) * lisse(0.21, 0.15, np.abs(x)) * lisse(1.20, 1.04, z)
        self.pw, self.bw = arrondi(polo.poids), arrondi(berm.poids)
        self.col = slice(polo.col_points[0], polo.col_points[0] + polo.col_points[1])
        # Ramené au repos, calmé ; il sera reposé image par image
        self.calme = {}
        for nom, h, V in (("polo", polo, self.Vp), ("bermuda", berm, self.Vb)):
            i4, w4 = arrondi(h.w)
            W = np.empty_like(A[nom][:], np.float32)
            for k in range(len(W)):
                M, T = self.os.melange(min(2 * k, len(g["t"]) - 1), i4, w4)
                W[k] = np.einsum("pab,pb->pa", np.linalg.inv(M), A[nom][k] - T)
            W, J_ = calmer(W, h.v, V)
            self.calme[nom] = (W[::2], i4, w4)
            print(f"{geste} {nom} : tremblement moyen {J_.mean():.2f} mm, {100 * (J_ > 0.45).mean():.0f} % du temps au-dessus d'un demi-millimètre", flush=True)

    def image(self, k):
        """Les points du polo et du bermuda, dans le monde, à la 30e de seconde `k`."""
        polo, berm, Vp, Vb, haut_b, bas_polo = self.polo, self.berm, self.Vp, self.Vb, self.haut_b, self.bas_polo
        q = self.q = min(4 * k, len(self.g["t"]) - 1)
        X = {x: self.calme[x][0][k].astype(float) for x in ("polo", "bermuda")}
        # En se relevant, le polo garde des poches de tissu sur le ventre : debout, son écart à la coupe redevient doux
        devant = (self.devant * self.debout[q])[:, None]
        U = X["polo"] - polo.v
        for _ in range(140):
            U = U + 0.9 * devant * (Vp.moyenne(U) - U)
        X["polo"] = polo.v + U
        P, B = (self.os.poser(q, X[x], *self.calme[x][1:])[0] for x in ("polo", "bermuda"))
        S = self.S = {}
        for nom, (r, m, i, ww) in self.corps.items():
            p, M = self.os.poser(q, r, i, ww)
            S[nom] = (p, unit(np.einsum("pab,pb->pa", M, m)))
        for tour in range(2):
            P, B = self.fer["polo"].passer(P), self.fer["bermuda"].passer(B)
            # Le bermuda hors des jambes, les manches hors des bras
            B[self.jambes] += decoller(B[self.jambes], *S["jambe"], 0.005)
            P[self.manche] += decoller(P[self.manche], *S["bras"], 0.005)
        P, B = tendre(P, polo.f, Vp, np.maximum(self.creux["polo"], devant[:, 0])), tendre(B, berm.f, Vb, self.creux["bermuda"])
        # Le polo par-dessus le bermuda, et le bermuda qui s'efface dessous
        nb = normales(B, berm.f)
        haut = self.debout[q]  # accroupi, un bout du polo se cache dans le pli de l'aine ; debout, plus rien ne doit rester dessous
        avant = P
        for tour in range(3):
            d = np.zeros_like(P)
            d[bas_polo] = decoller(P[bas_polo], B[::2], nb[::2], 0.006 if tour < 2 else 0.005, 0.035 + 0.025 * haut, 0.02 + 0.03 * haut, -0.014 - 0.05 * haut)
            if tour < 2:
                d = np.maximum(np.abs(d), 0.9 * np.abs(Vp.moyenne(d))) * np.sign(d + 0.5 * Vp.moyenne(d))
            P = P + d
        # Là où il a fallu pousser fort, le tissu fait des pointes : on les efface (la page décale la profondeur, un frôlement ne se voit pas)
        c = lisse(0.004, 0.018, np.linalg.norm(P - avant, axis=1))
        for _ in range(3):
            c = np.maximum(c, 0.9 * Vp.moyenne(c))
        c = np.maximum(c, 0.8 * devant[:, 0])
        for _ in range(14):
            P = P + 0.55 * c[:, None] * (self.fer["polo"].moyenne(P) - P)
        i, dd = proches(B[haut_b].astype(np.float32), P[bas_polo].astype(np.float32), 1)
        i = bas_polo[i[:, 0]]
        e = P[i] - B[haut_b]
        h = (e * nb[haut_b]).sum(1)
        cote = np.linalg.norm(e - h[:, None] * nb[haut_b], axis=1)
        c = np.zeros(len(B))
        c[haut_b] = (h > -0.012) & (h < 0.06) & (cote < 0.016) & ~self.au_bord[i]
        c = Vb.mini(Vb.mini(c))
        for _ in range(5):
            c = 0.5 * c + 0.5 * Vb.moyenne(c)
        B -= nb * (0.008 * c)[:, None]
        return P, B

    def au_repos(self, k):
        """Les deux pièces finies, col et ourlets compris, ramenées à la pose de repos : {nom: (points, normales)}."""
        out = {}
        for nom, h, x, (i4, w4) in zip(("polo", "bermuda"), (self.polo, self.berm), self.image(k), (self.pw, self.bw)):
            p, m = h.poser(x)
            if nom == "polo":
                for _ in range(2):
                    p[self.col] += decoller(p[self.col], *self.S["cou"], 0.0030, 0.03)
            M, T = self.os.melange(self.q, i4, w4)
            I = np.linalg.inv(M)
            out[nom] = np.einsum("pab,pb->pa", I, p - T), unit(np.einsum("pab,pb->pa", I, m))
        return out


def plis(geste, habits, travail, part="0/1"):
    t0 = time.time()
    part, parts = map(int, part.split("/"))
    O = Propre(geste, habits)
    qui = range(part, O.n, parts)
    X = {nom: np.zeros((2, len(qui), len(h.pres), 3), np.float32) for nom, h in (("polo", O.polo), ("bermuda", O.berm))}
    for rang, k in enumerate(qui):
        for nom, r in O.au_repos(k).items():
            X[nom][:, rang] = r
    os.makedirs(travail, exist_ok=True)
    for nom, (p, m) in X.items():
        np.save(f"{travail}/{nom}_{geste}_p{part}.npy", p), np.save(f"{travail}/{nom}_{geste}_n{part}.npy", m)
    print(f"{geste} {part}/{parts} fini en {time.time() - t0:.0f} s")


def relire(travail, nom, geste):
    """Les images d'un geste, rassemblées, avec un dernier souffle de lissage : une poussée d'un instant ne claque pas."""
    out = []
    for x in "pn":
        P = [np.load(f) for f in sorted(glob.glob(f"{travail}/{nom}_{geste}_{x}[0-9].npy"))]
        X = np.empty((sum(map(len, P)), *P[0].shape[1:]), np.float32)
        for i, a in enumerate(P):
            X[i::len(P)] = a
        out.append(dans_le_temps(X, 0.9))
    return out[0], unit(out[1])


# ---- Étape 2 : quelques plis à mélanger, et des fichiers serrés

def morton(q):
    """Un ordre où deux points qui se suivent sont voisins."""
    q = ((q - q.min(0)) / np.maximum((q - q.min(0)).max(), 1e-9) * 1023).astype(np.int64)
    out = np.zeros(len(q), np.int64)
    for b in range(10):
        for a in range(q.shape[1]):
            out |= ((q[:, a] >> b) & 1) << (b * q.shape[1] + a)
    return np.argsort(out, kind="stable")


class Paquet:
    """Un fichier : l'en-tête en JSON, puis des tableaux d'entiers écrits en écarts, octet par octet : la compression du site fait le reste."""

    def __init__(self):
        self.tete, self.brut = {"tables": {}}, []
        self.n = 0

    def entiers(self, nom, a, genre, ordre=1, voisins=None, **plus):
        """`a` : (n, c). Chaque colonne à la suite, en écarts : avec la ligne d'avant (`ordre` 1), avec l'élan des deux d'avant (2),
        ou avec la moyenne des points voisins déjà écrits (`voisins`)."""
        a = np.asarray(a)
        a = a.reshape(len(a), -1)
        t = {"i1": np.int8, "u1": np.uint8, "i2": np.int16, "u2": np.uint16}[genre]
        larg = np.dtype(t).itemsize
        d = a.astype(t).astype(np.int64)
        assert np.abs(d - a).max() < 1, nom + " déborde"
        if voisins is not None:
            e = d - voisins.prevoir(d)
            plus["voisins"] = 1
        else:
            e = d.copy()
            for _ in range(ordre):
                e[1:] = e[1:] - e[:-1]
            if ordre > 1:
                plus["ordre"] = ordre
        e = e.T.ravel()
        if larg == 2:  # les petits écarts négatifs restent petits : le signe passe dans le dernier bit
            s = e.astype(np.uint16).astype(np.int16).astype(np.int32)
            z = ((s << 1) ^ (s >> 15)).astype(np.uint16)
            b = np.concatenate([(z & 255).astype(np.uint8), (z >> 8).astype(np.uint8)])
        else:
            s = e.astype(np.uint8).astype(np.int8).astype(np.int16)
            b = ((s << 1) ^ (s >> 7)).astype(np.uint8)
        self.tete["tables"][nom] = {"ou": self.n, "forme": list(a.shape), "genre": genre, **plus}
        self.brut.append(b.tobytes())
        self.n += b.nbytes

    def reels(self, nom, a, genre, **plus):
        """Des nombres à virgule, ramenés à l'étendue de l'entier choisi."""
        a = np.asarray(a, float)
        a = a.reshape(len(a), -1)
        lo, hi = a.min(0), a.max(0)
        m = {"u1": 255, "u2": 65535}[genre]
        e = np.maximum((hi - lo) / m, 1e-12)
        self.entiers(nom, np.round((a - lo) / e), genre, **plus, bas=[float("%.7g" % x) for x in lo], pas=[float("%.7g" % x) for x in e])

    def ecrire(self, chemin):
        j = json.dumps(self.tete, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        open(chemin, "wb").write(np.uint32([len(j)]).tobytes() + j + b"".join(self.brut))


class Avant:
    """Pour chaque point, ses voisins écrits avant lui."""

    def __init__(self, f, n):
        e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
        e = np.unique(np.sort(e, 1), axis=0)
        self.a, self.b, self.n = e[:, 1], e[:, 0], n
        self.d = np.bincount(self.a, minlength=n)

    def prevoir(self, x):
        out = np.zeros_like(x)
        for c in range(x.shape[1]):
            out[:, c] = np.bincount(self.a, x[self.b, c], self.n).astype(np.int64) // np.maximum(self.d, 1)
        seul = np.flatnonzero(self.d == 0)
        out[seul] = x[np.maximum(seul - 1, 0)] * (seul > 0)[:, None]
        return out


def ranger(P, nom, v, n, uv, f, w, mines=None, attributs=None, plis_=None, soude=None):
    """Une pièce du personnage dans un paquet."""
    o = morton(np.concatenate([v, 0.0 * v[:, :1]], 1)[:, :3])
    ou = np.empty(len(o), int)
    ou[o] = np.arange(len(o))
    f = ou[np.asarray(f)]
    f = np.stack([np.take_along_axis(f, ((f.argmin(1) + i) % 3)[:, None], 1)[:, 0] for i in range(3)], -1)
    f = f[np.lexsort((f[:, 1], f[:, 0]))]
    i, k = arrondi(w)
    P.entiers(nom + ".faces", f, "u2")
    A = Avant(f, len(v))
    P.reels(nom + ".points", (v @ C.T)[o], "u2", voisins=A)
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1) if plis_ else unit(n)
    P.entiers(nom + ".normales", np.round((n @ C.T)[o] * 127), "i1", voisins=A)
    P.reels(nom + ".uv", uv[o], "u2", voisins=A)
    P.entiers(nom + ".os", i[o], "u1")
    P.entiers(nom + ".poids", np.round(k * 255)[o], "u1")
    for a, x in (attributs or {}).items():
        P.reels(f"{nom}.a_{a}", np.asarray(x)[o], "u1")
    for a, (dv, dn) in (mines or {}).items():
        dv, dn = (dv @ C.T)[o], (dn @ C.T)[o]
        qui = np.flatnonzero((np.abs(dv).max(1) > 4e-5) | (np.abs(dn).max(1) > 0.012))
        if len(qui):
            e, m = max(np.abs(dv).max(), 1e-6), max(np.abs(dn).max(), 1e-6)
            P.entiers(f"{nom}.mine_{a}.qui", qui, "u2")
            P.entiers(f"{nom}.mine_{a}.p", np.round(dv[qui] / e * 127), "i1", pas=float(e / 127))
            P.entiers(f"{nom}.mine_{a}.n", np.round(dn[qui] / m * 127), "i1", pas=float(m / 127))
    if plis_:
        bp, bn, pas, zone = plis_  # (plis, points, 3) en entiers ; `pas` : ce que vaut une unité de normale, par pli
        K = len(bp)
        P.entiers(nom + ".zones", np.round(zone[o] * 255), "u1", voisins=A)
        P.entiers(nom + ".plis_p", np.concatenate([(b @ C.T)[o] for b in bp], 1), "i1", voisins=A)
        P.entiers(nom + ".plis_n", np.concatenate([(b @ C.T)[o] for b in bn], 1), "i1", voisins=A, pas=[float("%.5g" % x) for x in pas])


def eclaircir(v, f, but, garde):
    """Retire des points un à un, chacun rejoignant un voisin, jusqu'à un écart `but`. Les bords et les points gardés ne bougent pas."""
    import heapq
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    u, n = np.unique(e, axis=0, return_counts=True)
    fixe = garde.copy()
    fixe[u[n == 1]] = True
    F = [list(map(int, t)) for t in f]
    autour = [set() for _ in v]
    for i, t in enumerate(F):
        for a in t:
            autour[a].add(i)
    voisins = lambda a: {x for i in autour[a] for x in F[i]} - {a}
    long = lambda a, b: float(np.linalg.norm(v[a] - v[b]))
    normale = lambda t: np.cross(v[t[1]] - v[t[0]], v[t[2]] - v[t[0]])
    file = [(long(a, b), int(a), int(b)) for a, b in u]
    heapq.heapify(file)
    while file:
        l, a, b = heapq.heappop(file)
        if l > but:
            break
        for a, b in ((a, b), (b, a)):
            if fixe[a] or not autour[a] or not autour[b]:
                continue
            va = voisins(a)
            if b not in va or len(va & voisins(b)) != 2 or max(long(b, x) for x in va if x != b) > 1.75 * but:
                continue
            reste = [i for i in autour[a] if b not in F[i]]
            ok = True
            for i in reste:
                t = F[i]
                q = [b if x == a else x for x in t]
                n0, n1 = normale(t), normale(q)
                if n0 @ n1 < 0.7 * np.linalg.norm(n0) * np.linalg.norm(n1) or np.linalg.norm(n1) < 0.12 * max(long(q[0], q[1]), long(q[1], q[2]), long(q[2], q[0])) ** 2:
                    ok = False
                    break
            if not ok:
                continue
            for i in list(autour[a]):
                if b in F[i]:
                    for x in F[i]:
                        autour[x].discard(i)
                    F[i] = None
                else:
                    F[i] = [b if x == a else x for x in F[i]]
                    autour[b].add(i)
            autour[a] = set()
            for x in voisins(b):
                heapq.heappush(file, (long(b, x), b, x))
            break
    return np.array([t for t in F if t])


def simplexe(w):
    """Ramène chaque ligne à des poids positifs de somme 1, au plus près."""
    u = -np.sort(-w, 1)
    c = np.cumsum(u, 1) - 1
    k = (u - c / np.arange(1, w.shape[1] + 1) > 0).sum(1)
    return np.maximum(w - (c[np.arange(len(w)), k - 1] / k)[:, None], 0)


def mieux_porter(sq, h, x, OSg, w0, pas=5):
    """Quels os portent le mieux chaque point du tissu, d'après la simulation. `x[g]` : les points posés, dans le monde."""
    qui = np.flatnonzero(w0.max(0) > 0.02)
    qui = np.unique(np.r_[qui, [NUM[o] for o in ("pelvis", "ventre", "spine_01", "thigh_l", "thigh_r")]])
    n, m = len(w0), len(qui)
    w = w0[:, qui].astype(np.float64)
    q = h.repos.copy()
    for tour in range(3):
        G, b, c = np.zeros((n, m, m)), np.zeros((n, m)), 0
        for g, p in x.items():
            for k in range(0, len(p), pas):
                j = min(4 * k, len(OSg[g].R) - 1)
                A = np.einsum("jab,pb->pja", OSg[g].R[j][qui], q) + OSg[g].T[j][qui]  # où chaque os seul mettrait le point
                r = p[k].mean(0)
                A, y = A - r, p[k] - r
                G += A @ A.transpose(0, 2, 1)
                b += (A @ y[:, :, None])[..., 0]
                c += 1
        G, b = G / c, b / c
        tire = 4e-4  # deux centimètres : ce que vaut de garder les poids du corps
        G2, b2 = G + tire * np.eye(m), b + tire * w0[:, qui]
        L = np.trace(G2, axis1=1, axis2=2)[:, None]
        for garde in (m, 4):
            if garde < m:
                w[np.argsort(np.argsort(-w, 1), 1) >= garde] = 0
            libre = w > 0 if garde < m else np.ones_like(w, bool)
            z, y0, t0 = w.copy(), w.copy(), 1.0
            for _ in range(160):
                d = (G2 @ z[:, :, None])[..., 0] - b2
                y1 = simplexe(np.where(libre, z - d / L * 2.2, -9))
                t1 = (1 + np.sqrt(1 + 4 * t0 * t0)) / 2
                z, y0, t0 = y1 + (t0 - 1) / t1 * (y1 - y0), y1, t1
            w = y0
            if garde == m:
                w = 0.5 * w + 0.5 * h.V.moyenne(w)
                w = 0.5 * w + 0.5 * h.V.moyenne(w)
        # La place au repos qui convient le mieux à toutes les images
        M2, y2 = np.zeros((n, 3, 3)), np.zeros((n, 3))
        for g, p in x.items():
            for k in range(0, len(p), pas):
                j = min(4 * k, len(OSg[g].R) - 1)
                M, T = np.einsum("pj,jab->pab", w, OSg[g].R[j][qui]), w @ OSg[g].T[j][qui]
                M2 += M.transpose(0, 2, 1) @ M
                y2 += (M.transpose(0, 2, 1) @ (p[k] - T)[:, :, None])[..., 0]
        M2, y2 = M2 / c + 0.02 * np.eye(3), y2 / c + 0.02 * h.repos
        q = np.linalg.solve(M2, y2[:, :, None])[..., 0]
    out = np.zeros_like(w0)
    out[:, qui] = w
    return out


def zones(nom, h, sq):
    """À quelles parties du vêtement tient chaque point : huit parts qui se fondent l'une dans l'autre, de somme 1."""
    v, w = h.v[h.pres], h.w[h.pres]
    x, y, z = v.T
    if nom == "polo":
        g, d = (w[:, [NUM[o + c] for o in ("upperarm_", "upperarm_tw_", "lowerarm_")]].sum(1) for c in "lr")
        tronc = 1 - g - d
        y0 = np.average(y, weights=tronc)
        haut, dos, gauche = lisse(1.08, 1.26, z), lisse(y0 - 0.07, y0 + 0.07, y), lisse(-0.07, 0.07, x)
        q = [g, d, tronc * haut * (1 - dos), tronc * haut * dos]
        for a in (gauche, 1 - gauche):
            q += [tronc * (1 - haut) * a * (1 - dos), tronc * (1 - haut) * a * dos]
    else:
        haut, dos, gauche = lisse(z.min() + 0.13, z.min() + 0.27, z), lisse(y.mean() - 0.05, y.mean() + 0.05, y), lisse(-0.03, 0.03, x)
        q = [a * b * c for a in (gauche, 1 - gauche) for b in (haut, 1 - haut) for c in (dos, 1 - dos)]
    q = np.round(np.clip(np.stack(q, 1), 0, 1) * 255)
    q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1)
    return q / 255


class Plis:
    """Cherche ensemble les plis `B` (par point) et leurs doses `A` (par image et par zone) : chaque point mélange les doses de ses zones."""

    def __init__(self, D, s, K, poids):
        self.X, self.s, self.K, self.Z = D.reshape(len(D), -1).astype(np.float64), s, K, s.shape[1]
        self.n, self.V = len(D), len(s)
        self.poids, self.om = poids.astype(float), np.ones(len(D))
        p3 = np.repeat(self.poids, 3)

        def acp(w):
            G = (self.X * w) @ self.X.T
            return np.linalg.eigh(G)[1][:, ::-1][:, :K]
        tout, A = acp(p3), []
        for z in range(self.Z):
            u = acp(p3 * np.repeat(s[:, z], 3))
            a, _, b = np.linalg.svd(u.T @ tout)
            A.append(u @ a @ b)  # la même tournure partout, pour que deux zones voisines se mélangent bien
        self.A = np.stack(A, 1) * np.sqrt(self.n)

    def par_point(self, X, A):
        """Le meilleur pli de chaque point quand on connaît les doses."""
        K = A.shape[2]
        a = A.reshape(self.n, -1)
        g = a * self.om[:, None]
        H, R = (g.T @ a).reshape(self.Z, -1), (g.T @ X).reshape(self.Z, K, self.V, -1)
        out = np.empty((self.V, K, R.shape[3]))
        for i in range(0, self.V, 1500):
            t = self.s[i:i + 1500]
            M = np.einsum("vkyl,vy->vkl", (t @ H).reshape(len(t), K, self.Z, K), t)
            r = np.einsum("vz,zkvc->vkc", t, R[:, :, i:i + 1500])
            M += np.eye(K) * (1e-6 * np.trace(M, axis1=1, axis2=2))[:, None, None] / K
            out[i:i + 1500] = np.linalg.solve(M, r)
        return out

    def par_image(self, B):
        """Les meilleures doses de chaque image quand on connaît les plis. Rend aussi ce qui reste."""
        F = (self.s[:, None, :, None] * B.transpose(0, 2, 1)[:, :, None]).reshape(3 * self.V, -1)
        G = F * np.repeat(self.poids, 3)[:, None]
        M = G.T @ F
        d = np.sqrt(np.maximum(np.diag(M), 1e-30))
        M = M / d[:, None] / d + 1e-6 * np.eye(len(M))
        A = np.linalg.solve(M, (G.T @ self.X.T) / d[:, None]) / d[:, None]
        E = np.sqrt((((self.X.T - F @ A) ** 2).reshape(self.V, 3, self.n)).sum(1)).T
        return A.T.reshape(self.n, self.Z, self.K), E

    def chercher(self, tours=14):
        p0 = self.poids.copy()
        for i in range(tours):
            B = self.par_point(self.X, self.A)
            self.A, E = self.par_image(B)
            if i > 3:  # ce qui se passe mal compte un peu plus : un passage rapide, un ourlet
                r = np.sqrt((E ** 2).mean(1))
                self.om = np.clip(r / r.mean(), 0.4, 4) ** 1.2
                q = np.sqrt((E ** 2 * self.om[:, None]).mean(0))
                self.poids = p0 * np.clip(q / q.mean(), 0.4, 4) ** 0.8
        return B, E


def reduire(nom, travail, K, sq, h, OSg):
    """Les images du tissu, résumées en `K` plis. Rend la pièce allégée, ses plis, et leur dose à chaque image de chaque geste."""
    G = [g for g in GESTES if os.path.exists(f"{travail}/{nom}_{g}_p0.npy")]
    n0 = len(h.src)
    f = h.uf
    if MAILLE[nom]:
        ourlet = h.v[np.concatenate(h.jambes)][:, 2].max() + 0.024
        f = eclaircir(np.c_[h.uv0 * h.patron, np.zeros(n0)], f, MAILLE[nom], h.v[h.src][:, 2] < ourlet)
    F = np.concatenate([f, h.faces[len(h.uf):]])
    garde = np.unique(F)
    ou = np.full(len(h.pres), -1)
    ou[garde] = np.arange(len(garde))
    F = ou[F]
    pres = h.pres[garde]
    # D'abord les points simulés eux-mêmes : où vont-ils vraiment, et quels os les portent
    premier = np.unique(h.src, return_index=True)[1]
    i0, k0 = arrondi(h.poids[:n0][premier])
    X, N = {}, {}
    for g in G:
        X[g], N[g] = relire(travail, nom, g)
    monde = {}
    for g in G:
        p = np.empty((len(X[g]), len(premier), 3), np.float32)
        for k in range(len(p)):
            p[k] = OSg[g].poser(min(4 * k, len(OSg[g].R) - 1), X[g][k][premier].astype(float), i0, k0)[0]
        monde[g] = p
    h.repos, h.V = h.v.astype(float), Voisins(h.f, len(h.v))
    W = mieux_porter(sq, h, monde, OSg, h.w.astype(float))
    i1, k1 = arrondi(W[pres])
    i2, k2 = arrondi(h.poids[garde])
    Y, Z = [], []
    for g in G:
        y, z = np.empty((len(X[g]), len(garde), 3), np.float32), np.empty((len(X[g]), len(garde), 3), np.float32)
        for k in range(len(y)):
            j = min(4 * k, len(OSg[g].R) - 1)
            p, M = OSg[g].poser(j, X[g][k][garde].astype(float), i2, k2)
            m = np.einsum("pab,pb->pa", M, N[g][k][garde].astype(float))
            M, T = OSg[g].melange(j, i1, k1)
            I = np.linalg.inv(M)
            y[k], z[k] = np.einsum("pab,pb->pa", I, p - T), unit(np.einsum("pab,pb->pa", I, m))
        Y.append(y), Z.append(z)
    l = [len(x) for x in Y]
    X, N = np.concatenate(Y), np.concatenate(Z)
    n, V = X.shape[:2]
    m, mn = X.mean(0), N.mean(0)
    D = X - m
    zone = zones(nom, h, sq)[garde]
    r = h.v[pres]
    if nom == "polo":  # une manche qui se décolle ou un bas qui traverse se voient tout de suite
        poids = 1 + 2.5 * lisse(abs(sq.J["upperarm_l"][0]) + 0.05, abs(sq.J["upperarm_l"][0]) + 0.12, np.abs(r[:, 0])) + 1.0 * lisse(1.0, 0.9, r[:, 2])
    else:
        poids = 1 + 0.5 * lisse(r[:, 2].min() + 0.10, r[:, 2].min() + 0.03, r[:, 2])
    L = Plis(D, zone, K, poids)
    B, E = L.chercher()
    lie = h.lie[garde]
    u, a = np.unique(lie[lie >= 0], return_inverse=True)
    m_ = np.stack([np.bincount(a, x, len(u)) for x in B[lie >= 0].reshape(len(a), -1).T], 1) / np.bincount(a)[:, None]
    B[lie >= 0] = m_[a].reshape(-1, K, 3)
    # Chaque pli en entiers : celui qui compte peu s'écrit avec peu de chiffres
    dose = np.abs(np.einsum("vz,tzk->tvk", zone[::7], L.A)).max((0, 1))
    pas = np.maximum(np.abs(B).max((0, 2)) / 127, FIN[0] / dose)
    Bi = np.round(B / pas[None, :, None])
    A, E = L.par_image(Bi)
    # Les normales suivent les mêmes doses, au plus juste
    A1 = np.concatenate([A, np.ones((n, L.Z, 1)) * np.abs(A).mean()], 2)
    S = L.par_point(N.reshape(n, -1).astype(np.float64), A1)
    mn = S[:, K] * np.abs(A).mean()
    dose = np.abs(np.einsum("vz,tzk->tvk", zone[::7], A)).max((0, 1))
    pn = np.maximum(np.abs(S[:, :K]).max((0, 2)) / 127, FIN[1] / dose)
    Si = np.round(S[:, :K] / pn[None, :, None])
    angle = []
    for k in range(0, n, 9):
        a = zone @ A[k]
        q = unit(mn + (a[:, :, None] * (Si * pn[None, :, None])).sum(1))
        angle.append(np.degrees(np.arccos(np.clip((q * N[k]).sum(-1), -1, 1))).mean())
    E = E * 1000
    print("%-8s %d images, %d points, %d plis par point (le tissu s'écarte de %.0f mm de la forme moyenne) : écart moyen %.1f mm, 99 %% sous %.1f mm, au pire %.0f mm ; normales à %.1f° en moyenne" % (
        nom, n, V, K, np.linalg.norm(D, axis=2).mean() * 1000, E.mean(), np.percentile(E, 99), E.max(), np.mean(angle)), flush=True)
    A = A.reshape(n, -1)
    fin = FIN[2] / np.maximum((np.abs(Bi).max(2).T[None] * zone.T[:, None]).max(2).reshape(-1), 1)  # la précision utile de chaque dose
    return {"v": m, "n": mn, "uv": h.uv[garde], "f": F, "w": W[pres], "plis": (Bi.transpose(1, 0, 2), Si.transpose(1, 0, 2), pn, zone)}, {"pas": fin, **dict(zip(G, np.split(A, np.cumsum(l)[:-1])))}


def geste_leger(P, nom, g, doses):
    pas = 120 // IPS
    k = np.arange(0, len(g["t"]), pas)
    # Chaque os par rapport à celui qui le porte : ceux qui ne bougent pas seuls ne pèsent rien
    seul = lambda o: g["R"][o][k] if not PARENT[o] else np.einsum("kji,kjl->kil", g["R"][PARENT[o]][k], g["R"][o][k])
    q = np.stack([tourne(quat(seul(o))) for o in OS], 1)
    for i in range(1, len(q)):
        q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    P.entiers(nom + ".tours", np.round(q.reshape(len(k), -1) * 12000), "i2", ordre=2)
    for a, x in (("bassin", g["at"]["pelvis"]), ("ventre", g["at"]["ventre"]), ("boule", g["boule"]), ("boule_g", g["boule_g"])):
        P.reels(f"{nom}.{a}", (x @ C.T)[k], "u2", ordre=2)
    M = g["mines"]
    P.reels(nom + ".mines", np.stack([M[x][k] for x in M], 1), "u1")
    for h, d in doses.items():
        x = d[nom]
        x = np.concatenate([x, np.repeat(x[-1:], max(0, len(k) - len(x)), 0)])[:len(k)]
        P.entiers(f"{nom}.{h}", np.round(x / d["pas"]), "i2", ordre=2, pas=[float("%.6g" % y) for y in d["pas"]])
    P.tete.setdefault("gestes", {})[nom] = {"debut": float(g["t"][0]), "ips": IPS, "images": len(k), "impact": float(g["impact"]), "mines": list(M)}


def lire_piece(dossiers, nom):
    for d in dossiers:
        if os.path.exists(f"{d}/{nom}.npz"):
            return np.load(f"{d}/{nom}.npz", allow_pickle=False)
    raise FileNotFoundError(nom)


def simple(P, dossiers, nom, retrait=None):
    d = lire_piece(dossiers, nom)
    v, soude = d["v"].astype(float), d["src"] if "src" in d.files else None
    n0 = normales(v, d["f"], soude)
    mines = {k[5:]: (d[k].astype(float), normales(v + d[k], d["f"], soude) - n0) for k in d.files if k.startswith("mine_")}
    if retrait is not None:
        v = v - d["n"] * retrait(d)[:, None]
    ranger(P, nom, v, d["n"], d["uv"], d["f"], d["w"], mines, {k[2:]: d[k] for k in d.files if k.startswith("a_")})
    print("%-12s %6d points %6d triangles" % (nom, len(v), len(d["f"])))
    return len(d["f"])


def image(dossiers, nom, sortie, cote, qualite=82, exact=False):
    for d in dossiers:
        if os.path.exists(f"{d}/{nom}.png"):
            im = Image.open(f"{d}/{nom}.png")
            if im.size[0] != cote:
                im = im.resize((cote, cote * im.size[1] // im.size[0]), Image.LANCZOS)
            im.save(f"{sortie}/{nom}.webp", quality=qualite, method=6, lossless=exact, exact=True, alpha_quality=90)
            return os.path.getsize(f"{sortie}/{nom}.webp")
    raise FileNotFoundError(nom)


def fixe(dossiers, sortie):
    """Ce qui ne dépend pas de la simulation : corps.bin, coiffure.bin, pieds.bin."""
    os.makedirs(sortie, exist_ok=True)
    sq = Squelette()
    J = sq.J
    tri = 0

    def sous_les_habits(d):
        """La peau s'amincit là où un habit la couvre : elle ne perce jamais."""
        v = d["v"]
        s = np.where(v[:, 0] > 0, 1, -1)
        out = np.zeros(len(v))
        for k, c in (("l", 1), ("r", -1)):
            a, b = J["upperarm_" + k], J["lowerarm_" + k]
            t = (v - a) @ (b - a) / ((b - a) @ (b - a))
            out = np.maximum(out, 0.009 * lisse(0.67, 0.55, t) * (s == c) * (np.abs(v[:, 0]) > abs(a[0])) * (v[:, 2] > J["thigh_l"][2]))
        cuisse = v[:, 2] < J["thigh_l"][2]
        out = np.maximum(out, 0.007 * lisse(J["calf_l"][2] + 0.075, J["calf_l"][2] + 0.115, v[:, 2]) * cuisse)
        return np.maximum(out, 0.0035 * lisse(0.160, 0.150, v[:, 2]) * cuisse)

    P = Paquet()
    P.tete["noms"], P.tete["parents"] = OS, [OS.index(PARENT[o]) if PARENT[o] else -1 for o in OS]
    P.reels("repos", np.array([J[o] for o in OS]) @ C.T, "u2")
    tri += simple(P, dossiers, "peau", sous_les_habits)
    for nom in ("yeux", "dents", "ombre_yeux", "cils", "sourcils"):
        tri += simple(P, dossiers, nom)
    P.ecrire(sortie + "/corps.bin")
    for fichier, noms in (("coiffure", ("cheveux", "meches")), ("pieds", ("chaussures", "chaussettes"))):
        P = Paquet()
        for nom in noms:
            tri += simple(P, dossiers, nom)
        P.ecrire(f"{sortie}/{fichier}.bin")
    print("%d triangles pour le corps, les cheveux et les pieds" % tri)


def paquet(habits, travail, sortie):
    """Les habits et leurs plis, et les gestes : polo.bin, bermuda.bin, gestes.bin."""
    os.makedirs(sortie, exist_ok=True)
    sq = Squelette()
    tri = 0
    doses, mains = {}, Mains(sq)
    joues = {g: f(sq, mains) for g, f in GESTES.items()}
    OSg = {g: Os(sq, x) for g, x in joues.items()}
    for nom, H in (("polo", Polo), ("bermuda", Bermuda)):
        h = H(np.load(f"{habits}/{nom}.npz"), sq, True)
        d, doses[nom] = reduire(nom, travail, PLIS[nom], sq, h, OSg)
        P = Paquet()
        ranger(P, nom, d["v"], d["n"], d["uv"], d["f"], d["w"], plis_=d["plis"])
        P.ecrire(f"{sortie}/{nom}.bin")
        print("%-12s %6d points %6d triangles" % (nom, len(d["v"]), len(d["f"])))
        tri += len(d["f"])
    P = Paquet()
    for g in GESTES:
        if all(g in d for d in doses.values()):
            geste_leger(P, g, joues[g], doses)
    P.ecrire(sortie + "/gestes.bin")
    print("%d triangles pour les habits" % tri)


def images(dossiers, sortie):
    for nom, cote, q in (("peau_couleur", 2048, 80), ("peau_relief", 2048, 72), ("peau_matiere", 1024, 72), ("cils", 256, 80), ("sourcils", 256, 80), ("cheveux", 512, 78), ("cheveux_relief", 512, 70), ("meches", 512, 80),
                         ("polo_couleur_cigales", 1024, 84), ("polo_couleur_fadas", 1024, 84), ("polo_relief", 1024, 78), ("bermuda_couleur", 1024, 76), ("bermuda_relief", 1024, 76), ("maille", 128, 80), ("serge", 128, 80),
                         ("chaussures_couleur", 1024, 80), ("chaussures_relief", 1024, 74), ("chaussures_matiere", 512, 72), ("chaussettes_couleur", 256, 80), ("chaussettes_relief", 256, 76)):
        image(dossiers, nom, sortie, cote, q)


def peser(sortie):
    """Ce que le téléphone télécharge : les paquets une fois compressés par le site, les images telles quelles."""
    import gzip
    total = 0
    for p in sorted(glob.glob(sortie + "/*")):
        b = open(p, "rb").read()
        k = len(gzip.compress(b, 9)) if p.endswith(".bin") else len(b)
        if "fadas" not in p:
            total += k
        print("%-28s %7.0f Ko  %s" % (os.path.basename(p), k / 1024, "(%.0f Ko sans compression)" % (len(b) / 1024) if p.endswith(".bin") else ""))
    print("total pour une équipe : %.2f Mo" % (total / 1048576))


def jeu(leger, dossier):
    """Ce que le jeu sert, dans public/lanceur : les paquets compressés, que lib/pack.mjs décompresse, et les images telles quelles.
    Après un changement, augmenter le numéro de `files` dans lib/lanceur.js : les téléphones gardent ces fichiers un an."""
    import gzip
    os.makedirs(dossier, exist_ok=True)
    total = 0
    for p in sorted(glob.glob(leger + "/*.bin") + glob.glob(leger + "/*.webp")):
        b = open(p, "rb").read()
        if p.endswith(".bin"):
            b = gzip.compress(b, 9, mtime=0)
        open(dossier + "/" + os.path.basename(p), "wb").write(b)
        total += len(b)
    print("%.2f Mo dans %s" % (total / 1048576, dossier))


if __name__ == "__main__":
    if sys.argv[1] == "plis":
        plis(*sys.argv[2:6])
    elif sys.argv[1] == "fixe":
        fixe(sys.argv[2].split(","), sys.argv[3])
    elif sys.argv[1] == "paquet":
        paquet(*sys.argv[2:5])
    elif sys.argv[1] == "images":
        images(sys.argv[2].split(","), sys.argv[3])
    elif sys.argv[1] == "peser":
        peser(sys.argv[2])
    elif sys.argv[1] == "jeu":
        jeu(*sys.argv[2:4])

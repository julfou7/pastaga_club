"""Coud et range les vêtements de garde_robe.py : col, capuche, bords, poche, fermeture, puis le relief et le paquet du jeu.
python habiller.py dossier_des_coupes ../../public/lanceur/habits [coupes]   puis : node loin.mjs ../../public/lanceur/habits
La couleur n'est pas ici : le jeu la peint lui-même sur le patron (lib/peinture-habit.js), d'après lib/garde-robe.mjs."""
import gzip, os, sys
import numpy as np
import perso
from PIL import Image
from alleger import Paquet, proches, ranger
from apercu import C
from couture import ENCOCHE, EPAIS, Feuille, Polo, Habit, bandes, loin, normales_grille, projeter, relief_plat, tours
from garde_robe import sur_le_bras
from joueurs import Lu
from sculpte import bruit, lisse
from squelette import Squelette, unit
from texture import Toile, normales, remplir

COTE = 1.5  # le côté de la feuille du patron, en mètres
MARGE = 0.012
JEU = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/lanceur/")
NOMS = ("devant", "dos", "manche_g", "manche_d", "sous")


def range_patron(l, fin):
    """Pose les pièces du patron dans la feuille : devant et dos en bas, manches au-dessus. Le vêtement fin suit les mêmes places."""
    places, x, y, haut = {}, MARGE, MARGE, 0
    boite = {}
    for k in np.unique(l["piece"]):
        q = np.concatenate([l["uv"][l["piece"] == k].reshape(-1, 2), fin["uv"][fin["piece"] == k].reshape(-1, 2)])
        boite[int(k)] = (q.min(0), q.max(0))
    for k in sorted(boite):
        lo, hi = boite[k]
        w, h = hi - lo
        if x + w + MARGE > COTE or (k == 2 and h > 0.3):
            if k == 2:
                x, y = MARGE, y + haut + MARGE
                haut = 0
        places[k] = (np.array([x, y]) - lo, (x, y, w, h))
        x += w + MARGE
        haut = max(haut, h)
        assert x < COTE + 0.01 and y + h < COTE, ("le patron déborde", k, x, y + h)
    return places


def decoupe(d, places):
    """Un point par (point du tissu, place à plat) : ce que veut `Habit`."""
    uv = d["uv"].copy()
    for k, (p, _) in places.items():
        uv[d["piece"] == k] += p
    cle = np.concatenate([d["f"].reshape(-1, 1), np.repeat(d["piece"], 3)[:, None], np.round(uv.reshape(-1, 2) * 1e4)], 1)
    _, ou, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True)
    return {"v": d["v"], "f": d["f"], "w": d["w"], "piece": d["piece"], "patron": COTE, "src": d["f"].reshape(-1)[ou], "uv": uv.reshape(-1, 2)[ou] / COTE, "uf": inv.reshape(-1, 3)}


def grille(P, dehors=None):
    """Triangles et normales d'une nappe (lignes, colonnes, 3) ; `dehors` : le côté que l'on voit."""
    n = normales_grille(P)
    if dehors is not None and (n * dehors).sum() < 0:
        n = -n
    f = bandes(*P.shape[:2])
    q = P.reshape(-1, 3)
    k = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]])
    f = f.copy()
    mal = (k * n.reshape(-1, 3)[f].mean(1)).sum(1) < 0
    f[mal] = f[mal][:, ::-1]
    return f, n


class Piece(Habit):
    """Un vêtement et ce qu'on y coud. Les pièces cousues ont leur coin dans la feuille : `coin(nom, large, haut)`."""

    def __init__(self, d, sq, places, but):
        super().__init__(d, sq)
        self.places, self.but, self.n0 = places, but, len(self.v)
        self.n = normales(self.v, self.f)
        self.libre = []  # rangées libres de la feuille : x, y, hauteur
        h = max(y + hh for _, (x, y, w, hh) in places.values())
        self.x, self.y, self.rang = MARGE, h + MARGE, 0
        droite = max(x + w for _, (x, y, w, hh) in places.values() if y > 0.3) if max(p[1][1] for p in places.values()) > 0.3 else MARGE
        if len(places) > 2 and max(p[1][1] for p in places.values()) > 0.3:  # à droite des manches
            self.x, self.y = droite + MARGE, min(p[1][1] for p in places.values() if p[1][1] > 0.3)
        self.x0 = self.x
        self.couche = set()
        self.cousu = {}  # nom -> (x, y, large, haut)
        z = [self.v[b][:, 2].mean() for b in self.bords]
        self.i_haut, self.i_bas = int(np.argmax(z)), int(np.argmin(z))
        self.encolure = self.bords[self.i_haut]
        self.cou = sq.J["neck_01"]

    def coin(self, nom, w, h):
        if self.x + w + MARGE > COTE:
            self.x0 = MARGE
            self.x, self.y, self.rang = MARGE, max(self.y + self.rang, *(y + b for _, (_, y, _, b) in self.places.values())) + MARGE, 0
        assert self.x + w < COTE and self.y + h < COTE, (nom, "ne tient pas dans la feuille", self.x + w, self.y + h)
        r = (self.x, self.y, w, h)
        self.x += w + MARGE
        self.rang = max(self.rang, h)
        self.cousu[nom] = r
        return np.array(r[:2])

    def nappe(self, nom, P, U, pres, dehors, commun=False):
        """Coud une nappe (lignes, colonnes, 3). `U` : ses places en mètres. `pres` : le point du tissu dont chacun a les poids."""
        U = U - U.reshape(-1, 2).min(0)
        w, h = U.reshape(-1, 2).max(0)
        if commun and nom in self.cousu:
            o = np.array(self.cousu[nom][:2])
        elif w > h and self.x0 + w + MARGE > COTE:  # trop large : elle se couche sur le côté
            U, (w, h) = U[..., ::-1], (h, w)
            self.couche.add(nom)
            x = max(a + b for _, (a, y, b, _) in self.places.values() if y < 0.3) + MARGE
            assert x + w < COTE and h < COTE, (nom, "ne tient pas à droite", x + w, h)
            self.cousu[nom], o = (x, MARGE, w, h), np.array([x, MARGE])
            if self.y < h + 3 * MARGE:  # la suite passe au-dessus
                self.y = h + 3 * MARGE
        else:
            o = self.coin(nom, w, h)
        f, n = grille(P, dehors)
        self.ajoute(pres.reshape(-1), (U + o).reshape(-1, 2) / COTE, f, lambda p, m, P=P.reshape(-1, 3), n=n.reshape(-1, 3): (P, n))

    def tour(self, nw, devant=0.0, large=2.2):
        """L'encolure en `nw` points réguliers, en partant de devant, avec ses axes. `devant` : de combien elle s'ouvre, en mètres."""
        L, v = self.encolure, self.v
        q = v[L]
        k = int(np.argmin(np.where(np.abs(q[:, 0]) < 0.03, q[:, 1], 9)))
        L = np.roll(L, -k)
        if v[L[len(L) // 4], 0] < 0:  # toujours dans le même sens : on part vers sa gauche (x > 0)
            L = np.roll(L[::-1], 1)
        L = np.r_[L, L[0]]
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v[L], axis=0), axis=1))]
        self.long = s[-1]
        x = np.linspace(devant, s[-1] - devant, nw)
        i = np.clip(np.searchsorted(s, x, "right") - 1, 0, len(L) - 2)
        t = ((x - s[i]) / (s[i + 1] - s[i]))[:, None]
        a = L[i]
        q = v[a] * (1 - t) + v[L[i + 1]] * t
        m = unit(self.n[a] * (1 - t) + self.n[L[i + 1]] * t)
        r = np.abs(np.subtract.outer(np.arange(nw), np.arange(nw)))
        k = np.exp(-((np.minimum(r, nw - r) / large) ** 2))  # un tour : les deux bouts sont voisins
        k /= k.sum(1, keepdims=True)
        q = 0.35 * q + 0.65 * (k @ q)
        m = unit(k @ m)
        T = np.gradient(q, axis=0)
        T = unit(k @ T)
        o = unit(np.cross(T, m))
        J = self.sq.J
        axe = unit(J["head"] - J["neck_01"])
        d = q - J["neck_01"]
        rr = unit(d - axe * (d @ axe)[:, None])
        if (o * axe).sum() < 0:
            o = -o  # `o` monte vers le cou
        return dict(q=q, m=m, t=T, o=o, r=rr, axe=axe, a=a, x=x, w=(x - x[0]) / (x[-1] - x[0]))

    def sur(self, P):
        """Le tissu sous chaque point : sa place et sa normale."""
        T, B = projeter(P, self.v, self.f)
        k = self.f[T]
        return (self.v[k] * B[..., None]).sum(1), unit((self.n[k] * B[..., None]).sum(1)), k[:, 0]

    def bas_et_manches(self):
        for i, b in enumerate(self.bords):
            if i == self.i_haut and self.but["manche"] < 1 and self.but["ouvert"]:
                continue
            self.ourler(b, fin=True)


def arc(P, axe=0):
    """La longueur du chemin le long d'un axe d'une nappe."""
    d = np.linalg.norm(np.diff(P, axis=axe), axis=-1)
    z = np.zeros_like(np.take(d, [0], axis=axe))
    return np.concatenate([z, np.cumsum(d, axis=axe)], axis=axe)


def places_de(P):
    """Une nappe mise à plat : la longueur moyenne le long de chaque côté."""
    u, v = arc(P, 1).mean(0), arc(P, 0).mean(1)
    return np.stack(np.meshgrid(u, v), -1)


def col_montant(h, haut=0.052, epais=0.0035, ouvert=0.0002, mou=0.0):
    """Le col d'une veste : une bande qui monte le long du cou, doublée, fendue devant."""
    c = h.tour(53, ouvert)
    w = c["w"]
    devant = np.minimum(w, 1 - w)
    H = haut * (0.86 + 0.14 * lisse(0.0, 0.25, devant)) + mou * 0.004 * np.sin(w * 43)
    u = unit(c["axe"] + 0.10 * c["r"])
    P = []
    pres = c["q"] - c["m"] * 0.001
    for k, dehors in ((-0.02, 0.0), (0.0, 0.0012), (0.2, 0.0030), (0.45, 0.0042), (0.7, 0.0046), (0.9, 0.0040), (1.0, 0.0022), (1.03, -0.0005), (0.99, -epais * 0.9), (0.8, -epais * 1.2), (0.5, -epais * 1.3), (0.2, -epais * 1.3), (0.0, -epais)):
        P.append(pres + u * (H * k)[:, None] + c["r"] * (0.0025 + dehors + (0.0035 * mou * np.sin(np.pi * np.clip(k, 0, 1)) if dehors > 0 else 0)))
    P = np.stack(P)
    U = places_de(P)
    h.nappe("col", P, U, np.tile(c["a"], (len(P), 1)), np.concatenate([np.tile(c["r"], (7, 1, 1)), np.tile(-c["r"], (6, 1, 1))]))
    h.meta_col = haut


def capuche(h):
    """Une capuche posée sur le dos : un bourrelet autour du cou, un sac qui pend derrière."""
    nw = 61
    c = h.tour(nw, 0.0015, 3.0)
    w = c["w"]
    d = np.minimum(w, 1 - w) * 2  # 0 devant, 1 à la nuque
    g = lisse(0.30, 0.95, d)
    x = c["q"][:, 0]
    ny = 25
    s = np.linspace(0, 1, ny)
    # Profil : (de combien on descend sur le tissu, de combien on s'en écarte), à la nuque puis devant
    nuque = np.array([(0.000, 0.004), (0.004, 0.022), (0.012, 0.042), (0.026, 0.056), (0.046, 0.062), (0.070, 0.060), (0.100, 0.054), (0.135, 0.050), (0.170, 0.045), (0.200, 0.036), (0.220, 0.023), (0.225, 0.010), (0.212, 0.003)])
    face = np.array([(0.000, 0.003), (0.001, 0.012), (0.004, 0.021), (0.010, 0.027), (0.018, 0.029), (0.026, 0.028), (0.033, 0.025), (0.039, 0.021), (0.044, 0.016), (0.047, 0.011), (0.048, 0.007), (0.047, 0.004), (0.044, 0.002)])
    t = np.linspace(0, 1, len(nuque))
    lit = lambda A: np.stack([np.interp(s, t, A[:, i]) for i in (0, 1)], -1)
    A, B = lit(nuque), lit(face)
    prof = B[:, None] * (1 - g)[None, :, None] + A[:, None] * g[None, :, None]
    lisseur = np.exp(-((np.subtract.outer(np.arange(ny), np.arange(ny)) / 1.3) ** 2))
    lisseur /= lisseur.sum(1, keepdims=True)
    prof[1:-1] = np.einsum("ij,jkl->ikl", lisseur, prof)[1:-1]
    # Des plis larges, pas les mêmes à gauche et à droite
    pli = 0.0035 * np.sin(w * 31 + 1.1) * np.sin(np.pi * s)[:, None] + 0.004 * np.sin(w * 17 + 4 * s[:, None] + 0.6) * np.sin(np.pi * s)[:, None]
    P = np.empty((ny, nw, 3))
    # Le sac se resserre vers le bas : les colonnes convergent au milieu du dos
    for i in range(ny):
        bas = c["q"] - c["o"] * prof[i, :, :1]
        serre = 1 - 0.30 * g * lisse(0.05, 0.20, prof[i, :, 0])
        bas[:, 0] = x * serre
        p, n, _ = h.sur(bas)
        n = unit(0.55 * n + 0.45 * unit(c["m"]) + 0.35 * c["axe"] * lisse(0.05, 0.0, prof[i, :, 0])[:, None])
        P[i] = p + n * (prof[i, :, 1:] + (pli[i] * (0.35 + 0.65 * g))[:, None])
    for _ in range(3):
        P[1:-1, 1:-1] = 0.5 * P[1:-1, 1:-1] + 0.125 * (P[2:, 1:-1] + P[:-2, 1:-1] + P[1:-1, 2:] + P[1:-1, :-2])
    dehors = np.gradient(P, axis=0)
    centre = P.mean(0, keepdims=True) - c["m"] * 0.02
    h.nappe("capuche", P, places_de(P), np.tile(c["a"], (ny, 1)), P - centre)
    # Les cordons : deux brins qui pendent devant, un bout en métal
    for cote in (0, -1):
        sg = 1 if cote == 0 else -1
        a = P[ny // 3, 2 if cote == 0 else -3]
        k = np.linspace(0, 1, 15)
        pend = np.stack([a[0] + sg * (0.012 * k + 0.004 * np.sin(5 * k)), np.full(15, a[1]), a[2] - 0.150 * k * (1.0 if sg > 0 else 0.86)], -1)
        p, n, pres = h.sur(pend)
        loin_ = 0.0055 + 0.027 * lisse(0.42, 0.0, k)
        axe = p + n * loin_[:, None]
        axe[0] = a
        axe[1:-1] = 0.5 * axe[1:-1] + 0.25 * (axe[2:] + axe[:-2])
        R = np.where(k > 0.86, 0.0034, 0.0027)
        R[-1] *= 0.5
        T = unit(np.gradient(axe, axis=0))
        e1 = unit(np.cross(T, n))
        e2 = np.cross(T, e1)
        ang = np.linspace(0, 2 * np.pi, 8)
        tube = axe[:, None] + (np.cos(ang)[None, :, None] * e1[:, None] + np.sin(ang)[None, :, None] * e2[:, None]) * R[:, None, None]
        h.nappe("cordon" + ("_g" if sg > 0 else "_d"), tube, places_de(tube), np.tile(pres[:, None], (1, 8)), tube - axe[:, None])


class Feuille2(Feuille):
    """Le patron à peindre. En plus du relief dessiné, il reprend les plis du tissu fin."""

    def __init__(self, h, N):
        super().__init__(h, N)
        # Ce que le jeu teint à part : les bords-côtes et l'encolure, la poche, la fermeture
        self.zone = np.zeros((len(self.P), 3))

    def plis_fins(self, fin):
        n = normales(fin["v"], fin["f"])
        G = Toile(fin["v"][fin["src"]], fin["uf"], fin["uv"], n[fin["src"]], self.N)
        im = remplir(G.image(G.donner(n[fin["src"]])), G.masque).reshape(-1, 3)[self.T.ou]
        im = unit(im)
        T = self.T
        gu = unit(T.gu[T.t] - (T.gu[T.t] * T.n).sum(1, keepdims=True) * T.n)
        gv = unit(np.cross(T.n, gu))
        gv *= np.sign((gv * T.gv[T.t]).sum(1, keepdims=True))
        self.fin = np.stack([(im * gu).sum(1), (im * gv).sum(1), (im * T.n).sum(1)], -1)
        self.fin[:, 2] = np.maximum(self.fin[:, 2], 0.2)


def bord_cote(F, d, haut, le_long, ou, pas=0.0042, zone=0):
    """Un bord-côte : des côtes serrées, une couture au-dessus."""
    F.zone[:, zone] = np.maximum(F.zone[:, zone], lisse(haut + 0.0004, haut - 0.0004, d) * ou)
    k = lisse(haut + 0.0006, haut - 0.0006, d) * ou
    c = np.sin(le_long * 2 * np.pi / pas)
    F.H += k * (0.0011 * np.clip(c * 1.5, -1, 1) - 0.0004)
    F.clair *= 1 - k * 0.20 * lisse(0.1, -0.9, c)
    F.fente((d - haut) + 1.0 * (ou < 0.5), 0.0011, 0.0013, 0.36)
    F.piqure((d - haut - 0.004) + 1.0 * (ou < 0.5), le_long)


def finir(nom, h, fin, sortie, dessins, N=2048):
    """Le relief et l'ombre des coutures, puis le paquet du jeu."""
    F = Feuille2(h, N)
    F.plis_fins(fin)
    P, piece = F.P, F.piece
    fro = bruit(P, 30, 3, 3)
    d = F.coutures()
    F.H += 0.00045 * fro * np.exp(-((d / 0.011) ** 2))
    F.fente(d, 0.0006, 0.0012, 0.26)
    F.piqure(d - 0.0052, F.x + F.y, 0.00014)
    v = h.v
    bas = F.champ(loin(v, v[h.bords[h.i_bas]]))
    cou = F.champ(loin(v, v[h.encolure]))
    manches = [b for i, b in enumerate(h.bords) if i not in (h.i_bas, h.i_haut)]
    poignet = F.champ(np.min([loin(v, v[b]) for b in manches], 0)) if manches else np.full(len(P), 9.0)
    dessins(h, F, bas, cou, poignet)
    images(nom, h, F, fro, sortie, N)
    h.finir()
    V, n = h.poser(v)
    # Ce que chaque point suit : le polo du jeu pour le buste, la peau pour les bras. Voir `fittedHabit` dans lib/habit.js.
    paquet(nom, h, V, n, sortie, {NOMS[k]: b for k, (_, b) in h.places.items()}, reperes(h), suivre_peau(V) if nom == "marcel" else suivre(V, n, h))


def images(nom, h, F, fro, sortie, N):
    """Le relief, l'ombre et les zones."""
    T = F.T
    r = T.relief(F.H)
    n = F.fin.copy()
    n[:, 0] += r[:, 0] / np.maximum(r[:, 2], 0.2)
    n[:, 1] += r[:, 1] / np.maximum(r[:, 2], 0.2)
    n = unit(n)
    # Les pièces cousues : leur relief est dessiné à plat
    m = COTE / N
    X, Y = np.meshgrid((np.arange(N) + 0.5) * m, (N - np.arange(N) - 0.5) * m)
    HP, cl, masque = np.zeros((N, N), np.float32), np.ones((N, N), np.float32), T.masque.copy()
    for q, (x, y, w, hh) in h.cousu.items():
        ici = (X > x - 0.005) & (X < x + w + 0.005) & (Y > y - 0.005) & (Y < y + hh + 0.005) & ~T.masque
        masque |= ici
        if q in COUDRE:
            a, b = COUDRE[q](Y - y, X - x, hh, w) if q in h.couche else COUDRE[q](X - x, Y - y, w, hh)
            HP[ici], cl[ici] = a[ici], b[ici]
    plat = relief_plat(HP, m)
    relief = np.where(T.masque[..., None], T.image(n), plat)
    relief = remplir(relief, masque)
    ombre = remplir(np.where(T.masque, T.image(F.clair * (1 + 0.010 * fro)), cl), masque)
    os.makedirs(sortie, exist_ok=True)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    im(relief * 0.5 + 0.5).resize((1536, 1536), Image.LANCZOS).save(f"{sortie}/{nom}_relief.webp", quality=82, method=6)
    im(ombre * 0.94).resize((768, 768), Image.LANCZOS).save(f"{sortie}/{nom}_ombre.webp", quality=70, method=6)
    zones = remplir(np.where(T.masque[..., None], T.image(F.zone), 0), masque)
    im(zones).resize((1024, 1024), Image.LANCZOS).quantize(48).convert("RGB").save(f"{sortie}/{nom}_zones.webp", lossless=True, quality=100, method=6)

def pres_de(P, Q, k):
    """Comme `proches`, en mètres."""
    i, d = proches(P, Q, k)
    return i, np.sqrt(d)


def epaules(P_, sq, tissu, bords):
    """La peau que le débardeur découvre. Celle du jeu s'arrête sous les manches du polo : on reprend ici les mailles du corps de base
    qui lui manquent, et celles qu'elle a amincies. Au bord, ce sont les mêmes points : rien ne se voit. La couleur vient d'un coin
    uni et pâle du haut du bras, que le soleil n'a pas touché, replié en miroir : ni raccord, ni nouvelle image."""
    import corps
    b = Lu(JEU + "corps.bin")
    Q, m = b.reels("peau.points") @ C, b.entiers("peau.normales") / 127 @ C
    v, w = sq.v[:perso.BODY], sq.peau()
    f = np.array([[q[0], q[a], q[a + 1]] for q in [[i for i, _ in q] for q in corps.base()[2]["body"]] for a in range(1, len(q) - 1)])
    n = normales(v, f)
    J = sq.J
    ici = np.zeros(len(v), bool)
    for s in "lr":
        a, c = J["upperarm_" + s], J["lowerarm_" + s]
        t = (v - a) @ (c - a) / ((c - a) @ (c - a))
        ici |= (v[:, 0] * a[0] > 0) & (t < 0.74) & (v[:, 2] > J["neck_01"][2] - 0.33) & (v[:, 2] < J["neck_01"][2] + 0.03) & (np.abs(v[:, 0]) < 0.36)
    f = f[ici[f].all(1)]
    # Le corps du jeu, point par point : à moins d'un demi-millimètre, c'est le même
    j, d = pres_de(v, Q, 1)
    j, d = j[:, 0], d[:, 0]
    meme = d < 5e-4
    fj = b.entiers("peau.faces").reshape(-1, 3)
    m3 = v[f].mean(1)
    T, B = projeter(m3, Q, fj)
    la = np.linalg.norm((Q[fj[T]] * B[..., None]).sum(1) - m3, axis=1) < 3e-3
    # La peau du jeu est allégée : ses bords ne passent pas par tous les points. Deux rangs de plus glissent dessous, et ferment les fentes
    pris = ~(meme[f].all(1) & la)
    a_nous = np.isin(np.arange(len(v)), f[pris])
    for _ in range(2):
        pris |= np.isin(f, np.unique(f[pris])).any(1)
    f = f[pris]
    v = v - n * (0.0012 * ~a_nous)[:, None]
    # Sous le tissu, elle rentre, puis s'arrête : rien ne perce quand le bras se lève
    bord = np.concatenate(bords)
    au_bord = pres_de(v, bord, 1)[1][:, 0]
    dessous = pres_de(v, tissu, 1)[1][:, 0] < au_bord - 0.002
    cache = np.where(dessous, au_bord, 0)
    f = f[cache[f].min(1) < 0.07]
    v = v - n * (0.011 * lisse(0.012, 0.035, cache))[:, None]
    utile, inv = np.unique(f, return_inverse=True)
    f = inv.reshape(-1, 3)
    v, n, w, j, d, meme = v[utile], n[utile], w[utile], j[utile], d[utile], meme[utile]
    n = np.where(meme[:, None], m[j], n)
    # Les bras pendent plus bas que la pose de repos : la même boucle pour les deux côtés
    a, c = J["upperarm_l"], J["lowerarm_l"]
    p = np.c_[np.abs(v[:, 0]), v[:, 1:]]
    a, c = np.r_[abs(a[0]), a[1:]], np.r_[abs(c[0]), c[1:]]
    axe = unit(c - a)
    r = p - a
    long_ = r @ axe
    r = r - long_[:, None] * axe
    angle = np.abs(np.arctan2(r[:, 1], r[:, 2]))
    tri = lambda x: 1 - np.abs((x % 2) - 1)
    uv = np.c_[0.7045 + 0.028 * tri(angle * 0.055 / 0.05), 0.334 + 0.039 * tri(long_ / 0.068)]
    from alleger import morton
    ranger(P_, "epaules", v, n, uv, f, w)
    o = morton(np.concatenate([v, 0.0 * v[:, :1]], 1)[:, :3])
    qui, part = suivre_peau(v, j, d)
    P_.entiers("epaules.qui", qui[o], "u2")
    P_.entiers("epaules.part", np.round(part[o] * 255), "u1")
    print("épaules", len(v), "points", len(f), "triangles", flush=True)


def suivre_peau(v, j=None, d=None):
    """Près de la peau du jeu, on la suit exactement ; au milieu du buste, on suit le polo. Même forme que `suivre`."""
    a, b = Lu(JEU + "polo.bin"), Lu(JEU + "corps.bin")
    if j is None:
        d = pres_de(v, b.reels("peau.points") @ C, 1)[1][:, 0]
    out = []
    for Q in (a.reels("polo.points") @ C, b.reels("peau.points") @ C):
        i, e = pres_de(v, Q, 3)
        k = 1 / (e + 1e-5)
        out.append((i, k / k.sum(1, keepdims=True)))
    (ip, kp), (is_, ks) = out
    colle = (d < 0.0095) & (j is not None)  # le même point, aminci ou non
    if j is not None:
        is_[colle] = j[colle, None]
    ks[colle] = [1, 0, 0]
    k = lisse(0.075, 0.012, np.where(colle, 0, d))[:, None]
    return np.concatenate([ip, is_], 1), np.concatenate([kp * (1 - k), ks * k], 1)


def paquet(nom, h, V, n, sortie, boites, reperes, table, cote=COTE):
    """Le maillage et son patron. `table` : les points que chacun suit, et leurs parts."""
    P_ = Paquet()
    boites = {k: [float("%.4f" % a) for a in b] for k, b in [*boites.items(), *h.cousu.items()]}
    P_.tete["pieces"] = {"habit": {"matiere": "tissu"}}
    P_.tete["images"] = {f"{nom}_relief": 0, f"{nom}_ombre": 0, f"{nom}_zones": 0}
    P_.tete["patron"] = {"cote": cote, "boites": boites, "reperes": reperes}
    ranger(P_, "habit", V, n, h.uv, h.faces, h.poids)
    # `ranger` réordonne les points : on refait le même ordre
    from alleger import morton
    o = morton(np.concatenate([V, 0.0 * V[:, :1]], 1)[:, :3])
    P_.entiers("suit.qui", table[0][o], "u2")
    P_.entiers("suit.part", np.round(table[1][o] * 255), "u1")
    if nom == "marcel":
        epaules(P_, h.sq, h.v[:h.n0], [h.v[b] for i, b in enumerate(h.bords) if i != h.i_bas])
    chemin = f"{sortie}/{nom}.bin"
    P_.ecrire(chemin)
    b = open(chemin, "rb").read()
    open(chemin, "wb").write(gzip.compress(b, 9, mtime=0))
    print(f"{nom} : {len(V)} points, {len(h.faces)} triangles, {os.path.getsize(chemin) // 1024} Ko, relief {os.path.getsize(f'{sortie}/{nom}_relief.webp') // 1024} Ko, ombre {os.path.getsize(f'{sortie}/{nom}_ombre.webp') // 1024} Ko", flush=True)


def reperes(h):
    """Où sont, sur la feuille (mètres), les endroits que visent les dessins : le milieu de chaque pièce à hauteur de poitrine, et
    pour les manches le haut (l'épaule) et le bas."""
    out = {}
    uv = h.uv0 * COTE
    p3 = h.v[h.src]
    de = np.full(len(h.src), -1)
    for t, k in zip(h.uf, h.piece):
        de[t] = k
    z = h.cou[2] - 0.15
    for k in (0, 1):
        i = np.flatnonzero(de == k)
        a = i[np.argmin((p3[i, 0]) ** 2 + (p3[i, 2] - z) ** 2)]
        b = i[np.argmin((p3[i, 0]) ** 2 + (p3[i, 2] - z + 0.25) ** 2)]
        # La poitrine, à 0 ; et de combien la feuille avance quand on descend de 25 cm
        out[NOMS[k]] = [float("%.4f" % x) for x in (*uv[a], *(uv[b] - uv[a]) / 0.25)]
    for k in (2, 3):
        i = np.flatnonzero(de == k)
        if not len(i):
            continue
        t, _ = sur_le_bras(p3[i], {n: (h.sq.J[n], h.sq.J[m]) for n, m in (("upperarm_l", "lowerarm_l"), ("lowerarm_l", "hand_l"), ("upperarm_r", "lowerarm_r"), ("lowerarm_r", "hand_r"))}, "lr"[k - 2] if p3[i, 0].mean() * h.sq.J["upperarm_" + "lr"[k - 2]][0] > 0 else "rl"[k - 2])
        # Le milieu du dessus du bras, et la feuille le long du bras : par parts de longueur
        A = np.stack([t, np.ones(len(i))], -1)
        y = np.linalg.lstsq(A, uv[i, 1], rcond=None)[0]
        dehors = i[np.argsort(-np.abs(p3[i, 0]) - p3[i, 2])[: max(8, len(i) // 30)]]
        out[NOMS[k]] = [float("%.4f" % x) for x in (np.median(uv[dehors, 0]), y[1], y[0], 1.0 if p3[i, 0].mean() > 0 else -1.0)]
    return out


def suivre(V, n, h):
    global _JEU
    try:
        _JEU
    except NameError:
        a, b = Lu(JEU + "polo.bin"), Lu(JEU + "corps.bin")
        _JEU = [(a.reels("polo.points") @ C, a.entiers("polo.normales") / 127 @ C), (b.reels("peau.points") @ C, b.entiers("peau.normales") / 127 @ C)]
    J = h.sq.J
    t = np.zeros(len(V))
    for s in "lr":
        x, axe = sur_le_bras(V, {k: (J[a], J[b]) for k, a, b in (("upperarm_" + s, "upperarm_" + s, "lowerarm_" + s), ("lowerarm_" + s, "lowerarm_" + s, "hand_" + s))}, s)
        bras = (V[:, 0] * J["upperarm_" + s][0] > 0) & (np.abs(V[:, 0]) > np.abs(J["upperarm_l"][0])) & (np.linalg.norm(V - axe, axis=1) < 0.115)  # pas les hanches
        t = np.where(bras, np.clip(x, 0, 2.2), t)
    peau = lisse(0.55, 0.72, t)
    qui, part = [], []
    for (Q, m), k in zip(_JEU, (1 - peau, peau)):
        i = np.zeros((len(V), 3), int)
        w = np.zeros((len(V), 3))
        for a in range(0, len(V), 2000):
            j, d = proches(V[a:a + 2000], Q, 12)
            d = d + 0.0009 * np.clip(0.3 - np.einsum("pc,pkc->pk", n[a:a + 2000], m[j]), 0, 1.3)  # le même côté du corps
            o = np.argsort(d, 1)[:, :3]
            i[a:a + 2000] = np.take_along_axis(j, o, 1)
            w[a:a + 2000] = 1 / (np.take_along_axis(d, o, 1) + 1e-5)
        qui.append(i)
        part.append(w / w.sum(1, keepdims=True) * k[:, None])
    return np.concatenate(qui, 1), np.concatenate(part, 1)


# ---- Le dessin des coutures, coupe par coupe

def _cotes(x, y, w, h):
    c = np.sin(x * 2 * np.pi / 0.0042)
    return 0.0009 * np.clip(c * 1.5, -1, 1), 1 - 0.16 * (c < -0.4)


def _capuche(x, y, w, h):
    # L'ourlet du bord, avec sa piqûre, et la couture du milieu
    a = 0.0006 * np.sin(x * 60 + 2 * np.sin(y * 40)) + 0.0004 * np.sin(x * 151 + y * 70)
    milieu = np.exp(-(((x - w / 2) / 0.0014) ** 2))
    p = np.exp(-(((np.abs(x - w / 2) - 0.006) / 0.0009) ** 2)) * (np.sin(y * 2 * np.pi / 0.0034) > -0.3)
    bord = np.exp(-(((y - h * 0.62) / 0.0010) ** 2)) * (np.sin(x * 2 * np.pi / 0.0034) > -0.3)
    return a - 0.0008 * milieu + 0.0002 * p + 0.0002 * bord, 1 - 0.30 * milieu - 0.12 * p - 0.10 * bord


def _cordon(x, y, w, h):
    c = np.sin((x + y) * 2 * np.pi / 0.0040)
    return 0.0003 * c, 1 - 0.12 * (c < -0.3)


def _bouton(x, y, w, h):
    r = np.hypot(x - w / 2, y - h / 2)
    trous = np.min([np.hypot(x - w / 2 - a * 0.0011, y - h / 2 - b * 0.0011) for a in (-1, 1) for b in (-1, 1)], 0)
    return np.zeros_like(x), 1 - 0.75 * (trous < 0.0006) - 0.2 * np.exp(-(((r - 0.0052) / 0.0007) ** 2))


def _col(x, y, w, h):
    p = np.zeros_like(x)
    for a in (0.0045, w - 0.0045):
        p = np.maximum(p, np.exp(-(((x - a) / 0.0009) ** 2)))
    p = np.maximum(p, np.exp(-(((y - h * 0.40) / 0.0009) ** 2)))
    bout = np.minimum(x, w - x)
    dents = lisse(0.0038, 0.0030, bout) * (y < h * 0.52)
    return 0.0002 * p + dents * (0.0010 + 0.0006 * np.sign(np.sin(y * 2 * np.pi / 0.0034 + np.where(x < w / 2, 0, np.pi)))), 1 - 0.12 * p - 0.35 * np.exp(-(((bout - 0.0042) / 0.0010) ** 2))


COUDRE = {"col": _col, "boutons": _bouton, "capuche": _capuche, "cordon_g": _cordon, "cordon_d": _cordon}


def ras_du_cou(large=0.017):
    def f(h, F, bas, cou, poignet):
        corps = np.isin(F.piece, (0, 1)) * 1.0
        ang = np.arctan2(F.P[:, 0], -(F.P[:, 1] - h.cou[1]))
        bord_cote(F, cou, large, ang * 0.075, np.ones(len(cou)), 0.0036)
        F.zone[:, 2] = F.zone[:, 0]  # l'encolure seule
        for d, ou in ((bas, corps), (poignet, 1 - corps)):
            F.piqure(d - 0.021 + 1.0 * (ou < 0.5), F.x), F.piqure(d - 0.0245 + 1.0 * (ou < 0.5), F.x + 0.0017)
            F.H += 0.0004 * lisse(0.0225, 0.0205, d) * ou
    return f


def sweat(h, F, bas, cou, poignet):
    corps = np.isin(F.piece, (0, 1)) * 1.0
    bord_cote(F, bas, h.but["bord"], F.x, corps)
    J = h.sq.J
    long = np.linalg.norm(np.subtract(J["hand_l"], J["lowerarm_l"])) * h.but["poignet"]
    bord_cote(F, poignet, long, F.x, 1 - corps)
    F.fente(cou - 0.002, 0.0008, 0.0016, 0.3)
    # La poche kangourou : un trapèze posé sur le ventre
    x, z = np.abs(F.P[:, 0]), F.P[:, 2]
    b = h.but["bas"] + h.but["bord"]
    haut, demi = 0.185, np.interp(z - b, [0, 0.055, 0.185], [0.155, 0.155, 0.098])
    pente = 0.86
    dedans = np.minimum(np.minimum((demi - x) * pente, b + haut - z), z - b - 0.001)
    dd = np.where(F.piece == 0, dedans, -1.0)
    F.H += 0.0022 * lisse(-0.0008, 0.0010, dd)
    F.zone[:, 1] = lisse(-0.0004, 0.0004, dd)
    F.clair *= 1 - 0.42 * np.exp(-(((dd + 0.0010) / 0.0013) ** 2))
    F.piqure(dd - 0.0045, F.x + F.y), F.piqure(dd - 0.0085, F.x + F.y)
    # L'entrée de la main bâille
    ouvre = (z > b + 0.055) & (F.piece == 0) & (z < b + haut)
    F.clair *= 1 - 0.30 * ouvre * np.exp(-(((dd + 0.003) / 0.0035) ** 2))
    h.poche = [0.155, 0.098, 0.055, haut]


def zippe(h, F, bas, cou, poignet):
    """Le sweat à capuche ouvert par une fermeture, qui coupe la poche en deux."""
    sweat(h, F, bas, cou, poignet)
    F.zone[:, 1] = 0
    zip_(F, h)


def sweat_rond(h, F, bas, cou, poignet):
    """Le même sans capuche ni poche : un bord-côte au ras du cou."""
    corps = np.isin(F.piece, (0, 1)) * 1.0
    ras_du_cou(0.021)(h, F, np.ones(len(bas)), cou, np.ones(len(bas)))
    bord_cote(F, bas, h.but["bord"], F.x, corps)
    J = h.sq.J
    long = np.linalg.norm(np.subtract(J["hand_l"], J["lowerarm_l"])) * h.but["poignet"]
    bord_cote(F, poignet, long, F.x, 1 - corps)
    F.zone[:, 2] = lisse(0.0214, 0.0206, cou)


def zip_(F, h, col=True, demi=0.0032):
    """La fermeture, au milieu : deux bandes, des dents, une piqûre."""
    x, z = F.P[:, 0], F.P[:, 2]
    dev = F.piece == 0
    a = np.where(dev, np.abs(x), 1.0)
    F.H -= 0.0014 * lisse(0.0085, 0.0065, a)
    F.zone[:, 2] = lisse(0.0082, 0.0074, a)
    F.zone[:, 1] = lisse(demi + 0.0004, demi - 0.0004, a)
    dents = lisse(demi + 0.0004, demi - 0.0004, a)
    F.H += dents * (0.0017 + 0.0006 * np.sign(np.sin(z * 2 * np.pi / 0.0034 + np.where(x > 0, 0, np.pi))))
    F.clair *= 1 - 0.40 * np.exp(-(((a - 0.0075) / 0.0014) ** 2))
    F.piqure(a - 0.012, F.y)


def veste(h, F, bas, cou, poignet):
    corps = np.isin(F.piece, (0, 1)) * 1.0
    bord_cote(F, bas, h.but["bord"], F.x, corps * (np.where(F.piece == 0, np.abs(F.P[:, 0]), 1) > 0.012))
    J = h.sq.J
    long = np.linalg.norm(np.subtract(J["hand_l"], J["lowerarm_l"])) * h.but["poignet"]
    bord_cote(F, poignet, long, F.x, 1 - corps)
    F.fente(cou - 0.002, 0.0008, 0.0016, 0.3)
    zip_(F, h)
    # Deux poches passepoilées, en biais
    x, z = np.abs(F.P[:, 0]), F.P[:, 2]
    b = h.but["bas"] + h.but["bord"]
    a0, a1 = np.array([0.128, b + 0.045]), np.array([0.098, b + 0.185])
    ab = a1 - a0
    q = np.stack([x, z], -1) - a0
    t = np.clip((q @ ab) / (ab @ ab), 0, 1)
    d = np.where(F.piece == 0, np.linalg.norm(q - t[:, None] * ab, axis=1), 1.0)
    F.H += 0.0009 * lisse(0.0062, 0.0048, d)
    F.fente(d, 0.0016, 0.0010, 0.55)
    F.clair *= 1 - 0.3 * np.exp(-(((d - 0.0062) / 0.0009) ** 2))


def bateau(h, F, bas, cou, poignet):
    ras_du_cou(0.011)(h, F, bas, cou, poignet)


def col_chemise(h, polo=False, boutons=True):
    """Un col de chemise d'été, ouvert, et des boutons jusqu'en bas, ou deux sous l'ouverture pour un polo."""
    z = h.cou[2]
    L = h.encolure
    L = np.roll(L, -int(np.argmin(h.v[L][:, 2])))
    q = h.v[L] - h.cou
    devant = q[:, 1] < -0.02
    i, j = sorted(int(np.argmin(np.where(devant & (q[:, 0] * s > 0), np.hypot(np.abs(q[:, 0]) - ENCOCHE[2], q[:, 2] - ENCOCHE[0]), 9))) for s in (-1, 1))
    h.encolure = L[i:j + 1]
    h.COL = h.coin("col", 0.47, 0.125)
    but = h.but
    Polo.col(h, True)
    h.but = but  # `Polo.col` y range autre chose
    h.ourler(L, fin=True)
    if not boutons:
        return
    for zb in z + ENCOCHE[1] - np.array([0.008, 0.036]) if polo else np.arange(z + ENCOCHE[1] - 0.022, h.but["bas"] + 0.05, -0.082):
        k = np.flatnonzero((np.abs(h.v[:, 0]) < 0.03) & (np.abs(h.v[:, 2] - zb) < 0.03) & (h.v[:, 1] < h.cou[1]))
        c, n, pres = h.sur(np.array([[0.0, h.v[k, 1].min(), zb]]))
        c, n = c[0], n[0]
        e1 = unit(np.cross(n, [0, 0, 1.0]))
        e2 = np.cross(n, e1)
        a = np.linspace(0, 2 * np.pi, 11)
        rond = np.cos(a)[:, None] * e1 + np.sin(a)[:, None] * e2
        P = np.stack([c + rond * r + n * x for r, x in ((0.0056, 0.0004), (0.0056, 0.0018), (0.0046, 0.0026), (0.0030, 0.0018), (0.0001, 0.0018))])
        U = np.stack([np.stack([np.cos(a), np.sin(a)], -1) * r for r in (0.0066, 0.0056, 0.0046, 0.0030, 0.0001)])
        h.nappe("boutons", P, U, np.full(P.shape[:2], pres[0]), np.broadcast_to(n, P.shape) + 0.3 * rond, True)


def chemise(h, F, bas, cou, poignet):
    corps = np.isin(F.piece, (0, 1)) * 1.0
    for d, ou in ((bas, corps), (poignet, 1 - corps)):
        F.piqure(d - 0.018 + 1.0 * (ou < 0.5), F.x)
        F.H += 0.0004 * lisse(0.0195, 0.0175, d) * ou
    x, z = np.where(F.piece == 0, F.P[:, 0], 1.0), F.P[:, 2]
    F.H += 0.0009 * lisse(-0.0176, -0.0168, x) * lisse(0.0176, 0.0168, x)
    F.fente(x - 0.0172, 0.0004, 0.0010, 0.34)
    F.piqure(np.abs(x) - 0.0135, F.y)
    # Une poche de poitrine, à gauche
    a, b = np.abs(F.P[:, 0] - 0.082) - 0.050, np.abs(z - (h.cou[2] - 0.185)) - 0.055 - 0.010 * (1 - np.abs(F.P[:, 0] - 0.082) / 0.05) * (z < h.cou[2] - 0.185)
    d = np.where(F.piece == 0, -np.maximum(a, b), -1.0)
    F.H += 0.0007 * lisse(-0.0006, 0.0006, d)
    F.clair *= 1 - 0.22 * np.exp(-((d / 0.0011) ** 2))
    F.piqure(d - 0.0028, F.x + F.y)


def chemise_longue(h, F, bas, cou, poignet):
    """La même, une seconde poche et un poignet droit, boutonné."""
    chemise(h, F, bas, cou, np.ones(len(bas)))
    J = h.sq.J
    long = np.linalg.norm(np.subtract(J["hand_l"], J["lowerarm_l"])) * h.but["poignet"]
    bras = (~np.isin(F.piece, (0, 1))) * 1.0
    F.H += 0.0008 * lisse(long + 0.0005, long - 0.0005, poignet) * bras
    F.fente((poignet - long) + 1.0 * (bras < 0.5), 0.0006, 0.0012, 0.38)
    F.piqure((poignet - long + 0.003) + 1.0 * (bras < 0.5), F.x), F.piqure((poignet - 0.004) + 1.0 * (bras < 0.5), F.x)
    # La poche de droite
    x, z = F.P[:, 0], F.P[:, 2]
    a, b = np.abs(x + 0.082) - 0.050, np.abs(z - (h.cou[2] - 0.185)) - 0.055 - 0.010 * (1 - np.abs(x + 0.082) / 0.05) * (z < h.cou[2] - 0.185)
    d = np.where(F.piece == 0, -np.maximum(a, b), -1.0)
    F.H += 0.0007 * lisse(-0.0006, 0.0006, d)
    F.clair *= 1 - 0.22 * np.exp(-((d / 0.0011) ** 2))
    F.piqure(d - 0.0028, F.x + F.y)


def polo(h, F, bas, cou, poignet):
    """Une patte à deux boutons sous l'ouverture, un bord-côte au bout des manches."""
    corps = np.isin(F.piece, (0, 1)) * 1.0
    F.piqure(bas - 0.018 + 1.0 * (corps < 0.5), F.x), F.piqure(bas - 0.0215 + 1.0 * (corps < 0.5), F.x + 0.0017)
    F.H += 0.0004 * lisse(0.0195, 0.0175, bas) * corps
    J = h.sq.J
    long = np.linalg.norm(np.subtract(J["hand_l"], J["lowerarm_l"])) * h.but["poignet"]
    bord_cote(F, poignet, long or 0.022, F.x, 1 - corps)
    x, z = np.where(F.piece == 0, F.P[:, 0], 1.0), F.P[:, 2]
    fond = h.cou[2] + ENCOCHE[1] - 0.054
    dd = np.minimum(0.0165 - np.abs(x), z - fond)
    F.H += 0.0009 * lisse(-0.0004, 0.0004, dd)
    F.clair *= 1 - 0.25 * np.exp(-((dd / 0.0011) ** 2))
    F.piqure(dd - 0.0028, F.x + F.y)
    # Le carré de couture qui ferme la patte
    F.piqure(np.where(dd > 0, z - fond - 0.012, 1.0), F.x)


def polo_zip(h, F, bas, cou, poignet):
    """Le polo de sport : une fermeture courte à la place des boutons, une tirette au bout."""
    corps = np.isin(F.piece, (0, 1)) * 1.0
    F.piqure(bas - 0.018 + 1.0 * (corps < 0.5), F.x), F.piqure(bas - 0.0215 + 1.0 * (corps < 0.5), F.x + 0.0017)
    F.H += 0.0004 * lisse(0.0195, 0.0175, bas) * corps
    ou = 1 - corps
    F.piqure(poignet - 0.018 + 1.0 * (ou < 0.5), F.x)
    F.H += 0.0004 * lisse(0.0195, 0.0175, poignet) * ou
    x, z = np.where(F.piece == 0, F.P[:, 0], 1.0), F.P[:, 2]
    haut = h.cou[2] + ENCOCHE[1]
    fond = haut - 0.085
    ici = lisse(fond - 0.0004, fond + 0.0004, z)
    a = np.abs(x)
    bande = np.minimum(0.0100 - a, z - fond)
    F.H += 0.0008 * lisse(-0.0004, 0.0004, bande)
    F.clair *= 1 - 0.32 * np.exp(-((bande / 0.0012) ** 2))
    F.zone[:, 2] = lisse(-0.0004, 0.0004, bande)
    dents = lisse(0.0033, 0.0025, a) * ici
    F.zone[:, 1] = dents
    F.H += dents * (0.0014 + 0.0006 * np.sign(np.sin(z * 2 * np.pi / 0.0034 + np.where(x > 0, 0, np.pi))))
    F.piqure(bande + 0.0030, F.x + F.y)
    # La tirette, en haut
    t = np.minimum(0.0046 - a, 0.013 - np.abs(z - haut + 0.016))
    F.H += 0.0024 * lisse(-0.0003, 0.0006, t)
    F.zone[:, 1] = np.maximum(F.zone[:, 1], lisse(-0.0003, 0.0003, t))
    F.clair *= 1 - 0.45 * np.exp(-(((t + 0.0008) / 0.0009) ** 2))


def gilet(h, F, bas, cou, poignet):
    """Une fermeture, deux poches en biais, un passepoil autour des emmanchures."""
    corps = np.isin(F.piece, (0, 1)) * 1.0
    F.piqure(bas - 0.020 + 1.0 * (corps < 0.5), F.x), F.piqure(bas - 0.0235 + 1.0 * (corps < 0.5), F.x + 0.0017)
    F.fente(cou - 0.002, 0.0008, 0.0016, 0.3)
    ou = np.isin(F.piece, (2, 3)) * 1.0
    F.piqure(poignet - 0.018 + 1.0 * (ou < 0.5), F.x)
    F.H += 0.0004 * lisse(0.0195, 0.0175, poignet) * ou
    zip_(F, h, demi=0.0036)
    x, z = np.abs(F.P[:, 0]), F.P[:, 2]
    b = h.but["bas"] + 0.02
    a0, a1 = np.array([0.125, b + 0.050]), np.array([0.096, b + 0.190])
    ab = a1 - a0
    q = np.stack([x, z], -1) - a0
    t = np.clip((q @ ab) / (ab @ ab), 0, 1)
    d = np.where(F.piece == 0, np.linalg.norm(q - t[:, None] * ab, axis=1), 1.0)
    F.H += 0.0009 * lisse(0.0062, 0.0048, d)
    F.fente(d, 0.0016, 0.0010, 0.55)
    # Une découpe d'épaule à épaule
    y = z - (h.cou[2] - 0.125) - 0.10 * x * np.where(F.piece == 0, -1, 0)
    y = np.where(corps > 0.5, y, 1.0)
    F.fente(y, 0.0006, 0.0011, 0.30)
    F.piqure(y - 0.005, F.x)


def marcel(h, F, bas, cou, poignet):
    """De fines côtes de haut en bas, un biais autour du cou et des bras."""
    F.H += 0.00022 * np.sin(F.x * 2 * np.pi / 0.0046)
    F.piqure(bas - 0.020, F.x), F.piqure(bas - 0.0235, F.x + 0.0017)
    bord = np.minimum(cou, poignet)
    F.H += 0.0009 * lisse(0.0125, 0.0105, bord)
    F.fente(bord - 0.0118, 0.0008, 0.0010, 0.35)
    F.piqure(bord - 0.0095, F.x + F.y, 0.00016)
    F.zone[:, 0] = np.maximum(F.zone[:, 0], lisse(0.0122, 0.0114, bord))
    F.zone[:, 2] = np.maximum(F.zone[:, 2], lisse(0.0122, 0.0114, cou))


PAS = 0.056


def matelasse(d, bas, cou):
    """Les boudins de la doudoune : le duvet gonfle entre deux lignes de piqûres."""
    n = normales(d["v"], d["f"])
    z = d["v"][:, 2]
    dedans = np.zeros(len(z))
    dedans[np.unique(d["f"][np.isin(d["piece"], (0, 1))])] = 1
    k = np.sqrt(np.abs(np.sin(np.pi * (z - bas - 0.022) / PAS)) + 1e-9)
    froisse = 0.75 + 0.25 * np.sin(d["v"][:, 0] * 61 + 3 * np.sin(z * 23)) * np.sin(d["v"][:, 1] * 53 + z * 17)
    ou = dedans * lisse(bas + 0.018, bas + 0.03, z) * lisse(cou[2] + 0.005, cou[2] - 0.05, z)
    d["v"] = d["v"] + n * (0.0105 * k * froisse * ou - 0.002 * ou)[:, None]
    return d


def avec_manches(d, sous):
    """La doudoune par-dessus un tee-shirt à manches longues : on n'en garde que les manches et ce qui passe dans l'emmanchure."""
    m = sous["v"][sous["f"]].mean(1)
    garde = np.isin(sous["piece"], (2, 3)) | ((np.abs(m[:, 0]) > 0.11) & (m[:, 2] > 1.24))
    num = np.where(np.isin(sous["piece"], (2, 3)), sous["piece"], 4)[garde]
    f = sous["f"][garde]
    uv = sous["uv"][garde].copy()
    p = sous["v"][f]
    # Sous la doudoune, il rentre un peu : rien ne perce
    dedans = np.setdiff1d(f[num == 4], f[num != 4])
    n = normales(sous["v"], sous["f"])
    sous["v"][dedans] -= n[dedans] * 0.009
    bras = np.setdiff1d(np.arange(len(n)), dedans)
    sous["v"][bras] -= n[bras] * (0.007 * lisse(0.215, 0.175, np.abs(sous["v"][bras, 0])) * (sous["v"][bras, 2] > 1.15))[:, None]
    k = num == 4
    uv[k] = p[k][..., 1:] * 0.25
    utile, inv = np.unique(f, return_inverse=True)
    n = len(d["v"])
    return {**d, "v": np.concatenate([d["v"], sous["v"][utile]]), "w": np.concatenate([d["w"], sous["w"][utile]]), "f": np.concatenate([d["f"], inv.reshape(-1, 3) + n]), "uv": np.concatenate([d["uv"], uv]), "piece": np.concatenate([d["piece"], num])}


def doudoune(h, F, bas, cou, poignet):
    corps = np.isin(F.piece, (0, 1))
    z = F.P[:, 2]
    b = h.but["bas"]
    d = np.abs(((z - b - 0.022) / PAS + 0.5) % 1 - 0.5) * PAS
    d = np.where(corps & (z > b + 0.01) & (z < h.cou[2] - 0.045), d, 1.0)
    F.fente(d, 0.0009, 0.0016, 0.42)
    # Le tissu fronce de part et d'autre de la piqûre
    F.H += 0.0009 * np.sin(F.x * 2 * np.pi / 0.013 + 2.2 * np.sin(F.x * 47 + z * 90)) * np.exp(-((d / 0.010) ** 2)) * (d > 0.001)
    F.piqure(d - 0.0004, F.x, 0.0003)
    zip_(F, h, demi=0.0038)


FAIRE = {
    "chemise": (lambda h: (h.bas_et_manches(), col_chemise(h)), chemise),
    **{nom: (lambda h: (h.bas_et_manches(), col_chemise(h, True)), polo) for nom in ("polo-court", "polo-long")},
    "chemise-longue": (lambda h: (h.bas_et_manches(), col_chemise(h)), chemise_longue),
    "zippe": (lambda h: (h.bas_et_manches(), capuche(h)), zippe),
    "doudoune": (lambda h: (h.bas_et_manches(), col_montant(h, 0.058, 0.007, 0.0002, 1.0)), doudoune),
    "polo-zip": (lambda h: (h.bas_et_manches(), col_chemise(h, True, False)), polo_zip),
    "gilet": (lambda h: (h.bas_et_manches(), col_montant(h, 0.050, 0.005, 0.0002, 0.3)), gilet),
    "tshirt": (lambda h: h.bas_et_manches(), ras_du_cou()),
    "marcel": (lambda h: [h.ourler(b, fin=True) for b in h.bords], marcel),
    "bateau": (lambda h: h.bas_et_manches(), bateau),
    "capuche": (lambda h: (h.bas_et_manches(), capuche(h)), sweat),
    "sweat": (lambda h: h.bas_et_manches(), sweat_rond),
    "veste": (lambda h: (h.bas_et_manches(), col_montant(h)), veste),
}

if __name__ == "__main__":
    src, sortie, noms = sys.argv[1], sys.argv[2], sys.argv[3:] or list(FAIRE)
    sq = Squelette()
    for nom in noms:
        tissu = {"polo-zip": "polo-court"}.get(nom, nom)  # le même tissu, cousu autrement
        l, fin = dict(np.load(f"{src}/{tissu}.npz")), dict(np.load(f"{src}/{tissu}_fin.npz"))
        if nom == "doudoune":
            cou = sq.J["neck_01"]
            l, fin = ({**d, **avec_manches(matelasse(d, float(l["bas"]), cou), dict(np.load(f"{src}/sous{q}.npz")))} for d, q in ((dict(l), ""), (fin, "_fin")))
        if nom == "gilet":
            l, fin = ({**d, **avec_manches(dict(d), dict(np.load(f"{src}/tshirt{q}.npz")))} for d, q in ((l, ""), (fin, "_fin")))
        if nom == "marcel":  # près des bras, il bouge avec la peau
            corps_ = sq.v[:perso.BODY]
            for d in (l, fin):
                i, e = pres_de(d["v"], corps_, 4)
                k = 1 / (e + 1e-4)
                w = (sq.peau()[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
                z = lisse(1.18, 1.27, d["v"][:, 2])[:, None]
                d["w"] = d["w"] * (1 - z) + w * z
        places = range_patron(l, fin)
        h = Piece(decoupe(l, places), sq, places, {**{k: float(l[k]) for k in ("bas", "bord", "poignet", "manche")}, "ouvert": nom.startswith("chemise") or nom.startswith("polo")})
        coudre, dessins = FAIRE[nom]
        coudre(h)
        finir(nom, h, decoupe(fin, places), sortie, dessins)

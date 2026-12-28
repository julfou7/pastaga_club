"""Les finitions des habits, cousues sur le tissu simulé : col, boutons, épaisseur des bords, et leurs images.
python couture.py dossier_habits dossier_pieces   ->  polo_couleur_<equipe>.png, polo_relief.png, bermuda_couleur.png, bermuda_relief.png, maille.png, serge.png
Un `Habit` se pose sur n'importe quelle image de la simulation : `poser(p)` rend les points et les normales de la pièce finie."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import perso
from sculpte import bruit, lisse
from squelette import OS, Squelette, unit
from texture import Toile, bruit_blanc, ecrire, flou, flou_dans, normales, remplir

ENCOCHE = (-0.038, -0.122, 0.026)  # comme dans habits.py
EPAIS = 0.0017
POLICE = os.environ.get("LANCEUR_POLICE", "")  # Lilita One (OFL), celle du jeu : node_modules/@fontsource/lilita-one/files/*.woff


def tours(f):
    """Les bords ouverts, dans l'ordre : le tissu est à gauche quand on avance."""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    _, i, n = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True)
    suite = {int(a): int(b) for a, b in e[i[n == 1]]}
    out = []
    while suite:
        a = next(iter(suite))
        t = [a]
        while suite.get(t[-1], a) != a:
            t.append(suite[t[-1]])
        for k in t:
            suite.pop(k, None)
        out.append(np.array(t))
    return out


def projeter(q, v, f):
    """Le point du maillage le plus proche de chaque point `q` : triangle et place dedans."""
    A = v[f]
    c = A.mean(1)
    T, B = [], []
    for p in q:
        k = np.argpartition(((c - p) ** 2).sum(1), 40)[:40]
        a, e1, e2 = A[k, 0], A[k, 1] - A[k, 0], A[k, 2] - A[k, 0]
        w = p - a
        d11, d12, d22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1)
        w1, w2 = (w * e1).sum(1), (w * e2).sum(1)
        det = np.maximum(d11 * d22 - d12 * d12, 1e-18)
        b1, b2 = (d22 * w1 - d12 * w2) / det, (d11 * w2 - d12 * w1) / det
        b = np.clip(np.stack([1 - b1 - b2, b1, b2], -1), 0, None)
        b /= b.sum(1, keepdims=True)
        i = np.linalg.norm((A[k] * b[..., None]).sum(1) - p, axis=1).argmin()
        T.append(k[i]), B.append(b[i])
    return np.array(T), np.array(B)


def coutures(f, uf, v, adoucir=40):
    """Les lignes où deux pièces du patron se rejoignent, adoucies : [(points, fermée)]. Le découpage suit les triangles, l'oeil veut une ligne."""
    cote = {}
    for t, u in zip(f, uf):
        for i in range(3):
            a, b, ua, ub = int(t[i]), int(t[(i + 1) % 3]), int(u[i]), int(u[(i + 1) % 3])
            cote.setdefault((min(a, b), max(a, b)), []).append((ua, ub) if a < b else (ub, ua))
    voisins = {}
    for (a, b), q in cote.items():
        if len(q) == 2 and q[0] != q[1]:
            voisins.setdefault(a, set()).add(b), voisins.setdefault(b, set()).add(a)
    reste = {tuple(sorted((a, b))) for a, n in voisins.items() for b in n}
    out = []
    while reste:
        noeuds = [a for a, n in voisins.items() if len(n) != 2 and any(tuple(sorted((a, b))) in reste for b in n)]
        a = noeuds[0] if noeuds else next(iter(reste))[0]
        t = [a]
        while True:
            suite = [b for b in voisins[t[-1]] if tuple(sorted((t[-1], b))) in reste]
            if not suite:
                break
            reste.discard(tuple(sorted((t[-1], suite[0]))))
            t.append(suite[0])
            if len(voisins[t[-1]]) != 2 or t[-1] == t[0]:
                break
        ferme = t[0] == t[-1] and len(t) > 3
        q = v[t[:-1] if ferme else t].astype(float)
        for _ in range(adoucir):
            m = 0.5 * q + 0.25 * (np.roll(q, 1, 0) + np.roll(q, -1, 0))
            if not ferme:
                m[0], m[-1] = q[0], q[-1]
            q = m
        out.append((q, ferme))
    return out


def loin(p, ligne, ferme=True):
    """Distance de chaque point à une ligne brisée."""
    out = np.full(len(p), 9.0)
    b = np.roll(ligne, -1, 0) if ferme else ligne[1:]
    for a, c in zip(ligne if ferme else ligne[:-1], b):
        ab = c - a
        t = np.clip((p - a) @ ab / max(ab @ ab, 1e-12), 0, 1)
        out = np.minimum(out, np.linalg.norm(p - a - t[:, None] * ab, axis=1))
    return out


def bandes(a, b, ferme=False):
    """Les triangles d'une grille de `a` lignes de `b` points."""
    i = np.arange(a * b).reshape(a, b)
    if ferme:
        i = np.concatenate([i, i[:, :1]], 1)
    p, q, r, s = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    return np.concatenate([np.stack([p, q, r], -1), np.stack([p, r, s], -1)])


def normales_grille(P):
    """Normales d'une grille de points (lignes, colonnes, 3)."""
    a = np.empty_like(P)
    a[1:-1], a[0], a[-1] = P[2:] - P[:-2], P[1] - P[0], P[-1] - P[-2]
    b = np.empty_like(P)
    b[:, 1:-1], b[:, 0], b[:, -1] = P[:, 2:] - P[:, :-2], P[:, 1] - P[:, 0], P[:, -1] - P[:, -2]
    return unit(np.cross(b, a))


class Habit:
    def __init__(self, d, sq):
        self.sq, self.v, self.f, self.w = sq, d["v"].astype(float), d["f"], d["w"]
        self.src, self.uv0, self.uf, self.piece, self.patron = d["src"], d["uv"].astype(float), d["uf"], d["piece"], float(d["patron"])
        self.bords = tours(self.f)
        self.parties = []  # (points de la simulation dont chaque point dépend le plus, places, triangles, fonction)
        self.ajoute(self.src, self.uv0, self.uf, lambda p, n: (p[self.src], n[self.src]))

    def ajoute(self, pres, uv, f, pose, lie=None):
        """`lie` : les points d'un même numéro bougent ensemble (l'envers d'un ourlet et son endroit, un bouton)."""
        self.parties.append((np.asarray(pres), np.asarray(uv, float), np.asarray(f), pose, np.full(len(pres), -1) if lie is None else np.asarray(lie)))

    def uv_de(self, i):
        """La place, dans le patron, d'un point de la simulation."""
        if not hasattr(self, "_uv"):
            self._uv = np.zeros((len(self.v), 2))
            self._uv[self.src] = self.uv0
        return self._uv[i]

    def ourler(self, bord, rentre=0.005, fin=True):
        """Donne une épaisseur à un bord : le tissu tourne et rentre un peu dedans."""
        L, m = bord, len(bord)
        av, ap = np.roll(L, 1), np.roll(L, -1)
        rangs = 4 if fin else 3

        def pose(p, n):
            e, nn = p[L], n[L]
            o = unit(np.cross(unit(p[ap] - p[av]), nn))
            r = [(e, unit(nn + 0.6 * o))] + ([(e + o * EPAIS * 0.5 - nn * EPAIS * 0.5, o)] if fin else []) + [(e - nn * EPAIS, unit(o - nn)), (e - nn * EPAIS * 1.25 - o * rentre, -nn)]
            return np.concatenate([a for a, _ in r]), np.concatenate([b for _, b in r])
        self.ajoute(np.tile(L, rangs), np.tile(self.uv_de(L), (rangs, 1)), bandes(rangs, m, True)[:, ::-1], pose, np.tile(L, rangs))

    def poser(self, p):
        n = normales(p, self.f)
        r = [q[3](p, n) for q in self.parties]
        return np.concatenate([a for a, _ in r]), np.concatenate([b for _, b in r])

    def finir(self):
        self.pres = np.concatenate([q[0] for q in self.parties])
        self.uv = np.concatenate([q[1] for q in self.parties])
        d, f = 0, []
        for q in self.parties:
            f.append(q[2] + d)
            d += len(q[0])
        self.faces = np.concatenate(f)
        self.poids = self.w[self.pres]
        self.lie = np.concatenate([q[4] for q in self.parties])
        return self


class Polo(Habit):
    COL = (0.02, 0.02)  # la place du col dans la feuille, en mètres
    BOUTON = (0.60, 0.045)

    def __init__(self, d, sq, fin=True):
        super().__init__(d, sq)
        c = self.cou = sq.J["neck_01"]
        z = [self.v[b][:, 2].mean() for b in self.bords]
        haut, bas = int(np.argmax(z)), int(np.argmin(z))
        self.manches = [b for i, b in enumerate(self.bords) if i not in (haut, bas)]
        self.bas = self.bords[bas]
        # Le bord du haut, en partant de la pointe du V
        L = self.bords[haut]
        L = np.roll(L, -int(np.argmin(self.v[L][:, 2])))
        q = self.v[L] - c
        devant = q[:, 1] < -0.02
        coins = [int(np.argmin(np.where(devant & (q[:, 0] * s > 0), np.hypot(np.abs(q[:, 0]) - ENCOCHE[2], q[:, 2] - ENCOCHE[0]), 9))) for s in (-1, 1)]
        i, j = sorted(coins)
        self.encolure, self.droite, self.gauche = L[i:j + 1], L[:i + 1], np.r_[L[j:], L[0]]
        self.col(fin)
        for b in [*self.manches, self.bas]:
            self.ourler(b, fin=fin)
        self.ourler(L, fin=fin)
        self.boutons(fin)
        self.finir()

    def col(self, fin):
        v, L, nw = self.v, self.encolure, 33 if fin else 21
        n = normales(v, self.f)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(v[L], axis=0), axis=1))])
        self.tour_de_cou = s[-1]
        x = np.linspace(0, s[-1], nw)
        i = np.clip(np.searchsorted(s, x, "right") - 1, 0, len(L) - 2)
        k = ((x - s[i]) / (s[i + 1] - s[i]))[:, None]
        a, b = L[i], L[i + 1]
        w = np.linspace(0, 1, nw)
        lisseur = np.array([np.exp(-(((w - c) * (nw - 1) / 1.3) ** 2)) for c in w])
        lisseur /= lisseur.sum(1, keepdims=True)

        def cadre(p, n):
            """L'encolure et ses axes : le long du col, hors du tissu, vers le cou."""
            q = p[a] * (1 - k) + p[b] * k
            t = np.empty_like(q)
            t[1:-1], t[0], t[-1] = q[2:] - q[:-2], q[1] - q[0], q[-1] - q[-2]
            t = unit(lisseur @ t)
            m = lisseur @ (n[a] * (1 - k) + n[b] * k)
            m = unit(m - t * (m * t).sum(1, keepdims=True))
            return q, t, m, np.cross(t, m)

        q, t, m, o = cadre(v, n)
        J = self.sq.J
        axe = unit(J["head"] - J["neck_01"])
        d = q - J["neck_01"]
        r = unit(d - axe * (d @ axe)[:, None])
        if (o * (q - r * 0.02 - q)).sum() < 0:
            o = -o
        local = lambda x: np.stack([(x * t).sum(1), (x * m).sum(1), (x * o).sum(1)], -1)
        pied = (0.018 + 0.007 * np.sin(np.pi * w))[:, None]
        u = unit(axe + 0.10 * r)
        F = u * pied + r * 0.003
        rangs = [r * 0.001 - u * 0.002, F * 0.5 + r * 0.0025, F - r * 0.0005, F + u * 0.0032 + r * 0.0022, F + r * 0.0056]
        rangs, R = [local(x) for x in rangs], local(r)
        # Le tombant se pose sur les épaules, et finit en pointe devant
        coin = np.where(w < 0.5, lisse(0.17, 0, w), lisse(0.83, 1, w))[:, None]
        g = np.sign(q[:, :1])
        bout = np.where(w[:, None] < 0.5, q[:1], q[-1:]) + np.concatenate([g * 0.020, 0 * g - 0.010, 0 * g - 0.064], 1)
        but = (q - o * 0.041) * (1 - coin ** 1.4) + bout * coin ** 1.4
        T, B = projeter(but, v, self.f)
        tri, self.but = self.f[T], T
        y = np.array([0.28, 0.55, 0.8, 1.0]) if fin else np.array([0.45, 1.0])
        ny = len(y)

        def pose(p, n):
            q, t, m, o = cadre(p, n)
            monde = lambda c: q + t * c[:, :1] + m * c[:, 1:2] + o * c[:, 2:3]
            G = [monde(c) for c in rangs]
            h = monde(R) - q
            sn = unit((n[tri] * B[..., None]).sum(1))
            S = (p[tri] * B[..., None]).sum(1) + sn * 0.0042
            G4, C = G[4], G[4] + (S - G[4]) * 0.38 + unit(h + sn) * 0.0085
            bez = lambda k: G4 * (1 - k) ** 2 + C * 2 * k * (1 - k) + S * k * k
            H = [bez(k) for k in y]
            dessus = np.stack(G + H)
            nd = normales_grille(dessus)
            if (nd[-1] * sn).sum() < 0:
                nd = -nd
            env = np.stack([H[-1 - i] - nd[-1 - i] * 0.0021 for i in range(ny)] + [G4 - nd[4] * 0.0021])
            P = np.concatenate([dessus, env])
            N = np.concatenate([nd, -nd[-1:-2 - ny:-1]])
            cotes = []
            for e, sg in ((0, -1), (-1, 1)):  # l'épaisseur des deux bords de devant
                h1, h2 = np.concatenate([dessus[4:, e], env[::-1][:, e]]), None
                cotes.append((h1, np.tile(sg * t[e], (len(h1), 1))))
            return np.concatenate([P.reshape(-1, 3)] + [c for c, _ in cotes]), np.concatenate([N.reshape(-1, 3)] + [c for _, c in cotes])

        nr = 5 + ny + ny + 1
        f = bandes(nr, nw)
        dehors = [0, 12, 22, 25, 29] + [29 + 45 * k for k in y] + [77 + 38 * k for k in (np.arange(ny + 1) / ny)]
        U = np.stack([np.tile(w * s[-1], nr), np.repeat(np.array(dehors) / 1000, nw)], -1)
        m1 = ny + 1
        fs, us, pr = [f], [U], [np.tile(a, nr)]
        d = nr * nw
        for e, sg in ((0, 1), (nw - 1, -1)):
            i = np.arange(m1 - 1)
            c = np.concatenate([np.stack([i, i + 1, i + 1 + m1], -1), np.stack([i, i + 1 + m1, i + m1], -1)])
            fs.append((c if sg > 0 else c[:, ::-1]) + d)
            us.append(np.repeat([[w[e] * s[-1], 0.050]], 2 * m1, 0))
            pr.append(np.repeat(a[e], 2 * m1))
            d += 2 * m1
        f = np.concatenate(fs)
        # Les triangles regardent dehors : on compare avec les normales de la pose au repos
        P, N = pose(v, n)
        k_ = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]])
        mal = (k_ * N[f].mean(1)).sum(1) < 0
        f = f.copy()
        f[mal] = f[mal][:, ::-1]
        self.ajoute(np.concatenate(pr), (np.concatenate(us) + self.COL) / self.patron, f, pose)
        self.col_points = (sum(len(q[0]) for q in self.parties[:-1]), len(P))

    def boutons(self, fin):
        v = self.v
        n = normales(v, self.f)
        z0, z1, demi = self.cou[2] + ENCOCHE[1], self.cou[2] + ENCOCHE[0], ENCOCHE[2]
        cotes = 12 if fin else 7
        a = np.arange(cotes) * 2 * np.pi / cotes
        prof = [(5.7, 0.4), (5.7, 1.7), (4.7, 2.5), (3.4, 1.7)] if fin else [(5.7, 0.4), (5.2, 2.3)]
        for x, z in ((0.0, z0 - 0.022), (0.0, z0 - 0.047), (-demi * 0.42 - 0.011, z0 + (z1 - z0) * 0.42)):
            y = v[self.f].mean(1)
            c = np.array([x, v[(np.abs(v[:, 0] - x) < 0.02) & (np.abs(v[:, 2] - z) < 0.02), 1].min(), z])
            T, B = projeter(c[None], v, self.f)
            tri, b = self.f[T[0]], B[0][:, None]
            e = v[tri[1]] - v[tri[0]]

            def pose(p, n, tri=tri, b=b):
                o, m = (p[tri] * b).sum(0), unit((n[tri] * b).sum(0))
                t = unit(p[tri[1]] - p[tri[0]])
                t = unit(t - m * (t @ m))
                s = np.cross(m, t)
                P, N = [], []
                for r, h in prof:
                    P.append(o + (np.cos(a)[:, None] * t + np.sin(a)[:, None] * s) * r / 1000 + m * h / 1000)
                    N.append(unit((np.cos(a)[:, None] * t + np.sin(a)[:, None] * s) * (1.2 if h < 2.0 and r > 5 else 0.2) + m))
                P.append((o + m * prof[-1][1] / 1000)[None]), N.append(m[None])
                return np.concatenate(P), np.concatenate(N)
            k = len(prof)
            f = bandes(k, cotes, True)
            i = np.arange(cotes) + (k - 1) * cotes
            f = np.concatenate([f, np.stack([i, np.roll(i, -1), np.full(cotes, k * cotes)], -1)])
            uv = np.concatenate([np.stack([np.cos(a), np.sin(a)], -1) * r / 1000 for r, _ in prof] + [np.zeros((1, 2))]) + self.BOUTON
            self.ajoute(np.repeat(tri[0], k * cotes + 1), uv / self.patron, f, pose, np.full(k * cotes + 1, len(v) + len(self.parties)))


class Bermuda(Habit):
    def __init__(self, d, sq, fin=True):
        super().__init__(d, sq)
        z = [self.v[b][:, 2].mean() for b in self.bords]
        self.ceinture = self.bords[int(np.argmax(z))]
        self.jambes = [b for i, b in enumerate(self.bords) if i != int(np.argmax(z))]
        for b in self.jambes:
            self.ourler(b, fin=fin)
        self.finir()


# ---- Les images

def police(taille):
    return ImageFont.truetype(POLICE, taille) if POLICE else ImageFont.load_default(taille)


def cigale(N=256):
    """L'écusson des Cigales, dessiné ici : une image de 0 à 1."""
    Z = 4
    im = Image.new("L", (N * Z, N * Z), 0)
    d = ImageDraw.Draw(im)
    c = N * Z / 2
    P = lambda *q: [(c + x * c, c - y * c) for x, y in q]

    def goutte(ax, ay, bx, by, large):
        a, b = np.array([ax, ay]), np.array([bx, by])
        t = np.linspace(0, 1, 40)
        n = np.array([-(b - a)[1], (b - a)[0]]) / np.linalg.norm(b - a)
        l = large * np.sin(np.pi * t ** 0.62)
        g, dr = a + np.outer(t, b - a) + np.outer(l, n), a + np.outer(t, b - a) - np.outer(l, n)
        return [tuple(x) for x in g] + [tuple(x) for x in dr[::-1]]
    ailes = [goutte(s * 0.10, 0.34, s * 0.52, -0.80, 0.17) for s in (1, -1)]
    for a in ailes:
        d.polygon(P(*a), fill=255)
    corps_ = goutte(0, 0.62, 0, -0.62, 0.21)
    d.polygon(P(*goutte(0, 0.70, 0, -0.70, 0.27)), fill=0)
    d.polygon(P(*corps_), fill=255)
    d.ellipse(P((-0.24, 0.74), (0.24, 0.44)), fill=255)
    for s in (1, -1):
        d.ellipse(P((s * 0.24 - 0.085, 0.70), (s * 0.24 + 0.085, 0.53)), fill=255)
    for y in (0.26, 0.10, -0.06, -0.22, -0.36):
        l = 0.21 * np.sin(np.pi * ((0.62 - y) / 1.24) ** 0.62)
        d.line(P((-l, y), (0, y - 0.035), (l, y)), fill=0, width=int(0.028 * c))
    d.line(P((-0.23, 0.43), (0, 0.40), (0.23, 0.43)), fill=0, width=int(0.035 * c))
    for s in (1, -1):
        for a, b in (((0.13, 0.20), (0.50, -0.66)), ((0.16, 0.10), (0.36, -0.60)), ((0.22, 0.02), (0.56, -0.44))):
            d.line(P((s * a[0], a[1]), (s * b[0], b[1])), fill=0, width=int(0.020 * c))
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255


def fada(N=256):
    """L'écusson des Fadas : une bille aux yeux qui tournent, trois cheveux dressés, la langue dehors."""
    Z = 4
    im = Image.new("L", (N * Z, N * Z), 0)
    d = ImageDraw.Draw(im)
    c = N * Z / 2
    P = lambda *q: [(c + x * c, c - y * c) for x, y in q]
    gras = lambda k: int(k * c)

    def trait(q, large, ton):
        d.line(P(*q), fill=ton, width=gras(large), joint="curve")
        for x, y in (q[0], q[-1]):
            d.ellipse(P((x - large / 2, y + large / 2), (x + large / 2, y - large / 2)), fill=ton)
    for x, y, a in ((-0.20, 0.92, -0.10), (0.03, 0.99, 0.0), (0.27, 0.90, 0.10)):
        t = np.linspace(0, 1, 20)
        trait([(a + (x - a) * k + 0.05 * np.sin(7 * k), 0.50 + (y - 0.50) * k) for k in t], 0.085, 255)
    d.ellipse(P((-0.66, 0.66), (0.66, -0.66)), fill=255)
    for g, r in ((-0.27, 0.235), (0.27, 0.205)):
        t = np.linspace(0, 2 * np.pi * 1.75, 90)
        trait([(g + r * k / t[-1] * np.cos(k * np.sign(g)), 0.13 + r * k / t[-1] * np.sin(k * np.sign(g))) for k in t], 0.062, 0)
    t = np.linspace(0, 1, 30)
    trait([(-0.36 + 0.72 * k, -0.27 - 0.13 * np.sin(np.pi * k) - 0.05 * k) for k in t], 0.065, 0)
    d.ellipse(P((0.02, -0.36), (0.30, -0.78)), fill=0)
    d.ellipse(P((0.075, -0.40), (0.245, -0.72)), fill=255)
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255


def texte(mot, large, arc=0.16):
    """Le nom du club, en arc. Rend une image de 0 à 1, `large` points de large."""
    Z = 3
    f = police(int(large * Z * 0.17))
    l = [f.getlength(c) for c in mot]
    espace = 0.012 * large * Z
    total = sum(l) + espace * (len(mot) - 1)
    k = large * Z * 0.94 / total
    f = police(int(large * Z * 0.17 * k))
    l = [f.getlength(c) for c in mot]
    espace *= k
    total = sum(l) + espace * (len(mot) - 1)
    H = int(large * Z * 0.42)
    im = np.zeros((H, large * Z), np.float32)
    R = total / (2 * np.arcsin(min(0.99, arc * 4))) if arc else 1e9
    x = -total / 2
    for c, w in zip(mot, l):
        a = (x + w / 2) / R
        x += w + espace
        if c == " ":
            continue
        m = int(f.size * 1.5)
        g = Image.new("L", (m, m), 0)
        ImageDraw.Draw(g).text((m / 2, m / 2), c, font=f, fill=255, anchor="mm")
        g = np.asarray(g.rotate(-np.degrees(a), Image.BICUBIC), np.float32) / 255
        cx, cy = large * Z / 2 + R * np.sin(a), H * 0.36 + R * (1 - np.cos(a))
        i, j = int(cy - m / 2), int(cx - m / 2)
        a0, b0, a1, b1 = max(0, i), max(0, j), min(H, i + m), min(large * Z, j + m)
        im[a0:a1, b0:b1] = np.maximum(im[a0:a1, b0:b1], g[a0 - i:a1 - i, b0 - j:b1 - j])
    im = Image.fromarray((im * 255).astype(np.uint8)).resize((large, H // Z), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


class Feuille:
    """Le patron d'un habit, à peindre. Tout est en mètres, sur le vêtement au repos."""

    def __init__(self, h, N):
        self.h, self.N, self.m = h, N, h.patron / N
        n = normales(h.v, h.f)
        self.T = T = Toile(h.v[h.src], h.uf, h.uv0, n[h.src], N)
        self.P, self.piece = T.P, h.piece[T.t]
        self.x, self.y = (T.ou % N + 0.5) * self.m, (N - (T.ou // N + 0.5)) * self.m
        self.H, self.clair = np.zeros(len(self.P)), np.ones(len(self.P))

    def champ(self, par_point):
        """Une valeur par point de la simulation, lue partout."""
        return self.T.donner(np.asarray(par_point, float)[self.h.src])

    def coutures(self, rayon=0.014):
        """La distance à la couture la plus proche, le long du tissu, jusqu'à `rayon`."""
        h, out = self.h, np.full(len(self.P), rayon)
        for q, ferme in coutures(h.f, h.uf, h.v):
            i = np.flatnonzero(self.champ(np.minimum(loin(h.v, q, ferme), 0.08)) < rayon + 0.022)
            P, N = self.P[i], self.T.n[i]
            d = np.full(len(i), 9.0)
            for a, b in zip(q if ferme else q[:-1], np.roll(q, -1, 0) if ferme else q[1:]):
                pres = np.flatnonzero(((P - (a + b) / 2) ** 2).sum(1) < (0.5 * np.linalg.norm(b - a) + rayon + 0.012) ** 2)
                x, n = P[pres], N[pres]
                t = np.clip((x - a) @ (b - a) / max((b - a) @ (b - a), 1e-12), 0, 1)
                e = x - a - t[:, None] * (b - a)
                e2 = (e * e).sum(1) - (e * n).sum(1) ** 2  # sans compter l'écart hors du tissu
                d[pres] = np.minimum(d[pres], np.sqrt(np.maximum(e2, 0)))
            out[i] = np.minimum(out[i], d)
        return out

    def piqure(self, d, le_long, creux=0.00022, pas=0.0034):
        """Une ligne de points de couture, là où `d` vaut 0. `le_long` : l'abscisse qui rythme les points."""
        k = np.exp(-((d / 0.0009) ** 2))
        self.H += k * creux * (np.where(np.sin(le_long * 2 * np.pi / pas) > -0.35, 0.75, -1.1))
        self.clair *= 1 - 0.13 * k

    def fente(self, d, creux=0.0005, large=0.0009, sombre=0.4):
        k = np.exp(-((d / large) ** 2))
        self.H -= k * creux
        self.clair *= 1 - sombre * k

    def poser(self, im, piece, centre, taille):
        """Une image (de 0 à 1) posée droite sur la pièce, à l'endroit `centre` du vêtement. `taille` : sa largeur, en mètres."""
        i = np.flatnonzero(self.piece == piece)
        c = i[np.argmin(((self.P[i] - centre) ** 2 * [1, 0.05, 1]).sum(1))]
        h, w = im.shape
        u = (self.x[i] - self.x[c]) / taille + 0.5
        v = 0.5 * h / w - (self.y[i] - self.y[c]) / taille
        a, b = u * w - 0.5, v * w - 0.5
        ok = (a >= 0) & (b >= 0) & (a < w - 1) & (b < h - 1)
        out = np.zeros(len(self.P), np.float32)
        a, b = a[ok], b[ok]
        p, q = a.astype(int), b.astype(int)
        s, t = a - p, b - q
        out[i[ok]] = (im[q, p] * (1 - s) + im[q, p + 1] * s) * (1 - t) + (im[q + 1, p] * (1 - s) + im[q + 1, p + 1] * s) * t
        return out


def relief_plat(H, m, force=1.0):
    """La carte de relief d'une hauteur (mètres) dessinée à plat, `m` mètres par point."""
    dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 / m * force
    dy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 / m * force
    n = np.stack([-dx, -dy, np.ones_like(H)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


CREME, OR = np.array([0.93, 0.905, 0.835]), np.array([0.90, 0.66, 0.20])


def peindre_polo(h, N, dossier, equipes):
    F = Feuille(h, N)
    P, piece = F.P, F.piece
    cou, v = h.cou, h.v
    d = F.coutures()
    froisse = bruit(P, 28, 3, 3)
    # Les coutures d'assemblage froncent un peu
    F.H += 0.00035 * froisse * np.exp(-((d / 0.011) ** 2)) + 0.00012 * bruit(P, 70, 5, 2)
    F.fente(d, 0.0005, 0.0012, 0.30)
    F.piqure(d - 0.0052, F.x + F.y, 0.00012)
    bas = F.champ(loin(v, v[h.bas]))
    F.piqure(bas - 0.021, F.x + F.y), F.piqure(bas - 0.024, F.x + F.y + 0.0017)
    F.H += 0.00035 * lisse(0.0225, 0.0205, bas)
    manche = F.champ(np.minimum(*(loin(v, v[b]) for b in h.manches)))
    cotes = lisse(0.026, 0.0245, manche) * np.isin(piece, (2, 3))
    F.H += cotes * 0.00032 * np.sin(F.x * 2 * np.pi / 0.0037)
    F.clair *= 1 - 0.10 * cotes * (np.sin(F.x * 2 * np.pi / 0.0037) < -0.2)
    F.fente((manche - 0.0262) * np.isin(piece, (2, 3)) + 1.0 * ~np.isin(piece, (2, 3)), 0.0005, 0.001, 0.32)
    liseres = np.zeros(len(P))
    for a in (0.0085, 0.0145):
        liseres = np.maximum(liseres, np.exp(-(((manche - a) / 0.0016) ** 6)) * np.isin(piece, (2, 3)))
    # La patte de boutonnage, de chaque côté du V puis en dessous
    z0, z1, demi = cou[2] + ENCOCHE[1], cou[2] + ENCOCHE[0], ENCOCHE[2]
    x, z = P[:, 0], P[:, 2]
    ouvert = np.clip((z - z0) / (z1 - z0), 0, 1.4)
    bande = 0.0155 + 0.0085 * np.clip(ouvert, 0, 1) - (np.abs(x) - demi * ouvert)
    dedans = np.minimum(bande, z - (z0 - 0.068))
    devant = piece == 0
    dd = np.where(devant, dedans, -1.0)
    F.H += 0.0006 * lisse(-0.0006, 0.0006, dd)
    F.clair *= 1 - 0.35 * np.exp(-(((dd + 0.0006) / 0.0010) ** 2))
    F.piqure(dd - 0.0024, F.x + F.y)
    F.piqure(np.where(devant & (np.abs(x) < 0.0155), z - (z0 - 0.058), 1.0), F.x)
    # Les imprimés : l'écusson sur le coeur, le club dans le dos
    T = F.T
    imprime = {}
    for nom, (mot, ecusson) in equipes.items():
        dos = F.poser(texte(mot, 640), 1, np.array([0.0, 0.10, cou[2] - 0.165]), 0.275)
        dos = np.maximum(dos, F.poser(ecusson(256), 1, np.array([0.0, 0.10, cou[2] - 0.232]), 0.060))
        imprime[nom] = np.maximum(dos, F.poser(ecusson(256), 0, np.array([0.083, -0.12, cou[2] - 0.150]), 0.052))
    # Le col et les boutons : une petite feuille à part, en bas
    m = F.m
    X, Y = np.meshgrid((np.arange(N) + 0.5) * m, (N - np.arange(N) - 0.5) * m)
    u, w = X - h.COL[0], Y - h.COL[1]
    L = h.tour_de_cou
    ici = (u > -0.012) & (u < L + 0.012) & (w > -0.012) & (w < 0.125)
    H = np.zeros((N, N), np.float32)
    cl = np.ones((N, N), np.float32)
    li = np.zeros((N, N), np.float32)
    H += ici * 0.00026 * np.sin(u * 2 * np.pi / 0.0037) * (w > 0.026)
    bord = np.minimum(np.minimum(u, L - u) * 0.95, 0.074 - w)
    tombe = ici & (w > 0.029) & (w < 0.0765)
    for a in (0.0075, 0.0125):
        li = np.maximum(li, np.exp(-(((bord - a) / 0.0015) ** 6)) * tombe)
    cl *= 1 - 0.3 * np.exp(-(((w - 0.0015) / 0.0012) ** 2)) * ici
    r = np.hypot(X - h.BOUTON[0], Y - h.BOUTON[1])
    bouton = r < 0.014
    trous = np.zeros((N, N), np.float32)
    for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        trous = np.maximum(trous, np.exp(-((np.hypot(X - h.BOUTON[0] - a * 0.0011, Y - h.BOUTON[1] - b * 0.0011) / 0.0007) ** 4)))
    libre = ~T.masque & (Y < 0.36)
    masque = T.masque | libre
    pleine = lambda q, a: np.where(libre if q.ndim == 2 else libre[..., None], a, q)
    relief = T.image(T.relief(F.H))
    relief = remplir(np.where(libre[..., None], relief_plat(H, m), relief), masque)
    ecrire(dossier + "/polo_relief.png", relief * 0.5 + 0.5)
    clair = remplir(pleine(T.image(F.clair * (1 + 0.012 * froisse)), cl), masque)
    blanc = remplir(pleine(T.image(np.maximum(liseres, 0)), li), masque)
    for nom, dos in imprime.items():
        rouge = remplir(pleine(T.image(dos), np.zeros_like(cl)), masque)
        c = np.repeat(clair[..., None], 3, -1)
        a = np.zeros((N, N), np.float32)
        for k, ton in ((blanc, CREME), (rouge, CREME)):
            c = c * (1 - k[..., None]) + ton * clair[..., None] * k[..., None]
            a = np.maximum(a, k)
        b = bouton[..., None]
        c = np.where(b, np.array([0.90, 0.88, 0.82]) * (1 - 0.7 * trous[..., None]) * (1 - 0.22 * np.exp(-(((r - 0.0040) / 0.0006) ** 2)))[..., None], c)
        a = np.where(bouton, 1, a)
        Image.fromarray((np.clip(np.dstack([c, 0.5 + 0.5 * a]), 0, 1) * 255 + 0.5).astype(np.uint8)).save(f"{dossier}/polo_couleur_{nom}.png")


# ---- Les tissus imprimés : leur couleur en chaque point du patron, à plat (en mètres)

def teinte(c):
    return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def carreaux(x, y, pas=0.058):
    """De grands carreaux tissés : une bande brune et deux filets, en long comme en travers."""
    def bandes(u):
        u = np.abs((u / pas) % 1 - 0.5)
        bord = 0.0009 / pas
        return lisse(0.19 + bord, 0.19 - bord, u), lisse(0.030, 0.030 - bord, np.abs(u - 0.30)), lisse(0.022, 0.022 - bord, np.abs(u - 0.5))
    c = np.broadcast_to(teinte("#c8b48a"), x.shape + (3,)).copy()
    for u in (x, y):  # la bande se croise avec elle-même : deux fois plus foncée là où les fils se rencontrent
        for m, couleur, force in zip(bandes(u), ("#6d5238", "#efe6cf", "#8f4436"), (0.50, 0.55, 0.55)):
            c = c * (1 - force * m[:, None]) + teinte(couleur) * force * m[:, None]
    return c


def fleurs(x, y, points=1400):
    """Un semis de marguerites et de feuilles sur fond marine."""
    rng, Z = np.random.default_rng(5), 3
    a, b = np.array([x.min(), y.min()]) - 0.02, np.array([x.max(), y.max()]) + 0.02
    m = points * Z / (b - a).max()
    toile = Image.new("RGB", tuple(int(k) for k in (b - a) * m), "#25304f")
    d = ImageDraw.Draw(toile)

    def petale(cx, cy, ang, loin, long, large, couleur):
        t = np.linspace(0, 2 * np.pi, 20)
        u, v = loin + long * np.cos(t), large * np.sin(t) * (1 + 0.35 * np.cos(t))
        d.polygon([((cx + p * np.cos(ang) - q * np.sin(ang)) * m, (cy + p * np.sin(ang) + q * np.cos(ang)) * m) for p, q in zip(u, v)], fill=couleur)
    places = []
    for _ in range(9000):
        p, r = rng.random(2) * (b - a), rng.choice([0.0165, 0.0115, 0.0060], p=[0.35, 0.35, 0.30])
        if all(np.hypot(*(p - q)) > (r + s) * 1.12 for q, s in places):
            places.append((p, r))
    for (cx, cy), r in places:
        ang = rng.uniform(0, 6.3)
        if r < 0.008:  # une feuille
            petale(cx, cy, ang, 0, r, r * 0.42, "#5db58d")
            continue
        n, couleur = (8, "#efe6cf") if r > 0.014 else (5, rng.choice(["#9a86c0", "#e9c93a"]))
        for i in range(n):
            petale(cx, cy, ang + 2 * np.pi * i / n, r * 0.62, r * 0.40, r * (0.24 if n == 8 else 0.36), couleur)
        k = r * 0.30
        d.ellipse([(cx - k) * m, (cy - k) * m, (cx + k) * m, (cy + k) * m], fill="#e9c93a" if couleur != "#e9c93a" else "#8f4436")
    toile = np.asarray(toile.resize([k // Z for k in toile.size], Image.BOX), np.float32) / 255
    i, j = ((np.stack([y - a[1], x - a[0]]) * m / Z).astype(int))
    return toile[np.clip(i, 0, toile.shape[0] - 1), np.clip(j, 0, toile.shape[1] - 1)]


IMPRIMES = {"carreaux": carreaux, "fleurs": fleurs}


def peindre_bermuda(h, N, dossier, imprime=None):
    """`imprime` : un tissu à motifs. Il garde ses couleurs ; l'uni, lui, est blanc et le jeu le teint."""
    F = Feuille(h, N)
    P, v, J = F.P, h.v, h.sq.J
    x, y, z = P.T
    g = np.sign(x)
    d = F.coutures()
    froisse, fibre = bruit(P, 30, 6, 4), bruit(P, 9, 7, 3)
    plis = 1 - np.abs(bruit(P, 38, 8, 2)) * 2.2
    F.H += 0.00050 * froisse + 0.00035 * np.clip(plis, 0, 1) ** 2 + 0.00035 * bruit(P, 80, 9, 2) * np.exp(-((d / 0.012) ** 2))
    F.fente(d, 0.0006, 0.0012, 0.38)
    F.piqure(d - 0.0062, F.x + F.y)
    bas = F.champ(np.minimum(*(loin(v, v[b]) for b in h.jambes)))
    F.H += 0.0005 * lisse(0.0285, 0.0268, bas)
    F.piqure(bas - 0.0262, F.x + F.y)
    F.clair *= 1 - 0.22 * np.exp(-(((bas - 0.0285) / 0.0012) ** 2))
    F.clair *= 1 + 0.10 * np.exp(-((bas / 0.0025) ** 2))  # l'usure du bord
    # La couture du côté, et la poche en biais
    zc = v[h.ceinture][:, 2].mean()
    cote = np.abs(x) > np.abs(J["thigh_r"][0]) + 0.03
    axe = J["thigh_r"][1] + 0.008
    s = np.where(cote, y - axe, 1.0)
    F.fente(s, 0.0006, 0.0011, 0.36)
    F.piqure(s - 0.006, z)
    a, b = np.array([axe - 0.078, zc - 0.030]), np.array([axe - 0.004, zc - 0.185])
    q = np.stack([y, z], -1)
    t = (q - a) @ (b - a) / ((b - a) @ (b - a))
    n = np.array([(b - a)[1], -(b - a)[0]]) / np.linalg.norm(b - a)
    e = np.where((np.abs(x) > 0.07) & (t > 0) & (t < 1) & (y < axe + 0.01), (q - a) @ n, 1.0)
    F.fente(e, 0.0013, 0.0015, 0.55)
    F.H += np.where(np.abs(e) < 0.03, 0.0008 * lisse(0.0, -0.0015, e) * lisse(-0.02, -0.004, e), 0)
    F.piqure(e + 0.0068, z)
    # La braguette et la ceinture
    k = (y < 0) & (np.abs(x) < 0.06)
    j = np.where(k & (z > zc - 0.17), np.abs(x - 0.032 * np.sqrt(np.clip((z - (zc - 0.17)) / 0.05, 0, 1))), 1.0)
    F.piqure(j, z)
    F.fente(np.where(z > zc - 0.06, z - (zc - 0.036), 1.0), 0.0006, 0.0011, 0.3)
    usure = np.clip(0.5 * froisse + 0.6 * plis - 0.2, 0, 1)
    c = np.array([1.0, 1.0, 1.0]) * (F.clair * (1 + 0.035 * froisse + 0.05 * fibre + 0.05 * usure))[:, None]
    T = F.T
    if imprime:
        c = c * IMPRIMES[imprime](F.x, F.y)
    Image.fromarray((np.clip(T.pleine(c * 0.93), 0, 1) * 255 + 0.5).astype(np.uint8)).save(dossier + "/bermuda_couleur.png")
    if imprime:
        return
    ecrire(dossier + "/bermuda_relief.png", T.pleine(T.relief(F.H)) * 0.5 + 0.5)


def trames(dossier, N=128):
    """Deux carreaux qui se répètent : la maille piquée du polo, la serge du bermuda."""
    y, x = np.mgrid[0:N, 0:N] / N * 2 * np.pi
    k = 8
    h = np.cos(x * k) * np.cos(y * k) + 0.45 * np.cos(2 * x * k) + 0.25 * bruit_blanc(N, 3, 1.0)
    ecrire(dossier + "/maille.png", relief_plat(h, 1.0, 0.55) * 0.5 + 0.5)
    h = np.sin((x + y) * 16) * (0.8 + 0.2 * np.sin(x * 32)) + 0.35 * bruit_blanc(N, 4, 1.0)
    ecrire(dossier + "/serge.png", relief_plat(h, 1.0, 0.45) * 0.5 + 0.5)


if __name__ == "__main__":
    habits, dossier = sys.argv[1:3]
    quoi = sys.argv[3].split(",") if len(sys.argv) > 3 else ("polo", "bermuda", "trames")
    N = int(os.environ.get("HABITS_N", 2048))
    sq = Squelette()
    if "polo" in quoi:
        h = Polo(np.load(habits + "/polo.npz"), sq)
        print("polo : %d points, %d triangles" % (len(h.pres), len(h.faces)))
        peindre_polo(h, N, dossier, {"cigales": ("LES CIGALES", cigale), "fadas": ("LES FADAS", fada)})
    for x in quoi:  # couture.py habits dossier_de_la_personne imprime:carreaux
        if x.startswith("imprime:"):
            peindre_bermuda(Bermuda(np.load(habits + "/bermuda.npz"), sq), N, dossier, x[8:])
    if "bermuda" in quoi:
        h = Bermuda(np.load(habits + "/bermuda.npz"), sq)
        print("bermuda : %d points, %d triangles" % (len(h.pres), len(h.faces)))
        peindre_bermuda(h, N, dossier)
    if "trames" in quoi:
        trames(dossier)

"""Sculpte la peau : rides, poches, plis du cou, veines des mains. Des reliefs calculés le long de courbes posées sur le
corps. peau.py les demande en chaque point de sa texture."""
import numpy as np
import perso
import corps
from squelette import unit


def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bruit(q, f, graine=0, octaves=3):
    """Un bruit doux dans l'espace, sans dépendance : des sinus croisés, assez irréguliers pour de la peau."""
    r = np.random.default_rng(graine)
    out, amp, tot = 0, 1.0, 0
    for _ in range(octaves):
        s = 0
        for _ in range(5):
            d = unit(r.normal(size=3))
            s = s + np.sin((q @ d) * f * r.uniform(0.7, 1.4) + r.uniform(0, 6.3) + 1.7 * np.sin((q @ unit(r.normal(size=3))) * f * 0.6 + r.uniform(0, 6.3)))
        out, tot, amp, f = out + amp * s / 2.6, tot + amp, amp * 0.5, f * 2.1
    return out / tot


class Reperes:
    """Les points du visage, trouvés grâce aux réglages de MakeHuman qui les déplacent."""

    def __init__(self, v):
        self.v = v
        b = v[:perso.BODY]

        def fort(nom, cond=None, k=6):
            d = np.linalg.norm(perso.reglage(nom)[:perso.BODY], axis=1)
            if cond is not None:
                d = d * cond
            return b[np.argsort(-d)[:k]].mean(0)
        g = b[:, 0] > 0
        self.oeil = {"l": v[14598:14670].mean(0), "r": v[14670:14742].mean(0)}
        self.dehors = {s: fort(f"eyes/{s}-eye-corner1-up") for s in "lr"}
        self.dedans = {s: fort(f"eyes/{s}-eye-corner2-up") for s in "lr"}
        for s in "lr":  # le plus loin du nez est dehors
            if abs(self.dehors[s][0]) < abs(self.dedans[s][0]):
                self.dehors[s], self.dedans[s] = self.dedans[s], self.dehors[s]
        self.bouche = {"l": fort("mouth/mouth-angles-up", g), "r": fort("mouth/mouth-angles-up", ~g)}
        self.aile = {"l": fort("nose/nose-flaring-incr", g), "r": fort("nose/nose-flaring-incr", ~g)}
        self.nez = b[np.argmin(np.where(np.abs(b[:, 0]) < 0.02, b[:, 1], 9))]
        self.menton = fort("chin/chin-prominent-incr")
        self.sourcil = {"l": fort("eyebrows/eyebrows-trans-up", g, 20), "r": fort("eyebrows/eyebrows-trans-up", ~g, 20)}
        self.haut = b[:, 2].max()
        # L'arcade : le point le plus en avant au-dessus de l'oeil
        e = self.oeil["l"]
        m = (np.abs(b[:, 0] - e[0]) < 0.008) & (b[:, 2] > e[2] + 0.012) & (b[:, 2] < e[2] + 0.04) & (b[:, 1] < e[1])
        self.arcade = b[m][np.argsort(b[m][:, 1])[:4], 2].mean()

    def dire(self):
        for n in ("oeil", "dehors", "dedans", "bouche", "aile", "sourcil"):
            print(n, {s: np.round(p, 4).tolist() for s, p in getattr(self, n).items()})
        print("nez", np.round(self.nez, 4), "menton", np.round(self.menton, 4), "haut", round(self.haut, 4))


def courbe(pts, n=60):
    """Une courbe souple par quelques points (Catmull-Rom)."""
    p = np.asarray(pts, float)
    p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    m = len(p) - 3
    for i in range(m):
        t = np.linspace(0, 1, n // m + 1, endpoint=i == m - 1)[:, None]
        a, b, c, d = p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out)


class Sculpture:
    """`P`, `N` : les points à creuser et leurs normales. `guide` : combien d'entre eux servent à poser les courbes."""

    def __init__(self, P, N, guide=140000):
        self.P, self.N = P, N
        k = np.random.default_rng(1).permutation(len(P))[:guide]
        self.q, self.n = P[k].astype(float), N[k].astype(float)
        self.h = np.zeros(len(P))

    def poser(self, pts, vers):
        """Pose une courbe donnée en face (x, z) ou de côté (y, z) sur la peau, vue depuis `vers`."""
        pts = np.asarray(pts, float)
        vers = unit(vers)
        a = unit(np.cross([0, 0, 1.0], vers))
        ok = np.flatnonzero(self.n @ vers > 0.05)
        plan = np.c_[self.q[ok] @ a, self.q[ok][:, 2]]
        prof = self.q[ok] @ vers
        out = []
        for p in pts:
            d = (plan[:, 0] - p[0]) ** 2 + (plan[:, 1] - p[1]) ** 2
            k = np.argsort(d)[:12]
            k = k[prof[k] > prof[k].max() - 0.006]
            out.append(self.q[ok[k]].mean(0))
        return np.array(out)

    def loin(self, ligne, rayon):
        """Pour chaque point près de la ligne : sa distance, sa place le long d'elle, et de quel côté il est."""
        lo, hi = ligne.min(0) - rayon, ligne.max(0) + rayon
        P = self.P
        k = np.flatnonzero((P[:, 2] > lo[2]) & (P[:, 2] < hi[2]) & (P[:, 0] > lo[0]) & (P[:, 0] < hi[0]) & (P[:, 1] > lo[1]) & (P[:, 1] < hi[1]))
        q, nn = P[k], self.N[k]
        A, B = ligne[:-1], ligne[1:]
        ab = B - A
        best, where, side = np.full(len(k), 9.0), np.zeros(len(k)), np.zeros(len(k))
        for i in range(len(A)):
            m = np.flatnonzero(((q - (A[i] + B[i]) / 2) ** 2).sum(1) < (rayon + np.linalg.norm(ab[i])) ** 2)
            r = q[m] - A[i]
            x = np.clip(r @ ab[i] / max(ab[i] @ ab[i], 1e-12), 0, 1)
            r = r - np.outer(x, ab[i])
            d = np.linalg.norm(r, axis=1)
            u = d < best[m]
            mu = m[u]
            best[mu], where[mu] = d[u], (i + x[u]) / len(A)
            side[mu] = np.einsum("ij,ij->i", np.cross(ab[i][None], r[u]), nn[mu])
        on = best < rayon
        return k[on], best[on], where[on], np.sign(side[on])

    def ride(self, ligne, creux, large, bord=0.35, effile=(0.25, 0.25), cote=0):
        """Un sillon : `creux` et `large` en mm, avec un petit bourrelet de chaque côté."""
        w = large / 1000
        k, d, t, s = self.loin(ligne, w * 4.5)
        a = lisse(0, effile[0], t) * lisse(0, effile[1], 1 - t) if effile else 1
        b = bord * (1 + cote * s)
        self.h[k] += creux / 1000 * a * (-np.exp(-(d / w) ** 2) + b * np.exp(-((d - 2.1 * w) / (1.2 * w)) ** 2))

    def bosse(self, centre, rayons, haut, axes=None):
        """Un renflement doux, en mm."""
        r = max(rayons) * 2.6
        k = np.flatnonzero((np.abs(self.P - centre) < r).all(1))
        r = self.P[k] - centre
        if axes is not None:
            r = r @ np.asarray(axes).T
        self.h[k] += haut / 1000 * np.exp(-((r / np.asarray(rayons)) ** 2).sum(1))

    def veine(self, ligne, haut, large):
        w = large / 1000
        k, d, t, _ = self.loin(ligne, w * 3)
        self.h[k] += haut / 1000 * np.exp(-(d / w) ** 2) * lisse(0, 0.12, t) * lisse(0, 0.12, 1 - t)


def visage(S, r, force=1.0, graine=4):
    """Les rides et les plis du visage. `force` : 1 pour un homme de soixante ans qui a passé sa vie dehors."""
    avant = S.h.copy()
    ride = lambda ligne, creux, large, *k, **q: S.ride(ligne, creux * force, large * 1.45, *k, **q)
    bosse = lambda centre, rayons, haut: S.bosse(centre, rayons, haut * force)
    rng = np.random.default_rng(graine)
    FACE = np.array([0, -1.0, 0])
    z_sourcil = r.arcade
    demi = abs(r.dehors["l"][0] - r.dehors["r"][0]) / 2  # du nez au coin de l'oeil

    def face(pts):
        return courbe(S.poser([(x, z) for x, z in pts], FACE))
    # Front : des rides qui ondulent, plus marquées au milieu
    for i, (dz, creux) in enumerate(((0.017, 0.75), (0.027, 0.95), (0.0375, 0.8), (0.048, 0.5))):
        w = demi * (0.98 - 0.08 * i)
        pts = [(x * w, z_sourcil + dz + 0.0035 * np.cos(x * 5.4 + i) - 0.004 * x * x + rng.normal(0, 0.0007)) for x in np.linspace(-1, 1, 9)]
        ride(face(pts), creux, 1.15, 0.5, (0.18, 0.18))
        if i in (0, 2):
            a = rng.uniform(-0.4, 0.2)
            ride(face([((a + x) * w, z_sourcil + dz + 0.0052 + 0.001 * np.sin(x * 9)) for x in np.linspace(0, 0.55, 5)]), 0.35, 0.8, 0.4)
    # Entre les sourcils
    for s in "lr":
        o = 1 if s == "l" else -1
        x0 = o * (0.0068 if s == "l" else 0.0078)
        ride(face([(x0 * 0.8, z_sourcil - 0.017), (x0, z_sourcil - 0.006), (x0 * 1.1, z_sourcil + 0.006), (x0 * 0.9, z_sourcil + 0.013)]), 1.0, 1.0, 0.5)
        # La poche sous l'oeil et le sillon qui la borde
        e, de, da = r.oeil[s], r.dehors[s], r.dedans[s]
        ride(face([(da[0] * 1.02, da[2] - 0.0045), (e[0] * 0.9, e[2] - 0.0215), (e[0] * 1.12, e[2] - 0.0232), (de[0] * 0.99, e[2] - 0.0165)]), 1.35, 1.9, 0.55, (0.12, 0.3))
        ride(face([(da[0] * 1.1, da[2] - 0.0052), (e[0] * 0.95, e[2] - 0.0142), (e[0] * 1.15, e[2] - 0.0142), (de[0] * 0.95, e[2] - 0.0088)]), 0.55, 0.85, 0.45)
        ride(face([(e[0] * 0.92, e[2] - 0.0178), (e[0] * 1.1, e[2] - 0.0186), (de[0] * 0.97, e[2] - 0.0125)]), 0.35, 0.7, 0.4)
        poche = S.poser([(e[0] * 1.02, e[2] - 0.0165)], FACE)[0]
        bosse(poche, (0.013, 0.012, 0.0048), 1.5)
        # La paupière du haut qui tombe
        ride(face([(da[0] * 1.15, e[2] + 0.0082), (e[0], e[2] + 0.0128), (de[0] * 0.96, e[2] + 0.0082), (de[0] * 1.05, e[2] + 0.0015)]), 0.8, 1.0, 0.5, (0.15, 0.2))
        # La patte-d'oie, vue de trois quarts
        cote = unit([o * 0.72, -0.7, 0])
        axe = unit(np.cross([0, 0, 1.0], cote))
        p0 = de @ axe
        for a, long, creux in ((38, 0.019, 0.75), (20, 0.024, 0.95), (3, 0.027, 1.0), (-14, 0.025, 0.95), (-32, 0.021, 0.7), (11, 0.018, 0.4), (-23, 0.017, 0.4)):
            a = np.radians(a + rng.normal(0, 2))
            loin_ = np.sign((de + np.array([o * 0.01, 0.01, 0])) @ axe - p0)
            pts = [(p0 + loin_ * (0.0035 + t * long) * np.cos(a), de[2] - 0.0005 + (0.0035 + t * long) * np.sin(a) - 0.0045 * t * t) for t in np.linspace(0, 1, 5)]
            ride(courbe(S.poser(pts, cote)), creux, 0.95, 0.5, (0.12, 0.45))
        # Du nez au coin des lèvres
        A, B = r.aile[s], r.bouche[s]
        ride(face([(A[0] * 1.24, A[2] + 0.0035), (A[0] * 1.34, A[2] - 0.004), ((A[0] + B[0]) / 2 * 1.3, (A[2] + B[2]) / 2), (B[0] * 1.24, B[2] + 0.003), (B[0] * 1.2, B[2] - 0.011)]), 2.3, 2.3, 0.6, (0.08, 0.3), cote=-0.5 * o)
        # Les plis du sourire, puis ceux qui descendent de la bouche
        ride(face([(B[0] * 1.5, A[2] - 0.006), (B[0] * 1.62, (A[2] + B[2]) / 2), (B[0] * 1.55, B[2] - 0.006), (B[0] * 1.4, B[2] - 0.018)]), 1.2, 2.0, 0.55, (0.3, 0.3))
        ride(face([(B[0] * 1.84, A[2] - 0.012), (B[0] * 1.9, B[2] + 0.001), (B[0] * 1.78, B[2] - 0.013)]), 0.75, 1.6, 0.5, (0.3, 0.3))
        ride(face([(B[0] * 1.03, B[2] - 0.003), (B[0] * 1.1, B[2] - 0.013), (B[0] * 1.04, B[2] - 0.026)]), 1.5, 1.7, 0.55, (0.15, 0.35))
        # La joue et la bajoue, lourdes
        bosse(S.poser([(B[0] * 1.62, A[2] + 0.004)], FACE)[0], (0.022, 0.02, 0.018), 1.7)
        bosse(S.poser([(B[0] * 1.55, B[2] - 0.026)], FACE)[0], (0.016, 0.02, 0.016), 2.2)
    # Sous la lèvre, le menton
    m = r.menton
    ride(face([(-0.016, m[2] + 0.0165), (-0.007, m[2] + 0.0195), (0.007, m[2] + 0.0195), (0.016, m[2] + 0.0165)]), 1.2, 2.2, 0.5)
    for i in range(9):  # la peau d'orange du menton
        bosse(S.poser([(rng.uniform(-0.014, 0.014), m[2] + rng.uniform(-0.007, 0.01))], FACE)[0], (0.003, 0.004, 0.003), rng.uniform(-0.5, 0.35))
    # Le haut du nez
    ride(face([(-0.0085, z_sourcil - 0.0175), (0, z_sourcil - 0.0155), (0.0085, z_sourcil - 0.018)]), 0.7, 0.9, 0.45)
    ride(face([(-0.0065, z_sourcil - 0.0215), (0, z_sourcil - 0.0205), (0.0065, z_sourcil - 0.022)]), 0.35, 0.7, 0.4)
    # L'aile du nez garde sa forme : le pli s'arrête à côté
    for s in "lr":
        k = np.exp(-((np.linalg.norm(S.P - r.aile[s], axis=1) / 0.0085) ** 2))
        S.h -= (S.h - avant) * 0.9 * k


def cou(S, j, r, force=1.0, graine=9):
    """Les plis du cou, sous la mâchoire, et la nuque quadrillée de ceux qui jouent au soleil."""
    rng = np.random.default_rng(graine)
    axe_y = j["neck_01"][0][1] + 0.015
    bas = r.menton[2] - 0.034
    for dz, creux in ((-0.004, 0.75), (-0.022, 0.95), (-0.041, 0.7)):
        pts = []
        for a in np.linspace(-1.15, 1.15, 11):
            d = np.array([np.sin(a), -np.cos(a), 0])
            pts.append(rayon(S, np.array([0, axe_y, bas + dz + 0.012 * a * a + rng.normal(0, 0.001)]), d))
        S.ride(courbe(np.array(pts)), creux * force, 2.2, 0.45, (0.3, 0.3))
    for a0 in (-0.26, 0.22):  # les deux cordes sous le menton
        pts = [rayon(S, np.array([0, axe_y, bas - 0.045 + t * 0.055]), np.array([np.sin(a0 * (1.15 - 0.4 * t)), -np.cos(a0), 0])) for t in np.linspace(0, 1, 5)]
        S.veine(courbe(np.array(pts)), 1.3 * force, 5.0)
    for sens in (1, -1):  # la nuque : deux familles de plis qui se croisent en losanges
        for k in range(6):
            z0 = bas - 0.012 + k * 0.0175
            pts = []
            for a in np.linspace(-0.85, 0.85, 9):
                d = np.array([np.sin(a), np.cos(a), 0])
                pts.append(rayon(S, np.array([0, axe_y, z0 + sens * a * 0.021 + rng.normal(0, 0.0014)]), d))
            S.ride(courbe(np.array(pts)), 0.5 * force, 1.4, 0.35, (0.3, 0.3))


def rayon(S, o, d):
    """Le point de la peau dans la direction `d`, à la hauteur de `o`."""
    r = S.q - o
    k = np.flatnonzero((np.abs(r[:, 2]) < 0.006) & (r @ d > 0))
    c = np.linalg.norm(r[k] - np.outer(r[k] @ d, d), axis=1)
    k = k[np.argsort(c)[:10]]
    return S.q[k].mean(0)


def mains(S, sq, force=1.0, cotes="r", graine=5):
    """Les articulations, les tendons et les veines d'une main qui a travaillé."""
    J = sq.J
    for s in cotes:
        rng = np.random.default_rng(graine + (s == "l"))
        l, p = sq.main[s]
        dos, large = -p, np.cross(p, l)
        for d in ("index", "middle", "ring", "pinky", "thumb"):
            b = [J[f"{d}_0{k}_{s}"] for k in (1, 2, 3)] + [sq.bout[f"{d}_03_{s}"]]
            for k in (1, 2):
                if d == "thumb" and k == 1:
                    continue
                axe = unit(b[k + 1] - b[k - 1])
                haut = unit(dos - axe * (dos @ axe)) if d != "thumb" else unit(np.cross(axe, unit(np.cross(dos, axe))) * -1)
                trav = np.cross(axe, haut)
                r = 0.0078 if d != "pinky" else 0.0066
                for t, creux in ((-0.0042, 0.5), (-0.0015, 0.85), (0.0013, 0.8), (0.004, 0.45)):
                    pts = [plus_loin(S, b[k] + axe * (t + 0.0006 * np.sin(x * 4 + t * 900)) + trav * x * r, haut) for x in np.linspace(-0.85, 0.85, 7)]
                    S.ride(courbe(np.array(pts)), creux * (0.4 + 0.6 * force), 0.72, 0.5, (0.2, 0.2))
                S.bosse(b[k] + haut * 0.008, (0.0062, 0.0062, 0.0062), 0.7)
            if d != "thumb":  # le tendon, du poignet à la première articulation
                a, c = J["hand_" + s] + large * (b[0] - J["hand_" + s]) @ large * 0.35, b[0]
                pts = [plus_loin(S, a * (1 - t) + c * t, dos) for t in np.linspace(0.3, 0.98, 6)]
                S.veine(courbe(np.array(pts)), 1.0 * force, 2.6)
                S.bosse(plus_loin(S, c, dos), (0.0085, 0.0085, 0.0085), 1.4)
        h, i1, p1 = J["hand_" + s], J["index_01_" + s], J["pinky_01_" + s]
        def dessus(u, t):  # u de l'index (0) à l'auriculaire (1), t du poignet (0) aux doigts (1)
            return plus_loin(S, h * (1 - t) + (i1 * (1 - u) + p1 * u) * t + large * 0.0 + l * 0.0, dos)
        for ligne in ([(0.9, 0.12), (0.72, 0.38), (0.78, 0.62), (0.62, 0.92)], [(0.72, 0.38), (0.45, 0.55), (0.3, 0.9)], [(0.78, 0.62), (0.9, 0.95)], [(0.2, 0.1), (0.28, 0.4), (0.45, 0.55)]):
            pts = [dessus(u + rng.normal(0, 0.02), t) for u, t in ligne]
            S.veine(courbe(np.array(pts)), 0.95 * force, 1.7)
        # L'avant-bras : deux veines qui montent
        A, B = J["hand_" + s], J["lowerarm_" + s]
        axe = unit(B - A)
        for a0, a1, amp in ((0.9, 0.2, 1.1), (-0.4, 0.5, 0.9), (0.35, 0.75, 0.7)):
            e1 = unit(dos - axe * (dos @ axe))
            e2 = np.cross(axe, e1)
            pts = []
            for t in np.linspace(0.02, 0.78, 7):
                a = a0 + (a1 - a0) * t + 0.16 * np.sin(9 * t + a0 * 5)
                pts.append(plus_loin(S, A * (1 - t) + B * t, e1 * np.cos(a) + e2 * np.sin(a)))
            S.veine(courbe(np.array(pts)), amp * force, 2.3)


def plus_loin(S, o, d, rayon_=0.006):
    """Là où la droite partie de `o` vers `d` sort de la peau."""
    r = S.q - o
    t = r @ d
    k = np.flatnonzero((t > 0) & (t < 0.075))
    c = np.linalg.norm(r[k] - np.outer(t[k], d), axis=1)
    m = c < rayon_
    if not m.any():
        return S.q[k[np.argmin(c)]]
    k, c, tt = k[m], c[m], t[k[m]]
    k = k[tt > tt.min() - 1]
    # première sortie : le plus proche de la droite parmi les points les plus près de l'os
    best = k[np.argsort(np.linalg.norm(S.q[k] - o - np.outer((S.q[k] - o) @ d, d), axis=1))[:4]]
    return S.q[best].mean(0)


def genoux(S, sq, force=1.0, cotes="r", graine=6):
    """La rotule, et la peau qui fronce autour d'elle."""
    for s in cotes:
        rng = np.random.default_rng(graine)
        k, h, p = sq.J["calf_" + s], sq.J["thigh_" + s], sq.J["foot_" + s]
        axe = unit(h - p)
        dev = unit(np.array([0, -1.0, 0]) - axe * (np.array([0, -1.0, 0]) @ axe))
        trav = np.cross(axe, dev)
        for t, creux in ((0.04, 0.5), (0.03, 0.7), (-0.028, 0.8), (-0.037, 0.55), (0.012, 0.35), (-0.012, 0.35)):
            pts = [plus_loin(S, k + axe * (t + 0.006 * (1 - abs(x)) * np.sign(t) + rng.normal(0, 0.0012)) + trav * x * 0.03, dev, 0.01) for x in np.linspace(-1, 1, 7)]
            S.ride(courbe(np.array(pts)), creux * (0.35 + 0.65 * force), 2.2, 0.45, (0.3, 0.3))


def pores(S, r):
    """La peau du nez et des joues, plus grosse qu'ailleurs."""
    S.h += 0.00012 * bruit(S.P, 420, 1, 2) + 0.0002 * bruit(S.P, 130, 2, 2)

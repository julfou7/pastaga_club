"""Les chapeaux, le bandeau et les lunettes : calculés sur le crâne de celui qui les porte. Chaque fonction rend la pièce, et le plan où
elle se pose, pour que le coiffeur ne plante rien dessous. Les noms sont ceux de lib/perso.mjs."""
import numpy as np
import perso
from pieces import Feuille, coller, devant, encre, hexa, logo, nappe, piqure, souder, tube
from sculpte import bruit, courbe, lisse
from squelette import unit
from texture import bruit_blanc


class Tour:
    """Un tour de tête : le plan où se pose un chapeau, à `devant` et `derriere` au-dessus des yeux."""

    def __init__(self, c, devant, derriere):
        self.c = c
        z, y = c.oeil[2], c.O[1]
        F, K = (np.array([0, y + s * c.vers(np.array([[0, y, z + h]]), np.array([[0, s, 0.0]]))[0], z + h]) for h, s in ((devant, -1), (derriere, 1)))
        self.x, self.y = np.array([1.0, 0, 0]), unit(K - F)
        self.z = np.cross(self.x, self.y)
        self.o = (F + K) / 2
        self.sommet = ((c.v - self.o) @ self.z).max()  # le haut du crâne au-dessus du plan

    def monde(self, a, r, h):
        """`a` : l'azimut, 0 devant et vers sa gauche ; `r` : la distance au milieu ; `h` : la hauteur au-dessus du plan."""
        a, r, h = np.broadcast_arrays(a, r, h)
        return self.o + (np.sin(a) * r)[..., None] * self.x - (np.cos(a) * r)[..., None] * self.y + h[..., None] * self.z

    def crane(self, a, h):
        """Le rayon du crâne à la hauteur `h` ; 0 plus haut que lui."""
        a, h = np.broadcast_arrays(a, h)
        o = self.o + self.z * h[..., None]
        return np.where(self.c.hors(o) < 0, self.c.vers(o, np.sin(a)[..., None] * self.x - np.cos(a)[..., None] * self.y), 0)

    def haut(self, p):
        return (p - self.o) @ self.z


def tours(colonnes):
    return np.linspace(-np.pi, np.pi, colonnes + 1)


def ondule(a, k, graine, f=1.6):
    """Un bruit doux le long d'un tour, sans couture."""
    return bruit(np.stack([np.cos(a) * k, np.sin(a) * k, 0 * a], -1), f, graine, 2)


def grain(s, graine, force=0.00012, tache=0.03):
    """Le grain d'un tissu et ses nuances."""
    n = max(s.shape)
    n = 1 << int(np.ceil(np.log2(n)))
    z = np.s_[:s.shape[0], :s.shape[1]]
    return force * bruit_blanc(n, graine, 1.1, 8)[z], 1 + tache * bruit_blanc(n, graine + 1, 16, 80)[z]


def longueur(P):
    return float(np.linalg.norm(np.diff(P, axis=0), axis=-1).sum())


def bob(c, dossier, colonnes=64, bord=0.056, nu=False):
    """Le bob : une calotte à peine resserrée, un bord souple qui tombe, et le logo du jeu devant."""
    T = Tour(c, 0.054, 0.012)
    a = tours(colonnes)
    r0 = T.crane(a, 0.0) + 0.0040
    H = T.sommet + 0.010
    hs = np.array([0, 0.14, 0.36, 0.60, 0.80, 0.93, 1.0]) * H
    r = r0[None] * np.array([1.0, 1.0, 0.992, 0.972, 0.948, 0.915, 0.865])[:, None]
    r = np.maximum(r, T.crane(a[None], np.minimum(hs, T.sommet - 0.002)[:, None]) + 0.0035) + 0.0016 * ondule(a, 3, 5)[None] * lisse(0, 0.03, hs)[:, None]
    calotte = T.monde(a[None], r, hs[:, None] + 0.002 * ondule(a, 2, 6)[None] * lisse(0.02, 0.06, hs)[:, None])
    q = np.array([1, 0.70, 0.36, 0.0])[:, None]
    dessus = T.monde(a[None], r[-1][None] * q, H + 0.0050 * (1 - q ** 2) + 0.002 * ondule(a, 2, 6)[None] * q)
    b = np.array([0, 0.22, 0.45, 0.70, 0.90, 1.0])[:, None]
    pente = np.radians(40 - 15 * np.clip(np.cos(a), 0, 1) ** 1.5 + 4 * ondule(a, 2.5, 9))[None]
    aile = T.monde(a[None], r0[None] + 0.0008 + b * bord * np.cos(pente) * (1 + 0.06 * b), 0.001 - b * bord * np.sin(pente) * (1 - 0.10 * b) + 0.0045 * ondule(a, 4, 11)[None] * b ** 1.5)
    F = Feuille(512, 512)
    tour, R, D = longueur(calotte[0]), float(r[-1].mean()), 6
    face = longueur(calotte[0, colonnes // 2 - D:colonnes // 2 + D + 1])

    def cote(s, t):
        h, clair = grain(s, 31)
        for y in (0.0050, H - 0.0065):  # les coutures du bas et du haut
            p, o = piqure(t - y, s)
            h, clair = h + p, clair * o
        for m in (tour / 4, 3 * tour / 4):  # de chaque côté, deux oeillets d'aération et la couture
            for y in (0.036, 0.052):
                e = np.hypot(np.abs(s - m) - 0.011, t - y)
                h, clair = h + 0.0009 * np.exp(-(((e - 0.0040) / 0.0014) ** 2)), clair * (1 - 0.8 * lisse(0.0034, 0.0018, e))
            k = np.exp(-(((s - m) / 0.0012) ** 2))
            h, clair = h - 0.0005 * k, clair * (1 - 0.32 * k)
        k = 0 * s if nu else logo("obtus", s, t, (tour / 2, 0.036), 0.088)
        return h, clair, encre(k, "#25304f"), k

    def bord_(s, t):  # t : du bout du bord au tour de tête
        h, clair = grain(s, 41)
        for y in np.arange(0.0035, bord - 0.004, 0.0068):  # les rangs de piqûres qui le raidissent
            p, o = piqure(t - y, s)
            h, clair = h + p, clair * o
        return h, clair * (1 + 0.10 * lisse(0.0026, 0, t)) * (1 - 0.35 * lisse(bord - 0.003, bord, t)), 1.0, 0.0

    def rond(s, t):
        h, clair = grain(s, 51)
        x, y = s - 1.06 * R, t - 1.06 * R
        for z in (0.0045, 0.0095):
            p, o = piqure(np.hypot(x, y) - R + z, np.arctan2(y, x) * R)
            h, clair = h + p, clair * o
        return h, clair, 1.0, 0.0
    F.tour(0, 180, tour, face, H, cote, nom="tour")
    F.bande(0, 186, 512, 256, (tour * 1.3, bord), bord_, nom="bord")
    F.bande(0, 262, 250, 512, (2.12 * R, 2.12 * R), rond, nom="dessus")
    F.ecrire(dossier, "chapeau")
    u = 0.5 + a[None] / (2 * np.pi)  # le devant au milieu de l'image ; vu de dehors, sa gauche est à droite
    k = q * 0.5 / 1.06
    return souder(coller(nappe(calotte, devant(colonnes, D)[None], 1 - 180 / 512 + hs[:, None] / H * 180 / 512, T.o + T.z * 0.04),
                         nappe(aile, u, 1 - 186 / 512 - b * 70 / 512, T.o - T.z * 9),
                         nappe(dessus, (125 + np.sin(a)[None] * k * 250) / 512, 1 - (387 + np.cos(a)[None] * k * 250) / 512, T.o - T.z * 9))), T


def casquette(c, dossier, colonnes=64, avance=0.070, nu=False):
    """La casquette : six pans cousus, un bouton au sommet, une longue visière à peine courbe et le logo du jeu devant."""
    T = Tour(c, 0.050, 0.006)
    a = tours(colonnes)
    r0 = T.crane(a, 0.0) + 0.0036
    H = T.sommet + 0.011
    q = np.linspace(0, 1, 10)
    hs = H * np.sin(q * np.pi / 2) ** 0.92
    devant_ = np.clip(np.cos(a), 0, 1)
    r = r0[None] * (np.cos(q[:-1] * np.pi / 2) ** np.linspace(0.50, 0.62, 9))[:, None] * (1 + 0.02 * devant_[None] ** 2)
    r = np.maximum(r, T.crane(a[None], np.minimum(hs[:-1], T.sommet - 0.002)[:, None]) + 0.0032)
    P = np.concatenate([T.monde(a[None], r, hs[:-1, None]), np.broadcast_to(T.o + T.z * H, (1, colonnes + 1, 3))])
    P[:, -1] = P[:, 0]
    bouton = tube(T.o + np.outer([H - 0.002, H + 0.0022, H + 0.0034], T.z), [0.0062, 0.0058, 0.0030], 9, u=0.02, v=0.98)
    t = np.linspace(-1, 1, 25)[None]
    b = t * np.radians(66)
    r1 = np.interp(b, a, r[0]) - 0.0004
    long = avance * np.sqrt(np.clip(1 - np.abs(t) ** 2.8, 0, 1))
    k = np.linspace(0, 1, 6)[:, None]
    vers = unit(np.stack([0.26 * t, -np.ones_like(t)], -1))
    x, y = np.sin(b) * r1 + vers[..., 0] * long * k, -np.cos(b) * r1 + vers[..., 1] * long * k
    z = 0.002 - 0.13 * long * k - 0.016 * t ** 2 * k ** 0.8 - 2.2 * (long * k) ** 2
    lame = lambda d: T.o + x[..., None] * T.x + y[..., None] * T.y + (z + d)[..., None] * T.z
    F = Feuille(512, 512)
    s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    tour, haut, D = longueur(P[0]), s_[-1], 6
    face = longueur(P[0, colonnes // 2 - D:colonnes // 2 + D + 1])

    def pans(s, u):
        q_, clair = grain(s, 31)
        p, o = piqure(u - 0.0060, s)
        q_, clair = q_ + p, clair * o
        pan = tour / 6
        d = np.abs((s % pan) - pan / 2)  # la couture entre deux pans, et ses deux rangs de fil
        fente = np.exp(-((d / 0.0011) ** 2))
        p, o = piqure(d - 0.0034, u)
        q_, clair = q_ - 0.0006 * fente + p, clair * o * (1 - 0.35 * fente)
        e = np.hypot((s % pan) - 0.004 * 0 - pan * 0.98 * (s % pan > pan / 2), u - haut * 0.56)
        q_, clair = q_ + 0.0008 * np.exp(-(((e - 0.0038) / 0.0013) ** 2)), clair * (1 - 0.75 * lisse(0.0032, 0.0018, e))
        i = 0 * s if nu else logo("obtus", s, u, (tour / 2, 0.038), 0.080)
        return q_, clair, encre(i, "#25304f"), i

    def lame_(s, u):
        q_, clair = grain(s, 9)
        for m in (0.0035, 0.012, 0.0205, 0.029, 0.0375, 0.046):
            p, o = piqure(u - m, s, 0.0055, 0.0014)
            q_, clair = q_ + p, clair * o
        return q_, clair * 0.93, 1.0, 0.0
    F.tour(0, 250, tour, face, haut, pans, nom="tour")
    F.bande(0, 258, 512, 512, (0.19, avance), lame_, nom="visiere")
    F.ecrire(dossier, "chapeau")
    U, V = 0.5 + 0.5 * t, (512 - 258 - 252 * k) / 512
    calotte = nappe(P, devant(colonnes, D)[None], 1 - (250 - 250 * s_[:, None] / haut) / 512, T.o + T.z * 0.03)
    return coller(souder(calotte), bouton, nappe(lame(0.0012), U, V, T.o - T.z * 9), nappe(lame(-0.0012), U, V, T.o + T.z * 9),
                  nappe(np.stack([lame(0.0012)[-1], lame(-0.0012)[-1]]), U, np.full((1, 1), 1 / 512), T.o)), T


def beret(c, dossier, colonnes=60, nu=False):
    """Le béret : un tour serré, une galette de feutre plus large que la tête, qui tombe d'un côté, et sa petite queue."""
    T = Tour(c, 0.060, 0.004)
    a = tours(colonnes)
    r0 = T.crane(a, 0.004) + 0.0030
    cote = np.cos(a - np.radians(-112))  # 1 du côté où il tombe : sa droite, un peu en arrière
    R = np.maximum(0.119 + 0.020 * cote + 0.0030 * ondule(a, 2, 3), r0 + 0.014)
    bord = 0.036 - 0.020 * cote + 0.0025 * ondule(a, 3, 4)  # la hauteur du bord de la galette
    P = [T.monde(a, r0 - 0.0015, -0.004), T.monde(a, r0, 0.004), T.monde(a, r0 + 0.0022, 0.014)]
    for k, h in ((0.35, 0.50), (0.72, 0.84)):
        P.append(T.monde(a, r0 + (R - r0) * k, 0.014 + (bord - 0.014) * h))
    P += [T.monde(a, R - 0.0030, bord - 0.0050), T.monde(a, R, bord + 0.0010), T.monde(a, R - 0.0040, bord + 0.0070)]
    for q in (0.86, 0.66, 0.42, 0.20, 0.0):
        k = 1 - q ** 2.2
        P.append(T.monde(a, (R - 0.004) * q, (bord + 0.007) * (1 - k) + (T.sommet + 0.008) * k + 0.014 * ondule(a, 2.2, 21, 2.2) * q * (1 - q)))
    P = np.stack(P)
    P[3:] += unit(P[3:] - c.O) * np.maximum(0.0055 - c.hors(P[3:]), 0)[..., None]  # jamais dans le crâne
    P[-1] = P[-1].mean(0)
    P[:, -1] = P[:, 0]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    loin = ((s[-1] - s) / s[-1] * 0.49)[:, None]  # l'image est une rosace : la queue au milieu, le tour de tête au bord
    x = nappe(P, 0.5 + np.sin(a)[None] * loin, 0.5 - np.cos(a)[None] * loin, T.o + T.z * 0.03)
    z = unit(T.z + 0.25 * T.x)
    tige = tube(P[-1, 0] + np.outer([-0.003, 0.001, 0.007, 0.0115], z), [0.0046, 0.0032, 0.0026, 0.0019], 7, u=0.5, v=0.5)
    F = Feuille(256, 256)

    def feutre(s_, t):
        e = np.hypot(s_ - 0.17, t - 0.17) / 0.34
        h, clair = grain(s_, 3, 0.00045, 0.04)
        bourrelet = lisse(0.452, 0.460, e)
        return (h + 0.0010 * bruit_blanc(256, 5, 5, 22)) * (1 - bourrelet), clair * (1 + 0.05 * bruit_blanc(256, 7, 1.1, 5)) * (1 - 0.5 * bourrelet), 1.0, 0.0
    F.bande(0, 0, 256, 256, (0.34, 0.34), feutre, nom="dessus")
    F.ecrire(dossier, "chapeau")
    return coller(x, tige), T


def visiere(c, dossier, epais=0.0055, colonnes=64, avance=0.066, nu=False):
    """La visière : un bandeau de coton par-dessus les cheveux, et une avancée courbe devant."""
    T = Tour(c, 0.049, 0.012)
    a = tours(colonnes)
    haut = 0.022 + 0.014 * lisse(0.0, 0.9, np.cos(a))  # plus haut sur le front
    hs = np.array([0, 0.06, 0.5, 0.94, 1.0])[:, None]
    h = hs * haut[None]
    peau = T.crane(a[None], h)
    pris = lisse(-0.004, 0.016, c.dedans(T.monde(a[None], peau, h), "femme"))  # par-dessus les cheveux, ou contre le front
    r = peau + 0.0014 + (epais + 0.0014) * pris + 0.0014 * np.array([0, 1, 1.4, 1, 0])[:, None]
    ruban = T.monde(a[None], r, h)
    t = np.linspace(-1, 1, 25)[None]
    b = t * np.radians(74)
    r1 = np.interp(b, a, r[1]) - 0.0006
    long = avance * np.sqrt(np.clip(1 - np.abs(t) ** 2.6, 0, 1))
    k = np.linspace(0, 1, 6)[:, None]
    vers = unit(np.stack([0.30 * t, -np.ones_like(t)], -1))
    x, y = np.sin(b) * r1 + vers[..., 0] * long * k, -np.cos(b) * r1 + vers[..., 1] * long * k
    z = 0.003 - 0.20 * long * k - 0.020 * t ** 2 * k ** 0.8 - 2.6 * (long * k) ** 2  # elle plonge, et ses côtés plus encore
    lame = lambda d: T.o + x[..., None] * T.x + y[..., None] * T.y + (z + d)[..., None] * T.z
    F = Feuille(512, 512)
    tour, D = longueur(ruban[0]), 5
    face = longueur(ruban[0, colonnes // 2 - D:colonnes // 2 + D + 1])

    def ruban_(s, u):
        q, clair = grain(s, 3, 0.0002)
        for m in (0.0035, 0.0325):
            p, o = piqure(u - m, s, 0.0055, 0.0014)
            q, clair = q + p, clair * o
        i = 0 * s if nu else logo("decathlong", s, u, (tour / 2, 0.0185), 0.086)
        return q, clair, encre(i, "#3643ba"), i

    def lame_(s, u):  # u : du bord vers le front
        q, clair = grain(s, 9)
        for m in (0.0035, 0.020, 0.032, 0.044, 0.056):
            p, o = piqure(u - m, s, 0.0055, 0.0014)
            q, clair = q + p, clair * o
        return q, clair * 0.84, 1.0, 0.0
    F.tour(0, 128, tour, face, 0.036, ruban_, nom="tour")
    F.bande(0, 136, 512, 392, (0.19, avance), lame_, nom="visiere")
    F.ecrire(dossier, "chapeau")
    U, V = 0.5 + 0.5 * t, (512 - 136 - 256 * k) / 512  # en haut de sa bande, contre le front ; en bas, le bord
    return coller(nappe(ruban, devant(colonnes, D)[None], 1 - (128 - 128 * h / 0.036) / 512, T.o + T.z * 0.02),
                  nappe(lame(0.0010), U, V, T.o - T.z * 9), nappe(lame(-0.0010), U, V, T.o + T.z * 9),
                  nappe(np.stack([lame(0.0010)[-1], lame(-0.0010)[-1]]), U, np.full((1, 1), 124 / 512), T.o)), T


def bandeau(c, dossier, epais=0.004, large=0.040, colonnes=60, nu=False):
    """Un large bandeau de tissu au bord des cheveux, qui passe derrière les oreilles, façon pagne."""
    T = Tour(c, 0.056, -0.030)
    a = tours(colonnes)
    haut = large * (0.62 + 0.38 * lisse(-0.6, 0.8, np.cos(a)))
    hs = np.array([0, 0.05, 0.28, 0.55, 0.80, 0.95, 1.0])[:, None]
    h = hs * haut[None]
    peau = T.crane(a[None], h)
    pris = lisse(-0.003, 0.014, c.dedans(T.monde(a[None], peau, h), "femme"))
    plis = 0.0007 * np.sin(hs * 17 + 1.5 * np.sin(a[None] * 3) + 2 * np.cos(a[None] * 2))
    r = peau + 0.0010 + (epais + 0.0012) * pris + (0.0016 + plis) * np.array([0, 1, 1.3, 1.4, 1.3, 1, 0])[:, None]
    P = T.monde(a[None], r, h)
    F = Feuille(512, 128)
    tour = longueur(P[0])

    def pagne(s, t):
        q, clair = grain(s, 3)
        pas = tour / 16
        u, w = (s % pas) / pas - 0.5, t / large - 0.5
        los = np.abs(u) * 1.5 + np.abs(w) * 1.25
        jaune = ((los < 0.44) & (los > 0.32)) | (los < 0.12)
        blanc = (np.hypot((np.abs(u) - 0.5) * pas, (np.abs(w) - 0.30) * large) < 0.0032) | (np.abs(np.abs(w) - 0.455) < 0.02)
        k = (jaune | blanc).astype(np.float32)
        return q, clair, np.where(jaune[..., None], hexa("#e9c93a"), np.where(blanc[..., None], hexa("#efe6cf"), 1.0)), k
    F.bande(0, 0, 512, 128, (tour, large), (lambda s, t: (*grain(s, 3), 1.0, 0.0)) if nu else pagne, nom="tour")
    F.ecrire(dossier, "bandeau")
    return nappe(P, 0.5 + a[None] / (2 * np.pi), hs, T.o), T


def creoles(c, rayon=0.0130, gros=0.0012):
    """Deux anneaux d'or qui pendent aux oreilles, tournés pour se voir de face."""
    g, out = np.linspace(0, 2 * np.pi, 22, endpoint=False), []
    for s, cote in ((1, "l"), (-1, "r")):
        o = c.v[perso.oreille(cote, 0.99)[:perso.BODY]]
        lobe = o[o[:, 2] < o[:, 2].min() + 0.005].mean(0)
        travers = np.array([s * 0.80, -0.60, 0])
        q = lobe + [0, 0, 0.0015 - rayon] + rayon * (np.cos(g)[:, None] * travers + np.sin(g)[:, None] * [0, 0, 1.0])
        q[:, 0] += s * max(0.0020 - c.hors(q[np.sin(g) < 0.5]).min(), 0)  # à côté de la mâchoire, jamais dedans
        out.append(tube(q, gros, 6, True, vers=np.cross(travers, [0, 0, 1.0])))
    return coller(*out)


# Les montures : la taille des verres, et leur forme (2 : rond ou ovale ; plus : de plus en plus carré)
MONTURES = {"rondes": dict(rayon=0.0268), "vue": dict(rayon=0.0258, hauteur=0.68, carre=3.6, gros=0.0017), "soleil": dict(rayon=0.0282, hauteur=0.80, carre=3.0, gros=0.0022)}


def rondes(c, P, rayon=0.0268, gros=0.0021, hauteur=1.0, carre=2.0):
    """De grosses lunettes rondes : deux cercles, le pont, les branches jusque derrière les oreilles, et leurs verres."""
    e, o, v = c.oeil, c.oreille, P["v"]
    g = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    demi = abs(c.r.oeil["l"][0]) + 0.0035
    incline, galbe = np.radians(7), np.radians(5)

    def rond(s, y, r=rayon):
        x, z = (np.sign(f(g)) * np.abs(f(g)) ** (2 / carre) * r * k for f, k in ((np.cos, 1), (np.sin, hauteur)))
        # Chaque verre suit le visage : un peu tourné vers la tempe, le bas plus près des joues
        return np.stack([x * np.cos(galbe) + s * demi, y + x * s * np.sin(galbe) - np.sin(incline) * z, z * np.cos(incline) + e[2] - 0.0035], -1)
    visage = v[(np.abs(v[:, 2] - e[2]) < 0.05) & (v[:, 1] < c.O[1] - 0.02)]
    y = c.r.oeil["l"][1] - 0.020
    for _ in range(50):  # avancées tant qu'elles touchent la peau
        q = np.concatenate([rond(s, y) for s in (1, -1)])
        i = ((visage[None][..., [0, 2]] - q[:, None][..., [0, 2]]) ** 2).sum(-1).argmin(1)
        if (q[:, 1] < visage[i, 1] - gros - 0.0014).all():
            break
        y -= 0.0008
    montures, verres = [], []
    for s in (1, -1):
        q = rond(s, y)
        montures.append(tube(q, gros, 7, True, vers=(0, 1.0, 0)))
        fond = rond(s, y, rayon - gros * 0.4)
        m, a = fond.mean(0), np.concatenate([fond, fond[:1]])
        verres.append(nappe(np.stack([m + (a - m) * k + [0, -0.0022 * (1 - k ** 2), 0] for k in (1.0, 0.66, 0.33, 0.0)]), np.zeros((1, 1)), np.zeros((1, 1)), m + [0, 1.0, 0]))
        depart = q[np.argmax(q[:, 0] * s)] + [0, 0.0005, 0.007]
        haut = np.array([s * (o["large"] - 0.018), (o["devant"] + o["derriere"]) / 2 + 0.004, e[2] + o["haut"] - 0.004])
        coin = depart + [s * 0.0045, 0.006, 0]
        tempe = np.array([s * max(abs(haut[0]), abs(coin[0]) + 0.001), (coin[1] + haut[1]) / 2, (coin[2] + haut[2]) / 2])
        ligne = courbe([depart, coin, tempe, haut, haut + [-s * 0.001, 0.013, -0.007], haut + [-s * 0.004, 0.024, -0.030]], 22)
        ligne[:, 0] += s * np.maximum(0.0035 - c.hors(ligne), 0)  # hors du crâne tout du long
        montures.append(tube(ligne, np.linspace(0.0019, 0.0015, len(ligne)), 6, aplat=1.9))
    a, b = (min(rond(s, y), key=lambda p: abs(p[0]) + 0.6 * abs(p[2] - e[2] - 0.006)) for s in (1, -1))
    montures.append(tube(courbe([a, (a + b) / 2 + [0, -0.0035, 0.0035], b], 10), 0.0019, 6))
    return coller(*montures), coller(*verres)

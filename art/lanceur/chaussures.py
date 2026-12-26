"""Les tennis et les chaussettes du lanceur, dessinées ici de zéro : pas de marque, pas de modèle copié.
python chaussures.py dossier   ->  chaussures.npz, chaussettes.npz et leurs images
Tout est mesuré en millimètres le long d'un pied droit de 262 mm : s du talon vers la pointe, t vers l'autre pied, z vers le haut.
Le pied du lanceur donne l'échelle et l'angle : les chaussures vont à tout le monde."""
import sys
import numpy as np
import perso
import corps
from sculpte import bruit, lisse
from squelette import NUM, OS, Squelette, unit
from texture import Toile, bruit_blanc, ecrire, flou_dans, normales

SEMELLE = 0.016  # l'épaisseur de la semelle : le lanceur est monté d'autant

# Trente-trois stations autour du pied, du talon à la pointe par l'intérieur, puis retour par l'extérieur.
SOL = np.array([(-7, -9), (-4, 5), (6, 16.5), (24, 23.5), (48, 25.5), (75, 24.5), (100, 21.5), (122, 21), (142, 22.5), (160, 25), (178, 27.5), (196, 28.5), (213, 27), (230, 22.5), (246, 14), (259, 2),
                (266.5, -12), (265, -26), (256, -39), (241, -51), (223, -61), (204, -67.5), (184, -71), (163, -71), (142, -68), (120, -62.5), (97, -56.5), (72, -51.5), (47, -47.5), (24, -42), (6, -34), (-4, -22)], float)
HAUT = np.array([(-1, -9, 74), (1.5, 1, 73.5), (9, 9, 71), (23, 15.5, 67), (42, 19, 63), (62, 20.5, 63), (80, 19, 69), (95, 14.5, 80), (108, 5, 91), (121, 1, 85.5), (134, -3, 78.5), (147, -6.5, 71), (158, -10, 65), (166, -12.5, 61), (170.5, -14.5, 59), (172, -16, 58.3),
                 (172.5, -17.5, 58), (172, -19, 58.2), (170.5, -20.5, 58.7), (166, -22.5, 60.3), (158, -25, 64), (147, -28.5, 69.5), (134, -32, 76.5), (121, -36, 83), (108, -40, 88), (95, -46, 77), (80, -48.5, 66), (62, -48, 60), (42, -45, 60), (23, -39, 64.5), (9, -29, 70), (1.5, -19, 73)], float)
# Comment la surface part du sol (hauteur, dehors) et arrive en haut (dehors, hauteur, vers la pointe), du talon à la pointe
FORME = np.array([(28, 3, 4, -22, 0), (28, 3, 4, -22, 0), (28, 2.5, 4, -22, 0), (27, 2, 4, -21, 0), (26, 1, 4, -20, 0), (26, 0.5, 4.5, -20, 2), (28, 0, 6, -20, 5), (31, -0.5, 10, -19, 7), (34, -1, 16, -16, 8),
                  (32, -0.5, 18, -14, 10), (29, 0, 18, -13, 13), (27, 0.5, 17, -12, 17), (26, 1, 15, -11, 22), (26.5, 1, 12, -10, 29), (28, 1, 8, -9, 36), (29.5, 1, 3, -8, 42), (30, 1, 0, -8, 45)], float)
FORME = np.concatenate([FORME, FORME[15:0:-1]])
LANGUE = np.array([(180, -17.5, 50), (160, -18, 60.5), (140, -18, 70.5), (120, -18.5, 83), (107, -19, 93), (99, -19.5, 102), (95, -19.5, 108)], float)


def boucle(P, x):
    """Une courbe fermée et douce par les points `P`, lue aux places `x` (en stations)."""
    n = len(P)
    i = np.floor(x).astype(int)
    u = (x - i)[:, None]
    p0, p1, p2, p3 = (P[(i + k) % n] for k in (-1, 0, 1, 2))
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)


def ligne(P, x):
    """Une courbe ouverte par les points `P`, x de 0 à 1."""
    P = np.asarray(P, float)
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    y = np.clip(np.asarray(x, float) * (len(P) - 1), 0, len(P) - 1 - 1e-9)
    i = y.astype(int)
    u = (y - i)[:, None]
    p0, p1, p2, p3 = (Q[i + k] for k in range(4))
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)


def dehors(x, h=0.05):
    """Vers l'extérieur du contour, au sol."""
    d = boucle(SOL, x + h) - boucle(SOL, x - h)
    n = np.stack([d[:, 1], -d[:, 0]], -1)
    n = n / np.linalg.norm(n, axis=1, keepdims=True)
    c = boucle(SOL, x) - [130, -22]
    return n * np.sign((n * c * [0.2, 1]).sum(1, keepdims=True) + 1e-9)


def tige(x, v):
    """La surface de la chaussure : stations `x`, montée `v` de 0 (semelle) à 1 (bord). Rend (s, t, z)."""
    O, T, F, n = boucle(SOL, x), boucle(HAUT, x), boucle(FORME, x), dehors(x)
    z0 = np.zeros((len(x), 1))
    a = np.concatenate([O, z0], 1)
    b = np.concatenate([O + n * F[:, 1:2], F[:, :1]], 1)
    c = T + np.concatenate([n * F[:, 2:3], F[:, 3:4]], 1)
    c[:, 0] += F[:, 4]
    v = v[:, None]
    return a * (1 - v) ** 3 + b * 3 * v * (1 - v) ** 2 + c * 3 * v ** 2 * (1 - v) + T * v ** 3


class Atelier:
    """Accumule des morceaux : points, places dans l'image, triangles."""

    def __init__(self):
        self.v, self.uv, self.f, self.genre, self.n = [], [], [], [], 0

    def grille(self, P, U, genre, boucle_=False, retourne=False):
        a, b = P.shape[:2]
        i = np.arange(a * b).reshape(a, b)
        if boucle_:
            i = np.concatenate([i, i[:, :1]], 1)
        p, q, r, s = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
        f = np.concatenate([np.stack([p, q, r], -1), np.stack([p, r, s], -1)])
        self.ajoute(P.reshape(-1, 3), U.reshape(-1, 2), f[:, ::-1] if retourne else f, genre)

    def ajoute(self, v, uv, f, genre):
        self.v.append(v), self.uv.append(uv), self.f.append(f + self.n), self.genre.append(np.full(len(v), genre))
        self.n += len(v)

    def tout(self):
        return np.concatenate(self.v), np.concatenate(self.uv), np.concatenate(self.f), np.concatenate(self.genre)


# Les coins de l'image : la tige, le tour de semelle, puis la langue, les lacets, la doublure et le dessous
def coin(u, v, x0, y0, x1, y1):
    return np.stack([x0 + (x1 - x0) * u, y0 + (y1 - y0) * v], -1)


C_TIGE, C_FLANC = (0.004, 0.445, 0.996, 0.996), (0.004, 0.335, 0.996, 0.430)
C_LANGUE, C_LACET, C_DOUBLE, C_DESSOUS = (0.01, 0.01, 0.20, 0.32), (0.22, 0.01, 0.30, 0.32), (0.32, 0.01, 0.44, 0.32), (0.46, 0.01, 0.99, 0.32)


def ruban(A, chemin_, large, epais, haut, tours=6, bout=1.0):
    """Un lacet plat le long d'un chemin. `haut` : la direction de sa face, par point."""
    P = np.asarray(chemin_, float)
    d = unit(np.gradient(P, axis=0))
    h = unit(haut - d * (haut * d).sum(1, keepdims=True))
    c = np.cross(d, h)
    a = np.arange(tours) * 2 * np.pi / tours + np.pi / tours
    k = np.ones(len(P))
    k[0] = k[-1] = bout
    sec = lambda x: np.sign(np.cos(x)) * np.abs(np.cos(x)) ** 0.6, lambda x: np.sin(x)
    Q = np.stack([P + c * (sec[0](x) * large / 2 * k)[:, None] + h * (sec[1](x) * epais / 2 * k)[:, None] for x in a], 1)
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]) / 90
    u, v = np.meshgrid(np.arange(tours) / tours, l % 1.0 if l[-1] < 1 else l / l[-1])
    A.grille(Q, coin(u, v, *C_LACET), 3, True)


def droite(fin=True):
    """La chaussure droite, en millimètres : points, places dans l'image, triangles, genre (0 tige, 1 semelle, 2 langue, 3 lacet, 4 doublure, 5 dessous)."""
    A = Atelier()
    N, M = (64, 11) if fin else (40, 7)
    x = np.arange(N + 1) * 32 / N
    v = np.linspace(0, 1, M) ** 0.92
    P = np.stack([tige(x, np.full(N + 1, k)) for k in v])
    u, w = np.meshgrid(x / 32, v)
    A.grille(P, coin(u, w, *C_TIGE), 0)
    # Le bord, son épaisseur, et la doublure qui descend dedans
    T, n = boucle(HAUT, x), dehors(x)
    n3 = np.concatenate([n, np.zeros((N + 1, 1))], 1)
    lacage = lisse(6.6, 8.2, np.minimum(x, 32 - x))[:, None]
    ep = 5.0 * (1 - lacage) + 2.4 * lacage
    fond = 32 * (1 - lacage) + 7 * lacage
    ra = T - n3 * ep * 0.45 + [0, 0, 1.0] * (1.6 * (1 - lacage) + 0.5 * lacage)
    rb = T - n3 * ep
    rc = T - n3 * (ep + 1.5) - np.array([0, 0, 1.0]) * fond
    Q = np.stack([T, ra, rb, rc])
    u, w = np.meshgrid(x / 32, [0.9, 0.95, 0.6, 0.0])
    A.grille(Q, coin(u, w, *C_DOUBLE), 4)
    # La semelle : un flanc un peu bombé, plus haut devant, puis le dessous
    O = boucle(SOL, x)
    s = O[:, 0]
    pointe, bout, talon = lisse(205, 270, s), lisse(225, 262, s), lisse(18, -8, s)
    profil = [(-2.2, 11.5, 1.0), (2.8, 11.0, 0.93), (3.6, 8.5, 0.82), (3.9, -4, 0.35), (3.6, -11.5, 0.1), (2.0, -15.2, 0.0), (-1.5, -16.0, 0.0)]
    S, V = [], []
    for o, z, k in profil:
        bas = z < 0
        zz = z + (5.5 * bout + 1.0 * talon if not bas else 9.0 * pointe ** 2 + 3.0 * talon ** 2)
        S.append(np.concatenate([O + n * (o + 1.2 * bout * (not bas))[:, None], zz[:, None]], 1))
        V.append(k)
    u, w = np.meshgrid(x / 32, V)
    A.grille(np.stack(S), coin(u, w, *C_FLANC), 1, retourne=True)
    bord = S[-1]
    R = [bord]
    axe = np.stack([np.clip(s, 14, 246), -9 - 13 * lisse(20, 180, np.clip(s, 14, 246)) + 8 * lisse(200, 250, s)], -1)
    for k in (0.45, 0.95):
        q = bord.copy()
        q[:, :2] = bord[:, :2] * (1 - k) + axe * k
        q[:, 2] = -16.0 + 9.0 * lisse(205, 270, q[:, 0]) ** 2 + 3.0 * lisse(18, -8, q[:, 0]) ** 2
        R.append(q)
    R = np.stack(R)
    A.grille(R, coin((R[..., 0] + 12) / 290, (R[..., 1] + 78) / 112, *C_DESSOUS), 5, retourne=True)
    # La langue
    a, b = (9, 7) if fin else (6, 5)
    y, k = np.linspace(0, 1, a), np.linspace(-1, 1, b)
    m = ligne(LANGUE, y)
    d = unit(np.gradient(m, axis=0))
    h = np.stack([d[:, 2], 0 * d[:, 0], -d[:, 0]], -1)
    h = h * np.sign(h[:, 2:3] + 1e-9)
    large = 19 + 5 * y
    L = m[:, None] + np.array([0, 1.0, 0]) * (large[:, None] * k)[..., None] - h[:, None] * (np.abs(k) ** 2.2 * 11)[None, :, None]
    L[-1] -= d[-1] * (np.abs(k) ** 2.4 * 9)[:, None]
    L[-2] -= d[-2] * (np.abs(k) ** 2.4 * 3)[:, None]
    u, w = np.meshgrid((k + 1) / 2, y)
    A.grille(L, coin(u, w * 0.86, *C_LANGUE), 2, retourne=True)
    dos = np.stack([L[-1], L[-1] + d[-1] * 1.8 - h[-1] * 2.5, L[-1] - h[-1] * 5, L[-3] - h[-3] * 5])
    u, w = np.meshgrid((k + 1) / 2, [0.86, 0.92, 0.97, 1.0])
    A.grille(dos, coin(u, w, *C_LANGUE), 2, retourne=True)
    # Les lacets : cinq barres d'un oeillet à l'autre, et le noeud
    nb = 9 if fin else 5
    for i in (8.7, 9.75, 10.8, 11.9, 13.0):
        g, dr = np.array([i]), np.array([32 - i])
        e = [tige(g, np.array([k]))[0] for k in (0.86, 0.95)] + [boucle(HAUT, g)[0]]
        f = [tige(dr, np.array([k]))[0] for k in (0.86, 0.95)] + [boucle(HAUT, dr)[0]]
        mil = (e[2] + f[2]) / 2
        haut = unit(np.array([0.55, 0, 0.83]))
        pts = [e[0] - haut * 0.8, e[1] + haut * 1.0, e[2] + haut * 1.6, mil + haut * 3.0, f[2] + haut * 1.6, f[1] + haut * 1.0, f[0] - haut * 0.8]
        c = ligne(pts, np.linspace(0, 1, nb))
        cote = np.linspace(-0.55, 0.55, nb)[:, None]
        ruban(A, c, 6.6, 1.8, haut - np.array([0, 1.0, 0]) * cote * 0.7, 6 if fin else 4)
    c = (boucle(HAUT, np.array([8.35]))[0] + boucle(HAUT, np.array([23.65]))[0]) / 2 + [2, 0, 5.5]
    haut = unit(np.array([0.5, 0, 0.87]))
    for g in (1, -1):
        B = [c, c + [3, 12 * g, 4], c + [12, 27 * g, 0], c + [20, 38 * g, -12], c + [23, 40 * g, -17], c + [15, 36 * g, -14], c + [6, 22 * g, -4], c + [2, 9 * g, 0.5], c]
        p = ligne(B, np.linspace(0, 1, 15 if fin else 8))
        ruban(A, p, 6.4, 1.7, haut + np.array([0, 0.35 * g, 0]) + 0 * p, 6 if fin else 4)
        B = [c + [0, 0, -0.5], c + [10, 8 * g, 1.5], c + [24, 17 * g, -7], c + [38, 25 * g, -17], c + [48, 28 * g, -24]]
        p = ligne(B, np.linspace(0, 1, 9 if fin else 5))
        ruban(A, p, 6.0, 1.7, haut + np.array([0, 0.45 * g, 0]) + 0 * p, 6 if fin else 4)
    k = np.linspace(-1, 1, 5)
    p = c + np.array([1.5, 0, 1.0]) + np.array([0, 1.0, 0]) * (k * 5.5)[:, None]
    ruban(A, p, 9.5, 6.5, np.repeat(haut[None], 5, 0), 8 if fin else 5, 0.35)
    return A.tout()


class Pied:
    """La place du pied droit dans le corps : son talon, son angle, son échelle."""

    def __init__(self, sq):
        w, noms = corps.rig()[2][:perso.BODY], corps.rig()[0]
        k = [i for i, n in enumerate(noms) if n in ("foot_r", "ball_r")]
        p = sq.v[:perso.BODY][w[:, k].sum(1) > 0.6]
        a, b = p[p[:, 1].argmax(), :2], p[p[:, 1].argmin(), :2]
        self.talon, self.d = a, unit(b - a)
        self.g = np.array([-self.d[1], self.d[0]])
        if self.g[0] < 0:
            self.g = -self.g
        self.k = np.linalg.norm(b - a) / 0.2623 / 1000
        self.sq = sq

    def monde(self, p):
        """Des millimètres de la chaussure aux mètres du corps."""
        q = p * self.k
        return np.concatenate([self.talon + q[:, :1] * self.d + q[:, 1:2] * self.g, q[:, 2:3]], 1)

    def gauche(self, v, f, w):
        """La même pièce pour l'autre pied."""
        m = np.array([OS.index(n[:-1] + ("l" if n.endswith("_r") else "r")) if n.endswith(("_l", "_r")) else i for i, n in enumerate(OS)])
        return v * [-1, 1, 1], f[:, ::-1], w[:, m]


def poids(p):
    """Les os de la chaussure : le pied, la pointe qui plie, et un peu de jambe autour de la cheville."""
    w = np.zeros((len(p), len(OS)))
    b = lisse(168, 212, p[:, 0])
    j = 0.30 * lisse(62, 112, p[:, 2]) * lisse(150, 100, p[:, 0])
    w[:, NUM["ball_r"]] = b
    w[:, NUM["calf_r"]] = (1 - b) * j
    w[:, NUM["foot_r"]] = (1 - b) * (1 - j)
    return w


# ---- L'image des chaussures

MARINE, IVOIRE, GOMME = np.array([0.115, 0.165, 0.265]), np.array([0.885, 0.868, 0.822]), np.array([0.47, 0.315, 0.175])


def peindre(v, uv, f, genre, N, dossier):
    n = normales(v / 1000, f, np.unique(np.round(v, 2), axis=0, return_inverse=True)[1].ravel())
    T = Toile(v / 1000, f, uv, n, N)
    g = genre[f[T.t, 0]]
    s, t, z = (T.donner(v[:, i]) for i in range(3))
    place = np.stack([(T.ou % N + 0.5) / N, 1 - (T.ou // N + 0.5) / N], -1)
    x, m = (place[:, 0] - C_TIGE[0]) / (C_TIGE[2] - C_TIGE[0]) * 32, (place[:, 1] - C_TIGE[1]) / (C_TIGE[3] - C_TIGE[1])
    cote = np.minimum(x, 32 - x)  # la station, sans distinguer l'intérieur de l'extérieur
    P = T.P
    grain, taches = bruit(P, 700, 3, 2), bruit(P, 60, 4, 3)
    c = np.zeros((len(P), 3))
    h, e = np.zeros(len(P)), np.full(len(P), 0.62)
    tige_ = g == 0
    c[:] = IVOIRE
    c[tige_] *= (1 + 0.03 * taches + 0.02 * grain)[tige_, None]
    # Les pièces cousues : le bout, le renfort des oeillets, celui du talon. Une fente, puis un rang de points
    bord_bout = 218 + 9 * ((t + 20) / 48) ** 2 - s
    bord_oeillet = (m - (0.80 - 0.10 * lisse(13.2, 16, cote) + 0.12 * lisse(9.2, 7.4, cote))) * 62 * lisse(5.6, 6.4, cote) - 9 * lisse(6.4, 5.6, cote)
    bord_talon = 40 - 16 * lisse(18, 62, z) - s
    fil = np.sin(T.donner(np.arange(len(v)) * 0.0) + (s + t * 0.9 + z * 0.8) * 2 * np.pi / 2.6)
    for b, dessus in ((bord_bout, -1), (bord_oeillet, 1), (bord_talon, 1)):
        ici = tige_
        h += np.where(ici, 0.00055 * lisse(-0.5, 0.5, b * dessus) - 0.00022 * np.exp(-((b / 0.8) ** 2)), 0)
        rang = np.exp(-(((b * dessus - 2.6) / 0.55) ** 2)) * ici
        h += rang * (0.00022 * (fil > -0.2) - 0.00012)
        c *= 1 - 0.42 * (np.exp(-((b / 0.7) ** 2)) * ici)[:, None]
        c = c * (1 - 0.10 * rang[:, None])
    marine = lisse(-0.4, 0.4, bord_talon) * tige_
    c *= 1 - 0.045 * (lisse(-0.4, 0.4, bord_oeillet) * tige_)[:, None]
    c = c * (1 - marine[:, None]) + MARINE * (1 + 0.10 * taches + 0.06 * grain)[:, None] * marine[:, None]
    e = np.where(marine > 0.5, 0.82, e)
    # Les oeillets
    for i in (8.7, 9.75, 10.8, 11.9, 13.0):
        for q in (i, 32 - i):
            o = tige(np.array([q]), np.array([0.885]))[0]
            d = np.linalg.norm(np.stack([s, t, z], -1) - o, axis=1)
            k = tige_ & (d < 4)
            c[k] = c[k] * (1 - lisse(3.0, 2.6, d[k]))[:, None] + np.array([0.62, 0.60, 0.55]) * lisse(3.0, 2.6, d[k])[:, None]
            c[k] *= (1 - 0.92 * lisse(1.8, 1.4, d[k]))[:, None]
            h[k] += 0.0005 * np.exp(-(((d[k] - 2.2) / 0.6) ** 2))
            e[k] = np.where(d[k] < 3, 0.35, e[k])
    # Les plis de marche, au-dessus des orteils
    for a, prof in ((176, 0.9), (186, 1.0), (195, 0.8), (204, 0.5)):
        w = s - a - 5 * np.sin((t + 20) / 22 + a) - 2.5 * taches
        h -= tige_ * 0.00045 * prof * np.exp(-((w / 2.2) ** 2)) * lisse(0.28, 0.5, m) * lisse(1.02, 0.9, m)
    h += tige_ * (0.00004 * grain + 0.00012 * taches)
    # Le tour de semelle : un liseré marine, une rainure
    k = g == 1
    y = (place[:, 1] - C_FLANC[1]) / (C_FLANC[3] - C_FLANC[1])
    c[k] = np.array([0.80, 0.785, 0.735]) * (1 + 0.02 * taches[k])[:, None]
    lis = np.exp(-(((y - 0.60) / 0.055) ** 8)) * k
    c = c * (1 - lis[:, None]) + MARINE * lis[:, None]
    h -= k * 0.0004 * (np.exp(-(((y - 0.72) / 0.03) ** 2)) + np.exp(-(((y - 0.20) / 0.03) ** 2)))
    h += k * 0.00018 * (np.sin(x * 2 * np.pi * 9) > 0) * lisse(0.55, 0.45, y) * lisse(0.18, 0.24, y)
    e[k] = 0.55
    # La langue, la doublure, les lacets, le dessous
    k = g == 2
    c[k] = MARINE * 1.05 * (1 + 0.06 * grain[k])[:, None]
    e[k] = 0.85
    k = g == 4
    c[k] = np.array([0.40, 0.425, 0.47]) * (1 + 0.05 * grain[k])[:, None]
    e[k] = 0.95
    k = g == 3
    a, b = place[:, 0] * N, place[:, 1] * N
    tresse = np.sin((a + b) * np.pi / 3.2) * np.sin((a - b) * np.pi / 3.2)
    c[k] = np.array([0.86, 0.85, 0.81]) * (0.93 + 0.07 * tresse[k])[:, None]
    h[k] += 0.00025 * tresse[k]
    e[k] = 0.8
    k = g == 5
    chevrons = np.abs(((s + 1.1 * np.abs(((t + 100) % 24) - 12)) % 9) - 4.5)
    c[k] = GOMME * (0.80 + 0.30 * lisse(1.4, 2.6, chevrons[k]))[:, None]
    h[k] += 0.0012 * lisse(1.4, 2.6, chevrons[k])
    e[k] = 0.75
    # La poussière du terrain, au bas de la chaussure
    sale = np.clip(lisse(26, -14, z) * (0.42 + 0.30 * taches) + 0.16 * lisse(0.2, 1.4, taches), 0, 0.62) * np.isin(g, (0, 1, 5))
    c = c * (1 - 0.62 * sale[:, None]) + np.array([0.60, 0.485, 0.345]) * 0.62 * sale[:, None]
    e = np.clip(e + 0.25 * sale, 0, 1)
    rel = T.relief(h)
    fin = T.image(h)
    creux = np.clip((flou_dans(fin, T.masque, 5) - fin).ravel()[T.ou] / 0.0004, 0, 1)
    ombre = (1 - 0.35 * creux) * np.where(g == 4, 0.45, 1) * np.where(g == 2, lisse(48, 100, z) * 0.6 + 0.4, 1)
    ecrire(dossier + "/chaussures_couleur.png", T.pleine(c))
    ecrire(dossier + "/chaussures_relief.png", T.pleine(rel * 0.5 + 0.5))
    ecrire(dossier + "/chaussures_matiere.png", T.pleine(np.stack([ombre, e, 0 * e], -1)))


# ---- Les chaussettes

def rayons(o, d, tri):
    """Le premier triangle touché par chaque rayon : distance, numéro, place dedans."""
    a, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    out = []
    for p, r in zip(o, d):
        q = np.cross(r, e2)
        det = (e1 * q).sum(1)
        inv = 1 / np.where(np.abs(det) < 1e-12, 1e-12, det)
        s = p - a
        u = (s * q).sum(1) * inv
        k = np.cross(s, e1)
        v = (k * r).sum(1) * inv
        t = (e2 * k).sum(1) * inv
        ok = (u > -1e-4) & (v > -1e-4) & (u + v < 1 + 1e-4) & (t > 1e-4)
        i = np.where(ok, t, 9e9).argmin()
        out.append((t[i] if ok.any() else np.nan, i, u[i], v[i]))
    return np.array(out)


def chaussette(sq, pied, haut=0.165, tour=36, rangs=11):
    faces = [[i for i, _ in f] for f in corps.base()[2]["body"]]
    v = sq.v[:perso.BODY]
    tri = np.array([[f[0], f[k], f[k + 1]] for f in faces for k in range(1, len(f) - 1)])
    c = v[tri].mean(1)
    tri = tri[(c[:, 0] < 0) & (c[:, 2] < haut + 0.06)]
    J = sq.J
    axe = J["foot_r"] + (J["calf_r"] - J["foot_r"]) * ((haut - J["foot_r"][2]) / (J["calf_r"][2] - J["foot_r"][2]))
    bas = pied.monde(np.array([[58.0, -16, 58]]))[0]
    d3, g3 = np.append(pied.d, 0), np.append(pied.g, 0)
    a = np.arange(tour) * 2 * np.pi / tour
    lignes = []
    for y in np.linspace(0, 1, rangs):
        o = axe * (1 - y) + bas * y
        pente = 0.62 * lisse(0.25, 1, y)
        plan = unit(d3 + np.array([0, 0, pente]))
        dirs = np.cos(a)[:, None] * plan + np.sin(a)[:, None] * g3
        r = rayons(np.repeat(o[None], tour, 0), dirs, v[tri])
        lignes.append((o, dirs, r))
    w0 = sq.peau(np.arange(perso.BODY))
    P, W = [], []
    for o, dirs, r in lignes:
        i, u, k = r[:, 1].astype(int), np.clip(r[:, 2], 0, 1), np.clip(r[:, 3], 0, 1)
        b = np.stack([1 - u - k, u, k], -1)
        P.append((v[tri[i]] * b[..., None]).sum(1))
        W.append((w0[tri[i]] * b[..., None]).sum(1))
    P, W = np.stack(P), np.stack(W)
    n = unit(P - np.stack([np.repeat(o[None], tour, 0) for o, _, _ in lignes]))
    P = P + n * (0.0030 - 0.0075 * lisse(0.066, 0.054, P[..., 2:]))
    P[:2] += n[:2] * 0.0004
    # Le bord du haut a une épaisseur et redescend dedans
    dedans = np.stack([P[1] - n[1] * 0.0032, P[0] - n[0] * 0.0024 + [0, 0, 0.0005]])
    P, W = np.concatenate([dedans, P]), np.concatenate([[W[1], W[0]], W])
    y = np.concatenate([[0.94, 1.0], 1 - np.linspace(0, 1, rangs)])
    P, W = np.concatenate([P, P[:, :1]], 1), np.concatenate([W, W[:, :1]], 1)
    A = Atelier()
    u, k = np.meshgrid(np.arange(tour + 1) / tour, y)
    A.grille(P, np.stack([u, k], -1), 0)
    p, uv, f, _ = A.tout()
    # Dehors, c'est loin de l'axe
    m = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    if (m * (p[f].mean(1) - (axe + bas) / 2) * [1, 1, 0]).sum(1).mean() < 0:
        f = f[:, ::-1]
    return p, uv, f, W.reshape(-1, len(OS))


def image_chaussette(dossier, N=256):
    """Des côtes, et deux rayures à la couleur de l'équipe (dans le canal alpha : la moitié pour la couleur de l'équipe, tout pour le blanc)."""
    y, x = np.mgrid[0:N, 0:N] / N
    y = 1 - y
    cotes = np.sin(x * 2 * np.pi * 46)
    h = np.abs(cotes) ** 0.7 * np.sign(cotes)
    maille = np.sin(y * 2 * np.pi * 60)
    l = 0.90 + 0.07 * h + 0.02 * maille + 0.012 * bruit_blanc(N, 5, 1.2)
    raie = np.maximum(np.exp(-(((y - 0.86) / 0.030) ** 8)), np.exp(-(((y - 0.74) / 0.030) ** 8)))
    dx = np.gradient(h, axis=1)
    n = np.stack([-dx * 0.9, 0.12 * np.cos(y * 2 * np.pi * 60), np.ones_like(x)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    from PIL import Image
    im = np.dstack([l * 0.93, l * 0.92, l * 0.885, 0.5 + 0.5 * (1 - raie)])
    Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)).save(dossier + "/chaussettes_couleur.png")
    ecrire(dossier + "/chaussettes_relief.png", n * 0.5 + 0.5)


def deux(pied, v, uv, f, w):
    """Les deux pieds dans une seule pièce."""
    vg, fg, wg = pied.gauche(v, f, w)
    V, F = np.concatenate([v, vg]), np.concatenate([f, fg + len(v)])
    _, soude = np.unique(np.round(V, 5), axis=0, return_inverse=True)
    return dict(v=V, n=normales(V, F, soude.ravel()), uv=np.concatenate([uv, uv]), f=F, w=np.concatenate([w, wg]))


if __name__ == "__main__":
    dossier = sys.argv[1]
    sq = Squelette()
    pied = Pied(sq)
    v, uv, f, genre = droite()
    peindre(v, uv, f, genre, 1024, dossier)
    np.savez(dossier + "/chaussures.npz", **deux(pied, pied.monde(v), uv, f, poids(v)))
    p, u, k, w = chaussette(sq, pied)
    image_chaussette(dossier)
    np.savez(dossier + "/chaussettes.npz", **deux(pied, p, u, k, w))
    print("chaussures %d triangles, chaussettes %d, pied de %.0f mm" % (2 * len(f), 2 * len(k), 262.3 * pied.k * 1000))

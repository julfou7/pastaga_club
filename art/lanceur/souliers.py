"""Les chaussures et les chaussettes qui ont leur propre forme, d'après le pied et les surfaces de chaussures.py.
LANCEUR_SANS_PACKS=1 python souliers.py ../../public/lanceur/habits [coupes]   puis : node loin.mjs ../../public/lanceur/habits
Comme les hauts et les bas, une coupe n'a pas de couleur : le jeu la peint sur le patron (lib/peinture-pieds.js), d'après
lib/garde-robe-pieds.mjs. Tout est en millimètres le long d'un pied droit : s du talon vers la pointe, t vers l'autre pied, z vers le haut."""
import os, sys
from types import SimpleNamespace
import numpy as np
from PIL import Image
import perso
import chaussures as ch
from alleger import proches
from apercu import C
from chaussures import FORME, HAUT, LANGUE, SOL, Atelier, Pied, boucle, dehors, ligne, poids, ruban, tige
from habiller import JEU, paquet
from joueurs import Lu
from sculpte import bruit, lisse
from squelette import Squelette, unit
from texture import Toile, flou_dans, normales, remplir

# ---- La feuille, en mètres : le pied droit en bas, le gauche au-dessus, avec les mêmes places
COTE, ETAGE = 0.68, 0.34
BOITES = {
    "tige": (0.010, 0.205, 0.660, 0.125), "flanc": (0.010, 0.155, 0.660, 0.040), "langue": (0.010, 0.012, 0.070, 0.133), "lacets": (0.090, 0.012, 0.030, 0.133),
    "doublure": (0.130, 0.012, 0.090, 0.133), "dessous": (0.232, 0.012, 0.292, 0.118), "bride": (0.535, 0.012, 0.135, 0.133),
}
GENRES = ["tige", "flanc", "langue", "lacets", "doublure", "dessous", "bride", "tige"]  # le dernier : le pied dans sa chaussette
for n_, g_ in (("C_LANGUE", "langue"), ("C_LACET", "lacets"), ("C_DOUBLE", "doublure"), ("C_DESSOUS", "dessous")):
    x_, y_, w_, h_ = BOITES[g_]
    setattr(ch, n_, (x_ / COTE, y_ / COTE, (x_ + w_) / COTE, (y_ + h_) / COTE))  # `ruban` les lit là-bas


def place(nom, a, b):
    x, y, w, h = BOITES[nom]
    return np.stack([(x + w * a) / COTE, (y + h * b) / COTE], -1)


# ---- Le pied, dans sa chaussette : ce que l'on voit dans une claquette, et ce que rien ne doit traverser
_X = np.linspace(0, 32, 641)
_O = boucle(SOL, _X)


def largeur(s):
    """Les deux bords de la semelle, à plat : dehors, dedans."""
    k = _X <= 15.4
    dedans = np.interp(s, _O[k][:, 0], _O[k][:, 1])
    d = _O[~k][::-1]
    o = np.argsort(d[:, 0])
    return np.interp(s, d[o, 0], d[o, 1]), dedans


def toucher(o, d, tri, loin_):
    """Où chaque rayon sort du pied : tout de suite, ou après le dernier orteil."""
    a, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    q = np.cross(d[:, None], e2[None])
    det = (e1 * q).sum(-1)
    inv = 1 / np.where(np.abs(det) < 1e-9, 1e-9, det)
    r = o - a
    u = (r * q).sum(-1) * inv
    k = np.cross(r, e1)
    v = (d[:, None] * k).sum(-1) * inv
    t = (e2 * k).sum(-1) * inv
    ok = (u > -1e-4) & (v > -1e-4) & (u + v < 1 + 1e-4) & (t > 0.05)
    return np.where(ok, t, 0).max(1) if loin_ else np.nan_to_num(np.where(ok, t, 9e9).min(1), posinf=0) * ok.any(1)


class Nu:
    """Le vrai pied droit du corps, en millimètres de la chaussure, sous 3 mm de chaussette."""

    def __init__(self, sq, pied, tours=41, pas=46):
        v = sq.v[:perso.BODY]
        q = v[:, :2] - pied.talon
        m = np.stack([q @ pied.d, q @ pied.g, v[:, 2]], -1) / pied.k
        faces = [[i for i, _ in f] for f in ch.corps.base()[2]["body"]]
        tri = np.array([[f[0], f[k], f[k + 1]] for f in faces for k in range(1, len(f) - 1)])
        tri = tri[(v[tri][:, :, 0].mean(1) < 0) & (m[tri][:, :, 2].mean(1) < 190)]
        tri = m[tri]
        # Des tranches : d'abord penchées, autour du talon, puis droites jusqu'aux orteils
        self.phi = np.linspace(0, 2 * np.pi, tours)  # 0 vers l'autre pied, puis le dessus, dehors, la plante
        S = []
        for y in np.linspace(0, 1, pas):
            if y < 0.3:
                k = y / 0.3
                o, a = np.array([56 + 44 * k, -16 - 1.5 * k, 62 - 20 * k]), np.radians(12 + 78 * k)
            else:
                k = (y - 0.3) / 0.7
                s_ = 100 + 161 * np.sin(k * np.pi / 2)
                c = sum(largeur(s_)) / 2
                o, a = np.array([s_, np.clip(c, -24, -16), np.interp(s_, [100, 160, 220, 261], [42, 24, 13, 11])]), np.pi / 2
            haut = np.array([np.cos(a), 0, np.sin(a)])
            d = np.cos(self.phi)[:, None] * [0, 1.0, 0] + np.sin(self.phi)[:, None] * haut
            S.append(o + d * toucher(o, d, tri, a > 1.57 and o[0] > 185)[:, None])
        S = np.array(S)
        for _ in range(3):  # la maille enjambe les orteils
            R = S.copy()
            R[1:-1] = (S[:-2] + 2 * S[1:-1] + S[2:]) / 4
            R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
            R[:, 0] = R[:, -1] = (R[:, 0] + R[:, -1]) / 2
            S = np.where((S[..., :1] > 120), R, 0.5 * S + 0.5 * R)
        du, dv = np.gradient(S, axis=0), np.gradient(S, axis=1)
        n = np.cross(dv, du)
        n *= np.sign((n * (S - S.mean(1, keepdims=True))).sum((1, 2), keepdims=True) + 1e-9)
        # Le haut rentre dans la chaussette de la cheville
        S = S + unit(n + 1e-9) * np.interp(np.arange(pas), [0, 1, 4], [-3.0, -1.0, 2.7])[:, None, None]
        S[..., 2] = np.maximum(S[..., 2], 0.8)
        self.S = S
        self.debut = int(np.ceil(0.3 * (pas - 1)))
        D = S[self.debut:]
        # La hauteur du dessus, sur une grille d'un millimètre
        self.s0 = D[:, 0, 0]
        self.gs, self.gt = np.arange(60, 268.0), np.arange(-80, 36.0)
        H = np.zeros((len(self.gs), len(self.gt)))
        for i, s_ in enumerate(self.gs):
            q = self.coupe(max(s_, self.s0[0]))
            h = q[: tours // 2 + 1]
            o = np.argsort(h[:, 1])
            H[i] = np.interp(self.gt, h[o, 1], h[o, 2], left=0, right=0)
            if s_ > D[-1, 0, 0]:
                H[i] = 0
        self.H = H

    def coupe(self, s):
        D, i = self.S[self.debut:], np.clip(np.searchsorted(self.s0, s) - 1, 0, len(self.s0) - 2)
        k = np.clip((s - self.s0[i]) / (self.s0[i + 1] - self.s0[i]), 0, 1)
        return D[i] * (1 - k) + D[i + 1] * k


NU = None  # rempli au départ


def dessus(s, t):
    """La hauteur du dessus du pied à cet endroit, 0 dehors."""
    i, j = np.clip(np.asarray(s) - NU.gs[0], 0, len(NU.gs) - 1.001), np.clip(np.asarray(t) - NU.gt[0], 0, len(NU.gt) - 1.001)
    a, b = i.astype(int), j.astype(int)
    u, w, H = i - a, j - b, NU.H
    return (H[a, b] * (1 - w) + H[a, b + 1] * w) * (1 - u) + (H[a + 1, b] * (1 - w) + H[a + 1, b + 1] * w) * u


def section(s, phi, ecart=0.0):
    """Des points du dessus du pied, à `ecart` : `phi` de 0, dedans, à pi, dehors."""
    P = []
    for x, a, e in np.broadcast(s, phi, ecart):
        q = NU.coupe(x)
        p = np.array([np.interp(a, NU.phi, q[:, k]) for k in range(3)])
        c = np.array([p[0], (q[:, 1].min() + q[:, 1].max()) / 2, 4.0])
        d = p - c
        P.append([x, *(p + d / max(np.linalg.norm(d), 1) * e)[1:]])
    return np.array(P)


def chausson(A, fin, boite):
    S = NU.S if fin else NU.S[::2, ::2]
    if boite == "langue":  # rien ne doit percer la chaussure : on ne garde que le dessus, le reste rentre
        S = S[S[:, 0, 0] < 188].copy()
        c = S.mean(1, keepdims=True)
        dedans = 1 - 0.30 * lisse(0.75, 0.2, np.sin(NU.phi[:: 1 if fin else 2]))[None, :, None]
        S = c + (S - c) * np.minimum(dedans, 1 - 0.25 * lisse(150, 180, S[:, :1, :1]))
    fond = np.repeat(S[-1].mean(0)[None], S.shape[1], 0)
    P = np.concatenate([S, (S[-1:] * 0.5 + fond[None] * 0.5) + [2.2, 0, 0], fond[None] + [3.0, 0, 0]])
    a, b = np.meshgrid(np.linspace(0, 1, S.shape[1]), np.linspace(0, 1, len(P)))
    A.grille(P, place(boite, b, a), 7)


# ---- Le bord de la chaussure
def enfiler(pointe, cote=66, talon=68, recul=26, rond=1.0):
    """Une ouverture sans lacets : jusqu'où elle va vers la pointe, la hauteur du bord sur les côtés et au talon."""
    H = HAUT.copy()
    for i in range(33 - 1):
        k = min(i, 32 - i)
        s, t, z = HAUT[i]
        if k >= 5:
            u = (k - 5) / 11
            a, b = largeur(62.0)
            s = 62 + (pointe - 62) * np.sin(u * np.pi / 2) ** (0.85 * rond)
            a, b = largeur(s)
            c, r = (a + b) / 2, (b - a) / 2
            t = c + (1 if i < 16 else -1) * r * 0.80 * np.cos(u * np.pi / 2) ** 0.75
            z = max(cote + (float(dessus(pointe, c)) + 3 - cote) * u ** 2, float(dessus(s, t)) + 3.5)
        else:
            z = talon + (cote - talon) * (k / 5) ** 1.2
        # Large au talon : la chaussette y descend sans mordre le bord
        d = np.array([s - 48, t + 14.0])
        d *= 3.5 * float(lisse(8, 4, np.array([k * 1.0]))[0]) / max(np.linalg.norm(d), 1)
        H[i] = s + d[0], t + d[1], z
    F = FORME.copy()
    for i in range(32):
        k = min(i, 32 - i)
        if k >= 6:
            u = (k - 6) / 10
            F[i, 2:] = [13 * np.sin(u * np.pi), -14 - 6 * u, 6 + (255 - pointe) * 0.40 * u ** 1.5]
    return H, F


def monte(de=28, large=5.0):
    """Le bord de la basket, remonté sur la cheville."""
    H, F = HAUT.copy(), FORME.copy()
    for i in range(32):
        k = min(i, 32 - i)
        q = float(lisse(9.5, 7.0, np.array([k * 1.0]))[0])
        H[i, 2] += de * q * (1.25 if 3 <= k <= 6 else 1)
        c = np.array([48.0, -14.0])
        d = H[i, :2] - c
        H[i, :2] += d / max(np.linalg.norm(d), 1) * large * q * (k < 7)
        F[i, 3] -= de * 0.5 * q
    return H, F


# Le flanc de la semelle, du haut vers le bas : combien il dépasse, sa hauteur, sa place dans l'image. Les pieds restent 16 mm au-dessus du sol
PLATE = [(-2.2, 11.5, 1.0), (2.8, 11.0, 0.93), (3.6, 8.5, 0.82), (3.9, -4, 0.35), (3.6, -11.5, 0.1), (2.0, -15.2, 0.0), (-1.5, -16.0, 0.0)]
EPAISSE = [(-2.0, 21.0, 1.0), (3.0, 20.5, 0.95), (4.6, 17.0, 0.86), (3.6, 8.0, 0.64), (5.6, -1.0, 0.40), (6.8, -9.0, 0.18), (5.0, -14.6, 0.03), (0.5, -16.0, 0.0)]
CORDE = [(-2.0, 8.0, 1.0), (3.4, 7.6, 0.95), (5.6, 3.5, 0.80), (6.2, -4, 0.45), (5.2, -11.0, 0.16), (3.0, -15.0, 0.02), (-1.0, -16.0, 0.0)]
FINE = [(-2.0, 1.5, 1.0), (2.2, 1.0, 0.95), (3.6, -1.5, 0.82), (3.4, -5.5, 0.62), (1.4, -7.0, 0.52), (1.6, -13.0, 0.12), (0.8, -15.6, 0.0), (-2.0, -16.0, 0.0)]
DALLE = [(-9.0, 1.5, 1.0), (-3.0, 5.0, 0.97), (3.6, 5.5, 0.90), (6.2, 2.0, 0.76), (6.6, -6.0, 0.40), (5.4, -13.0, 0.08), (3.0, -15.6, 0.0), (-1.0, -16.0, 0.0)]


class Coupe:
    def __init__(self, bord=None, semelle=PLATE, langue=None, lacets=(8.7, 9.75, 10.8, 11.9, 13.0), noeud=True, pied=False, fermee=True, bout=5.5, brides=()):
        self.H, self.F = bord or (HAUT, FORME)
        self.semelle, self.langue, self.lacets, self.noeud, self.pied, self.fermee, self.bout, self.brides = semelle, langue, lacets, noeud, pied, fermee, bout, brides

    def tige(self, x, v):
        a, b = ch.HAUT, ch.FORME
        ch.HAUT, ch.FORME = self.H, self.F
        P = tige(x, v)
        ch.HAUT, ch.FORME = a, b
        if self.pied:  # jamais sous le pied
            k = lisse(0.35, 0.7, v) * lisse(88, 104, P[:, 0])
            P[:, 2] = np.maximum(P[:, 2], (dessus(P[:, 0], P[:, 1]) + 3.2) * k)
        return P

    def monter(self, fin):
        A = Atelier()
        N, M = (72, 13) if fin else (40, 7)
        x = np.arange(N + 1) * 32 / N
        n = dehors(x)
        n3 = np.concatenate([n, np.zeros((N + 1, 1))], 1)
        u32 = tour(x)
        if self.fermee:
            v = np.linspace(0, 1, M) ** 0.92
            P = np.stack([self.tige(x, np.full(N + 1, k)) for k in v])
            haut = np.concatenate([np.zeros((1, N + 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)]) / 125
            A.grille(P, place("tige", np.repeat(u32[None], M, 0), np.minimum(haut, 1)), 0)
            T = P[-1]
            lacage = (lisse(6.6, 8.2, np.minimum(x, 32 - x)) if self.lacets else lisse(6, 12, np.minimum(x, 32 - x)) * 0.8)[:, None]
            ep, fond = 3.2 * (1 - lacage) + 2.4 * lacage, 32 * (1 - lacage) + 7 * lacage
            if self.pied:
                ep, fond = ep * 0.6, fond * 0.5
            Q = np.stack([T, T - n3 * ep * 0.45 + [0, 0, 1.0] * (1.6 * (1 - lacage) + 0.5 * lacage), T - n3 * ep, T - n3 * (ep + 1.5) - np.array([0, 0, 1.0]) * fond])
            a, w = np.meshgrid(u32, [0.9, 0.95, 0.6, 0.0])
            A.grille(Q, place("doublure", a, w), 4)
        self.dessous(A, x, n, u32)
        if self.pied:
            chausson(A, fin, "langue" if self.fermee else "tige")  # au fond d'une chaussure, on le voit à peine
        if self.langue is not None:
            self.fait_langue(A, fin)
        self.lace(A, fin)
        for b in self.brides:
            b(self, A, fin)
        v, uv, f, genre = A.tout()
        # Dans ce repère, les surfaces de chaussures.py regardent dedans : on les retourne, pour que le jeu en voie l'endroit
        dos = genre[f[:, 0]] < 6
        f[dos] = f[dos][:, ::-1]
        return v, uv, f, genre

    def dessous(self, A, x, n, u32):
        O = boucle(SOL, x)
        s = O[:, 0]
        pointe, bout, talon = lisse(205, 270, s), lisse(225, 262, s), lisse(18, -8, s)
        S, V = [], []
        for o, z, k in self.semelle:
            bas = z < 0
            zz = z + (self.bout * bout + 1.0 * talon if not bas else 9.0 * pointe ** 2 + 3.0 * talon ** 2)
            S.append(np.concatenate([O + n * (o + 1.2 * bout * (not bas))[:, None], zz[:, None]], 1))
            V.append(k)
        a, w = np.meshgrid(u32, V)
        A.grille(np.stack(S), place("flanc", a, w), 1, retourne=True)
        axe = np.stack([np.clip(s, 14, 246), -9 - 13 * lisse(20, 180, np.clip(s, 14, 246)) + 8 * lisse(200, 250, s)], -1)
        def fond(bord, z):
            R = [bord]
            for k in (0.45, 0.95):
                q = bord.copy()
                q[:, :2] = bord[:, :2] * (1 - k) + axe * k
                q[:, 2] = z(q[:, 0])
                R.append(q)
            R = np.stack(R)
            return R, place("dessous", (R[..., 0] + 12) / 290, (R[..., 1] + 78) / 112)
        A.grille(*fond(S[-1], lambda s: -16.0 + 9.0 * lisse(205, 270, s) ** 2 + 3.0 * lisse(18, -8, s) ** 2), 5, retourne=True)
        if not self.fermee:  # on voit la première, sous le pied
            A.grille(*fond(S[0], lambda s: 0.6 + self.bout * lisse(225, 262, s) * 0.6), 5)

    def fait_langue(self, A, fin):
        a, b = (9, 7) if fin else (6, 5)
        y, k = np.linspace(0, 1, a), np.linspace(-1, 1, b)
        m = ligne(self.langue, y)
        d = unit(np.gradient(m, axis=0))
        h = np.stack([d[:, 2], 0 * d[:, 0], -d[:, 0]], -1)
        h = h * np.sign(h[:, 2:3] + 1e-9)
        L = m[:, None] + np.array([0, 1.0, 0]) * ((19 + 5 * y)[:, None] * k)[..., None] - h[:, None] * (np.abs(k) ** 2.2 * 11)[None, :, None]
        L[-1] -= d[-1] * (np.abs(k) ** 2.4 * 9)[:, None]
        L[-2] -= d[-2] * (np.abs(k) ** 2.4 * 3)[:, None]
        u, w = np.meshgrid((k + 1) / 2, y)
        A.grille(L, place("langue", u, w * 0.86), 2, retourne=True)
        dos = np.stack([L[-1], L[-1] + d[-1] * 1.8 - h[-1] * 2.5, L[-1] - h[-1] * 5, L[-3] - h[-3] * 5])
        u, w = np.meshgrid((k + 1) / 2, [0.86, 0.92, 0.97, 1.0])
        A.grille(dos, place("langue", u, w), 2, retourne=True)

    def lace(self, A, fin):
        if not self.lacets:
            return
        nb, t = (9, 6) if fin else (5, 4)
        bord = lambda x: boucle(self.H, np.array([x]))[0]
        haut = unit(np.array([0.55, 0, 0.83]))
        for i in self.lacets:
            e = [self.tige(np.array([i]), np.array([k]))[0] for k in (0.86, 0.95)] + [bord(i)]
            f = [self.tige(np.array([32 - i]), np.array([k]))[0] for k in (0.86, 0.95)] + [bord(32 - i)]
            mil = (e[2] + f[2]) / 2
            pts = [e[0] - haut * 0.8, e[1] + haut, e[2] + haut * 1.6, mil + haut * 3.0, f[2] + haut * 1.6, f[1] + haut, f[0] - haut * 0.8]
            ruban(A, ligne(pts, np.linspace(0, 1, nb)), 6.6, 1.8, haut - np.array([0, 1.0, 0]) * np.linspace(-0.55, 0.55, nb)[:, None] * 0.7, t)
        if self.noeud:
            i = self.lacets[0] - 0.35
            c = (bord(i) + bord(32 - i)) / 2 + [2, 0, 5.5]
            haut = unit(np.array([0.5, 0, 0.87]))
            for g in (1, -1):
                B = [c, c + [3, 12 * g, 4], c + [12, 27 * g, 0], c + [20, 38 * g, -12], c + [23, 40 * g, -17], c + [15, 36 * g, -14], c + [6, 22 * g, -4], c + [2, 9 * g, 0.5], c]
                p = ligne(B, np.linspace(0, 1, 15 if fin else 8))
                ruban(A, p, 6.4, 1.7, haut + np.array([0, 0.35 * g, 0]) + 0 * p, t)
                B = [c + [0, 0, -0.5], c + [10, 8 * g, 1.5], c + [24, 17 * g, -7], c + [38, 25 * g, -17], c + [48, 28 * g, -24]]
                p = ligne(B, np.linspace(0, 1, 9 if fin else 5))
                ruban(A, p, 6.0, 1.7, haut + np.array([0, 0.45 * g, 0]) + 0 * p, t)
            k = np.linspace(-1, 1, 5)
            ruban(A, c + np.array([1.5, 0, 1.0]) + np.array([0, 1.0, 0]) * (k * 5.5)[:, None], 9.5, 6.5, np.repeat(haut[None], 5, 0), 8 if fin else 5, 0.35)


# La place d'une station le long du tour, de 0 à 1 : le dessin ne s'étire pas
_L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(_O, axis=0), axis=1))])
tour = lambda x: np.interp(x, _X, _L / _L[-1])


def bride(s0, s1, places, ep=3.4, ecart=2.6, creux=0.0, bas=-2.0):
    """Une bande qui passe sur le pied, du bord intérieur (s0) au bord extérieur (s1) : `s0`, `s1` = (arrière, avant).
    `places` : sa part de l'image, en travers."""
    def f(c, A, fin):
        m, n = (21, 6) if fin else (13, 4)
        phi = np.linspace(0, np.pi, m)
        q = phi / np.pi
        arriere, avant = s0[0] + (s1[0] - s0[0]) * q, s0[1] + (s1[1] - s0[1]) * q
        arriere = arriere + creux * np.sin(phi)
        def bande(k, e):
            P = section(arriere * (1 - k) + avant * k, phi, e)
            pied = 1 - np.sin(phi) ** 0.5
            P[:, 2] += (bas - 1) * pied
            return P
        rang = [(0.03, ecart - 1.5, 0.0)] + [(k, ecart + ep * (0.55 if k in (0, 1) else 1), 0.04 + 0.92 * k) for k in np.linspace(0, 1, n)] + [(0.97, ecart - 1.5, 1.0)]
        P = np.stack([bande(k, e) for k, e, _ in rang])
        a, w = np.meshgrid(q, [places[0] + (places[1] - places[0]) * k for *_, k in rang])
        A.grille(P, place("bride", w, a), 6)
    return f


def tour_du_talon(z0, z1, jusque, places, ep=3.0):
    """Une bande autour du talon, posée sur la chaussette. `jusque` : où elle s'arrête, vers la pointe."""
    def f(c, A, fin):
        m = 29 if fin else 15
        R = NU.S[:NU.debut + 4].reshape(-1, 3)
        O = np.array([46.0, -16.0])
        bout = np.pi - np.arctan2(24, jusque - O[0])
        a = np.linspace(-bout, bout, m)  # 0 derrière
        def bande(k, e):
            z = z0 + (z1 - z0) * k
            q = R[np.abs(R[:, 2] - z) < 7]
            d = q[:, :2] - O
            b, l = np.arctan2(d[:, 1], -d[:, 0]), np.linalg.norm(d, axis=1)
            rayon = np.array([np.average(l, weights=np.exp(-(((b - x) / 0.16) ** 2)) + 1e-9) for x in a]) + 1.5 + e
            return np.stack([O[0] - np.cos(a) * rayon, O[1] + np.sin(a) * rayon, np.full(m, z) + 10 * (np.abs(a) / bout) ** 3], -1)
        rang = [(0.03, -2.5, 0.0), (0.0, ep * 0.5, 0.04), (0.33, ep, 0.35), (0.67, ep, 0.65), (1.0, ep * 0.5, 0.96), (0.97, -2.5, 1.0)]
        P = np.stack([bande(k, e) for k, e, _ in rang])
        u, w = np.meshgrid((a / bout + 1) / 2, [places[0] + (places[1] - places[0]) * k for *_, k in rang])
        A.grille(P, place("bride", w, u), 6, retourne=True)
    return f


def barrette(s, large, places):
    """La bande cousue sur le mocassin."""
    return bride((s - large / 2 - 4, s + large / 2 - 4), (s - large / 2, s + large / 2), places, 2.0, 5.6, 0, 14)


COUPES = lambda: {
    "basket": Coupe(langue=LANGUE),
    "course": Coupe(semelle=EPAISSE, langue=LANGUE, bout=2.0),
    "montante": Coupe(bord=monte(), langue=np.concatenate([LANGUE, [(89, -19.5, 126)]]), lacets=(7.6, 8.55, 9.5, 10.5, 11.5, 12.6, 13.5)),
    "espadrille": Coupe(bord=enfiler(124, 66, 73), semelle=CORDE, lacets=(), pied=True, bout=4.0),
    "mocassin": Coupe(bord=enfiler(138, 63, 72), semelle=FINE, lacets=(), pied=True, bout=3.0, brides=[barrette(156, 26, (0.05, 0.45))]),
    "charentaise": Coupe(bord=enfiler(114, 70, 76), semelle=FINE, lacets=(), pied=True, bout=3.0),
    "claquette": Coupe(semelle=DALLE, lacets=(), pied=True, fermee=False, brides=[bride((132, 200), (118, 186), (0.02, 0.62), 4.6, 2.8)]),
    "sandale": Coupe(semelle=FINE, lacets=(), pied=True, fermee=False, brides=[
        bride((186, 212), (166, 190), (0.02, 0.24)), bride((158, 182), (150, 174), (0.27, 0.49), 3.2, 4.0),
        tour_du_talon(36, 53, 108, (0.52, 0.70)), bride((103, 121), (101, 119), (0.74, 0.94), 3.0, 3.4)]),
}


# ---- Le relief, l'ombre et les zones : 0 le bout, 1 le talon, 2 le renfort des lacets ou le plateau du mocassin
class Dessin:
    def __init__(self, nom, c, v, uv, f, genre, N):
        self.N = N
        n = normales(v / 1000, f, np.unique(np.round(v, 2), axis=0, return_inverse=True)[1].ravel())
        self.T = T = Toile(v / 1000, f, uv, n, N)
        self.g = genre[f[T.t, 0]]
        self.s, self.t, self.z = (T.donner(v[:, i]) for i in range(3))
        self.X, self.Y = (T.ou % N + 0.5) / N * COTE, (1 - (T.ou // N + 0.5) / N) * COTE
        x, y, w, h = BOITES["tige"]
        self.x = np.interp((self.X - x) / w, _L / _L[-1], _X)
        self.cote, self.m = np.minimum(self.x, 32 - self.x), (self.Y - y) * 1000
        self.H, self.clair, self.zone = np.zeros(len(self.g)), np.ones(len(self.g)), np.zeros((len(self.g), 3))
        self.grain, self.taches = bruit(T.P, 700, 3, 2), bruit(T.P, 60, 4, 3)
        # La distance au bord d'en haut, le long de la tige
        if c.fermee:
            k = np.linspace(0, 32, 257)
            P = np.stack([c.tige(k, np.full(257, a)) for a in np.linspace(0, 1, 25)])
            self.haut = np.interp(self.x, k, np.linalg.norm(np.diff(P, axis=0), axis=2).sum(0)) - self.m
        self.c, self.nom = c, nom

    def piqure(self, d, ou, pas=2.6):
        fil = np.sin((self.s + self.t * 0.9 + self.z * 0.8) * 2 * np.pi / pas)
        k = np.exp(-((d / 0.55) ** 2)) * ou
        self.H += k * (0.00022 * (fil > -0.2) - 0.00012)
        self.clair *= 1 - 0.10 * k

    def piece(self, d, ou, zone=None, double=False, haut=0.00055):
        """Une pièce cousue par-dessus : `d` la distance à son bord, positive dedans."""
        self.H += np.where(ou, haut * lisse(-0.5, 0.5, d) - 0.00022 * np.exp(-((d / 0.8) ** 2)), 0)
        self.clair *= 1 - 0.40 * np.exp(-(((d + 0.4) / 0.7) ** 2)) * ou
        self.piqure(d - 2.6, ou)
        if double:
            self.piqure(d - 5.0, ou)
        if zone is not None:
            self.zone[:, zone] = np.maximum(self.zone[:, zone], lisse(-0.4, 0.4, d) * ou)

    def plis(self, force=1.0):
        ou = (self.g == 0) * lisse(18, 32, self.m) * lisse(1, 6, self.haut)
        for a, prof in ((176, 0.9), (186, 1.0), (195, 0.8), (204, 0.5)):
            w = self.s - a - 5 * np.sin((self.t + 20) / 22 + a) - 2.5 * self.taches
            self.H -= ou * 0.00045 * prof * force * np.exp(-((w / 2.2) ** 2))

    def bord(self, large=9.0, zone=None):
        if self.c.fermee:
            self.piece(large - self.haut, self.g == 0, zone, haut=0.0003)

    def oeillets(self):
        P = np.stack([self.s, self.t, self.z], -1)
        for i in self.c.lacets:
            for q in (i, 32 - i):
                d = np.linalg.norm(P - self.c.tige(np.array([q]), np.array([0.885]))[0], axis=1)
                d = np.where(self.g == 0, d, 9.0)
                self.H += 0.0005 * np.exp(-(((d - 2.2) / 0.6) ** 2))
                self.clair *= 1 - 0.85 * lisse(1.8, 1.4, d)

    def lacee(self, bout=218, talon=40):
        ou = self.g == 0
        self.piece(-(bout + 9 * ((self.t + 20) / 48) ** 2 - self.s), ou, 0)
        self.piece(talon - 16 * lisse(18, 62, self.z) - self.s, ou, 1)
        self.piece(17 + 6 * lisse(13.2, 16, self.cote) - self.haut - 30 * lisse(8.4, 6.6, self.cote), ou, 2)
        self.oeillets()

    def fini(self, sortie, h):
        T, g = self.T, self.g
        self.H += (g == 3) * 0.00025 * np.sin((self.X + self.Y) * 1000 * np.pi / 1.1) * np.sin((self.X - self.Y) * 1000 * np.pi / 1.1)
        if self.c.pied:
            k = g == 7
            self.H += k * 0.00016 * np.sin((self.Y * 1000) * 2 * np.pi / 2.2)
            self.clair *= 1 - 0.10 * k * (np.sin((self.Y * 1000) * 2 * np.pi / 2.2) < -0.2)
            if self.c.fermee:  # au fond de la chaussure
                self.clair *= np.where(k, 0.45 + 0.55 * lisse(56, 70, self.z), 1)
        k = g == 5
        chevrons = np.abs(((self.s + 1.1 * np.abs(((self.t + 100) % 24) - 12)) % 9) - 4.5)
        self.H += k * (self.z < -5) * 0.0012 * lisse(1.4, 2.6, chevrons)
        self.H += (g == 0) * (0.00003 * self.grain + 0.00012 * self.taches)
        fin = T.image(self.H)
        creux = np.clip((flou_dans(fin, T.masque, 5) - fin).ravel()[T.ou] / 0.0004, 0, 1)
        ombre = self.clair * (1 - 0.30 * creux) * np.where(g == 4, 0.5, 1) * np.where(g == 2, lisse(48, 100, self.z) * 0.6 + 0.4, 1) * np.where(g == 1, 0.86 + 0.14 * lisse(-16, -6, self.z), 1)
        ombre = ombre * np.where((g == 0) & (self.m < 6), 0.80 + 0.20 * lisse(0, 6, self.m), 1)
        N = self.N
        un = lambda im: im[N // 2:]  # le pied gauche, à l'étage, a le même dessin : le jeu lit cette moitié deux fois
        im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
        os.makedirs(sortie, exist_ok=True)
        im(un(remplir(T.image(T.relief(self.H)), T.masque)) * 0.5 + 0.5).resize((1536, 768), Image.LANCZOS).save(f"{sortie}/{h}_relief.webp", quality=82, method=6)
        im(un(remplir(T.image(ombre), T.masque)) * 0.94).resize((1024, 512), Image.LANCZOS).save(f"{sortie}/{h}_ombre.webp", quality=72, method=6)
        im(un(remplir(T.image(self.zone), T.masque))).resize((1024, 512), Image.LANCZOS).quantize(32).convert("RGB").save(f"{sortie}/{h}_zones.webp", lossless=True, quality=100, method=6)


def d_basket(D):
    D.lacee()
    D.plis()
    k, y = D.g == 1, (D.Y - BOITES["flanc"][1]) / BOITES["flanc"][3]
    D.H -= k * 0.0004 * (np.exp(-(((y - 0.72) / 0.03) ** 2)) + np.exp(-(((y - 0.20) / 0.03) ** 2)))
    D.H += k * 0.00018 * (np.sin(D.X * 1000 * 2 * np.pi / 2.3) > 0) * lisse(0.55, 0.45, y) * lisse(0.18, 0.24, y)


def d_course(D):
    ou = D.g == 0
    # La maille aérée, puis les renforts soudés
    D.H += ou * 0.00022 * np.sin(D.X * 1000 * 2 * np.pi / 2.6) * np.sin(D.Y * 1000 * 2 * np.pi / 2.6 + (np.sin(D.X * 1000 * np.pi / 2.6) > 0) * np.pi)
    D.clair *= 1 - 0.10 * ou * (np.sin(D.X * 1000 * 2 * np.pi / 2.6) * np.sin(D.Y * 1000 * 2 * np.pi / 2.6) > 0.4)
    D.lacee(228, 46)
    D.plis(0.5)
    k = D.g == 1
    for a, b in ((0.0, 0.0), (6.0, 1.3)):
        w = D.z - a - 3.2 * np.sin(D.s / 17 + b) - 2
        D.H -= k * 0.0009 * np.exp(-((w / 1.0) ** 2))
        D.clair *= 1 - 0.25 * k * np.exp(-((w / 1.0) ** 2))
    D.H -= k * 0.0012 * (np.abs(((D.s + 200) % 13) - 6.5) < 1.2) * (D.z < -11)


def d_montante(D):
    D.lacee(212, 30)
    D.plis()
    k, y = D.g == 1, (D.Y - BOITES["flanc"][1]) / BOITES["flanc"][3]
    D.H -= k * 0.0005 * np.exp(-(((y - 0.62) / 0.03) ** 2))
    D.H += k * 0.0004 * lisse(0.35, 0.5, np.sin(D.X * 1000 * 2 * np.pi / 5)) * (y < 0.5) * lisse(190, 215, D.s)


def d_espadrille(D):
    ou = D.g == 0
    toile = np.sin(D.X * 1000 * 2 * np.pi / 1.7) * np.sin(D.Y * 1000 * 2 * np.pi / 1.7)
    D.H += ou * 0.00010 * toile
    D.bord(7)
    # La corde tressée, et le point qui la tient à la toile
    k = D.g == 1
    y = (D.Y - BOITES["flanc"][1]) * 1000
    brin = np.abs(np.sin((D.X * 1000 + np.where((y // 10) % 2 > 0, 1, -1) * (y % 10) * 0.7) * np.pi / 5.0))
    rang = np.abs(np.sin(y * np.pi / 10))
    D.H += k * 0.0016 * brin ** 0.6 * (0.35 + 0.65 * rang)
    D.clair *= 1 - k * 0.45 * np.maximum(lisse(0.35, 0.0, brin), lisse(0.3, 0.0, rang))
    p = np.abs(((D.X * 1000 + D.m * 0.8) % 9) - 4.5)
    fil = ou * lisse(1.3, 0.6, p) * lisse(8.5, 7.5, D.m)
    D.H += 0.0007 * fil
    D.zone[:, 0] = np.maximum(D.zone[:, 0], fil)
    D.piece(34 - 10 * lisse(18, 60, D.z) - D.s, ou, 1, haut=0.0003)


def d_mocassin(D):
    ou = D.g == 0
    # Le plateau : une couture roulée, tout autour du dessus
    a, b = largeur(D.s)
    c, r = (a + b) / 2, (b - a) / 2
    d = np.minimum(r * 0.60 - np.abs(D.t - c), 232 - 26 * (np.abs(D.t - c) / np.maximum(r, 1)) ** 2 - D.s)
    d = np.where(ou & (D.s > 96) & (D.z > 20), d, -20)
    D.H += 0.0016 * np.exp(-((d / 1.7) ** 2))
    D.H -= 0.0005 * np.exp(-(((np.abs(d) - 3.2) / 0.9) ** 2)) * (d > -10)
    D.clair *= 1 - 0.35 * np.exp(-(((np.abs(d) - 2.8) / 0.8) ** 2)) * (d > -10)
    fronce = np.sin((D.s * 0.8 + D.t * 0.9 * np.sign(D.t - c)) * 2 * np.pi / 5.5)
    D.H += 0.0006 * fronce * np.exp(-(((d + 4) / 3.5) ** 2)) * (d > -14)
    D.zone[:, 2] = lisse(-0.4, 0.4, d)
    D.bord(6)
    D.piece(30 - 10 * lisse(18, 60, D.z) - D.s, ou, 1, haut=0.0003)
    D.plis(0.7)
    k = D.g == 6
    x, y, w, h = BOITES["bride"]
    q = (D.Y - y) / h
    p = (D.X - x) / w
    D.piqure(np.where(k, (np.minimum(p - 0.05, 0.45 - p) * w * 1000) - 3.5, 9), k)
    # La fente de la bande : une demi-lune
    f = np.hypot((q - 0.5) * h * 1000 / 1.7, (p - 0.25) * w * 1000 * 1.2)
    D.H -= k * 0.0014 * lisse(5.0, 4.0, f)
    D.clair *= 1 - 0.75 * k * lisse(5.0, 4.2, f)
    k = D.g == 1
    D.H -= k * 0.0006 * (np.abs(((D.X * 1000) % 2.6) - 1.3) < 0.5) * (D.z > -5)


def d_charentaise(D):
    ou = D.g == 0
    D.H += ou * (0.00025 * D.grain + 0.00020 * np.sin((D.X * 1000 + D.Y * 1000) * 2 * np.pi / 2.0))
    D.bord(8, 0)
    D.piece(34 - 8 * lisse(18, 60, D.z) - D.s, ou, 1, haut=0.0003)


def d_claquette(D):
    k = D.g == 6
    x, y, w, h = BOITES["bride"]
    p = (D.X - x) / w
    bord = np.minimum(p - 0.02, 0.62 - p) * w * 1000
    D.piqure(np.where(k, bord - 5.5, 9), k)
    D.H += k * 0.0004 * lisse(3.4, 4.4, bord)
    D.H += k * 0.00008 * D.grain
    k = (D.g == 5) & (D.z > -5)  # les picots de la première
    D.H += k * 0.0008 * lisse(0.4, 0.8, np.sin(D.s * 2 * np.pi / 5) * np.sin(D.t * 2 * np.pi / 5))
    k = D.g == 1
    for z in (-3, -8):
        D.H -= k * 0.0009 * np.exp(-(((D.z - z) / 0.8) ** 2))


def d_sandale(D):
    k = D.g == 6
    x, y, w, h = BOITES["bride"]
    p, q = (D.X - x) / w, (D.Y - y) / h
    for a, b in ((0.02, 0.24), (0.27, 0.49), (0.52, 0.70), (0.74, 0.94)):
        d = np.minimum(p - a, b - p) * w * 1000
        D.piqure(np.where(k, d - 2.8, 9), k * (d > 0))
    # La boucle, dehors, sur la bride du cou-de-pied : un cadre et son ardillon
    d = np.maximum(np.abs(q - 0.72) * h * 1.35 * 1000 - 8, np.abs(p - 0.84) * w * 1000 - 11)
    cadre = k * lisse(1.9, 1.2, np.abs(d))
    ard = k * lisse(1.3, 0.7, np.abs(p - 0.84) * w * 1000) * (np.abs(q - 0.72) * h * 1350 < 9)
    D.H += 0.0016 * np.maximum(cadre, ard)
    D.clair *= 1 - 0.45 * k * np.exp(-(((np.abs(d) - 2.6) / 0.8) ** 2))
    D.zone[:, 2] = np.maximum(cadre, ard)
    D.H += k * 0.0001 * D.grain
    k = D.g == 1
    D.H -= k * 0.0006 * (np.abs(((D.X * 1000) % 3.2) - 1.6) < 0.5) * (D.z > -5)


DESSINS = {"basket": d_basket, "course": d_course, "montante": d_montante, "espadrille": d_espadrille, "mocassin": d_mocassin, "charentaise": d_charentaise, "claquette": d_claquette, "sandale": d_sandale}


def table(V, piece, peau=None):
    """Ce que suit chaque point : trois points de la `piece` du jeu, puis trois de la peau. `peau` : la part de celle-ci."""
    peau = np.zeros(len(V)) if peau is None else peau
    a, b = Lu(JEU + "pieds.bin"), Lu(JEU + "corps.bin")
    qui, part = [], []
    for Q, k in ((a.reels(piece + ".points") @ C, 1 - peau), (b.reels("peau.points") @ C, peau)):
        ok = np.flatnonzero(Q[:, 2] < 0.6)
        i, w = np.zeros((len(V), 3), int), np.zeros((len(V), 3))
        for u in range(0, len(V), 2000):
            p = V[u:u + 2000]
            j, d = proches(p, Q[ok], 10)
            j = ok[j]
            d = d + 0.05 * (Q[j][..., 0] * p[:, :1] < 0)  # le même pied
            o = np.argsort(d, 1)[:, :3]
            i[u:u + 2000], e = np.take_along_axis(j, o, 1), 1 / (np.take_along_axis(d, o, 1) + 2e-4)
            w[u:u + 2000] = e / e.sum(1, keepdims=True)
        qui.append(i), part.append(w * k[:, None])
    return np.concatenate(qui, 1), np.concatenate(part, 1)


def les_deux(pied, p, uv, f, w, decale):
    """Le pied droit, puis le gauche à sa place sur la feuille."""
    vg, fg, wg = pied.gauche(p, f, w)
    V, F = np.concatenate([p, vg]), np.concatenate([f, fg + len(p)])
    soude = np.unique(np.round(V, 5), axis=0, return_inverse=True)[1].ravel()
    return SimpleNamespace(v=V, n=normales(V, F, soude), uv=np.concatenate([uv, uv + np.array(decale) / COTE]), faces=F, poids=np.concatenate([w, wg]), cousu={})


def chaussure(nom, pied, sortie, N=2048):
    c = COUPES[nom]
    v, uv, f, genre = c.monter(True)
    D = Dessin(nom, c, v, uv, f, genre, N)
    DESSINS[nom](D)
    D.fini(sortie, "pieds-" + nom)
    h = les_deux(pied, pied.monde(v), uv, f, poids(v), (0, ETAGE))
    # Où viser : le milieu du côté de dehors, celui de dedans, le talon, la pointe, sur la feuille
    x, w = BOITES["tige"][0], BOITES["tige"][2]
    ou = lambda i: round(float(x + w * tour(np.array([i]))[0]), 4)
    reperes = {"dehors": ou(25.6), "dedans": ou(6.4), "talon": ou(0), "pointe": ou(16), "etage": ETAGE}
    paquet("pieds-" + nom, h, h.v, h.n, sortie, BOITES, reperes, table(h.v, "chaussures"), COTE)


# ---- Les chaussettes : la même maille, de plusieurs hauteurs
CHAUSSETTES = {"socquette": (0.118, 9), "basse": (0.165, 12), "haute": (0.415, 30)}


def chaussette(nom, sq, pied, sortie, N=1024):
    haut, rangs = CHAUSSETTES[nom]
    p, uv, f, w = ch.chaussette(sq, pied, haut, 40, rangs)
    # Sur la feuille : 30 cm de tour, la hauteur vraie. Le dehors du pied droit est aux trois quarts
    y = np.r_[0.94, 1.0, 1 - np.linspace(0, 1, rangs)]
    y = np.repeat(y, 41)
    uv = np.stack([0.02 + 0.30 * uv[:, 0], 0.02 + (haut - 0.03) * uv[:, 1]], -1) / COTE
    X, Y = np.meshgrid((np.arange(N) + 0.5) / N * COTE, (N - np.arange(N) - 0.5) / N * COTE)
    v = (Y - 0.02) / (haut - 0.03)
    cote = np.sin(X * 2 * np.pi / 0.0050)
    bord = lisse(haut - 0.030, haut - 0.027, Y + 0.03 - 0.02)
    H = 0.0008 * np.clip(cote * 1.4, -1, 1) * (0.55 + 0.45 * bord) + 0.0001 * np.sin(Y * 2 * np.pi / 0.0022)
    m = COTE / N
    dx, dy = np.gradient(H, axis=1) / m, -np.gradient(H, axis=0) / m
    n = unit(np.stack([-dx, -dy, np.ones_like(dx)], -1))
    ombre = 1 - 0.20 * lisse(0.0, -0.9, cote) * (0.6 + 0.4 * bord)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    h = "chaussette-" + nom
    im(n * 0.5 + 0.5).save(f"{sortie}/{h}_relief.webp", quality=80, method=6)
    im(ombre * 0.95).save(f"{sortie}/{h}_ombre.webp", quality=60, method=6)
    im(np.stack([bord, 0 * bord, 0 * bord], -1)).resize((256, 256)).save(f"{sortie}/{h}_zones.webp", lossless=True, quality=100, method=6)
    d = les_deux(pied, p, uv, f, w, (0.34, 0))
    boites = {"droite": (0.02, 0.02, 0.30, haut - 0.03), "gauche": (0.36, 0.02, 0.30, haut - 0.03)}
    paquet(h, d, d.v, d.n, sortie, boites, {"dehors": 0.75, "dedans": 0.25}, table(d.v, "chaussettes", lisse(0.14, 0.20, d.v[:, 2])), COTE)


if __name__ == "__main__":
    sortie, noms = sys.argv[1], sys.argv[2:]
    sq = Squelette()
    pied = Pied(sq)
    NU = Nu(sq, pied)
    COUPES = COUPES()
    noms = noms or [*COUPES, *CHAUSSETTES]
    for nom in noms:
        chaussette(nom, sq, pied, sortie) if nom in CHAUSSETTES else chaussure(nom, pied, sortie)

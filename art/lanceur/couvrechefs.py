"""Les autres chapeaux et lunettes de la garde-robe, sur le même tour de tête que chapeaux.py : casquette à l'envers ou de travers, à
filet, à hélice, chapeaux de paille, canotier, capeline, bonnet, casquette de papé, bandana, couronne, et huit formes de lunettes.
Leur image n'a ni couleur ni logo : le jeu les peint (lib/garde-robe-tete.mjs, lib/peinture-tete.js) sur les bandes de `Feuille.patron`.
Chaque chapeau rend ses pièces : { nom: (maillage, matière) }. La première, « chapeau », est celle qui se peint."""
import numpy as np
from chapeaux import Tour, grain, longueur, ondule, tours
from pieces import Feuille, coller, devant, nappe, piqure, souder, tube
from sculpte import bruit, courbe, lisse
from squelette import unit
from texture import bruit_blanc

TISSU = {"matiere": "tissu"}


def rosace(F, colonnes, R, y0=262, cote=250):
    """Où lire le dessus rond, peint à plat dans un carré de `cote` points."""
    a = tours(colonnes)[None]
    m = cote / 2
    return lambda q: ((m + np.sin(a) * q * m / 1.06) / F.L, 1 - (y0 + m + np.cos(a) * q * m / 1.06) / F.H)


def visiere(T, F, a, base, avance, ouvre, tourne, y0, courbe_=2.2, chute=0.13, bord=0.016, vers_=0.26, pique=(0.0035, 0.012, 0.0205, 0.029, 0.0375, 0.046), epais=0.0012):
    """Une visière cousue sur le rayon `base`, au milieu de l'azimut `tourne`."""
    t = np.linspace(-1, 1, 25)[None]
    b = t * np.radians(ouvre)
    r1 = np.interp((b + tourne + np.pi) % (2 * np.pi) - np.pi, a, base) - 0.0004
    long = avance * np.sqrt(np.clip(1 - np.abs(t) ** 2.8, 0, 1))
    k = np.linspace(0, 1, 6)[:, None]
    vers = unit(np.stack([vers_ * t, -np.ones_like(t)], -1))
    x, y = np.sin(b) * r1 + vers[..., 0] * long * k, -np.cos(b) * r1 + vers[..., 1] * long * k
    x, y = np.cos(tourne) * x - np.sin(tourne) * y, np.sin(tourne) * x + np.cos(tourne) * y
    z = 0.002 - chute * long * k - bord * t ** 2 * k ** 0.8 - courbe_ * (long * k) ** 2
    lame = lambda d: T.o + x[..., None] * T.x + y[..., None] * T.y + (z + d)[..., None] * T.z

    def dessin(s, u):
        q, clair = grain(s, 9)
        for m in pique:
            p, o = piqure(u - m, s, 0.0055, 0.0014)
            q, clair = q + p, clair * o
        return q, clair * 0.95, 1.0, 0.0
    F.bande(0, y0, 512, 512, (0.19, avance), dessin, nom="visiere")
    U, V = 0.5 + 0.5 * t, (512 - y0 - (510 - y0) * k) / 512
    return coller(nappe(lame(epais), U, V, T.o - T.z * 9), nappe(lame(-epais), U, V, T.o + T.z * 9), nappe(np.stack([lame(epais)[-1], lame(-epais)[-1]]), U, np.full((1, 1), 1 / 512), T.o))


def calotte(T, F, colonnes, serre, H, dessin, y1=250, plein=0.92, haut_devant=0.0, creux=(0.50, 0.62), D=6, bouton=True):
    """Une calotte cousue en pans, du tour de tête au sommet."""
    a = tours(colonnes)
    r0 = T.crane(a, 0.0) + serre
    q = np.linspace(0, 1, 11)
    av = np.clip(np.cos(a), 0, 1)
    hs = H * np.sin(q * np.pi / 2)[:, None] ** (plein - haut_devant * av[None])
    r = r0[None] * (np.cos(q[:-1] * np.pi / 2) ** np.linspace(*creux, 10))[:, None] * (1 + 0.02 * av[None] ** 2)
    r = np.maximum(r, T.crane(a[None], np.minimum(hs[:-1], T.sommet - 0.002)) + 0.0032)
    P = np.concatenate([T.monde(a[None], r, hs[:-1]), np.broadcast_to(T.o + T.z * H, (1, colonnes + 1, 3))])
    P[:, -1] = P[:, 0]
    s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    tour, haut = longueur(P[0]), s_[-1]
    face = longueur(P[0, colonnes // 2 - D:colonnes // 2 + D + 1])
    F.tour(0, y1, tour, face, haut, lambda s, u: dessin(s, u, tour, haut), nom="tour")
    x = souder(nappe(P, devant(colonnes, D)[None], 1 - (y1 - y1 * s_[:, None] / haut) / F.H, T.o + T.z * 0.03))
    if bouton:
        x = coller(x, tube(T.o + np.outer([H - 0.002, H + 0.0022, H + 0.0034], T.z), [0.0062, 0.0058, 0.0030], 9, u=0.02, v=1 - 3 / F.H))
    return x, a, r[0]


def pans(filet):
    """Six pans cousus. `filet` : les quatre de derrière sont en maille ajourée."""
    def dessin(s, u, tour, haut):
        h, clair = grain(s, 31)
        pan = tour / 6
        d = np.abs((s % pan) - pan / 2)
        fente = np.exp(-((d / 0.0011) ** 2))
        if filet:
            x, y = (s / 0.0032 + (np.floor(u / 0.0028) % 2) * 0.5) % 1 - 0.5, (u / 0.0028) % 1 - 0.5
            trou = lisse(0.40, 0.26, np.hypot(x, y)) * lisse(tour / 6 + 0.004, tour / 6 + 0.006, np.abs(s - tour / 2)) * lisse(0.012, 0.014, u) * (1 - fente)
            h, clair = h - 0.0007 * trou, clair * (1 - 0.62 * trou)
        else:
            e = np.hypot((s % pan) - pan * 0.98 * (s % pan > pan / 2), u - haut * 0.56)
            h, clair = h + 0.0008 * np.exp(-(((e - 0.0038) / 0.0013) ** 2)), clair * (1 - 0.75 * lisse(0.0032, 0.0018, e))
            p, o = piqure(d - 0.0034, u)
            h, clair = h + p, clair * o
        p, o = piqure(u - 0.0060, s)
        return h - 0.0006 * fente + p, clair * o * (1 - 0.35 * fente), 1.0, 0.0
    return dessin


def casquette(c, dossier, tourne=0.0, filet=False, avance=0.070, helice=False, colonnes=64):
    """La casquette, sa visière à l'azimut `tourne`. À filet, sa façade est plus haute et plus droite."""
    T = Tour(c, 0.050, 0.006)
    F = Feuille(512, 512)
    H = T.sommet + (0.017 if filet else 0.011)
    dos = abs(tourne) > 2
    x, a, base = calotte(T, F, colonnes, 0.0036, H, pans(filet), haut_devant=0.0 if dos else 0.16 * filet)
    x = coller(x, visiere(T, F, a, base, avance, 66, tourne, 258, chute=0.13 if not dos else 0.42, courbe_=2.2 if not dos else 0.5))
    F.ecrire(dossier, "chapeau")
    out = {"chapeau": (x, TISSU)}
    if helice:
        s = T.o + T.z * (H + 0.002)
        out["tige"] = (coller(tube(s + np.outer([0, 0.010, 0.020, 0.024], T.z), [0.0026, 0.0020, 0.0020, 0.0020], 8), tube(s + np.outer([0.022, 0.0245, 0.028, 0.030], T.z), [0.0030, 0.0058, 0.0052, 0.0016], 10)), {"matiere": "dur", "couleur": "#d9b23a", "fixe": 1})
        k, w = np.linspace(0, 1, 9)[:, None], np.linspace(-1, 1, 5)[None]
        for n, sens, teinte in (("pale", 1, "#c22a35"), ("pale2", -1, "#3f8f5a")):
            d = sens * unit(T.x * 0.92 + T.y * 0.39)
            e = np.cross(T.z, d)
            large = 0.0095 * np.sin(np.pi * np.clip(0.10 + 0.86 * k, 0, 1)) ** 0.55
            P = s + T.z * 0.0255 + (0.004 + 0.050 * k)[..., None] * d + (w * large)[..., None] * e + (w * large * 0.55)[..., None] * T.z
            out[n] = (coller(nappe(P + 0.0006 * T.z, 0.5 + 0 * w, 0.5 + 0 * k, s - T.z * 9), nappe(P - 0.0006 * T.z, 0.5 + 0 * w, 0.5 + 0 * k, s + T.z * 9)), {"matiere": "dur", "couleur": teinte, "fixe": 1})
    return out


def tresse(pas=0.0062):
    """De la paille tressée en rangs."""
    def dessin(s, t):
        rang = np.floor(t / pas)
        y = (t / pas) % 1 - 0.5
        x = (s / 0.0052 + rang * 0.5 + 0.55 * y) % 1 - 0.5
        brin = np.cos(np.pi * x) ** 0.7 * np.cos(np.pi * y) ** 0.5
        n = bruit_blanc(512, 77, 2, 40)[:s.shape[0], :s.shape[1]]
        return 0.0010 * brin, 0.66 + 0.34 * brin + 0.05 * n, 1.0, 0.0
    return dessin


def feutre_(gros=0.00025):
    """Du feutre : un grain très fin, sans fil."""
    def dessin(s, t):
        n = bruit_blanc(512, 78, 2, 6)[:s.shape[0], :s.shape[1]]
        return 0.3 * gros * n, 0.955 + 0.03 * n, 1.0, 0.0
    return dessin


def plisse(pas=0.011):
    """Une toile froncée, des plis debout."""
    def dessin(s, t):
        x = np.abs((s / pas) % 1 - 0.5) * 2
        k = lisse(0.040, 0.052, t)
        return 0.0016 * k * (1 - x ** 2), 0.97 - 0.30 * k * x ** 3, 1.0, 0.0
    return dessin


def a_bord(c, dossier, plan, H, profil, bord, pente, ondes=0.0, releve=0.0, creux=0.0, colonnes=64, dessin=None, plat=False, pas=0.0062, serre=0.0045):
    """Un chapeau à bord. `profil` : [(hauteur, rayon)] en parts de la calotte ; `bord` : sa largeur devant et sur les côtés ; `pente` :
    de combien il tombe ; `ondes` : sa souplesse ; `releve` : ses côtés remontés ; `creux` : le pli du sommet."""
    T = Tour(c, *plan)
    a = tours(colonnes)
    paille = dessin or tresse(pas)
    r0 = T.crane(a, 0.0) + serre
    H = T.sommet + H
    hs, k = np.array(profil).T
    hs = hs * H
    r = np.maximum(r0[None] * k[:, None], T.crane(a[None], np.minimum(hs, T.sommet - 0.002)[:, None]) + 0.004)
    corps = T.monde(a[None], r, hs[:, None])
    q = np.array([1, 0.72, 0.42, 0.18, 0.0])[:, None]
    bosse = 0.0 if plat else 0.006
    dessus = T.monde(a[None], r[-1][None] * q, H + bosse * (1 - q ** 2) - creux * np.exp(-((np.sin(a)[None] * q) / 0.35) ** 2) * (1 - q ** 4) * (0.55 + 0.45 * np.cos(a)[None] * q))
    b = np.linspace(0, 1, 9)[:, None]
    large = (bord[0] * np.clip(np.cos(a), 0, 1) ** 2 + bord[1] * np.sin(a) ** 2 + bord[2] * np.clip(-np.cos(a), 0, 1) ** 2)[None]
    chute = -np.tan(np.radians(pente)) * b * large + releve * np.sin(a)[None] ** 4 * b ** 2 + ondes * ondule(a, 3.2, 11)[None] * b ** 1.4 - 0.10 * ondes * b ** 2
    aile = lambda d: T.monde(a[None], r0[None] + 0.0006 + b * large, 0.001 + chute + d)
    F = Feuille(512, 512)
    tour, R, D = longueur(corps[0]), float(r[-1].mean()), 6
    face = longueur(corps[0, colonnes // 2 - D:colonnes // 2 + D + 1])
    l = float(large.mean())
    F.tour(0, 170, tour, face, H, paille, nom="tour")

    def rond(s, t):
        x, y = s - 1.06 * R, t - 1.06 * R
        d = np.hypot(x, y)
        return paille(np.arctan2(y, x) * np.maximum(np.round(d / 0.012) * 0.012, 0.006), d)
    F.bande(0, 176, 512, 256, (tour * 1.35, l), lambda s, t: paille(s, l - t), nom="bord")
    F.bande(0, 262, 250, 512, (2.12 * R, 2.12 * R), rond, nom="dessus")
    F.ecrire(dossier, "chapeau")
    u, lire = 0.5 + a[None] / (2 * np.pi), rosace(F, colonnes, R)
    v = 1 - 177 / 512 - (1 - b) * 0 - b * 78 / 512
    x = coller(nappe(corps, devant(colonnes, D)[None], 1 - 170 / 512 + hs[:, None] / H * 170 / 512, T.o + T.z * 0.04), nappe(dessus, *lire(q), T.o - T.z * 9))
    e = 0.0014
    x = souder(x)
    ailes = coller(nappe(aile(e), u, v, T.o - T.z * 9), nappe(aile(-e), u, v, T.o + T.z * 9), nappe(np.stack([aile(e)[-1], aile(-e)[-1]]), u, np.full((1, 1), 1 - 254 / 512), T.o))
    return {"chapeau": (coller(x, ailes), {**TISSU, "rugueux": 0.8, "duvet": 0.05, "force": 0.0})}


def paille(c, d):
    return a_bord(c, d, (0.052, 0.012), 0.022, [(0, 1), (0.10, 1.0), (0.35, 0.985), (0.62, 0.95), (0.84, 0.89), (0.95, 0.80), (1, 0.68)], (0.062, 0.066, 0.058), 10, 0.004, 0.018, 0.012)


def canotier(c, d):
    return a_bord(c, d, (0.060, 0.030), 0.012, [(0, 1), (0.06, 1.0), (0.5, 1.0), (0.93, 0.995), (1, 0.97)], (0.052, 0.050, 0.052), 0, plat=True, pas=0.0052)


def capeline(c, d):
    return a_bord(c, d, (0.050, 0.004), 0.014, [(0, 1), (0.14, 1.0), (0.42, 0.975), (0.68, 0.92), (0.88, 0.82), (1, 0.66)], (0.105, 0.115, 0.110), 14, 0.022, pas=0.0046)


def feutre(c, d):
    return a_bord(c, d, (0.052, 0.012), 0.020, [(0, 1), (0.10, 1.0), (0.40, 0.965), (0.70, 0.93), (0.90, 0.87), (0.97, 0.80), (1, 0.70)], (0.056, 0.050, 0.050), 6, 0.002, 0.016, 0.026, dessin=feutre_())


def melon(c, d):
    return a_bord(c, d, (0.056, 0.020), 0.018, [(0, 1), (0.15, 1.01), (0.40, 1.0), (0.62, 0.95), (0.80, 0.85), (0.92, 0.70), (1, 0.48)], (0.040, 0.038, 0.040), 2, releve=0.016, dessin=feutre_())


def hautdeforme(c, d):
    return a_bord(c, d, (0.058, 0.024), 0.078, [(0, 1), (0.08, 1.0), (0.35, 0.965), (0.65, 0.965), (0.90, 1.01), (0.98, 1.03), (1, 1.0)], (0.046, 0.044, 0.046), 2, releve=0.018, plat=True, dessin=feutre_(0.00012))


def sombrero(c, d):
    return a_bord(c, d, (0.054, 0.016), 0.060, [(0, 1), (0.12, 1.0), (0.35, 0.93), (0.60, 0.80), (0.82, 0.64), (0.95, 0.50), (1, 0.38)], (0.140, 0.150, 0.145), -7, 0.004, 0.012, pas=0.0070)


def toque(c, d):
    return a_bord(c, d, (0.056, 0.018), 0.074, [(0, 1), (0.10, 1.0), (0.27, 1.0), (0.33, 1.05), (0.50, 1.16), (0.72, 1.23), (0.90, 1.18), (0.97, 1.05), (1, 0.86)], (0.0016, 0.0016, 0.0016), 0, dessin=plisse())


def bonnet(c, dossier, pompon=False, revers=0.036, court=False, colonnes=64):
    """Un bonnet à côtes, son revers, et parfois son pompon. Court : posé haut, à la marin."""
    T = Tour(c, 0.062 if court else 0.046, 0.026 if court else 0.002)
    a = tours(colonnes)
    H = T.sommet + (0.012 if court else 0.026)
    q = np.linspace(0, 1, 12)
    hs = H * np.sin(q * np.pi / 2) ** 0.95
    r0 = T.crane(a, 0.004) + 0.0042
    r = r0[None] * (np.cos(q * np.pi / 2) ** 0.52)[:, None]
    r[:-1] = np.maximum(r[:-1], T.crane(a[None], np.minimum(hs[:-1], T.sommet - 0.002)[:, None]) + 0.0042) + 0.0016 * ondule(a, 3, 5)[None] * lisse(0.02, 0.07, hs[:-1])[:, None]
    P = T.monde(a[None], r, hs[:, None])
    P[-1], P[:, -1] = P[-1].mean(0), P[:, 0]
    s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    kr = np.array([0, 0.03, 0.2, 0.55, 0.85, 0.97, 1.0])[:, None]
    ph = -0.003 + kr * revers
    ep = 0.0052 * np.array([0.1, 0.8, 1, 1.05, 1, 0.7, 0.05])[:, None]
    base = np.maximum(T.crane(a[None], np.maximum(ph, 0)) + 0.0045, r0[None])
    tourne = T.monde(a[None], base + ep, ph)
    F = Feuille(512, 512)
    tour, D = longueur(P[0]), 6
    face = longueur(P[0, colonnes // 2 - D:colonnes // 2 + D + 1])

    def cotes(gros):
        def dessin(s, t):
            n = np.round(tour / gros)
            x = np.abs((s * n / tour) % 1 - 0.5) * 2
            m = np.abs(((t + 0.0018 * x) / 0.0044) % 1 - 0.5) * 2
            return 0.0013 * np.sqrt(np.clip(1 - x ** 2, 0, 1)) + 0.00025 * m, 0.60 + 0.38 * np.clip(1 - x ** 3, 0, 1) - 0.07 * m, 1.0, 0.0
        return dessin
    F.tour(0, 330, tour, face, s_[-1], cotes(0.0062), nom="tour")
    F.tour(0 + 336, 440, tour, face, revers, cotes(0.0075), nom="revers")
    F.bande(0, 446, 512, 512, (0.10, 0.013), lambda s, t: (0.0008 * bruit_blanc(512, 3, 2, 8)[:s.shape[0], :s.shape[1]], 0.85 + 0.12 * bruit_blanc(512, 4, 2, 8)[:s.shape[0], :s.shape[1]], 1.0, 0.0), nom="pompon")
    F.ecrire(dossier, "chapeau")
    col = devant(colonnes, D)[None]
    x = coller(nappe(P, col, 1 - (330 - 330 * s_[:, None] / s_[-1]) / 512, T.o + T.z * 0.03), nappe(tourne, col, 1 - (440 - 104 * kr) / 512, T.o + T.z * 0.02))
    if pompon:
        o = T.o + T.z * (H + 0.016)
        f, g = np.linspace(0, np.pi, 17)[:, None], np.linspace(-np.pi, np.pi, 33)[None]
        d = np.stack(np.broadcast_arrays(np.sin(f) * np.cos(g), np.sin(f) * np.sin(g), np.cos(f)), -1)
        k = 0.021 + 0.0030 * bruit(d, 5.5, 9, 2) + 0.0016 * bruit(d, 14, 4, 1)
        Q = o + d * k[..., None]
        Q[0], Q[-1], Q[:, -1] = Q[0].mean(0), Q[-1].mean(0), Q[:, 0]
        x = coller(x, nappe(Q, 0.5 + g / (2 * np.pi), (4 + 58 * f / np.pi) / 512, o))
    return {"chapeau": (x, {**TISSU, "duvet": 0.6, "force": 0.0})}


def gavroche(c, dossier, colonnes=64):
    """La casquette de papé : une galette de tweed basse, rabattue sur une petite visière."""
    T = Tour(c, 0.052, 0.004)
    a = tours(colonnes)
    r0 = T.crane(a, 0.004) + 0.0034
    av, ar = np.clip(np.cos(a), 0, 1), np.clip(-np.cos(a), 0, 1)
    R = np.maximum(r0 + 0.010 + 0.024 * av ** 1.5 + 0.004 * ar, 0.090) + 0.0014 * ondule(a, 2.4, 3)
    bord = 0.030 - 0.020 * av ** 1.2 + 0.004 * ar
    P = [T.monde(a, r0 - 0.0012, -0.004), T.monde(a, r0, 0.004), T.monde(a, r0 + 0.0030 + 0.018 * av ** 2, 0.008)]
    P += [T.monde(a, r0 + (R - r0) * 0.72, 0.006 + (bord - 0.006) * 0.60), T.monde(a, R, bord), T.monde(a, R - 0.0032, bord + 0.0075)]
    haut = T.sommet + 0.009
    for q in (0.88, 0.70, 0.48, 0.24, 0.0):
        k = 1 - q ** 2.4
        P.append(T.monde(a, (R - 0.0032) * q, (bord + 0.0075) * (1 - k) + haut * k + 0.006 * ondule(a, 2.2, 21, 2.2) * q * (1 - q)))
    P = np.stack(P)
    for _ in range(3):
        P[3:] += unit(P[3:] - c.O) * np.maximum(0.0060 - c.hors(P[3:]), 0)[..., None]
    P[-1], P[:, -1] = P[-1].mean(0), P[:, 0]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    loin = ((s[-1] - s) / s[-1] * 0.49)[:, None]
    F = Feuille(512, 512)

    def tweed(s_, t):
        n = bruit_blanc(512, 5, 1.4, 9)[:s_.shape[0], :s_.shape[1]]
        chevron = np.abs(((s_ + np.abs((t / 0.012) % 1 - 0.5) * 0.010) / 0.0036) % 1 - 0.5) * 2
        couture = np.minimum(np.abs(s_ - 0.17), 9) * (t > 0.17) + 9 * (t <= 0.17)
        fente = np.exp(-((couture / 0.0012) ** 2))
        return 0.0003 * chevron + 0.0004 * n - 0.0006 * fente, (0.84 + 0.13 * chevron + 0.07 * n) * (1 - 0.3 * fente), 1.0, 0.0
    F.bande(0, 0, 340, 340, (0.34, 0.34), tweed, nom="dessus")
    x = souder(nappe(P, (0.5 + np.sin(a)[None] * loin) * 340 / 512, 1 - (0.5 + np.cos(a)[None] * loin) * 340 / 512, T.o + T.z * 0.03))
    v = visiere(T, F, a, r0 + 0.001, 0.047, 62, 0.0, 346, chute=0.20, bord=0.012, pique=(0.0035,))
    F.ecrire(dossier, "chapeau")
    bouton = tube(P[-1, 0] + np.outer([-0.002, 0.0022, 0.0034], T.z), [0.0062, 0.0058, 0.0030], 9, u=170 / 512, v=1 - 170 / 512)
    return {"chapeau": (coller(x, bouton, v), {**TISSU, "duvet": 0.5, "force": 0.0})}


def bandana(c, dossier, colonnes=64):
    """Un foulard noué derrière la tête, serré sur le crâne, ses deux pointes sur la nuque."""
    T = Tour(c, 0.046, -0.012)
    a = tours(colonnes)
    H = T.sommet + 0.0052
    q = np.linspace(0, 1, 13)
    hs = H * np.sin(q * np.pi / 2)
    r = np.zeros((13, colonnes + 1))
    plis = 0.0011 * np.sin(np.abs(a) * 9 + 5 * q[:, None] * 2) * lisse(1.2, 2.6, np.abs(a))[None] * (1 - q[:, None])
    r[:-1] = T.crane(a[None], np.minimum(hs[:-1], T.sommet - 0.0015)[:, None]) + 0.0046 + plis[:-1]
    P = T.monde(a[None], r, hs[:, None])
    P[-1], P[:, -1] = P[-1].mean(0), P[:, 0]
    pli = np.stack([T.monde(a, r[0] - 0.0016, 0.0), T.monde(a, r[0] + 0.0012, -0.001), T.monde(a, r[0] + 0.0020, 0.006), T.monde(a, r[0] + 0.0004, 0.014)])
    pli[:, -1] = pli[:, 0]
    F = Feuille(512, 512)

    def toile(s, t):
        h, clair = grain(s, 3)
        return h, clair, 1.0, 0.0
    F.bande(0, 0, 512, 512, (0.40, 0.40), toile, nom="dessus")
    # À plat, vu du dessus : le motif ne se déforme qu'en bas
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))])
    loin = lambda x: (0.5 + np.sin(a)[None] * x / 0.40, 0.5 - np.cos(a)[None] * x / 0.40)
    e = (s[-1] - s)[:, None]
    x = coller(nappe(P, *loin(e), T.o + T.z * 0.03), nappe(pli, *loin(s[-1] + np.array([0.004, 0, -0.006, -0.014])[:, None] * 0 + np.array([0.002, 0.0, -0.007, -0.015])[:, None]), T.o + T.z * 0.02))
    dos = T.monde(np.pi, T.crane(np.pi, 0.004) + 0.006, 0.004)
    noeud = tube(dos + np.outer([-0.012, -0.006, 0, 0.006, 0.012], T.x) + np.outer([0, 0.002, 0.003, 0.002, 0], T.y), [0.005, 0.0085, 0.0095, 0.0085, 0.005], 10, u=0.5, v=0.12)
    pointes = []
    for sens, long in ((1, 0.066), (-1, 0.054)):
        t, w = np.linspace(0, 1, 9)[:, None], np.linspace(-1, 1, 5)[None]
        ligne = dos + 0.004 * T.y + (sens * (0.006 + 0.020 * t))[..., None] * T.x + (0.004 + 0.012 * t * (1 - 0.5 * t))[..., None] * T.y - (long * t)[..., None] * np.array([0, 0, 1.0])
        large = 0.0035 + 0.0105 * np.sin(np.pi * np.clip(t * 0.85, 0, 1)) * (1 - 0.35 * t)
        Q = ligne + (w * large)[..., None] * unit(T.x + 0.25 * sens * T.z) + (0.0025 * np.sin(w * 2.5 + t * 4) * t)[..., None] * T.y
        U, V = 0.5 + sens * 0.05 + w * large / 0.40, 0.10 - t * 0.09
        pointes += [nappe(Q + 0.0005 * T.y, U, V, dos - T.y * 9), nappe(Q - 0.0005 * T.y, U, V, dos + T.y * 9)]
    F.ecrire(dossier, "chapeau")
    return {"chapeau": (coller(souder(x), noeud, *pointes), {**TISSU, "duvet": 0.1})}


def couronne(c, dossier, pointes=9, colonnes=108):
    """La couronne du roi du carreau : un cercle d'or, neuf pointes et leur boule, des pierres."""
    T = Tour(c, 0.078, 0.050)
    a = tours(colonnes)
    base = T.crane(a, 0.0) + 0.0065
    phase = (a * pointes / (2 * np.pi)) % 1
    dent = 1 - np.abs(phase * 2 - 1) if pointes % 2 else np.abs(phase * 2 - 1)
    dent = np.abs(((a * pointes / (2 * np.pi)) + 0.5) % 1 - 0.5) * 2  # 0 à la pointe, dont celle de devant
    haut = 0.022 + 0.026 * (1 - dent) ** 0.9
    k = np.array([0, 0.5, 1.0])[:, None]
    corps = lambda e: T.monde(a[None], base[None] + e + 0.010 * k * haut[None] / 0.048, k * haut[None])
    F = Feuille(64, 64)
    F.bande(0, 0, 64, 64, (0.1, 0.1), lambda s, t: (0 * s, 1.0, 1.0, 0.0), nom="tout")
    F.ecrire(dossier, "chapeau")
    U = np.full((1, 1), 0.5)
    anneaux = []
    for h, e in ((0.0015, 0.0), (0.0165, 0.0034)):
        q = T.monde(a[:-1], base[:-1] + e + 0.0004, h)
        anneaux.append(tube(q, 0.0022, 7, True))
    b = np.arange(pointes) * 2 * np.pi / pointes
    b = (b + np.pi) % (2 * np.pi) - np.pi
    rb = np.interp(b, a, base)

    def boule(o, r, axe=None):
        f, g = np.linspace(0, np.pi, 9)[:, None], np.linspace(-np.pi, np.pi, 15)[None]
        Q = o + r * np.stack(np.broadcast_arrays(np.sin(f) * np.cos(g), np.sin(f) * np.sin(g), np.cos(f)), -1)
        Q[0], Q[-1], Q[:, -1] = Q[0].mean(0), Q[-1].mean(0), Q[:, 0]
        return nappe(Q, U, U, o)
    boules = [boule(T.monde(x, r + 0.0100, 0.0505), 0.0042) for x, r in zip(b, rb)]
    or_ = coller(nappe(corps(0.0008), U, U, T.o), nappe(corps(-0.0008), U, U, T.o - 0 * T.z).copy(), *anneaux, *boules)
    pierres = coller(*(boule(T.monde(x, r + 0.0024, 0.009), 0.0046) for x, r in zip(b, rb)))
    # L'intérieur se voit aussi
    dedans = nappe(corps(-0.0008), U, U, T.o)
    dedans["f"], dedans["n"] = dedans["f"][:, ::-1].copy(), -dedans["n"]
    return {"chapeau": (coller(or_, dedans), {"matiere": "metal", "couleur": "#f0bd3e", "fixe": 1}), "pierres": (pierres, {"matiere": "dur", "couleur": "#b3202c", "rugueux": 0.12, "fixe": 1})}


CHAPEAUX = {
    "envers": lambda c, d: casquette(c, d, np.pi), "travers": lambda c, d: casquette(c, d, np.radians(-48)),
    "filet": lambda c, d: casquette(c, d, 0, True), "filetenvers": lambda c, d: casquette(c, d, np.pi, True), "filettravers": lambda c, d: casquette(c, d, np.radians(-48), True),
    "helice": lambda c, d: casquette(c, d, 0, avance=0.052, helice=True),
    "paille": paille, "canotier": canotier, "feutre": feutre, "melon": melon, "hautdeforme": hautdeforme, "sombrero": sombrero, "toque": toque, "capeline": capeline, "bonnet": bonnet, "pompon": lambda c, d: bonnet(c, d, True), "marin": lambda c, d: bonnet(c, d, revers=0.030, court=True),
    "gavroche": gavroche, "bandana": bandana, "couronne": couronne,
}


# ---- Les lunettes

def tour_de(points, n=36):
    """Un contour fermé et arrondi qui passe par `points`, en parts égales."""
    P = np.asarray(points, float)
    m = len(P)
    t = np.linspace(0, m, 40 * m, endpoint=False)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = (P[(i + k) % m] for k in (-1, 0, 1, 2))
    Q = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([Q, Q[:1]]), axis=0), axis=1))])
    Q = np.concatenate([Q, Q[:1]])
    u = np.linspace(0, s[-1], n, endpoint=False)
    return np.stack([np.interp(u, s, Q[:, k]) for k in (0, 1)], -1)


def ovale(l, h, carre=2.0, n=36):
    g = np.linspace(0, 2 * np.pi, n, endpoint=False)
    p = lambda f: np.sign(f) * np.abs(f) ** (2 / carre)
    return np.stack([l * p(np.cos(g)), h * p(np.sin(g))], -1)


def etoile(r, n=5, creux=0.52):
    g = np.pi / 2 + np.arange(2 * n) * np.pi / n
    k = np.where(np.arange(2 * n) % 2, creux, 1.0) * r
    P = np.stack([np.cos(g) * k, np.sin(g) * k], -1)
    return np.concatenate([P[i] + (P[(i + 1) % (2 * n)] - P[i]) * np.linspace(0, 1, 4, endpoint=False)[:, None] for i in range(2 * n)])


def coeur(r):
    g = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    x, z = 16 * np.sin(g) ** 3, 13 * np.cos(g) - 5 * np.cos(2 * g) - 2 * np.cos(3 * g) - np.cos(4 * g)
    return np.stack([x, z + 1.5], -1) * r / 16


def anguleux(points, pas=0.0028):
    """Un contour qui passe tout droit d'un point à l'autre, coins vifs."""
    P = np.asarray(points, float)
    return np.concatenate([a + (b - a) * np.linspace(0, 1, max(1, round(float(np.linalg.norm(b - a)) / pas)), endpoint=False)[:, None] for a, b in zip(P, np.roll(P, -1, 0))])


def octogone(l, h, coin=0.45):
    return anguleux([(l, h * coin), (l * coin, h), (-l * coin, h), (-l, h * coin), (-l, -h * coin), (-l * coin, -h), (l * coin, -h), (l, -h * coin)])


def fleur(r, n=6, creux=0.20):
    g = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    k = r * (1 - creux + creux * np.abs(np.cos(n * g / 2 + np.pi / 2)) ** 0.7)
    return np.stack([k * np.cos(g), k * np.sin(g)], -1)


# x vers la tempe, z vers le haut, en mètres
FORMES = {
    "aviateur": dict(forme=tour_de([(-0.021, 0.014), (0.0, 0.0185), (0.022, 0.0165), (0.0275, 0.004), (0.021, -0.014), (0.004, -0.0215), (-0.014, -0.016), (-0.023, -0.001)]), gros=0.0012, pont="double", branche=0.0011),
    "coeur": dict(forme=coeur(0.0270), gros=0.0023),
    "etoile": dict(forme=etoile(0.0310), gros=0.0021),
    "papillon": dict(forme=tour_de([(-0.022, 0.008), (0.002, 0.0125), (0.022, 0.018), (0.0325, 0.0205), (0.028, 0.005), (0.016, -0.0115), (-0.004, -0.0145), (-0.020, -0.007)]), gros=0.0022),
    "epaisse": dict(forme=tour_de([(-0.0235, 0.0125), (0.0, 0.0150), (0.0270, 0.0165), (0.0265, 0.002), (0.0205, -0.0145), (0.0, -0.0170), (-0.0185, -0.0125), (-0.0235, 0.0)]), gros=0.0029, branche=0.0025),
    "mouche": dict(forme=ovale(0.0330, 0.0300, 2.2), gros=0.0020),
    "lecture": dict(forme=tour_de([(-0.021, 0.004), (-0.010, 0.0052), (0.010, 0.0052), (0.021, 0.004), (0.017, -0.007), (0.0, -0.0125), (-0.017, -0.007)]), gros=0.0011, bas=0.013, avant=0.007, branche=0.0011),
    "carree": dict(forme=tour_de([(-0.0215, 0.0085), (-0.0190, 0.0108), (0.0, 0.0112), (0.0225, 0.0112), (0.0250, 0.0085), (0.0235, -0.0080), (0.0205, -0.0112), (0.0, -0.0118), (-0.0175, -0.0112), (-0.0205, -0.0080)]), gros=0.0017, branche=0.0016),
    "octogone": dict(forme=octogone(0.0225, 0.0195), gros=0.0012, pont="double", branche=0.0011),
    "fleur": dict(forme=fleur(0.0310), gros=0.0023),
    "pixels": dict(forme=anguleux([(-0.0215, 0.0120), (0.0310, 0.0120), (0.0310, 0.0045), (0.0235, 0.0045), (0.0235, -0.0030), (0.0160, -0.0030), (0.0160, -0.0105), (-0.0065, -0.0105), (-0.0065, -0.0030), (-0.0140, -0.0030), (-0.0140, 0.0045), (-0.0215, 0.0045)]), gros=0.0024, branche=0.0028),
    "geante": dict(forme=ovale(0.0325, 0.0290, 3.6), gros=0.0036, branche=0.0030),
    "sport": dict(forme=None, gros=0.0020),
}


def lunettes(c, P, forme, gros=0.0021, pont="simple", branche=0.0019, bas=0.0, avant=0.0):
    """Rend la monture, les branches et les verres. `forme` : le contour d'un verre ; sans elle, un seul verre qui enveloppe le visage."""
    e, o, v = c.oeil, c.oreille, P["v"]
    demi = abs(c.r.oeil["l"][0]) + 0.0035
    galbe, incline = np.radians(6), np.radians(7)
    z0 = e[2] - 0.0035 - bas
    visage = v[(np.abs(v[:, 2] - z0) < 0.05) & (v[:, 1] < c.O[1] - 0.02)]
    if forme is None:
        # Vu d'en haut, un arc ; de face, plus haut vers les tempes et échancré sur le nez
        u = np.linspace(-1, 1, 41)
        X = 0.069 * np.sin(u * 1.12) / np.sin(1.12)
        recul = 0.052 * (1 - np.cos(u * 1.12)) / (1 - np.cos(1.12))
        dessus, dessous = 0.0155 + 0.0015 * np.abs(u), -0.0215 + 0.0145 * np.exp(-((u / 0.15) ** 2)) + 0.018 * np.abs(u) ** 3.2
        place = lambda y, k: np.stack([X, y + recul - np.sin(incline) * (dessous + (dessus - dessous) * k), z0 + dessous + (dessus - dessous) * k], -1)
        contour = lambda y: np.concatenate([place(y, 1.0), place(y, 0.5)[-1:], place(y, 0.0)[::-1], place(y, 0.5)[:1]])
    else:
        def rond(s, y, k=1.0):
            x, z = forme.T * k
            return np.stack([x * s * np.cos(galbe) + s * demi, y + x * np.sin(galbe) - np.sin(incline) * z, z * np.cos(incline) + z0], -1)
        contour = lambda y: np.concatenate([rond(s, y) for s in (1, -1)])
    y = c.r.oeil["l"][1] - 0.018
    for _ in range(80):  # avancées tant qu'elles touchent la peau
        q = contour(y)
        i = ((visage[None][..., [0, 2]] - q[:, None][..., [0, 2]]) ** 2).sum(-1).argmin(1)
        if (q[:, 1] < visage[i, 1] - gros - 0.0014).all():
            break
        y -= 0.0008
    y -= avant
    monture, branches, verres = [], [], []
    U = np.zeros((1, 1))
    if forme is None:
        k = np.linspace(0, 1, 7)[:, None, None]
        S = place(y, 0.0)[None] * (1 - k) + place(y, 1.0)[None] * k
        verres.append(nappe(S, U, U, np.array([0, 0.2, z0])))
        monture.append(tube(place(y, 1.0), gros, 7, vers=(0, 0, 1.0), aplat=1.3))
        coins = {s: place(y, 0.75)[-1 if s > 0 else 0] for s in (1, -1)}
        nez = place(y, 0.0)
        monture.append(tube(nez[14:27], gros * 0.8, 6))
    else:
        for s in (1, -1):
            q = rond(s, y)
            monture.append(tube(q, gros, 7, True, vers=(0, 1.0, 0)))
            fond = rond(s, y)
            m = fond.mean(0)
            a = np.concatenate([fond, fond[:1]])
            verres.append(nappe(np.stack([m + (a - m) * k + [0, -0.0022 * (1 - k ** 2), 0] for k in (1.0, 0.66, 0.33, 0.0)]), U, U, m + [0, 1.0, 0]))
        coins = {}
        for s in (1, -1):
            q = rond(s, y)
            coins[s] = q[np.argmax(q[:, 0] * s + 0.5 * q[:, 2])] + [0, 0.0005, 0.0]
        a, b = (min(rond(s, y), key=lambda p: abs(p[0]) + 0.6 * abs(p[2] - z0 - (0.001 if bas else 0.006))) for s in (1, -1))
        monture.append(tube(courbe([a, (a + b) / 2 + [0, -0.0035, 0.0035], b], 10), max(gros, 0.0014) * 0.9, 6))
        if pont == "double":
            h = [rond(s, y)[np.argmax(forme[:, 1] - 0.35 * np.abs(forme[:, 0] + 0.014))] for s in (1, -1)]
            monture.append(tube(courbe([h[0], (h[0] + h[1]) / 2 + [0, -0.002, 0.0006], h[1]], 10), gros, 6))
    for s in (1, -1):
        haut = np.array([s * (o["large"] - 0.018), (o["devant"] + o["derriere"]) / 2 + 0.004, e[2] + o["haut"] - 0.004])
        coin = coins[s] + [s * 0.0035, 0.007, 0]
        tempe = np.array([s * max(abs(haut[0]), abs(coin[0]) + 0.001), (coin[1] + haut[1]) / 2, (coin[2] + haut[2]) / 2])
        ligne = courbe([coins[s], coin, tempe, haut, haut + [-s * 0.001, 0.013, -0.007], haut + [-s * 0.004, 0.024, -0.030]], 22)
        ligne[:, 0] += s * np.maximum(0.0035 - c.hors(ligne), 0)
        branches.append(tube(ligne, np.linspace(branche, branche * 0.8, len(ligne)), 6, aplat=1.9 if branche > 0.0015 else 1.2))
    return coller(*monture), coller(*branches), coller(*verres)

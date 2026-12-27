"""Ce qui se pose sur le visage, chaque pièce à part : yeux, dents, cils, sourcils. Et les mimiques.
python visage.py dossier   (après peau.py, qui écrit peau.npz dans le même dossier)
Les pièces viennent de MakeHuman (CC0) quand leur nom commence par `libre:`, le reste est calculé ici."""
import os, sys
import numpy as np
from PIL import Image
import perso
import corps
from squelette import NUM, OS, Squelette, unit
from texture import bruit_blanc, normales

# Chaque mimique : un mélange de réglages de MakeHuman. Le geste dit combien de chacune à chaque instant.
MINES = {
    "oeil_l": {"eyeBlinkLeft": 1.0}, "oeil_r": {"eyeBlinkRight": 1.0},
    "plisse": {"eyeSquintLeft": 1.0, "eyeSquintRight": 1.0, "cheekSquintLeft": 0.55, "cheekSquintRight": 0.55, "eyeBlinkLeft": 0.16, "eyeBlinkRight": 0.16},
    "sourcils_haut": {"browInnerUp": 0.8, "browOuterUpLeft": 0.9, "browOuterUpRight": 0.9},
    "sourcils_bas": {"browDownLeft": 1.0, "browDownRight": 1.0},
    "sourire": {"mouthSmileLeft": 0.62, "mouthSmileRight": 0.62, "cheekSquintLeft": 0.3, "cheekSquintRight": 0.3, "mouthDimpleLeft": 0.25, "mouthDimpleRight": 0.25},
    "souffle": {"mouthPucker": 0.95, "cheekPuff": 0.28, "mouthFunnel": 0.2},
    "bouche": {"jawOpen": 0.5, "mouthFunnel": 0.12, "mouthUpperUpLeft": 0.3, "mouthUpperUpRight": 0.3},
}
# La place de l'image de l'oeil, dans le coin libre de la texture de la peau : centre et rayon. Puis celle du bord des paupières.
OEIL, HUMIDE = ((0.880, 0.115), 0.098), (0.7835, 0.0185)
# Celle des dents : cinq images côte à côte, des dents de devant à celles du fond, puis la langue.
DENTS, UNE_DENT, LANGUE = (0.757, 0.262), (0.0175, 0.027), ((0.8485, 0.262), 0.022)
IRIS, LARGE = 21.6, 100.0  # degrés : bord de l'iris, bord de l'image
PUISSANCE = 0.72


def mine(nom):
    """De combien chaque point du corps bouge pour cette mimique, en mètres."""
    out = np.zeros((corps.COUNT, 3), np.float32)
    for k, a in MINES[nom].items():
        out += a * corps.metres(perso.reglage("mine:" + k)).astype(np.float32)
    return out


def tete_seule(n):
    w = np.zeros((n, len(OS)), np.float32)
    w[:, NUM["head"]] = 1
    return w


# ---- Les yeux

def paupieres(P, s):
    """Le bord des paupières de l'oeil `s` : les points communs au visage et au fond de l'orbite, dans l'ordre, puis le haut et le bas."""
    noms = [str(n) for n in P["noms"]]
    src, f, reg = P["src"], P["f"], P["reg"]
    a, b = set(src[f[reg == noms.index("orbite_" + s)].ravel()].tolist()), set(src[f[reg == noms.index("tete")].ravel()].tolist())
    ids = np.array(sorted(a & b))
    place = np.zeros((perso.BODY, 3))
    place[src] = P["v"]
    q = place[ids]
    m = q.mean(0)
    o = np.argsort(np.arctan2(q[:, 2] - m[2], q[:, 0] - m[0]))
    ids, q = ids[o], q[o]
    g, d = int(q[:, 0].argmin()), int(q[:, 0].argmax())
    tour = lambda i, j: np.arange(i, j + 1) if j >= i else np.r_[np.arange(i, len(q)), np.arange(0, j + 1)]
    A, B = tour(d, g), tour(g, d)  # dans le sens des angles : de droite à gauche par le haut, puis par le bas
    return q[A], q[B]


def loin(p, ligne):
    """Distance de chaque point à une ligne brisée."""
    out = np.full(len(p), 9.0)
    for a, b in zip(ligne[:-1], ligne[1:]):
        ab = b - a
        t = np.clip((p - a) @ ab / max(ab @ ab, 1e-12), 0, 1)
        out = np.minimum(out, np.linalg.norm(p - a - t[:, None] * ab, axis=1))
    return out


def grille(n, m, boucle, debut=0):
    """Les triangles d'une grille de `n` lignes de `m` points."""
    f = []
    for i in range(n - 1):
        for j in range(m if boucle else m - 1):
            a, b = i * m + j, i * m + (j + 1) % m
            f += [[a, b, b + m], [a, b + m, a + m]]
    return np.array(f) + debut


def oriente(v, f, dehors):
    """Retourne les triangles qui regardent à l'envers de `dehors` (une direction par point)."""
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    mal = (n * dehors[f].mean(1)).sum(1) < 0
    f = f.copy()
    f[mal] = f[mal][:, ::-1]
    return f


def yeux(sq, P):
    V, N, U, F, W, base = [], [], [], [], [], 0
    ov, oa, of, obase = [], [], [], 0
    for s, a, b in (("l", 14598, 14670), ("r", 14670, 14742)):
        c = sq.J["eye_" + s]
        R = np.linalg.norm(sq.v[a:b] - c, axis=1).mean() - 0.00015
        th = np.radians([0.01, 4, 8, 12, 15.5, 18.5, IRIS, 23.6, 27, 33, 42, 54, 68, 84, LARGE])
        ph = np.arange(32) * 2 * np.pi / 32
        T, H = np.meshgrid(th, ph, indexing="ij")
        d = np.stack([np.sin(T) * np.cos(H), -np.cos(T), np.sin(T) * np.sin(H)], -1).reshape(-1, 3)
        bombe = 0.0010 * np.clip(1 - (np.degrees(T) / 23.6) ** 2, 0, 1).ravel()  # la cornée
        v = c + d * (R + bombe)[:, None]
        r = OEIL[1] * (np.degrees(T).ravel() / LARGE) ** PUISSANCE
        uv = np.stack([OEIL[0][0] + r * np.cos(H).ravel(), OEIL[0][1] + r * np.sin(H).ravel()], -1)
        f = oriente(v, grille(len(th), 32, True), d)
        n = normales(v, f, np.where(T.ravel() < 0.001, 0, np.arange(len(v))))
        w = np.zeros((len(v), len(OS)), np.float32)
        w[:, NUM["eye_" + s]] = 1
        V.append(v), N.append(n), U.append(uv), F.append(f + base), W.append(w)
        base += len(v)
        # La larme au bord de la paupière du bas : un fil brillant entre la peau et l'oeil
        haut, bas = paupieres(P, s)
        x = np.linspace(0.06, 0.94, 22) * (len(bas) - 1)
        i = np.minimum(x.astype(int), len(bas) - 2)
        ligne = bas[i] + (bas[i + 1] - bas[i]) * (x - i)[:, None]
        dir_ = unit(ligne - c)
        t = unit(np.gradient(ligne, axis=0))
        e = unit(np.cross(t, dir_))
        gros = 0.00042 * np.sin(np.linspace(0.12, np.pi - 0.12, len(ligne)))[:, None]
        axe = c + dir_ * (R + 0.0001)
        an = np.linspace(-0.4, np.pi + 0.4, 6)
        v = np.stack([axe + gros * (dir_ * np.sin(k) + e * np.cos(k)) for k in an], 1).reshape(-1, 3)
        n = np.stack([dir_ * np.sin(k) + e * np.cos(k) for k in an], 1).reshape(-1, 3)
        f = oriente(v, grille(len(ligne), len(an), False), n)
        V.append(v), N.append(unit(n)), U.append(np.repeat([HUMIDE], len(v), 0)), F.append(f + base), W.append(tete_seule(len(v)))
        base += len(v)
        # L'ombre des paupières sur l'oeil : une coque transparente, qui ne tourne pas avec lui
        X, Y = np.meshgrid(np.radians(np.linspace(-62, 62, 33)), np.radians(np.linspace(-34, 34, 21)), indexing="ij")
        d = np.stack([np.sin(X) * np.cos(Y), -np.cos(X) * np.cos(Y), np.sin(Y)], -1).reshape(-1, 3)
        v = c + d * (R + 0.0013)
        h, l = loin(v, haut), loin(v, bas)
        sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
        clair = (0.30 + 0.70 * sm(0.0002, 0.0062, h)) * (0.68 + 0.32 * sm(0.0, 0.0028, l))
        dedans, dehors = (haut[0], haut[-1]) if abs(haut[0][0]) < abs(haut[-1][0]) else (haut[-1], haut[0])
        clair = clair * (0.62 + 0.38 * sm(0.001, 0.0075, np.linalg.norm(v - dedans, axis=1))) * (0.62 + 0.38 * sm(0.001, 0.0065, np.linalg.norm(v - dehors, axis=1)))
        ov.append(v), oa.append(1 - clair)
        of.append(oriente(v, grille(33, 21, False), d) + obase)
        obase += len(v)
    v = np.concatenate(V)
    out = {"yeux": dict(v=v, n=np.concatenate(N), uv=np.concatenate(U), f=np.concatenate(F), w=np.concatenate(W))}
    v = np.concatenate(ov)
    out["ombre_yeux"] = dict(v=v, n=unit(np.repeat([[0, -1.0, 0]], len(v), 0)), uv=np.zeros((len(v), 2)), f=np.concatenate(of), w=tete_seule(len(v)), a_noir=np.concatenate(oa))
    return out


def image_oeil(n, teinte="noisette", graine=3):
    """L'oeil vu de face : couleur (n, n, 3) et matière (n, n, 3), pour le coin libre de la peau."""
    rng = np.random.default_rng(graine)
    y, x = np.mgrid[0:n, 0:n]
    x, y = (x + 0.5) / n * 2 - 1, 1 - (y + 0.5) / n * 2
    r, a = np.hypot(x, y), np.arctan2(y, x)
    deg = LARGE * np.clip(r, 0, 1) ** (1 / PUISSANCE)
    t = deg / IRIS
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    grain = lambda k, g, m: np.interp(((a + np.pi) / (2 * np.pi) * m) % m, np.arange(m + 1), np.r_[(q := np.random.default_rng(g).normal(size=m)), q[:1]])
    # Le blanc : ivoire au milieu, rosé vers les coins, quelques vaisseaux
    blanc = np.array([0.835, 0.800, 0.775]) * np.ones((n, n, 1))
    blanc = blanc * (1 - sm(26, 70, deg)[..., None] * [0.04, 0.17, 0.19])
    blanc = blanc * (1 + 0.015 * bruit_blanc(n, 11, 6, 20)[..., None])
    vaisseaux = np.zeros((n, n), np.float32)
    for _ in range(34):
        an, d = rng.choice([0, np.pi]) + rng.normal(0, 0.62), rng.uniform(60, 85)
        while d > rng.uniform(28, 42):
            k = (d / LARGE) ** PUISSANCE
            i, j = int((1 - k * np.sin(an)) * n / 2), int((1 + k * np.cos(an)) * n / 2)
            if 0 < i < n - 1 and 0 < j < n - 1:
                vaisseaux[i, j] = max(vaisseaux[i, j], (d - 22) / 60)
            an += rng.normal(0, 0.028)
            d -= 0.24
    fl = np.asarray(Image.fromarray((np.clip(vaisseaux, 0, 1) * 255).astype(np.uint8)).resize((n // 2, n // 2), Image.BOX).resize((n, n), Image.BICUBIC), np.float32) / 255
    blanc = blanc * (1 - np.clip(fl * 1.5, 0, 0.6)[..., None] * [0.10, 0.62, 0.62])
    # L'iris : des fibres, plus claires près de la pupille, un bord sombre
    tons = {"noisette": ((0.46, 0.29, 0.13), (0.34, 0.235, 0.125), (0.215, 0.185, 0.115)), "bleu": ((0.42, 0.50, 0.55), (0.30, 0.42, 0.52), (0.16, 0.25, 0.36)),
            "vert": ((0.42, 0.36, 0.16), (0.30, 0.36, 0.20), (0.15, 0.21, 0.13)), "brun": ((0.27, 0.145, 0.07), (0.19, 0.105, 0.055), (0.10, 0.06, 0.035))}[teinte]
    k = sm(0.30, 0.62, t)[..., None]
    iris = np.array(tons[0]) * (1 - k) + np.array(tons[1]) * k
    k = sm(0.62, 1.0, t)[..., None]
    iris = iris * (1 - k) + np.array(tons[2]) * k
    fibres = 0.55 * grain(0, 21, 96) + 0.45 * grain(0, 22, 210) + 0.4 * grain(0, 23, 40) * np.sin(t * 9)
    iris = iris * (1 + 0.23 * fibres * sm(0.22, 0.45, t) * (1 - 0.35 * t))[..., None]
    iris = iris * (1 + 0.38 * np.clip(-y / np.maximum(r, 1e-3), 0, 1) * sm(0.25, 0.6, t) * sm(1.05, 0.8, t))[..., None]  # la lumière d'en haut, renvoyée en bas de l'iris
    couronne = np.exp(-(((t - 0.47 - 0.03 * grain(0, 24, 26)) / 0.055) ** 2))
    iris = iris * (1 + 0.28 * couronne[..., None])
    pupille = sm(0.335, 0.285, t + 0.006 * grain(0, 25, 18))[..., None]
    iris = iris * (1 - pupille) + 0.012 * pupille
    iris = iris * (1 - 0.72 * sm(0.82, 1.0, t)[..., None])
    bord = sm(0.93, 1.11, t)[..., None]
    c = iris * (1 - bord) + blanc * bord * (1 - 0.22 * np.exp(-((t - 1.12) / 0.10) ** 2))[..., None]
    return np.clip(c, 0, 1), np.stack([np.ones((n, n)), 0.05 + 0.17 * sm(0.95, 1.25, t), np.zeros((n, n))], -1)


def poser_oeil(couleur, relief, matiere, teinte="noisette"):
    """Peint l'oeil dans le coin libre des trois images de la peau."""
    N = couleur.shape[0]
    (cx, cy), r = OEIL
    n = int(round(2 * r * N * 1.02))
    i, j = int(round((1 - cy) * N - n / 2)), int(round(cx * N - n / 2))
    c, m = image_oeil(n, teinte)
    couleur[i:i + n, j:j + n], matiere[i:i + n, j:j + n], relief[i:i + n, j:j + n] = c, m, [0.5, 0.5, 1.0]
    x, y, k = int(HUMIDE[0] * N), int((1 - HUMIDE[1]) * N), max(2, N // 256)
    couleur[y - k:y + k, x - k:x + k], matiere[y - k:y + k, x - k:x + k], relief[y - k:y + k, x - k:x + k] = [0.80, 0.60, 0.55], [1, 0.08, 0], [0.5, 0.5, 1.0]


# ---- Les dents et la langue : on ne les voit que quand il ouvre la bouche

def dents(sq):
    """D'après celles de MakeHuman, refaites avec bien moins de points. Celles du bas et la langue suivent la mâchoire."""
    mh = lambda v: np.c_[v[:, 0], v[:, 2], -v[:, 1]] * 10  # de nos mètres au repère de MakeHuman
    poser = lambda nom, v: corps.metres(corps.worn(nom, mh(v))[0])
    bouge = mine("bouche")
    q, ouvert = poser("teeth_teeth_base", sq.v), poser("teeth_teeth_base", sq.v + bouge)
    pere = np.arange(len(q))
    def chef(i):
        while pere[i] != i:
            i = pere[i]
        return i
    for f in corps.worn("teeth_teeth_base", mh(sq.v))[1]:
        for a in f[1:]:
            pere[chef(int(a))] = chef(int(f[0]))
    chefs = np.array([chef(i) for i in range(len(q))])
    une = [np.flatnonzero(chefs == c) for c in np.unique(chefs)]
    une = [i for i in une if len(i) < 200]  # sans les gencives
    affine = lambda a, b: np.linalg.lstsq(np.c_[a, np.ones(len(a))], b - a, rcond=None)[0]
    V, U, F, D, sens = [], [], [], [], []
    for bas in (False, True):
        rang = [i for i in une if ((ouvert - q)[i, 2].mean() < -0.003) == bas]
        rang.sort(key=lambda i: np.arctan2(q[i, 0].mean(), -(q[i, 1].mean() + 0.09)))
        centre = np.array([q[i].mean(0) for i in rang])
        suit = affine(q[np.concatenate(rang)], ouvert[np.concatenate(rang)]) if bas else np.zeros((4, 3))
        milieu = (len(rang) - 1) / 2
        for k in range(2, len(rang) - 2):
            t = unit((centre[k + 1] - centre[k - 1]) * [1, 1, 0])
            n = np.array([t[1], -t[0], 0.0])  # vers les lèvres
            p = q[rang[k]]
            x, y = p @ t, p @ n
            au_bord, racine = (p[:, 2].max(), p[:, 2].min()) if bas else (p[:, 2].min(), p[:, 2].max())
            loin_ = int(abs(k - milieu))  # 0 : les incisives du milieu, 2 : la canine
            s, h = np.array([-1, -0.5, 0.5, 1.0]), np.array([0, 0, 0.42, 1.0])  # le dessous de la dent, puis sa face
            S, H = np.meshgrid(s, h)
            fond = np.array([0.0036, 0.0007, 0.0, 0.0006])[:, None] + 0.0016 * np.abs(S) ** 3
            bout = np.array([0.0006, 0, 0, 0])[:, None] + (H == 0) * (0.0007 * np.abs(S) ** 3 - (0.0007 * (np.abs(S) < 0.9) if loin_ == 2 else 0))
            z = au_bord + (racine - au_bord) * H + np.sign(racine - au_bord) * bout
            large = (x.max() - x.min()) / 2 * (1 - 0.16 * H)
            v = ((x.max() + x.min()) / 2 + S * large)[..., None] * t + (y.max() - fond)[..., None] * n + z[..., None] * [0, 0, 1.0]
            v = v.reshape(-1, 3)
            image = min(4, max(0, loin_ - 1)) if loin_ > 1 else 0
            uv = np.stack([DENTS[0] + (image + 0.5 + 0.49 * S) * UNE_DENT[0], DENTS[1] + np.clip(H, 0.02, 0.98) * UNE_DENT[1]], -1).reshape(-1, 2)
            F.append(oriente(v, grille(4, 4, False), np.repeat([n + [0, 0, 0.3 if bas else -0.3]], len(v), 0)) + sum(map(len, V)))
            D.append(np.c_[v, np.ones(len(v))] @ suit + [0, 0, 0])
            V.append(v + [0, 0, -0.0025 if bas else -0.0015]), U.append(uv)
    # La langue, posée derrière les dents du bas
    p = poser("tongue_tongue01", sq.v)
    X, Y = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 6))
    y = p[:, 1].min() + 0.004 + Y * 0.045
    pres = [np.abs(p[:, 1] - a) < max(0.005, np.abs(p[:, 1] - a).min() + 0.002) for a in y[:, 0]]
    large, haut = np.array([np.abs(p[k, 0]).max() for k in pres]), np.array([p[k, 2].max() for k in pres])
    v = np.stack([X * large[:, None] * 0.9, y, haut[:, None] - 0.004 * X ** 2 - 0.0012 * np.exp(-(X / 0.3) ** 2) - 0.003 * (Y == 0)], -1).reshape(-1, 3)
    F.append(oriente(v, grille(6, 5, False), np.repeat([[0, 0, 1.0]], len(v), 0)) + sum(map(len, V)))
    D.append(np.c_[v, np.ones(len(v))] @ suit + [0, 0, -0.004])
    V.append(v), U.append(np.stack([LANGUE[0][0] + (0.5 + 0.46 * X) * LANGUE[1], LANGUE[0][1] + (0.04 + 0.92 * Y) * LANGUE[1]], -1).reshape(-1, 2))
    v, f = np.concatenate(V), np.concatenate(F)
    return dict(v=v, n=normales(v, f), uv=np.concatenate(U), f=f, w=tete_seule(len(v)), mine_bouche=np.concatenate(D).astype(np.float32))


def poser_dents(couleur, relief, matiere):
    """Peint les dents et la langue dans le coin libre des trois images de la peau. L'ombre des lèvres et du fond de la bouche est dedans."""
    N = couleur.shape[0]
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    marge = 5
    x0, x1 = int(DENTS[0] * N) - marge, int((LANGUE[0][0] + LANGUE[1]) * N) + marge
    y0, y1 = int((1 - DENTS[1] - UNE_DENT[1]) * N) - marge, int((1 - DENTS[1]) * N) + marge
    X, Y = np.meshgrid((np.arange(x0, x1) + 0.5) / N, 1 - (np.arange(y0, y1) + 0.5) / N)
    k = (X - DENTS[0]) / UNE_DENT[0]
    image = np.clip(np.floor(k), 0, 4).astype(int)
    s, h = np.clip((k - image) * 2 - 1, -1, 1), np.clip((Y - DENTS[1]) / UNE_DENT[1], 0, 1)
    ivoire = np.array([0.94, 0.895, 0.815]) * (1 - h[..., None] * [0.02, 0.06, 0.13])
    ivoire = ivoire * np.array([1, 0.93, 0.80, 0.62, 0.45])[image][..., None]
    ivoire = ivoire * (1 - 0.30 * sm(0.35, 1.0, h))[..., None] * (1 - 0.08 * sm(0.12, 0.0, h))[..., None]
    fente = sm(0.80, 1.0, np.abs(s))[..., None]
    c = ivoire * (1 - fente * [0.26, 0.34, 0.40])
    gencive = sm(-0.03, 0.03, h - (0.95 - 0.20 * s ** 2))[..., None]
    c = c * (1 - gencive) + np.array([0.50, 0.20, 0.18]) * np.array([1, 0.9, 0.75, 0.6, 0.45])[image][..., None] * gencive
    a, b = (X - LANGUE[0][0]) / LANGUE[1], (Y - LANGUE[0][1]) / LANGUE[1]
    langue = np.array([0.70, 0.27, 0.25]) * ((1 - 0.72 * sm(0.15, 1, b)) * (1 - 0.22 * np.exp(-(((a - 0.5) / 0.07) ** 2))) * (1 - 0.35 * sm(0.3, 0.5, np.abs(a - 0.5))))[..., None]
    c = np.where((k > 5.15)[..., None], langue, c)
    couleur[y0:y1, x0:x1], relief[y0:y1, x0:x1], matiere[y0:y1, x0:x1] = np.clip(c, 0, 1), [0.5, 0.5, 1.0], [1, 0.3, 0]


# ---- Les pièces libres de MakeHuman, posées sur ce corps

def libre(nom, sq, ecart=0.0, mines=()):
    """Une pièce de MakeHuman sur les points du lanceur, avec les mimiques qui la déplacent."""
    p, faces, uvs, uv, w, mat = corps.worn(nom, sq.v)
    cle, src, U, tris = {}, [], [], []
    for f, t in zip(faces, uvs):
        ids = []
        for a, b in zip(f, t):
            c = (int(a), int(b))
            if c not in cle:
                cle[c] = len(src)
                src.append(int(a)), U.append(uv[b])
            ids.append(cle[c])
        for i in range(1, len(ids) - 1):
            tris.append([ids[0], ids[i], ids[i + 1]])
    src, tris = np.array(src), np.array(tris, np.int32)
    q = p[src]
    n = normales(q, tris, src)
    out = dict(v=q + n * ecart, n=n, f=tris, uv=np.array(U), w=tete_seule(len(q)))
    for m in mines:
        d = corps.worn(nom, sq.v + mine(m))[0][src] - q
        if np.abs(d).max() > 1e-5:
            out["mine_" + m] = d
    return out


def cils_courts(c, sq, P, bas=0.55):
    """Les cils du bas, raccourcis : chaque point se rapproche de sa racine, au bord de la paupière."""
    for s in "lr":
        h, b = paupieres(P, s)
        k = np.sign(c["v"][:, 0]) == np.sign(sq.J["eye_" + s][0])
        dh, db = loin(c["v"], h), loin(c["v"], b)
        dessous = np.flatnonzero(k & (db < dh))
        racine = dessous[db[dessous] < np.percentile(db[dessous], 40)]
        r = racine[np.linalg.norm(c["v"][dessous][:, None] - c["v"][racine][None], axis=-1).argmin(1)]
        for q in ["v"] + [m for m in c if m.startswith("mine_")]:
            c[q] = c[q].copy()
            c[q][dessous] += (c[q][r] - c[q][dessous]) * bas
    return c


def cils_longs(c, sq, P, plus):
    """Les cils du haut, allongés : chaque point s'éloigne de sa racine."""
    for s in "lr":
        h, b = paupieres(P, s)
        k = np.sign(c["v"][:, 0]) == np.sign(sq.J["eye_" + s][0])
        dh, db = loin(c["v"], h), loin(c["v"], b)
        dessus = np.flatnonzero(k & (dh <= db))
        racine = dessus[dh[dessus] < np.percentile(dh[dessus], 35)]
        r = racine[np.linalg.norm(c["v"][dessus][:, None] - c["v"][racine][None], axis=-1).argmin(1)]
        for q in ["v"] + [m for m in c if m.startswith("mine_")]:
            c[q] = c[q].copy()
            c[q][dessus] += (c[q][dessus] - c[q][r]) * plus
    return c


def affiner(c, epais, arc):
    """Des sourcils plus fins, chacun resserré autour de sa ligne, et arqués aux deux tiers."""
    v = c["v"] = c["v"].copy()
    for s in (-1, 1):
        k = np.flatnonzero(np.sign(v[:, 0]) == s)
        x = np.abs(v[k, 0])
        t = (x - x.min()) / np.ptp(x)
        ligne = np.polyval(np.polyfit(t, v[k, 2], 3), t)
        v[k, 2] = ligne + (v[k, 2] - ligne) * epais + arc * np.sin(np.pi * t ** 1.4)
    return c


def image_libre(nom, sortie, taille=512, boite=None):
    """Son image : on n'en garde que l'opacité et les clairs-obscurs, la teinte vient du jeu."""
    im = Image.open(corps.PACKS + "textures/" + nom + ".png").convert("RGBA")
    a = np.asarray(im, np.float32) / 255
    rgb, al = a[..., :3].copy(), a[..., 3:]
    l = rgb.mean(-1, keepdims=True)
    m = (l * al).sum() / max(al.sum(), 1e-6)
    l = np.clip(0.72 * l / max(m, 1e-3), 0, 1)
    # Autour des poils, la même valeur que le poil le plus proche : pas de liseré
    from texture import remplir
    n = a.shape[0]
    plein = remplir(np.repeat(l, 3, -1), al[..., 0] > 0.3)
    Image.fromarray((np.concatenate([np.clip(plein, 0, 1), al], -1) * 255).astype(np.uint8)).resize((taille, taille), Image.LANCZOS).save(sortie)


if __name__ == "__main__":
    dossier = sys.argv[1]
    sq = Squelette()
    P = np.load(dossier + "/peau.npz")
    pieces = yeux(sq, P)
    pieces["dents"] = dents(sq)
    traits = perso.LANCEUR.get("visage", {})
    pieces["cils"] = cils_courts(libre(traits.get("cils", "eyelashes_eyelashes01"), sq, 0.0, ("oeil_l", "oeil_r", "plisse")), sq, P)
    image_libre(traits.get("cils", "eyelashes_eyelashes01"), dossier + "/cils.png")
    pieces["sourcils"] = libre(traits.get("sourcils", "eyebrows_eyebrow012"), sq, 0.0009, ("sourcils_haut", "sourcils_bas", "plisse"))
    image_libre(traits.get("sourcils", "eyebrows_eyebrow012"), dossier + "/sourcils.png")
    if "cils" in perso.LANCEUR:
        cils_longs(pieces["cils"], sq, P, perso.LANCEUR["cils"])
    if "sourcils" in perso.LANCEUR:
        affiner(pieces["sourcils"], *perso.LANCEUR["sourcils"])
    for nom, d in pieces.items():
        np.savez(f"{dossier}/{nom}.npz", **d)
        print("%-12s %5d points %5d triangles" % (nom, len(d["v"]), len(d["f"])))

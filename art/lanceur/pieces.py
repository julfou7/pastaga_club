"""Des surfaces et des images pour ce qui se porte sur la tête : une nappe en lignes et colonnes, un tube, des mèches, une feuille à
peindre où la hauteur du tissu devient un relief juste. coiffer.py et chapeaux.py s'en servent."""
import json, os
import numpy as np
from PIL import Image
from cheveux import grille_ruban
from squelette import unit
from texture import flou, normales
from visage import tete_seule

MARQUES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/marques/")


def coller(*pieces):
    """Plusieurs morceaux de la même matière en une seule pièce."""
    base, out = 0, {k: [] for k in pieces[0]}
    for p in pieces:
        for k in out:
            out[k].append(p[k] + base if k == "f" else p[k])
        base += len(p["v"])
    return {k: np.concatenate(x) for k, x in out.items()}


def souder(x):
    """Des normales arrondies, même là où deux morceaux se touchent."""
    _, s = np.unique(np.round(x["v"], 5), axis=0, return_inverse=True)
    x["n"] = normales(x["v"], x["f"], s.ravel())
    return x


def nappe(P, U, V, loin_de=None, w=None, **attributs):
    """La surface des points `P` (lignes, colonnes, 3). `loin_de` : un point qu'elle regarde de dos, son endroit est de l'autre côté."""
    n, m = P.shape[:2]
    i = np.arange(n * m).reshape(n, m)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    f = np.concatenate([np.stack([a, b, c], -1), np.stack([a, c, d], -1)])
    v = np.asarray(P, float).reshape(-1, 3)
    vers = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if loin_de is not None and (vers * (v[f].mean(1) - loin_de)).sum() < 0:
        f = f[:, ::-1]
    f = f[np.linalg.norm(vers, axis=1) > 1e-10]
    uv = np.stack(np.broadcast_arrays(U, V, np.zeros((n, m)))[:2], -1).reshape(-1, 2).astype(float)
    out = dict(v=v, f=f.astype(np.int32), uv=uv, w=tete_seule(len(v)) if w is None else w)
    for k, x in attributs.items():
        x = np.asarray(x, float)
        out[k] = np.broadcast_to(x, (n, m) + x.shape[2:]).reshape((-1,) + x.shape[2:])
    return souder(out)


def cercle(axe):
    """Deux directions en travers de `axe`."""
    axe = unit(np.asarray(axe, float))
    a = unit(np.cross(axe, [0.31, 0.94, 0.12] if abs(axe[1]) < 0.9 else [1.0, 0, 0]))
    return a, np.cross(axe, a)


def tube(ligne, rayon, cotes=7, ferme=False, aplat=1.0, vers=(0, 0, 1.0), **attributs):
    """Un tube le long d'une ligne ; `aplat` : plus épais dans la direction `vers`, comme une branche de lunettes."""
    ligne, vers = np.asarray(ligne, float), np.asarray(vers, float)
    d = unit(np.roll(ligne, -1, 0) - np.roll(ligne, 1, 0) if ferme else np.gradient(ligne, axis=0))
    h = unit(vers - d * (d @ vers)[:, None])
    l = np.cross(d, h)
    r = np.broadcast_to(rayon, len(ligne)).astype(float)
    if ferme:
        ligne, h, l, r = (np.concatenate([x, x[:1]]) for x in (ligne, h, l, r))
    q = np.linspace(0, 2 * np.pi, cotes + 1)
    P = ligne[:, None] + (np.cos(q)[None, :, None] * l[:, None] + np.sin(q)[None, :, None] * h[:, None] * aplat) * r[:, None, None]
    P[:, -1] = P[:, 0]
    if not ferme:  # ses deux bouts sont fermés
        P = np.concatenate([np.repeat(ligne[:1, None], cotes + 1, 1), P, np.repeat(ligne[-1:, None], cotes + 1, 1)])
    x = nappe(P, attributs.pop("u", 0.0) + np.zeros((1, 1)), attributs.pop("v", 0.0) + np.zeros((1, 1)), **attributs)
    # L'endroit est dehors
    f, v = x["f"], x["v"]
    c = v[f].mean(1)
    pres = ligne[((c[:, None] - ligne[None]) ** 2).sum(-1).argmin(1)]
    if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * (c - pres)).sum() < 0:
        x["f"] = f[:, ::-1].copy()
        x["n"] = -x["n"]
    return x


class Rubans:
    """Des mèches : des rubans de quelques segments, peints de cheveux. `haut`, `bas` : où sont leur racine et leur pointe dans l'image."""

    def __init__(self, haut=1.0, bas=0.0):
        self.haut, self.bas = haut, bas
        self.p, self.base = {k: [] for k in ("v", "n", "uv", "f", "w", "a_fil", "a_ton")}, 0

    def ajoute(self, lignes, larges, normes, ton, bandes, cotes=None, w=None, places=None):
        """`lignes` (combien, places, 3), `larges` : la largeur à chaque place, `normes` : où regarde le ruban, `ton` : plus clair ou plus
        foncé, `bandes` (combien, 2) : quelle bande de l'image, `places` : où en est chaque point, de la racine (0) à la pointe (1)."""
        M, S = lignes.shape[:2]
        fil = unit(np.gradient(lignes, axis=1))
        normes = np.broadcast_to(normes, lignes.shape)
        cotes = unit(np.cross(fil, normes)) if cotes is None else np.broadcast_to(cotes, lignes.shape)
        demi = cotes * (np.broadcast_to(larges, (M, S)) / 2)[..., None]
        t = np.linspace(0, 1, S) if places is None else places
        uv = np.stack([np.broadcast_to(bandes[:, None, :], (M, S, 2)), np.broadcast_to((self.haut + (self.bas - self.haut) * t)[None, :, None], (M, S, 2))], -1)
        p = self.p
        p["v"].append(np.stack([lignes - demi, lignes + demi], 2).reshape(-1, 3))
        p["n"].append(np.stack([unit(normes - 0.35 * cotes), unit(normes + 0.35 * cotes)], 2).reshape(-1, 3))
        p["uv"].append(uv.reshape(-1, 2))
        p["f"].append((grille_ruban(S)[None] + np.arange(M)[:, None, None] * 2 * S).reshape(-1, 3) + self.base)
        p["w"].append(tete_seule(M * S * 2) if w is None else np.repeat(w.reshape(M * S, -1), 2, 0))
        p["a_fil"].append(np.repeat(fil.reshape(-1, 3), 2, 0))
        p["a_ton"].append(np.repeat(np.broadcast_to(ton, M), 2 * S).astype(float))
        self.base += M * S * 2

    def finir(self):
        return {k: np.concatenate(x) for k, x in self.p.items()}


# ---- Les images

class Feuille:
    """Une image à peindre par bandes, chacune avec sa taille en mètres. `propre` : 1 là où l'image garde sa couleur, 0 là où le tissu
    prend la teinte choisie par le jeu."""

    def __init__(self, large, haut):
        self.L, self.H = large, haut
        self.clair, self.couleur, self.propre = np.ones((haut, large), np.float32), np.ones((haut, large, 3), np.float32), np.zeros((haut, large), np.float32)
        self.relief = np.broadcast_to(np.float32([0, 0, 1]), (haut, large, 3)).copy()
        self.patron = {}  # les bandes à nommer, pour ce que le jeu peint lui-même

    def bande(self, x0, y0, x1, y1, metres, peindre, nom=None):
        """`peindre(s, t)` rend (hauteur, clair, couleur, propre) ; s va de gauche à droite et t de bas en haut, en mètres."""
        n, m = y1 - y0, x1 - x0
        if nom:
            self.patron[nom] = [round(float(x), 5) for x in (x0 / self.L, y0 / self.H, x1 / self.L, y1 / self.H, *metres)]
        s, t = np.meshgrid((np.arange(m) + 0.5) / m * metres[0], (1 - (np.arange(n) + 0.5) / n) * metres[1])
        h, clair, couleur, propre = peindre(s, t)
        h = np.broadcast_to(h, s.shape).astype(np.float32)
        r = np.stack([-np.gradient(h, axis=1) * m / metres[0], np.gradient(h, axis=0) * n / metres[1], np.ones_like(h)], -1)
        z = np.s_[y0:y1, x0:x1]
        self.relief[z] = r / np.linalg.norm(r, axis=-1, keepdims=True)
        self.clair[z], self.couleur[z], self.propre[z] = clair, couleur, propre

    def tour(self, y0, y1, long, devant, haut, peindre, nom=None):
        """Une bande qui fait le tour de la tête : la moitié de ses points pour le `devant`, où est le logo, le reste pour les côtés et le
        dos. `long`, `devant` : en mètres. Le milieu de la bande est devant."""
        cote = (long - devant) / 2
        if nom:
            self.patron[nom] = [0, round(y0 / self.H, 5), 1, round(y1 / self.H, 5), round(float(long), 5), round(float(haut), 5), round(float(devant), 5)]
        for x0, x1, s0, m in ((0, self.L // 4, 0, cote), (self.L // 4, 3 * self.L // 4, cote, devant), (3 * self.L // 4, self.L, cote + devant, cote)):
            self.bande(x0, y0, x1, y1, (m, haut), lambda s, t: peindre(s + s0, t))

    def ecrire(self, dossier, nom):
        c = np.clip(self.couleur * self.clair[..., None] * 0.96, 0, 1)
        Image.fromarray((np.dstack([c, 0.5 + 0.5 * np.clip(self.propre, 0, 1)]) * 255 + 0.5).astype(np.uint8)).save(f"{dossier}/{nom}_couleur.png")
        Image.fromarray((np.clip(self.relief * 0.5 + 0.5, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f"{dossier}/{nom}_relief.png")
        with open(f"{dossier}/{nom}_patron.json", "w") as f:
            json.dump(self.patron, f)


def devant(colonnes, large):
    """Où lire, dans une bande peinte par `Feuille.tour`, chaque colonne d'un tour de tête. `large` : combien de colonnes de chaque côté du
    milieu font le devant."""
    i = np.arange(colonnes + 1) - colonnes // 2
    return np.interp(i, [-colonnes // 2, -large, large, colonnes // 2], [0, 0.25, 0.75, 1])


def piqure(d, le_long, pas=0.0042, large=0.0011):
    """Une ligne de points de couture là où `d` vaut 0 : sa hauteur, et l'ombre qu'elle fait."""
    k = np.exp(-((d / large) ** 2))
    return k * 0.0003 * np.where(np.sin(le_long * 2 * np.pi / pas) > -0.35, 0.8, -1.1), 1 - 0.20 * k


def logo(nom, s, t, centre, large):
    """Un logo inventé du jeu (docs/marques), posé à plat : 1 là où il y a de l'encre."""
    a = np.asarray(Image.open(MARQUES + nom + ".png").convert("RGBA").split()[3], np.float32) / 255
    h, w = a.shape
    pas = large / w
    a = flou(a, (s[0, 1] - s[0, 0]) / pas * 0.4)
    x, y = ((s - centre[0]) / pas + w / 2).astype(int), (h / 2 - (t - centre[1]) / pas).astype(int)
    ok = (x >= 0) & (y >= 0) & (x < w) & (y < h)
    return np.where(ok, a[np.clip(y, 0, h - 1), np.clip(x, 0, w - 1)], 0)


def hexa(c):
    return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def encre(k, couleur):
    """La couleur d'une impression : la sienne là où il y a de l'encre, blanc ailleurs (le tissu y prend sa teinte)."""
    return np.where(k[..., None] > 0.02, hexa(couleur), 1.0)

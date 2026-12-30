"""Des cheveux et des barbes plantés mèche par mèche. Chaque mèche est un ruban peint de cheveux : elle sort d'une racine, suit le peigne
et le crâne, monte sur les mèches de derrière et finit en pointe. Vers la lisière elles sont plus rares, plus courtes et plus fines : c'est
ce qui fait une vraie implantation. coiffes.py s'en sert."""
import numpy as np
from PIL import Image, ImageDraw
from coiffer import MINES, decouper, semer
from pieces import Rubans
from sculpte import bruit, lisse
from squelette import unit
from texture import remplir

EPAISSE, FINE = dict(haut=0.998, bas=0.504), dict(haut=0.496, bas=0.004)  # où sont les mèches dans l'image


def _peindre(brins, large, haut, Z):
    """Des cheveux sur une feuille : (place des points, épaisseur au départ, clarté), les plus clairs dessus."""
    al, lu = Image.new("L", (large * Z, haut * Z), 0), Image.new("L", (large * Z, haut * Z), 0)
    da, dl = ImageDraw.Draw(al), ImageDraw.Draw(lu)
    for x, y, gros, ton in sorted(brins, key=lambda b: b[3]):
        n = len(x)
        for i in range(n - 1):
            t = i / (n - 1)
            g = max(1, int(round(Z * gros * (1 - 0.72 * t ** 2.2))))
            seg = [(x[i] * Z, y[i] * Z), (x[i + 1] * Z, y[i + 1] * Z)]
            da.line(seg, fill=255, width=g)
            dl.line(seg, fill=int(255 * np.clip(ton * (0.80 + 0.20 * t), 0, 1)), width=g)
    a, l = (np.asarray(k.resize((large, haut), Image.BOX), np.float32) / 255 for k in (al, lu))
    l = np.where(a > 0.02, l / np.maximum(a, 0.02), 0)
    return np.clip(a * 1.15, 0, 1), l


def image_meches(chemin, N=512, graine=3, onde=0.0):
    """Seize mèches, la racine en haut : huit pleines, huit de quelques cheveux seulement, pour la lisière et les épis."""
    rng, L, H = np.random.default_rng(graine), N // 8, N // 2
    A, B = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    for rang, (combien, gros) in enumerate(((95, (0.8, 1.7)), (22, (0.7, 1.4)))):
        for b in range(8):
            brins, cible, penche = [], rng.uniform(0.32, 0.68), rng.normal(0, 0.06)
            touffes = rng.uniform(0.62, 1.0, 9)
            for _ in range(combien):
                x0 = 0.5 + 0.40 * np.sign(u := rng.uniform(-1, 1)) * abs(u) ** (0.9 if rang == 0 else 1.0)
                fin = rng.uniform(0.50, 0.99) if rang == 0 else rng.uniform(0.45, 0.99)
                t = np.linspace(0, 1, 26)
                serre = rng.uniform(0.10, 0.60) * (1.0 if rang == 0 else 0.8)  # comme elle se resserre vers sa pointe
                x = x0 + (cible - x0) * serre * t ** 1.7 + penche * t + rng.normal(0, 0.05) * t ** 2 + (0.012 + onde) * np.sin(t * rng.uniform(4, 8) + rng.uniform(0, 6.3))
                ton = np.clip(touffes[int(np.clip(x0, 0, 0.999) * 9)] * rng.uniform(0.62, 1.12), 0.22, 0.95)
                debut = 0.085 * rng.random() ** 1.3  # les racines ne s'alignent pas
                brins.append((np.clip(x, 0.035, 0.965) * L, (debut + t * (fin - debut)) * H, rng.uniform(*gros), ton))
            a, l = _peindre(brins, L, H, 5)
            A[rang * H:(rang + 1) * H, b * L:(b + 1) * L], B[rang * H:(rang + 1) * H, b * L:(b + 1) * L] = a, l
    B = remplir(B, A > 0.3)
    B = B[..., 0] if B.ndim == 3 else B
    Image.fromarray((np.dstack([B, B, B, A]) * 255 + 0.5).astype(np.uint8)).save(chemin)


def image_barbe(chemin, N=512, graine=6):
    """Pareil pour la barbe : des poils plus gros, moins serrés, chacun pour soi, un peu tordus. En bas, presque un par un."""
    rng, L, H = np.random.default_rng(graine), N // 8, N // 2
    A, B = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    for rang, (combien, gros) in enumerate(((52, (1.2, 2.1)), (8, (1.2, 1.9)))):
        for b in range(8):
            brins = []
            for _ in range(combien):
                x0, debut = rng.uniform(0.08, 0.92), 0.42 * rng.random() ** 0.8 if rang == 0 else rng.uniform(0, 0.55)
                fin = debut + rng.uniform(0.40, 0.70) * (1 if rang == 0 else 0.72)
                t = np.linspace(0, 1, 22)
                x = x0 + rng.normal(0, 0.085) * t + rng.normal(0, 0.10) * t ** 2 + 0.018 * np.sin(t * rng.uniform(3, 7) + rng.uniform(0, 6.3))
                brins.append((np.clip(x, 0.04, 0.96) * L, np.minimum(debut + (fin - debut) * t, 0.99) * H, rng.uniform(*gros), rng.uniform(0.42, 0.95)))
            a, l = _peindre(brins, L, H, 5)
            A[rang * H:(rang + 1) * H, b * L:(b + 1) * L], B[rang * H:(rang + 1) * H, b * L:(b + 1) * L] = a, l
    B = remplir(B, A > 0.3)
    B = B[..., 0] if B.ndim == 3 else B
    Image.fromarray((np.dstack([B, B, B, A]) * 255 + 0.5).astype(np.uint8)).save(chemin)


def bandes(M, rng):
    b, x = rng.integers(0, 8, M) / 8, np.array([0.002, 0.123])
    u = np.stack([b + x[0], b + x[1]], -1)
    k = rng.random(M) < 0.5
    u[k] = u[k, ::-1]
    return u


def planter(P, f, c, densite, combien, rng, sens, longs, haut, large=0.010, leve=25.0, segments=5, inertie=0.45, colle=0.75, desordre=0.18, touffe=0.35, combien_touffes=70,
            lisiere=None, tombe=0.0, vague=0.0, periode=0.05, fines=0.10, ton=(0.74, 1.18), racine=0.52, tourne=0.35, garde=None, pend=False, fin=None, poids=None):
    """Une chevelure. Tout ce qui suit est lu à la racine de chaque mèche, ou là où elle passe.
    `densite(p)` : où sont les racines, de 0 à 1 ; `sens(p)` : le sens du peigne ; `longs(p)` : la longueur ; `haut(p)` : l'épaisseur de la coiffure ; `leve` : l'angle à la racine ;
    `colle` : comme la mèche revient à cette épaisseur ; `desordre` : l'écart au peigne ; `touffe` : comme les pointes voisines se rejoignent ;
    `lisiere(p)` : la distance au bord des cheveux, en mètres ; `pend` : de longs cheveux ; `fin` : la hauteur où ils
    s'arrêtent, et leur plus grande longueur ; `poids(q)` : ce que chaque os en porte ; `tombe` : le poids ; `vague`, `periode` : l'onde, en mètres."""
    g, (v, n) = decouper(f, densite(P["v"].astype(float)) > -1, 2, P["v"].astype(float), P["n"].astype(float))
    d = densite(v)
    p, n = semer(v, g, d, combien, rng, n)
    n, M, S = unit(n), len(p), segments + 1
    bord = np.full(M, 1.0) if lisiere is None else lisse(0.0, 0.016, lisiere(p))  # 0 au bord, 1 dans les cheveux
    L = longs(p) * rng.uniform(0.80, 1.18, M) * (0.55 + 0.45 * bord)
    couche = rng.beta(1.6, 1.3, M)  # chacune à sa hauteur dans l'épaisseur
    ecart = np.stack([bruit(p, 110, 11 + k, 2) for k in range(3)], -1) * 1.5 * desordre + rng.normal(0, desordre * 0.45, (M, 3))

    def peigne(x):
        s = sens(x)
        r = unit(x - c.O)
        s = unit(s) + ecart
        return unit(s - r * (s * r).sum(-1, keepdims=True) * 0.9)
    a = np.radians((leve(p) if callable(leve) else leve) + rng.normal(0, 7, M))[:, None]

    def grandir(L, segments, places):
        q = [p - n * 0.0012]
        d = unit(np.cos(a) * peigne(p) + np.sin(a) * n)
        for k in range(1, segments + 1):
            t, pas = places[k], (L * (places[k] - places[k - 1]))[:, None]
            x = q[-1] + d * pas
            r = unit(x - c.O)
            fait = np.linalg.norm(q[-1] - p, axis=1) + pas[:, 0]  # l'épaisseur se gagne en deux centimètres, ou sur sa moitié si elle est courte
            h, cible = c.hors(x), haut(x) * (0.30 + 0.85 * couche) * lisse(0, 1, fait / np.minimum(0.45 * L, 0.022)) * (0.35 + 0.65 * bord) + 0.0012
            tient = colle * lisse(c.oeil[2] - 0.045, c.oeil[2] + 0.005, x[:, 2]) if pend else colle  # plus bas, elle pend : rien ne la ramène au cou
            x = x + r * np.where(h < cible, cible - h, (cible - h) * tient)[:, None]
            if garde is not None:
                x = garde(x)
            va = unit(x - q[-1])
            x = q[-1] + va * pas
            q.append(x)
            chute = lisse(c.oeil[2] + 0.02, c.oeil[2] - 0.03, x[:, 2])[:, None] if pend else 0
            d = unit((inertie * va + (1 - inertie) * peigne(x)) * (1 - 0.9 * chute) - np.array([0, 0, 1.0]) * (tombe * t + chute))
        return q
    if fin is not None:  # elle s'arrête à une hauteur : la première passe mesure sa longueur
        q = np.stack(grandir(np.full(M, fin[1]), 40, np.linspace(0, 1, 41)), 1)
        bas = q[..., 2] < fin[0] + 0.010 * (couche - 0.5)[:, None] + 0.007 * rng.normal(0, 1, (M, 1))
        L = fin[1] * np.where(bas.any(1), bas.argmax(1), 40) / 40
        L = np.maximum(L, 0.03)
    places = np.linspace(0, 1, S) ** (1.5 if pend else 1.0)  # de longs cheveux tournent surtout sur le crâne
    q = grandir(L, segments, places)
    phase = bruit(p, 60, 21, 2) * 4
    q = np.stack(q, 1)
    fil = unit(np.gradient(q, axis=1))
    dehors = unit(q - c.O)
    cote = unit(np.cross(fil, dehors))
    t = places
    if vague:
        q = q + (cote * 0.8 + dehors * 0.6) * (vague * np.sin(2 * np.pi * L[:, None] * t / periode + phase[:, None] + 0.4 * rng.normal(0, 1, (M, 1))) * lisse(0.08, 0.5, t))[..., None]
    if touffe:  # les pointes voisines se rejoignent
        guides = rng.choice(M, min(M, combien_touffes), replace=False)
        a = ((q[:, None, 0] - q[None, guides, 0]) ** 2).sum(-1).argmin(1)
        q = q + (q[guides][a] - q) * (touffe * t ** 1.6 * rng.uniform(0.5, 1.2, (M, 1)))[..., None] * lisse(0.03, 0.012, np.linalg.norm(q[guides][a][:, 0] - q[:, 0], axis=1))[:, None, None]
    fil = unit(np.gradient(q, axis=1))
    dehors = unit(q - c.O)
    cote = unit(np.cross(fil, dehors) + dehors * rng.normal(0, tourne, (M, 1))[:, None])
    propre = np.cross(cote, fil)
    propre = unit(propre * np.sign((propre * dehors).sum(-1, keepdims=True) + 1e-9))
    fine = (rng.random(M) < fines) | (not pend) & (bord < rng.uniform(0.35, 0.95, M))
    W = ((large(p) if callable(large) else large) * rng.uniform(0.75, 1.20, M))[:, None] * (1 - (0.10 if pend else 0.38) * t ** 2)[None] * np.where(fine, 0.85, 1)[:, None]
    if lisiere is not None:  # au bord, une mèche ne déborde pas de la lisière
        W = np.minimum(W, 0.0045 + 1.7 * np.maximum(lisiere(p), 0)[:, None] + 0.004 * t[None])
    # La racine est dans l'ombre des autres, la pointe au soleil
    clair = rng.uniform(*ton, M)[:, None] * (racine + (1.10 - racine) * lisse(0, 0.75, t))[None] * (0.80 + 0.26 * couche)[:, None]
    clair = clair * (1 + 0.10 * bruit(p, 140, 5, 2))[:, None] + (1 - bord)[:, None] * 0.10
    out = []
    for qui, ou in ((~fine, EPAISSE), (fine, FINE)):
        if not qui.any():
            continue
        R, m = Rubans(**ou), int(qui.sum())
        R.ajoute(q[qui], W[qui], unit(0.62 * dehors + 0.38 * propre)[qui], np.ones(m), bandes(m, rng), cote[qui], None if poids is None else poids(q[qui]), places=places)
        x = R.finir()
        x["a_ton"] = np.repeat(clair[qui].ravel(), 2)
        out.append(x)
    from pieces import coller
    return coller(*out)


def pelage(P, f, c, densite, combien, rng, sens, longs, leve, large=0.0085, segments=2, courbe=0.6, desordre=0.22, ton=(0.82, 1.28), racine=0.90, tourne=0.25, serre=0.0):
    """Une barbe : des petites mèches de poils séparés, couchées sur la peau, qui suivent les mimiques. `densite` : de 0 à 1 ; elles sont
    fines là où elle est faible. `leve` : l'angle à la racine, en degrés ; `courbe` : comme elles se recouchent."""
    mines = [m for m in MINES if "mine_" + m in P.files]
    g, champs = decouper(f, densite > 0.02, 2, P["v"].astype(float), P["n"].astype(float), densite.astype(float), *(P["mine_" + m].astype(float) for m in mines))
    v, n, d, *bouge = champs
    p, n, dens, *bouge = semer(v, g, d, combien, rng, n, d, *bouge) if d.ndim == 2 else semer(v, g, d, combien, rng, n, d[:, None], *bouge)
    n, dens, M, S = unit(n), dens[:, 0], len(p), segments + 1
    s = unit(sens(p)) + np.stack([bruit(p, 170, 31 + k, 2) for k in range(3)], -1) * 1.5 * desordre + rng.normal(0, desordre * 0.7, (M, 3))
    s = unit(s - n * (s * n).sum(1, keepdims=True))
    t = np.linspace(0, 1, S)
    a = np.radians(leve(p) + rng.normal(0, 7, M))[:, None] * (1 - courbe * t)
    pas = np.cos(a)[..., None] * s[:, None] + np.sin(a)[..., None] * n[:, None]
    L = longs(p) * rng.uniform(0.75, 1.22, M)
    q = p[:, None] - n[:, None] * 0.0008 + np.concatenate([np.zeros((M, 1, 3)), np.cumsum((pas[:, 1:] + pas[:, :-1]) / 2, 1)], 1) * (L / segments)[:, None, None]
    if serre:  # une longue barbe finit en pointe
        q[..., 0] *= 1 - serre * (t ** 1.5)[None] * np.clip(L / 0.03, 0, 1)[:, None]
    cote = unit(np.cross(s, n) + n * rng.normal(0, tourne, M)[:, None])[:, None] * np.ones((1, S, 1))
    propre = np.cross(cote, pas)
    propre = unit(propre * np.sign((propre * n[:, None]).sum(-1, keepdims=True) + 1e-9))
    fine = dens < rng.uniform(0.25, 0.85, M)
    W = ((large(p) if callable(large) else large) * rng.uniform(0.8, 1.2, M))[:, None] * (1 - 0.25 * t ** 2)[None]
    clair = rng.uniform(*ton, M)[:, None] * (racine + (1.08 - racine) * lisse(0, 0.8, t))[None] * (1 + 0.12 * bruit(p, 200, 6, 2))[:, None]
    from pieces import coller
    out = []
    for qui, ou in ((~fine, EPAISSE), (fine, FINE)):
        if not qui.any():
            continue
        R, m = Rubans(**ou), int(qui.sum())
        R.ajoute(q[qui], W[qui], unit(0.70 * n[:, None] + 0.30 * propre)[qui], np.ones(m), bandes(m, rng), cote[qui])
        x = R.finir()
        x["a_ton"] = np.repeat(clair[qui].ravel(), 2)
        x.update({"mine_" + k: np.repeat(y[qui], 2 * S, 0) for k, y in zip(mines, bouge)})
        out.append(x)
    return coller(*out)

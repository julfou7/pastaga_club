"""Une coupe de cheveux, en deux pièces : la calotte, qui suit le crâne et reste sous un chapeau, et les mèches par-dessus.
python cheveux.py dossier   ->  cheveux.npz, cheveux.png (calotte), meches.npz, meches.png
La calotte est la coiffure « short02 » de MakeHuman (CC0), teinte par le jeu. Les mèches sont calculées ici."""
import sys
import numpy as np
from PIL import Image, ImageDraw
import perso
import corps
from squelette import NUM, OS, Squelette, unit
from texture import flou, normales, remplir
from visage import libre, tete_seule

BANDES = 8  # combien de mèches différentes dans l'image


def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def calotte(sq, dossier, N=1024):
    c = libre("hair_short02", sq)
    # Points jumeaux : même place, images différentes
    _, soude = np.unique(np.round(c["v"], 5), axis=0, return_inverse=True)
    soude = soude.ravel()
    c["n"] = normales(c["v"], c["f"], soude)
    im = np.asarray(Image.open(corps.PACKS + "textures/hair_short02.png").convert("RGBA"), np.float32) / 255
    im = im.copy()
    im[int(len(im) * 0.965):] = 0  # la signature de MakeHuman, en bas de l'image
    l, a = im[..., :3].mean(-1), im[..., 3]
    # La lisière est peinte dans l'image : à quel point les cheveux sont pleins à chaque point
    k = len(a) // 90
    doux = flou(a, k)
    y, x = np.clip(((1 - c["uv"][:, 1]) * len(a)).astype(int), 0, len(a) - 1), np.clip((c["uv"][:, 0] * len(a)).astype(int), 0, len(a) - 1)
    plein = np.zeros(soude.max() + 1)
    np.maximum.at(plein, soude, doux[y, x])
    c["plein"] = plein[soude]
    # Au-dessus de la peau partout, pour que le crâne ne perce jamais ; presque collée à la lisière. Les côtés sont coupés court : plus
    # loin de la peau, on verrait le jour entre la tempe et les cheveux. L'oreille ne compte pas, elle sort des cheveux.
    P = np.load(dossier + "/peau.npz")
    tete = (P["v"][:, 2] > c["v"][:, 2].min() - 0.02) & ~(perso.oreille("l") | perso.oreille("r"))[P["src"]]
    pv, pn = P["v"][tete], P["n"][tete]
    oeil = sq.J["eye_l"][2]
    mini = 0.0005 + 0.0017 * lisse(0.25, 0.9, c["plein"])
    combien = np.bincount(soude)
    for _ in range(5):
        i = np.array([np.linalg.norm(pv - q, axis=1).argmin() for q in c["v"]])
        haut = ((c["v"] - pv[i]) * pn[i]).sum(1)
        maxi = mini + 0.0003 + 0.0013 * lisse(0.6, 1.0, c["plein"]) + 0.04 * lisse(oeil + 0.055, oeil + 0.090, c["v"][:, 2])
        d = np.maximum(0, mini - haut) + np.minimum(0, maxi - haut)
        c["v"] = c["v"] + np.stack([np.bincount(soude, x) / combien for x in (pn[i] * d[:, None]).T], -1)[soude]
    garde = (c["plein"][c["f"]] > 0.02).any(1)
    c["f"] = c["f"][garde]
    c["n"] = normales(c["v"], c["f"], soude)
    l = remplir(l, a > 0.5)
    fond = flou(l, 60)
    fin = np.clip(l / np.maximum(fond, 0.02), 0.2, 2.4)
    g = np.clip(0.60 * fin ** 1.15, 0, 1)
    # Le même dessin donne le relief des cheveux
    h = flou(g, 1.2)
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 5.0, -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 5.0
    n = np.stack([-dx, -dy, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    red = lambda x, k: Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((k, k), Image.BOX)
    red(np.dstack([g, g, g, a]), N).save(dossier + "/cheveux.png")
    red(n * 0.5 + 0.5, N).save(dossier + "/cheveux_relief.png")
    return c


def surface(v, f, n, combien, poids, rng):
    """Des points tirés au hasard sur la calotte, bien répartis."""
    A = v[f]
    aire = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) / 2 * poids[f].mean(1)
    t = rng.choice(len(f), combien * 6, p=aire / aire.sum())
    r = rng.random((len(t), 2))
    r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
    k = np.c_[1 - r.sum(1), r]
    p = (A[t] * k[..., None]).sum(1)
    nn = unit((n[f[t]] * k[..., None]).sum(1))
    w = (poids[f[t]] * k).sum(1)
    # On garde les plus éloignés les uns des autres (échantillonnage de Poisson approché)
    garde, loin_ = [int(rng.integers(len(p)))], None
    loin_ = np.linalg.norm(p - p[garde[0]], axis=1) * np.sqrt(np.maximum(w, 1e-3))
    for _ in range(combien - 1):
        i = int(loin_.argmax())
        garde.append(i)
        loin_ = np.minimum(loin_, np.linalg.norm(p - p[i], axis=1) * np.sqrt(np.maximum(w, 1e-3)))
    return p[garde], nn[garde], w[garde]


def meches(sq, c, combien=620, segments=4, graine=8):
    rng = np.random.default_rng(graine)
    v, f, n, plein = c["v"], c["f"], c["n"], c["plein"]
    haut, oeil = v[:, 2].max(), sq.J["eye_l"][2]
    epi = v[np.argmin(np.linalg.norm(v - [0.012, v[:, 1].max() - 0.055, haut - 0.012], axis=1))]
    dessus = lisse(oeil + 0.038, oeil + 0.092, v[:, 2])
    densite = 0.45 + 1.0 * dessus
    tempe = (1 - dessus) * lisse(sq.J["head"][1] + 0.01, sq.J["head"][1] - 0.03, v[:, 1])  # devant l'oreille, seulement là où c'est plein
    P, Nn, _ = surface(v, f, n, combien, densite * lisse(0.45 + 0.27 * tempe, 0.8 + 0.15 * tempe, plein), rng)
    top = lisse(oeil + 0.038, oeil + 0.092, P[:, 2])
    front = lisse(-0.02, -0.10, P[:, 1]) * top
    # Le sens du peigne : il part de l'épi, vers l'avant et un peu de côté dessus, vers le bas ailleurs
    d = unit(P - epi)
    cote = np.stack([np.full(len(P), 0.55), np.full(len(P), -0.55), np.zeros(len(P))], -1)
    d = d + cote * (0.9 * top + 0.6 * front)[:, None]
    d = d * top[:, None] + np.stack([0 * P[:, 0], 0.30 * np.ones(len(P)), -np.ones(len(P))], -1) * (1 - top)[:, None]
    d = d + rng.normal(0, 0.16, d.shape)
    d = unit(d - Nn * (d * Nn).sum(1, keepdims=True))
    long = (0.0095 + 0.0165 * top + 0.006 * front) * rng.uniform(0.78, 1.15, len(P))
    leve = np.radians(13 + 15 * top + 22 * front + rng.normal(0, 4, len(P)))
    large = (0.0066 + 0.0022 * top) * rng.uniform(0.8, 1.15, len(P))
    S = segments + 1
    t = np.linspace(0, 1, S)
    V, NN, U, FF, T_ = [], [], [], [], []
    bande = rng.integers(0, BANDES, len(P))
    tourne = rng.normal(0, 0.22, len(P))
    for i in range(len(P)):
        a = leve[i] * (1 - 1.15 * t)  # elle se lève, puis retombe
        pas = np.cos(a)[:, None] * d[i] + np.sin(a)[:, None] * Nn[i]
        ligne = P[i] - Nn[i] * 0.001 + np.concatenate([[np.zeros(3)], np.cumsum((pas[1:] + pas[:-1]) / 2, 0)]) * long[i] / segments
        cote_ = unit(np.cross(d[i], Nn[i]) + Nn[i] * tourne[i])
        lg = large[i] * (1 - 0.45 * t ** 2)[:, None] / 2
        creux = Nn[i] * 0.0006
        V.append(np.stack([ligne - cote_ * lg - creux, ligne + cote_ * lg - creux], 1).reshape(-1, 3))
        propre = unit(np.cross(cote_, pas))
        propre = propre * np.sign((propre @ Nn[i]))[:, None]
        m = unit(0.65 * Nn[i] + 0.35 * propre)
        NN.append(np.stack([unit(m - 0.35 * cote_), unit(m + 0.35 * cote_)], 1).reshape(-1, 3))
        T_.append(np.repeat(unit(pas), 2, 0))
        g = bande[i] / BANDES
        U.append(np.stack([np.tile([g + 0.004, g + 1 / BANDES - 0.004], S), np.repeat(1 - t, 2)], -1))
        FF.append(grille_ruban(S) + i * 2 * S)
    v = np.concatenate(V)
    return dict(v=v, n=np.concatenate(NN), uv=np.concatenate(U), f=np.concatenate(FF), w=tete_seule(len(v)), a_fil=np.concatenate(T_), a_ton=np.repeat(rng.uniform(0.78, 1.12, len(P)), 2 * S))


def grille_ruban(S):
    f = []
    for i in range(S - 1):
        a = 2 * i
        f += [[a, a + 1, a + 3], [a, a + 3, a + 2]]
    return np.array(f)


def image_meches(chemin, N=512, graine=4):
    """Des mèches vues de face : la racine en haut, les pointes en bas, chacune faite d'une vingtaine de cheveux."""
    rng = np.random.default_rng(graine)
    Z = 4
    L = N * Z
    al, lu = Image.new("L", (L, L), 0), Image.new("L", (L, L), 120)
    da, dl = ImageDraw.Draw(al), ImageDraw.Draw(lu)
    pas = L / BANDES
    for b in range(BANDES):
        cheveux = []
        for _ in range(34):
            x0 = rng.uniform(0.10, 0.90)
            x1 = 0.5 + (x0 - 0.5) * rng.uniform(0.45, 0.95) + rng.normal(0, 0.05)
            fin = rng.uniform(0.62, 1.0)
            cheveux.append((x0, x1, fin, rng.uniform(-0.05, 0.05), rng.uniform(0, 6), rng.uniform(0.35, 1.0)))
        cheveux.sort(key=lambda c: c[5])
        for x0, x1, fin, onde, ph, ton in cheveux:
            y = np.linspace(0, fin, 26)
            x = x0 + (x1 - x0) * (y / fin) ** 1.5 + onde * np.sin(y * 5 + ph)
            pts = [((b + np.clip(a, 0.03, 0.97)) * pas, c * L) for a, c in zip(x, y)]
            for k in range(len(pts) - 1):
                l = max(1, int(round(Z * (2.5 - 1.5 * y[k] / fin))))
                da.line(pts[k:k + 2], fill=255, width=l)
                clair = ton * (0.62 + 0.38 * lisse(0.0, 0.35, y[k]))
                dl.line(pts[k:k + 2], fill=int(255 * clair), width=l + 2)
    a = np.asarray(al.resize((N, N), Image.BOX), np.float32) / 255
    l = np.asarray(lu.resize((N, N), Image.BOX), np.float32) / 255
    l = remplir(l, a > 0.35)
    Image.fromarray((np.dstack([l, l, l, np.clip(a * 1.25, 0, 1)]) * 255 + 0.5).astype(np.uint8)).save(chemin)


if __name__ == "__main__":
    dossier = sys.argv[1]
    sq = Squelette()
    c = calotte(sq, dossier)
    m = meches(sq, c)
    image_meches(dossier + "/meches.png")
    np.savez(dossier + "/cheveux.npz", **c)
    np.savez(dossier + "/meches.npz", **m)
    print("calotte %d triangles, mèches %d triangles" % (len(c["f"]), len(m["f"])))

"""Les marques de la peau de « Mon joueur » : taches de rousseur, rides, joues rouges, bronzage, tatouages, pansement, cicatrice.
Une seule image pour tout le monde, `marques.webp`, posée par le shader de la peau (lib/lanceur.js) seulement sur ceux qui en ont.
python3 marques.py ../../public/lanceur
Dans l'image, comme sur celle de la peau : en haut le visage (rouge : rousseur, vert : rides, bleu : rougeurs), en bas à gauche le
corps entier en petit (rouge : au soleil, vert : sous les lunettes), en bas à droite six cases de dessins, trois par case.
Les dessins sont faits ici. Le programme écrit aussi où poser chaque dessin : à recopier dans lib/marks.mjs."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from joueurs import Lu

GRAND = 1024
PETIT = 410
CASE = 205
ici = sys.argv[1]
lu = Lu(os.path.join(ici, "corps.bin"))
P, U, F = lu.reels("peau.points"), lu.reels("peau.uv"), lu.entiers("peau.faces").reshape(-1, 3)
rng = np.random.default_rng(7)


def carte(n):
    """Le point du corps derrière chaque pixel de l'image. Les deux bras et les deux jambes sont au même endroit : on garde la gauche."""
    out = np.full((n, n, 3), np.nan)
    for f in F:
        if P[f, 0].mean() < 0 and P[f, 1].mean() < 1.45:
            continue
        a, b, c = (U[f] * [1, -1] + [0, 1]) * n - 0.5
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9:
            continue
        lo, hi = np.floor(np.min([a, b, c], 0)).astype(int), np.ceil(np.max([a, b, c], 0)).astype(int)
        lo, hi = np.maximum(lo, 0), np.minimum(hi, n - 1)
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
        v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d
        w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
        ok = (v >= -0.02) & (w >= -0.02) & (v + w <= 1.02)
        out[y[ok], x[ok]] = P[f[0]] + v[ok, None] * (P[f[1]] - P[f[0]]) + w[ok, None] * (P[f[2]] - P[f[0]])
    return out


def bosse(x):
    return np.exp(-(x ** 2))


def marche(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def entoure(m, ou, tours=6):
    """Prolonge un peu l'image au-delà de la peau : vue de loin, une couture ne se voit pas."""
    m, ou = m.copy(), ou.copy()
    for _ in range(tours):
        somme, n = np.zeros_like(m), np.zeros(ou.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            o = np.roll(ou, (dy, dx), (0, 1))
            somme += np.roll(m, (dy, dx), (0, 1)) * o[..., None]
            n += o
        neuf = ~ou & (n > 0)
        m[neuf] = somme[neuf] / n[neuf][:, None]
        ou |= neuf
    return m


# ---- Le visage
C = carte(GRAND)
tete = ~np.isnan(C[..., 0]) & (C[..., 1] > 1.49)
tete[int(GRAND * 0.6):] = False
q = C[tete]
arbre = cKDTree(q)
X, Y, Z = np.abs(q[:, 0]), q[:, 1], q[:, 2]
devant = marche(Z, 0.06, 0.10)

rousseur = np.zeros(len(q))
# La peau sous un pixel, pour semer aussi serré partout.
pas = arbre.query(q, 2)[0][:, 1] ** 2
semis = devant * (1.0 * bosse((X - 0.026) / 0.020) * bosse((Y - 1.594) / 0.014) + 0.8 * bosse(X / 0.012) * bosse((Y - 1.606) / 0.014) + 0.10 * (Y > 1.545) * (Y < 1.69))
semis[(X < 0.030) & (abs(Y - 1.549) < 0.012)] = 0  # pas sur les lèvres
semis[(abs(X - 0.032) < 0.017) & (abs(Y - 1.623) < 0.008)] = 0  # ni dans l'œil
for i in rng.choice(len(q), 520, False, semis * pas / (semis * pas).sum()):
    r, fort = rng.uniform(0.00045, 0.00125), rng.uniform(0.35, 1.0)
    k = arbre.query_ball_point(q[i], 2.2 * r)
    rousseur[k] = np.maximum(rousseur[k], fort * (1 - marche(np.linalg.norm((q[k] - q[i]) * [1, rng.uniform(0.9, 1.4), 1], axis=1), 0.55 * r, 1.5 * r)))

# Les plis, en mètres, vus de face. Le dernier nombre : leur force.
coin = (0.0475, 1.622)
plis = [
    ([(0.0195, 1.5935), (0.0265, 1.583), (0.0335, 1.570), (0.0365, 1.557), (0.0365, 1.545)], 1.0),
    ([(0.0315, 1.541), (0.0335, 1.534), (0.0325, 1.527)], 0.55),
    ([coin, (0.053, 1.627), (0.059, 1.634)], 0.8),
    ([(0.0485, 1.6205), (0.055, 1.621), (0.0625, 1.622)], 0.9),
    ([(0.048, 1.6185), (0.053, 1.614), (0.059, 1.608)], 0.75),
    ([(0.0195, 1.612), (0.027, 1.6065), (0.036, 1.6065), (0.043, 1.610)], 0.5),
    ([(0.0065, 1.632), (0.0075, 1.640), (0.0065, 1.648)], 0.6),
    ([(0.0, 1.6565), (0.012, 1.6580), (0.024, 1.6575), (0.034, 1.6540)], 0.75),
    ([(0.0, 1.6655), (0.013, 1.6675), (0.027, 1.6670), (0.040, 1.6625)], 0.95),
    ([(0.0, 1.6755), (0.012, 1.6770), (0.024, 1.6765), (0.034, 1.6730)], 0.7),
]
face = arbre.query  # le point de peau le plus proche
avant = q[Z > 0.05]
plat = cKDTree(avant[:, :2])
creux, jour = np.zeros(len(q)), np.zeros(len(q))
for ligne, fort in plis:
    for cote in (-1, 1):
        t = np.array(ligne) * [cote, 1]
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(t, axis=0), axis=1))])
        fin = np.linspace(0, s[-1], max(20, int(s[-1] / 0.0002)))
        # Une courbe douce par les points, puis un léger tremblement : une ride n'est pas tirée à la règle.
        g = np.stack([np.polyval(np.polyfit(s, t[:, k], min(3, len(t) - 1)), fin) for k in (0, 1)], -1)
        g[:, 1] += 0.00035 * np.sin(fin * 900 + cote * 1.3 + fort * 9)
        voisins = plat.query(g, 24)[1]
        sur = avant[voisins[np.arange(len(g)), avant[voisins][..., 2].argmax(1)]]
        # Les plis du front passent d'un côté à l'autre : ils ne s'amincissent qu'à leur bout.
        mince = marche(1 - fin / s[-1], 0, 0.35) * (1 if ligne[0][0] == 0 else marche(fin / s[-1], -0.15, 0.2))
        d, i = cKDTree(sur).query(q, distance_upper_bound=0.006)
        ok = np.isfinite(d)
        creux[ok] = np.maximum(creux[ok], fort * mince[i[ok]] * bosse(d[ok] / 0.00095))
        jour[ok] = np.maximum(jour[ok], fort * mince[i[ok]] * bosse((d[ok] - 0.0022) / 0.0013))
rides = 0.5 - 0.5 * creux + 0.22 * jour * (1 - creux)

rouge = devant * (0.95 * bosse((X - 0.043) / 0.019) * bosse((Y - 1.588) / 0.013) + 0.95 * bosse(X / 0.014) * bosse((Y - 1.597) / 0.012) * marche(Z, 0.135, 0.158) + 0.25 * bosse(X / 0.016) * bosse((Y - 1.517) / 0.010) + 0.25 * bosse(X / 0.045) * bosse((Y - 1.675) / 0.014))
rouge = np.maximum(rouge, 0.8 * marche(X, 0.070, 0.077) * bosse((Y - 1.61) / 0.03))

grand = np.zeros((GRAND, GRAND, 3))
grand[..., 1] = 0.5
grand[tete] = np.stack([rousseur, rides, np.clip(rouge, 0, 1)], -1)
grand = entoure(grand, tete)

# ---- Le bronzage, sur le corps entier
c = carte(PETIT)
peau = ~np.isnan(c[..., 0])
p = c[peau]
x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
bras, crane = (y < 1.45) & (y > 0.9) & (x > 0.19), y > 1.46
soleil = np.ones(len(p))
# Le tee-shirt des autres jours a la manche un peu plus longue que le polo, et le col rond.
soleil[bras] = marche(x[bras], 0.338, 0.346)
cou = (x < 0.19) & (y > 1.2) & (y < 1.5)
soleil[cou] = marche(y[cou] + 0.10 * (0.13 - z[cou]), 1.440, 1.448)
jambe = y < 0.9
soleil[jambe & (x < 0.3)] = (marche(y, 0.255, 0.265) * (1 - marche(y, 0.545, 0.555)))[jambe & (x < 0.3)]
# Les lunettes : deux verres, un pont, deux branches jusqu'aux oreilles.
verre = 1 - marche((np.abs((x - 0.034) / 0.026) ** 3 + np.abs((y - 1.619) / 0.0185) ** 3), 0.85, 1.25)
pont = (1 - marche(x, 0.012, 0.014)) * (1 - marche(abs(y - 1.626), 0.0028, 0.0042))
branche = marche(x, 0.054, 0.057) * (1 - marche(abs(y - 1.626), 0.0026, 0.0042)) * marche(z, 0.02, 0.035)
lunettes = crane * np.maximum(np.maximum(verre * (z > 0.09), pont * (z > 0.09)), branche)
petit = np.zeros((PETIT, PETIT, 3))
petit[peau] = np.stack([soleil, lunettes, 0 * x], -1)
petit = entoure(petit, peau)


# ---- Les dessins, blancs sur noir
def case(dessine, n=CASE, fois=6):
    im = Image.new("L", (n * fois, n * fois), 0)
    dessine(ImageDraw.Draw(im), n * fois / 100)
    return np.asarray(im.resize((n, n), Image.LANCZOS)) / 255


def trait(d, k, points, gros, clair=255):
    points = [(px * k, py * k) for px, py in points]
    d.line(points, fill=clair, width=round(gros * k), joint="curve")
    for px, py in (points[0], points[-1]):
        r = gros * k / 2
        d.ellipse((px - r, py - r, px + r, py + r), fill=clair)


def rond(d, k, cx, cy, r, clair=255, gros=0):
    boite = [(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k]
    d.ellipse(boite, fill=None if gros else clair, outline=clair if gros else None, width=round(gros * k))


def arc(cx, cy, r, a, b, n=40):
    t = np.radians(np.linspace(a, b, n))
    return list(zip(cx + r * np.cos(t), cy + r * np.sin(t)))


def ancre(d, k):
    rond(d, k, 50, 17, 7.5, gros=4.5)
    trait(d, k, [(50, 24), (50, 86)], 6.5)
    trait(d, k, [(33, 35), (67, 35)], 6)
    trait(d, k, arc(50, 54, 32, 12, 168), 6.5)
    for s in (-1, 1):
        d.polygon([((50 + s * a) * k, b * k) for a, b in ((36, 44), (43, 64), (24, 61))], fill=255)


def cigale(d, k):
    for s in (-1, 1):
        aile = [(50 + s * a, b) for a, b in ((5, 34), (16, 40), (25, 60), (24, 82), (18, 91), (10, 76), (4, 55), (5, 34))]
        d.polygon([(a * k, b * k) for a, b in aile], fill=70)
        trait(d, k, aile, 3)
        for bout in ((22, 66), (19, 86), (12, 78)):
            trait(d, k, [(50 + s * 5, 40), (50 + s * bout[0], bout[1])], 1.8)
        rond(d, k, 50 + s * 14, 20, 4.2)
        trait(d, k, [(50 + s * 6, 13), (50 + s * 12, 5)], 2)
        trait(d, k, [(50 + s * 12, 30), (50 + s * 24, 27), (50 + s * 29, 34)], 2.6)
    d.polygon([(a * k, b * k) for a, b in ((36, 18), (64, 18), (66, 32), (58, 40), (57, 60), (50, 80), (43, 60), (42, 40), (34, 32))], fill=255)
    for yy in (50, 57, 64):
        trait(d, k, [(45, yy), (55, yy)], 1.6, 0)
    trait(d, k, [(40, 30), (60, 30)], 1.6, 0)


def astre(d, k):
    rond(d, k, 50, 50, 19, gros=5)
    for i in range(12):
        a = np.radians(30 * i)
        u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
        if i % 2:
            trait(d, k, [50 + 27 * u, 50 + 36 * u], 4)
        else:
            d.polygon([tuple((50 + r * u + w * v) * k) for r, w in ((26, 6), (26, -6), (44, 0))], fill=255)
    for s in (-1, 1):
        rond(d, k, 50 + s * 6.5, 46, 2.2)
    trait(d, k, arc(50, 50, 9, 25, 155), 3)


def boules(d, k):
    # Deux boules croisées, chacune ses stries, et le cochonnet au milieu.
    for cx, sens in ((33, 1), (67, -1)):
        rond(d, k, cx, 58, 24, 60)
        rond(d, k, cx, 58, 24, gros=4.5)
        for e in (-9, 0, 9):
            demi = np.sqrt(20 ** 2 - e ** 2)
            a = np.radians(45 * sens)
            u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
            c0 = np.array([cx, 58]) + e * v
            trait(d, k, [tuple(c0 - demi * u), tuple(c0 + demi * u)], 2.8)
    rond(d, k, 50, 25, 10, 0)
    rond(d, k, 50, 25, 8)


def pansement(d, k):
    d.rounded_rectangle([4 * k, 33 * k, 96 * k, 67 * k], 15 * k, fill=255)


def compresse(d, k):
    d.rounded_rectangle([35 * k, 36 * k, 65 * k, 64 * k], 3 * k, fill=255)
    for i in range(3):
        for j in range(3):
            for cx in (13, 74):
                rond(d, k, cx + 6.5 * i, 43 + 7 * j, 1.3, 120)


def cicatrice(d, k):
    trait(d, k, [(47, 6), (50, 30), (49, 55), (54, 94)], 8)


def points(d, k):
    for yy, large in ((24, 9), (42, 10), (60, 10), (77, 8)):
        trait(d, k, [(50 - large, yy + 2), (50 + large, yy - 2)], 2.6, 190)


vide = np.zeros((CASE, CASE))
cases = [[ancre, cigale, astre], [boules, pansement, compresse], [cicatrice, points, None]]
grand[-PETIT:] = 0
grand[-PETIT:, :PETIT] = petit
for i, trois in enumerate(cases):
    dessins = [case(f) if f else vide for f in trois]
    x0 = PETIT + CASE * i
    grand[GRAND - CASE:, x0:min(GRAND, x0 + CASE)] = np.stack(dessins, -1)[:, :GRAND - x0]
Image.fromarray((np.clip(grand, 0, 1) * 255).round().astype(np.uint8)).save(os.path.join(ici, "marques.webp"), lossless=True, quality=100, method=6)
print(os.path.getsize(os.path.join(ici, "marques.webp")) // 1024, "Ko")


# ---- Où poser les dessins : un point, vers où est le haut, et la matrice qui passe de l'image de la peau aux mètres
def pose(point, haut, vers=None):
    """`vers` : de quel côté regarde la peau, quand deux endroits sont proches."""
    m = P[F].mean(1)
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
    d = np.linalg.norm(m - point, axis=1)
    if vers is not None:
        d = d + 0.02 * (1 - n @ (np.array(vers) / np.linalg.norm(vers)))
    # La moyenne des triangles autour : un seul serait de travers.
    proches = np.argsort(d)[:10]
    N = n[proches].mean(0)
    N /= np.linalg.norm(N)
    h = np.array(haut, float) - np.dot(haut, N) * N
    h /= np.linalg.norm(h)
    r = np.cross(h, N)
    A, B = [], []
    for f in F[proches]:
        for a, b in ((0, 1), (0, 2)):
            e = P[f[b]] - P[f[a]]
            A.append(U[f[b]] - U[f[a]])
            B.append([e @ r, e @ h])
    M = np.linalg.lstsq(np.array(A), np.array(B), rcond=None)[0].T
    k = proches[0]
    lieu = {"at": U[F[k]].mean(0).round(4).tolist(), "to": M.round(3).ravel().tolist()}
    print(json.dumps(lieu), P[F[k]].mean(0).round(3), N.round(2))


for nom, a in {
    "avant-bras": ((0.415, 1.19, 0.12), (-0.5, 0.4, -0.5), (0.3, 1, 0)),
    "mollet": ((0.215, 0.385, -0.045), (0, 1, 0), (0.6, 0, -1)),
    "joue": ((0.045, 1.588, 0.135), (0.3, 1, 0)),
    "sourcil": ((0.038, 1.638, 0.145), (-0.15, 1, 0)),
    "doigt": ((0.497, 1.012, 0.362), (0.5, -0.7, 0.45), (0.3, 0.9, 0.5)),
    "grain joue": ((0.039, 1.582, 0.14), (0, 1, 0)),
    "grain lèvre": ((0.024, 1.563, 0.145), (0, 1, 0)),
}.items():
    print(nom, end=" ")
    pose(*a)

"""Ce que les autres joueurs portent sur la tête : cheveux, barbes, chapeaux, lunettes. Tout est calculé ici, sur le crâne de chacun.
LANCEUR_FORME=<nom> python coiffer.py dossier_de_la_personne   (après peau.py et visage.py)
Écrit une pièce par emplacement (coupe.npz, barbe.npz, chapeau.npz...) et ses images. Les noms des variantes sont ceux de
lib/perso.mjs. Ce qui se voit d'une pièce (matière, couleur, image) est dans la `tenue` de la personne, dans perso.py."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from chapeaux import bandeau, beret, bob, creoles, rondes, visiere
from crane import Crane
from pieces import Rubans, cercle, coller, nappe, souder, tube
from sculpte import bruit, lisse
from squelette import NUM, OS, Squelette, unit
from texture import remplir

MINES = ("sourire", "souffle", "bouche", "plisse")


# ---- Planter

def decouper(f, garde, tours, *champs):
    """Les triangles où `garde` est vrai, coupés en quatre `tours` fois : on y sème plus juste. `champs` : des valeurs par point, suivies."""
    f = f[garde[f].any(1)]
    for _ in range(tours):
        m = len(f)
        champs = [np.concatenate([a, b, c, (a + b) / 2, (b + c) / 2, (c + a) / 2]) for a, b, c in ((x[f[:, 0]], x[f[:, 1]], x[f[:, 2]]) for x in champs)]
        A, B, C, D, E, F = (np.arange(m) + m * k for k in range(6))
        f = np.concatenate([np.stack(x, -1) for x in ((A, D, F), (D, B, E), (F, E, C), (D, E, F))])
    return f, champs


def semer(v, f, densite, combien, rng, *champs):
    """Des racines bien réparties là où `densite` n'est pas nulle : leur place, et les `champs` lus à cette place."""
    f = f[densite[f].max(1) > 0]
    A = v[f]
    aire = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) / 2 * densite[f].mean(1)
    t = rng.choice(len(f), combien * 7, p=aire / aire.sum())
    r = rng.random((len(t), 2))
    r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
    k = np.c_[1 - r.sum(1), r]
    p, poids = (A[t] * k[..., None]).sum(1), np.sqrt(np.maximum((densite[f[t]] * k).sum(1), 1e-3))
    choix = [int(rng.integers(len(p)))]
    loin = np.linalg.norm(p - p[choix[0]], axis=1) * poids
    for _ in range(combien - 1):  # toujours la plus éloignée des autres
        choix.append(int(loin.argmax()))
        loin = np.minimum(loin, np.linalg.norm(p - p[choix[-1]], axis=1) * poids)
    return [p[choix]] + [(x[f[t[choix]]] * k[choix][..., None]).sum(1) for x in champs]


def poils(P, f, densite, combien, rng, sens, longs, leve, larges, segments=4, courbe=1.1, tourne=0.22, ton=(0.78, 1.12)):
    """Des mèches plantées dans la peau, avec l'image des mèches de la base. `sens` : le sens du peigne ; `leve` : l'angle au départ, en
    degrés ; `courbe` : comme elles retombent. Tous des fonctions de la place des racines. Elles suivent les mimiques du visage."""
    mines = [m for m in MINES if "mine_" + m in P.files]
    g, champs = decouper(f, densite > 0, 2, P["v"].astype(float), P["n"].astype(float), densite.astype(float), *(P["mine_" + m].astype(float) for m in mines))
    v, n, d, *bouge = champs
    p, n, *bouge = semer(v, g, d, combien, rng, n, *bouge)
    n = unit(n)
    M, S = len(p), segments + 1
    d = sens(p) + rng.normal(0, 0.15, (M, 3))
    d = unit(d - n * (d * n).sum(1, keepdims=True))
    t = np.linspace(0, 1, S)
    a = np.radians(leve(p) + rng.normal(0, 5, M))[:, None] * (1 - courbe * t)
    pas = np.cos(a)[..., None] * d[:, None] + np.sin(a)[..., None] * n[:, None]
    lignes = p[:, None] - n[:, None] * 0.0007 + np.concatenate([np.zeros((M, 1, 3)), np.cumsum((pas[:, 1:] + pas[:, :-1]) / 2, 1)], 1) * (longs(p) * rng.uniform(0.78, 1.18, M) / segments)[:, None, None]
    cote = unit(np.cross(d, n) + n * rng.normal(0, tourne, M)[:, None])[:, None]
    propre = np.cross(cote, pas)
    propre = unit(propre * np.sign((propre * n[:, None]).sum(-1, keepdims=True) + 1e-9))
    b = rng.integers(0, 8, M) / 8
    R = Rubans()
    R.ajoute(lignes, (larges(p) * rng.uniform(0.8, 1.15, M))[:, None] * (1 - 0.45 * t ** 2), unit(0.65 * n[:, None] + 0.35 * propre), rng.uniform(*ton, M), np.stack([b + 0.004, b + 0.121], -1), cote)
    out = R.finir()
    out.update({"mine_" + m: np.repeat(x, 2 * S, 0) for m, x in zip(mines, bouge)})
    return out


def ensemble(*pieces):
    """Colle des mèches dont certaines ne bougent pas avec le visage."""
    cles = {k for p in pieces for k in p}
    return coller(*({k: p.get(k, np.zeros((len(p["v"]), 3))) for k in cles} for p in pieces))


# ---- Les cheveux

def image_coupe(chemin, N=512, onde=0.006, serre=5.0, graine=4, fond=0.36, fins=1.0, frise=None, tresses=0):
    """Des cheveux, en deux moitiés : en haut une nappe pleine, qui se répète en largeur et s'effiloche en bas, à la lisière ; en bas huit
    mèches aux bords irréguliers, la racine en haut. `onde`, `serre` : comme ils ondulent. `frise` : le rayon des bouclettes peintes sur la
    nappe, en largeurs d'image. `tresses` : combien de tresses collées y tiennent en largeur."""
    rng, Z = np.random.default_rng(graine), 3
    L, D = N * Z, N * Z // 2
    al, lu = Image.new("L", (L, L), 0), Image.new("L", (L, L), int(255 * fond))
    da, dl = ImageDraw.Draw(al), ImageDraw.Draw(lu)
    da.rectangle([0, 0, L, int(D * 0.86)], fill=255)
    touffes = rng.uniform(0.45, 1.0, 46)
    for _ in range(int(900 * fins)):
        x0, y0, y1 = rng.random(), rng.uniform(0.88, 0.985), rng.uniform(-0.1, 0.35)
        ton, ph, amp, f = touffes[int(x0 * 46)] * rng.uniform(0.6, 1.2), rng.uniform(0, 6.3) + x0 * 9, onde * rng.uniform(0.5, 1.4), serre * rng.uniform(0.85, 1.15)
        y = np.linspace(y0, y1, 36)
        x = x0 + rng.normal(0, 0.010) * (y0 - y) + amp * (np.sin(y * f + ph) + 0.5 * np.sin(y * f * 2.3 + 1.7 * ph))
        g = max(1, int(round(rng.uniform(0.9, 2.0) * Z)))
        for e in (-1, 0, 1):
            if (x + e).max() > -0.02 and (x + e).min() < 1.02:
                pts = [((a + e) * L, c * D) for a, c in zip(x, y)]
                da.line(pts, fill=255, width=g)
                for i in range(0, len(pts) - 1, 3):
                    dl.line(pts[i:i + 4], fill=int(255 * np.clip(ton * (0.86 + 0.14 * np.sin(i * 0.35 + ph)), 0, 1)), width=g)
    if frise:
        for _ in range(int(5.2 / frise)):
            x0, y0, a0, tour, r0 = rng.random(), rng.uniform(-0.02, 0.92), rng.uniform(0, 6.3), rng.uniform(3.4, 6.0), frise * rng.uniform(0.6, 1.25)
            a, ton = np.linspace(a0, a0 + tour * rng.choice([-1, 1]), 22), rng.uniform(0.55, 1.0)
            for k in (1.0, 0.86, 0.72, 0.58):  # quelques cheveux côte à côte, éclairés du dessus
                for e in (-1, 0, 1):
                    pts = [((x0 + e + r0 * k * np.cos(b)) * L, (y0 + 2 * r0 * k * np.sin(b)) * D) for b in a]
                    for i in range(len(pts) - 1):
                        dl.line(pts[i:i + 2], fill=int(255 * ton * np.clip(0.60 - 0.42 * np.sin(a[i]) - 0.25 * (1 - k), 0.12, 1)), width=int(r0 * 0.16 * L))
    da.rectangle([0, D, L, L], fill=0)
    for b in range(8):
        brins = sorted(((rng.uniform(0.10, 0.90), rng.uniform(0.62, 0.99), rng.uniform(0.40, 1.0)) for _ in range(30)), key=lambda c: c[2])
        for x0, fin, ton in brins:
            x1 = 0.5 + (x0 - 0.5) * rng.uniform(0.45, 0.95) + rng.normal(0, 0.05)
            y = np.linspace(0, fin, 30)
            x = x0 + (x1 - x0) * (y / fin) ** 1.5 + onde * 9 * rng.uniform(0.4, 1.0) * np.sin(y * serre * 1.2 + rng.uniform(0, 6.3))
            pts = [((b + np.clip(a, 0.05, 0.95)) / 8 * L, D * (1.02 + 0.98 * c)) for a, c in zip(x, y)]
            for i in range(len(pts) - 1):
                g = max(1, int(round(Z * (2.5 - 1.5 * y[i] / fin))))
                da.line(pts[i:i + 2], fill=255, width=g)
                dl.line(pts[i:i + 2], fill=int(255 * ton * (0.62 + 0.38 * lisse(0, 0.35, y[i]))), width=g + 2)
    a, l = (np.asarray(x.resize((N, N), Image.BOX), np.float32) / 255 for x in (al, lu))
    l = remplir(l, a > 0.35)
    if tresses:
        y, x = (np.mgrid[0:N // 2, 0:N] + 0.5) / [[[N // 2]], [[N]]]
        x = (x * tresses % 1) * 2 - 1
        brin = np.sin(np.pi * ((y * 17 + 0.5 * (x < 0) + 0.55 * np.abs(x)) % 1)) ** 0.8  # deux rangs de brins qui se croisent en épi
        l[:N // 2] = np.clip((0.55 + 0.45 * l[:N // 2]) * (0.16 + 0.84 * brin * np.sqrt(1 - 0.92 * x ** 2)), 0, 1)
    Image.fromarray((np.dstack([l, l, l, np.clip(a * 1.2, 0, 1)]) * 255 + 0.5).astype(np.uint8)).save(chemin)


ICI = dict(haut=0.488, bas=0.004)  # où sont les mèches dans cette image


def bandes(M, rng):
    b = rng.integers(0, 8, M) / 8
    return np.stack([b + 0.004, b + 0.121], -1)


def tires(c, vers, epais, colonnes=72, rangs=9, attache=0.013, quartiers=6, bosses=0.0008, graine=3, monte=0.011, ton=1.0, tresses=0):
    """Les cheveux tirés vers une attache : une nappe qui part de la lisière et suit le crâne. `epais` : leur épaisseur. L'image s'y
    répète `quartiers` fois. `tresses` : combien de tresses collées en font le tour. Rend la nappe, puis où est l'attache et vers où elle regarde."""
    A = unit(np.array(vers, float))
    b1, b2 = cercle(A)
    ecarte = lambda th, ph: np.cos(th)[..., None] * A + np.sin(th)[..., None] * (np.cos(ph)[..., None] * b1 + np.sin(ph)[..., None] * b2)
    phi, essais = np.linspace(0, 2 * np.pi, colonnes, endpoint=False), np.linspace(0.12, 3.0, 420)
    dehors = c.dedans(c.poser(ecarte(*np.meshgrid(essais, phi, indexing="ij"))), "femme") < 0
    fin = essais[np.where(dehors.any(0), dehors.argmax(0), -1)]
    fin = 0.25 * np.roll(fin, 1) + 0.5 * fin + 0.25 * np.roll(fin, -1)
    fin, phi = np.r_[fin, fin[:1]], np.r_[phi, 2 * np.pi]
    s = (np.linspace(0, 1, rangs + 1) ** 1.35)[:, None]  # de la lisière à l'attache
    th = fin[None] * (1 - s) + attache / 0.10 * s
    ph = np.broadcast_to(phi[None], th.shape)
    chemin = (fin[None] - th) * 0.10  # fait depuis la lisière, en mètres
    vagues = bruit(np.stack([np.cos(ph) * 3, np.sin(ph) * 3, 0 * ph], -1).reshape(-1, 3), 6.0, graine, 3).reshape(ph.shape)
    if tresses:
        vagues = vagues + 0.0042 / bosses * (np.abs(np.sin(ph * tresses / 2)) ** 0.7 - 0.5) * (1 - 0.55 * s)
    P = c.poser(ecarte(th, ph), 0.0006 + epais * lisse(0, 0.032, chemin) + monte * lisse(0.72, 1.0, s) ** 2 + bosses * vagues * lisse(0, 0.02, chemin))
    P[:, -1] = P[:, 0]
    fil = unit(np.gradient(P, axis=0))
    k = colonnes // quartiers
    morceaux = [nappe(P[:, i * k:(i + 1) * k + 1], np.linspace(0, 1, k + 1)[None], 0.5 + 0.5 * s, c.O, a_fil=fil[:, i * k:(i + 1) * k + 1], a_ton=np.full((1, 1), ton)) for i in range(quartiers)]
    return souder(coller(*morceaux)), c.poser(A, epais + monte), A


def queue(P0, A, rng, long=0.20, M=78, segments=11, cote=0.0, recul=0.10, ou=ICI):
    """Une queue de cheval : un faisceau de mèches qui sort de l'attache, monte un peu et retombe. Son bout suit à moitié le dos. `cote` :
    comme elle penche vers une épaule ; `recul` : comme elle s'écarte de la tête."""
    S, fin = segments + 1, np.linspace(0, 1, 200)
    k = lisse(0, 0.42, fin)[:, None]
    sens = unit(A * (1 - k) + np.array([cote, recul, -1.0]) * k - np.array([0, recul, 0]) * lisse(0.5, 1, fin)[:, None])
    guide = P0 - A * 0.006 + np.concatenate([np.zeros((1, 3)), np.cumsum((sens[1:] + sens[:-1]) / 2, 0)]) * long / 199
    large = np.array([1.0, 0, 0])
    creux = unit(np.cross(sens, large))
    ang, q = rng.uniform(0, 2 * np.pi, M), np.sqrt(rng.uniform(0.12, 1, M))
    places = np.linspace(0, 1, S) ** 1.45  # plus serrées là où elle se courbe
    T = places[None] * rng.uniform(0.80, 1.0, M)[:, None]
    lire = lambda x: np.stack([np.interp(T, fin, x[:, i]) for i in range(3)], -1)
    dehors = unit(np.cos(ang)[:, None, None] * large + np.sin(ang)[:, None, None] * lire(creux))
    r = (0.0070 + 0.0230 * np.sin(np.pi * T ** 0.62) ** 0.9 * (1 - 0.35 * T)) * q[:, None] + 0.0035 * np.sin(T * 7 + 0.6 * ang[:, None]) * T
    poids = np.zeros((M, S, len(OS)), np.float32)
    dos = 0.55 * lisse(0.25, 1.0, T)
    poids[..., NUM["head"]], poids[..., NUM["spine_03"]] = 1 - dos, dos
    R = Rubans(**ou)
    R.ajoute(lire(guide) + dehors * r[..., None], (0.0050 + 0.0125 * np.sin(np.pi * T ** 0.6)) * rng.uniform(0.85, 1.15, M)[:, None] * (1 - 0.35 * T), dehors, rng.uniform(0.80, 1.12, M) * (0.66 + 0.42 * q), bandes(M, rng), w=poids, places=places)
    return R.finir()


def devant(c, rng, combien=6, bas=-48, segments=10):
    """Une mèche libre devant chaque oreille : elle sort de la lisière, suit la joue et finit en pointe à la mâchoire."""
    S, t = segments + 1, np.linspace(0, 1, segments + 1)
    R = Rubans(**ICI)
    for s in (-1, 1):
        a = s * np.radians(69 + (np.linspace(-6, 6, combien)[:, None] + rng.normal(0, 0.8, (combien, 1))) * (1 - 0.72 * t) - 5 * np.sin(np.pi * t ** 0.8))
        e = np.radians(9 + (bas + rng.uniform(-6, 5, (combien, 1)) - 9) * t)
        d = c.direction(a, e)
        lignes = c.poser(d, 0.0025 + 0.0060 * np.sin(np.pi * t ** 0.7) + 0.0045 * t ** 2 + rng.uniform(0, 0.0025, (combien, 1)))
        R.ajoute(lignes, 0.0135 * (1 - 0.45 * t ** 1.4)[None] * rng.uniform(0.8, 1.15, (combien, 1)), d, rng.uniform(1.0, 1.3, combien), bandes(combien, rng))
    return R.finir()


def boucles(c, socle, rng, combien=260, segments=9, rayon=(0.0042, 0.0062), long=(0.018, 0.027), tours=(1.3, 1.9), large=0.0066, ton=(0.74, 1.14), pend=0.75, densite=None, ou=ICI):
    """Des bouclettes plantées sur une nappe de cheveux : de petits ressorts, comme une permanente. `pend` : comme elles tombent."""
    p, n = semer(socle["v"], socle["f"], np.ones(len(socle["v"])) if densite is None else densite, combien, rng, socle["n"])
    n = unit(n)
    M, S = len(p), segments + 1
    au_bas = 1 - lisse(c.oeil[2] + 0.05, c.oeil[2] + 0.095, p[:, 2])
    travers = rng.normal(0, 1, (M, 3))
    travers = unit(travers - n * (travers * n).sum(1, keepdims=True))
    axe = unit(n * rng.uniform(0.30, 0.85, M)[:, None] + travers * 0.85 + np.array([0, 0, -1.0]) * (pend * au_bas)[:, None])
    b1 = unit(np.cross(axe, travers + 0.01))
    b2 = np.cross(axe, b1)
    t = np.linspace(0, 1, S)
    a = rng.uniform(0, 2 * np.pi, M)[:, None] + 2 * np.pi * (rng.uniform(*tours, M) * rng.choice([-1, 1], M))[:, None] * t
    dehors = np.cos(a)[..., None] * b1[:, None] + np.sin(a)[..., None] * b2[:, None]
    r = rng.uniform(*rayon, M)[:, None] * (0.75 + 0.25 * np.sin(np.pi * t))
    lignes = p[:, None] - n[:, None] * 0.003 + axe[:, None] * (rng.uniform(*long, M)[:, None] * t)[..., None] + dehors * r[..., None]
    fil = unit(np.gradient(lignes, axis=1))
    R = Rubans(**ou)
    R.ajoute(lignes, large * (0.75 + 0.35 * np.sin(np.pi * t))[None] * rng.uniform(0.85, 1.15, M)[:, None], unit(0.55 * dehors + 0.55 * n[:, None]), rng.uniform(*ton, M), bandes(M, rng), unit(np.cross(fil, dehors)))
    return R.finir()


def coeur(centre, A, rayon, colonnes=28, rangs=12, ton=0.72):
    """Le coeur d'un chignon : une boule un peu cabossée, sous ses bouclettes."""
    x, y = cercle(A)
    E, a = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, rangs + 1), np.linspace(0, 2 * np.pi, colonnes + 1), indexing="ij")
    d = np.cos(E)[..., None] * (np.cos(a)[..., None] * x + np.sin(a)[..., None] * y) + np.sin(E)[..., None] * A
    P = centre + d * (rayon * (1 + 0.05 * bruit(d.reshape(-1, 3), 5, 12, 2)))[:, None].reshape(E.shape)[..., None]
    P[:, -1] = P[:, 0]
    return nappe(P, np.abs((2 * a / np.pi) % 2 - 1), 0.60 + 0.36 * (E / np.pi + 0.5), centre, a_fil=unit(np.gradient(P, axis=0) + 1e-9), a_ton=np.full((1, 1), ton))


def couronne(c, P, f, rng, T, combien, long, dehors=0.0):
    """Les cheveux d'un homme dégarni, sur les côtés et la nuque : peignés vers l'arrière, et rien sous le chapeau `T`."""
    v = P["v"]
    d = lisse(0.0005, 0.006, c.dedans(v, "homme", True)) * (T.haut(v) < 0.005)
    return poils(P, f, d, combien, rng, lambda p: np.stack([0.10 * np.sign(p[:, 0]), 0.52 * np.ones(len(p)), -np.ones(len(p))], -1), lambda p: np.full(len(p), long),
                 lambda p: np.full(len(p), 21.0 + dehors), lambda p: np.full(len(p), 0.0062))


# ---- Barbes et moustaches

def moustache(c, P, f, rng, combien, long, large, leve, demi, courbe):
    """Au-dessus de la lèvre, peignée vers les côtés et vers le bas."""
    d = c.moustache(P["v"], demi)
    loin = lambda p: np.clip(np.abs(p[:, 0]) / demi, 0, 1)
    return poils(P, f, d, combien, rng, lambda p: np.stack([np.sign(p[:, 0]) * (0.25 + 1.2 * loin(p)), -0.35 * np.ones(len(p)), -np.ones(len(p))], -1), lambda p: long * (0.80 + 0.34 * loin(p)),
                 lambda p: np.full(len(p), float(leve)), lambda p: np.full(len(p), large), courbe=courbe)


def barbe(c, P, f, rng, combien, long):
    """Une barbe entière, moustache comprise : courte sur les joues, longue au menton. Rien sur les lèvres."""
    r, v = c.r, P["v"]
    menton, bouche = r.menton[2], (r.bouche["l"][2] + r.bouche["r"][2]) / 2
    d = np.maximum(c.barbe(v), c.moustache(v, 0.035)) * (1 - c.levres(v, 0.0022))
    bas = lambda p: lisse(bouche + 0.01, menton, p[:, 2]) * lisse(c.O[1] - 0.03, c.O[1] - 0.075, p[:, 1])

    def sens(p):
        levre = (p[:, 2] > bouche + 0.002) & (np.abs(p[:, 0]) < 0.036) & (p[:, 1] < r.bouche["l"][1] + 0.01)
        x = np.sign(p[:, 0]) * np.where(levre, 0.3 + 25 * np.abs(p[:, 0]), 0.12)
        return np.stack([x, -0.28 * np.ones(len(p)), -np.ones(len(p))], -1)
    return poils(P, f, d, combien, rng, sens, lambda p: long * (0.30 + 0.70 * bas(p)), lambda p: 22 + 14 * bas(p), lambda p: 0.0062 + 0.0024 * bas(p), segments=3)


# ---- Chacun

def marius(c, dossier, P, f, rng):
    x, T = beret(c, dossier)
    return {"coupe": couronne(c, P, f, rng, T, 420, 0.0125), "barbe": moustache(c, P, f, rng, 300, 0.0152, 0.0050, 34, 0.031, 1.35), "chapeau": x}


def fanny(c, dossier, P, f, rng):
    image_coupe(dossier + "/coupe.png")
    x, _ = visiere(c, dossier)
    nappe_, ou, A = tires(c, (0, 0.62, 0.78), 0.0050)
    b1, b2 = cercle(A)
    q = np.linspace(0, 2 * np.pi, 18, endpoint=False)
    elastique = tube(ou - A * 0.004 + 0.0095 * (np.cos(q)[:, None] * b1 + np.sin(q)[:, None] * b2), 0.0032, 6, True, vers=A, u=0.5, v=0.8, a_ton=np.full((1, 1), 0.2), a_fil=A[None, None])
    return {"coupe": coller(nappe_, elastique, queue(ou, A, rng, 0.27, cote=0.34, recul=0.42), devant(c, rng)), "chapeau": x}


def jo(c, dossier, P, f, rng):
    return {"barbe": barbe(c, P, f, rng, 760, 0.0275)}


def zezette(c, dossier, P, f, rng):
    image_coupe(dossier + "/coupe.png", onde=0.018, serre=16, fond=0.20, frise=0.034)
    socle, *_ = tires(c, (0, 0.10, 1.0), 0.0135, colonnes=64, rangs=10, quartiers=4, bosses=0.0065, monte=0.0, attache=0.004, ton=0.82)
    bord = lisse(0.30, 0.02, socle["uv"][:, 1] * 2 - 1)  # plus serrées à la lisière
    frise = boucles(c, socle, rng, 330, 7, (0.0046, 0.0070), (0.013, 0.021), (1.0, 1.6), 0.0092, densite=1 + 1.8 * bord)
    lunettes, verres = rondes(c, P)
    return {"coupe": coller(socle, frise), "lunettes": lunettes, "verres": verres}


def tonton(c, dossier, P, f, rng):
    x, T = bob(c, dossier)
    return {"coupe": couronne(c, P, f, rng, T, 400, 0.0110), "barbe": moustache(c, P, f, rng, 230, 0.0102, 0.0044, 27, 0.027, 1.35), "chapeau": x}


def nine(c, dossier, P, f, rng):
    image_coupe(dossier + "/coupe.png", onde=0.010, serre=34, fond=0.32, fins=1.2, tresses=4)
    nappe_, ou, A = tires(c, (0, 0.52, 0.85), 0.0046, colonnes=96, quartiers=4, bosses=0.0005, monte=0.012, attache=0.022, tresses=16)
    R = 0.058
    boule = coeur(ou + A * R * 0.80, A, R * 0.92)
    frise = boucles(c, boule, rng, 340, 6, (0.0028, 0.0042), (0.010, 0.017), (1.1, 1.7), 0.0062, (0.70, 1.2), 0.0)
    return {"coupe": coller(nappe_, boule, frise), "bandeau": bandeau(c, dossier)[0], "creoles": creoles(c)}


if __name__ == "__main__":
    dossier, nom = sys.argv[1], os.environ["LANCEUR_FORME"]
    P = np.load(dossier + "/peau.npz")
    regions = [str(x) for x in P["noms"]]
    f = P["f"][np.isin(P["reg"], [regions.index("tete"), regions.index("cou")])]
    qui = {"marius": marius, "fanny": fanny, "jo": jo, "zezette": zezette, "tonton": tonton, "nine": nine}[nom]
    for x, d in qui(Crane(Squelette()), dossier, P, f, np.random.default_rng(8)).items():
        np.savez(f"{dossier}/{x}.npz", **d)
        print("%-10s %5d points %5d triangles" % (x, len(d["v"]), len(d["f"])))

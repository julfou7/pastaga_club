"""La bibliothèque de ce qui se porte sur la tête : coupes, barbes, chapeaux, lunettes, aux noms de lib/perso.mjs.
LANCEUR_SANS_PACKS=1 python coiffes.py ../../public/lanceur [coupe-raie barbe-longue ...]   (sans nom : tout)
Chaque pièce est faite une seule fois, sur la tête de l'homme de base, lue dans public/lanceur/corps.bin. Le jeu la porte sur la tête de
n'importe qui (lib/coiffe.js) : il la déplace comme la peau qui est dessous. Sa couleur est un réglage, et chaque pièce dit quelle
peau elle teinte sous elle (`sous`) : jamais une barbe blonde sur une joue noire.
« fourrure » : des couches de peau de plus en plus hautes, où chaque poil est un point qui s'amincit. C'est ce qui fait une barbe dense et
un cheveu ras. Le reste vient des coiffures de MakeHuman (CC0) ou de coiffer.py."""
import os, sys
from multiprocessing import get_context
import numpy as np
from PIL import Image

os.environ["LANCEUR_FORME"] = "base"
os.environ.setdefault("LANCEUR_SANS_PACKS", "1")
import chapeaux
import coiffer
import corps
from alleger import Paquet, ranger
from apercu import C
from crane import Crane
from joueurs import Lu
from pieces import coller, nappe, souder, tube
from sculpte import bruit, courbe, lisse
from squelette import NUM, OS, Squelette, unit
from texture import flou, normales, remplir
from visage import libre, tete_seule

MINES = coiffer.MINES


class Peau(dict):
    """La peau de la tête et du cou telle que le jeu la lit, dans le repère de Blender. `qui` : le numéro de chaque point dans le jeu."""

    def __init__(self, chemin):
        L = Lu(chemin)
        v, n, f = L.reels("peau.points") @ C, unit(L.entiers("peau.normales") / 127.0) @ C, L.entiers("peau.faces")

        w = np.zeros((len(v), len(OS)))
        np.put_along_axis(w, L.entiers("peau.os"), L.entiers("peau.poids") / 255, 1)
        tete = w[:, [NUM["head"], NUM["neck_01"]]].sum(1) > 0.4
        self.f, self.w, self.tete = f[tete[f].all(1)], w, tete
        self.update(v=v, n=n, uv=L.reels("peau.uv"))
        for m in MINES:
            d = np.zeros_like(v)
            d[L.entiers(f"peau.mine_{m}.qui")[:, 0]] = L.reels(f"peau.mine_{m}.p") @ C
            self["mine_" + m] = d
        self.files = list(self)


# ---- La fourrure

def image_poils(chemin, N=256, combien=1500, graine=5, gros=(2.2, 3.8)):
    """Des poils vus par le bout, une image qui se répète. L'opacité dit jusqu'à quelle hauteur monte chaque poil, qui s'amincit vers la
    pointe ; la clarté, sa nuance."""
    rng = np.random.default_rng(graine)
    a, l = np.zeros((N, N), np.float32), np.full((N, N), 0.5, np.float32)
    y, x = np.mgrid[-6:7, -6:7]
    for _ in range(combien):
        cx, cy, r, haut, ton = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(*gros), rng.uniform(0.55, 1.0), rng.uniform(0.34, 0.74)
        ix, iy = int(cx), int(cy)
        d = np.hypot(x + ix - cx, y + iy - cy) / r
        h = haut * np.clip(1.25 * (1 - d), 0, 1) ** 0.55
        Y, X = (y + iy) % N, (x + ix) % N
        k = h > a[Y, X]
        a[Y[k], X[k]], l[Y[k], X[k]] = h[k], ton
    Image.fromarray((np.dstack([l, l, l, a]) * 255 + 0.5).astype(np.uint8)).save(chemin)


def fourrure(P, longs, sens, dense=None, maille=0.030, plan="tour", c=None, bosse=0.0, graine=3):
    """La première couche : la peau elle-même, avec la longueur et le sens du poil. Le jeu en dessine d'autres au-dessus (lib/coiffe.js).
    `longs` : la longueur du poil à chaque point, 0 où il n'y en a pas ; `sens` : le sens du peigne ; `maille` : la taille de l'image, en
    mètres ; `dense` : de 0 à 1."""
    dense = np.ones(len(P["v"])) if dense is None else dense
    f = P.f[(longs[P.f] > 0.0004).any(1)]
    u, f = np.unique(f, return_inverse=True)
    f = f.reshape(-1, 3)
    v, n, L, D = P["v"][u], unit(P["n"][u]), longs[u], dense[u]
    s = sens(v)
    s = unit(s - n * (s * n).sum(1, keepdims=True) + 1e-9)
    # Où lire l'image : à plat autour de la tête pour une barbe, en rosace depuis le sommet pour des cheveux
    if plan == "tour":
        U = np.stack([np.arctan2(v[:, 0], -(v[:, 1] - c.O[1])) * 0.085, v[:, 2] + 0.35 * (v[:, 1] - c.O[1]) * (v[:, 2] < c.r.menton[2] + 0.01)], -1)
    else:
        d = unit(v - c.O)
        r = np.linalg.norm(d[:, :2], axis=1) + 1e-6
        U = d[:, :2] / r[:, None] * (np.arccos(np.clip(d[:, 2], -1, 1)) * 0.105)[:, None]
    if bosse:
        L = L * (1 + bosse * bruit(v, 60, graine, 2))
    out = dict(v=v, n=n, uv=U / maille, f=f, w=P.w[u], a_fil=s @ C.T, a_poil=np.stack([L * 20, D], -1))
    out.update({"mine_" + m: P["mine_" + m][u] for m in MINES})
    return out


# ---- Les cheveux de MakeHuman

def teinte(nom, sortie, N=512, contraste=0.6, sombre=0.70, seuil=(0.15, 0.6)):
    """Son image en gris : une clarté d'un demi environ, que le jeu multiplie par la couleur choisie."""
    im = np.asarray(Image.open(f"{corps.PACKS}textures/hair_{nom}.png").convert("RGBA"), np.float32) / 255
    im = im.copy()
    h = len(im)
    l, a = im[..., :3].mean(-1), im[..., 3]
    l = remplir(l, a > 0.5)
    fond = flou(l, max(3, h // 14))
    fin = np.clip(l / np.maximum(fond, 0.02), 0.25, 2.2) ** contraste
    g = np.clip(sombre * fin * np.clip((fond / fond[a > 0.5].mean()) ** 0.35, 0.7, 1.25), 0, 1)
    a = np.clip((a - seuil[0]) / (seuil[1] - seuil[0]), 0, 1)  # une mèche est pleine, seul son bout s'efface
    out = Image.fromarray((np.dstack([g, g, g, a]) * 255 + 0.5).astype(np.uint8))
    out.resize((N, N * out.size[1] // out.size[0]), Image.BOX).save(sortie)


def fils(x):
    """Dans quel sens va le cheveu à chaque point : celui qui descend l'image. Pour l'éclat."""
    v, uv, f = x["v"], x["uv"], x["f"]
    e1, e2, a, b = v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]], uv[f[:, 1]] - uv[f[:, 0]], uv[f[:, 2]] - uv[f[:, 0]]
    det = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
    t = (e2 * a[:, :1] - e1 * b[:, :1]) * np.sign(det)[:, None]
    out = np.zeros_like(v)
    for k in range(3):
        np.add.at(out, f[:, k], unit(t + 1e-12))
    return unit(out + 1e-9)


def makehuman(nom, sq, P, c, sommet=0.0035):
    """Une coiffure de MakeHuman, écartée du crâne là où elle le toucherait."""
    x = libre("hair_" + nom, sq)
    _, s = np.unique(np.round(x["v"], 5), axis=0, return_inverse=True)
    s = s.ravel()
    h = c.hors(x["v"])
    haut = x["v"][:, 2] > c.oeil[2] - 0.02
    pousse = np.clip(sommet - h, 0, 0.012) * haut
    x["v"] = x["v"] + unit(x["v"] - c.O) * pousse[:, None]
    # Une frange s'arrête au-dessus des yeux : elle ne les cache jamais
    v, bas = x["v"], c.oeil[2] + 0.024
    front = lisse(0.062, 0.046, np.abs(v[:, 0])) * lisse(-0.090, -0.105, v[:, 1])
    v[:, 2] += np.maximum(bas - v[:, 2], 0) * 0.88 * front
    x["n"] = normales(x["v"], x["f"], s)
    # Les normales suivent la tête : une mèche isolée ne brille pas comme une plaque
    x["n"] = unit(0.55 * x["n"] * np.sign((x["n"] * (x["v"] - c.O)).sum(1, keepdims=True) + 1e-9) + 0.45 * unit(x["v"] - c.O))
    # Chaque triangle tourné vers l'extérieur : vu de dos, il s'éclaire comme le dedans de la tête, et fait un trou sombre dans la mèche
    t = x["v"][x["f"]]
    dedans = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * (t.mean(1) - c.O)).sum(1) < 0
    x["f"] = np.where(dedans[:, None], x["f"][:, ::-1], x["f"])
    x["a_fil"], x["a_ton"] = fils(x) @ C.T, np.ones(len(x["v"]))
    return x


def pendre(x, sq):
    """Ce qui descend sous la nuque suit à moitié le dos."""
    z = x["v"][:, 2]
    k = 0.75 * lisse(sq.J["head"][2] - 0.035, sq.J["head"][2] - 0.16, z)
    x["w"] = x["w"].copy()
    x["w"][:, NUM["head"]] = 1 - k
    x["w"][:, NUM["spine_03"]] = k
    return x


class Atelier:
    def __init__(self, sortie):
        self.sortie = sortie
        self.sq = Squelette()
        self.c = Crane(self.sq)
        self.P = Peau(sortie + "/corps.bin")
        self.tmp = os.environ.get("COIFFES_TMP", "/tmp/coiffes")
        os.makedirs(self.tmp, exist_ok=True)
        os.makedirs(sortie + "/coiffes", exist_ok=True)
        image_poils(self.tmp + "/poils.png")
        self.fibres()
        v = self.P["v"]
        o = self.c.oreille
        self.oreilles = (np.abs(v[:, 0]) > o["large"] - 0.022) & (v[:, 1] > o["devant"] - 0.002) & (v[:, 1] < o["derriere"] + 0.004) & (np.abs(v[:, 2] - self.c.oeil[2] + 0.012) < 0.045) & (self.c.hors(v) > 0.002)

    def cuir(self, genre="homme", couronne=False, doux=0.007):
        """Où sont les cheveux sur la peau, de 0 à 1."""
        v = self.P["v"]
        return lisse(-0.001, doux, self.c.dedans(v, genre, couronne)) * self.P.tete * ~self.oreilles * (v[:, 2] > self.c.oeil[2] - 0.085)

    def sous(self, d, image, genre):
        """La peau que cachent ces cheveux : celle qui est tout près d'une mèche pleine, et un peu autour, pour que la lisière fonde."""
        a = np.asarray(Image.open(image))[..., 3] / 255
        t = np.array([(i, j, 6 - i - j) for i in range(7) for j in range(7 - i)]) / 6
        p, uv = (np.einsum("ki,tid->tkd", t, d[x][d["f"]]).reshape(-1, d[x].shape[1]) for x in ("v", "uv"))
        plein = a[np.clip(((1 - uv[:, 1] % 1) * len(a)).astype(int), 0, len(a) - 1), np.clip((uv[:, 0] % 1 * a.shape[1]).astype(int), 0, a.shape[1] - 1)] > 0.6
        v = self.P["v"]
        zone = lisse(-0.026, -0.010, self.c.dedans(v, genre)) * lisse(self.c.oeil[2] - 0.10, self.c.oeil[2] - 0.085, v[:, 2])
        v, q = (unit(x - self.c.O) * 0.1 for x in (v, p[plein][::2]))  # vu du milieu du crâne : l'épaisseur des cheveux ne compte pas
        ici, loin = np.flatnonzero(zone * self.P.tete > 0), np.ones(len(v))
        for k in np.array_split(ici, len(ici) // 100 + 1):
            loin[k] = np.sqrt(((v[k][:, None] - q[None]) ** 2).sum(-1).min(1))
        return lisse(0.0045, 0.001, loin) * zone * self.P.tete * ~self.oreilles

    def fibres(self):
        """Des cheveux bien droits, sans trou : pour ce qui est tressé, roulé ou noué."""
        teinte("toigo_blunt_bob_with_bangs", self.tmp + "/plein.png", 512, contraste=0.8)
        im = np.asarray(Image.open(self.tmp + "/plein.png"))[128:384, 128:384].copy()
        im[..., 3] = 255
        Image.fromarray(im).save(self.tmp + "/fibres.png")

    def tiree(self):
        """Les cheveux tirés en arrière : ceux de la queue de cheval, sans la queue."""
        x = makehuman("ponytail01", self.sq, self.P, self.c)
        _, s = np.unique(np.round(x["v"], 5), axis=0, return_inverse=True)
        g = s.ravel()[x["f"]]
        p = np.arange(g.max() + 1)
        while True:  # les morceaux qui se tiennent
            q = p.copy()
            for k in range(3):
                np.minimum.at(q, g[:, k], p[g].min(1))
            if (q == p).all():
                break
            p = q
        queue = p[g[:, 0]]
        bas = np.full(p.max() + 1, 9.0)
        np.minimum.at(bas, np.repeat(queue, 3), x["v"][x["f"].ravel(), 1])
        x["f"] = x["f"][bas[queue] < 0.03]
        return x

    def meche(self, ligne, rayon, cotes=7, long=0.06, large=0.35, u0=0.0, ton=1.0, **o):
        """Une mèche ronde et pleine, dont les cheveux vont dans le sens de la longueur."""
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ligne, axis=0), axis=1))]) / long
        d = np.r_[d[0], d, d[-1]][:, None]
        fil = unit(np.gradient(ligne, axis=0))
        fil = np.concatenate([fil[:1], fil, fil[-1:]])[:, None] @ C.T
        x = tube(ligne, rayon, cotes, u=u0 + np.linspace(0, large, cotes + 1)[None], v=d, a_fil=np.broadcast_to(fil, (len(fil), cotes + 1, 3)), a_ton=np.full((1, 1), ton), **o)
        return x

    def ecrire(self, nom, pieces, sous=None, images=None, **tete):
        """`pieces` : { nom: (maillage, matière) } ; `sous` : ce qu'elle teinte de la peau."""
        Q = Paquet()
        Q.tete["pieces"], Q.tete["images"] = {}, {}
        Q.tete.update(tete)
        tri = 0
        for x, (d, m) in pieces.items():
            mines = {k[5:]: (d[k], 0 * d[k]) for k in d if k.startswith("mine_") and np.abs(d[k]).max() > 1e-4}
            assert len(d["v"]) < 65536, (nom, x, len(d["v"]))
            ranger(Q, x, d["v"].astype(float), d["n"], d["uv"], d["f"], d["w"], mines, {k[2:]: d[k] for k in d if k.startswith("a_")})
            Q.tete["pieces"][x] = m
            tri += len(d["f"])
        if sous is not None:
            qui = np.flatnonzero(sous > 0.01)
            Q.entiers("sous.qui", qui, "u2")
            Q.entiers("sous.fort", np.round(sous[qui] * 255), "u1")
        for x, (cote, q) in (images or {}).items():
            im = Image.open(f"{self.tmp}/{x}.png")
            if im.size[0] != cote:
                im = im.resize((cote, cote * im.size[1] // im.size[0]), Image.LANCZOS)
            im.save(f"{self.sortie}/coiffes/{x}.webp", quality=q, method=6, exact=True, alpha_quality=90)
            Q.tete["images"][x] = int(not x.endswith("relief"))
        import gzip
        chemin = f"{self.sortie}/coiffes/{nom}.bin"
        Q.ecrire(chemin)
        b = open(chemin, "rb").read()
        open(chemin, "wb").write(gzip.compress(b, 9, mtime=0))
        print("%-18s %6d triangles %4d Ko" % (nom, tri, os.path.getsize(chemin) // 1024), flush=True)

    def poil(self):
        return {"poils": (256, 88)}

    # ---- barbes

    def barbe(self, nom):
        P, c, rng = self.P, self.c, np.random.default_rng(8)
        v, r = P["v"], c.r
        bouche, menton = (r.bouche["l"][2] + r.bouche["r"][2]) / 2, r.menton[2]
        x, y, z = v.T
        plein = c.barbe(v)
        mous = c.moustache(v, 0.034)
        nu = 1 - c.levres(v, 0.0016)
        tour = np.maximum(plein, mous) * nu * P.tete * ~self.oreilles
        bas = lisse(bouche + 0.008, menton + 0.004, z) * lisse(c.O[1] - 0.03, c.O[1] - 0.080, y)
        centre = lisse(0.032, 0.022, np.abs(x))
        bouc = np.maximum(centre * lisse(bouche - 0.004, bouche - 0.012, z) * plein, 0)
        coins = lisse(0.012, 0.004, np.abs(np.abs(x) - abs(r.bouche["l"][0]) - 0.004)) * lisse(menton - 0.004, menton + 0.008, z) * lisse(bouche + 0.012, bouche + 0.004, z) * lisse(c.O[1] - 0.05, c.O[1] - 0.075, y)

        def sens(p):
            levre = (p[:, 2] > bouche + 0.002) & (np.abs(p[:, 0]) < 0.036)
            return np.stack([np.sign(p[:, 0]) * np.where(levre, 0.25 + 28 * np.abs(p[:, 0]), 0.12), -0.30 * np.ones(len(p)), -np.ones(len(p))], -1)
        im = self.poil()


        def fur(L, D, k, penche=0.7, frise=0.0, **o):
            return fourrure(P, L, sens, D, c=c, **o), {"matiere": "fourrure", "image": "poils", "couches": k, "penche": penche, "frise": frise}
        if nom == "jours":
            return self.ecrire("barbe-jours", {"poil": fur(0.0012 * tour, 0.55 * tour, 2, penche=0.3)}, 0.36 * tour, im)
        if nom == "courte":
            return self.ecrire("barbe-courte", {"poil": fur((0.0032 + 0.0035 * bas) * (tour > 0.03), tour, 7)}, tour, im)
        if nom == "longue":
            L = (0.0040 + 0.0270 * bas ** 1.4 * lisse(0.055, 0.015, np.abs(x)) + 0.006 * bas) * (tour > 0.03)
            return self.ecrire("barbe-longue", {"poil": fur(L, tour, 14, penche=0.75, maille=0.036, bosse=0.25)}, tour, im)
        if nom == "bouc":
            d = np.maximum(np.maximum(bouc, mous), coins) * nu * P.tete
            L = (0.0036 + 0.0120 * bas * centre) * (d > 0.03)
            return self.ecrire("barbe-bouc", {"poil": fur(L, d, 9)}, d, im)
        if nom == "moustache":
            d = c.moustache(v, 0.036) * nu * P.tete
            L = (0.0062 + 0.0035 * np.clip(np.abs(x) / 0.034, 0, 1)) * (d > 0.03)
            return self.ecrire("barbe-moustache", {"poil": fur(L, np.clip(1.15 * d, 0, 1), 10, penche=0.62)}, d, im)
        if nom == "guidon":
            d = c.moustache(v, 0.034) * nu * P.tete
            L = 0.0068 * (d > 0.03)
            pointes = []
            for s in (1, -1):
                b = r.bouche["l" if s > 0 else "r"] + [0, -0.004, 0.006]
                b[0] = s * 0.026
                t = np.linspace(0, 1, 12)[:, None]
                q = b + np.concatenate([s * 0.034 * t, 0.016 * t ** 1.6, -0.009 * np.sin(np.pi * t * 0.9) + 0.024 * t ** 3], 1)
                q = q + unit(q - c.O) * np.maximum(0.0045 - c.hors(q), 0)[:, None]
                pointes.append(tube(q, 0.0040 * (1 - t[:, 0] ** 1.6) + 0.0006, 8, a_ton=np.full((1, 1), 0.8), a_fil=np.array([[[s, 0, 0.0]]])))
            return self.ecrire("barbe-guidon", {"poil": fur(L, np.clip(1.15 * d, 0, 1), 9, penche=0.7), "pointes": (coller(*pointes), {"matiere": "cire"})}, d, im)
        if nom == "gauloise":
            cote = lisse(0.013, 0.006, np.abs(np.abs(x) - abs(r.bouche["l"][0]) - 0.003)) * lisse(menton - 0.010, menton, z) * lisse(bouche + 0.012, bouche + 0.004, z) * lisse(c.O[1] - 0.05, c.O[1] - 0.075, y)
            d = np.maximum(c.moustache(v, 0.038), cote) * nu * P.tete
            L = (0.0062 + 0.0110 * lisse(bouche + 0.004, menton, z)) * (d > 0.03)
            return self.ecrire("barbe-gauloise", {"poil": fur(L, np.clip(1.15 * d, 0, 1), 11, penche=0.75)}, d, im)
        if nom == "pattes":
            d = plein * lisse(c.O[1] - 0.085, c.O[1] - 0.060, y) * lisse(menton + 0.004, menton + 0.020, z) * ~self.oreilles
            return self.ecrire("barbe-pattes", {"poil": fur(0.0065 * (d > 0.03), d, 8)}, d, im)
        raise KeyError(nom)

    # ---- chapeaux et lunettes

    def chapeau(self, nom):
        os.makedirs(self.tmp + "/" + nom, exist_ok=True)
        x, _ = getattr(chapeaux, nom)(self.c, self.tmp + "/" + nom)
        images = {}
        for a in ("couleur", "relief"):
            im = Image.open(f"{self.tmp}/{nom}/{'bandeau' if nom == 'bandeau' else 'chapeau'}_{a}.png")
            im.save(f"{self.tmp}/{nom}_{a}.png")
            images[f"{nom}_{a}"] = (im.size[0], 82)
        x["w"] = np.zeros((len(x["v"]), len(OS)))
        x["w"][:, NUM["head"]] = 1
        self.ecrire("chapeau-" + nom, {"chapeau": (x, {"matiere": "tissu", "image": nom + "_couleur", "relief": nom + "_relief", "couleur": "#efe6cf"})}, None, images)

    def lunettes(self, nom):
        monture, verres = chapeaux.rondes(self.c, self.P, **chapeaux.MONTURES[nom])
        for x in (monture, verres):
            x["w"] = np.zeros((len(x["v"]), len(OS)))
            x["w"][:, NUM["head"]] = 1
        noir = nom == "soleil"
        self.ecrire("lunettes-" + nom, {"monture": (monture, {"matiere": "dur", "couleur": "#1b1716"}), "verres": (verres, {"matiere": "verre", "couleur": "#17181c" if noir else "#e4efe9", "force": 0.86 if noir else 0.08})})

    # ---- coupes

    def coupe(self, nom):
        P, c, sq, rng = self.P, self.c, self.sq, np.random.default_rng(8)
        v = P["v"]
        x, y, z = v.T
        e = c.oeil[2]
        vers_bas = lambda p: np.stack([0.15 * np.sign(p[:, 0]), 0.35 * np.ones(len(p)), -np.ones(len(p))], -1)
        dessus = lisse(e + 0.045, e + 0.095, z)

        def devant(p):
            t = lisse(e + 0.05, e + 0.10, p[:, 2])[:, None]
            return vers_bas(p) * (1 - t) + np.stack([0.3 * np.ones(len(p)), -np.ones(len(p)), 0 * p[:, 0]], -1) * t

        def fur(L, D, k, penche=0.7, frise=0.0, sens=vers_bas, plein=0.0, **o):
            return fourrure(P, L, sens, D, c=c, plan="rosace", **o), {"matiere": "fourrure", "image": "poils", "couches": k, "penche": penche, "frise": frise, "plein": plein}
        if nom == "rase":
            m = self.cuir(doux=0.010)
            return self.ecrire("coupe-rase", {"poil": fur(0.0017 * (m > 0.02), 0.70 * m, 3, penche=0.3)}, 0.55 * m, self.poil())
        if nom == "brosse":
            m = self.cuir(doux=0.012)
            L = (0.0028 + 0.0170 * dessus) * (m > 0.02)
            return self.ecrire("coupe-brosse", {"poil": fur(L, np.clip(m * (0.75 + 0.25 * dessus) + 0.1 * dessus, 0, 1), 11, penche=0.22, sens=devant, bosse=0.12)}, m, self.poil())
        if nom == "couronne":
            m = self.cuir(couronne=True, doux=0.012)
            return self.ecrire("coupe-couronne", {"poil": fur(0.0085 * (m > 0.02), m, 8, penche=0.7)}, 0.9 * m, self.poil())
        if nom == "afro":
            m = self.cuir("femme", doux=0.010)
            L = (0.022 + 0.034 * lisse(e - 0.05, e + 0.07, z)) * (m > 0.02)
            return self.ecrire("coupe-afro", {"poil": fur(L, np.clip(1.1 * m, 0, 1), 16, penche=0.0, maille=0.050, frise=0.16, bosse=0.12, plein=0.58)}, m, self.poil())
        if nom == "boucles":
            m = self.cuir("femme", doux=0.010)
            L = (0.013 + 0.026 * lisse(e - 0.06, e + 0.06, z)) * (m > 0.02)
            return self.ecrire("coupe-boucles", {"poil": fur(L, np.clip(1.1 * m, 0, 1), 14, penche=0.42, maille=0.085, frise=0.22, bosse=0.40, plein=0.48)}, m, self.poil())
        mh = {  # la coiffure, la lisière, son contraste
            "court": ("short02", "homme", 0.6), "banane": ("short04", "homme", 0.6), "raie": ("short03", "homme", 0.6), "epis": ("short01", "homme", 0.4), "ondes": ("culturalibre_hair_02", "homme", 0.6),
            "carre": ("bob02", "femme", 0.8), "long": ("long01", "femme", 0.35), "queue": ("ponytail01", "femme", 0.5),
        }
        if nom in mh:
            base, genre, k = mh[nom]
            teinte(base, f"{self.tmp}/{base}.png", 512, k)
            d = makehuman(base, sq, P, c)
            if nom == "long":  # jusqu'aux omoplates, et non jusqu'à la taille
                bas = np.maximum(1.56 - d["v"][:, 2], 0)
                d["v"][:, 2] += bas * 0.52
                d["v"][:, 0] *= 1 - 0.30 * lisse(0, 0.4, bas)
            d = pendre(d, sq)
            return self.ecrire("coupe-" + nom, {"cheveux": (d, {"matiere": "coiffure", "image": base})}, self.sous(d, f"{self.tmp}/{base}.png", genre), {base: (512, 82)})
        plein = {"matiere": "coiffure", "image": "fibres"}
        if nom in ("chignon", "tresse"):
            base = "ponytail01"
            teinte(base, f"{self.tmp}/{base}_{nom}.png", 512, 0.5)
            d = self.tiree()
            noeud = np.array([0, 0.044, e + 0.040])
            if nom == "chignon":
                A = unit(np.array([0, 0.93, 0.36]))
                b1, b2 = np.array([1.0, 0, 0]), np.cross(A, [1.0, 0, 0])
                t = np.linspace(0, 1, 46)
                a, ray = 2 * np.pi * 2.35 * t, 0.0265 * (1 - t) ** 0.75 + 0.002
                q = noeud - A * 0.004 + (np.cos(a) * ray)[:, None] * b1 + (np.sin(a) * ray)[:, None] * b2 + (0.006 + 0.017 * t)[:, None] * A
                x = self.meche(q, 0.0128 * (1 - 0.18 * t) * lisse(-0.06, 0.06, t), 9, large=0.6, vers=A)
            else:
                g = courbe(noeud + 0.0 + np.array([[0, -0.004, 0.004], [0, 0.018, 0.000], [0, 0.034, -0.030], [0, 0.036, -0.100], [0, 0.046, -0.180], [0, 0.058, -0.250], [0, 0.062, -0.300]]), 11)
                t = np.linspace(0, 1, len(g))
                brins = []
                for k in range(3):
                    a = 2 * np.pi * (4.5 * t + k / 3)
                    serre = lisse(0, 0.08, t) * (1 - 0.35 * t)
                    q = g + np.stack([0.0125 * np.sin(a) * serre, 0.0062 * np.sin(2 * a) * serre, 0 * t], -1)
                    brins.append(self.meche(q, 0.0098 * (1 - 0.30 * t) * lisse(-0.03, 0.03, t), 7, u0=k / 3, large=0.33))
                bout = g[-1] + np.array([0, 0.002, -1.0]) * np.linspace(0, 0.045, 7)[:, None]
                brins.append(self.meche(bout, 0.0085 * np.sin(np.pi * np.linspace(0.18, 1, 7)) + 0.0004, 7, large=0.5))
                x = pendre(coller(*brins), sq)
            image = f"{base}_{nom}"
            return self.ecrire("coupe-" + nom, {"cheveux": (d, {"matiere": "coiffure", "image": image}), "noue": (x, plein)}, self.sous(d, f"{self.tmp}/{image}.png", "femme"), {image: (512, 82), "fibres": (256, 80)})
        if nom == "locks":
            m = self.cuir("homme", doux=0.008)
            p, n = coiffer.semer(P["v"], P.f, m * (c.dedans(v, "homme") > 0.012) * (0.6 + dessus), 125, rng, unit(P["n"]))
            brins = []
            for i in range(len(p)):
                q, d = [p[i] - n[i] * 0.003], unit(n[i] + [0, 1.3, 0.0])
                loin = 0.005 + 0.012 * rng.random()
                for _ in range(rng.integers(6, 9)):
                    cote = unit((q[-1] - c.O) * [1, 1, 0] + 1e-6)
                    d = unit(0.45 * d + 0.55 * unit(np.array([0, 0.30, -1.0]) + 0.10 * cote + rng.normal(0, 0.10, 3)))
                    x_ = q[-1] + d * 0.0205
                    h = c.hors(x_[None])[0]
                    x_ = x_ + unit(x_ - c.O) * max(loin - h, 0) * (x_[2] > e - 0.09)
                    if x_[1] < c.oreille["devant"] + 0.004 and x_[2] < e + 0.05:  # derrière les oreilles, jamais devant les yeux
                        x_[1] = c.oreille["devant"] + 0.004
                    if x_[2] < 1.525:
                        break
                    q.append(x_)
                if len(q) > 3:
                    t = np.linspace(0, 1, len(q))
                    brins.append(self.meche(np.array(q), 0.0054 * (0.85 + 0.3 * rng.random()) * (1 - 0.45 * t ** 3), 4, long=0.03, u0=rng.random(), large=0.12, ton=rng.uniform(0.75, 1.1)))
            return self.ecrire("coupe-locks", {"noue": (coller(*brins), plein)}, m, {"fibres": (256, 80)})
        raise KeyError(nom)


BARBES = ("jours", "courte", "longue", "bouc", "moustache", "guidon", "gauloise", "pattes")
COUPES = ("rase", "brosse", "couronne", "afro", "boucles", "court", "raie", "banane", "epis", "ondes", "locks", "carre", "long", "queue", "chignon", "tresse")
CHAPEAUX = ("casquette", "bob", "beret", "visiere", "bandeau")
LUNETTES = tuple(chapeaux.MONTURES)

if __name__ == "__main__":
    A = Atelier(sys.argv[1])

    def faire(nom):
        slot, k = nom.split("-")
        getattr(A, slot)(k)
    with get_context("fork").Pool(int(os.environ.get("FILS", 4))) as p:
        p.map(faire, sys.argv[2:] or ["barbe-" + b for b in BARBES] + ["coupe-" + b for b in COUPES] + ["chapeau-" + b for b in CHAPEAUX] + ["lunettes-" + b for b in LUNETTES], 1)

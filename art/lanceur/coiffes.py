"""La bibliothèque de ce qui se porte sur la tête : coupes, barbes, chapeaux, lunettes, aux noms de lib/perso.mjs.
LANCEUR_SANS_PACKS=1 python coiffes.py ../../public/lanceur [coupe-raie barbe-longue ...]   (sans nom : tout)
Chaque pièce est faite une seule fois, sur la tête de l'homme de base, lue dans public/lanceur/corps.bin. Le jeu la porte sur la tête de
n'importe qui (lib/coiffe.js) : il la déplace comme la peau qui est dessous. Sa couleur est un réglage, et chaque pièce dit quelle
peau elle teinte sous elle (`sous`) : jamais une barbe blonde sur une joue noire.
Cheveux et barbes sont des mèches plantées une à une (planter.py). « fourrure » : des couches de peau de plus en plus hautes, où chaque
poil est un point qui s'amincit. C'est le duvet sous les mèches, et la barbe de trois jours. Queues, tresses et boucles : coiffer.py."""
import json, os, sys
from multiprocessing import get_context
import numpy as np
from PIL import Image

os.environ["LANCEUR_FORME"] = "base"
os.environ.setdefault("LANCEUR_SANS_PACKS", "1")
import chapeaux
import couvrechefs
import coiffer
import planter
import corps
from alleger import Paquet, ranger
from apercu import C
from crane import COURONNE, Crane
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


def fourrure_fine(P, champs, sens, couper=1, **o):
    """La même, sur une peau coupée plus fin : la lisière suit alors `champs(p)`, qui rend la longueur et la densité à chaque point."""
    from coiffer import decouper
    L, _ = champs(P["v"])
    mines = [k for k in P if k.startswith("mine_")]
    f, x = decouper(P.f, L > -1, couper, *(P[k].astype(float) for k in ["v", "n", *mines]), P.w)
    Q = Peau.__new__(Peau)
    Q.f, Q.w = f, x[-1]
    Q.update(zip(["v", "n", *mines], x))
    Q["n"] = unit(Q["n"])
    L, D = champs(Q["v"])
    return fourrure(Q, L, sens, D, **o)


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
        planter.image_meches(self.tmp + "/meches.png")
        planter.image_barbe(self.tmp + "/barbe.png")
        self.fibres()
        v = self.P["v"]
        o = self.c.oreille
        self.oreilles = (np.abs(v[:, 0]) > o["large"] - 0.022) & (v[:, 1] > o["devant"] - 0.002) & (v[:, 1] < o["derriere"] + 0.004) & (np.abs(v[:, 2] - self.c.oeil[2] + 0.012) < 0.045) & (self.c.hors(v) > 0.005)

    def arbre(self):
        """Pour lire un champ de la peau n'importe où : le point de peau le plus proche."""
        v = self.P["v"]
        ici = np.flatnonzero(self.P.tete)

        def pres(p):
            return np.concatenate([ici[((q[:, None] - v[ici][None]) ** 2).sum(-1).argmin(1)] for q in np.array_split(p, len(p) // 200 + 1)])
        return pres

    def cuir(self, genre="homme", couronne=False, doux=0.007):
        """Où sont les cheveux sur la peau, de 0 à 1."""
        v = self.P["v"]
        return lisse(-0.001, doux, self.c.dedans(v, genre, couronne)) * self.P.tete * ~self.oreilles * (v[:, 2] > self.c.oeil[2] - 0.085)

    def fibres(self):
        """Des cheveux bien droits, sans trou : pour ce qui est tressé, roulé ou noué."""
        teinte("toigo_blunt_bob_with_bangs", self.tmp + "/plein.png", 512, contraste=0.8)
        im = np.asarray(Image.open(self.tmp + "/plein.png"))[128:384, 128:384].copy()
        im[..., 3] = 255
        Image.fromarray(im).save(self.tmp + "/fibres.png")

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

    def moustache(self, nom):
        self.barbe(nom, "moustache-")

    def barbe(self, nom, debut="barbe-"):
        """« courte_nue » : la barbe courte, la lèvre rasée, pour y poser une autre moustache."""
        nom, nue = nom.removesuffix("_nue"), nom.endswith("_nue")
        P, c, rng = self.P, self.c, np.random.default_rng(8)
        v, r = P["v"], c.r
        bouche, menton = (r.bouche["l"][2] + r.bouche["r"][2]) / 2, r.menton[2]
        x, y, z = v.T
        plein = c.barbe(v)
        mous = c.moustache(v, 0.034)
        nu = 1 - c.levres(v, 0.0032)
        rasee = 1 - lisse(0.044, 0.036, np.abs(x)) * lisse(bouche - 0.001, bouche + 0.004, z) * (y < r.bouche["l"][1] + 0.012)
        if nue:
            plein, mous = plein * rasee, 0 * mous
        tour = np.maximum(plein, mous) * nu * P.tete * ~self.oreilles
        bas = lisse(bouche + 0.008, menton + 0.004, z) * lisse(c.O[1] - 0.03, c.O[1] - 0.080, y)
        centre = lisse(0.032, 0.022, np.abs(x))
        bouc = np.maximum(lisse(menton - 0.016, menton - 0.008, z) * centre * lisse(bouche - 0.004, bouche - 0.012, z) * plein, 0)
        coins = lisse(0.012, 0.004, np.abs(np.abs(x) - abs(r.bouche["l"][0]) - 0.004)) * lisse(menton - 0.004, menton + 0.008, z) * lisse(bouche + 0.012, bouche + 0.004, z) * lisse(c.O[1] - 0.05, c.O[1] - 0.075, y)

        def sens(p):
            levre = (p[:, 2] > bouche + 0.002) & (np.abs(p[:, 0]) < 0.036)
            return np.stack([np.sign(p[:, 0]) * np.where(levre, 0.25 + 28 * np.abs(p[:, 0]), 0.12), -0.30 * np.ones(len(p)), -np.ones(len(p))], -1)
        im = self.poil()


        def fur(L, D, k, penche=0.7, frise=0.0, sombre=0, **o):
            return fourrure(P, L, sens, D, c=c, **o), {**({"sombre": sombre} if sombre else {}), "matiere": "fourrure", "image": "poils", "couches": k, "penche": penche, "frise": frise}
        if nom == "jours":
            return self.ecrire("barbe-jours" + "_nue" * nue, {"poil": fur(0.0012 * tour, 0.55 * tour, 2, penche=0.3)}, 0.36 * tour, im)
        def lu(champ, t=self.arbre()):
            return lambda p: champ[t(p)]

        def plante(D, combien, longs, leve, **o):
            """Des poils plantés un par un, avec un bord qui s'éclaircit et ne suit aucune ligne."""
            return planter.pelage(P, P.f, c, D, combien, rng, sens, longs, leve, **o), {"matiere": "coiffure", "image": "barbe"}

        def casser(D, force=0.55):
            """Le bord d'une barbe : rongé par un bruit fin, puis de plus en plus rare."""
            k = np.clip(D + force * bruit(v, 230, 17, 3) * (D < 0.98), 0, 1) * (D > 0.02)
            return k * (0.55 + 0.45 * lisse(0.25, 0.95, D))

        def entiere(D, combien, longs, leve, duvet=0.0013, **o):
            """Un duvet ras, dans l'ombre, puis les poils."""
            d = casser(D)
            poil = plante(d, combien, longs, leve, **o)
            if nom in ("moustache", "guidon", "gauloise", *MOUSTACHES):  # l'ourlet de la lèvre avance : les poils passent devant, jamais dedans
                q = poil[0]["v"]
                devant = lisse(0.030, 0.022, np.abs(q[:, 0])) * lisse(bouche - 0.002, bouche + 0.003, q[:, 2]) * lisse(bouche + 0.016, bouche + 0.011, q[:, 2])
                q[:, 1] -= 0.0030 * devant
            return self.ecrire(debut + nom + "_nue" * nue, {"duvet": fur(duvet * (d > 0.05), 0.80 * d, 2, sombre=0.7), "poil": poil, **plus}, (0.72 + 0.22 * lisse(0.5, 1.0, d)) * d, {**im, "barbe": (512, 84)})
        plus = {}
        B, X = lu(bas), lambda p: np.abs(p[:, 0])
        levre = lambda p: (p[:, 2] > bouche + 0.002) * lisse(0.036, 0.026, X(p)) * (p[:, 1] < r.bouche["l"][1] + 0.01)
        # Au-dessus de la lèvre, elle a du corps mais rien ne tombe dans la bouche : ce qui pousse près du bord est plus court.
        court = lambda p: 1 - levre(p) * np.clip(1 - (p[:, 2] - bouche - 0.0035) / 0.0100, 0.05, 0.62)
        if nom == "courte":
            return entiere(tour, 1300, lambda p: (0.0082 + 0.0050 * B(p)) * court(p), lambda p: 21 + 13 * B(p) + 17 * levre(p))
        if nom == "longue":
            return entiere(tour, 1250, lambda p: (0.0092 + 0.0300 * B(p) ** 1.3 * lisse(0.064, 0.014, X(p)) + 0.009 * B(p)) * court(p), lambda p: 23 + 27 * B(p) + 15 * levre(p), duvet=0.0018, segments=4, courbe=1.0, large=lambda p: 0.0088 + 0.0035 * B(p), desordre=0.20, serre=0.25)
        if nom == "bouc":
            d = np.maximum(np.maximum(bouc, mous), coins * (not nue)) * nu * P.tete
            return entiere(d, 620, lambda p: (0.0090 + 0.0130 * B(p) * lisse(0.030, 0.008, X(p))) * court(p), lambda p: 24 + 18 * B(p) + 13 * levre(p), segments=3, serre=0.2)
        # Ces trois-là poussent la lèvre rasée : leur moustache est une autre pièce
        if nom == "capitaine":  # pleine, ronde, aussi épaisse aux joues qu'au menton
            d = plein * rasee * nu * P.tete * ~self.oreilles * lisse(menton - 0.017, menton - 0.007, z + 0.55 * np.maximum(y - c.O[1] + 0.075, 0))
            return entiere(d, 1350, lambda p: (0.0125 + 0.0130 * B(p)) * (0.45 + 0.55 * lisse(menton - 0.010, menton + 0.004, p[:, 2])), lambda p: 34 + 16 * B(p), duvet=0.0022, segments=4, courbe=0.9, large=lambda p: 0.0088 + 0.0025 * B(p), desordre=0.20, serre=0.05)
        if nom == "collier":  # une bande le long de la mâchoire, d'une patte à l'autre
            loin = np.hypot(x * 0.80, z - bouche - 0.004)
            d = plein * np.maximum(lisse(0.036, 0.042, loin), lisse(c.O[1] - 0.050, c.O[1] - 0.035, y)) * rasee * nu * P.tete * ~self.oreilles
            return entiere(d, 900, lambda p: 0.0085 + 0.0050 * B(p), lambda p: 24 + 14 * B(p))
        if nom == "imperiale":  # une touffe sous la lèvre, qui finit en pointe sous le menton
            d = lisse(0.0125, 0.0070, np.abs(x)) * lisse(menton - 0.012, menton - 0.004, z) * lisse(bouche - 0.005, bouche - 0.012, z) * nu * P.tete * (y < c.O[1] - 0.05)
            return entiere(d, 300, lambda p: 0.0105 + 0.0230 * B(p) * lisse(0.012, 0.002, X(p)), lambda p: 26 + 14 * B(p), segments=4, courbe=1.0, serre=0.55, desordre=0.12)
        ras_ = 1 - c.levres(v, 0.0012)  # au ras de la lèvre, sans trou sous le nez
        if nom == "fine":  # un trait au-dessus de la lèvre
            t = np.abs(x) / 0.032
            d = lisse(1.05, 0.88, t) * lisse(0.0056, 0.0030, np.abs(z - bouche - 0.0098 + 0.0062 * t ** 2)) * (y < r.bouche["l"][1] + 0.008) * ras_ * P.tete
            return entiere(np.clip(1.5 * d, 0, 1), 520, lambda p: np.full(len(p), 0.0056), lambda p: np.full(len(p), 14.0), duvet=0.0014, segments=2, courbe=1.2, large=0.0050, desordre=0.10)
        if nom == "brosse":  # large et drue, coupée droit au ras de la lèvre
            d = c.moustache(v, 0.037) * ras_ * P.tete
            return entiere(np.clip(1.25 * d, 0, 1), 760, lambda p: np.clip((p[:, 2] - bouche + 0.0005) * 1.05, 0.0060, 0.0135), lambda p: np.full(len(p), 40.0), duvet=0.0034, segments=3, courbe=1.0, large=0.0075, desordre=0.10)
        if nom == "fer":  # elle descend droit jusqu'au bas de la mâchoire
            cote = lisse(0.0095, 0.0055, np.abs(np.abs(x) - abs(r.bouche["l"][0]) - 0.0055)) * lisse(menton - 0.016, menton - 0.010, z) * lisse(bouche + 0.014, bouche + 0.006, z) * lisse(c.O[1] - 0.045, c.O[1] - 0.070, y)
            d = np.maximum(c.moustache(v, 0.037), cote) * ras_ * P.tete
            return entiere(np.clip(1.25 * d, 0, 1), 820, lambda p: 0.0100 + 0.0015 * B(p), lambda p: np.full(len(p), 30.0), duvet=0.0026, segments=3, courbe=1.1, desordre=0.12)
        if nom == "croc":  # mince, et ses deux pointes cirées montent droit
            d = c.moustache(v, 0.031) * ras_ * P.tete
            pointes = []
            for s in (1, -1):
                b = r.bouche["l" if s > 0 else "r"] + [0, -0.0030, 0.0105]
                b[0] = s * 0.014
                t = np.linspace(0, 1, 16)[:, None]
                a_ = np.radians(-12 + 106 * t ** 2.0)
                pas = np.concatenate([s * np.cos(a_), 0.62 * np.cos(a_), np.sin(a_)], 1) * 0.046 / 15
                q = b + np.cumsum(pas, 0) - pas[:1]
                q = q + unit(q - c.O) * np.maximum(0.0042 - c.hors(q), 0)[:, None]
                pointes.append(tube(q, 0.0031 * lisse(-0.02, 0.32, t[:, 0]) * (1 - t[:, 0] ** 1.2) + 0.0004, 8, a_ton=np.full((1, 1), 0.8), a_fil=np.array([[[s, 0, 0.0]]])))
            plus = {"pointes": (coller(*pointes), {"matiere": "cire"})}
            return entiere(np.clip(1.15 * d, 0, 1), 420, lambda p: 0.0095 + 0.0030 * np.clip(X(p) / 0.030, 0, 1), lambda p: np.full(len(p), 26.0), duvet=0.0020, segments=3, courbe=1.2, large=0.0070, desordre=0.10)
        if nom == "moustache":
            d = c.moustache(v, 0.036) * nu * P.tete
            return entiere(np.clip(1.15 * d, 0, 1), 520, lambda p: 0.0105 + 0.0050 * np.clip(X(p) / 0.034, 0, 1), lambda p: np.full(len(p), 33.0), duvet=0.0024, segments=3, courbe=1.2, large=0.0078, desordre=0.16)
        if nom == "guidon":
            d = c.moustache(v, 0.034) * nu * P.tete
            pointes = []
            for s in (1, -1):
                b = r.bouche["l" if s > 0 else "r"] + [0, -0.004, 0.006]
                b[0] = s * 0.026
                t = np.linspace(0, 1, 12)[:, None]
                q = b + np.concatenate([s * 0.034 * t, 0.016 * t ** 1.6, -0.009 * np.sin(np.pi * t * 0.9) + 0.024 * t ** 3], 1)
                q = q + unit(q - c.O) * np.maximum(0.0045 - c.hors(q), 0)[:, None]
                pointes.append(tube(q, 0.0040 * (1 - t[:, 0] ** 1.6) + 0.0006, 8, a_ton=np.full((1, 1), 0.8), a_fil=np.array([[[s, 0, 0.0]]])))
            plus = {"pointes": (coller(*pointes), {"matiere": "cire"})}
            return entiere(np.clip(1.15 * d, 0, 1), 480, lambda p: 0.0105 + 0.0030 * np.clip(X(p) / 0.034, 0, 1), lambda p: np.full(len(p), 30.0), duvet=0.0024, segments=3, courbe=1.2, large=0.0078, desordre=0.12)
        if nom == "gauloise":
            cote = lisse(0.013, 0.006, np.abs(np.abs(x) - abs(r.bouche["l"][0]) - 0.003)) * lisse(menton - 0.010, menton, z) * lisse(bouche + 0.012, bouche + 0.004, z) * lisse(c.O[1] - 0.05, c.O[1] - 0.075, y)
            d = np.maximum(c.moustache(v, 0.038), cote) * nu * P.tete
            return entiere(np.clip(1.15 * d, 0, 1), 620, lambda p: 0.0105 + 0.0140 * lisse(bouche + 0.004, menton, p[:, 2]), lambda p: np.full(len(p), 31.0), duvet=0.0024, segments=3, courbe=1.1, desordre=0.15)
        if nom == "pattes":
            d = plein * lisse(c.O[1] - 0.085, c.O[1] - 0.060, y) * lisse(menton + 0.004, menton + 0.020, z) * ~self.oreilles
            return entiere(d, 620, lambda p: np.full(len(p), 0.0105), lambda p: np.full(len(p), 24.0))
        raise KeyError(nom)

    # ---- chapeaux et lunettes

    def chapeau(self, nom):
        """Sans couleur ni logo : le jeu les peint (lib/peinture-tete.js) sur les bandes du `patron`."""
        os.makedirs(self.tmp + "/" + nom, exist_ok=True)
        if nom in couvrechefs.CHAPEAUX:
            faites = couvrechefs.CHAPEAUX[nom](self.c, self.tmp + "/" + nom)
        else:
            faites = {"chapeau": (getattr(chapeaux, nom)(self.c, self.tmp + "/" + nom, nu=True)[0], {"matiere": "tissu"})}
        fichier = f"{self.tmp}/{nom}/{'bandeau' if nom == 'bandeau' else 'chapeau'}"
        # Une même casquette, quel que soit le sens où elle se porte : les mêmes images
        images, de = {}, {"envers": "casquette", "travers": "casquette", "filetenvers": "filet", "filettravers": "filet"}.get(nom, nom)
        for a in ("couleur", "relief"):
            im = Image.open(f"{fichier}_{a}.png")
            if de == nom:
                im.save(f"{self.tmp}/{nom}_{a}.png")
                images[f"{nom}_{a}"] = (im.size[0], 82)
        pieces = {}
        for n, (x, m) in faites.items():
            x["w"] = np.zeros((len(x["v"]), len(OS)))
            x["w"][:, NUM["head"]] = 1
            pieces[n] = (x, {**m, **({"image": de + "_couleur", "relief": de + "_relief", "couleur": "#efe6cf"} if m["matiere"] == "tissu" else {})})
        if nom == "couronne":
            images = {}
        with open(fichier + "_patron.json") as f:
            self.ecrire("chapeau-" + nom, pieces, None, images, patron=json.load(f), **({"prend": [de + "_couleur", de + "_relief"]} if de != nom else {}))

    def lunettes(self, nom):
        if nom in couvrechefs.FORMES:
            monture, branches, verres = couvrechefs.lunettes(self.c, self.P, **couvrechefs.FORMES[nom])
            pieces = {"monture": monture, "branches": branches, "verres": verres}
        else:
            pieces = dict(zip(("monture", "verres"), chapeaux.rondes(self.c, self.P, **chapeaux.MONTURES[nom])))
        for x in pieces.values():
            x["w"] = np.zeros((len(x["v"]), len(OS)))
            x["w"][:, NUM["head"]] = 1
        clair = nom in ("rondes", "vue", "lecture", "papillon", "carree")
        verre = {"matiere": "verre", "couleur": "#e4efe9" if clair else "#17181c", "force": 0.08 if clair else 0.86}
        self.ecrire("lunettes-" + nom, {n: (x, verre if n == "verres" else {"matiere": "dur", "couleur": "#1b1716"}) for n, x in pieces.items()})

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

        def fur(L, D, k, penche=0.7, frise=0.0, sens=vers_bas, plein=0.0, sombre=0, **o):
            return fourrure(P, L, sens, D, c=c, plan="rosace", **o), {"matiere": "fourrure", "image": "poils", "couches": k, "penche": penche, "frise": frise, "plein": plein, **({"sombre": sombre} if sombre else {})}
        sommet = np.array([0.012, 0.045, e + 0.115])  # l'épi du sommet, d'où partent les cheveux

        def rayonne(p, devant=1.0, bas=1.0):
            """Le peigne d'une coupe courte : ils partent de l'épi, viennent sur le front et tombent sur les côtés."""
            r = unit(p - c.O)
            s = unit(p - sommet)
            s[:, 1] -= 0.9 * devant * lisse(e + 0.045, e + 0.09, p[:, 2])
            s[:, 2] -= bas * lisse(e + 0.075, e + 0.03, p[:, 2])
            s[:, 1] += 0.55 * lisse(e + 0.055, e + 0.01, p[:, 2])
            return s - r * (s * r).sum(1, keepdims=True)

        def naissance(genre="homme", casse=0.0040, combien=170):
            """La lisière : la distance au bord des cheveux, cassée par un bruit, et la densité des racines."""
            d = lambda p: c.dedans(p, genre) + casse * bruit(p, combien, 23, 3)
            m = lisse(-0.001, 0.006, d(v)) * P.tete * ~self.oreilles * (z > e - 0.085)
            return d, m

        proche = self.arbre()

        def pousse(combien, d, m, sens, fondu=0.012, rare=0.55, patte=1.0, raie=None, **o):
            def peigne(p):  # devant l'oreille, la patte tombe droit
                k = (lisse(e + 0.045, e + 0.018, p[:, 2]) * lisse(c.oreille["devant"] + 0.012, c.oreille["devant"] - 0.002, p[:, 1]))[:, None] * patte
                return unit(sens(p)) * (1 - k) + np.array([0, 0.10, -1.0]) * k
            return planter.planter(P, P.f, c, lambda p: lisse(0.0, 0.004, d(p)) * (rare + (1 - rare) * lisse(0.0, fondu, d(p))) * (P.tete & ~self.oreilles)[proche(p)] * (p[:, 2] > e - 0.080) * (1 if raie is None else 1 + 2.5 * tete(p) * lisse(0.012, 0.004, np.abs(p[:, 0] - raie))), combien, rng, peigne, lisiere=d, **o), {"matiere": "coiffure", "image": "meches"}
        tete = lambda p: lisse(e + 0.035, e + 0.085, p[:, 2])
        avant = lambda p: lisse(c.O[1] - 0.02, c.O[1] - 0.085, p[:, 1])
        if nom == "rase":
            d, m = naissance(casse=0.0045)
            tout = (P.tete & ~self.oreilles)

            def ras(p):
                k = np.clip((d(p) + 0.003) / (0.011 + 0.012 * lisse(74, 60, np.abs(c.azimut(p)))), 0, 1) ** 1.3 * tout[proche(p)] * (p[:, 2] > e - 0.080)
                return 0.0022 * (k > 0.02), 0.88 * k
            poil = fourrure_fine(P, ras, rayonne, couper=1, c=c, plan="rosace", maille=0.024)
            return self.ecrire("coupe-rase", {"poil": (poil, {"matiere": "fourrure", "image": "poils", "couches": 4, "penche": 0.35, "frise": 0.0, "plein": 0.0})}, 0.82 * m * np.clip((d(v) + 0.003) / (0.011 + 0.012 * lisse(74, 60, np.abs(c.azimut(v)))), 0, 1), self.poil())
        def cotes(ligne, front=-0.35):
            """Le peigne d'une coupe à raie : du trait vers les deux côtés, un peu en arrière."""
            def sens(p):
                r = unit(p - c.O)
                k = np.maximum(tete(p), lisse(64, 46, np.abs(c.azimut(p))) * lisse(e + 0.010, e + 0.036, p[:, 2]))  # sur le front, jamais vers le bas
                s = np.stack([np.sign(p[:, 0] - ligne) * k + 0.10 * np.sign(p[:, 0]) * (1 - k), 0.55 * np.ones(len(p)) + front * k * avant(p), -1.05 * (1 - k) - 0.15 * k], -1)
                return s - r * (s * r).sum(1, keepdims=True)
            return sens

        def recule(p, bas=0.75, ecarte=0.75):
            """Relevés du front, puis vers l'arrière et les côtés."""
            r = unit(p - c.O)
            s = np.stack([ecarte * np.sign(p[:, 0] - 0.018) * lisse(0.0, 0.03, np.abs(p[:, 0] - 0.018)), 0.95 * np.ones(len(p)), -bas * lisse(e + 0.095, e + 0.02, p[:, 2])], -1)
            return s - r * (s * r).sum(1, keepdims=True)

        def homme(combien, sens, couronne=None, **o):
            """Une coupe entière : les racines peintes sur la peau, puis les mèches."""
            d, m = naissance()
            if couronne is not None:
                d_, d = d, lambda p: np.minimum(d_(p), couronne(p))
                m = m * lisse(0.000, 0.030, couronne(v)) * 0.8
            return self.ecrire("coupe-" + nom, {"cheveux": pousse(combien, d, m, sens, **o)}, 0.96 * m * (0.55 + 0.45 * lisse(0.0, 0.010, d(v))), {"meches": (512, 84)})
        if nom == "zero":  # la peau seule, et l'ombre des racines
            d, m = naissance(casse=0.0045)
            return self.ecrire("coupe-zero", {"poil": (fourrure_fine(P, lambda p: ((k := np.clip((d(p) + 0.003) / 0.016, 0, 1) * (P.tete & ~self.oreilles)[proche(p)] * (p[:, 2] > e - 0.080)) * 0 + 0.0010 * (k > 0.02), 0.55 * k), rayonne, couper=1, c=c, plan="rosace", maille=0.022), {"matiere": "fourrure", "image": "poils", "couches": 2, "penche": 0.3, "frise": 0.0, "plein": 0.0})}, 0.44 * m * np.clip((d(v) + 0.003) / 0.016, 0, 1), self.poil())
        if nom in ("militaire", "degrade"):  # la tondeuse sur les côtés, une longueur au-dessus
            d, m = naissance()
            haut_ = lambda p: p[:, 2] - (e + (0.066 if nom == "militaire" else 0.052) - 0.012 * lisse(c.O[1], c.O[1] + 0.07, p[:, 1])) + 0.004 * bruit(p, 150, 29, 2)
            fond = lambda p: lisse(e - 0.095, e + 0.055, p[:, 2]) if nom == "degrade" else np.full(len(p), 0.55)

            def tondu(p):
                k = np.clip((d(p) + 0.002) / 0.010, 0, 1) * (P.tete & ~self.oreilles)[proche(p)] * (p[:, 2] > e - 0.080)
                return (0.0010 + 0.0022 * fond(p)) * (k > 0.02), k * (0.42 + 0.53 * fond(p))
            dessus_ = lambda p: np.minimum(d(p), haut_(p))
            o = dict(longs=lambda p: 0.0085 + 0.0045 * avant(p), haut=lambda p: np.full(len(p), 0.0105), leve=lambda p: 34 + 24 * tete(p), large=0.0085, segments=3, colle=0.0, desordre=0.18, touffe=0.10, combien_touffes=160, fines=0.20, inertie=0.8) if nom == "militaire" else \
                dict(longs=lambda p: 0.016 + 0.020 * lisse(0.0, 0.03, haut_(p)), haut=lambda p: 0.0045 + 0.0115 * lisse(0.0, 0.03, haut_(p)), leve=lambda p: 18 + 24 * tete(p), large=0.0105, segments=4, colle=0.75, desordre=0.18, touffe=0.45, combien_touffes=110, fines=0.12)
            ras = fourrure_fine(P, tondu, rayonne, couper=1, c=c, plan="rosace", maille=0.024)
            plein_ = lisse(-0.004, 0.012, haut_(v))
            return self.ecrire("coupe-" + nom, {"poil": (ras, {"matiere": "fourrure", "image": "poils", "couches": 3, "penche": 0.35, "frise": 0.0, "plein": 0.0}), "cheveux": pousse(900, dessus_, m, lambda p: rayonne(p, 1.0), fondu=0.016, rare=0.8, **o)},
                               m * np.clip((d(v) + 0.002) / 0.010, 0, 1) * (plein_ * 0.94 + (1 - plein_) * (0.22 + 0.50 * fond(v))), {**self.poil(), "meches": (512, 84)})
        if nom == "calvitie":  # le front a gagné du terrain, et le sommet s'éclaircit
            def reste(p):
                a = np.abs(c.azimut(p))
                front = (p[:, 1] - (c.O[1] - 0.080 + 0.046 * lisse(6, 26, a) * lisse(68, 44, a))) * lisse(e + 0.040, e + 0.055, p[:, 2]) + 0.05 * lisse(e + 0.055, e + 0.040, p[:, 2])
                return np.minimum(front, np.linalg.norm(p - [0, 0.035, e + 0.118], axis=1) - 0.020) + 0.007 * bruit(p, 150, 29, 2)
            return homme(1000, lambda p: rayonne(p, 0.45), couronne=reste, fondu=0.026, rare=0.16, longs=lambda p: 0.018 + 0.012 * tete(p), haut=lambda p: 0.0038 + 0.0045 * tete(p),
                         leve=lambda p: 17 + 8 * tete(p), large=0.0095, segments=4, colle=0.85, desordre=0.17, touffe=0.35, combien_touffes=110, fines=0.25)
        if nom == "epis":
            return homme(1200, rayonne, longs=lambda p: 0.018 + 0.023 * tete(p), haut=lambda p: 0.0045 + 0.0135 * tete(p) + 0.004 * tete(p) * avant(p),
                         leve=lambda p: 21 + 27 * tete(p), large=lambda p: 0.0095 + 0.0020 * tete(p), segments=4, colle=0.55, desordre=0.30, touffe=0.55, combien_touffes=110, fines=0.16)
        if nom == "court":  # sage, couché sur le côté
            return homme(1200, lambda p: rayonne(p, 0.75) + np.stack([0.45 * tete(p), 0 * p[:, 0], 0 * p[:, 0]], -1), longs=lambda p: 0.017 + 0.021 * tete(p), haut=lambda p: 0.0040 + 0.0085 * tete(p),
                         leve=lambda p: 18 + 12 * tete(p), large=lambda p: 0.0095 + 0.0025 * tete(p), segments=4, colle=0.85, desordre=0.13, touffe=0.35, combien_touffes=120, fines=0.10)
        if nom == "ondes":
            return homme(1150, recule, longs=lambda p: 0.028 + 0.040 * tete(p), haut=lambda p: 0.007 + 0.015 * tete(p) + 0.006 * tete(p) * avant(p),
                         leve=lambda p: 24 + 36 * tete(p) * avant(p), large=lambda p: 0.0105 + 0.0025 * tete(p), segments=6, colle=0.6, desordre=0.17, touffe=0.45, combien_touffes=90, fines=0.18, vague=0.0024, periode=0.046, tombe=0.10)
        if nom == "raie":
            return homme(1250, cotes(0.032), raie=0.032, longs=lambda p: 0.019 + 0.045 * tete(p), haut=lambda p: 0.0045 + 0.0120 * tete(p) * lisse(0.0, 0.028, np.abs(p[:, 0] - 0.032)),
                         leve=lambda p: 17 + 24 * tete(p), large=lambda p: 0.0095 + 0.0030 * tete(p), segments=5, colle=0.85, desordre=0.10, touffe=0.35, combien_touffes=90, fines=0.10)
        if nom == "banane":
            return homme(1150, lambda p: recule(p, ecarte=0.35), longs=lambda p: 0.020 + 0.048 * tete(p), haut=lambda p: 0.0045 + 0.0120 * tete(p) + 0.0200 * tete(p) * avant(p) * lisse(0.062, 0.030, np.abs(p[:, 0])),
                         leve=lambda p: 18 + 52 * tete(p) * avant(p), large=lambda p: 0.0095 + 0.0030 * tete(p), segments=6, colle=0.65, desordre=0.10, touffe=0.40, combien_touffes=90, fines=0.10)
        if nom == "brosse":  # debout sur le dessus, ras sur les côtés
            return homme(1500, lambda p: rayonne(p, 1.1), longs=lambda p: 0.0095 + 0.0140 * tete(p) + 0.008 * tete(p) * avant(p), haut=lambda p: 0.004 + 0.021 * tete(p),
                         leve=lambda p: 18 + 44 * tete(p), large=lambda p: 0.0095 + 0.001 * tete(p), segments=3, colle=0.0, desordre=0.24, touffe=0.20, combien_touffes=160, fines=0.20, inertie=0.8, rare=2.0, fondu=0.030)
        if nom == "couronne":  # dégarni : le tour seulement, et il s'éclaircit vers le haut
            haut_ = lambda p: c.ligne(COURONNE, c.azimut(p)) - (p[:, 2] - e) + 0.006 * bruit(p, 150, 29, 2)
            return homme(900, lambda p: rayonne(p, 0.0), couronne=haut_, fondu=0.034, rare=0.10, longs=lambda p: np.full(len(p), 0.021), haut=lambda p: np.full(len(p), 0.0060),
                         leve=20, large=0.0098, segments=4, colle=0.7, desordre=0.22, touffe=0.40, combien_touffes=90, fines=0.22)
        femme = naissance("femme")
        def frise(combien, epais, duvet, **o):
            """Des bouclettes serrées sur une épaisseur pleine, dans l'ombre."""
            d, m = femme
            x = dict(v=v + unit(P["n"]) * (epais(v) * np.clip(m, 0, 1))[:, None], n=P["n"], f=P.f[(m[P.f] > 0.35).all(1)])
            boucle = coiffer.boucles(c, x, rng, combien, ou=planter.EPAISSE, **o)
            L = (epais(v) + 0.004) * (m > 0.02)
            return self.ecrire("coupe-" + nom, {"duvet": fur(L, np.clip(1.1 * m, 0, 1), duvet, penche=0.1, maille=0.040, frise=0.16, bosse=0.10, plein=0.6, sombre=0.6), "cheveux": (boucle, {"matiere": "coiffure", "image": "meches"})}, 0.96 * m, {**self.poil(), "meches": (512, 84)})
        rond = lambda p: lisse(e - 0.05, e + 0.07, p[:, 2])
        if nom == "afro":
            return frise(1250, lambda p: 0.016 + 0.030 * rond(p), 12, segments=5, rayon=(0.0034, 0.0052), long=(0.012, 0.019), tours=(1.0, 1.7), large=0.0082, pend=0.0)
        if nom == "boucles":
            return frise(900, lambda p: 0.007 + 0.013 * rond(p), 8, segments=7, rayon=(0.0058, 0.0090), long=(0.018, 0.030), tours=(1.0, 1.6), large=0.0105, pend=0.7)

        def visage(x, ouvre=60.0):
            """De longs cheveux ne passent jamais devant le visage : ils s'écartent sur les tempes."""
            a = c.azimut(x)
            manque = np.maximum(ouvre + 10 * lisse(e - 0.02, e - 0.10, x[:, 2]) - np.abs(a), 0) * lisse(e + 0.034, e - 0.004, x[:, 2]) * np.where(a == 0, 0, np.sign(a))
            k = np.radians(manque)
            u, w = x[:, 0], x[:, 1] - c.O[1]
            return np.stack([u * np.cos(k) - w * np.sin(k), c.O[1] + u * np.sin(k) + w * np.cos(k), x[:, 2]], -1)
        oreille = lambda p: lisse(24, 10, np.abs(np.abs(c.azimut(p)) - 96)) * lisse(0.055, 0.030, np.abs(p[:, 2] - e + 0.012))
        nue = c.v
        z_ = np.arange(1.15, e, 0.01)
        dos = np.array([nue[(np.abs(nue[:, 2] - k) < 0.012) & (np.abs(nue[:, 0]) < 0.10), 1].max() for k in z_])

        def derriere(x):
            """Ils tombent dans le dos : jamais dans l'épaule, jamais dans le polo."""
            x = visage(x, 60 + 62 * lisse(e - 0.05, e - 0.15, x[:, 2]))
            bas = lisse(e - 0.10, e - 0.17, x[:, 2])
            x[:, 1] = np.maximum(x[:, 1], (np.interp(x[:, 2], z_, dos) + 0.030) * bas + (1 - bas) * -9)
            x[:, 0] *= 1 - 0.10 * bas
            return x

        def pese(q):
            w = np.zeros(q.shape[:2] + (len(OS),), np.float32)
            k = 0.75 * lisse(sq.J["head"][2] - 0.035, sq.J["head"][2] - 0.16, q[..., 2])
            w[..., NUM["head"]], w[..., NUM["spine_03"]] = 1 - k, k
            return w
        d, m = femme
        m = m * (0.55 + 0.45 * lisse(0.0, 0.010, d(v)))
        if nom in ("carre", "long"):
            au_dos = nom == "long"
            x = pousse(860 if au_dos else 900, d, m, cotes(0.022, 0.7), raie=0.022, rare=2.2, fondu=0.020, longs=lambda p: np.full(len(p), 0.2), haut=lambda p: 0.0060 + 0.0085 * tete(p) * lisse(0.0, 0.025, np.abs(p[:, 0] - 0.022)) + 0.019 * oreille(p),
                       leve=24, large=lambda p: 0.0165 + 0.0020 * tete(p), segments=10 if au_dos else 7, colle=0.7, desordre=0.07, touffe=0.30, combien_touffes=90, fines=0.0, pend=True, fin=(e - 0.27, 0.48) if au_dos else (e - 0.102, 0.27),
                       garde=derriere if au_dos else visage, poids=pese, vague=0.0035 if au_dos else 0.0, periode=0.085, racine=0.62)
            return self.ecrire("coupe-" + nom, {"cheveux": x}, 0.96 * m, {"meches": (512, 84)})
        plein = {"matiere": "coiffure", "image": "fibres"}
        if nom in ("queue", "chignon", "tresse", "chignonbas"):  # tirés vers une attache
            noeud = np.array([0, 0.050, e + {"queue": 0.055, "chignonbas": -0.036}.get(nom, 0.040)])
            A = unit(np.array([0, 0.93, -0.20 if nom == "chignonbas" else 0.36]))
            attache = c.poser(unit(noeud - c.O), 0.007)

            def tire(p):
                r = unit(p - c.O)
                s = unit(attache - p)
                return s - r * (s * r).sum(1, keepdims=True) + 0.10 * s
            loin = lambda p: np.linalg.norm(p - attache, axis=1)
            x = pousse(1000, d, m, tire, patte=0.0, longs=lambda p: np.clip(1.02 * loin(p), 0.018, 0.115), haut=lambda p: 0.0042 + 0.0030 * tete(p) + 0.004 * lisse(0.03, 0.0, loin(p)),
                       leve=14, large=lambda p: 0.0105 + 0.0020 * tete(p), segments=6, colle=0.9, desordre=0.05, touffe=0.12, fines=0.10, racine=0.66)
            q = np.linspace(0, 2 * np.pi, 18, endpoint=False)
            b1, b2 = np.array([1.0, 0, 0]), np.cross(A, [1.0, 0, 0])
            lien = lambda ou, r: tube(ou + r * (np.cos(q)[:, None] * b1 + np.sin(q)[:, None] * b2), 0.0034, 6, True, vers=A, u=0.5, v=0.8, a_ton=np.full((1, 1), 0.25), a_fil=A[None, None])
            if nom == "queue":
                bout = coiffer.queue(attache + A * 0.004, A, rng, 0.25, M=120, segments=9, recul=0.16, ou=planter.EPAISSE)
                noue = lien(attache + A * 0.004, 0.0095)
                return self.ecrire("coupe-queue", {"cheveux": (coller(x[0], bout), x[1]), "noue": (noue, plein)}, 0.96 * m, {"meches": (512, 84), "fibres": (256, 80)})
            if nom in ("chignon", "chignonbas"):
                t = np.linspace(0, 1, 46)
                a, ray = 2 * np.pi * 2.35 * t, 0.0265 * (1 - t) ** 0.75 + 0.002
                q = attache + (np.cos(a) * ray)[:, None] * b1 + (np.sin(a) * ray)[:, None] * b2 + (0.002 + 0.017 * t)[:, None] * A
                y = self.meche(q, 0.0128 * (1 - 0.18 * t) * lisse(-0.06, 0.06, t), 9, large=0.6, vers=A)
            else:
                g = courbe(noeud + np.array([[0, -0.004, 0.004], [0, 0.018, 0.000], [0, 0.034, -0.030], [0, 0.036, -0.100], [0, 0.046, -0.180], [0, 0.058, -0.250], [0, 0.062, -0.300]]), 11)
                t = np.linspace(0, 1, len(g))
                brins = []
                for k in range(3):
                    a = 2 * np.pi * (4.5 * t + k / 3)
                    serre = lisse(0, 0.08, t) * (1 - 0.35 * t)
                    q = g + np.stack([0.0125 * np.sin(a) * serre, 0.0062 * np.sin(2 * a) * serre, 0 * t], -1)
                    brins.append(self.meche(q, 0.0098 * (1 - 0.30 * t) * lisse(-0.03, 0.03, t), 7, u0=k / 3, large=0.33))
                bout = g[-1] + np.array([0, 0.002, -1.0]) * np.linspace(0, 0.045, 7)[:, None]
                brins.append(self.meche(bout, 0.0085 * np.sin(np.pi * np.linspace(0.18, 1, 7)) + 0.0004, 7, large=0.5))
                y = pendre(coller(*brins), sq)
            return self.ecrire("coupe-" + nom, {"cheveux": x, "noue": (y, plein)}, 0.96 * m, {"meches": (512, 84), "fibres": (256, 80)})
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


BARBES = ("jours", "courte", "longue", "bouc", "moustache", "guidon", "gauloise", "pattes", "jours_nue", "courte_nue", "longue_nue", "bouc_nue", "capitaine", "collier", "imperiale")
MOUSTACHES = ("fine", "brosse", "fer", "croc")
COUPES = ("rase", "brosse", "couronne", "afro", "boucles", "court", "raie", "banane", "epis", "ondes", "locks", "carre", "long", "queue", "chignon", "tresse", "zero", "militaire", "degrade", "calvitie", "chignonbas")
CHAPEAUX = ("casquette", "bob", "beret", "visiere", "bandeau", *couvrechefs.CHAPEAUX)
LUNETTES = (*chapeaux.MONTURES, *couvrechefs.FORMES)

if __name__ == "__main__":
    A = Atelier(sys.argv[1])

    def faire(nom):
        slot, k = nom.split("-")
        getattr(A, slot)(k)
    with get_context("fork").Pool(int(os.environ.get("FILS", 4))) as p:
        p.map(faire, sys.argv[2:] or ["barbe-" + b for b in BARBES] + ["moustache-" + b for b in MOUSTACHES] + ["coupe-" + b for b in COUPES] + ["chapeau-" + b for b in CHAPEAUX] + ["lunettes-" + b for b in LUNETTES], 1)

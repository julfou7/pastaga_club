"""Le lanceur : sa forme, dans la pose de repos. Des nombres en entrée, des points en sortie, sans Blender.
Corps et réglages viennent de MakeHuman (CC0 1.0, voir README.md). Mètres, x vers sa gauche, y derrière lui, z en haut."""
import functools, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../public"))
os.environ.setdefault("PERSONNAGES", os.path.join(HERE, "../public/sources"))
import corps

SOURCES = os.environ["PERSONNAGES"] + "/"
BODY = 13380  # au-delà : yeux, cils, dents et repères de MakeHuman
PACK = {"nez": "nose01/targets/nose/", "oreille": "ears01/targets/ears/", "main": "hands01/targets/hands/", "mine": "faceunits01/targets/faceunits/"}
UNIT = "expression/units/caucasian/"


@functools.lru_cache(None)
def reglage(name):
    """Un réglage de forme : `nez:...`, `main:...` viennent des packs, le reste du corps de base."""
    if ":" not in name:
        return corps.target(name)
    pack, name = name.split(":")
    out = np.zeros((corps.COUNT, 3), np.float32)
    for line in open(SOURCES + PACK[pack] + name + ".target", encoding="utf8"):
        w = line.split()
        if len(w) == 4 and w[0][0] != "#":
            out[int(w[0])] = [float(c) for c in w[1:]]
    return out


# Chacun est décrit par des nombres : le même maillage, les mêmes os, donc les mêmes gestes, les mêmes habits et les mêmes
# accessoires. Tous inventés.
GENS = {
    # Le corps de base : un homme d'une quarantaine d'années, de corpulence moyenne, sans signe particulier.
    "base": {
        "homme": 1, "age": 37, "muscle": 0.56, "poids": 0.52, "taille": 0.49, "proportions": 0.7,
        "traits": {
            "neck/neck-scale-vert-decr": 0.15, "arms/@lowerarm-muscle-incr": 0.2, "legs/@lowerleg-muscle-incr": 0.2, "stomach/stomach-tone-decr": 0.1,
            "hands/@hand-scale-incr": 0.35, "hands/@hand-fingers-diameter-incr": 0.2, "main:jujube_knobby_knuckles": 0.35, "main:mindfront_hand_thenar_eminence": 0.6,
            "head/head-oval": 0.2, "head/head-square": 0.1, "head/head-round": 0.15,
            "chin/chin-width-incr": 0.25, "chin/chin-prominent-incr": 0.25, "chin/chin-jaw-drop-incr": 0.15, "cheek/@cheek-bones-incr": 0.3,
            "nose/nose-hump-incr": 0.12, "nose/nose-scale-vert-incr": 0.1, "nose/nose-width2-incr": 0.1, "nose/nose-point-width-incr": 0.15, "nez:mindfront_nose_alar_crease": 0.6,
            "eyebrows/eyebrows-trans-forward": 0.12, "eyes/@eye-eyefold-down": 0.12, "eyes/@eye-scale-incr": 0.1,
            "mouth/mouth-scale-horiz-incr": 0.15, "mouth/mouth-lowerlip-volume-incr": 0.1, "mouth/mouth-angles-up": 0.22, "cheek/@cheek-volume-incr": 0.12, "oreille:mindfront_ear_details": 0.8, "ears/@ear-shape-round": 0.35,
            "asym/asym-nose-2-l": 0.15, "asym/asym-mouth-1-r": 0.15, "asym/asym-brown-1-l": 0.2, "asym/asym-ear-2-r": 0.2,
        },
        # Sa peau, lue par peau.py : 0 sans, 1 autant que le papé. `pale` et `dore` : à l'ombre des habits, et au soleil.
        "peau": {"photo": "middleage_caucasian_male/middleage_lightskinned_male_diffuse", "pale": (0.865, 0.700, 0.605), "dore": (0.800, 0.612, 0.500), "marque": 0.45,
                 "rides": 0.13, "mains": 0.26, "cou": 0.14, "taches": 0.22, "vaisseaux": 0.12, "rouge": 0.62, "barbe": 0.30, "cheveux": 0, "poils": 0.8, "detail": 0.7},
    },
    # Un Provençal d'une soixantaine d'années, trapu, le ventre rond, de gros avant-bras et des mollets secs. Pour plus tard.
    "pape": {
        "homme": 1, "age": 61, "muscle": 0.62, "poids": 0.8, "taille": 0.42, "proportions": 0.35,
        "traits": {
            # la silhouette
            "stomach/stomach-pregnant-incr": 0.5, "stomach/stomach-tone-decr": 0.35, "torso/torso-scale-depth-incr": 0.15, "arms/measure-upperarm-length-incr": 0.6, "arms/measure-lowerarm-length-incr": 0.1,
            "arms/@lowerarm-muscle-incr": 0.55, "arms/@lowerarm-scale-horiz-incr": 0.12, "arms/@lowerarm-scale-depth-incr": 0.12,
            "legs/@lowerleg-fat-decr": 0.5, "legs/@lowerleg-muscle-incr": 0.35, "buttocks/buttocks-volume-decr": 0.4,
            "neck/neck-scale-horiz-incr": 0.35, "neck/neck-scale-vert-decr": 0.35, "neck/neck-double-incr": 0.45,
            "hands/@hand-scale-incr": 0.6, "hands/@hand-fingers-diameter-incr": 0.5, "main:jujube_knobby_knuckles": 0.8, "main:mindfront_hand_thenar_eminence": 0.7,
            # la tête
            "head/head-square": 0.15, "head/head-round": 0.35, "head/head-fat-incr": 0.35, "head/head-age-incr": 0.6, "head/head-scale-horiz-incr": 0.35, "head/head-scale-vert-incr": 0.25, "head/head-scale-depth-incr": 0.35,
            "nose/nose-volume-incr": 0.6, "nose/nose-scale-vert-incr": 0.1, "nose/nose-scale-depth-incr": 0.05, "nose/nose-point-width-incr": 0.75, "nose/nose-hump-incr": 0.2, "nose/nose-width1-incr": 0.3, "nose/nose-width2-incr": 0.4, "nose/nose-width3-incr": 0.55,
            "nose/nose-flaring-incr": 0.45, "nose/nose-point-down": 0.1, "nez:elvs_bulbous_nose_1": 0.9, "nez:mindfront_nose_alar_crease": 0.8,
            "cheek/@cheek-volume-incr": 0.6, "cheek/@cheek-bones-incr": 0.35, "cheek/@cheek-trans-down": 0.25,
            "eyes/@eye-bag-incr": 0.8, "eyes/@eye-bag-out": 0.4, "eyes/@eye-eyefold-convex": 0.4, "eyes/@eye-eyefold-down": 0.45, "eyes/@eye-corner2-down": 0.25, "eyes/@eye-scale-incr": 0.15,
            "eyebrows/eyebrows-trans-forward": 0.5, "eyebrows/eyebrows-trans-down": 0.15,
            "mouth/mouth-laugh-lines-in": 0.7, "mouth/mouth-scale-horiz-incr": 0.2, "mouth/mouth-upperlip-volume-decr": 0.4, "mouth/mouth-lowerlip-volume-incr": 0.15,
            "chin/chin-width-incr": 0.35, "chin/chin-prominent-incr": 0.2, "chin/chin-cleft-incr": 0.25, "chin/chin-jaw-drop-incr": 0.3,
            "ears/@ear-scale-incr": 0.45, "ears/@ear-lobe-incr": 0.6, "ears/@ear-wing-incr": 0.35, "oreille:mindfront_ear_details": 0.8,
            # aucun visage n'est symétrique
            "asym/asym-nose-2-l": 0.35, "asym/asym-mouth-1-r": 0.3, "asym/asym-brown-1-l": 0.45, "asym/asym-eye-4-r": 0.3, "asym/asym-cheek-1-l": 0.3, "asym/asym-ear-2-r": 0.4,
        },
        "peau": {"photo": "old_caucasian_male/old_lightskinned_male_diffuse", "pale": (0.850, 0.680, 0.580), "dore": (0.760, 0.555, 0.435), "marque": 0.8,
                 "rides": 0.62, "mains": 0.9, "cou": 0.7, "taches": 0.8, "vaisseaux": 1, "rouge": 1, "barbe": 1, "cheveux": 1, "poils": 1, "detail": 0.75},
    },
}
LANCEUR = GENS[os.environ.get("LANCEUR_FORME", "base")]


def oreille(c):
    """Les points de l'oreille `c` (l ou r) : ceux que le réglage « oreille plus haute » déplace vraiment."""
    d = np.linalg.norm(reglage(f"ears/{c}-ear-trans-up"), axis=1)
    return d > 0.5 * d.max()


def arrondir(v, tours=14):
    """L'oreille de MakeHuman finit en pointe, et de près ça se voit : on lisse le haut de son bord sans le rétrécir (Taubin)."""
    f = np.array([[i for i, _ in q] for q in corps.base()[2]["body"]])
    a, b = f.ravel(), np.roll(f, -1, 1).ravel()
    a, b = np.r_[a, b], np.r_[b, a]
    combien = np.maximum(np.bincount(a, minlength=len(v)), 1)[:, None]
    poids = np.zeros(len(v))
    for c in "lr":
        k = oreille(c)
        t = np.clip((v[:, 2] - v[k, 2].max() + 0.026) / 0.014, 0, 1)
        poids = np.maximum(poids, k * t * t * (3 - 2 * t))
    for i in range(2 * tours):
        moyenne = np.stack([np.bincount(a, v[b, j], len(v)) for j in range(3)], -1) / combien
        v = v + (0.60 if i % 2 == 0 else -0.55) * poids[:, None] * (moyenne - v)
    return v


def points(p=LANCEUR, plus=None):
    """Tous les points, repères compris, en mètres, les pieds au sol."""
    v = corps.body({**p, "traits": {}})
    for name, k in {**p["traits"], **(plus or {})}.items():
        for side in ("l-", "r-") if "/@" in name else ("",):
            v = v + k * reglage(name.replace("@", side))
    v = corps.metres(v)
    v[:, 2] -= v[:BODY, 2].min()
    return arrondir(v)


if __name__ == "__main__":
    v = points()
    j = corps.joints(v)
    b = v[:BODY]
    print("taille %.3f m" % b[:, 2].max())
    for n in ("pelvis", "spine_03", "neck_01", "head", "upperarm_r", "lowerarm_r", "hand_r", "middle_03_r", "thigh_r", "calf_r", "foot_r", "ball_r"):
        print("%-12s" % n, np.round(j[n][0], 3), np.round(j[n][1], 3))
    print("bras %.3f, avant-bras %.3f" % (np.linalg.norm(j["upperarm_r"][0] - j["lowerarm_r"][0]), np.linalg.norm(j["lowerarm_r"][0] - j["hand_r"][0])))


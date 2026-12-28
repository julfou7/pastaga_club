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
    # Les six ordis du jeu, dans l'ordre de leurs places. `haut` : leur taille, en mètres ; `main` : la finesse de leurs mains.
    # `sourcils` : leur épaisseur, 1 pour ceux de la base, et de combien ils s'arquent, en mètres. `cils` : de combien ils sont plus longs.
    # Marius, le papé : trapu, le ventre rond, de gros avant-bras et des mollets secs.
    "marius": {
        "haut": 1.69, "epaule": 0.012, "tenue": {"couleurs": {"sourcils": "#d2ccc2", "bermuda": "#9a8c72", "chaussures": "#a8835c"}, "sans": ["cheveux", "meches"], "imprime": "carreaux",
            "pieces": {"coupe": {"matiere": "meches", "image": "meches", "couleur": "#e9e5dc"}, "barbe": {"matiere": "meches", "image": "meches", "couleur": "#e9e5dc"},
                       "chapeau": {"matiere": "tissu", "image": "chapeau_couleur", "relief": "chapeau_relief", "couleur": "#26262a", "duvet": 0.6, "pas": 24, "force": 0.25}},
            "images": {"chapeau_couleur": (256, 78), "chapeau_relief": (256, 74), "bermuda_couleur": (640, 76)}},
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
                 "rides": 0.62, "mains": 0.9, "cou": 0.7, "taches": 0.8, "vaisseaux": 1, "rouge": 1, "barbe": 1, "cheveux": 1, "poils": 1, "detail": 0.75, "crane": {"genre": "homme", "couronne": True, "teinte": (0.62, 0.585, 0.55), "force": 0.75}, "sous_barbe": {"barbe": 0, "moustache": 0.031, "teinte": (0.60, 0.565, 0.53), "force": 0.8}},
    },
    # Fanny : la trentaine, sportive, le visage ovale.
    "fanny": {
        "haut": 1.68, "main": 0.86, "tenue": {"couleurs": {"sourcils": "#4a2c1c", "bermuda": "#f0ece2"}, "sans": ["cheveux", "meches"],
            "pieces": {"coupe": {"matiere": "meches", "image": "coupe", "couleur": "#74513a"}, "chapeau": {"matiere": "tissu", "image": "chapeau_couleur", "relief": "chapeau_relief", "couleur": "#efe6cf"}},
            "images": {"coupe": (512, 80), "chapeau_couleur": (512, 80), "chapeau_relief": (256, 72)}},
        "sourcils": (0.62, 0.0016), "cils": 0.45,
        "homme": 0, "age": 33, "muscle": 0.62, "poids": 0.47, "taille": 0.52, "proportions": 0.8,
        "traits": {
            "neck/neck-scale-vert-incr": 0.1, "legs/@lowerleg-muscle-incr": 0.2, "torso/torso-scale-depth-decr": 0.1,
            "neck/neck-scale-horiz-decr": 0.35, "neck/neck-scale-depth-decr": 0.15,
            "head/head-oval": 0.6, "head/head-scale-vert-incr": 0.1, "cheek/@cheek-bones-incr": 0.45, "cheek/@cheek-volume-incr": 0.2, "chin/chin-width-decr": 0.65, "chin/chin-bones-decr": 0.5, "chin/chin-jaw-drop-decr": 0.3, "chin/chin-height-decr": 0.15,
            "nose/nose-scale-vert-decr": 0.15, "nose/nose-scale-horiz-decr": 0.3, "nose/nose-point-up": 0.3, "nose/nose-volume-decr": 0.35, "nose/nose-width2-decr": 0.25, "nose/nose-point-width-decr": 0.3, "nez:mindfront_nose_alar_crease": 0.4,
            "eyes/@eye-scale-incr": 0.6, "eyes/@eye-height2-incr": 0.3, "eyes/@eye-corner2-up": 0.3, "eyebrows/eyebrows-trans-up": 0.35, "eyebrows/eyebrows-trans-backward": 0.35, "eyebrows/eyebrows-angle-up": 0.25,
            "mouth/mouth-scale-horiz-incr": 0.1, "mouth/mouth-upperlip-volume-incr": 0.5, "mouth/mouth-lowerlip-volume-incr": 0.55, "mouth/mouth-cupidsbow-incr": 0.3, "mouth/mouth-angles-up": 0.45, "oreille:mindfront_ear_details": 0.8, "ears/@ear-shape-round": 0.35,
            "asym/asym-nose-2-r": 0.1, "asym/asym-mouth-1-l": 0.15, "asym/asym-brown-1-r": 0.2,
        },
        "peau": {"photo": "young_caucasian_female/young_lightskinned_female_diffuse", "pale": (0.890, 0.730, 0.640), "dore": (0.845, 0.655, 0.545), "marque": 0.35, "yeux": "vert", "levres": (0.76, 0.30, 0.32, 0.65),
                 "rides": 0.03, "mains": 0.05, "cou": 0.03, "taches": 0.5, "vaisseaux": 0, "rouge": 0.55, "barbe": 0, "cheveux": 0, "poils": 0, "detail": 0.7, "crane": {"genre": "femme", "teinte": (0.20, 0.135, 0.095), "force": 0.92}},
    },
    # Jo le Bar : une armoire. Le crâne rasé, une grosse barbe noire, le nez cassé.
    "jo": {
        "haut": 1.81, "epaule": 0.026, "tenue": {"couleurs": {"sourcils": "#17110d", "bermuda": "#2b2d31", "chaussures": "#3b3a3c"}, "sans": ["cheveux", "meches"],
            "pieces": {"barbe": {"matiere": "meches", "image": "meches", "couleur": "#332a25"}}},
        "homme": 1, "age": 44, "muscle": 0.8, "poids": 0.74, "taille": 0.55, "proportions": 0.45,
        "traits": {
            "stomach/stomach-pregnant-incr": 0.2, "stomach/stomach-tone-decr": 0.2, "torso/torso-muscle-pectoral-incr": 0.3, "arms/@upperarm-muscle-incr": 0.35, "arms/@lowerarm-muscle-incr": 0.5, "arms/@lowerarm-scale-horiz-incr": 0.12, "arms/@lowerarm-scale-depth-incr": 0.12,
            "neck/neck-scale-horiz-incr": 0.5, "neck/neck-scale-depth-incr": 0.3, "neck/neck-scale-vert-decr": 0.25, "legs/@lowerleg-muscle-incr": 0.4,
            "head/head-square": 0.6, "head/head-scale-horiz-incr": 0.25, "chin/chin-width-incr": 0.5, "chin/chin-prominent-incr": 0.35, "cheek/@cheek-bones-incr": 0.35, "cheek/@cheek-volume-incr": 0.2,
            "nose/nose-hump-incr": 0.55, "nose/nose-width1-incr": 0.3, "nose/nose-width2-incr": 0.5, "nose/nose-scale-horiz-incr": 0.25, "nose/nose-flaring-incr": 0.25, "nez:mindfront_nose_alar_crease": 0.8,
            "eyebrows/eyebrows-trans-forward": 0.6, "eyebrows/eyebrows-trans-down": 0.35, "eyes/@eye-eyefold-down": 0.35, "eyes/@eye-bag-incr": 0.25,
            "mouth/mouth-scale-horiz-incr": 0.2, "ears/@ear-lobe-incr": 0.3, "ears/@ear-shape-round": 0.3, "oreille:mindfront_ear_details": 0.8,
            "asym/asym-nose-1-r": 0.7, "asym/asym-nose-3-r": 0.4, "asym/asym-brown-1-r": 0.3, "asym/asym-ear-2-l": 0.3,
        },
        "peau": {"photo": "middleage_caucasian_male/middleage_lightskinned_male_diffuse", "pale": (0.800, 0.625, 0.510), "dore": (0.710, 0.515, 0.395), "marque": 0.4, "yeux": "brun",
                 "rides": 0.24, "mains": 0.4, "cou": 0.3, "taches": 0.25, "vaisseaux": 0.15, "rouge": 0.55, "barbe": 0.5, "cheveux": 0, "poils": 1.6, "detail": 0.75,
                 "crane": {"genre": "homme", "teinte": (0.215, 0.165, 0.14), "force": 0.62, "points": 0.45}, "sous_barbe": {"moustache": 0.035, "teinte": (0.115, 0.088, 0.075), "force": 0.9}},
    },
    # Zézette : la soixantaine, ronde, les joues pleines.
    "zezette": {
        "haut": 1.58, "main": 0.92, "tenue": {"couleurs": {"sourcils": "#5a2a1c", "bermuda": "#27405f", "chaussures": "#d9566a"}, "sans": ["cheveux", "meches"], "imprime": "fleurs",
            "pieces": {"coupe": {"matiere": "meches", "image": "coupe", "couleur": "#b3511f"}, "lunettes": {"matiere": "dur", "couleur": "#5db58d"}, "verres": {"matiere": "verre", "couleur": "#e4efe9", "force": 0.16}},
            "images": {"coupe": (512, 80), "bermuda_couleur": (640, 76)}},
        "homme": 0, "age": 62, "muscle": 0.42, "poids": 0.86, "taille": 0.4, "proportions": 0.3,
        "traits": {
            "stomach/stomach-pregnant-incr": 0.3, "stomach/stomach-tone-decr": 0.3, "neck/neck-double-incr": 0.6, "neck/neck-scale-vert-decr": 0.3, "neck/neck-scale-horiz-incr": 0.2,
            "head/head-round": 0.55, "head/head-fat-incr": 0.45, "head/head-age-incr": 0.35, "cheek/@cheek-volume-incr": 0.7, "cheek/@cheek-bones-incr": 0.3, "chin/chin-width-incr": 0.1, "chin/chin-height-decr": 0.2,
            "nose/nose-point-up": 0.3, "nose/nose-volume-incr": 0.3, "nose/nose-point-width-incr": 0.4, "nose/nose-scale-vert-decr": 0.15, "nez:elvs_bulbous_nose_1": 0.35, "nez:mindfront_nose_alar_crease": 0.6,
            "eyes/@eye-bag-incr": 0.5, "eyes/@eye-eyefold-down": 0.3, "eyes/@eye-scale-incr": 0.25, "eyebrows/eyebrows-angle-up": 0.3,
            "mouth/mouth-scale-horiz-incr": 0.25, "mouth/mouth-angles-up": 0.4, "mouth/mouth-laugh-lines-in": 0.4, "mouth/mouth-lowerlip-volume-incr": 0.2, "ears/@ear-lobe-incr": 0.6, "oreille:mindfront_ear_details": 0.8, "ears/@ear-shape-round": 0.35,
            "asym/asym-nose-2-l": 0.2, "asym/asym-mouth-1-r": 0.25, "asym/asym-brown-1-l": 0.3, "asym/asym-cheek-1-l": 0.25,
        },
        "peau": {"photo": "old_caucasian_female/old_lightskinned_female_diffuse", "pale": (0.890, 0.720, 0.635), "dore": (0.855, 0.660, 0.560), "marque": 0.45, "yeux": "bleu", "levres": (0.74, 0.13, 0.17, 0.85),
                 "rides": 0.42, "mains": 0.6, "cou": 0.5, "taches": 0.6, "vaisseaux": 0.5, "rouge": 1.0, "barbe": 0, "cheveux": 0, "poils": 0, "detail": 0.7, "crane": {"genre": "femme", "teinte": (0.26, 0.115, 0.06), "force": 0.92}},
    },
    # Tonton Jo : grand, sec, tanné par le soleil, un long nez et de grandes oreilles.
    "tonton": {
        "haut": 1.85, "epaule": 0.008, "tenue": {"couleurs": {"sourcils": "#6d5f54", "bermuda": "#5b7c9e", "chaussures": "#39496b"}, "sans": ["cheveux", "meches"],
            "pieces": {"coupe": {"matiere": "meches", "image": "meches", "couleur": "#a8a4a1"}, "barbe": {"matiere": "meches", "image": "meches", "couleur": "#a8a4a1"},
                       "chapeau": {"matiere": "tissu", "image": "chapeau_couleur", "relief": "chapeau_relief", "couleur": "#e9c93a"}},
            "images": {"chapeau_couleur": (512, 80), "chapeau_relief": (256, 72)}},
        "homme": 1, "age": 57, "muscle": 0.44, "poids": 0.24, "taille": 0.62, "proportions": 0.4,
        "traits": {
            "stomach/stomach-pregnant-incr": 0.1, "neck/neck-scale-vert-incr": 0.25, "neck/neck-scale-horiz-decr": 0.15, "arms/@lowerarm-muscle-incr": 0.25,
            "head/head-rectangular": 0.4, "head/head-scale-vert-incr": 0.35, "head/head-scale-horiz-decr": 0.2, "head/head-age-incr": 0.3, "cheek/@cheek-volume-decr": 0.45, "cheek/@cheek-bones-incr": 0.5, "chin/chin-jaw-drop-incr": 0.35, "chin/chin-prominent-incr": 0.35,
            "nose/nose-scale-vert-incr": 0.45, "nose/nose-scale-depth-incr": 0.35, "nose/nose-curve-convex": 0.45, "nose/nose-hump-incr": 0.35, "nose/nose-point-down": 0.35, "nez:mindfront_nose_alar_crease": 0.8,
            "eyes/@eye-bag-incr": 0.55, "eyes/@eye-eyefold-down": 0.4, "eyes/@eye-corner2-down": 0.3, "eyebrows/eyebrows-trans-forward": 0.35, "eyebrows/eyebrows-angle-down": 0.2,
            "mouth/mouth-laugh-lines-in": 0.5, "mouth/mouth-upperlip-volume-decr": 0.3, "ears/@ear-scale-incr": 0.6, "ears/@ear-wing-incr": 0.6, "ears/@ear-lobe-incr": 0.4, "oreille:mindfront_ear_details": 0.8,
            "asym/asym-nose-2-r": 0.35, "asym/asym-mouth-1-l": 0.3, "asym/asym-brown-1-r": 0.4, "asym/asym-ear-2-l": 0.4,
        },
        "peau": {"photo": "old_caucasian_male/old_lightskinned_male_diffuse", "pale": (0.830, 0.650, 0.535), "dore": (0.705, 0.490, 0.360), "marque": 0.9, "yeux": "noisette",
                 "rides": 0.60, "mains": 0.8, "cou": 0.75, "taches": 0.9, "vaisseaux": 0.3, "rouge": 0.6, "barbe": 0.55, "cheveux": 0, "poils": 0.8, "detail": 0.75, "crane": {"genre": "homme", "couronne": True, "teinte": (0.40, 0.36, 0.325), "force": 0.8}, "sous_barbe": {"barbe": 0, "moustache": 0.027, "teinte": (0.36, 0.325, 0.295), "force": 0.85}},
    },
    # Nine : la benjamine, fine et vive, la peau brune.
    "nine": {
        "haut": 1.72, "main": 0.85, "tenue": {"couleurs": {"sourcils": "#120c09", "bermuda": "#1d1d22", "chaussures": "#ffffff"}, "sans": ["cheveux", "meches"],
            "pieces": {"coupe": {"matiere": "meches", "image": "coupe", "couleur": "#4d423c"}, "bandeau": {"matiere": "tissu", "image": "bandeau_couleur", "relief": "bandeau_relief", "couleur": "#9a86c0"}, "creoles": {"matiere": "dur", "couleur": "#d8a23a", "rugueux": 0.3}},
            "images": {"coupe": (512, 80), "bandeau_couleur": (512, 80), "bandeau_relief": (256, 72)}},
        "sourcils": (0.65, 0.0016), "cils": 0.45,
        "homme": 0, "age": 23, "muscle": 0.64, "poids": 0.42, "taille": 0.6, "proportions": 0.85, "origine": {"african": 1},
        "traits": {
            "legs/@lowerleg-muscle-incr": 0.2, "neck/neck-scale-vert-incr": 0.15, "neck/neck-scale-horiz-decr": 0.3, "neck/neck-scale-depth-decr": 0.15,
            "head/head-oval": 0.5, "cheek/@cheek-bones-incr": 0.45, "cheek/@cheek-volume-incr": 0.2, "chin/chin-width-decr": 0.6, "chin/chin-bones-decr": 0.5, "chin/chin-jaw-drop-decr": 0.3, "chin/chin-height-decr": 0.1,
            "nose/nose-scale-horiz-decr": 0.4, "nose/nose-volume-decr": 0.25, "nose/nose-point-width-decr": 0.25, "nose/nose-point-up": 0.15, "nez:mindfront_nose_alar_crease": 0.5,
            "eyes/@eye-scale-incr": 0.6, "eyes/@eye-height2-incr": 0.25, "eyes/@eye-corner2-up": 0.35, "eyebrows/eyebrows-trans-up": 0.35, "eyebrows/eyebrows-trans-backward": 0.4, "eyebrows/eyebrows-angle-up": 0.25,
            "mouth/mouth-angles-up": 0.4, "mouth/mouth-scale-horiz-incr": 0.05, "mouth/mouth-upperlip-volume-incr": 0.15, "mouth/mouth-lowerlip-volume-incr": 0.2, "mouth/mouth-cupidsbow-incr": 0.25, "oreille:mindfront_ear_details": 0.8, "ears/@ear-shape-round": 0.35, "ears/@ear-scale-decr": 0.2,
            "asym/asym-nose-2-l": 0.1, "asym/asym-mouth-1-r": 0.15, "asym/asym-brown-1-l": 0.2,
        },
        "peau": {"photo": "young_african_female/young_darkskinned_female_diffuse", "pale": (0.575, 0.400, 0.300), "dore": (0.530, 0.360, 0.268), "marque": 0.3, "yeux": "brun", "levres": (0.60, 0.24, 0.25, 0.65),
                 "rides": 0.0, "mains": 0.03, "cou": 0.0, "taches": 0, "vaisseaux": 0, "rouge": 0.35, "barbe": 0, "cheveux": 0, "poils": 0, "detail": 0.6, "crane": {"genre": "femme", "teinte": (0.075, 0.058, 0.050), "force": 0.94}},
    },
}
LANCEUR = GENS[os.environ.get("LANCEUR_FORME", "base")]


def oreille(c, force=0.5):
    """Les points de l'oreille `c` (l ou r) : ceux que le réglage « oreille plus haute » déplace vraiment. `force` : 0,99 pour l'oreille
    seule, sans la joue autour."""
    d = np.linalg.norm(reglage(f"ears/{c}-ear-trans-up"), axis=1)
    return d > force * d.max()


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


def brut(p, plus=None):
    """Tous les points, repères compris, en mètres, les pieds au sol : la personne telle quelle, à sa taille."""
    v = corps.body({**p, "traits": {}})
    for name, k in {**p["traits"], **(plus or {})}.items():
        for side in ("l-", "r-") if "/@" in name else ("",):
            v = v + k * reglage(name.replace("@", side))
    v = corps.metres(v)
    v[:, 2] -= v[:BODY, 2].min()
    return arrondir(v)


def points(p=LANCEUR, plus=None):
    """Les points de la personne sur les os du corps de base, ce que tous les autres fichiers emploient."""
    v = brut(p, plus)
    return v if p is GENS["base"] else ramener(v, p)


BRAS = ("upperarm_", "lowerarm_", "hand_", "thumb_", "index_", "middle_", "ring_", "pinky_")


def ramener(v, p):
    """Le corps `v` d'une personne, posé sur les os du corps de base : mêmes bras, mêmes jambes, même dos, donc mêmes gestes, mêmes
    plis d'habits et même prise de la boule. Ce qui reste à elle : la largeur de ses épaules (`epaule` : un peu plus, en mètres), son
    cou, sa tête, ses yeux. Ses mains et ses pieds sont ceux de la base, les mains plus ou moins fines (`main`)."""
    b = brut(GENS["base"])
    names, bones, w = corps.rig()
    s = b[:BODY, 2].max() / v[:BODY, 2].max()
    J0, J1 = corps.joints(b), corps.joints(v)
    milieu = lambda J: (J["upperarm_l"][0] + J["upperarm_r"][0]) / 2
    plus_ = np.array([p.get("epaule", 0), 0, 0])
    e = plus_ + [(J1["upperarm_l"][0] - J1["upperarm_r"][0])[0] / 2 * s - (J0["upperarm_l"][0] - J0["upperarm_r"][0])[0] / 2, 0, 0]
    cote = lambda n: 1 if n.endswith("_l") else -1
    bouge = lambda n, k: cote(n) * e if n.startswith(BRAS) or n.startswith("clavicle") and k else 0
    # Le tronc garde sa tenue : il glisse seulement, du bassin aux épaules. Le cou et la tête suivent les épaules.
    bas, haut = J0["pelvis"][0] - s * J1["pelvis"][0], milieu(J0) - s * milieu(J1)
    z0, z1 = s * J1["pelvis"][0][2], s * milieu(J1)[2]
    tronc = lambda q: s * q + bas + np.clip((s * q[:, 2] - z0) / (z1 - z0), 0, 1)[:, None] * (haut - bas)
    out = np.zeros_like(v)
    for i, n in enumerate(names):
        q, (h1, t1), (h0, t0), large = v, J1[n], (J0[n][0] + bouge(n, 0), J0[n][1] + bouge(n, 1)), s
        if n.startswith("clavicle"):
            k = np.clip((q - h1) @ (t1 - h1) / ((t1 - h1) @ (t1 - h1)), 0, 1)
            x = tronc(q) + k[:, None] * cote(n) * plus_
        elif not n.startswith(BRAS + ("thigh", "calf", "foot", "ball")):
            x = tronc(q)
        else:
            if n.startswith(BRAS[2:] + ("foot", "ball")):  # ceux de la base
                q, (h1, t1) = b, J0[n]
                large = p.get("main", 1) if n.startswith(BRAS) else 1
            d1, d0 = (t1 - h1), (t0 - h0)
            l1, l0 = np.linalg.norm(d1), np.linalg.norm(d0)
            d1, d0 = d1 / l1, d0 / l0
            r = q - h1
            long = r @ d1
            r = (r - long[:, None] * d1) * large
            # Le plus petit tour qui mène l'ancien os sur le nouveau
            c, a = d1 @ d0, np.cross(d1, d0)
            r = r * c + np.cross(a, r) + np.outer(r @ a, a) / (1 + c)
            x = h0 + (long * l0 / l1)[:, None] * d0 + r
        out += w[:, i:i + 1] * x
    # Les repères des articulations tombent pile sur ceux de la base, sauf ceux du cou et de la tête
    for n in names:
        for k in (0, 1):
            c = bones[n][k]
            out[c] = tronc(v[c]) if n in ("neck_01", "head") else b[c] + bouge(n, k)
    return out

if __name__ == "__main__":
    v = brut(LANCEUR)
    j = corps.joints(v)
    b = v[:BODY]
    print("taille %.3f m" % b[:, 2].max())
    for n in ("pelvis", "spine_03", "neck_01", "head", "upperarm_r", "lowerarm_r", "hand_r", "middle_03_r", "thigh_r", "calf_r", "foot_r", "ball_r"):
        print("%-12s" % n, np.round(j[n][0], 3), np.round(j[n][1], 3))
    print("bras %.3f, avant-bras %.3f" % (np.linalg.norm(j["upperarm_r"][0] - j["lowerarm_r"][0]), np.linalg.norm(j["lowerarm_r"][0] - j["hand_r"][0])))


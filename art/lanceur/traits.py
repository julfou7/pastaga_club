"""Les traits que chacun règle dans « Mon joueur » : de combien bouge chaque point du visage de base pour un nez plus long, un œil plus
rond, une mâchoire plus large. Un seul petit fichier pour tout le monde, lu par lib/traits.js.
PERSONNAGES=<sources> LANCEUR_SANS_PACKS=1 python3 traits.py ../../public/lanceur
Les formes viennent de MakeHuman (CC0), comme le corps. `@` : des deux côtés. Un trait est un mélange de ces formes."""
import gzip, os, sys
import numpy as np
from scipy.spatial import cKDTree
import perso
import corps
from alleger import Paquet
from joueurs import Lu
from peau import maillage
from squelette import Squelette

# Les choix rapides et les bouts des curseurs (lib/perso.mjs). Pour un curseur, `moins` et `plus` sont ses deux bouts.
TRAITS = {
    # la forme du visage, en plus de celles de lib/cup-shape.js
    "rectangle": {"head/head-rectangular": 0.75, "chin/chin-width-incr": 0.25, "head/head-scale-vert-incr": 0.12},
    "losange": {"head/head-diamond": 0.35, "cheek/@cheek-bones-incr": 0.9, "chin/chin-width-decr": 0.8, "forehead/forehead-temple-decr": 0.4},
    # la mâchoire, le menton, les joues
    "machoire_moins": {"chin/chin-bones-decr": 0.9, "head/head-triangular": -0.15, "chin/chin-width-decr": 0.35},
    "machoire_plus": {"chin/chin-bones-incr": 0.5, "head/head-square": 0.55},
    "menton_fin": {"chin/chin-width-decr": 1.0, "chin/chin-triangle": 0.35},
    "menton_large": {"chin/chin-width-incr": 0.7},
    "menton_fendu": {"chin/chin-cleft-incr": 1.0, "chin/chin-width-incr": 0.3},
    "menton_galoche": {"chin/chin-prognathism-incr": 0.9, "chin/chin-prominent-incr": 0.65},
    "menton_moins": {"chin/chin-height-decr": 0.7},
    "menton_plus": {"chin/chin-height-incr": 0.4},
    "bajoues": {"neck/neck-double-incr": 1.0, "head/head-fat-incr": 0.35, "chin/chin-jaw-drop-incr": 0.4},
    "pommettes_moins": {"cheek/@cheek-bones-decr": 0.8, "cheek/@cheek-volume-decr": 0.75},
    "pommettes_plus": {"cheek/@cheek-bones-incr": 0.8, "cheek/@cheek-volume-incr": 0.35, "cheek/@cheek-trans-up": 0.3},
    # le nez
    "nez_retrousse": {"nose/nose-point-up": 0.9, "nose/nose-base-up": 0.5, "nose/nose-curve-concave": 0.35},
    "nez_aquilin": {"nose/nose-curve-convex": 0.55, "nose/nose-point-down": 0.16, "nose/nose-greek-incr": 0.4},
    "nez_busque": {"nose/nose-hump-incr": 1.0, "nose/nose-curve-convex": 0.6, "nose/nose-scale-depth-incr": 0.2},
    "nez_trompette": {"nose/nose-point-up": 1.0, "nose/nose-base-up": 0.6, "nose/nose-point-width-incr": 0.8, "nose/nose-nostrils-angle-up": 0.7, "nose/nose-flaring-incr": 0.35, "nose/nose-curve-concave": 0.7},
    "nez_epate": {"nose/nose-width3-incr": 0.9, "nose/nose-width2-incr": 0.6, "nose/nose-flaring-incr": 0.5, "nose/nose-scale-depth-decr": 0.25},
    "nezlong_moins": {"nose/nose-scale-vert-decr": 0.55, "nose/nose-scale-depth-decr": 0.3},
    "nezlong_plus": {"nose/nose-scale-vert-incr": 0.55, "nose/nose-scale-depth-incr": 0.6},
    "nezlarge_moins": {"nose/nose-scale-horiz-decr": 0.7, "nose/nose-width3-decr": 0.4},
    "nezlarge_plus": {"nose/nose-scale-horiz-incr": 0.8, "nose/nose-width3-incr": 0.5, "nose/nose-width2-incr": 0.3},
    "nezpointe_moins": {"nose/nose-point-down": 0.3, "nose/nose-base-down": 0.5},
    "nezpointe_plus": {"nose/nose-point-up": 0.8, "nose/nose-base-up": 0.5},
    # les oreilles
    "oreilles_petites": {"ears/@ear-scale-decr": 0.65},
    "oreilles_grandes": {"ears/@ear-scale-incr": 0.6, "ears/@ear-lobe-incr": 0.3},
    "oreilles_decollees": {"ears/@ear-wing-incr": 1.0, "ears/@ear-scale-incr": 0.2},
    "oreille_moins": {"ears/@ear-scale-decr": 0.7},
    "oreille_plus": {"ears/@ear-scale-incr": 0.7},
    "ecart_moins": {"ears/@ear-wing-decr": 0.7},
    "ecart_plus": {"ears/@ear-wing-incr": 1.0},
    "lobe_moins": {"ears/@ear-lobe-decr": 1.0},
    "lobe_plus": {"ears/@ear-lobe-incr": 1.0},
    # la bouche
    "bouche_fine": {"mouth/mouth-upperlip-volume-decr": 0.9, "mouth/mouth-lowerlip-volume-decr": 0.9, "mouth/mouth-upperlip-height-decr": 0.35, "mouth/mouth-lowerlip-height-decr": 0.3},
    "bouche_pleine": {"mouth/mouth-upperlip-volume-incr": 0.9, "mouth/mouth-lowerlip-volume-incr": 0.75, "mouth/mouth-upperlip-height-incr": 0.5, "mouth/mouth-cupidsbow-incr": 0.3},
    "bouche_large": {"mouth/mouth-scale-horiz-incr": 0.9},
    "bouche_coin": {"asym/asym-mouth-1-l": 1.0, "asym/asym-mouth-2-l": 0.6},
    "bouchelarge_moins": {"mouth/mouth-scale-horiz-decr": 0.8},
    "bouchelarge_plus": {"mouth/mouth-scale-horiz-incr": 0.9},
    "levres_moins": {"mouth/mouth-upperlip-volume-decr": 0.9, "mouth/mouth-lowerlip-volume-decr": 0.9},
    "levres_plus": {"mouth/mouth-upperlip-volume-incr": 0.8, "mouth/mouth-lowerlip-volume-incr": 0.7, "mouth/mouth-upperlip-height-incr": 0.3},
    # les yeux
    "yeux_ronds": {"eyes/@eye-height2-incr": 1.0, "eyes/@eye-height1-incr": 0.5, "eyes/@eye-height3-incr": 0.5, "eyes/@eye-scale-incr": 0.4},
    "yeux_tombants": {"eyes/@eye-corner2-down": 1.0, "eyes/@eye-eyefold-angle-down": 0.8, "eyes/@eye-eyefold-down": 0.4},
    "yeux_plisses": {"eyes/@eye-height1-decr": 0.8, "eyes/@eye-height2-decr": 1.0, "eyes/@eye-height3-decr": 0.8, "eyes/@eye-eyefold-down": 0.7},
    "yeux_brides": {"eyes/@eye-epicanthus-in": 1.0, "eyes/@eye-corner2-up": 0.8, "eyes/@eye-height2-decr": 0.55, "eyes/@eye-eyefold-convex": 0.8, "eyes/@eye-push1-out": 0.4},
    "yeux_enfonces": {"eyes/@eye-push1-in": 0.8, "eyes/@eye-push2-in": 0.7, "eyebrows/eyebrows-trans-forward": 0.3, "eyes/@eye-eyefold-concave": 0.4},
    "oeil_moins": {"eyes/@eye-scale-decr": 0.7},
    "oeil_plus": {"eyes/@eye-scale-incr": 1.0},
    "oeilecart_moins": {"eyes/@eye-trans-in": 0.6},
    "oeilecart_plus": {"eyes/@eye-trans-out": 0.55},
    "oeilpente_moins": {"eyes/@eye-corner2-down": 1.0, "eyes/@eye-corner1-up": 0.6},
    "oeilpente_plus": {"eyes/@eye-corner2-up": 1.0, "eyes/@eye-corner1-down": 0.6},
    # les sourcils
    # l'air qu'il a, quand il n'est pas simplement souriant (lib/people.mjs)
    "malin": {"asym/asym-mouth-1-l": 1.0, "asym/asym-mouth-2-l": 0.8, "asym/asym-brown-1-l": 1.0},
    "doute": {"asym/asym-brown-1-r": 1.6, "asym/asym-brown-2-r": 0.8, "mouth/mouth-angles-down": 0.7, "mouth/mouth-lowerlip-middle-up": 0.4},
    "ronchon": {"mouth/mouth-angles-down": 1.0, "mouth/mouth-lowerlip-ext-down": 0.4, "eyebrows/eyebrows-angle-down": 0.25},
    "sourcils_arques": {"eyebrows/eyebrows-angle-up": 0.35, "eyebrows/eyebrows-trans-up": 0.3},
    "sourcil_moins": {"eyebrows/eyebrows-trans-down": 0.35},
    "sourcil_plus": {"eyebrows/eyebrows-trans-up": 0.6},
}
# Ce qui ne change que les sourcils : leur épaisseur autour de leur milieu, et les bouts qui se rejoignent au-dessus du nez.
def sourcils_seuls(q):
    gros, joint = np.zeros_like(q), np.zeros_like(q)
    for s in (1, -1):
        k = np.flatnonzero(q[:, 0] * s > 0)
        x, y = np.abs(q[k, 0]), q[k, 1]
        ligne = np.poly1d(np.polyfit(x, y, 3))
        gros[k, 1] = y - ligne(x)
        joint[k, 0] = -s * (x.min() + 0.0005) * np.clip(1 - (x - x.min()) / 0.022, 0, 1)
    return {"sourcils_epaisseur": gros, "sourcils_joints": joint}


SEUIL = 8e-5  # en dessous, on ne voit rien

jeu = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)  # du monde de Blender à celui du jeu


def forme(recette):
    out = np.zeros((corps.COUNT, 3), np.float32)
    for nom, k in recette.items():
        for c in ("l-", "r-") if "@" in nom else ("",):
            out += k * perso.reglage(nom.replace("@", c))
    return jeu(corps.metres(out))


def main(dossier):
    P = Lu(dossier + "/corps.bin")
    V, uv = P.reels("peau.points"), P.reels("peau.uv")
    # D'où vient chaque point de la peau du jeu : sa place dans l'image et sur le corps le disent.
    m = maillage(Squelette(perso.points(perso.GENS["base"])))
    B = jeu(perso.points(perso.GENS["base"]))
    _, k = cKDTree(np.c_[m["uv"], B[m["src"]]]).query(np.c_[uv, V])
    src = m["src"][k]
    tete = V[:, 1] > 1.36
    ecart = np.linalg.norm(V - B[src], axis=1)[tete]
    print("tête : %d points, à %.1f mm au plus, %.1f mm en moyenne" % (len(ecart), 1000 * ecart.max(), 1000 * ecart.mean()))
    pres = cKDTree(V[tete])
    autour = {}
    for piece in ("ombre_yeux", "cils", "sourcils"):
        q = P.reels(piece + ".points")
        d, i = pres.query(q, 6)
        w = 1 / (d + 1e-3) ** 2
        autour[piece] = (np.flatnonzero(tete)[i], w / w.sum(1, keepdims=True))
    Y = P.reels("yeux.points")
    out, total = Paquet(), 0
    for nom, recette in TRAITS.items():
        d = forme(recette)
        peau = d[src] * tete[:, None]
        pieces = {"peau": peau, **{p: (peau[i] * w[..., None]).sum(1) for p, (i, w) in autour.items()}}
        # L'œil est une boule : il avance, recule et grossit d'un bloc.
        oeil = np.zeros_like(Y)
        for s, a, b in ((1, 14598, 14670), (-1, 14670, 14742)):
            ici = Y[:, 0] * s > 0
            c0, c1 = B[a:b].mean(0), (B + d)[a:b].mean(0)
            r = np.linalg.norm((B + d)[a:b] - c1, axis=1).mean() / np.linalg.norm(B[a:b] - c0, axis=1).mean()
            oeil[ici] = c1 + (Y[ici] - c0) * r - Y[ici]
        pieces["yeux"] = oeil
        for piece, e in pieces.items():
            qui = np.flatnonzero(np.abs(e).max(1) > SEUIL)
            if not len(qui):
                continue
            pas = float("%.4g" % (np.abs(e).max() / 127 + 1e-9))
            out.entiers(f"{piece}.{nom}.qui", qui, "u2", ordre=2)
            out.entiers(f"{piece}.{nom}.p", np.clip(np.round(e[qui] / pas), -127, 127), "i1", pas=[pas] * 3)
        print("%-18s %5d points, %4.1f mm" % (nom, (np.abs(peau).max(1) > SEUIL).sum(), 1000 * np.linalg.norm(peau, axis=1).max()))
    for nom, e in sourcils_seuls(P.reels("sourcils.points")).items():
        pas = float("%.4g" % (np.abs(e).max() / 127))
        out.entiers(f"sourcils.{nom}.qui", np.arange(len(e)), "u2", ordre=2)
        out.entiers(f"sourcils.{nom}.p", np.round(e / pas), "i1", pas=[pas] * 3)
    chemin = dossier + "/traits.bin"
    out.ecrire(chemin)
    brut = open(chemin, "rb").read()
    open(chemin, "wb").write(gzip.compress(brut, 9, mtime=0))
    print("%.0f Ko" % (os.path.getsize(chemin) / 1024))


if __name__ == "__main__":
    main(sys.argv[1])

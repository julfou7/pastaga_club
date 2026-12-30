"""Les pas et les gestes des joueurs au bord du terrain : python mouvements.py > ../../lib/walks.mjs

Les prises ont été générées avec Kimodo, de NVIDIA (modèle Kimodo-SOMA-RP-v1.2), sur l'ordinateur de Julian : un texte et un chemin
imposé donnent un mouvement entier. Sa licence, la NVIDIA Open Model License, permet un usage commercial et ne réclame rien sur ce qu'il
produit. prises.npz garde les points et les tours utiles, à 30 images par seconde, y en haut, x à gauche de celui qui regarde vers z.

Un trajet va de l'arrêt à l'arrêt : la personne regarde le terrain, se tourne, marche, s'arrête et se retourne vers lui. Les gestes
bouclent. Les doigts ne bougent pas dans les prises : le jeu s'en charge."""
import base64
import json
import os
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as Tour

FPS = 30
# Ce que le jeu utilise. `dos` : on marche les mains dans le dos. `ramasse` : on se penche pour ramasser quelque chose, sur place.
TRAJETS = [("marche", "trajet-g-" + k) for k in ("12_00", "12_01", "18_00", "18_02", "25_00", "25_02", "35_00", "35_01", "45_02")]
TRAJETS += [("dos", "flaneur-g-35_00"), ("dos", "flaneur-g-35_01"), ("ramasse", "ramasse-penche_01")]
GESTES = [("hang", "attente-calme_00"), ("hang", "attente-calme_01"), ("hang", "attente-calme_02"), ("hips", "attente-hanches_02"), ("fold", "attente-bras-croises_01"), ("talk", "discussion_01")]
COTES = {"l": "Left", "r": "Right"}
Y = lambda a: Tour.from_rotvec(np.outer(a, [0, 1, 0])).as_matrix()
PRISES = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "prises.npz"))


def lis(nom):
    """Points et tours de chaque os."""
    p, q = PRISES[nom + ".p"].astype(float), PRISES[nom + ".q"].astype(float)
    R = Tour.from_quat(q.reshape(-1, 4)).as_matrix().reshape(len(q), -1, 3, 3)
    return {str(n): p[:, i] for i, n in enumerate(PRISES["points"])}, {str(n): R[:, i] for i, n in enumerate(PRISES["tours"])}


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def moyenne(R):
    return Tour.from_matrix(R).mean().as_matrix()


def corps(nom):
    """Ce qu'on garde d'une prise. Tout se mesure en longueurs de jambe : la marche va alors à quelqu'un de plus petit. Le corps, les bras
    et les genoux sont vus par celui qui marche (y en haut, z devant, x à sa gauche), les pieds et le chemin depuis le sol."""
    p, R = lis(nom)
    jambe = np.mean([np.linalg.norm(p[c + "Leg"] - p[c + "Shin"], axis=1) + np.linalg.norm(p[c + "Shin"] - p[c + "Foot"], axis=1) for c in COTES.values()])
    p = {k: v / jambe for k, v in p.items()}
    d = R["Hips"][:, :, 2]
    face = gaussian_filter1d(np.unwrap(np.arctan2(d[:, 0], d[:, 2])), 3)
    vers = Y(-face)
    m = {"face": face, "x": p["Hips"][:, 0], "z": p["Hips"][:, 2]}
    droit = np.median(np.abs(np.gradient(face))) * 3 + 0.01 > np.abs(np.gradient(face))
    for k, os in (("bassin", "Hips"), ("torse", "Chest"), ("tete", "Head")):
        q = vers @ R[os]
        # Chacun a sa façon de se tenir : on n'en garde que les mouvements, la nôtre est dans le jeu.
        m[k] = np.einsum("nab,cb->nac", q, moyenne(q[droit]))
    cheville = min(np.percentile(p[c + "Foot"][:, 1], 5) for c in COTES.values())
    m["haut"] = (p["LeftLeg"][:, 1] + p["RightLeg"][:, 1]) / 2 - cheville
    vitesse = np.hypot(np.gradient(m["x"]), np.gradient(m["z"])) * FPS
    pose = vitesse < 0.15
    for s, c in COTES.items():
        orteils, pied = p[c + "ToeBase"], p[c + "Foot"]
        sol = np.percentile(orteils[:, 1], 15)
        pente = lambda k: -np.arcsin(np.clip(R[c + k][:, 1, 2], -1, 1))
        m["pied_x_" + s], m["pied_y_" + s], m["pied_z_" + s] = orteils[:, 0], orteils[:, 1] - sol, orteils[:, 2]
        a_plat = pose if pose.sum() > 10 else vitesse < np.percentile(vitesse, 10)
        m["pente_" + s] = pente("Foot") - np.median(pente("Foot")[a_plat])
        m["bout_" + s] = pente("ToeBase") - np.median(pente("ToeBase")[a_plat])
        # Pointe en bas, l'avant du pied n'a plus de direction au sol : on prend celle de son axe de côté.
        cote = R[c + "Foot"][:, :, 0]
        m["cap_" + s] = np.unwrap(np.arctan2(-cote[:, 2], cote[:, 0]))
        m["cap_" + s] += 2 * np.pi * np.round((face - m["cap_" + s]).mean() / (2 * np.pi))
        vu = lambda v: np.einsum("nab,nb->na", vers, v)
        axe = unit(pied - p[c + "Leg"])
        genou = p[c + "Shin"] - p[c + "Leg"]
        m["genou_" + s] = vu(unit(genou - (genou * axe).sum(1, keepdims=True) * axe))
        m["bras_" + s] = vu(unit(p[c + "ForeArm"] - p[c + "Arm"]))
        m["avant_" + s] = vu(unit(p[c + "Hand"] - p[c + "ForeArm"]))
        # La main : où vont les doigts, et de quel côté est l'index.
        m["doigts_" + s] = vu(R[c + "Hand"][:, :, 0] * (1 if s == "l" else -1))
        m["index_" + s] = vu(R[c + "Hand"][:, :, 2])
    return m


ANGLES = ("face", "cap_l", "cap_r")
CHEMIN = [("x", "z"), ("pied_x_l", "pied_z_l"), ("pied_x_r", "pied_z_r")]


def tourne(m, a):
    m = dict(m)
    for x, z in CHEMIN:
        m[x], m[z] = m[x] * np.cos(a) + m[z] * np.sin(a), -m[x] * np.sin(a) + m[z] * np.cos(a)
    for k in ANGLES:
        m[k] = m[k] + a
    return m


def miroir(m):
    out, S = {}, np.diag([-1.0, 1, 1])
    for k, v in m.items():
        k2 = k[:-1] + {"l": "r", "r": "l"}[k[-1]] if k[-2:] in ("_l", "_r") else k
        out[k2] = S @ v @ S if v.ndim == 3 else v * [-1, 1, 1] if v.ndim == 2 else -v if k in ANGLES or k == "x" or k.startswith("pied_x") else v
    return out


def pose_les_pieds(m):
    """Un pied posé ne bouge plus du tout : ni sa place, ni sa hauteur. Rend aussi quand chaque pied est en l'air."""
    vols = {}
    for s in "lr":
        p = np.stack([m[f"pied_{k}_{s}"] for k in "xyz"], 1)
        v = np.hypot(np.gradient(p[:, 0]), np.gradient(p[:, 2])) * FPS
        au_sol = (v < 0.42) & (p[:, 1] < 0.045)
        for vaut in (True, False):  # ni pose ni vol de moins de quatre images
            i = 0
            while i < len(au_sol):
                j = i
                while j < len(au_sol) and au_sol[j] == au_sol[i]:
                    j += 1
                if au_sol[i] == vaut and j - i < 4 and i > 0 and j < len(au_sol):
                    au_sol[i:j] = not vaut
                i = j
        # Un pied qui ne quitte presque pas sa place ne s'est pas levé.
        i = 0
        while i < len(au_sol):
            j = i
            while j < len(au_sol) and au_sol[j] == au_sol[i]:
                j += 1
            if not au_sol[i] and (j >= len(au_sol) - 3 or i < 3 or np.hypot(*(p[min(j, len(p) - 1), [0, 2]] - p[i, [0, 2]])) < 0.06):
                au_sol[i:j] = True
            i = j
        au_sol[:3] = au_sol[-3:] = True
        t, d, vol, i = [], [], [], 0
        while i < len(au_sol):
            j = i
            while j < len(au_sol) and au_sol[j] == au_sol[i]:
                j += 1
            if au_sol[i]:
                t += list(range(i, j))
                d += list(np.median(p[i:j], axis=0) * [1, 0, 1] - p[i:j])
            else:
                vol.append([i, j])
            i = j
        d, n = np.array(d), np.arange(len(p))
        q = p + np.stack([np.interp(n, t, d[:, k]) for k in range(3)], 1)
        q[:, 1] = np.maximum(q[:, 1], 0)
        for k, axe in enumerate("xyz"):
            m[f"pied_{axe}_{s}"] = q[:, k]
        vols[s] = vol
    return m, vols


def trajet(style, nom):
    m = corps(nom)
    if style != "ramasse":
        m = tourne(m, -np.arctan2(m["x"][-1] - m["x"][0], m["z"][-1] - m["z"][0]))
        if m["face"][0] < 0:
            m = miroir(m)
    # Ce qui traîne avant de se mettre en route et une fois arrivé ne sert à rien.
    bouge = np.hypot(np.gradient(m["x"]), np.gradient(m["z"])) * FPS + 0.6 * np.abs(np.gradient(m["haut"])) * FPS
    for s in "lr":
        bouge = np.maximum(bouge, np.hypot(np.gradient(m["pied_x_" + s]), np.gradient(m["pied_z_" + s])) * FPS)
    vif = np.flatnonzero(gaussian_filter1d(bouge, 2) > 0.12)
    a, b = max(0, vif[0] - 5), min(len(bouge), vif[-1] + 10)
    m = {k: v[a:b] for k, v in m.items()}
    m, vols = pose_les_pieds(m)
    x0, z0 = m["x"][0], m["z"][0]
    for x, z in CHEMIN:
        m[x], m[z] = m[x] - x0, m[z] - z0
    v = np.hypot(np.gradient(m["x"]), np.gradient(m["z"])) * FPS
    print(f"{nom} : {m['z'][-1]:.2f} jambes, {len(v) / FPS:.1f} s, face {np.degrees(m['face'][0]):.0f}° puis {np.degrees(m['face'][-1]):.0f}°, pointe {v.max():.2f}, vols {vols}", file=sys.stderr)
    vec = lambda R: Tour.from_matrix(R).as_rotvec()
    cols = [m["z"], m["x"], m["face"], m["haut"], *vec(m["bassin"]).T, *vec(m["torse"]).T, *vec(m["tete"]).T]
    for s in "lr":
        cols += [m[f"pied_{k}_{s}"] for k in ("x", "y", "z")] + [m["pente_" + s], m["cap_" + s], m["bout_" + s]]
        for k in ("genou_", "bras_", "avant_", "doigts_", "index_"):
            cols += list(m[k + s].T)
    t = np.array(cols).T
    lisse = gaussian_filter1d(t, 0.8, axis=0)
    pieds = [13 + k + 21 * s for s in (0, 1) for k in (0, 1, 2)]  # déjà posés
    lisse[:, pieds] = t[:, pieds]
    # Une image sur deux : le jeu calcule celles du milieu.
    if len(lisse) % 2 == 0:
        lisse = lisse[:-1]
    return lisse[::2], vols


def geste(style, nom):
    """Comment le corps et les bras bougent quand on attend, à 10 images par seconde. La fin rejoint le début."""
    p, R = lis(nom)
    m = corps(nom)
    jambe = np.linalg.norm(p["LeftLeg"][0] - p["LeftShin"][0]) + np.linalg.norm(p["LeftShin"][0] - p["LeftFoot"][0])
    ecart = lambda q: np.einsum("nab,cb->nac", q, moyenne(q))
    vers = Y(-m["face"])
    f = np.median(m["face"])
    x, z = m["x"], m["z"]
    H, T, C = (ecart(np.einsum("ab,nbc->nac", Y(np.array([-f]))[0], R[k])) for k in ("Hips", "Chest", "Head"))
    suit = lambda q, r: Tour.from_matrix(np.einsum("nba,nbc->nac", q, r)).as_rotvec()
    c = [np.stack([x * np.cos(f) - z * np.sin(f), p["Hips"][:, 1] / jambe, x * np.sin(f) + z * np.cos(f)], 1), Tour.from_matrix(H).as_rotvec(), suit(H, T), suit(T, C)]
    # Les bras, vus par le torse.
    for s in "lr":
        for k in ("bras_", "avant_", "doigts_", "index_"):
            c.append(np.einsum("nba,nb->na", T, np.einsum("nba,nb->na", vers, m[k + s]) @ Y(np.array([-f]))[0].T))
    c = gaussian_filter1d(np.concatenate(c, 1), 2 if style == "talk" else 3, axis=0)
    n, large = len(c), 40
    u = np.linspace(0, 1, large)[:, None]
    u = u * u * (3 - 2 * u)
    c = np.concatenate([c[large:-large], c[-large:] * (1 - u) + c[:large] * u])
    c[:, :3] -= c[:, :3].mean(0)
    print(style, nom, f"{len(c) / FPS:.1f} s", np.abs(c[:, :12]).max(0).round(2), file=sys.stderr)
    return c[::3]


def ecrit(t):
    pas = np.abs(t).max(0) / 32000
    return json.dumps([float("%.4g" % x) for x in pas]), base64.b64encode(np.round(t / pas).astype("<i2").tobytes()).decode()


if __name__ == "__main__":
    pas = [(style, *trajet(style, nom)) for style, nom in TRAJETS]
    gestes = [(style, geste(style, nom)) for style, nom in GESTES]
    a, b = ecrit(np.concatenate([t for _, t, _ in pas])), ecrit(np.concatenate([t for _, t in gestes]))
    print("""// Made by art/bord/mouvements.py: do not edit. How people set off, stroll and stop, and how they stand and wait. Motion made with NVIDIA
// Kimodo, free to use. See `channels` in lib/gait.mjs for the columns.
// Trips: `long` and `air` (when each foot is off the ground) in pictures, %d a second. One out of two is kept.
export const fps = %d;
export const trips = %s;
export const steps = %s;
export const data = "%s";
// What they do while standing, ten pictures a second. It ends as it starts.
export const ways = %s;
export const small = %s;
export const still = "%s";""" % (FPS, FPS, json.dumps([dict(style=n, long=2 * len(t) - 1, air=v) for n, t, v in pas]), *a, json.dumps([dict(does=n, long=len(t)) for n, t in gestes]), *b))

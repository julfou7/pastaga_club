"""Les pas et les attentes des joueurs au bord du terrain, enregistrés sur des humains : python marche.py dossier > ../../lib/walks.mjs

Les prises viennent de la base de capture de mouvement de Carnegie Mellon (mocap.cs.cmu.edu), libre d'usage, y compris commercial,
convertie en BVH par Bruce Hahne (cgspeed), sans autre restriction. Télécharger puis ouvrir dans `dossier` les fichiers .zip de PRISES :
https://github.com/Shriinivas/cmubvh, par exemple Sequence-015-019/15/Data/15_09.zip.

Un trajet va de l'arrêt à l'arrêt. Son départ et son arrivée sont de vrais départs et de vraies arrivées, demi-tour compris : la personne
attendait de profil, se tourne, flâne, s'arrête et se retourne. Les deux morceaux viennent de la même personne et se joignent en pleine
marche, à l'endroit où les deux poses se ressemblent le plus."""
import base64
import json
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as Tour, Slerp

DOSSIER = sys.argv[1]
FPS = 30
# Par personne : les départs (prise, image où elle se met en marche) et les arrivées (prise, image où elle est arrêtée), à 30 images par
# seconde, et les longueurs voulues, en jambes.
PRISES = {
    "normal": dict(longueurs=[1.35, 1.75, 2.25, 2.85, 3.6, 4.5], departs=[("15_01", 1011), ("15_03", 1863), ("15_09", 121), ("15_09", 1038)],
                   arrivees=[("15_01", 1003), ("15_03", 1156), ("15_03", 1363), ("15_03", 1582), ("15_03", 1801), ("15_03", 2091), ("15_03", 3065), ("15_09", 112), ("15_09", 1029), ("15_14", 724)]),
    "lent": dict(longueurs=[1.35, 1.8, 2.4, 3.1], departs=[("41_02", 407), ("41_03", 35), ("41_06", 839), ("41_06", 1679)],
                 arrivees=[("41_03", 124), ("41_03", 833), ("41_03", 929), ("41_04", 1240), ("41_05", 742), ("41_05", 1341), ("41_06", 373), ("41_06", 832), ("41_06", 1092), ("41_06", 1597), ("41_08", 497)]),
}
# Ceux qui attendent debout, sans bouger les pieds : prise, début et fin.
ATTENTES = [("82_08", 0, 265), ("111_28", 142, 477), ("113_21", 0, 342), ("40_10", 0, 177), ("137_32", 689, 935)]
COTES = {"l": "Left", "r": "Right"}
Y = lambda a: Tour.from_rotvec(np.outer(a, [0, 1, 0])).as_matrix()


def lis(nom):
    """Points et tours de chaque os, à 30 images par seconde, et la pose bras en croix."""
    tete, suite = open(f"{DOSSIER}/{nom}.bvh").read().split("MOTION")
    noms, parents, ecarts, pile = [], [], [], []
    for ligne in tete.splitlines():
        m = ligne.split()
        if not m:
            continue
        if m[0] in ("ROOT", "JOINT"):
            parents.append(pile[-1] if pile else -1)
            noms.append(m[1])
            ecarts.append(None)
            ici = len(noms) - 1
        elif m[0] == "End":
            ici = None
        elif m[0] == "{":
            pile.append(ici)
        elif m[0] == "}":
            pile.pop()
        elif m[0] == "OFFSET" and ici is not None:
            ecarts[ici] = [float(x) for x in m[1:4]]
    lignes = suite.strip().splitlines()
    pas = round(1 / FPS / float(lignes[1].split()[-1]))
    a = np.array([np.array(x.split(), float) for x in [lignes[2]] + lignes[3::pas]])
    L = Tour.from_euler("ZYX", a[:, 3:].reshape(-1, 3), degrees=True).as_matrix().reshape(len(a), -1, 3, 3)
    R, P = np.empty_like(L), np.empty((len(a), len(noms), 3))
    for i, (parent, e) in enumerate(zip(parents, np.array(ecarts))):
        R[:, i] = L[:, i] if parent < 0 else R[:, parent] @ L[:, i]
        P[:, i] = a[:, :3] if parent < 0 else P[:, parent] + R[:, parent] @ e
    return {n: P[1:, i] for i, n in enumerate(noms)}, {n: np.einsum("nab,cb->nac", R[1:, i], R[0, i]) for i, n in enumerate(noms)}


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def moyenne(R):
    return Tour.from_matrix(R).mean().as_matrix()


def corps(nom):
    """Ce qu'on garde d'une prise. Tout se mesure en longueurs de jambe : la marche va alors à quelqu'un de plus petit. Le corps, les bras
    et les genoux sont vus par celui qui marche (y en haut, z devant, x à sa gauche), les pieds et le chemin depuis le sol."""
    p, R = lis(nom)
    jambe = np.mean([np.linalg.norm(p[c + "UpLeg"] - p[c + "Leg"], axis=1) + np.linalg.norm(p[c + "Leg"] - p[c + "Foot"], axis=1) for c in COTES.values()])
    p = {k: v / jambe for k, v in p.items()}
    d = R["Hips"][:, :, 2]
    face = gaussian_filter1d(np.unwrap(np.arctan2(d[:, 0], d[:, 2])), 3)
    vers = Y(-face)
    m = {"face": face, "x": p["Hips"][:, 0], "z": p["Hips"][:, 2]}
    droit = np.median(np.abs(np.gradient(face))) * 3 + 0.01 > np.abs(np.gradient(face))
    for k, os in (("bassin", "Hips"), ("torse", "Spine1"), ("tete", "Head")):
        q = vers @ R[os]
        # Chacun a sa façon de se tenir : on n'en garde que les mouvements, la nôtre est dans le jeu.
        m[k] = np.einsum("nab,cb->nac", q, moyenne(q[droit]))
    cheville = min(np.percentile(p[c + "Foot"][:, 1], 5) for c in COTES.values())
    m["haut"] = (p["LeftUpLeg"][:, 1] + p["RightUpLeg"][:, 1]) / 2 - cheville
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
        axe = unit(pied - p[c + "UpLeg"])
        genou = p[c + "Leg"] - p[c + "UpLeg"]
        m["genou_" + s] = vu(unit(genou - (genou * axe).sum(1, keepdims=True) * axe))
        m["bras_" + s] = vu(unit(p[c + "ForeArm"] - p[c + "Arm"]))
        m["avant_" + s] = vu(unit(p[c + "Hand"] - p[c + "ForeArm"]))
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


def morceau(m, a, b):
    return {k: v[a:b] for k, v in m.items()}


def va_droit(m, a, b):
    """Tourne la prise pour que le chemin de a à b aille vers z."""
    m = tourne(m, -np.arctan2(m["x"][b] - m["x"][a], m["z"][b] - m["z"][a]))
    tours = 2 * np.pi * np.round(m["face"][b if b < a else a] / (2 * np.pi))
    return m


def range_tours(m, i):
    """Les angles autour de zéro à l'image i, où l'on marche vers z."""
    for k in ANGLES:
        m[k] = m[k] - 2 * np.pi * np.round(m[k][i] / (2 * np.pi))
    return m


def signes(m):
    """De quoi comparer deux poses en pleine marche, et leur élan."""
    c = [m["haut"] * 2]
    for s in "lr":
        c += [m[f"pied_x_{s}"] - m["x"], (m[f"pied_z_{s}"] - m["z"]), m[f"pied_y_{s}"] * 1.5, m["pente_" + s] * 0.3]
        c += list(0.25 * m["bras_" + s].T) + list(0.25 * m["avant_" + s].T)
    c += [0.4 * m["face"]]
    c = np.array(c).T
    return np.concatenate([c, np.gradient(c, axis=0) * 5, np.gradient(m["z"])[:, None] * 8], 1)


def colle(a, i, b, j, large=5):
    """`a` jusqu'à l'image i, puis `b` depuis la j, fondus sur 2 * large images."""
    b = dict(b)
    for n, axe in enumerate("xz"):
        d = (a[axe][i - large:i + large] - b[axe][j - large:j + large]).mean()
        for noms in CHEMIN:
            b[noms[n]] = b[noms[n]] + d
    x = (np.arange(2 * large) + 0.5) / (2 * large)
    u = x * x * (3 - 2 * x)
    out = {}
    for k in a:
        m0, m1 = a[k][i - large:i + large], b[k][j - large:j + large]
        w = u.reshape(-1, *[1] * (m0.ndim - 1))
        m = np.stack([Slerp([0, 1], Tour.from_matrix(np.stack([p, q])))(v).as_matrix() for p, q, v in zip(m0, m1, u)]) if m0.ndim == 3 else m0 * (1 - w) + m1 * w
        out[k] = np.concatenate([a[k][:i - large], m, b[k][j + large:]])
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


def trajets(nom, longueurs, departs, arrivees):
    prises = {}
    lit = lambda k: prises.get(k) or prises.setdefault(k, corps(k))
    AVANT, APRES = 9, 14
    D, A = [], []
    for k, i in departs:
        m = lit(k)
        z = np.hypot(m["x"] - m["x"][i], m["z"] - m["z"][i])
        un = i + int(np.argmax(z[i:] > 0.75))
        deux = i + int(np.argmax(z[i:] > 1.7))
        fin = min(len(z), i + 190)
        c = range_tours(va_droit(m, un, deux), deux)
        c = morceau(c, i - AVANT, fin)
        D.append((k, i, c if c["face"][AVANT] > 0 else miroir(c)))
    for k, i in arrivees:
        m = lit(k)
        i = min(i, len(m["x"]) - 1)
        z = np.hypot(m["x"] - m["x"][i], m["z"] - m["z"][i])
        un = i - int(np.argmax(z[:i + 1][::-1] > 0.75))
        deux = i - int(np.argmax(z[:i + 1][::-1] > 1.7))
        c = range_tours(va_droit(m, deux, un), deux)
        debut = max(0, i - 120)
        c = morceau(c, debut, i + APRES)
        A.append((k, i, c if c["face"][i - debut] > 0 else miroir(c)))
    essais = []
    for d in D:
        sd = signes(d[2])
        zd = d[2]["z"] - d[2]["z"][0]
        for a in A:
            sa = signes(a[2])
            za = a[2]["z"][-1] - a[2]["z"]
            cout = np.sqrt(((sd[:, None] - sa[None]) ** 2).sum(-1))
            long = zd[:, None] + za[None]
            I, J = np.arange(len(sd))[:, None], np.arange(len(sa))[None]
            bon = (I > AVANT + 8) & (I < len(sd) - 6) & (J > 6) & (J < len(sa) - APRES - 8) & (np.abs(d[2]["face"])[:, None] < 0.5) & (np.abs(a[2]["face"])[None] < 0.5)
            essais.append((d, a, np.where(bon, cout, 9e9), long))
    pris = []
    for voulu in longueurs:
        rang = []
        for d, a, cout, long in essais:
            c = cout + 1.5 * np.abs(np.log(np.maximum(long, 0.1) / voulu))
            i, j = np.unravel_index(np.argmin(c), c.shape)
            if cout[i, j] > 1:
                continue
            m = colle(d[2], i, a[2], j)
            m = tourne(m, -np.arctan2(m["x"][-1] - m["x"][0], m["z"][-1] - m["z"][0]))
            # Ceux qui attendent regardent le terrain, sur le côté : on veut un vrai quart de tour aux deux bouts, un chemin droit, sans
            # traîner, et pas deux fois la même prise.
            quart = sum(max(0, abs(m["face"][k] - np.pi / 2) - 0.25) for k in (0, -1))
            deja = sum(p[0] is d[2] for p in pris) + sum(p[1] is a[2] for p in pris)
            c = cout[i, j] + 0.5 * quart + 0.6 * np.abs(m["x"] - m["x"][0]).max() + 0.4 * abs(np.log(m["z"][-1] - m["z"][0]) - np.log(voulu)) + 0.05 * deja + 0.12 * max(0, len(m["x"]) / FPS - 2.2 - voulu / 0.95)
            rang.append((c, cout[i, j], d, a, m))
        c, brut, d, a, m = min(rang, key=lambda r: r[0])
        pris.append((d[2], a[2]))
        m, vols = pose_les_pieds(m)
        x0, z0 = m["x"][0], m["z"][0]
        for x, z in CHEMIN:
            m[x], m[z] = m[x] - x0, m[z] - z0
        v = np.hypot(np.gradient(m["x"]), np.gradient(m["z"])) * FPS
        print(nom, f"{voulu} -> {m['z'][-1]:.2f} jambes, {len(v) / FPS:.1f} s, joint {brut:.2f}, départ {d[0]}@{d[1]} {np.degrees(m['face'][0]):.0f}°, arrivée {a[0]}@{a[1]} {np.degrees(m['face'][-1]):.0f}°, pointe {v.max():.2f}, vols {vols}", file=sys.stderr)
        yield m, vols


def attente(nom, a, b):
    """Comment le bassin, le dos et la tête bougent quand on attend, à 10 images par seconde. La fin rejoint le début."""
    p, R = lis(nom)
    m = corps(nom)
    jambe = np.linalg.norm(p["LeftUpLeg"][0] - p["LeftLeg"][0]) + np.linalg.norm(p["LeftLeg"][0] - p["LeftFoot"][0])
    bouge = lambda q: Tour.from_matrix(np.einsum("ab,nbc->nac", moyenne(q).T, q)).as_rotvec()
    suit = lambda q, r: np.einsum("nba,nbc->nac", q, r)
    f = np.median(m["face"][a:b])
    x, z = m["x"][a:b], m["z"][a:b]
    q = {k: R[k][a:b] for k in ("Hips", "Spine1", "Head")}
    c = np.concatenate([np.stack([x * np.cos(f) - z * np.sin(f), p["Hips"][a:b, 1] / jambe, x * np.sin(f) + z * np.cos(f)], 1), bouge(q["Hips"]), bouge(suit(q["Hips"], q["Spine1"])), bouge(suit(q["Spine1"], q["Head"]))], 1)
    c = gaussian_filter1d(c, 3, axis=0)
    n, large = len(c), 40
    c -= np.linspace(0, 1, n)[:, None] * (c[-15:].mean(0) - c[:15].mean(0))
    u = np.linspace(0, 1, large)[:, None]
    u = u * u * (3 - 2 * u)
    c = np.concatenate([c[large:-large], c[-large:] * (1 - u) + c[:large] * u])
    c -= c.mean(0)
    print("attente", nom, f"{len(c) / FPS:.1f} s", np.abs(c).max(0).round(3), file=sys.stderr)
    return c[::3]


def ecrit(t):
    pas = np.abs(t).max(0) / 32000
    return json.dumps([float("%.4g" % x) for x in pas]), base64.b64encode(np.round(t / pas).astype("<i2").tobytes()).decode()


if __name__ == "__main__":
    tout = []
    for nom, prise in PRISES.items():
        for m, vols in trajets(nom, **prise):
            vec = lambda R: Tour.from_matrix(R).as_rotvec()
            cols = [m["z"], m["x"], m["face"], m["haut"], *vec(m["bassin"]).T, *vec(m["torse"]).T, *vec(m["tete"]).T]
            corps_ = len(cols)
            for s in "lr":
                # Les deux bras aussi près du corps l'un que l'autre.
                for k, vaut in (("bras_", 0.1), ("avant_", 0.1)):
                    v = m[k + s].copy()
                    v[:, 0] += (1 if s == "l" else -1) * vaut - v[:, 0].mean()
                    m[k + s] = unit(v)
                cols += [m[f"pied_x_{s}"], m[f"pied_y_{s}"], m[f"pied_z_{s}"], m["pente_" + s], m["cap_" + s], m["bout_" + s], *m["genou_" + s].T, *m["bras_" + s].T, *m["avant_" + s].T]
            t = np.array(cols).T
            lisse = gaussian_filter1d(t, 0.8, axis=0)  # le bruit de la capture en moins, sauf aux pieds, déjà posés
            pieds = [corps_ + k + 15 * s for s in (0, 1) for k in (0, 1, 2)]
            lisse[:, pieds] = t[:, pieds]
            tout.append((nom, lisse, vols))
    colonnes = np.concatenate([t for _, t, _ in tout])
    pas, octets = ecrit(colonnes)
    debout = [attente(*a) for a in ATTENTES]
    pas2, octets2 = ecrit(np.concatenate(debout))
    print("""// Made by art/bord/marche.py: do not edit. How people set off, stroll and stop, and how they stand and wait, recorded by the Carnegie
// Mellon University Graphics Lab (mocap.cs.cmu.edu, free to use). See `channels` in lib/gait.mjs for the columns.
export const fps = %d;
// `air`: when each foot is off the ground, in pictures.
export const trips = %s;
export const steps = %s;
export const data = "%s";
// How many pictures each wait has, ten a second. It ends as it starts.
export const waits = %s;
export const small = %s;
export const still = "%s";""" % (FPS, json.dumps([dict(style=n, long=len(t), air=v) for n, t, v in tout]), pas, octets, json.dumps([len(t) for t in debout]), pas2, octets2))

"""La marche des joueurs au bord du terrain, enregistrée sur un humain : python marche.py cmu_2020_dfe3e9e0.h5 > ../../lib/walks.mjs

Les données viennent de la base de capture de mouvement de Carnegie Mellon (mocap.cs.cmu.edu), qui permet de les copier, de les modifier et
de les redistribuer. Le fichier, remis au propre par dm_control : https://storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5 (477 Mo).
Une personne part, marche (016_31) et s'arrête (016_33). On en tire quatre trajets, du départ à l'arrêt, de deux à cinq pas."""
import base64
import json
import sys
import h5py
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as Tour, Slerp

fichier = h5py.File(sys.argv[1])
BASSIN, TORSE, TETE = 0, 12, 15
COTES = {"l": dict(cuisse=1, tibia=2, pied=3, orteils=4, bras=18, coude=19, main=20), "r": dict(cuisse=6, tibia=7, pied=8, orteils=9, bras=25, coude=26, main=27)}


def lis(nom, debout):
    """Les points et les tours d'une prise, vus par quelqu'un qui marche vers z, y en haut, x à sa gauche. `debout` : l'image où il est à l'arrêt."""
    w = fichier[f"CMU_{nom}/walkers/walker_0"]
    n = w["body_positions"].shape[1]
    p = w["body_positions"][:].reshape(31, 3, n).transpose(2, 0, 1).astype(float)
    q = w["body_quaternions"][:].reshape(31, 4, n).transpose(2, 0, 1)[..., [1, 2, 3, 0]]
    d = p[-1, 0] - p[0, 0]
    f = np.array([d[0], d[1], 0]) / np.hypot(d[0], d[1])
    h = np.array([0, 0, 1.0])
    A = np.stack([np.cross(h, f), h, f])
    p = (p - p[0, 0] * [1, 1, 0]) @ A.T
    R = (Tour.from_matrix(A) * Tour.from_quat(q.reshape(-1, 4))).as_matrix().reshape(n, 31, 3, 3)
    # Tout se mesure en longueurs de jambe : la marche va alors à quelqu'un de plus petit.
    p = p / np.mean(np.linalg.norm(p[:, 2] - p[:, 1], axis=1) + np.linalg.norm(p[:, 3] - p[:, 2], axis=1))
    out = {"bassin": p[:, 0], "hanches": (p[:, 1] + p[:, 6]) / 2}
    for nom_, i in (("t_bassin", BASSIN), ("t_torse", TORSE), ("t_tete", TETE)):
        out[nom_] = R[:, i]
    for c, o in COTES.items():
        sol = np.percentile(p[:, o["orteils"], 1], 20)
        def pente(i, r=R):
            v = r[debout, i].T @ np.array([0, 0, 1.0])
            return -np.arcsin(np.clip((r[:, i] @ v)[:, 1], -1, 1))
        u = p[:, o["orteils"]] - p[:, o["pied"]]
        out["orteils_" + c] = p[:, o["orteils"]] - [0, sol, 0]
        out["pente_" + c] = pente(o["pied"])
        out["bout_" + c] = pente(o["orteils"])
        # Pointe en bas, l'avant du pied n'a plus de direction au sol : on garde celle du tibia et du genou.
        out["cap_" + c] = np.arctan2(u[:, 0], u[:, 2])
        genou = p[:, o["tibia"]] - (p[:, o["cuisse"]] + p[:, o["pied"]]) / 2
        axe = p[:, o["pied"]] - p[:, o["cuisse"]]
        axe /= np.linalg.norm(axe, axis=1, keepdims=True)
        genou -= (genou * axe).sum(1, keepdims=True) * axe
        out["genou_" + c] = genou / np.linalg.norm(genou, axis=1, keepdims=True)
        for k, a, b in (("bras_", "bras", "coude"), ("avant_", "coude", "main")):
            v = p[:, o[b]] - p[:, o[a]]
            out[k + c] = v / np.linalg.norm(v, axis=1, keepdims=True)
        out["cheville_" + c] = p[:, o["pied"], 1]
    return out


def miroir(m):
    out = {}
    for k, v in m.items():
        k2 = k[:-1] + {"l": "r", "r": "l"}[k[-1]] if k[-2:] in ("_l", "_r") else k
        S = np.diag([-1.0, 1, 1])
        out[k2] = S @ v @ S if v.ndim == 3 else (-v if k.startswith("cap_") else v if v.ndim == 1 else v * [-1, 1, 1])
    return out


def tranche(m, a, b):
    return {k: v[a:b] for k, v in m.items()}


def fondu(R0, R1, u):
    return np.stack([Slerp([0, 1], Tour.from_matrix(np.stack([a, b])))(x).as_matrix() for a, b, x in zip(R0, R1, u)])


def colle(a, i, b, j, large=5):
    """`a` jusqu'à l'image i, puis `b` depuis la j, fondus sur 2 * large images."""
    b = {k: v.copy() for k, v in b.items()}
    for k in ("bassin", "hanches", "orteils_l", "orteils_r"):
        b[k][:, [0, 2]] += (a["bassin"][i - large:i + large] - b_bassin(b, j, large)).mean(0)[[0, 2]] if k != "bassin" else 0
    b["bassin"][:, [0, 2]] += (a["bassin"][i - large:i + large] - b_bassin(b, j, large)).mean(0)[[0, 2]]
    x = (np.arange(2 * large) + 0.5) / (2 * large)
    u = x * x * (3 - 2 * x)
    out = {}
    for k in a:
        m0, m1 = a[k][i - large:i + large], b[k][j - large:j + large]
        m = fondu(m0, m1, u) if m0.ndim == 3 else m0 * (1 - u.reshape(-1, *[1] * (m0.ndim - 1))) + m1 * u.reshape(-1, *[1] * (m0.ndim - 1))
        out[k] = np.concatenate([a[k][: i - large], m, b[k][j + large:]])
    return out


def b_bassin(b, j, large):
    return b["bassin"][j - large:j + large]


def pose_les_pieds(m):
    """Un pied posé ne bouge plus du tout. Rend aussi quand chaque pied est en l'air."""
    vols = {}
    for c in "lr":
        p = m["orteils_" + c]
        v = np.hypot(*np.gradient(p[:, [0, 2]], 0.03, axis=0).T)
        au_sol = (v < 0.55) & (p[:, 1] < 0.022)
        # Ni pose ni vol de moins de quatre images.
        for vaut in (True, False):
            i = 0
            while i < len(au_sol):
                j = i
                while j < len(au_sol) and au_sol[j] == au_sol[i]:
                    j += 1
                if au_sol[i] == vaut and j - i < 4 and i > 0 and j < len(au_sol):
                    au_sol[i:j] = not vaut
                i = j
        au_sol[:4] = au_sol[-4:] = True
        t, d = [], []
        vol, i = [], 0
        while i < len(au_sol):
            j = i
            while j < len(au_sol) and au_sol[j] == au_sol[i]:
                j += 1
            if au_sol[i]:
                milieu = np.median(p[i:j], axis=0) * [1, 0, 1]
                t += list(range(i, j))
                d += list(milieu - p[i:j])
            else:
                vol.append([i, j])
            i = j
        d = np.array(d)
        n = np.arange(len(p))
        ecart = np.stack([np.interp(n, t, d[:, k]) for k in range(3)], 1)
        q = p + ecart
        q[:, 1] = np.maximum(q[:, 1], 0)
        m["orteils_" + c] = q
        vols[c] = vol
    return m, vols


S, E = lis("016_31", 4), lis("016_33", -2)
E2 = miroir(E)
trajets = []
for nom, i, fin, j in (("2 pas", 45, E, 32), ("3 pas", 64, E2, 32), ("4 pas", 64, E, 14), ("5 pas", 84, E2, 14)):
    m = tranche(colle(S, i, fin, j), 7, None)
    m = {k: v[:-6] for k, v in m.items()}
    m, vols = pose_les_pieds(m)
    n = len(m["bassin"])
    z0 = m["bassin"][0, 2]
    x0 = np.linspace(m["bassin"][0, 0], m["bassin"][-1, 0], n)
    vec = lambda R: Tour.from_matrix(R).as_rotvec()
    cols = [m["bassin"][:, 2] - z0, m["bassin"][:, 0] - x0]
    haut = m["hanches"][:, 1]
    cheville = min(np.percentile(m["cheville_l"], 5), np.percentile(m["cheville_r"], 5))
    cols.append(haut - cheville)
    cols += list(vec(m["t_bassin"]).T) + list(vec(m["t_torse"]).T) + list(vec(m["t_tete"]).T)
    for c in "lr":
        o = m["orteils_" + c]
        cols += [o[:, 0] - x0, o[:, 1], o[:, 2] - z0, m["pente_" + c], m["cap_" + c], m["bout_" + c]]
        # Les deux bras aussi près du corps l'un que l'autre : celui qui marchait en tenait un plus loin.
        for k, vaut in (("bras_", 0.1), ("avant_", 0.12)):
            v = m[k + c] = m[k + c].copy()
            v[:, 0] += (1 if c == "l" else -1) * vaut - v[:, 0].mean()
            v /= np.linalg.norm(v, axis=1, keepdims=True)
        cols += list(m["genou_" + c].T) + list(m["bras_" + c].T) + list(m["avant_" + c].T)
    t = np.array(cols).T
    # Tout sauf les pieds, qui sont déjà posés : le bruit de la capture en moins.
    lisse = gaussian_filter1d(t, 0.8, axis=0)
    pieds = [12, 13, 14, 27, 28, 29]
    lisse[:, pieds] = t[:, pieds]
    trajets.append((lisse, vols))
    print(nom, n, "images", "%.2f jambes" % lisse[-1, 0], vols, "debout %.3f" % lisse[0, 2], "%.3f" % lisse[-1, 2], file=sys.stderr)
tout = np.concatenate([t for t, _ in trajets])
if len(sys.argv) > 2:
    np.savez(sys.argv[2], *[t for t, _ in trajets])
pas = np.abs(tout).max(0) / 32000
octets = np.round(tout / pas).astype("<i2").tobytes()
print("""// Made by art/bord/marche.py: do not edit. How someone starts, walks a few steps and stops, recorded on a person by the Carnegie Mellon
// University Graphics Lab (mocap.cs.cmu.edu, free to modify and redistribute). See `channels` in lib/gait.mjs for the columns.
export const fps = %s;
// `air`: when each foot is off the ground, in pictures.
export const trips = %s;
export const steps = %s;
export const data = "%s";""" % (round(1 / 0.03, 4), json.dumps([dict(long=len(t), air=v) for t, v in trajets]), json.dumps([float("%.4g" % x) for x in pas]), base64.b64encode(octets).decode()))

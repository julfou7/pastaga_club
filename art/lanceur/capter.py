"""Un tir capté en vidéo (GEM-X, squelette SOMA) -> les courbes d'un style de tir : python art/lanceur/capter.py nom fichier.npz main lâcher [haut] [début] [fin]
`main` : droite ou gauche. `lâcher`, `haut`, `début`, `fin` : numéros d'image. Le résultat va dans tirs.json, que `regestes.py` lit.
Ni les vidéos ni les données captées ne sont dans le dépôt. Demande scipy."""
import json, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

ICI = Path(__file__).resolve().parent
HAUT = -0.46  # le jeu attend là, bras en haut, le deuxième appui


def mesurer(chemin, gauche, lache, lisse=1.0):
    """Les angles de geste.py, image par image. Un gaucher est retourné : tout est écrit pour un droitier."""
    d = np.load(chemin)
    noms, parents = list(d["noms_articulations"]), d["parents"]
    I = {n: i for i, n in enumerate(noms)}
    doux = lambda x: gaussian_filter1d(x, lisse, axis=0, mode="nearest")
    p = doux(d["positions_monde"].astype(float))
    ips = float(d["fps"])
    r, ou = d["rotations_locales"], list(d["noms_rotations"])
    G = {0: Rotation.from_rotvec(d["orientation_bassin"]).as_matrix()}
    for i in range(1, len(noms)):
        G[i] = G[parents[i]] @ Rotation.from_rotvec(r[:, ou.index(noms[i])]).as_matrix() if noms[i] in ou else G[parents[i]]
    lance, libre = ("Left", "Right") if gauche else ("Right", "Left")
    v = np.gradient(p[:, I[lance + "Hand"]], 1 / ips, axis=0)
    # La cible est là où va la main au lâcher
    w = v[max(0, lache - 3):lache + 3].mean(0) * [1, 0, 1]
    devant, dessus = w / np.linalg.norm(w), np.array([0, 1.0, 0])
    a_gauche = np.cross(dessus, devant)
    s = -1 if gauche else 1
    M, M0 = np.stack([s * a_gauche, -devant, dessus]), np.array([[s, 0, 0], [0, 0, -1.0], [0, 1, 0]])
    q = p @ M.T
    tours = {k: M @ G[I[k]] @ M0.T for k in ("Hips", "Chest", "Head")}
    zxy = lambda R: doux(np.degrees(np.unwrap(Rotation.from_matrix(R).as_euler("ZXY"), axis=0))).T
    o = {}
    o["bassin_lacet"], o["bassin_penche"], o["bassin_roule"] = zxy(tours["Hips"])
    o["dos_lacet"], o["dos_penche"], o["dos_roule"] = zxy(np.swapaxes(tours["Hips"], 1, 2) @ tours["Chest"])
    o["tete_roule"] = zxy(tours["Head"])[2] * 0.8
    jambes, balles = [], []
    for c, S in (("r", lance), ("l", libre)):
        out = -1 if c == "r" else 1
        a, e, b = (q[:, I[S + k]] for k in ("Arm", "ForeArm", "Hand"))
        u = b - a
        n = np.linalg.norm(u, axis=1)
        u = u / n[:, None]
        th = np.unwrap(np.arctan2(-u[:, 1], -u[:, 2]))
        k = e - a
        k = k - (k * u).sum(1, keepdims=True) * u
        arriere, dehors = np.stack([0 * th, np.cos(th), -np.sin(th)], -1), np.array([out, 0, 0.0])
        dehors = dehors - (u * dehors).sum(1, keepdims=True) * u
        # Un bras presque tendu ne dit pas de quel côté va son coude
        plie = gaussian_filter1d(np.stack([(k * arriere).sum(1), (k * dehors).sum(1) / np.maximum((dehors ** 2).sum(1), 0.01)]) + np.array([[0.02], [0.01]]), 2, axis=1, mode="nearest")
        o[f"bras_{c}_angle"] = np.degrees(th)
        o[f"bras_{c}_ecart"] = np.degrees(np.arcsin(np.clip(u[:, 0] * out, -1, 1)))
        o[f"bras_{c}_long"] = np.clip(n / (np.linalg.norm(e - a, axis=1).mean() + np.linalg.norm(b - e, axis=1).mean()), 0.5, 0.99)
        o[f"bras_{c}_coude"] = np.degrees(np.unwrap(np.arctan2(plie[1], plie[0])))
        h, g, f = (q[:, I[S + k]] for k in ("Leg", "Shin", "Foot"))
        jambes.append(np.linalg.norm(f - h, axis=1) / (np.linalg.norm(g - h, axis=1).mean() + np.linalg.norm(f - g, axis=1).mean()))
        haut = f[:, 2] - q[:, I[S + "ToeBase"], 2]
        o[f"talon_{c}"] = np.clip(np.degrees(np.arcsin(np.clip((haut - np.percentile(haut, 15)) / 0.14, -1, 1))) - 3, 0, 45)
        balles.append(q[:, I[S + "ToeBase"], :2])
    o["jambes"] = np.clip(np.maximum(*jambes) * 0.99, 0.86, 0.992)
    pieds = (balles[0] + balles[1])[max(0, lache - 20):lache + 1].mean(0) / 2
    o["bassin_x"], o["bassin_y"] = (q[:, I["Hips"], :2] - pieds).T * 0.9
    return o


def courbes(o, lache, haut=None, debut=0, fin=None, ips=30):
    """Les mêmes, à l'heure du jeu, une clé tous les dixièmes de seconde : le haut du balancier à -0,46 s, le lâcher à 0."""
    n = len(o["jambes"])
    fin = n - 1 if fin is None else fin
    if haut is None:
        haut = debut + int(np.argmin(o["bras_r_angle"][debut:lache]))
    i = np.arange(debut, fin + 1)
    t = np.where(i < lache, (i - lache) * -HAUT / (lache - haut), (i - lache) / ips)
    t = np.where(i < haut, HAUT + (i - haut) / ips, t)
    # Le même tour que nos bras, pas un tour de plus
    for c in "rl":
        for k in ("angle", "coude"):
            x = o[f"bras_{c}_{k}"]
            x -= 360 * np.round((x[lache] - (20 if k == "angle" and c == "r" else -60 if k == "angle" else 20)) / 360)
    T = np.unique(np.round(np.r_[np.arange(max(-2.6, t[0]), -0.5, 0.1), np.arange(-0.46, 0.31, 0.04), np.arange(0.36, min(1.3, t[-1]), 0.08)], 3))
    T = T[(T >= t[0] - 1e-6) & (T <= t[-1] + 1e-6)]
    return {"t": T.tolist(), **{k: np.round(np.interp(T, t, x[i]), 3 if k in ("jambes", "bassin_x", "bassin_y", "bras_r_long", "bras_l_long") else 1).tolist() for k, x in o.items()}}


if __name__ == "__main__":
    nom, chemin, main = sys.argv[1:4]
    lache, *reste = map(int, sys.argv[4:])
    f = ICI / "tirs.json"
    tirs = json.loads(f.read_text()) if f.exists() else {}
    tirs[nom] = courbes(mesurer(chemin, main == "gauche", lache), lache, *reste)
    f.write_text("{\n" + ",\n".join(json.dumps(k) + ": {\n" + ",\n".join("  %s: %s" % (json.dumps(a), json.dumps(b)) for a, b in v.items()) + "\n}" for k, v in tirs.items()) + "\n}\n")

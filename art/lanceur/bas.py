"""Les bas : chaque coupe est montée rang par rang autour des jambes du corps de base, puis tombe pour de vrai dans Blender.
LANCEUR_SANS_PACKS=1 python bas.py dossier jogging bermuda …   ->  dossier/<coupe>.npz, puis habiller_bas.py peint et range.
Une jambe est une nappe : des rangs de la taille au bas, des colonnes de l'entrejambe à l'entrejambe en passant par le côté. Les
coutures tombent donc droit, et la jambe se met à plat sans rien étirer : une bande sur le côté reste une bande."""
import os, sys
import numpy as np
import perso
import corps
from squelette import OS, Squelette, unit
from sculpte import lisse

COLS, RANG = 72, 0.0105  # points autour d'une jambe, et hauteur d'un rang


def enveloppe(p):
    """Le tour d'un nuage de points à plat, dans l'ordre : le tissu enjambe les creux."""
    p = p[np.lexsort((p[:, 1], p[:, 0]))]
    def moitie(q):
        h = []
        for a in q:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (a[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (a[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(a)
        return h[:-1]
    return np.array(moitie(p) + moitie(p[::-1]))


def le_long(q, n):
    """`n` points réguliers le long d'une ligne."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    x = np.linspace(0, s[-1], n)
    return np.stack([np.interp(x, s, q[:, k]) for k in range(q.shape[1])], -1)


class Corps:
    """Le corps sans ses bras, en tranches."""

    def __init__(self, sq):
        self.v, self.J = sq.v[:perso.BODY], sq.J
        w = sq.peau()
        bras = [i for i, n in enumerate(OS) if n.startswith(("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky"))]
        self.libre = w[:, bras].sum(1) < 0.3
        f = []
        for q in ([i for i, _ in t] for t in corps.base()[2]["body"]):
            f += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
        f = np.array(f)
        self.f = f[self.libre[f].all(1)]
        self.w = w
        z = np.arange(0.70, 0.95, 0.002)
        self.fourche = next(h for h in z if np.abs(self.tranche(h)[:, 0]).min() < 0.002)

    def tranche(self, z):
        a, b = self.f[:, [0, 1, 2]].ravel(), self.f[:, [1, 2, 0]].ravel()
        p, q = self.v[a], self.v[b]
        k = (p[:, 2] - z) * (q[:, 2] - z) < 0
        p, q = p[k], q[k]
        return (p + (q - p) * ((z - p[:, 2]) / (q[:, 2] - p[:, 2]))[:, None])[:, :2]


# `bas` : la hauteur du bas. `aise` : l'écart au corps en haut. `tube` : la largeur de la jambe (demi-tour moyen), par hauteur.
# `serre` : la hauteur du bord-côte qui serre la cheville. `plis` : du tissu en plus. `raide` : il plie en grands plis.
COUPES = {
    "jogging": dict(bas=0.082, aise=0.016, tube=((0.08, 0.050), (0.14, 0.058), (0.20, 0.076), (0.50, 0.092), (0.78, 0.115)), serre=0.052, plis=0.016, raide=7, masse=0.35),
    "pantalon": dict(bas=0.092, aise=0.014, tube=((0.09, 0.093), (0.30, 0.091), (0.50, 0.095), (0.78, 0.108)), plis=0.022, raide=9, masse=0.4),
    "cargo": dict(bas=0.092, aise=0.017, tube=((0.09, 0.097), (0.30, 0.101), (0.50, 0.108), (0.78, 0.120)), plis=0.028, raide=9, masse=0.4),
    "bermuda": dict(bas=0.505, aise=0.016, tube=((0.50, 0.108), (0.78, 0.114)), plis=0.014, raide=8, masse=0.4),
    "short": dict(bas=0.605, aise=0.023, tube=((0.60, 0.127), (0.78, 0.126)), plis=0.020, raide=3, masse=0.2),
    # Le petit short cousu sous la jupe : on ne voit rien quand elle s'accroupit
    "dessous": dict(bas=0.640, haut=0.868, aise=-0.007, tube=((0.60, 0.070), (0.78, 0.080)), plis=0, raide=1),
    # Une jupe : les deux moitiés restent cousues devant et derrière jusqu'en bas. `evase` : de combien elle s'écarte en bas.
    "jupe": dict(bas=0.515, aise=0.016, evase=0.058, tube=(), plis=0.030, raide=4, masse=0.3),
}
CEINTURE = 0.050  # au-dessus du bassin


def nappe(c, p):
    """La jambe gauche (x > 0), en rangs du haut vers le bas : (rangs, COLS + 1, 3). La première et la dernière colonnes se cousent."""
    J = c.J
    haut, fourche = p.get("haut", J["pelvis"][2] + CEINTURE), c.fourche - 0.022
    zs = np.linspace(haut, p["bas"], int(round((haut - p["bas"]) / RANG)) + 1)
    zs[np.argmin(np.abs(zs - fourche))] = fourche
    if "evase" in p:
        return cloche(c, p, zs), len(zs) - 1
    x, r = zip(*p["tube"])
    P = []
    for z in zs:
        t = c.tranche(max(z, 0.10))
        t = t[t[:, 0] > (0.012 if z < fourche + 0.10 else -1e-6)]
        aise = p["aise"] * (0.22 + 0.78 * lisse(haut - 0.06, haut - 0.21, z))  # près du corps sous le haut, sinon il dépasse à la hanche
        if z > fourche:  # le bassin : du milieu devant au milieu derrière
            e = enveloppe(np.concatenate([t, t * [-1, 1]]))
            yf, yb = e[:, 1].min() - aise, e[:, 1].max() + aise
            k = np.clip((z - fourche) / 0.085, 0, 1)
            fond = np.sqrt(1 - (1 - k) ** 2)
            yc = 0.45 * yf + 0.55 * yb
            m = t.mean(0)
            d = unit(t - m)
            q = np.concatenate([t + d * aise, [[0, yc + (yf - yc) * fond], [0, yc + (yb - yc) * fond]]])
            e = enveloppe(q[q[:, 0] >= 0])
        else:
            m = t.mean(0)
            d = t - m
            l = np.linalg.norm(d, axis=1, keepdims=True)
            q = t + d / l * aise
            e = enveloppe(q)
            m = (e.min(0) + e.max(0)) / 2
            d = e - m
            l = np.linalg.norm(d, axis=1, keepdims=True)
            rond = np.interp(z, x, r)
            k = lisse(fourche + 0.01, fourche - 0.16, z)
            e = m + d / l * ((1 - k) * l + k * np.maximum(l - aise + 0.005, 0.30 * l + 0.70 * rond))
            if not p.get("serre"):  # le bas passe par-dessus les lacets
                e[:, 1] -= 0.014 * lisse(0.26, 0.12, z) * lisse(m[1], e[:, 1].min(), e[:, 1])
            fente = np.interp(z, [fourche - 0.12, fourche], [0.010, 0.0])  # les deux jambes ne se touchent pas
            e[:, 0] = np.maximum(e[:, 0], fente)
        # On part de l'entrejambe, vers l'avant (y < 0), et on finit par derrière
        e = np.roll(e, -int(np.argmin(e[:, 1])), 0)  # le devant
        if e[1, 0] < e[0, 0]:
            e = np.roll(e[::-1], 1, 0)
        if z > fourche:
            i = int(np.argmin(np.hypot(e[:, 0], e[:, 1] - (yc + (yf - yc) * fond))))
            e = np.roll(e, -i, 0)
            q = e if e[-1, 0] < 1e-4 else np.concatenate([e, e[:1] * [0, 1]])
        else:
            y = (e[:, 1].min() + e[:, 1].max()) / 2 + 0.008
            f = np.concatenate([e, e[:1]])
            g = le_long(f, 400)
            i = int(np.argmin(g[:, 0] * 1.0 + 0.6 * np.abs(g[:, 1] - y)))
            q = np.concatenate([g[i:-1], g[: i + 1]])
        P.append(np.c_[le_long(q, COLS + 1), np.full(COLS + 1, z)])
    P = np.array(P)
    i0 = int(np.argmin(np.abs(zs - fourche)))
    # Les rangs voisins se ressemblent
    for _ in range(14):
        Q = P.copy()
        Q[1:-1, 1:-1, :2] = 0.5 * P[1:-1, 1:-1, :2] + 0.125 * (P[2:, 1:-1, :2] + P[:-2, 1:-1, :2] + P[1:-1, 2:, :2] + P[1:-1, :-2, :2])
        for e, s in ((0, -2), (-1, 1)):  # la couture de l'entrejambe
            Q[i0 + 1:-1, e, :2] = 0.5 * P[i0 + 1:-1, e, :2] + 0.125 * (P[i0 + 2:, e, :2] + P[i0:-2, e, :2] + P[i0 + 1:-1, 1, :2] + P[i0 + 1:-1, -2, :2])
            Q[1:i0, e, 1] = 0.6 * P[1:i0, e, 1] + 0.2 * (P[2:i0 + 1, e, 1] + P[: i0 - 1, e, 1])
        Q[i0 + 1:, -1] = Q[i0 + 1:, 0]
        P = Q
    P[i0, 0] = P[i0, -1] = (P[i0, 0] + P[i0, -1]) / 2 * [0, 1, 1]
    return P, i0


def cloche(c, p, zs):
    """La moitié gauche d'une jupe, du milieu devant au milieu derrière : elle suit les hanches, puis tombe droit en s'évasant."""
    haut, P, large = zs[0], [], None
    hanche = c.J["pelvis"][2] - 0.10
    ang = np.linspace(-np.pi / 2, np.pi / 2, 181)
    for z in zs:
        t = c.tranche(max(z, c.fourche + 0.004))
        e = enveloppe(np.concatenate([t, t * [-1, 1]]))
        aise = p["aise"] * (0.22 + 0.78 * lisse(haut - 0.06, haut - 0.21, z))
        # Le rayon dans chaque direction, depuis un centre fixe
        y0 = 0.02
        d = np.stack([np.cos(ang), np.sin(ang)], -1)
        q = np.concatenate([e, e[:1]])
        s = np.concatenate([a + (b - a) * np.linspace(0, 1, 30, endpoint=False)[:, None] for a, b in zip(q[:-1], q[1:])]) - [0, y0]
        o = np.arctan2(s[:, 1], s[:, 0])
        k = np.argsort(o)
        ray = np.interp(ang, o[k], np.linalg.norm(s, axis=1)[k]) + aise
        if large is None or z > hanche:
            large = ray if large is None else np.maximum(ray, large - 0.0)
            now = ray
        else:  # sous la hanche, le tissu ne rentre plus
            u = (hanche - z) / (hanche - zs[-1])
            large = np.maximum(large, ray)
            now = large + p["evase"] * u * (1 + 0.16 * np.sin(ang * 9 + 0.7) * u)
        w = d * now[:, None] + [0, y0]
        w[0, 0] = w[-1, 0] = 0
        P.append(np.c_[le_long(w, COLS + 1), np.full(COLS + 1, z)])
    P = np.array(P)
    for _ in range(10):
        Q = P.copy()
        Q[1:-1, :, :2] = 0.5 * P[1:-1, :, :2] + 0.25 * (P[2:, :, :2] + P[:-2, :, :2])
        P = Q
    P[:, [0, -1], 0] = 0
    return P


def assembler(P, i0, jupe=False):
    """Les deux jambes cousues : points, faces à quatre côtés, et pour chaque coin de face sa place (jambe, rang, colonne)."""
    R, C = P.shape[:2]
    num = -np.ones((2, R, C), int)
    v = []
    for s in (0, 1):
        for i in range(R):
            for j in range(C):
                if j == C - 1 and i >= i0 and not jupe:
                    num[s, i, j] = num[s, i, 0]
                elif s == 1 and i <= i0 and j in (0, C - 1):
                    num[s, i, j] = num[0, i, j]
                else:
                    num[s, i, j] = len(v)
                    v.append(P[i, j] * [1 if s == 0 else -1, 1, 1])
    f, lieu = [], []
    for s in (0, 1):
        for i in range(R - 1):
            for j in range(C - 1):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                q = q if s == 0 else q[::-1]
                f.append([num[(s, *a)] for a in q])
                lieu.append([(s, *a) for a in q])
    return np.array(v), np.array(f), np.array(lieu), num


def plat(P):
    """La place de chaque point d'une jambe, à plat, en mètres : 0 au côté, puis vers l'avant (-) et l'arrière (+) ; la hauteur descend
    le long du côté. Une seule fois pour toutes, avant que le tissu tombe."""
    R, C = P.shape[:2]
    pas = np.linalg.norm(np.diff(P[..., :2], axis=1), axis=-1)
    u = np.c_[np.zeros(R), np.cumsum(pas, 1)]
    # Le côté : là où la jambe est la plus écartée, la même ligne de haut en bas
    k = np.array([np.interp(0.5, np.linspace(0, 1, C), u[i]) for i in range(R)])
    return np.stack([u - k[:, None], P[..., 2]], -1)


def tomber(v, f, sq, p, num, haut, images=36):
    import bpy
    from habits import trianguler
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def objet(nom, v, f):
        me = bpy.data.meshes.new(nom)
        me.from_pydata(v.tolist(), [], [list(map(int, t)) for t in f])
        ob = bpy.data.objects.new(nom, me)
        bpy.context.collection.objects.link(ob)
        return ob
    c = Corps(sq)
    dessous = objet("corps", c.v, c.f)
    dessous.modifiers.new("hit", "COLLISION")
    dessous.collision.thickness_outer, dessous.collision.cloth_friction = 0.003, 12
    r = np.random.default_rng(5)
    d = sum(np.sin(v @ (unit(r.normal(size=3))) * 2 * np.pi / l + r.uniform(0, 6)) for l in (0.09, 0.13, 0.18, 0.25))
    k = np.maximum(lisse(haut - 0.055, haut - 0.035, v[:, 2]), lisse(p["bas"] + p["serre"] + 0.050, p["bas"] + p["serre"] + 0.004, v[:, 2]) if p.get("serre") else 0)
    v = v + np.c_[v[:, :1] * 0 + 1, v[:, :1] * 0 + 1, v[:, :1] * 0] * (0.0010 * d * (1 - k))[:, None]
    ob = objet("tissu", v, f)
    g = ob.vertex_groups.new(name="pin")
    for i in np.flatnonzero(k > 0.01):
        g.add([int(i)], float(k[i]), "REPLACE")
    m = ob.modifiers.new("cloth", "CLOTH")
    s = m.settings
    s.quality, s.mass, s.air_damping = 8, p["masse"], 3
    s.tension_stiffness = s.compression_stiffness = 15
    s.shear_stiffness, s.bending_stiffness = 5, p["raide"]
    s.vertex_group_mass, s.pin_stiffness, s.shrink_min = "pin", 1, -p["plis"]
    m.collision_settings.distance_min, m.collision_settings.collision_quality = 0.003, 3
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, images
    m.point_cache.frame_start, m.point_cache.frame_end = 1, images
    for i in range(1, images + 1):
        sc.frame_set(i)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    q = np.empty(len(v) * 3, np.float32)
    e.vertices.foreach_get("co", q)
    return q.reshape(-1, 3).astype(float)


def moyenne(f, n):
    a = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]])
    a = np.unique(np.sort(a, 1), axis=0)
    deg = np.bincount(a.ravel(), minlength=n)[:, None]
    def fois(x, garde, tours, k=0.5):
        x = x.copy()
        for _ in range(tours):
            s = np.zeros_like(x)
            np.add.at(s, a[:, 0], x[a[:, 1]])
            np.add.at(s, a[:, 1], x[a[:, 0]])
            x += (s / deg - x) * (k * (1 - garde))[:, None]
        return x
    return fois


def os_du_tissu(c, v, f, sq, i_fourche, doux=30):
    """Les poids : ceux de la peau proche, très adoucis. Le tissu ne se partage pas d'un coup entre les deux cuisses."""
    from alleger import proches
    ids = np.flatnonzero(c.libre)
    out = np.zeros((len(v), len(OS)))
    for a in range(0, len(v), 2000):
        q = v[a:a + 2000]
        k, d = proches(q, c.v[ids], 6)
        # Une jambe ne tient pas à l'autre
        cote = c.v[ids][k][..., 0] * np.sign(q[:, :1]) < -0.004
        g = 1 / (np.sqrt(d) + 0.01) * np.where(cote & (q[:, 2:] < c.fourche + 0.03), 0, 1)
        out[a:a + 2000] = np.einsum("pk,pko->po", g, c.w[ids][k])
    out /= out.sum(1, keepdims=True)
    return moyenne(f, len(v))(out, np.zeros(len(v)), doux)


def faire(nom, out, sq, simuler=True):
    p, c = COUPES[nom], Corps(sq)
    P, i0 = nappe(c, p)
    jupe = "evase" in p
    v, f, lieu, num = assembler(P, i0, jupe)
    U = plat(P)
    haut = P[0, 0, 2]
    if simuler:
        v = tomber(v, f, sq, p, num, haut)
        fois = moyenne(f, len(v))
        bord = np.zeros(len(v))
        bord[np.concatenate([num[:, 0].ravel(), num[:, -1].ravel()])] = 1
        v = fois(v, 0.75 * bord, 3)
        # Le bas et la taille : des tours réguliers
        for s in (0, 1):
            t = num[s, -1, :-1]
            if jupe:  # l'ourlet fait le tour des deux moitiés
                t = np.r_[num[0, -1], num[1, -1, -2:0:-1]]
            for _ in range(6):
                v[t] = 0.5 * v[t] + 0.25 * (v[np.roll(t, 1)] + v[np.roll(t, -1)])
    w = os_du_tissu(c, v, f, sq, i0, 160 if jupe else 30)
    np.savez(f"{out}/{nom}.npz", v=v, f=f, lieu=lieu, num=num, w=w, plat=U, i0=i0, haut=haut, bas=p["bas"], serre=p.get("serre", 0))
    print(nom, len(v), "points, fourche", round(c.fourche, 3), "haut", round(haut, 3), "large à plat", U[..., 0].min().round(3), U[..., 0].max().round(3), flush=True)


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    sq = Squelette()
    for n in sys.argv[2:] or list(COUPES):
        faire(n, sys.argv[1], sq, not os.environ.get("SANS_CHUTE") and n != "dessous")

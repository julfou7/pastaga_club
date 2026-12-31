"""La garde-robe : chaque coupe est taillée sur le corps de base, tombe pour de vrai dans Blender, puis reçoit ses pièces
cousues (col, capuche, poignets, fermeture) et ses images.
SANS=1 LANCEUR_SANS_PACKS=1 python garde_robe.py dossier capuche doudoune …   ->  dossier/<coupe>.npz, puis habiller.py peint et range.
Le tissu est simulé fin, puis allégé : ses plis fins restent dans l'image de relief."""
import math, os, sys
import bpy  # d'abord : il amène les autres
import bmesh
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import perso
from squelette import OS, Squelette
from atelier import ARMS, NAMES, apply, index, normals, piece, points, move, smooth, weights
from couture import ENCOCHE, tours
from habits import Couture, boucles, chemin, deplier, lisser, poids, trianguler

BRAS = ("upperarm_", "lowerarm_", "hand_")
DEVANT, DOS, MANCHE_G, MANCHE_D = range(4)


def le_long(j, s, t):
    """Un point du bras : 0 à l'épaule, 1 au coude, 2 au poignet. Et la direction du bras, là."""
    k = "upperarm_" if t <= 1 else "lowerarm_"
    a, b = j[k + s]
    u = t if t <= 1 else t - 1
    return a + (b - a) * u, (b - a) / np.linalg.norm(b - a)


def sur_le_bras(v, j, s):
    """Pour chaque point : sa place le long du bras (0 à 2) et l'axe du bras à cet endroit."""
    out, axe, best = np.zeros(len(v)), np.zeros_like(v), np.full(len(v), 9.0)
    for k, n in enumerate(("upperarm_", "lowerarm_")):
        a, b = j[n + s]
        t = (v - a) @ (b - a) / ((b - a) @ (b - a))
        t = np.clip(t, -0.5 if k == 0 else 0, 1 if k == 0 else 1.3)
        q = a + np.outer(t, b - a)
        d = np.linalg.norm(v - q, axis=1)
        on = d < best
        out[on], axe[on], best[on] = t[on] + k, q[on], d[on]
    return out, axe


class Tailleur(Couture):
    def coque(self, manche=0.62, ourlet=0.105, aise=0.017, aise_bras=0.24, droit=0.92, col=0.012, pente=0.62, tube=None, nom="haut"):
        """Le vêtement sans ses pièces cousues. `manche` : jusqu'où va la manche (1 le coude, 2 le poignet, 0 sans). `col` et
        `pente` : la hauteur et l'inclinaison de l'encolure. `aise_bras` : de combien la manche est plus large que le bras.
        `tube` : le rayon d'une manche ample, en haut du bras, au coude et au-dessus du poignet."""
        ob, j, s = self.cloth(nom, None), self.j, self.size
        for side in "lr":
            if manche > 0:
                p, d = le_long(j, side, manche)
                self.cut(ob, p, d, [n + side for n in BRAS])
            else:
                out = 1 if side == "l" else -1
                a = j["upperarm_" + side][0]
                self.cut(ob, a + np.array([out * -manche * -1, 0, 0]), (out, 0, 0.10), ["clavicle_" + side, "spine_03"] + [n for n in NAMES if n.endswith("_" + side) and index(n) in ARMS])
        z = j["pelvis"][0][2] + 0.035 * s
        self.cut(ob, (0, 0, z), (0, 0, -1))
        if manche <= 0:
            ronde(ob)
        cou = j["neck_01"][0]
        self.cut(ob, cou + np.array([0, 0, col]) * s, (0, -pente, 1), ["neck_01", "head", "spine_03", "clavicle_l", "clavicle_r"])
        v, n, w = points(ob), normals(ob), weights(ob)
        arm = w[:, ARMS].sum(1)
        bas = smooth(j["spine_03"][0][2] + 0.05, z, v[:, 2])
        pres = 1 - smooth(0.05, 0.13, np.linalg.norm((v - cou) * [1, 1, 1.2], axis=1))
        v = v + n * (aise * (0.45 + 0.55 * bas) * (1 - 0.75 * pres) * s)[:, None]
        for side in "lr":
            t, axe = sur_le_bras(v, j, side)
            k = arm * (v[:, 0] * j["upperarm_" + side][0][0] > 0) * (smooth(0.04, 0.40, t) if tube else smooth(0.10, 0.62, t))
            r = v - axe
            large = np.linalg.norm(r, axis=1, keepdims=True)
            # Une manche longue est un tube : elle ne suit ni le muscle ni le coude, et garde sa largeur jusqu'au poignet
            if tube:  # elle s'affine de l'épaule au poignet, sans quoi elle fait un ballon à l'avant-bras
                veut = np.maximum(large + 0.006, np.interp(t, [0.3, 0.9, 1.75], tube)[:, None])
            else:
                veut = np.maximum(large * (1 + aise_bras), (0.050 - 0.009 * np.clip(t - 1, 0, 1)[:, None]) * (1 + aise_bras) if manche > 1 else 0)
            v = v + r / np.maximum(large, 1e-6) * (veut - large) * k[:, None] + np.array([0, 0, -0.010]) * (k * (t < 1.7))[:, None]
        v = self.straight(v, arm, z, droit)
        # Les raccords s'effacent, et le tissu enjambe le creux du dos et des fesses au lieu d'y descendre
        faces = [list(f.vertices) for f in ob.data.polygons]
        bord = bordure(faces, len(v))
        for _ in range(12):  # un pas dedans, un pas dehors : rien ne maigrit
            v = lisser(lisser(v, faces, np.maximum(bord, 0.85 * pres), 1, 0.5), faces, np.maximum(bord, 0.85 * pres), 1, -0.52)
        move(ob, v)
        if ourlet > -0.03:
            self.lengthen(ob, z, (ourlet + 0.035) * s, steps=5)
            self.suit(ob, z)
        m = ob.modifiers.new("fin", "SUBSURF")
        m.levels = m.render_levels = 1
        apply(ob)
        self.arrondir(ob, z, j)
        v, faces = points(ob), [list(f.vertices) for f in ob.data.polygons]
        dos = smooth(0.11, 0.05, np.abs(v[:, 0])) * (normals(ob)[:, 1] > 0.1) * smooth(cou[2] - 0.05, cou[2] - 0.12, v[:, 2])
        v = tendre(v, faces, dos, 260)
        move(ob, v)
        return ob

    def droites(self, ob, j):
        """Les coutures passent par les points, pas en dents de scie : les points les plus proches s'y posent. `num` : la pièce de
        chaque triangle."""
        faces = [list(f.vertices) for f in ob.data.polygons]
        v, n = points(ob), normals(ob)
        zero = np.zeros(len(v))
        a = np.concatenate([[f[i], f[(i + 1) % len(f)]] for f in faces for i in range(len(f))]).reshape(-1, 2)
        a = np.unique(np.sort(a, 1), axis=0)
        n = lisser(n, faces, zero, 6)
        bras = lisser(weights(ob)[:, ARMS].sum(1)[:, None], faces, zero, 6)[:, 0]
        champs = []
        for s in "lr":
            e, g = j["upperarm_" + s][0], np.sign(j["upperarm_" + s][0][0])
            champs.append(lambda v, e=e, g=g: np.where(v[:, 0] * g > 0.05, np.minimum((v - e - [g * 0.012, 0, 0]) @ np.array([g * 0.94, 0, -0.34]), 0.12 * (bras - 0.35)), -0.1))
        champs.append(lambda v: 0.04 * n[:, 1] + v[:, 1] + 0.005)
        out = []
        pris = np.zeros(len(v), bool)
        for c in champs:
            f = c(v)
            for _ in range(8):
                x, y = f[a[:, 0]], f[a[:, 1]]
                k = np.flatnonzero((x * y < 0) & (np.minimum(np.abs(x), np.abs(y)) > 1e-6))
                if not len(k):
                    break
                t = x[k] / (x[k] - y[k])
                proche = np.where(t < 0.5, a[k, 0], a[k, 1])
                loin_ = np.minimum(t, 1 - t)
                vu = set()
                for i in np.argsort(loin_):
                    p = proche[i]
                    if p in vu:
                        continue
                    vu.add(p)
                    q = v[a[k[i], 0]] * (1 - t[i]) + v[a[k[i], 1]] * t[i]
                    if not pris[p]:
                        v[p] = q
                    f[p] = 0
            pris |= f == 0
            out.append(f)
        # Puis chaque ligne de couture se lisse, d'un point à l'autre
        tri = np.array(faces)
        num = (out[2][tri].mean(1) > 0) * 1
        for k, f in enumerate(out[:2] if self.bras else []):
            num = np.where(f[tri].mean(1) > 0, 2 + k, num)
        e = np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1)
        o = np.lexsort((e[:, 1], e[:, 0]))
        e, q = e[o], np.tile(np.arange(len(tri)), 3)[o]
        k = np.flatnonzero((e[1:] == e[:-1]).all(1))
        e, q = e[k], np.stack([q[k], q[k + 1]], 1)
        # Un triangle pris entre deux côtés de la couture passe de l'autre côté : sinon il fait une dent
        for _ in range(12):
            autre = np.zeros(len(tri))
            np.add.at(autre, q.ravel(), np.repeat(num[q[:, 0]] != num[q[:, 1]], 2))
            t = np.flatnonzero(autre >= 2)
            if not len(t):
                break
            t = t[_ % 2 :: 2] if len(t) > 1 else t
            for i in t:
                v_ = num[q[(q == i).any(1)]].ravel()
                v_ = v_[v_ != num[i]]
                if len(v_):
                    num[i] = np.bincount(v_).argmax()
        self.num, self.cotes = num, (e, q)
        v = self.lignes(v, faces)
        move(ob, v)

    def lignes(self, v, faces):
        """Lisse les lignes de couture, et le tissu tout près."""
        (e, q), num = self.cotes, self.num
        a_, b_ = num[q[:, 0]], num[q[:, 1]]
        manche, cote = e[(a_ != b_) & (np.maximum(a_, b_) > 1)], e[(a_ != b_) & (np.maximum(a_, b_) < 2)]
        deg = np.bincount(np.concatenate([manche, cote]).ravel(), minlength=len(v))
        fixe = np.zeros(len(v), bool)
        for e in (manche, cote):  # le tour des manches d'abord : les côtés s'y arrêtent
            d = np.bincount(e.ravel(), minlength=len(v))
            ici = (d == 2) & ~fixe
            for tour in range(40):
                m = np.zeros_like(v)
                np.add.at(m, e[:, 0], v[e[:, 1]])
                np.add.at(m, e[:, 1], v[e[:, 0]])
                v[ici] += (m[ici] / 2 - v[ici]) * (0.5 if tour % 2 == 0 else -0.3)
            fixe |= d > 0
        pres = np.zeros(len(v), bool)
        for f in faces:
            if deg[f].any():
                pres[f] = True
        v = lisser(v, faces, np.where(pres & (deg == 0), 0.0, 1.0), 6)
        return v

    def patron(self, ob):
        """Met à plat : devant, dos, deux manches. Les places restent en mètres dans une couche `patron`."""
        trianguler(ob)
        j = self.j
        epaule = {s: j["upperarm_" + s] for s in "lr"}
        self.droites(ob, j)

        def panneau(m, n):
            return self.num.copy()

        def coupes(bm, num):
            out = []
            for t in boucles(bm):
                m = np.mean([v.co for v in t], 0)
                for k, s in enumerate("lr"):
                    a, b = epaule[s]
                    if abs(m[0]) > 0.19 and m[0] * a[0] > 0:
                        sous = np.array([0, 0.25, -1.0])
                        q = lambda v: np.array(v.co)
                        fin = [min(t, key=lambda v: -q(v) @ sous)]
                        cousu = [v for v in bm.verts if (2 + k) in {num[f.index] for f in v.link_faces} and {num[f.index] for f in v.link_faces} & {0, 1}]
                        if not cousu:
                            continue
                        dep = [max(cousu, key=lambda v: (q(v) - a) @ sous)]
                        # La couture court sous le bras
                        def cout(p):
                            p = np.array(p)
                            _, axe = sur_le_bras(p[None], j, s)
                            r = p - axe[0]
                            r /= max(np.linalg.norm(r), 1e-6)
                            return 3 * (1 - r @ (sous / np.linalg.norm(sous)))
                        out += chemin(bm, dep, fin, cout)
            return out

        def haut(k):
            if k < 2:
                return (0, 0, 1)
            a, b = epaule["lr"[int(k) - 2]]
            return a - j["lowerarm_" + "lr"[int(k) - 2]][1]
        uv, num, vert, tri = deplier(ob, panneau, coupes, haut)
        # La hauteur d'un point, sur une manche, est sa vraie place le long du bras : une bande se rejoint à la couture
        q, zero = points(ob), np.zeros(len(ob.data.vertices))
        for k, s in enumerate("lr"):
            l = np.unique(tri[num == 2 + k])
            if not len(l):
                continue
            t = lisser(sur_le_bras(q, j, s)[0][:, None], [list(p.vertices) for p in ob.data.polygons], zero, 40, 0.5)[vert[l], 0]  # le coude s'arrondit
            a, b = (np.linalg.norm(j[o + s][1] - j[o + s][0]) for o in ("upperarm_", "lowerarm_"))
            y = -np.where(t < 1, a * t, a + b * (t - 1))
            la = t > 0.3
            y += np.mean(uv[l, 1][la] - y[la])
            uv[l, 1] += (y - uv[l, 1]) * smooth(0.02, 0.30, t)
        me = ob.data
        me.uv_layers[0].data.foreach_set("uv", uv.astype(np.float32).ravel())
        if "piece" in me.attributes:
            me.attributes.remove(me.attributes["piece"])
        a = me.attributes.new("piece", "INT", "FACE")
        a.data.foreach_set("value", num.astype(np.int32))

    def tomber(self, ob, tenu, images=40, raide=0.4, grandir=0.0, fin=0, masse=0.25, tension=15, graine=3, doux=5):
        """Le tissu tombe. `tenu` : ce qui ne bouge pas, de 0 à 1. `grandir` : du tissu en plus, qui fait des plis."""
        if fin:
            m = ob.modifiers.new("fin", "SUBSURF")
            m.levels = m.render_levels = fin
            m.uv_smooth = "PRESERVE_BOUNDARIES"
            apply(ob)
        # Un rien de désordre, large : sinon tout se plie pareil à gauche et à droite
        q = points(ob)
        r = np.random.default_rng(graine)
        d = sum(np.sin(q @ (lambda u: u / np.linalg.norm(u))(r.normal(size=3)) * 2 * np.pi / l + r.uniform(0, 6)) for l in (0.11, 0.15, 0.19, 0.26))
        move(ob, q + normals(ob) * (0.0011 * d * (1 - np.clip(tenu(q), 0, 1)))[:, None])
        g = ob.vertex_groups.new(name="pin")
        k = np.clip(tenu(points(ob)), 0, 1)
        for i in np.flatnonzero(k > 0.01):
            g.add([int(i)], float(k[i]), "REPLACE")
        for other in self.under:
            if not any(m.type == "COLLISION" for m in other.modifiers):
                other.modifiers.new("hit", "COLLISION")
                other.collision.thickness_outer = 0.003
                other.collision.cloth_friction = 14
        m = ob.modifiers.new("cloth", "CLOTH")
        s = m.settings
        s.quality, s.mass, s.air_damping = 8, masse, 3
        s.tension_stiffness = s.compression_stiffness = tension
        s.shear_stiffness, s.bending_stiffness = tension / 3, raide
        s.vertex_group_mass, s.pin_stiffness = "pin", 1
        s.shrink_min = -grandir
        m.collision_settings.distance_min = 0.003
        m.collision_settings.collision_quality = 3
        sc = bpy.context.scene
        sc.frame_start, sc.frame_end = 1, images
        m.point_cache.frame_start, m.point_cache.frame_end = 1, images
        for f in range(1, images + 1):
            sc.frame_set(f)
        apply(ob)
        sc.frame_set(1)
        ob.vertex_groups.remove(ob.vertex_groups["pin"])
        # Le tissu simulé plisse à la taille de ses mailles : on n'en garde que les vrais plis, puis on arrondit
        q = points(ob)
        faces = [list(p.vertices) for p in ob.data.polygons]
        move(ob, lisser(q, faces, np.maximum(bordure(faces, len(q)) * 0.7, 0.4 * np.clip(tenu(q), 0, 1)), doux, 0.5))
        q = points(ob)
        dos = smooth(0.07, 0.03, np.abs(q[:, 0])) * (normals(ob)[:, 1] > 0) * smooth(1.40, 1.32, q[:, 2])
        q = lisser(tendre(q, faces, dos, 60), faces, 1 - dos, 25, 0.5)  # la couture du corps de base ne marque pas le dos
        q = self.bas_droit(q, faces)
        move(ob, q)
        self.patron(ob)  # à plat de nouveau : les points ont bougé, et une rayure doit rester droite
        # Le maillage du jeu : celui-ci, avant qu'on le divise. Réduit après coup, il ébrécherait les coutures
        leger = copie(ob)
        m = ob.modifiers.new("fin", "SUBSURF")
        m.levels = m.render_levels = 1
        m.uv_smooth = "PRESERVE_BOUNDARIES"
        apply(ob)
        q, v = points(leger), points(ob)[: len(leger.data.vertices)]
        assert np.linalg.norm(q - v, axis=1).max() < 0.02
        move(leger, self.lignes(v, [list(p.vertices) for p in leger.data.polygons]))  # la division les a bougées
        return leger

    def bas_droit(self, q, faces):
        """Le bas du vêtement fait une courbe douce : il ne rebique pas au milieu du dos, où le maillage est serré."""
        L = min(tours(np.array([[f[0], f[i], f[i + 1]] for f in faces for i in range(1, len(f) - 1)])), key=lambda b: q[b][:, 2].mean())
        p = q[L]
        c = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1)
        s = np.r_[0, np.cumsum(c)]
        d = np.abs(np.subtract.outer(s[:-1], s[:-1]))
        w = np.exp(-((np.minimum(d, s[-1] - d) / 0.045) ** 2)) * (c + np.roll(c, 1))[None]
        va = (w / w.sum(1, keepdims=True)) @ p - p
        va[:, :2] *= 0.7
        d = np.linalg.norm(q[:, None] - p[None], axis=2)
        k = d.argmin(1)
        return q + va[k] * smooth(0.075, 0.0, d.min(1))[:, None]

    def lire(self, ob, sq):
        """Ce que les autres fichiers emploient : points, triangles, places à plat, poids, numéro de pièce."""
        trianguler(ob)
        me = ob.data
        uv = np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers[0].data.foreach_get("uv", uv)
        vert = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", vert)
        num = np.empty(len(me.polygons), np.int32)
        me.attributes["piece"].data.foreach_get("value", num)
        w, q, f = poids(sq, ob), points(ob), vert.reshape(-1, 3)
        # Le bas pend d'un seul tenant : il ne se partage pas d'un coup entre les deux cuisses
        haut = smooth(self.j["spine_03"][0][2] - 0.10, self.j["spine_03"][0][2] - 0.25, q[:, 2]) * (np.abs(q[:, 0]) < 0.24)
        w = lisser(w, f, 1 - haut, 90)
        # La manche tient au bras : si le buste la retient trop loin de l'épaule, elle s'écrase dès que le bras se lève
        buste = [i for i, n in enumerate(OS) if n.startswith(("spine", "pelvis", "ventre", "clavicle"))]
        manche = np.isin(np.arange(len(q)), f[num >= 2])
        for s in "lr":
            e = OS.index("upperarm_" + s)
            t, _ = sur_le_bras(q, self.j, s)
            k = smooth(0.10, 0.62, t) * (q[:, 0] * self.j["upperarm_" + s][0][0] > 0) * manche
            d = w[:, buste] * k[:, None]
            w[:, buste] -= d
            w[:, e] += d.sum(1)
        w = lisser(w, f, 1 - smooth(0.17, 0.22, np.abs(q[:, 0])) * smooth(self.j["spine_03"][0][2] - 0.12, self.j["spine_03"][0][2], q[:, 2]), 12)
        return {"v": q, "f": f, "uv": uv.reshape(-1, 3, 2).astype(float), "w": w / w.sum(1, keepdims=True), "piece": num}


def affiner(v, j):
    """Une manche à poignet serré blouse en tombant : l'avant-bras reprend de l'aisance, sans quoi il a l'air gonflé."""
    v = v.copy()
    for s in "lr":
        t, axe = sur_le_bras(v, j, s)
        ici = (v[:, 0] * j["upperarm_" + s][0][0] > 0) & (np.abs(v[:, 0]) > 0.25) & (np.linalg.norm(v - axe, axis=1) < 0.12)
        k = np.interp(t, [0.45, 0.8, 1.05, 1.3, 1.55, 1.75], [1, 0.93, 0.87, 0.82, 0.84, 1])
        v = np.where(ici[:, None], axe + (v - axe) * k[:, None], v)
    return v


def bordure(faces, n):
    """1 aux points des bords ouverts."""
    e = np.concatenate([[f[i], f[(i + 1) % len(f)]] for f in faces for i in range(len(f))]).reshape(-1, 2)
    e, k = np.unique(np.sort(e, 1), axis=0, return_counts=True)
    out = np.zeros(n)
    out[e[k == 1].ravel()] = 1
    return out


def tendre(v, faces, ou, tours=120):
    """Là où `ou` le dit, le dos sort jusqu'à la moyenne de ses voisins, et ne rentre jamais."""
    v = v.copy()
    for _ in range(tours):
        d = lisser(v, faces, np.zeros(len(v)), 1, 1.0)[:, 1] - v[:, 1]
        v[:, 1] += np.maximum(d, 0) * ou
    return v


def ronde(ob, tours=20):
    """Les emmanchures d'un gilet, coupées dans les mailles, redeviennent des courbes."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    lots = sorted(boucles(bm), key=len)
    for t in lots:
        if abs(np.mean([v.co.x for v in t])) > 0.1 and len(t) < 12:
            bmesh.ops.contextual_create(bm, geom=t)
        elif abs(np.mean([v.co.x for v in t])) > 0.1:
            vois = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in t}
            for _ in range(tours):
                neuf = {v: v.co * 0.5 + sum((k.co for k in q), Vector()) / len(q) * 0.5 for v, q in vois.items() if q}
                for v, c in neuf.items():
                    v.co = c
    bm.to_mesh(ob.data)
    bm.free()


def echancrer(ob, j):
    """Un débardeur : les emmanchures et l'encolure sont creusées dans le tissu, il ne reste que deux bretelles."""
    cou = j["neck_01"][0]

    def champ(p):
        x, z = abs(p.x), p.z
        dos = p.y > 0.0
        # Le bras : le bord de la bretelle, qui file vers l'aisselle
        t = min(max((cou[2] - 0.055 - z) / 0.155, 0), 1)
        bras = x - (0.124 + 0.075 * t ** 2.2) if z > cou[2] - 0.215 else -0.05
        # Le cou : un creux rond, plus bas devant
        fond = cou[2] - (0.045 if dos else 0.115)
        large = 0.074
        r = min(x / large, 1)
        return max(bras, z - (fond + 0.20 * (1 - math.sqrt(1 - r * r))) if x < large else -0.05 if z < fond else min(large - x, 0) - 1e-4)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    f = {v: champ(v.co) for v in bm.verts}
    for e in list(bm.edges):
        a, b = e.verts
        if f[a] * f[b] < 0:
            u, v, x, y = a, b, 0.0, 1.0
            for _ in range(14):
                m = (x + y) / 2
                if champ(a.co.lerp(b.co, m)) * f[a] > 0: x = m
                else: y = m
            t = (x + y) / 2
            if t < 0.12: f[a] = 0
            elif t > 0.88: f[b] = 0
            else:
                n = bmesh.utils.edge_split(e, a, t)[1]
                f[n] = 0
    bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 3])
    # Une face qui passe d'un côté à l'autre est recoupée par ses points du bord
    ote = [q for q in bm.faces if sum(f.get(v, 0) for v in q.verts) > 0]
    bmesh.ops.delete(bm, geom=ote, context="FACES")
    # Les morceaux égarés s'en vont
    vu, lots = set(), []
    for q in bm.faces:
        if q in vu: continue
        pile, lot = [q], []
        vu.add(q)
        while pile:
            a = pile.pop()
            lot.append(a)
            for e in a.edges:
                for b in e.link_faces:
                    if b not in vu:
                        vu.add(b)
                        pile.append(b)
        lots.append(lot)
    lots.sort(key=len)
    bmesh.ops.delete(bm, geom=[q for l in lots[:-1] for q in l], context="FACES")
    for t in boucles(bm):
        if np.mean([v.co.z for v in t]) < cou[2] - 0.3: continue
        vois = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in t}
        for _ in range(24):
            neuf = {v: v.co * 0.5 + sum((k.co for k in q), Vector()) / len(q) * 0.5 for v, q in vois.items() if len(q) == 2}
            for v, c in neuf.items():
                v.co = c
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.is_boundary], dist=0.0015)
    bm.to_mesh(ob.data)
    bm.free()


def copie(ob):
    c = ob.copy()
    c.data = ob.data.copy()
    bpy.context.collection.objects.link(c)
    return c


# ---- Les coupes. `bord` : la hauteur du bord-côte qui serre le bas, `poignet` : celle des poignets (part de l'avant-bras).
COUPES = {
    # Tee-shirt : ras du cou, coupe droite
    "tshirt": dict(manche=0.70, ourlet=0.095, aise=0.019, aise_bras=0.30, col=0.0, pente=0.70, plis=0.015, raide=3),
    # Marinière : col bateau, manches trois quarts passées
    "bateau": dict(manche=1.72, ourlet=0.085, aise=0.016, aise_bras=0.20, col=-0.012, pente=0.40, plis=0.02, raide=3),
    # Sweat à capuche : large, il blouse sur le bord-côte
    "capuche": dict(manche=1.93, ourlet=0.10, aise=0.031, tube=(0.065, 0.047, 0.038), col=0.006, pente=0.62, plis=0.035, raide=9, bord=0.058, poignet=0.20, masse=0.4),
    # Le même, ouvert par une fermeture
    "zippe": dict(manche=1.93, ourlet=0.10, aise=0.031, tube=(0.065, 0.047, 0.038), col=0.006, pente=0.62, plis=0.035, raide=9, bord=0.058, poignet=0.20, masse=0.4),
    # Le même, ras du cou
    "sweat": dict(manche=1.93, ourlet=0.10, aise=0.031, tube=(0.065, 0.047, 0.038), col=0.0, pente=0.70, plis=0.035, raide=9, bord=0.058, poignet=0.20, masse=0.4),
    # Veste zippée, col montant
    "veste": dict(manche=1.95, ourlet=0.10, aise=0.026, tube=(0.063, 0.046, 0.038), col=0.010, pente=0.60, plis=0.025, raide=7, bord=0.045, poignet=0.15, masse=0.3),
    # Chemise d'été : ample, droite, manches courtes et larges
    "chemise": dict(manche=0.74, ourlet=0.10, aise=0.028, aise_bras=0.52, droit=1.0, col=0.004, pente=0.85, plis=0.018, raide=4),
    # La même à manches longues, un poignet boutonné
    "chemise-longue": dict(manche=1.93, ourlet=0.10, aise=0.026, tube=(0.062, 0.046, 0.038), droit=0.9, col=0.004, pente=0.72, plis=0.020, raide=5, poignet=0.16),
    # Polo : comme la chemise, plus près du corps, un bord-côte au bout des manches
    "polo-court": dict(manche=0.74, ourlet=0.095, aise=0.021, aise_bras=0.34, droit=0.6, col=0.004, pente=0.78, plis=0.016, raide=4),
    "polo-long": dict(manche=1.93, ourlet=0.095, aise=0.021, tube=(0.060, 0.045, 0.037), droit=0.6, col=0.004, pente=0.70, plis=0.018, raide=4, poignet=0.20),
    # Débardeur : près du corps, deux bretelles
    "marcel": dict(manche=0.62, ourlet=0.085, aise=0.012, aise_bras=0.12, droit=0.55, col=0.004, pente=0.70, plis=0.010, raide=3),
    # Gilet sans manches, par-dessus un tee-shirt
    "gilet": dict(manche=0, ourlet=0.075, aise=0.030, droit=0.95, col=0.012, pente=0.56, plis=0.012, raide=12, bord=0.02),
    # Sous la doudoune : un tee-shirt à manches longues
    "sous": dict(manche=1.93, ourlet=0.02, aise=0.012, aise_bras=0.18, col=0.0, pente=0.70, plis=0.02, raide=3),
    # Doudoune sans manches
    "doudoune": dict(manche=0, ourlet=0.07, aise=0.036, droit=1.0, col=0.014, pente=0.55, plis=0.0, raide=20, bord=0.02),
}


def faire(nom, out, sq):
    p = dict(COUPES[nom])
    plis, raide, bord, poignet, masse = p.pop("plis"), p.pop("raide"), p.pop("bord", 0), p.pop("poignet", 0), p.pop("masse", 0.25)
    c = Tailleur(sq)
    c.bras = p["manche"] > 0
    b = c.bermuda()
    trianguler(b)
    c.under.append(b)
    ob = c.coque(**p)
    if nom.startswith("chemise") or nom.startswith("polo"):  # le col s'ouvre en V
        z = c.j["neck_01"][0][2]
        c.encoche(ob, z + ENCOCHE[0], z + ENCOCHE[1], ENCOCHE[2])
    if nom == "marcel":
        echancrer(ob, c.j)
        c.bras = False
    c.patron(ob)
    J, bas, manche = c.j, points(ob)[:, 2].min(), p["manche"]
    cou = J["neck_01"][0]
    q = points(ob)
    if bord:  # le bas serre : le tissu rentre d'un coup, et blouse au-dessus
        k = smooth(bas + bord + 0.016, bas + bord - 0.004, q[:, 2])
        ici = q[:, 2] < bas + bord
        m = (q[ici].min(0) + q[ici].max(0)) / 2
        q = q - (q - m) * [1, 1, 0] * (0.085 * k)[:, None]
    if poignet:
        for s in "lr":
            t, axe = sur_le_bras(q, J, s)
            ici = np.abs(q[:, 0]) > 0.25
            k = smooth(manche - poignet - 0.05, manche - poignet + 0.01, t) * ici * (q[:, 0] * J["upperarm_" + s][0][0] > 0)
            r = q - axe
            l = np.linalg.norm(r, axis=1, keepdims=True)
            q = q + r / np.maximum(l, 1e-6) * (np.minimum(l, 0.0375) - l) * k[:, None]
    move(ob, q)
    repos = {}

    def tenu(q):
        k = smooth(0.125, 0.045, np.linalg.norm((q - cou - [0, 0, 0.01]) * [0.9, 1, 1.0], axis=1))
        if bord:
            k = np.maximum(k, smooth(bas + bord + 0.006, bas + bord - 0.004, q[:, 2]))
        if nom == "marcel":  # les bretelles et le tour des bras restent en place
            k = np.maximum(k, smooth(cou[2] - 0.20, cou[2] - 0.10, q[:, 2]))
        if manche > 1:
            for s in "lr":
                t, _ = sur_le_bras(q, J, s)
                h = poignet or 0.04
                k = np.maximum(k, smooth(manche - h - 0.03, manche - h + 0.02, t) * (np.abs(q[:, 0]) > 0.25))
        return k
    leger = c.tomber(ob, tenu, 40, raide, plis, 0, masse)
    d = c.lire(ob, sq)
    l = c.lire(leger, sq)
    if poignet:
        d["v"], l["v"] = affiner(d["v"], J), affiner(l["v"], J)
    np.savez(f"{out}/{nom}_fin.npz", **d)
    np.savez(f"{out}/{nom}.npz", **l, **{k: np.float64(x) for k, x in dict(bas=bas, bord=bord, poignet=poignet, manche=manche).items()})
    print(nom, "fin", len(d["f"]), "léger", len(l["f"]), "triangles", flush=True)


if __name__ == "__main__":
    out, noms = sys.argv[1], sys.argv[2:] or list(COUPES)
    os.makedirs(out, exist_ok=True)
    sq = Squelette()
    for n in noms:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        faire(n, out, sq)

"""Coupe les vêtements du lanceur, chacun à part du corps : blender -b -P habits.py -- dossier
Le polo et le bermuda sont taillés dans une surface qui suit le corps, élargis comme de vrais vêtements, puis mis à plat
comme un patron pour être peints. Leur tombé et leur mouvement viennent ensuite de tissu.py, les cols et les ourlets de
couture.py. Rend polo.npz et bermuda.npz : v, f, w (poids sur les os), uv et uf (le patron, en mètres, et ses triangles)."""
import heapq, math, os, sys
import bpy  # d'abord : il amène les autres
import bmesh
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import perso
import corps
from squelette import NUM, OS, Squelette
from atelier import ARMS, NAMES, Tailor, apply, index, normals, piece, points, move, rest, smooth, weights


ENCOCHE = (-0.038, -0.122, 0.026)  # le col ouvert, sous la base du cou : haut, pointe, demi-largeur


def finir(ob, tours=1):
    m = ob.modifiers.new("fin", "SUBSURF")
    m.levels = m.render_levels = tours
    return apply(ob)


def trianguler(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="SHORT_EDGE")
    bm.to_mesh(ob.data)
    bm.free()


def lisser(v, faces, garde, tours=10, k=0.5):
    """Lisse les points sauf ceux de `garde` (0 à 1)."""
    n = len(v)
    a = np.concatenate([[f[i], f[(i + 1) % len(f)]] for f in faces for i in range(len(f))]).reshape(-1, 2)
    a = np.unique(np.sort(a, 1), axis=0)
    deg = np.bincount(a.ravel(), minlength=n)[:, None]
    v = v.copy()
    for _ in range(tours):
        s = np.zeros_like(v)
        np.add.at(s, a[:, 0], v[a[:, 1]])
        np.add.at(s, a[:, 1], v[a[:, 0]])
        v += (s / np.maximum(deg, 1) - v) * (k * (1 - garde))[:, None]
    return v


class Couture(Tailor):
    def __init__(self, sq):
        self.sq = sq
        flesh = piece("corps", sq.v[:perso.BODY], [[i for i, _ in f] for f in corps.base()[2]["body"]], corps.rig()[2][:perso.BODY], None)
        super().__init__(sq.v, flesh)

    def polo(self, manche=0.62, ourlet=0.105, aise=0.017):
        ob, j, s = self.cloth("polo", None), self.j, self.size
        bras = [n for n in ("upperarm_", "lowerarm_", "hand_")]
        for side in "lr":
            a, b = j["upperarm_" + side]
            self.cut(ob, a + (b - a) * manche, b - a, [n + side for n in bras])
        z = j["pelvis"][0][2] + 0.035 * s
        self.cut(ob, (0, 0, z), (0, 0, -1))
        cou = j["neck_01"][0]
        self.cut(ob, cou + np.array([0, 0, 0.012]) * s, (0, -0.62, 1), ["neck_01", "head", "spine_03", "clavicle_l", "clavicle_r"])
        v, n, w = points(ob), normals(ob), weights(ob)
        arm = w[:, ARMS].sum(1)
        bas = smooth(j["spine_03"][0][2] + 0.05, z, v[:, 2])
        col = 1 - smooth(0.05, 0.13, np.linalg.norm((v - cou) * [1, 1, 1.2], axis=1))
        v = v + n * (aise * (0.45 + 0.55 * bas) * (1 - 0.75 * col) * s)[:, None]
        for side in "lr":  # la manche s'évase, elle ne serre pas le bras
            a, b = j["upperarm_" + side]
            d = (b - a) / np.linalg.norm(b - a)
            t = (v - a) @ d / np.linalg.norm(b - a)
            axe = a + np.outer(t * np.linalg.norm(b - a), d)
            k = arm * (v[:, 0] * a[0] > 0) * smooth(0.12, manche, t)
            r = v - axe
            v = v + r * (0.24 * k)[:, None] + np.array([0, 0, -0.012]) * k[:, None]
        v = self.straight(v, arm, z, 0.92)
        move(ob, v)
        self.lengthen(ob, z, (ourlet + 0.035) * s, steps=5)
        self.suit(ob, z)
        finir(ob)
        self.arrondir(ob, z, j)
        self.encoche(ob, cou[2] + ENCOCHE[0], cou[2] + ENCOCHE[1], ENCOCHE[2])
        return ob

    def encoche(self, ob, haut, bas, demi):
        """L'ouverture du col, en V : la pointe à la hauteur `bas`, large de deux fois `demi` à la hauteur `haut`."""
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        k = demi / (haut - bas)
        ici = lambda c: c.y < -0.03 and c.z > bas - 0.03 and abs(c.x) < 0.06
        for s in (1, -1):
            f = [f for f in bm.faces if ici(f.calc_center_median())]
            geom = list({e for q in f for e in (*q.verts, *q.edges)}) + f
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector((0, 0, bas)), plane_no=Vector((s, 0, -k)).normalized())
        c = [(f, f.calc_center_median()) for f in bm.faces]
        bmesh.ops.delete(bm, geom=[f for f, m in c if ici(m) and m.z > bas and abs(m.x) < (m.z - bas) * k], context="FACES")
        pres = [v for v in bm.verts if ici(v.co) and v.co.z > bas - 0.01 and abs(abs(v.co.x) - max(0.0, v.co.z - bas) * k) < 0.0045]
        for v in pres:  # tout ce qui frôle le bord s'y pose : pas de mailles minuscules
            v.co.x = math.copysign(max(0.0, v.co.z - bas) * k, v.co.x) if v.co.z > bas + 0.002 else v.co.x
        bmesh.ops.remove_doubles(bm, verts=[v for v in pres if v.is_boundary], dist=0.006)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.001)
        bm.to_mesh(ob.data)
        bm.free()

    def suit(self, ob, z):
        """Sous la ceinture, le tissu suit les hanches."""
        q = points(ob)
        low = np.flatnonzero(q[:, 2] < z - 0.002)
        new = self.nearest(q[low], False)
        for g in ob.vertex_groups:
            g.remove(low.tolist())
        for i in np.flatnonzero(new.max(0) > 0.01):
            g = ob.vertex_groups.get(NAMES[i]) or ob.vertex_groups.new(name=NAMES[i])
            for a, k in zip(low, new[:, i]):
                if k > 0.01:
                    g.add([int(a)], float(k), "REPLACE")

    def arrondir(self, ob, z, j):
        v = points(ob)
        faces = [list(p.vertices) for p in ob.data.polygons]
        garde = np.where(v[:, 2] > j["neck_01"][0][2] - 0.03, 0.9, 0.0)
        bord = np.zeros(len(v), bool)
        count = {}
        for f in faces:
            for a, b in zip(f, f[1:] + f[:1]):
                count[(min(a, b), max(a, b))] = count.get((min(a, b), max(a, b)), 0) + 1
        for (a, b), k in count.items():
            if k == 1:
                bord[a] = bord[b] = True
        garde[bord] = np.maximum(garde[bord], 0.8)
        move(ob, lisser(v, faces, garde, 6, 0.45))

    def bermuda(self, long=0.9, aise=0.013, ceinture=0.045):
        ob, j, s = self.cloth("bermuda", None), self.j, self.size
        self.drop(ob, [n for n in NAMES if index(n) in ARMS])
        z = j["pelvis"][0][2] + ceinture * s
        self.cut(ob, (0, 0, z), (0, -0.2, 1))  # sous le ventre, la ceinture descend devant
        for side in "lr":
            a, b = j["thigh_" + side]
            self.cut(ob, a + (b - a) * long, (b - a) * [0.4, 0.4, 1], ["thigh_" + side, "calf_" + side, "foot_" + side, "ball_" + side])
        v, n = points(ob), normals(ob)
        d = np.clip((z - v[:, 2]) / (z - v[:, 2].min()), 0, 1)
        entre = smooth(0.0, 0.05 * s, np.abs(v[:, 0]))
        v = v + n * [1, 1, 0.25] * ((0.005 + aise * smooth(0.02, 0.4, d)) * (0.3 + 0.7 * entre) * s)[:, None]
        for side in "lr":  # les jambes du bermuda tombent droit : larges en bas
            a, b = j["thigh_" + side]
            on = smooth(0.0, 0.03, v[:, 0] * (1 if side == "l" else -1))
            t = np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.2)
            axe = a + np.outer(t, b - a)
            k = on * smooth(0.25, long, t)
            v = v + (v - axe) * [1, 1, 0] * (0.3 * k)[:, None]
        move(ob, v)
        finir(ob, 2)
        self.arrondir(ob, z, {"neck_01": [np.array([0, 0, 9.0])]})
        return ob


# ---- Le patron : mettre le tissu à plat

def chemin(bm, depart, arrivee, cout):
    """Les mailles à découper pour aller de `depart` à `arrivee` au plus près d'une ligne."""
    loin, d_ou, tas = {}, {}, []
    for v in depart:
        loin[v.index] = 0
        tas.append((0.0, v.index))
    but = {v.index for v in arrivee}
    heapq.heapify(tas)
    while tas:
        d, i = heapq.heappop(tas)
        if d > loin[i]:
            continue
        if i in but:
            out = []
            while i in d_ou:
                out.append(d_ou[i][1])
                i = d_ou[i][0]
            return out
        for e in bm.verts[i].link_edges:
            j = e.other_vert(bm.verts[i])
            n = d + e.calc_length() * (0.02 + cout((bm.verts[i].co + j.co) / 2))
            if n < loin.get(j.index, 1e9):
                loin[j.index], d_ou[j.index] = n, (i, e)
                heapq.heappush(tas, (n, j.index))
    return []


def boucles(bm):
    """Les bords ouverts, un par ouverture."""
    reste, out = {e for e in bm.edges if e.is_boundary}, []
    while reste:
        pile, tour = [next(iter(reste))], set()
        while pile:
            e = pile.pop()
            if e in reste:
                reste.discard(e)
                tour.update(e.verts)
                pile += [k for v in e.verts for k in v.link_edges if k in reste]
        out.append(list(tour))
    return out


def entieres(bm, num):
    """Chaque pièce d'un seul tenant : un morceau égaré rejoint la pièce qui le touche."""
    vois = [[k.index for e in f.edges for k in e.link_faces if k is not f] for f in bm.faces]
    vu, lots = np.zeros(len(num), bool), {}
    for i in range(len(num)):
        if not vu[i]:
            pile, lot = [i], []
            vu[i] = True
            while pile:
                a = pile.pop()
                lot.append(a)
                for b in vois[a]:
                    if not vu[b] and num[b] == num[i]:
                        vu[b] = True
                        pile.append(b)
            lots.setdefault(int(num[i]), []).append(lot)
    num = num.copy()
    file = []
    for k, l in lots.items():
        l.sort(key=len)
        for lot in l[:-1]:
            num[lot] = -1
            file += lot
    while file:
        reste = []
        for i in file:
            v = [int(num[j]) for j in vois[i] if num[j] >= 0]
            if v:
                num[i] = max(set(v), key=v.count)
            else:
                reste.append(i)
        file = reste
    return num


def deplier(ob, panneau, coupes, haut):
    """Met le vêtement à plat. `panneau(centre, normale)` : le numéro de la pièce de chaque face. `coupes(bm, pieces)` : autres
    lignes de couture. `haut(numero)` : la direction qui doit rester vers le haut. Rend les places (mètres) et les pièces."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    num = panneau(np.array([f.calc_center_median() for f in bm.faces]), np.array([f.normal for f in bm.faces]))
    # Une face isolée dans la pièce d'à côté : elle rejoint ses voisines
    for _ in range(6):
        neuf = num.copy()
        for f in bm.faces:
            v = [num[k.index] for e in f.edges for k in e.link_faces if k is not f]
            if v and v.count(num[f.index]) <= len(v) / 3:
                neuf[f.index] = max(set(v), key=v.count)
        num = neuf
    num = entieres(bm, num)
    for e in bm.edges:
        e.seam = bool(len(e.link_faces) == 2 and num[e.link_faces[0].index] != num[e.link_faces[1].index])
    for e in coupes(bm, num):
        e.seam = True
    bm.to_mesh(ob.data)
    bm.free()
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    while ob.data.uv_layers:
        ob.data.uv_layers.remove(ob.data.uv_layers[0])
    ob.data.uv_layers.new(name="patron")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    me = ob.data
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2).astype(float)
    tri = np.array([list(p.loop_indices) for p in me.polygons])
    vert = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", vert)
    v = points(ob)
    out = np.zeros_like(uv)
    for k in np.unique(num):
        t = tri[num == k]
        a, b, c = (v[vert[t[:, i]]] for i in range(3))
        p, q, r = (uv[t[:, i]] for i in range(3))
        aire3 = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
        s2 = ((q - p)[:, 0] * (r - p)[:, 1] - (q - p)[:, 1] * (r - p)[:, 0]) / 2
        ech = math.sqrt(aire3.sum() / np.abs(s2).sum())
        miroir = np.sign(s2.sum())
        # La montée du vêtement, dans le plan : moyenne du gradient de la hauteur
        z = v @ np.asarray(haut(k), float)
        za, zb, zc = z[vert[t[:, 0]]], z[vert[t[:, 1]]], z[vert[t[:, 2]]]
        d = 2 * np.where(np.abs(s2) < 1e-12, 1e-12, s2)
        gx = ((zb - za) * (r - p)[:, 1] - (zc - za) * (q - p)[:, 1]) / d
        gy = ((zc - za) * (q - p)[:, 0] - (zb - za) * (r - p)[:, 0]) / d
        g = np.array([(gx * aire3).sum(), (gy * aire3).sum()])
        if miroir < 0:
            uv[t.ravel()] *= [-1, 1]
            g[0] *= -1
        g /= np.linalg.norm(g)
        R = np.array([[g[1], -g[0]], [g[0], g[1]]])  # amène g sur (0, 1)
        out[t.ravel()] = uv[t.ravel()] @ R.T * ech
    return out, num, vert, tri


def poids(sq, ob):
    """Les poids du vêtement sur les os du lanceur."""
    q = points(ob)
    w = sq.ventre(sq.vriller(sq.poids(weights(ob)), q), q)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)


def garder(ob, sq, chemin_, patron, places):
    """`places` : le coin bas gauche de chaque pièce du patron, dans une feuille de `patron` mètres de côté."""
    uv, num, vert, tri = ob["_uv"]
    cle, src, U = {}, [], []
    uf = np.zeros_like(tri)
    for k in np.unique(num):
        t = tri[num == k].ravel()
        q = uv[t]
        mn = q.min(0)
        uv[np.unique(t)] += np.array(places[int(k)]) - mn
        taille = q.max(0) - mn
        print("   pièce %d : %.0f x %.0f cm" % (k, *(100 * taille)))
    for i in range(len(tri)):
        for c in range(3):
            l = tri[i, c]
            key = (int(vert[l]), int(num[i]), round(uv[l, 0] * 1e4), round(uv[l, 1] * 1e4))
            if key not in cle:
                cle[key] = len(src)
                src.append(int(vert[l]))
                U.append(uv[l])
            uf[i, c] = cle[key]
    np.savez(chemin_, v=points(ob), f=vert[tri], w=poids(sq, ob), src=np.array(src), uv=np.array(U) / patron, uf=uf, piece=num, patron=patron)
    print("%s : %d points, %d triangles, %d points une fois cousu à plat" % (os.path.basename(chemin_), len(ob.data.vertices), len(tri), len(src)))


if __name__ == "__main__":
    out = sys.argv[sys.argv.index("--") + 1]
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sq = Squelette()
    c = Couture(sq)
    J = sq.J

    b = c.bermuda()
    trianguler(b)
    c.under.append(b)

    def coupes_b(bm, num):
        bords = boucles(bm)
        out_ = []
        bas = sorted(bords, key=lambda t: np.mean([v.co.z for v in t]))[:2]
        milieu = [v for v in bm.verts if any(e.seam for e in v.link_edges)]
        for t in bas:  # la couture de l'entrejambe
            s = 1 if np.mean([v.co.x for v in t]) > 0 else -1
            axe = J["thigh_l" if s > 0 else "thigh_r"]
            fin = [min(t, key=lambda v: abs(v.co.x) + 0.6 * abs(v.co.y - axe[1]))]
            fond = [min(milieu, key=lambda v: v.co.z + 0.5 * abs(v.co.y - axe[1]))]
            out_ += chemin(bm, fond, fin, lambda p: 6 * abs(p.y - axe[1]) + (0.4 if abs(p.x) < 0.004 else 0))
        return out_

    pat = {}
    pat["b"] = deplier(b, lambda m, n: (m[:, 0] > 0).astype(int), coupes_b, lambda k: (0, 0, 1))

    p = c.polo()
    trianguler(p)
    epaule = {s: c.j["upperarm_" + s] for s in "lr"}
    bras = weights(p)[:, ARMS].sum(1)[np.array([list(f.vertices) for f in p.data.polygons])].mean(1)

    def panneau_p(m, n):
        num = np.where(0.25 * n[:, 1] + 6 * (m[:, 1] + 0.005) > 0, 1, 0)  # 0 devant, 1 dos
        for k, s in enumerate("lr"):  # l'emmanchure : un plan qui passe sur l'épaule et sous l'aisselle
            a, g = epaule[s][0], np.sign(epaule[s][0][0])
            pl = (m - a - [g * 0.012, 0, 0]) @ np.array([g * 0.94, 0, -0.34])
            num = np.where((m[:, 0] * g > 0) & (pl > 0) & (bras > 0.35), 2 + k, num)
        return num

    def coupes_p(bm, num):
        out_ = []
        for t in boucles(bm):
            m = np.mean([v.co for v in t], 0)
            for k, s in enumerate("lr"):
                a, b_ = epaule[s]
                if abs(m[0]) > 0.16 and m[0] * a[0] > 0 and m[2] > J["pelvis"][2] + 0.2:
                    d = (b_ - a) / np.linalg.norm(b_ - a)
                    sous = np.array([0, 0, -1.0]) - d * (np.array([0, 0, -1.0]) @ d)
                    sous /= np.linalg.norm(sous)
                    fin = [min(t, key=lambda v: -(np.array(v.co) - a) @ sous)]
                    num_m = [v for v in bm.verts if len({2 + k} & {num[f.index] for f in v.link_faces}) and {num[f.index] for f in v.link_faces} & {0, 1}]
                    num_m = [max(num_m, key=lambda v: (np.array(v.co) - a) @ sous)]
                    out_ += chemin(bm, num_m, fin, lambda p: 8 * abs((np.array(p) - a) @ np.cross(d, sous)))
        return out_

    def haut_p(k):
        if k < 2:
            return (0, 0, 1)
        a, b_ = epaule["lr"[int(k) - 2]]
        return a - b_

    pat["p"] = deplier(p, panneau_p, coupes_p, haut_p)

    class Paquet:
        def __init__(self, ob, uv):
            self.ob, self.uv = ob, uv

        def __getitem__(self, k):
            return self.uv

        data = property(lambda self: self.ob.data)
        vertex_groups = property(lambda self: self.ob.vertex_groups)

    print("bermuda")
    garder(Paquet(b, pat["b"]), sq, out + "/bermuda.npz", 1.0, {0: (0.01, 0.50), 1: (0.01, 0.01)})
    print("polo")
    garder(Paquet(p, pat["p"]), sq, out + "/polo.npz", 1.36, {0: (0.01, 0.62), 1: (0.73, 0.62), 2: (0.01, 0.37), 3: (0.62, 0.37)})

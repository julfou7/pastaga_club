"""Le tissu bouge pour de vrai : une simulation de tout un geste, le corps animé servant d'obstacle.
python tissu.py dossier geste [vetement]   le bermuda d'abord, puis le polo qui tombe par-dessus
Rend les points du vêtement à chaque image ; alleger.py les résume ensuite pour le téléphone.

Chaque point du tissu est tiré par ses voisins (mailles), par des liens plus longs qui l'empêchent de se froisser, et
repoussé par la peau. Les petits pas de temps font la raideur : « Small Steps in Physics Simulation », Macklin 2019."""
import heapq, os, sys, time
import numpy as np
import perso
import corps
from squelette import NUM, OS, PARENT, Squelette, entre
from geste import GESTES, Mains

FPS, PAS = 60, 10
ENTREE, CALME = 80, 40  # images pour passer du repos au début du geste, puis pour que le tissu se pose
G = np.array([0, 0, -9.81], np.float32)


# ---- La forme du tissu

def aretes(f):
    return np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)


def longs(v, a):
    """Pour chaque point et chacun de ses voisins, le point d'après, tout droit : ces liens donnent sa tenue au tissu."""
    n = len(v)
    vois = [[] for _ in range(n)]
    for i, j in a.tolist():
        vois[i].append(j)
        vois[j].append(i)
    out = set()
    for i in range(n):
        for j in vois[i]:
            d = v[j] - v[i]
            d = d / (np.linalg.norm(d) + 1e-9)
            c = [k for k in vois[j] if k != i and k not in vois[i]]
            if not c:
                continue
            e = v[c] - v[j]
            s = (e @ d) / (np.linalg.norm(e, axis=1) + 1e-9)
            m = int(s.argmax())
            if s[m] > 0.75:
                out.add((min(i, c[m]), max(i, c[m])))
    return np.array(sorted(out))


def couleurs(a, n):
    """Des lots où aucun point ne sert deux fois : on peut les corriger d'un coup."""
    pris = [0] * n
    lots = {}
    for k, (i, j) in enumerate(a.tolist()):
        m = pris[i] | pris[j]
        c = 0
        while m >> c & 1:
            c += 1
        pris[i] |= 1 << c
        pris[j] |= 1 << c
        lots.setdefault(c, []).append(k)
    return [np.array(v) for _, v in sorted(lots.items())]


def longes(v, a, cousu):
    """Pour chaque point libre, le point cousu le plus proche et la longueur de tissu qui l'en sépare : il n'ira pas plus
    loin. Sans ces longes, un long pan de tissu s'étire sous son propre poids (Kim 2012, « Long Range Attachments »)."""
    n = len(v)
    vois = [[] for _ in range(n)]
    for (i, j), l in zip(a.tolist(), np.linalg.norm(v[a[:, 0]] - v[a[:, 1]], axis=1).tolist()):
        vois[i].append((j, l))
        vois[j].append((i, l))
    loin, qui = np.full(n, np.inf), np.full(n, -1)
    tas = []
    for i in np.flatnonzero(cousu):
        loin[i], qui[i] = 0, i
        tas.append((0.0, int(i)))
    heapq.heapify(tas)
    while tas:
        d, i = heapq.heappop(tas)
        if d > loin[i]:
            continue
        for j, l in vois[i]:
            if d + l < loin[j]:
                loin[j], qui[j] = d + l, qui[i]
                heapq.heappush(tas, (d + l, j))
    # Le chemin le long des mailles fait des zigzags : la vraie longueur est un peu plus courte
    droit = np.linalg.norm(v - v[qui], axis=1)
    return qui, np.maximum(loin * 0.955, droit).astype(np.float32) * 1.015


def normales(p, f, n=None):
    c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    out = np.zeros((len(p) if n is None else n, 3), np.float32)
    for k in range(3):
        for x in range(3):
            out[:, x] += np.bincount(f[:, k], c[:, x], len(out))
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


def anneau(f, n, m=8):
    """Les voisins de chaque point, complétés par lui-même."""
    vois = [set() for _ in range(n)]
    for a, b, c in f.tolist():
        vois[a] |= {b, c}
        vois[b] |= {a, c}
        vois[c] |= {a, b}
    out = np.repeat(np.arange(n)[:, None], m, 1)
    for i, s in enumerate(vois):
        s = list(s)[:m - 1]
        out[i, 1:1 + len(s)] = s
    return out


# ---- Le corps qui bouge

def avec_entree(sq, g):
    """Le geste, précédé d'un passage en douceur depuis la pose de repos."""
    pas = int(round(1 / FPS / (g["t"][1] - g["t"][0])))
    R, at = {n: r[::pas] for n, r in g["R"].items()}, {n: a[::pas] for n, a in g["at"].items()}
    x = np.clip((np.arange(ENTREE + CALME) - 8) / (ENTREE - 8), 0, 1)
    x = x * x * x * (10 - 15 * x + 6 * x * x)
    loc = {n: R[n][:1] if PARENT[n] is None else np.swapaxes(R[PARENT[n]][:1], -1, -2) @ R[n][:1] for n in OS}
    R0 = {}
    for n in OS:
        d = entre(np.repeat(np.eye(3)[None], len(x), 0), np.repeat(loc[n], len(x), 0), x)
        R0[n] = d if PARENT[n] is None else R0[PARENT[n]] @ d
    at0 = sq.place(R0, sq.J["pelvis"] * (1 - x[:, None]) + at["pelvis"][:1] * x[:, None])
    R = np.stack([np.concatenate([R0[n], R[n]]) for n in OS], 1).astype(np.float32)
    at = np.stack([np.concatenate([at0[n], at[n]]) for n in OS], 1).astype(np.float32)
    J = np.array([sq.J[n] for n in OS], np.float32)
    return R, at - np.einsum("toij,oj->toi", R, J), g["t"][::pas]


class Peau:
    """Des points portés par les os : `a(k)` les rend à l'image k."""

    def __init__(self, q, w, R, T):
        self.R, self.T = R, T
        m = 6
        i = np.argsort(-w, 1)[:, :m]
        k = np.take_along_axis(w, i, 1)
        self.i, self.k, self.q = i, (k / k.sum(1, keepdims=True)).astype(np.float32), q.astype(np.float32)

    def a(self, t):
        M, D = self.R[t][self.i], self.T[t][self.i]
        return np.einsum("nm,nmij,nj->ni", self.k, M, self.q, optimize=True) + np.einsum("nm,nmi->ni", self.k, D)


class Obstacle:
    """Une surface qui repousse le tissu. `zones` : à quel morceau appartient chacun de ses points."""

    def __init__(self, f, n, epais, creux=0.09):
        self.f, self.n, self.ring, self.ep, self.creux, self.epaisseur = f, n, anneau(f, n), epais, creux, None

    def image(self, p0, p1):
        self.p0, self.p1 = p0.astype(np.float32), p1.astype(np.float32)
        self.n0, self.n1 = normales(self.p0, self.f), normales(self.p1, self.f)


def proches(x, p, permis, bloc=1500):
    """Le point de `p` le plus proche de chaque point de `x`, parmi ceux que `permis` autorise."""
    out = np.empty(len(x), np.int64)
    pp = (p * p).sum(1)
    for a in range(0, len(x), bloc):
        y = x[a:a + bloc]
        d = pp[None] - 2 * (y @ p.T)
        d[~permis[a:a + bloc]] = 1e6
        out[a:a + bloc] = d.argmin(1)
    return out


# ---- Le vêtement

def voulu(d, defaut):
    return {**defaut, **d}


class Tissu:
    def __init__(self, v, f, w, attache, libre, tenue=0.05, mou=0.25, colle=0.35, air=1.2):
        """`attache` : ce qui suit les os (0 libre, 1 cousu). `libre` : jusqu'où un point peut s'éloigner de sa place, en mètres."""
        self.f, self.n = f, len(v)
        self.attache, self.libre = attache.astype(np.float32), libre.astype(np.float32)
        a, b = aretes(f), None
        b = longs(v, a)
        # La tenue et le mou peuvent changer d'un endroit à l'autre : un lien prend la moyenne de ses deux bouts
        self.tenue, self.mou = (np.broadcast_to(np.asarray(x, np.float32), (self.n,)) for x in (tenue, mou))
        self.l_a, self.l_b = np.linalg.norm(v[a[:, 0]] - v[a[:, 1]], axis=1).astype(np.float32), np.linalg.norm(v[b[:, 0]] - v[b[:, 1]], axis=1).astype(np.float32)
        self.a, self.b = a, b
        self.lots_a = [self.lot(a, self.l_a, k, 1.0, self.mou) for k in couleurs(a, self.n)]
        self.lots_b = [self.lot(b, self.l_b, k, None, self.tenue) for k in couleurs(b, self.n)]
        self.colle, self.air = colle, air
        self.bouge = np.clip(1 - self.attache, 0, 1)
        self.ancre, self.longe = longes(v, np.concatenate([a, b]), self.attache > 0.9)
        self.v, self.ramasse = v, None

    def ramasser(self, combien, quand):
        """Le tissu se ramasse dans sa hauteur : `combien` (points, m) dit où et de quelle part, `quand(k)` (m) à quel point à l'image k."""
        out = []
        for a, lots in ((self.a, self.lots_a), (self.b, self.lots_b)):
            for n, (i, j, l, fort, faible) in enumerate(lots):
                d = self.v[i] - self.v[j]
                haut = d[:, 2] ** 2 / np.maximum((d * d).sum(1), 1e-12)
                out.append((lots, n, l, ((combien[i] + combien[j]) / 2 * haut[:, None]).astype(np.float32)))
        self.ramasse = out, quand

    def longueurs(self, k):
        lots, quand = self.ramasse
        q = np.asarray(quand(k), np.float32)
        for lot, n, l, c in lots:
            i, j, _, fort, faible = lot[n]
            lot[n] = i, j, l * (1 - c @ q), fort, faible

    @staticmethod
    def lot(a, l, k, fort, faible):
        faible = (faible[a[k, 0]] + faible[a[k, 1]]) / 2
        return a[k, 0], a[k, 1], l[k], faible if fort is None else np.float32(fort), faible

    def liens(self, x, lots):
        for i, j, l, fort, faible in lots:
            d = x[i] - x[j]
            m = np.sqrt(np.einsum("ij,ij->i", d, d))
            wi, wj = self.bouge[i], self.bouge[j]
            s = wi + wj
            e = m - l
            k = np.where(e > 0, fort, faible) * e / (np.maximum(m, 1e-9) * np.maximum(s, 1e-6))
            x[i] -= d * (k * wi)[:, None]
            x[j] += d * (k * wj)[:, None]

    def simuler(self, cible, obstacles, n, suivi=None):
        """`cible(k)` : la place cousue de chaque point. `obstacles` : [(obstacle, points(k), permis)]."""
        dt = 1 / FPS / PAS
        c0 = cible(0).astype(np.float32)
        x, u = c0.copy(), np.zeros_like(c0)
        out = np.empty((n, self.n, 3), np.float32)
        frein = np.exp(-self.air * dt)
        prev = [pts(0) for _, pts, _ in obstacles]
        T0 = time.time()
        for k in range(n):
            c1 = cible(min(k, n - 1)).astype(np.float32)
            suiv = [pts(k) for _, pts, _ in obstacles]
            pres = []
            for (o, _, permis), p0, p1 in zip(obstacles, prev, suiv):
                o.image(p0, p1)
                if o.epaisseur is not None:
                    o.ep = o.epaisseur(k)
                i = proches(x + u * (0.5 / FPS), (p0 + p1) / 2, permis)
                r = o.ring[i]
                pres.append((o, r, o.p0[r], (o.p1 - o.p0)[r], o.n0[r], (o.n1 - o.n0)[r]))
            if self.ramasse:
                self.longueurs(k)
            for s in range(PAS):
                t0, t1 = s / PAS, (s + 1) / PAS
                u += G * (dt * min(1, (k + 1) / 20))
                u *= frein
                y = x + u * dt
                c = c0 + (c1 - c0) * t1
                y += (c - y) * self.attache[:, None] ** 2
                self.liens(y, self.lots_b)
                self.liens(y, self.lots_a)
                d = y - y[self.ancre]
                m = np.sqrt(np.einsum("ij,ij->i", d, d))
                trop = m > self.longe
                if trop.any():
                    y[trop] -= d[trop] * ((1 - self.longe[trop] / m[trop]) * self.bouge[trop])[:, None]
                # Jamais plus loin de sa place que ne le permet la coupe
                d = y - c
                m = np.sqrt(np.einsum("ij,ij->i", d, d))
                trop = m > self.libre
                if trop.any():
                    y[trop] = c[trop] + d[trop] * (self.libre[trop] / m[trop])[:, None]
                for o, r, p0, dp, n0, dn in pres:
                    p, q = p0 + dp * t1, n0 + dn * t1
                    d = y[:, None] - p
                    m2 = np.einsum("nij,nij->ni", d, d)
                    kk = 1 / (m2 + 4e-5) ** 2
                    kk /= kk.sum(1, keepdims=True)
                    h = np.einsum("ni,nij,nij->n", kk, d, q, optimize=True) - (o.ep if np.ndim(o.ep) == 0 else np.einsum("ni,ni->n", kk, o.ep[r]))
                    d0, q0 = d[:, 0], q[:, 0]  # au-delà du bord de l'obstacle, il n'y a rien à toucher
                    cote = m2[:, 0] - np.einsum("ij,ij->i", d0, q0) ** 2
                    dedans = np.flatnonzero((h < 0) & (h > -o.creux) & (cote < 6e-4) & (self.attache < 0.999))
                    if len(dedans):
                        kd, hd = kk[dedans], -h[dedans]
                        nn = np.einsum("ni,nij->nj", kd, q[dedans])
                        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
                        y[dedans] += nn * hd[:, None]
                        porte = np.einsum("ni,nij->nj", kd, dp[dedans]) / PAS
                        g = y[dedans] - x[dedans] - porte
                        g -= nn * np.einsum("ij,ij->i", g, nn)[:, None]
                        m = np.sqrt(np.einsum("ij,ij->i", g, g)) + 1e-9
                        y[dedans] -= g * np.minimum(1, self.colle * hd / m + 0.02)[:, None]
                u = (y - x) / dt
                vit = np.sqrt(np.einsum("ij,ij->i", u, u))
                vite = vit > 14
                if vite.any():
                    u[vite] *= (14 / vit[vite])[:, None]
                x = y
            out[k] = x
            c0, prev = c1, suiv
            if suivi and k % 120 == 119:
                print("%s image %d sur %d, %.0f s" % (suivi, k + 1, n, time.time() - T0), flush=True)
        return out

    def etire(self, images):
        r = []
        for x in images[::12]:
            e = np.linalg.norm(x[self.a[:, 0]] - x[self.a[:, 1]], axis=1) / self.l_a
            r.append((np.percentile(e, 99.5), np.median(e)))
        r = np.array(r)
        return r[:, 0].max(), np.median(r[:, 1])


def lisser_temps(a, s=0.7):
    r = 2
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    b = np.concatenate([a[:1]] * r + [a] + [a[-1:]] * r)
    return sum(k[i] * b[i:i + len(a)] for i in range(2 * r + 1)).astype(np.float32)


def flexion(sq, R):
    """De combien chaque cuisse est pliée à chaque image : 0 debout, 1 accroupi. `R` : (images, os, 3, 3)."""
    out = {}
    for s in "lr":
        axe = (sq.J["calf_" + s] - sq.J["thigh_" + s]).astype(np.float32)
        axe /= np.linalg.norm(axe)
        c = np.einsum("ti,ti->t", R[:, NUM["thigh_" + s]] @ axe, R[:, NUM["pelvis"]] @ axe)
        out[s] = lisse(40, 75, np.degrees(np.arccos(np.clip(c, -1, 1))))
    return out


# ---- Les deux habits

def part(w, *debuts):
    return w[:, [i for i, o in enumerate(OS) if o.startswith(debuts)]].sum(1)


def lisse(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def habiller(dossier, geste, seul=None, sortie=None):
    T0 = time.time()
    sq = Squelette()
    R, T, t = avec_entree(sq, GESTES[geste](sq, Mains(sq)))
    n = min(len(R), ENTREE + CALME + int(os.environ.get("TISSU_IMAGES", len(R))))
    wb = sq.peau()
    q = sq.v[:perso.BODY]
    fs = corps.base()[2]["body"]
    tri = np.array([[k[a][0] for a in c] for k in fs for c in ((0, 1, 2), (0, 2, 3)) if len(k) > c[2]])
    jambe = {s: part(wb, "thigh_" + s, "calf_" + s) for s in "lr"}
    bras = {s: part(wb, "upperarm_" + s, "upperarm_tw_" + s, "lowerarm_" + s, "lowerarm_tw1_" + s) for s in "lr"}
    bout = part(wb, "hand", "thumb", "index", "middle", "ring", "pinky", "head", "eye", "foot", "ball")

    def morceau(garde):
        ids = np.flatnonzero(garde)
        back = np.full(len(q), -1)
        back[ids] = np.arange(len(ids))
        f = back[tri]
        return ids, f[(f >= 0).all(1)]

    nq = normales(q.astype(np.float32), tri, len(q))
    # Le même côté : la peau de derrière un bras ou une cuisse n'attire jamais le tissu de devant, il ne peut donc pas passer au travers
    meme_cote = lambda n_tissu, n_corps: n_tissu @ n_corps.T > -0.2
    plie = flexion(sq, R)
    B = np.load(f"{dossier}/bermuda.npz")
    vb, fb, w_b = B["v"], B["f"], B["w"]
    chemin = f"{sortie or dossier}/bermuda_{geste}.npy"
    if seul != "polo":
        # Le bermuda tient à la taille, sous le ventre ; chaque jambe ne touche que sa cuisse et les fesses.
        z = vb[:, 2] + 0.2 * vb[:, 1]
        haut = z.max()
        attache = lisse(haut - 0.06, haut - 0.028, z)
        libre = 0.004 + 0.17 * lisse(haut - 0.03, haut - 0.2, z)
        ids, f = morceau((bout < 0.3) & (q[:, 2] < sq.J["pelvis"][2] + 0.12) & (part(wb, "spine_02", "spine_03", "ventre", "upperarm", "lowerarm") < 0.35))
        cote = {s: jambe[s][ids] for s in "lr"}
        cw = {s: part(w_b, "thigh_" + s, "calf_" + s) for s in "lr"}
        permis = np.ones((len(vb), len(ids)), bool)
        for s, o in (("l", "r"), ("r", "l")):
            permis &= ~((cw[s] > cw[o])[:, None] & (cote[o] > 0.35)[None])
        nv = normales(vb.astype(np.float32), fb)
        permis &= meme_cote(nv, nq[ids])
        # Le pli de l'aine et les côtés de la hanche : là, le tissu se tasse
        aine = np.exp(-(((vb[:, 2] - sq.J["thigh_l"][2] - 0.01) / 0.075) ** 2)) * lisse(0.35, -0.25, nv[:, 1])
        ceinture = lisse(haut - 0.11, haut - 0.05, z)[:, None]
        w_b = w_b * (1 - ceinture)
        w_b[:, NUM["pelvis"]] += ceinture[:, 0]
        peau, habit = Peau(q[ids], wb[ids], R, T), Peau(vb, w_b, R, T)
        tissu = Tissu(vb, fb, w_b, attache, libre, tenue=0.10 + 0.12 * aine, mou=0.45 - 0.36 * aine, colle=0.5)
        images = lisser_temps(tissu.simuler(habit.a, [(Obstacle(f, len(ids), 0.0035), peau.a, permis)], n, "bermuda/" + geste))
        np.save(chemin, images[ENTREE + CALME:])
        np.save(f"{sortie or dossier}/bermuda_{geste}_entree.npy", images[:ENTREE + CALME])
        print("bermuda/%s fini en %.0f s, étirement max %.2f, courant %.3f" % (geste, time.time() - T0, *tissu.etire(images)), flush=True)
    if seul == "bermuda":
        return
    sous = np.concatenate([np.load(f"{sortie or dossier}/bermuda_{geste}_entree.npy"), np.load(chemin)])
    P = np.load(f"{dossier}/polo.npz")
    vp, fp, w_p = P["v"], P["f"], P["w"]
    cou = sq.J["neck_01"]
    d = np.linalg.norm((vp - cou - [0, 0, -0.01]) * [0.9, 1, 1.3], axis=1)
    attache = 1 - lisse(0.075, 0.135, d)
    libre = 0.003 + 0.2 * lisse(0.09, 0.42, d)
    # Les deux bords du col ouvert suivent aussi le corps : la patte de boutonnage les raidit
    h, b, demi = cou[2] - 0.038, cou[2] - 0.122, 0.026  # voir ENCOCHE dans habits.py
    k = np.clip(((np.abs(vp[:, 0]) * demi) + (vp[:, 2] - b) * (h - b)) / (demi ** 2 + (h - b) ** 2), 0, 1)
    dv = np.where(vp[:, 1] < -0.03, np.hypot(np.abs(vp[:, 0]) - k * demi, vp[:, 2] - b - k * (h - b)), 1.0)
    attache = np.maximum(attache, 0.96 * (1 - lisse(0.010, 0.045, dv)))
    libre = np.minimum(libre, 0.003 + 0.2 * lisse(0.012, 0.30, dv))
    manche = {s: part(w_p, "upperarm_" + s, "upperarm_tw_" + s, "lowerarm_" + s) for s in "lr"}
    libre = np.where(manche["l"] + manche["r"] > 0.3, np.minimum(libre, 0.09), libre)
    haut = sq.J["pelvis"][2] - 0.06
    ids, f = morceau((bout < 0.3) & (jambe["l"] + jambe["r"] < 0.4) & (part(wb, "lowerarm") < 0.4) & ((q[:, 2] > haut) | (bras["l"] + bras["r"] > 0.3)))
    nv = normales(vp.astype(np.float32), fp)
    permis = meme_cote(nv, nq[ids])
    for s, o in (("l", "r"), ("r", "l")):  # une manche ne touche que son bras ; le corps du polo, le tronc
        permis &= ~((manche[s] > 0.35)[:, None] & ((bras[o][ids] > 0.3) | (bras[s][ids] < 0.25))[None])
    tronc = manche["l"] + manche["r"] < 0.2
    permis &= ~(tronc[:, None] & (bras["l"] + bras["r"] > 0.55)[ids][None])
    peau, habit = Peau(q[ids], wb[ids], R, T), Peau(vp, w_p, R, T)
    # Par-dessus le bermuda, sauf les manches. Une bande invisible va de sa ceinture au ventre : rien ne s'y engouffre.
    compte = {}
    for a, b, c in fb.tolist():
        for i, j in ((a, b), (b, c), (c, a)):
            compte.setdefault((min(i, j), max(i, j)), []).append((i, j))
    z = vb[:, 2] + 0.2 * vb[:, 1]
    bord = [e[0] for e in compte.values() if len(e) == 1 and z[list(e[0])].min() > z.max() - 0.03]
    pts = np.unique(np.array(bord))
    tronc_ = np.flatnonzero((bout < 0.3) & (bras["l"] + bras["r"] < 0.3))
    contre = tronc_[proches((vb[pts] + [0, 0, 0.045]).astype(np.float32), q[tronc_].astype(np.float32), np.ones((len(pts), len(tronc_)), bool))]
    rang = {int(a): k for k, a in enumerate(pts)}
    m, r = len(vb), len(pts)
    bande = []
    for i, j in bord:
        a, b = rang[i], rang[j]
        bande += [[j, i, m + a], [j, m + a, m + b], [m + b, m + a, m + r + a], [m + b, m + r + a, m + r + b]]
    ventre = Peau(q[contre], wb[contre], R, T)

    def dessous_(k):
        v = ventre.a(k)
        return np.concatenate([sous[k], (sous[k][pts] + v) / 2, v]).astype(np.float32)

    fo = np.concatenate([fb, np.array(bande)])
    repos_b = np.concatenate([vb, (vb[pts] + q[contre]) / 2, q[contre]]).astype(np.float32)
    n_b = normales(repos_b, fo)
    dessous = (manche["l"] + manche["r"] < 0.3)[:, None] & meme_cote(nv, n_b)
    ob, op = Obstacle(fo, m + 2 * r, 0.0035, 0.07), Obstacle(f, len(ids), 0.004)
    # Accroupi, le devant du polo ne peut pas être à la fois contre le ventre et sur les cuisses : il entre un peu dans le pli
    devant = {s: np.concatenate([part(w_b, "thigh_" + s, "calf_" + s), np.zeros(2 * r)]) * lisse(-0.05, -0.55, n_b[:, 1]) * lisse(sq.J["thigh_" + s][2] - 0.26, sq.J["thigh_" + s][2] - 0.16, repos_b[:, 2]) for s in "lr"}
    ob.epaisseur = lambda k: (0.0035 - 0.012 * (devant["l"] * plie["l"][k] + devant["r"] * plie["r"][k])).astype(np.float32)
    bas = lisse(sq.J["pelvis"][2] + 0.17, sq.J["pelvis"][2] + 0.04, vp[:, 2])
    cotes = lisse(0.75, 0.25, nv[:, 1])  # devant et sur les flancs ; le dos garde ses plis
    tissu = Tissu(vp, fp, w_p, attache, libre, tenue=0.055 + 0.12 * bas, mou=0.30 - 0.24 * bas * cotes, colle=0.3)
    # Et il remonte : devant il se ramasse au pli, derrière le dos rond le tire vers le haut
    ourlet = lisse(sq.J["pelvis"][2] + 0.20, sq.J["pelvis"][2] + 0.05, vp[:, 2]) * (0.34 + 0.42 * lisse(0.35, -0.35, nv[:, 1]))
    gauche = lisse(-0.05, 0.05, vp[:, 0])
    tissu.ramasser(np.stack([ourlet * gauche, ourlet * (1 - gauche)], 1), lambda k: (plie["l"][k], plie["r"][k]))
    images = lisser_temps(tissu.simuler(habit.a, [(op, peau.a, permis), (ob, dessous_, dessous)], n, "polo/" + geste))
    np.save(f"{sortie or dossier}/polo_{geste}.npy", images[ENTREE + CALME:])
    print("polo/%s fini en %.0f s, étirement max %.2f, courant %.3f" % (geste, time.time() - T0, *tissu.etire(images)), flush=True)


if __name__ == "__main__":
    habiller(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)

"""Les gestes du lanceur, calculés : des courbes (angles, appuis, regard) mesurées sur de vrais joueurs (GESTE.md), puis la
position de chaque os à chaque image. Le lanceur regarde vers -y. Temps en secondes, 0 quand la boule quitte la main."""
import numpy as np
from squelette import DOIGTS, NUM, OS, PARENT, SENS, Squelette, cadre, deux_os, dot, entre, mul, tour, unit, vise, vrille

rad = np.radians
RAYON = 0.037
SEMELLE = 0.016  # l'épaisseur des chaussures (chaussures.py) : le sol est d'autant sous la plante des pieds
G = 9.81
AVANT, HAUT = np.array([0, -1.0, 0]), np.array([0, 0, 1.0])


# ---- Courbes

def piste(t, *cles, lisse=0.0):
    """Une courbe par ses clés (temps, valeur[, vitesse]) : sans dépassement, à l'arrêt aux extrêmes si rien n'est dit."""
    T = np.array([c[0] for c in cles], float)
    V = np.array([np.atleast_1d(c[1]) for c in cles], float)
    n = len(T)
    if n == 1:
        out = np.repeat(V, len(t), 0)
    else:
        h = np.diff(T)[:, None]
        d = np.diff(V, axis=0) / h
        M = np.zeros_like(V)
        for i in range(1, n - 1):
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            with np.errstate(divide="ignore", invalid="ignore"):
                m = (a + b) / (a / d[i - 1] + b / d[i])
            M[i] = np.where(d[i - 1] * d[i] > 0, m, 0)
        for i, c in enumerate(cles):
            if len(c) > 2:
                M[i] = c[2]
        i = np.clip(np.searchsorted(T, t, "right") - 1, 0, n - 2)
        x = np.clip((t - T[i]) / h[i, 0], 0, 1)[:, None]
        H = h[i]
        out = (1 + 2 * x) * (1 - x) ** 2 * V[i] + x * (1 - x) ** 2 * H * M[i] + x * x * (3 - 2 * x) * V[i + 1] + x * x * (x - 1) * H * M[i + 1]
    if lisse:
        out = flou(out, t, lisse)
    return out[:, 0] if out.shape[1] == 1 else out


def flou(y, t, s):
    """Adoucit une courbe sur `s` secondes."""
    dt = t[1] - t[0]
    r = int(np.ceil(3 * s / dt))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) * dt / s) ** 2)
    k /= k.sum()
    z = y.reshape(len(y), -1)
    z = np.concatenate([np.repeat(z[:1], r, 0), z, np.repeat(z[-1:], r, 0)])
    return np.stack([np.convolve(c, k, "valid") for c in z.T], -1).reshape(y.shape)


def quintique(t, t0, t1, p0, v0, a0, p1, v1, a1):
    """Passe d'un état (place, vitesse, accélération) à un autre, sans à-coup."""
    h = t1 - t0
    x = np.clip((t - t0) / h, 0, 1)
    c0, c1, c2 = p0, v0 * h, a0 * h * h / 2
    A = np.array([[1, 1, 1], [3, 4, 5], [6, 12, 20]], float)
    b = np.array([p1 - c0 - c1 - c2, v1 * h - c1 - 2 * c2, a1 * h * h - 2 * c2])
    c3, c4, c5 = np.linalg.solve(A, b)
    return c0 + x * (c1 + x * (c2 + x * (c3 + x * (c4 + x * c5))))


def ressort(cible, t, f=3.0, amorti=0.35):
    """Ce qui suit avec un retard et un rebond : le ventre, la tête."""
    dt = t[1] - t[0]
    w = 2 * np.pi * f
    x, v = cible[0].copy(), np.zeros_like(cible[0])
    out = np.empty_like(cible)
    for i, c in enumerate(cible):
        for _ in range(2):
            v += (w * w * (c - x) - 2 * amorti * w * v) * dt / 2
            x = x + v * dt / 2
        out[i] = x
    return out


def souffle(t, graine, amp, f=0.35):
    """Le corps n'est jamais immobile : une petite dérive lente."""
    r = np.random.default_rng(graine)
    return amp * sum(np.sin(2 * np.pi * f * k * t + r.uniform(0, 6.3)) / k ** 1.2 for k in (1, 1.7, 2.9)) / 1.6


# ---- Les mains

class Mains:
    """Les doigts, une pose à la fois : tour de chaque phalange par rapport à celle d'avant."""

    def __init__(self, sq):
        self.sq = sq
        self.poses = {s: {} for s in "lr"}
        self.tenue = {}
        for s in "lr":
            self.repere(s)
            P = self.poses[s]
            P["repos"] = {(d, k): np.eye(3) for d in DOIGTS for k in (1, 2, 3)}
            P["souple"] = self.plier(s, (0.32, 0.5, 0.35), 0.25, 0.7)
            P["ouverte"] = self.plier(s, (-0.16, 0.02, 0.02), -0.12, 0.35)
            P["tombe"] = self.plier(s, (0.28, 0.42, 0.3), 0.12, 0.6)
            P["poing"] = self.plier(s, (1.22, 1.62, 1.0), 0.95, 1.0)
            P["poing"].update(self.pouce_dessus(s, P["poing"]))
            P["pistolet"] = self.plier(s, (1.3, 1.65, 1.0), 0.0, 1.0, pouce=(-0.35, -0.1, 0.0), tendus={"index": (0.02, 0.05, 0.03), "middle": (0.05, 0.05, 0.03)})
            P["appui"] = self.plier(s, (0.5, 0.45, 0.25), 0.1, 0.1)
            P["bouquet"] = self.plier(s, (0.86, 0.5, 0.18), 0.75, 1.25, pouce=(0.35, 0.3, 0.15))  # le bout des doigts réuni
            P["prise"], self.tenue[s] = self.saisir(s, 0.0)
            P["coupe"], _ = self.saisir(s, 0.16)

    def repere(self, s):
        J, sq = self.sq.J, self.sq
        self.long, self.paume = getattr(self, "long", {}), getattr(self, "paume", {})
        self.long[s], self.paume[s] = sq.main[s]

    def plier(self, s, angles, pouce_in=0.2, serre=0.7, pouce=(0.2, 0.25, 0.2), tendus=None):
        J, l, p = self.sq.J, self.long[s], self.paume[s]
        axe = np.cross(l, p)  # plier va des doigts vers la paume
        out = {}
        for d in DOIGTS:
            a = (tendus or {}).get(d, angles)
            if d == "thumb":
                dir1 = unit(J[f"thumb_02_{s}"] - J[f"thumb_01_{s}"])
                dedans = tour(l, -SENS[s] * pouce_in)[0]
                pli = unit(np.cross(dir1, unit(p * 0.35 - np.cross(p, l) * SENS[s] * -1)))
                out[(d, 1)] = dedans @ tour(pli, pouce[0] * 0.5)[0]
                for k in (2, 3):
                    out[(d, k)] = tour(pli, pouce[k - 1])[0]
                continue
            dir1 = unit(J[f"{d}_02_{s}"] - J[f"{d}_01_{s}"])
            large = np.cross(p, l)
            ouvert = np.arctan2(dir1 @ large, dir1 @ l)
            out[(d, 1)] = tour(axe, a[0] * {"index": 0.92, "middle": 1, "ring": 1.04, "pinky": 1.08}[d])[0] @ tour(p, serre * -ouvert)[0]
            for k in (2, 3):  # chaque doigt plie dans son propre plan, même s'il s'écarte des autres au repos
                out[(d, k)] = tour(unit(np.cross(dir1, p)), a[k - 1])[0]
        return out

    def pouce_dessus(self, s, pose):
        """Le pouce d'un poing : il se couche en travers des doigts repliés, sans y entrer."""
        J, l, p = self.sq.J, self.long[s], self.paume[s]
        dir1 = unit(J[f"thumb_02_{s}"] - J[f"thumb_01_{s}"])
        os_ = [self.chaine(s, d, pose)[k:k + 2] for d in ("index", "middle") for k in (0, 1, 2)]
        x = np.linspace(0, 1, 5)[:, None]
        doigts = np.concatenate([a + (b - a) * x for a, b in os_])
        a, b = os_[4]  # la deuxième phalange du majeur
        dehors = unit(np.cross(np.cross(b - a, p), b - a))
        cible = a + (b - a) * 0.35
        travers = unit(np.cross(p, l)) * np.sign(np.cross(p, l) @ (J[f"pinky_01_{s}"] - J[f"index_01_{s}"]))
        mieux = (9e9, None)
        for o in np.linspace(-0.2, 1.5, 12):
            dedans = tour(l, -SENS[s] * o)[0]
            for h in np.linspace(-0.6, 0.6, 7):
                pli = unit(np.cross(dir1, p))
                for f in np.linspace(-0.6, 0.9, 9):
                    for g in (0.1, 0.35, 0.6, 0.85):
                        e = {("thumb", 1): dedans @ tour(p, h)[0] @ tour(pli, f)[0], ("thumb", 2): tour(pli, g)[0], ("thumb", 3): tour(pli, g * 0.8)[0]}
                        q = self.chaine(s, "thumb", e)
                        c = np.concatenate([q[1] + (q[2] - q[1]) * x, q[2] + (q[3] - q[2]) * x])
                        n = np.linalg.norm(c[:, None] - doigts[None], axis=-1)
                        touche = n[5:].min()
                        note = 40 * np.maximum(0, 0.0205 - n).sum() + 3 * abs(touche - 0.0205) + np.linalg.norm(q[3] - cible) - 0.012 * unit(q[3] - q[2]) @ travers + 0.004 * abs(h) + 0.003 * abs(f)
                        if note < mieux[0]:
                            mieux = (note, e)
        return mieux[1]

    def chaine(self, s, d, pose):
        """Les quatre points d'un doigt (trois articulations, le bout) dans la main au repos."""
        J, b = self.sq.J, f"{d}_0%d_{s}"
        R, at, last, pts = np.eye(3), None, None, []
        for k in (1, 2, 3):
            h = J[b % k]
            at = h if at is None else at + R @ (h - last)
            last = h
            R = R @ pose[(d, k)]
            pts.append(at)
        pts.append(at + R @ (self.sq.bout[b % 3] - last))
        return np.array(pts)

    def saisir(self, s, jeu):
        """Referme les doigts jusqu'à toucher la boule. `jeu` : main plus ouverte, pour la faire sauter dedans."""
        J, l, p = self.sq.J, self.long[s], self.paume[s]
        large = np.cross(p, l)
        mcp = np.mean([J[f"{d}_01_{s}"] for d in ("index", "middle", "ring", "pinky")], 0)
        base = J["hand_" + s]
        chair = 0.0145
        centre = base + l * ((mcp - base) @ l + 0.004) + large * ((mcp - base) @ large) + p * ((mcp - base) @ p + RAYON + chair)
        pose = self.plier(s, (0, 0, 0), 0.0, 0.92)
        for d in DOIGTS[1:]:
            axe = np.cross(l, p)
            plan = unit(np.cross(J[f"{d}_02_{s}"] - J[f"{d}_01_{s}"], p))
            ep = {"index": 0.0098, "middle": 0.0102, "ring": 0.0098, "pinky": 0.0088}[d]
            for k in (1, 2, 3):
                best = None
                base_ = pose[(d, k)]
                for a in np.linspace(-0.1, 1.5, 81):
                    pose[(d, k)] = tour(axe, a)[0] @ base_ if k == 1 else tour(plan, a)[0]
                    q = self.chaine(s, d, pose)
                    A, B = q[k - 1], q[k]
                    x = np.clip((centre - A) @ (B - A) / ((B - A) @ (B - A)), 0.15, 1)
                    if np.linalg.norm(A + (B - A) * x - centre) < RAYON + ep:
                        break
                    best = a
                a = -0.1 if best is None else best
                a = a - jeu if k == 1 else a * (1 - 0.8 * jeu)
                pose[(d, k)] = tour(axe, a)[0] @ base_ if k == 1 else tour(plan, a)[0]
        # Le pouce, posé sur le côté de la boule
        dir1 = unit(J[f"thumb_02_{s}"] - J[f"thumb_01_{s}"])
        essais = []
        for o in np.linspace(-0.2, 1.1, 14):
            dedans = tour(l, -SENS[s] * o)[0]
            for f in np.linspace(-0.4, 0.6, 11):
                pli = unit(np.cross(dir1, p))
                for g in (0.0, 0.2, 0.4):
                    essai = {("thumb", 1): dedans @ tour(pli, f)[0], ("thumb", 2): tour(pli, g)[0], ("thumb", 3): tour(pli, g)[0]}
                    q = self.chaine(s, "thumb", essai)
                    dist = [np.linalg.norm(q[k] + (q[k + 1] - q[k]) * x - centre) - RAYON - 0.0115 for k in (1, 2) for x in (0.3, 0.7, 1.0)]
                    trop = sum(max(0, -e) for e in dist) * 6
                    essais.append((trop + abs(dist[-1]) + abs(dist[-2]) + 0.012 * abs(o - 0.35) + 0.01 * abs(f), essai))
        pose.update(min(essais, key=lambda e: e[0])[1])
        return pose, centre - base

    def suite(self, s, t, cles):
        """Les doigts au fil du temps. `cles` : (temps, pose), on passe de l'une à l'autre en douceur."""
        T = [c[0] for c in cles]
        out = {}
        for d in DOIGTS:
            for k in (1, 2, 3):
                R = np.repeat(self.poses[s][cles[0][1]][(d, k)][None], len(t), 0)
                for (a, p0), (b, p1) in zip(cles, cles[1:]):
                    on = (t >= a) & (t < b)
                    if on.any():
                        x = (t[on] - a) / (b - a)
                        x = x * x * (3 - 2 * x)
                        n = on.sum()
                        R[on] = entre(np.repeat(self.poses[s][p0][(d, k)][None], n, 0), np.repeat(self.poses[s][p1][(d, k)][None], n, 0), x)
                R[t >= T[-1]] = self.poses[s][cles[-1][1]][(d, k)]
                out[(d, k)] = R
        return out


# ---- D'une série de courbes aux os

def dans(c, nom, t, defaut=0.0):
    x = c.get(nom, defaut)
    x = np.asarray(x, float)
    return np.broadcast_to(x, (len(t),) + x.shape[(1 if x.ndim and x.shape[0] == len(t) else 0):]) if x.ndim == 0 or x.shape[0] != len(t) else x


def poser(sq, mains, t, c):
    """`c` : les courbes d'un geste. Rend les tours R et les places `at` de chaque os, image par image."""
    n = len(t)
    J = sq.J
    X, Y, Z = np.eye(3)
    v = lambda nom, d=0.0: dans(c, nom, t, d)
    R = {}
    # Le bassin
    lacet = v("bassin_lacet")
    R["pelvis"] = tour(Z, lacet) @ tour(X, v("bassin_penche")) @ tour(Y, v("bassin_roule"))
    # Les pieds : l'avant du pied reste au sol, le talon se lève autour de lui
    pieds, cheville = {}, {}
    for s in "lr":
        out = SENS[s]
        yaw = tour(Z, out * v(f"pied_{s}_ouvre"))
        leve = v(f"talon_{s}")
        R["foot_" + s] = yaw @ tour(X, leve)
        R["ball_" + s] = yaw @ tour(X, v(f"orteils_{s}"))
        balle = np.concatenate([v(f"pied_{s}", np.zeros(2)).reshape(n, 2), (J["ball_" + s][2] + v(f"pied_{s}_haut"))[:, None]], 1)
        cheville[s] = balle + mul(R["foot_" + s], J["foot_" + s] - J["ball_" + s])
    # La hauteur du bassin : donnée, ou trouvée pour que les jambes soient tendues à `jambes` près
    hanche = {s: mul(R["pelvis"], J["thigh_" + s] - J["pelvis"]) for s in "lr"}
    b = np.zeros((n, 3))
    b[:, :2] = v("bassin", np.zeros(2)).reshape(n, 2)
    hauts = []
    for s in "lr":
        d = cheville[s][:, :2] - b[:, :2] - hanche[s][:, :2]
        L = sum(sq.jambe[s]) * v("jambes", 0.985)
        hauts.append(cheville[s][:, 2] + np.sqrt(np.maximum(L ** 2 - (d ** 2).sum(1), 0.01)) - hanche[s][:, 2])
    debout = np.minimum(*hauts)
    b[:, 2] = debout * (1 - v("accroupi")) + v("bassin_haut", 0.4) * v("accroupi")
    genou = {}
    for s in "lr":
        racine = b + hanche[s]
        a = SENS[s] * v(f"genou_{s}", 0.2)
        pole = np.stack([np.sin(a), -np.cos(a), v(f"genou_{s}_haut", 0.0)], -1)
        k, bout = deux_os(racine, cheville[s], *sq.jambe[s], pole)
        genou[s] = k
        # Au repos, le genou plie vers l'avant : l'appui est -y
        R["thigh_" + s] = vise(J["calf_" + s] - J["thigh_" + s], AVANT, k - racine, pole)
        R["calf_" + s] = vise(J["foot_" + s] - J["calf_" + s], AVANT, bout - k, pole)
    # Le dos : penché, tourné, incliné en plus du bassin, réparti sur trois os
    for b_, part in (("spine_01", 0.3), ("spine_02", 0.65), ("spine_03", 1.0)):
        R[b_] = R["pelvis"] @ tour(Z, v("dos_lacet") * part) @ tour(X, v("dos_penche") * part) @ tour(Y, v("dos_roule") * part)
    at = {"pelvis": b}
    for o in ("spine_01", "spine_02", "spine_03", "neck_01"):
        at[o] = at[PARENT[o]] + mul(R[PARENT[o]], J[o] - J[PARENT[o]])
    # La tête suit le regard, les yeux finissent le chemin
    regard = v("regard", np.array([0, -7.5, 0.04])).reshape(n, 3)
    oeil0 = (J["eye_l"] + J["eye_r"]) / 2
    pres = at["neck_01"] + mul(R["spine_03"], oeil0 - J["neck_01"])
    d = unit(regard - pres)
    yaw, pitch = np.arctan2(d[:, 0], -d[:, 1]), np.arcsin(np.clip(-d[:, 2], -1, 1))
    yaw, pitch = flou(yaw, t, 0.07) * v("tete_suit", 0.9), flou(pitch, t, 0.07) * v("tete_baisse", 0.75) + v("tete_penche")
    R["head"] = tour(Z, yaw + v("tete_lacet")) @ tour(X, pitch) @ tour(Y, v("tete_roule"))
    R["neck_01"] = entre(R["spine_03"], R["head"], np.full(n, 0.5))
    at["head"] = at["neck_01"] + mul(R["neck_01"], J["head"] - J["neck_01"])
    for s in "lr":
        e = "eye_" + s
        at[e] = at["head"] + mul(R["head"], J[e] - J["head"])
        loc = mul(np.swapaxes(R["head"], -1, -2), unit(regard - at[e]))
        ey, ep = np.clip(np.arctan2(loc[:, 0], -loc[:, 1]), -0.6, 0.6), np.clip(np.arcsin(np.clip(-loc[:, 2], -1, 1)), -0.45, 0.5)
        R[e] = R["head"] @ tour(Z, ey) @ tour(X, ep)
    # Les bras
    infos = {"genou": genou, "cheville": cheville}
    for s in "lr":
        out = SENS[s]
        p = f"bras_{s}_"
        th, ph = v(p + "angle"), v(p + "ecart", 0.08)
        avance = v(p + "epaule", 0.0) + 0.16 * np.sin(np.clip(th, -1.6, 1.9)) * (0.6 + 0.4 * np.abs(np.sin(th)))
        monte = v(p + "monte", 0.0) + 0.1 * np.clip(np.abs(th) - 0.5, 0, 2)
        R["clavicle_" + s] = R["spine_03"] @ tour(Z, -out * avance) @ tour(Y, -out * monte)
        at["clavicle_" + s] = at["spine_03"] + mul(R["spine_03"], J["clavicle_" + s] - J["spine_03"])
        ep = at["clavicle_" + s] + mul(R["clavicle_" + s], J["upperarm_" + s] - J["clavicle_" + s])
        at["upperarm_" + s] = ep
        a, f = sq.bras[s]
        cap = tour(Z, v(p + "cap", 0.0))
        z0 = np.zeros(n)
        d = mul(cap, np.stack([out * np.sin(ph), -np.sin(th) * np.cos(ph), -np.cos(th) * np.cos(ph)], -1))
        arriere = mul(cap, np.stack([z0, np.cos(th), -np.sin(th)], -1))
        dehors = mul(cap, np.repeat(np.array([[out, 0, 0.0]]), n, 0))
        w = v(p + "coude", 0.25)[:, None]
        pole = arriere * np.cos(w) + dehors * np.sin(w)
        but = ep + d * (v(p + "long", 0.97) * (a + f))[:, None]
        cible = c.get(p + "cible")
        k = None
        if cible is not None:  # une main posée quelque part : (part, place(infos), appui du coude, vers les doigts, hors de la paume)
            infos.update(R=R, at=at)
            for part, ou in cible:
                k = np.clip(part, 0, 1)[:, None]
                q, po, lo, pa = ou(infos)
                but = but * (1 - k) + q * k
                pole = unit(pole) * (1 - k) + unit(po) * k
        co, po = deux_os(ep, but, a, f, pole)
        du, df = unit(co - ep), unit(po - co)
        h = np.cross(du, df)
        faible = np.linalg.norm(h, axis=1, keepdims=True) < 0.02
        h = unit(np.where(faible, np.cross(du, -pole), h))
        du0, df0 = unit(J["lowerarm_" + s] - J["upperarm_" + s]), unit(J["hand_" + s] - J["lowerarm_" + s])
        h0 = unit(np.cross(du0, df0))
        Ru, Rl = vise(du0, h0, du, h), vise(df0, h0, df, h)
        at["lowerarm_" + s] = co
        at["hand_" + s] = po
        # La main : paume vers le corps à 0, vers le bas ou l'arrière à +90°, vers le ciel à -90°
        e = np.cross(h, df)
        m = np.cross(df, e) * out
        pr, fl, de = v(p + "paume"), v(p + "poignet"), v(p + "cote")
        nrm = -np.sin(pr)[:, None] * e + np.cos(pr)[:, None] * m
        lo = np.cos(fl)[:, None] * df + np.sin(fl)[:, None] * nrm
        nr = np.cos(fl)[:, None] * nrm - np.sin(fl)[:, None] * df
        lat = np.cross(nr, lo)
        lo = np.cos(de)[:, None] * lo + np.sin(de)[:, None] * lat
        l0, p0 = sq.main[s]
        Rh = vise(l0, p0, lo, nr)
        if cible is not None:
            for part, ou in cible:
                q, po_, lo_, pa_ = ou(infos)
                Rh = entre(Rh, vise(l0, p0, np.broadcast_to(lo_, (n, 3)), np.broadcast_to(pa_, (n, 3))), np.clip(part, 0, 1))
        R["hand_" + s] = Rh
        # La vrille se répartit le long du bras, comme les deux os de l'avant-bras
        rel = np.swapaxes(R["clavicle_" + s], -1, -2) @ Ru
        tw = vrille(rel, du0)
        R["upperarm_tw_" + s] = Ru
        R["upperarm_" + s] = Ru @ tour(du0, -tw)
        R["lowerarm_" + s] = Rl
        rel = np.swapaxes(Rl, -1, -2) @ Rh
        tw = np.unwrap(vrille(rel, df0))
        tw = tw - 2 * np.pi * np.round(np.median(tw) / (2 * np.pi))
        R["lowerarm_tw1_" + s] = Rl @ tour(df0, tw * 0.5)
        R["lowerarm_tw2_" + s] = Rl @ tour(df0, tw * 0.95)
        doigts = mains.suite(s, t, c.get(f"doigts_{s}", [(t[0], "souple")]))
        for q in DOIGTS:
            for k_ in (1, 2, 3):
                o = f"{q}_0{k_}_{s}"
                R[o] = (Rh if k_ == 1 else R[f"{q}_0{k_ - 1}_{s}"]) @ doigts[(q, k_)]
    R["ventre"] = R["spine_01"]
    at = sq.place(R, b)
    # Le ventre a son propre élan
    c0 = at["ventre"]
    retard = ressort(c0, t, 3.4, 0.28) - c0
    retard = np.clip(mul(np.swapaxes(R["pelvis"], -1, -2), retard) * [0.6, 0.6, 1.0], -0.022, 0.022)
    at["ventre"] = c0 + mul(R["pelvis"], retard)
    return R, at, infos


# ---- Les gestes

def boule_en_main(sq, mains, R, at, s="r", glisse=None):
    """Le centre de la boule tenue. `glisse` : de 0 (au creux) à 1 (au bout des doigts)."""
    o = mains.tenue[s]
    n = len(at["hand_" + s])
    o = np.repeat(o[None], n, 0)
    if glisse is not None:
        l, p = sq.main[s]
        long = 0.093
        o = o + glisse[:, None] * l * long - (glisse[:, None] * p) * 0.006
    return at["hand_" + s] + mul(R["hand_" + s], o)


def vol(p0, v0, t):
    return p0 + v0 * t[:, None] - np.array([0, 0, G / 2]) * (t ** 2)[:, None]


def debout(t):
    """La base : debout dans le rond, pieds tanqués, le droit un peu devant."""
    return {
        "pied_r": np.array([-0.095, -0.075]), "pied_l": np.array([0.105, 0.015]), "pied_r_ouvre": rad(10), "pied_l_ouvre": rad(20),
        "bassin": np.array([-0.012, 0.045]), "jambes": 0.985, "genou_r": rad(9), "genou_l": rad(20),
        "bras_l_angle": rad(-14), "bras_l_ecart": rad(10), "bras_l_long": 0.93, "bras_l_coude": rad(25), "bras_l_paume": rad(20), "doigts_l": [(t[0], "prise")],
    }


def tire(sq, mains, dt=1 / 120, debut=-6.4, fin=5.6, camera=(1.6, -3.4, 1.5), but=7.5, courbes=None):
    """Le tir, debout : visée, balancier, carreau. Puis il souffle sur ses doigts. `courbes` : ce qui change dans un autre style."""
    t = np.arange(debut, fin + dt / 2, dt)
    c = debout(t)
    deg = lambda *k, lisse=0.0: rad(piste(t, *k, lisse=lisse))
    p = lambda *k, lisse=0.0: piste(t, *k, lisse=lisse)
    # Le bras droit : un pendule, mesuré sur les vidéos. À la visée, il dose : la main descend et remonte un peu
    haut, lache, vit = rad(-86), rad(47), 8.7
    th = piste(t, (debut, rad(38)), (-5.2, rad(38)), (-4.0, rad(80)), (-3.45, rad(83)), (-2.95, rad(68)), (-2.5, rad(80)), (-1.95, rad(84)), lisse=0.07)
    a = quintique(t, -1.95, -0.86, rad(84), 0, 0, rad(-76), -0.75, 1.5)
    th = np.where(t > -1.95, a, th)
    a = quintique(t, -0.86, -0.46, rad(-76), -0.75, 1.5, haut, 0, 3)
    th = np.where(t > -0.86, a, th)
    a = quintique(t, -0.46, 0, haut, 0, 3, lache, vit, 4)
    th = np.where(t > -0.46, a, th)
    a = quintique(t, 0, 0.32, lache, vit, 4, rad(108), 0, -8)
    th = np.where(t > 0, a, th)
    # Il accompagne, puis la main retombe d'elle-même
    a = piste(t, (0.32, rad(108)), (0.62, rad(93)), (0.92, rad(68)), (1.14, rad(66)), (1.3, rad(92)), (1.47, rad(30)), (1.64, rad(42)), (1.84, rad(34)), (2.25, rad(48)), (5.6, rad(40)), lisse=0.022)
    th = np.where(t > 0.32, a, th)
    c["bras_r_angle"] = th
    c["bras_r_ecart"] = deg((debut, 4), (-5.2, 4), (-4.0, -6), (-1.95, -6), (-1.3, 5), (-0.6, 5), (-0.15, 6), (0.0, 3), (0.3, -4), (1.2, -3), (1.5, 6), (fin, 6), lisse=0.03)
    c["bras_r_long"] = p((debut, 0.74), (-5.2, 0.74), (-4.0, 0.935), (-3.45, 0.945), (-2.95, 0.915), (-2.5, 0.94), (-1.95, 0.95), (-1.4, 0.985), (-0.8, 0.975), (-0.46, 0.965), (-0.2, 0.988), (0.0, 0.994), (0.2, 0.97), (0.45, 0.93), (0.92, 0.88), (1.14, 0.87), (1.28, 0.83), (1.47, 0.57), (1.64, 0.63), (1.84, 0.59), (2.25, 0.7), (fin, 0.74))
    c["bras_r_coude"] = deg((debut, 22), (-4.0, 28), (-1.6, 12), (0.3, 20), (1.2, 25), (1.45, 30), (fin, 25), lisse=0.05)
    c["bras_r_paume"] = deg((debut, -78), (-5.0, -78), (-4.1, 78), (-3.4, 86), (-1.5, 86), (-0.7, 80), (0.05, 84), (0.35, 70), (1.15, 60), (1.45, 5), (fin, 0), lisse=0.03)
    c["bras_r_poignet"] = deg((debut, -12), (-5.0, -8), (-4.0, 16), (-2.95, 22), (-1.95, 18), (-1.1, 34), (-0.46, 40), (-0.1, 30), (0.0, 6), (0.08, -20), (0.24, -30), (0.5, 0), (0.85, 24), (1.18, 20), (1.42, 8), (fin, 8), lisse=0.012)
    c["doigts_r"] = [(debut, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (0.3, "ouverte"), (0.62, "tombe"), (1.18, "tombe"), (1.38, "poing"), (2.15, "poing"), (2.6, "pistolet"), (4.35, "pistolet"), (4.8, "souple")]
    # Le corps. Les jambes plient pendant que le bras recule, poussent au lâcher, puis amortissent
    c["bassin"] = p((debut, (-0.004, 0.05)), (-5.0, (-0.01, 0.045)), (-4.0, (-0.022, 0.03)), (-2.95, (-0.024, 0.038)), (-2.0, (-0.026, 0.028)), (-1.36, (-0.029, 0.058)), (-0.7, (-0.031, 0.118)), (-0.46, (-0.032, 0.118)), (-0.05, (-0.04, 0.03)), (0.25, (-0.052, -0.022)), (0.62, (-0.046, -0.012)), (1.2, (-0.026, 0.02)), (1.42, (-0.02, 0.05)), (1.75, (-0.01, 0.045)), (2.6, (0.012, 0.05)), (fin, (0.012, 0.05)), lisse=0.05)
    c["jambes"] = p((debut, 0.988), (-4.6, 0.987), (-3.6, 0.974), (-2.95, 0.965), (-2.3, 0.976), (-1.95, 0.976), (-0.85, 0.925), (-0.46, 0.912), (-0.05, 0.968), (0.18, 0.99), (0.55, 0.972), (0.95, 0.98), (1.15, 0.985), (1.45, 0.935), (1.66, 0.968), (1.84, 0.95), (2.2, 0.986), (fin, 0.988), lisse=0.035)
    c["bassin_penche"] = deg((debut, 0), (-4.6, 0), (-3.6, 4), (-2.95, 6), (-2.0, 5), (-0.85, 19), (-0.46, 21), (0.0, 10), (0.3, 3), (0.62, 3), (1.15, 1), (1.45, 9), (1.85, 5), (2.2, 1), (fin, 0), lisse=0.05)
    c["dos_penche"] = deg((debut, 2), (-4.6, 2), (-3.6, 4), (-2.0, 6), (-0.85, 17), (-0.46, 18), (0.0, 12), (0.3, 4), (0.62, 5), (1.15, 1), (1.47, 13), (1.66, 8), (1.84, 10), (2.25, 0), (2.6, -3), (fin, -2), lisse=0.04)
    c["bassin_lacet"] = deg((debut, 5), (-4.0, 1), (-2.0, 1), (-0.8, -10), (-0.46, -11), (0.05, 3), (0.35, 9), (1.15, 5), (1.45, 0), (2.6, 7), (fin, 8), lisse=0.05)
    c["dos_lacet"] = deg((debut, 3), (-4.0, 9), (-2.0, 10), (-0.8, -17), (-0.46, -19), (0.0, 4), (0.32, 17), (0.75, 12), (1.15, 8), (1.45, -5), (2.0, 0), (2.7, 9), (fin, 8), lisse=0.045)
    c["dos_roule"] = deg((debut, 2), (-4.0, 1), (-0.8, -6), (-0.2, -8), (0.1, -7), (0.5, -2), (1.15, 0), (1.45, -5), (2.0, 0), (2.8, 3), (fin, 3), lisse=0.05)
    c["bassin_roule"] = deg((debut, -2), (-2.0, -1), (-0.6, 2), (0.0, 4), (0.3, 4), (1.2, 1), (2.6, -3), (fin, -3), lisse=0.08)
    c["talon_l"] = deg((-0.42, 0), (-0.05, 14), (0.2, 34), (0.6, 22), (1.05, 6), (1.35, 0), (fin, 0), lisse=0.03)
    c["orteils_l"] = 0.0
    # Le bras gauche, coude souple, avec l'autre boule : il pend pendant que le bras droit recule, puis part en arrière quand il lance
    c["bras_l_angle"] = deg((debut, -10), (-4.6, -11), (-3.6, -20), (-2.95, -16), (-2.0, -20), (-0.95, 12), (-0.46, 16), (-0.05, -34), (0.24, -60), (0.55, -46), (0.95, -24), (1.2, -16), (1.45, 4), (2.0, -8), (fin, -8), lisse=0.05)
    c["bras_l_ecart"] = deg((debut, 9), (-4.6, 9), (-3.6, 14), (-2.0, 15), (-0.7, 22), (-0.1, 24), (0.22, 30), (0.7, 24), (1.45, 16), (2.2, 9), (fin, 9), lisse=0.05)
    c["bras_l_long"] = p((debut, 0.94), (-4.6, 0.93), (-3.6, 0.88), (-2.0, 0.87), (-0.9, 0.84), (-0.46, 0.82), (-0.05, 0.88), (0.22, 0.9), (0.6, 0.86), (1.2, 0.88), (1.45, 0.84), (2.2, 0.94), (fin, 0.94), lisse=0.05)
    c["bras_l_coude"] = deg((debut, 25), (-4.6, 25), (-3.4, 38), (-0.5, 48), (0.3, 42), (1.4, 30), (2.2, 25), (fin, 25), lisse=0.05)
    c["bras_l_paume"] = deg((debut, 25), (0.2, 40), (1.5, 10), (fin, 25), lisse=0.08)
    c["bras_l_poignet"] = deg((debut, 10), (-3.6, 14), (-0.5, 20), (0.2, 6), (1.2, 10), (fin, 10), lisse=0.05)
    if courbes:
        c.update(courbes(t, c, deg, p, debut, fin))
    # Le regard ne quitte pas la boule visée, puis cherche la caméra
    cible = np.array([0.0, -but, RAYON - SEMELLE])
    cam = np.array(camera, float)
    k = p((2.0, 0), (2.45, 1), (fin, 1))[:, None]
    loin = cible + (cam - cible) * 0
    c["regard"] = unit_mix(loin, cam, k, np.array([0, 0, 1.5]))
    c.setdefault("tete_roule", deg((debut, 2), (-3.9, 4), (-2.0, 5), (-0.6, 3), (0.2, 0), (1.2, 2), (1.42, 6), (2.2, 0), (3.0, -5), (3.7, -5), (4.1, -9), (fin, -4), lisse=0.06))
    c["tete_penche"] = deg((debut, 0), (1.2, 0), (1.42, 5), (1.75, -5), (2.4, 0), (3.05, 3), (3.4, 0), (fin, -3), lisse=0.04)

    # Souffler sur les doigts, comme un tireur
    def bouche(i):
        R, at = i["R"], i["at"]
        T = R["head"]
        q = at["head"] + mul(T, (sq.J["eye_l"] + sq.J["eye_r"]) / 2 - sq.J["head"])
        doigts = unit(mul(T, np.array([0.50, -0.06, 0.86])))
        paume = mul(T, np.array([0.45, 0.86, -0.15]))
        paume = unit(paume - doigts * (paume * doigts).sum(1, keepdims=True))
        l, p = sq.main["r"]
        pose = mains.poses["r"]["pistolet"]
        b = (mains.chaine("r", "index", pose)[-1] + mains.chaine("r", "middle", pose)[-1]) / 2 - sq.J["hand_r"]
        levres = q + mul(T, np.array([0.0, -0.027 - 0.050, -0.066]))  # le bout des doigts, à 5 cm des lèvres
        return levres - doigts * (b @ l) - paume * (b @ p) - np.cross(paume, doigts) * (b @ np.cross(p, l)), np.array([-0.75, 0.1, -0.9]), doigts, paume
    part = p((2.05, 0), (2.75, 1), (4.05, 1), (4.75, 0), lisse=0.03)
    c["bras_r_cible"] = [(part, bouche)]
    R, at, infos = poser(sq, mains, t, c)

    glisse = np.clip((t + 0.11) / 0.11, 0, 1) ** 1.6  # elle roule jusqu'au bout des doigts
    centre = boule_en_main(sq, mains, R, at, "r", glisse)
    i0 = int(np.argmin(np.abs(t)))
    v0 = (3 * centre[i0] - 4 * centre[i0 - 1] + centre[i0 - 2]) / (2 * dt)
    # La vitesse qu'il faut pour tomber sur la boule visée, dans la direction que donne le bras
    p0 = centre[i0].copy()
    monte = np.arctan2(v0[2], np.hypot(v0[0], v0[1]))
    L = np.hypot(cible[0] - p0[0], cible[1] - p0[1])
    dz = cible[2] + RAYON * 0.9 - p0[2]
    vit_juste = np.sqrt(G * L * L / (2 * np.cos(monte) ** 2 * (L * np.tan(monte) - dz)))
    dirh = unit(cible[:2] - p0[:2])
    v1 = np.array([*(dirh * np.cos(monte) * vit_juste), np.sin(monte) * vit_juste])
    apres = t > t[i0]
    centre[apres] = vol(p0, v1, t[apres] - t[i0])
    gauche = boule_en_main(sq, mains, R, at, "l")
    mines = {
        "ferme": clignements(t, [-5.6, -4.2, 0.62, 2.3, 5.1]),
        # Un tireur vise les deux yeux ouverts : un seul se ferme à la fin, pour le clin d'œil à la caméra
        "ferme_g": p((3.52, 0), (3.62, 1), (3.86, 1), (4.0, 0)),
        "plisse": p((debut, 0.25), (-3.8, 0.42), (-0.5, 0.42), (0.1, 0.3), (0.9, 0.2), (1.3, 0.85), (2.4, 0.45), (3.5, 0.75), (fin, 0.55), lisse=0.03),
        "sourcils": p((debut, 0.1), (-3.8, -0.5), (-0.2, -0.75), (0.12, 0.35), (0.95, 0.75), (1.22, -0.35), (1.8, 0.5), (2.5, 0.15), (3.45, 0.7), (fin, 0.35), lisse=0.03),
        "sourire": p((debut, 0.12), (-3.8, 0.0), (0.9, 0.05), (1.25, 1.2), (2.0, 1.15), (2.4, 0.7), (2.75, 0.2), (3.2, 0.2), (3.55, 1.0), (fin, 0.75), lisse=0.03),
        "souffle": p((2.55, 0), (2.85, 1), (3.2, 1), (3.42, 0), lisse=0.02),
        "bouche": p((0.9, 0), (1.15, 0.05), (1.34, 1.15), (1.8, 0.75), (2.3, 0.0), lisse=0.02),
    }
    return {"t": t, "R": R, "at": at, "boule": centre, "boule_g": gauche, "lache": 0.0, "v0": v1, "bras": v0, "mines": mines, "infos": infos, "impact": L / (np.cos(monte) * vit_juste)}


def aerien(sq, mains, **plus):
    """Le tir du gaucher aérien, écrit pour un droitier : le jeu le retourne. Les clés du corps et des deux bras, de la visée à
    la fin du bras, sont relevées sur un vrai tir capté en 3D (AERIEN.md) : jambes presque droites, buste couché, il ouvre les
    hanches en lançant et finit sur la pointe des pieds, une main au ciel devant, l'autre derrière."""
    def courbes(t, c, deg, p, debut, fin):
        haut, lache, vit = rad(-122), rad(56.9), 9.0
        th = piste(t, (debut, rad(38)), (-4.6, rad(38)), (-3.7, rad(20)), (-2.9, rad(15)), (-2.3, rad(20)), (-1.85, rad(19)), (-1.55, rad(8)), (-1.25, rad(-18)), (-0.95, rad(-62)), (-0.7, rad(-98)), (-0.52, haut), lisse=0.04)
        a = quintique(t, -0.5, 0, haut, 0, 0, lache, vit, 2)
        th = np.where(t > -0.5, a, th)
        a = quintique(t, 0, 0.42, lache, vit, -8, rad(143), 0, 0)
        th = np.where(t > 0, a, th)
        th = np.where(t > 0.42, np.where(t < 1.25, piste(t, (0.42, rad(143)), (0.6, rad(142)), (0.76, rad(124)), (0.98, rad(82)), (1.16, rad(70)), (1.25, rad(84)), lisse=0.02), c["bras_r_angle"]), th)
        # Après 1,3 s, il souffle sur ses doigts comme dans l'autre tir
        pli = lambda nom, *cles, lisse=0.045: np.where(t > 1.3, c[nom], deg(*cles, lisse=lisse))
        retour = lambda nom, x: (x.T + (c[nom] - x).T * p((0.85, 0), (1.35, 1))).T
        return {
            "bras_r_angle": flou(th, t, 0.01),
            "bras_r_ecart": deg((debut, 4), (-4.6, 4), (-3.0, 7), (-1.6, 8), (-1.25, 0), (-0.95, -8), (-0.6, 4), (-0.4, 9), (-0.2, 5), (0.0, 2.2), (0.17, 0), (0.3, -16), (0.5, -32), (0.7, -34), (0.95, -14), (1.2, -3), (1.5, 6), (fin, 6), lisse=0.03),
            "bras_r_long": p((debut, 0.74), (-4.6, 0.75), (-3.4, 0.9), (-2.72, 0.93), (-1.9, 0.92), (-1.4, 0.96), (-1.1, 0.9), (-0.85, 0.86), (-0.55, 0.95), (-0.42, 0.985), (-0.2, 0.99), (0.0, 0.994), (0.2, 0.985), (0.35, 0.87), (0.5, 0.79), (0.72, 0.78), (0.95, 0.85), (1.14, 0.87), (1.28, 0.83), (1.47, 0.57), (1.64, 0.63), (1.84, 0.59), (2.25, 0.7), (fin, 0.74), lisse=0.02),
            "bras_r_paume": deg((debut, -78), (-4.7, -78), (-3.7, 20), (-2.9, 62), (-1.5, 84), (-0.7, 80), (0.05, 84), (0.35, 70), (1.15, 60), (1.45, 5), (fin, 0), lisse=0.03),
            "bassin": retour("bassin", p((debut, (-0.004, 0.05)), (-4.6, (-0.01, 0.045)), (-3.4, (-0.015, 0.07)), (-2.2, (-0.015, 0.085)), (-1.3, (-0.01, 0.13)), (-0.8, (0.0, 0.17)), (-0.42, (0.012, 0.165)), (-0.2, (0.02, 0.15)), (0.0, (0.02, 0.155)), (0.22, (0.0, 0.105)), (0.5, (-0.02, 0.090)), (0.9, (-0.02, 0.105)), (fin, (0.012, 0.05)), lisse=0.045)),
            "jambes": p((debut, 0.988), (-4.6, 0.987), (-3.4, 0.978), (-2.2, 0.972), (-1.0, 0.962), (-0.46, 0.955), (-0.05, 0.976), (0.16, 0.99), (0.6, 0.99), (1.15, 0.985), (1.45, 0.935), (1.66, 0.968), (1.84, 0.95), (2.2, 0.986), (fin, 0.988), lisse=0.035),
            "bassin_penche": pli("bassin_penche", (debut, 0), (-4.6, 0), (-3.4, 2), (-2.2, 3), (-1.6, 6), (-1.2, 13), (-0.8, 20), (-0.45, 22), (-0.2, 17), (0.0, 9), (0.2, 4), (0.4, 1), (0.9, 0), (1.45, 9)),
            "dos_penche": pli("dos_penche", (debut, 2), (-4.6, 2), (-3.4, 13), (-2.4, 16), (-1.9, 21), (-1.4, 30), (-0.95, 40), (-0.4, 43), (-0.23, 37), (-0.1, 22), (0.0, 11), (0.17, 1), (0.37, -3), (0.65, -5), (1.0, -3), (1.47, 13), lisse=0.03),
            "bassin_lacet": pli("bassin_lacet", (debut, 5), (-4.0, 1), (-2.5, 1), (-1.9, -5), (-1.3, -15), (-0.9, -19), (-0.45, -18), (-0.22, -8), (0.0, 10), (0.2, 26), (0.4, 38), (0.65, 44), (0.9, 38), (1.2, 14), (1.45, 0)),
            "dos_lacet": pli("dos_lacet", (debut, 3), (-4.0, 1), (-2.2, -3), (-1.4, -5), (-0.8, -9), (-0.45, -6), (-0.22, 3), (0.0, 17), (0.2, 21), (0.5, 17), (0.9, 12), (1.2, 4), (1.45, -5), lisse=0.03),
            "dos_roule": pli("dos_roule", (debut, 2), (-4.0, -2), (-2.2, -5), (-0.9, -6), (-0.5, -12), (-0.27, -23), (-0.12, -27), (0.03, -19), (0.27, -13), (0.5, -11), (0.9, -7), (1.45, -5), lisse=0.03),
            "bassin_roule": retour("bassin_roule", deg((debut, -2), (-2.0, -1), (-0.6, -2), (-0.25, -5), (0.0, -9), (0.25, -9), (0.6, -7), (0.95, -5), (fin, -3), lisse=0.045)),
            "talon_l": deg((-0.36, 0), (-0.1, 16), (0.1, 27), (0.3, 32), (0.55, 38), (0.85, 32), (1.1, 12), (1.35, 0), (fin, 0), lisse=0.03),
            "talon_r": deg((0.05, 0), (0.25, 10), (0.5, 20), (0.8, 18), (1.05, 6), (1.3, 0), (fin, 0), lisse=0.03),
            # Les pieds pivotent sur la pointe avec les hanches
            "pied_l_ouvre": deg((-0.2, 20), (0.15, 34), (0.5, 46), (0.8, 44), (1.3, 20), lisse=0.03),
            "pied_r_ouvre": deg((0.05, 10), (0.5, -6), (0.8, -5), (1.3, 10), lisse=0.03),
            "bras_l_angle": deg((debut, -10), (-4.6, -11), (-3.4, -18), (-2.2, -21), (-1.65, -26), (-1.25, -35), (-0.95, -56), (-0.7, -73), (-0.4, -86), (-0.18, -88), (0.0, -98), (0.17, -120), (0.35, -128), (0.6, -120), (0.82, -88), (1.05, -48), (1.3, -18), (1.5, 2), (2.0, -8), (fin, -8), lisse=0.03),
            "bras_l_ecart": deg((debut, 9), (-4.6, 9), (-3.4, 13), (-2.2, 17), (-1.6, 26), (-1.1, 37), (-0.6, 40), (-0.35, 38), (-0.1, 28), (0.12, 20), (0.35, 12), (0.7, 12), (1.2, 16), (2.2, 9), (fin, 9), lisse=0.04),
            "bras_l_long": p((debut, 0.94), (-4.6, 0.93), (-2.2, 0.94), (-1.6, 0.91), (-1.3, 0.83), (-1.0, 0.68), (-0.65, 0.6), (-0.45, 0.66), (-0.28, 0.85), (-0.05, 0.95), (0.2, 0.975), (0.7, 0.97), (1.2, 0.9), (1.45, 0.84), (2.2, 0.94), (fin, 0.94), lisse=0.03),
            "bras_l_coude": deg((debut, 25), (-4.6, 25), (-2.5, 40), (-1.5, 82), (-1.0, 66), (-0.5, 42), (-0.2, 15), (0.1, 0), (0.6, 0), (1.3, 30), (2.2, 25), (fin, 25), lisse=0.05),
            "tete_roule": deg((debut, 2), (-3.9, 0), (-2.0, -4), (-0.9, -7), (-0.4, -17), (-0.1, -22), (0.15, -19), (0.5, -11), (0.9, -6), (1.2, 2), (1.42, 6), (2.2, 0), (3.0, -5), (3.7, -5), (4.1, -9), (fin, -4), lisse=0.05),
        }
    return tire(sq, mains, courbes=courbes, **plus)


# Ce que chaque style ajoute à sa capture, écrit pour un droitier : sa visée, son bras libre et sa fin, que la vidéo coupe ou que
# tout le monde fait pareil. Une clé `None` rend la main à la capture ; rien n'est écrit pour le bras qui lance et pour le corps
# autour du lâcher. `rythme` : combien de fois plus longtemps que la capture durent l'armé, puis la fin. Le lancer lui-même ne change
# pas : le jeu attend la boule 0,46 s après le haut du balancier. Bras : (instant, angle, écart, longueur, coude), les autres : (instant, valeur). Angles en degrés.
JEUX = {
    # Il vise boule haute, finit grand, main au ciel, et y reste
    "phare": {
        "rythme": (1.25, 1.6),
        "bras_r": [(-3.5, 98, -4, 0.93, 25), (-2.3, 101, -4, 0.94, 25), (-1.55, None), (0.1, None), (0.42, 157, 2, 0.985, 15), (1.15, 163, 4, 0.99, 15)],
        "bras_l": [(-3.5, -4, 10, 0.95, 25), (-1.8, -8, 12, 0.95, 25), (-0.8, -30, 16, 0.97, 25), (-0.1, -34, 16, 0.98, 25), (0.4, -24, 12, 0.98, 20), (1.15, -14, 9, 0.98, 20)],
        "dos_penche": [(0.05, None), (0.4, -4), (1.15, -6)], "bassin_penche": [(0.05, None), (0.4, 0), (1.15, -1)],
        "talon_l": [(0.05, None), (0.4, 30), (0.95, 28), (1.15, 18)], "talon_r": [(0.1, None), (0.45, 22), (0.95, 20), (1.15, 10)],
        "paume": [(0.12, None), (0.45, 25), (1.15, 10)], "poignet": [(0.3, None), (0.5, -18), (1.15, -8)],
    },
    # Tout près du corps, et la main revient aussitôt à la hanche
    "eclair": {
        "rythme": (0.5, 1.0),
        "bras_r": [(-3.5, 52, 2, 0.72, 20), (-2.3, 56, 2, 0.74, 20), (-1.55, None), (0.08, None), (0.26, 82, 0, 0.88, 20), (0.55, 22, 10, 0.6, 25), (1.15, 12, 14, 0.56, 30)],
        "bras_l": [(-3.5, 22, 6, 0.6, 30), (-1.5, 24, 6, 0.6, 30), (-0.4, 20, 8, 0.58, 35), (0.2, 6, 14, 0.58, 40), (1.15, 16, 10, 0.58, 35)],
        "dos_penche": [(0.05, None), (0.3, 3), (1.15, 1)],
        "paume": [(0.1, None), (0.5, 10), (1.15, 0)], "poignet": [(0.15, None), (0.45, 5), (1.15, 10)],
    },
    # Une statue : bras libre raide derrière, puis le bras montre la cible, paume tournée vers le ciel, sans bouger
    "piquet": {
        "rythme": (0.8, 1.9),
        "bras_r": [(-3.5, 86, -5, 0.985, 15), (-2.3, 88, -5, 0.985, 15), (-1.55, None), (0.1, None), (0.36, 96, -3, 0.99, 15), (0.6, 90, -4, 0.992, 15), (1.15, 89, -5, 0.992, 15)],
        "bras_l": [(-3.5, -30, 8, 0.985, 20), (-1.8, -40, 8, 0.985, 20), (-0.7, -78, 10, 0.985, 20), (0.0, -72, 10, 0.985, 20), (0.5, -62, 10, 0.985, 20), (1.15, -58, 10, 0.985, 20)],
        "dos_penche": [(-3.5, 20), (-2.3, 22), (-1.5, None), (0.05, None), (0.4, 17), (1.15, 18)], "bassin_penche": [(0.05, None), (0.4, 14), (1.15, 14)],
        "jambes": [(-3.5, 0.99), (0.5, 0.992), (1.15, 0.992)],
        "paume": [(0.14, None), (0.5, -45), (1.15, -78)], "poignet": [(0.3, None), (0.55, 4), (1.15, 12)],
    },
    # L'autre main montre la cible pendant que la boule recule, puis il pousse la boule du bras et du corps
    "archer": {
        "rythme": (1.1, 1.7),
        "bras_r": [(-3.5, 74, -4, 0.9, 25), (-2.3, 78, -4, 0.92, 25), (-1.55, None), (0.1, None), (0.36, 108, -2, 0.975, 15), (0.65, 98, -12, 0.98, 15), (1.15, 94, -22, 0.985, 15)],
        "bras_l": [(-3.5, 40, 6, 0.9, 25), (-2.3, 72, 4, 0.96, 20), (-1.2, 88, 2, 0.98, 20), (-0.45, 92, 4, 0.98, 20), (-0.12, 48, 18, 0.88, 30), (0.2, 2, 26, 0.72, 40), (0.6, -18, 30, 0.66, 45), (1.15, -14, 30, 0.68, 45)],
        "dos_roule": [(0.1, None), (0.5, 6), (1.15, 15)], "bassin_roule": [(0.1, None), (0.5, 3), (1.15, 7)], "tete_roule": [(0.1, None), (0.5, 6), (1.15, 16)],
        "paume": [(0.14, None), (0.45, 60), (0.75, -10), (1.15, -62)], "poignet": [(0.3, None), (0.55, -8), (1.15, 24)],
    },
    # La main libre dans le dos, et le bras retombe tout seul
    "tranquille": {
        "rythme": (1.6, 1.25),
        "bras_r": [(-3.5, 34, 4, 0.94, 25), (-2.3, 40, 3, 0.95, 25), (-1.55, None), (0.1, None), (0.34, 78, -2, 0.96, 20), (0.7, 26, 3, 0.965, 20), (0.92, -10, 6, 0.965, 20), (1.15, 8, 6, 0.95, 20)],
        "bras_l": [(-3.5, -34, -2, 0.7, 70), (-1.6, -36, -2, 0.7, 70), (-0.46, -70, 6, 0.74, 65), (-0.1, -56, 4, 0.72, 68), (0.25, -36, -2, 0.7, 70), (1.15, -33, -2, 0.7, 70)],
        "dos_penche": [(-3.5, 0), (-2.3, 1), (-1.5, None), (0.05, None), (0.4, 1), (1.15, -3)],
        "paume": [(0.14, None), (0.6, 30), (1.15, 5)], "poignet": [(0.3, None), (0.6, 22), (1.15, 14)],
    },
    # Il plonge derrière la boule : le buste reste couché et une jambe s'envole
    "plongeur": {
        "rythme": (0.95, 1.05),
        "bras_r": [(-3.5, 62, 0, 0.96, 20), (-2.3, 58, 0, 0.97, 20), (-1.55, None), (0.1, None), (0.36, 112, -6, 0.985, 15), (1.15, 122, -10, 0.985, 15)],
        "bras_l": [(-3.5, 10, 14, 0.9, 25), (-1.8, -14, 22, 0.93, 25), (-0.6, -52, 40, 0.97, 25), (0.0, -66, 40, 0.98, 25), (0.4, -92, 26, 0.98, 20), (1.15, -100, 22, 0.98, 20)],
        "dos_penche": [(-3.5, 24), (-2.3, 28), (-1.5, None), (0.05, None), (0.4, 24), (0.95, 30), (1.15, 24)], "bassin_penche": [(0.05, None), (0.4, 24), (0.95, 32), (1.15, 24)],
        "pied_l_haut": [(0.02, 0), (0.45, 0.2), (0.9, 0.26), (1.15, 0.12), (1.34, 0)], "pied_l_loin": [(0.02, 0), (0.45, 0.22), (0.9, 0.3), (1.15, 0.12), (1.34, 0)], "talon_l": [(0.05, None), (0.4, 50), (0.95, 58), (1.15, 40)],
        "paume": [(0.14, None), (0.5, 55), (1.15, 50)], "poignet": [(0.3, None), (0.55, -14), (1.15, -10)],
    },
    # Des ailes : les bras ouverts tout le long, les genoux pliés, et il plane
    "goeland": {
        "rythme": (1.35, 1.45),
        "bras_r": [(-3.5, 48, 40, 0.95, 20), (-2.4, 56, 30, 0.95, 20), (-1.55, None), (0.1, None), (0.4, 104, 30, 0.97, 15), (0.75, 92, 56, 0.975, 15), (1.15, 80, 64, 0.975, 15)],
        "bras_l": [(-3.5, 30, 46, 0.95, 20), (-1.8, 10, 58, 0.96, 20), (-0.5, -20, 66, 0.97, 20), (0.0, -14, 66, 0.97, 20), (0.5, 20, 64, 0.97, 20), (1.15, 40, 66, 0.97, 20)],
        "jambes": [(-3.5, 0.93), (-1.5, 0.91), (-0.5, 0.885), (-0.1, None), (0.1, None), (0.5, 0.9), (1.15, 0.885)],
        "dos_roule": [(0.1, None), (0.5, -8), (0.85, 8), (1.15, 10)],
        "paume": [(0.14, None), (0.5, 70), (1.15, 88)], "poignet": [(0.3, None), (0.55, -20), (0.85, 6), (1.15, -16)],
    },
    # La boule part contre la poitrine, l'autre main sur la cuisse, et le bras fauche jusqu'à l'autre épaule
    "faucheur": {
        "rythme": (0.7, 1.0),
        "bras_r": [(-3.5, 66, -14, 0.56, 30), (-2.4, 68, -12, 0.58, 30), (-1.55, None), (0.1, None), (0.36, 104, -28, 0.95, 20), (0.62, 112, -52, 0.8, 35), (1.15, 110, -58, 0.76, 40)],
        "bras_l": [(-3.5, 20, 4, 0.84, 60), (-1.2, 24, 4, 0.82, 60), (-0.4, 28, 4, 0.8, 60), (0.15, 22, 6, 0.86, 55), (0.6, -20, 16, 0.92, 35), (1.15, -28, 18, 0.92, 35)],
        "dos_lacet": [(0.05, None), (0.4, 26), (1.15, 30)], "bassin_lacet": [(0.05, None), (0.4, 22), (0.95, 26), (1.15, 18)], "talon_l": [(0.05, None), (0.4, 38), (0.95, 36), (1.15, 20)],
        "paume": [(0.14, None), (0.5, 40), (1.15, 20)], "poignet": [(0.3, None), (0.55, 10), (1.15, 20)],
    },
    # Plié en deux : la boule se balance au bout du bras, l'autre bras monte raide derrière, et la main guide la boule de gauche à droite
    "equerre": {
        "rythme": (1.0, 1.4),
        "bras_r": [(-3.5, 14, 0, 0.98, 15), (-2.9, -14, 2, 0.98, 15), (-2.3, 16, 0, 0.98, 15), (-1.7, 12, 0, 0.98, 15), (-1.2, None), (0.12, None), (0.34, 80, -2, 0.992, 15), (0.55, 76, -22, 0.992, 15), (0.78, 74, 18, 0.992, 15), (1.0, 74, -10, 0.992, 15), (1.15, 72, 0, 0.99, 15)],
        "bras_l": [(-3.5, -56, 6, 0.985, 30), (-1.5, -66, 8, 0.985, 30), (-0.46, -84, 10, 0.985, 30), (0, -100, 12, 0.985, 30), (0.4, -112, 14, 0.985, 30), (1.15, -108, 12, 0.985, 30)],
        "dos_penche": [(-3.5, 28), (-1.5, 32), (-0.46, 34), (0, 21), (0.4, 24), (1.15, 25)], "bassin_penche": [(-3.5, 16), (-0.46, 16), (0, 9), (0.4, 15), (1.15, 16)],
        "dos_roule": [(0.1, None), (0.5, 6), (0.78, -8), (1.0, 4), (1.15, 0)],
        "paume": [(0.14, None), (0.5, 60), (0.78, 100), (1.15, 78)], "poignet": [(0.3, None), (0.55, -8), (1.15, 4)],
    },
}


# Le coup de poignet du lâcher, le même pour tous les pointeurs
FOUET = [(-0.7, 34), (-0.35, 38), (-0.08, 26), (0.0, 6), (0.08, -16), (0.26, -26)]
# Accroupi, ses pieds et son bassin sont les nôtres
SOL = ("jambes", "talon_l", "talon_r", "bassin_x", "bassin_y")
# Le caractère de chaque pointeur, comme JEUX, mais ses clés sont à l'heure du geste et tiennent tout : l'attente (-7 à -3,2), la visée
# (-2,8 à -1,6), le balancier et la fin. `droit` : debout. `sans` : ce qu'on ne prend pas à la capture. `ecart` : la part gardée des
# écarts du bras qui lance, quand la vidéo le montrait de face.
POINTS = {
    # Accroupi, penché de côté, un grand élan, puis il monte derrière sa boule, la main plus haut que la tête
    "point-clocher": {
        "droit": False, "sans": SOL, "rythme": (0.8, 1.0), "ecart": 0.35,
        "bras_r": [(-7, 88, -6, 0.72, 25), (-5.6, 94, -6, 0.7, 25), (-4.4, 87, -6, 0.73, 25), (-3.2, 92, -6, 0.72, 25), (-2.6, 98, -4, 0.92, 20), (-1.6, 96, -4, 0.94, 20), (-1.2, None), (0.08, None), (0.34, 142, 4, 0.98, 15), (0.9, 158, 6, 0.99, 15), (1.7, 152, 8, 0.985, 15), (2.6, 96, 14, 0.9, 25), (3.6, 50, 6, 0.8, 25), (6.6, 60, 0, 0.75, 25)],
        "bras_l": [(-7, 24, 20, 0.8, 60), (-3.2, 24, 20, 0.8, 60), (-1.6, 30, 44, 0.93, 40), (-0.9, 16, 66, 0.97, 30), (-0.46, 8, 72, 0.98, 30), (0, 4, 66, 0.98, 30), (0.5, -6, 54, 0.97, 30), (1.7, 0, 46, 0.96, 30), (3, 24, 22, 0.82, 60), (6.6, 24, 20, 0.8, 60)],
        "bassin": [(-7, 0.02, 0.14), (-1.6, 0.02, 0.14), (-0.46, 0.035, 0.165), (0, 0.02, 0.1), (0.5, 0.005, 0.055), (1.7, 0.005, 0.06), (3.2, 0.02, 0.13), (6.6, 0.02, 0.14)], "bassin_haut": [(-7, 0.405), (-1.6, 0.41), (-0.46, 0.385), (0, 0.46), (0.5, 0.56), (1.1, 0.585), (1.7, 0.57), (3.2, 0.42), (6.6, 0.405)],
        "bassin_penche": [(-7, 5), (-0.46, 14), (0, 8), (0.5, -2), (1.7, -2), (3.2, 5), (6.6, 5)], "bassin_roule": [(-7, -2), (-0.46, -9), (0, -8), (0.6, -1), (6.6, -2)], "bassin_lacet": [(-7, 0), (-0.46, -10), (0.4, 6), (1.7, 5), (3.2, 0), (6.6, 0)],
        "dos_penche": [(-7, 12), (-1.6, 12), (-0.46, 24), (0, 14), (0.5, -2), (1.1, -6), (1.7, -4), (3.2, 12), (6.6, 12)], "dos_roule": [(-7, -5), (-3.2, -5), (-1.6, -9), (-0.46, -18), (0, -15), (0.6, 0), (1.7, 3), (3.2, -4), (6.6, -5)], "dos_lacet": [(-7, 2), (-0.46, -18), (0, 2), (0.4, 14), (1.7, 10), (3.2, 2), (6.6, 2)],
        "tete_roule": [(-7, -5), (-0.46, -8), (0.5, 0), (1.7, 5), (3.2, -4), (6.6, -5)],
        "bras_r_paume": [(-7, -84), (-3.2, -84), (-2.5, 60), (-1.5, 84), (0.1, 84), (0.5, 40), (1.1, 10), (1.7, -10), (2.6, 30), (3.6, 40), (6.6, 40)], "bras_r_poignet": [(-7, -20), (-3.2, -20), (-2.4, 14), (-1.5, 16), *FOUET, (0.6, -30), (1.7, -24), (2.6, 10), (6.6, 10)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (1.7, "ouverte"), (2.7, "souple")],
    },
    # Debout, l'autre main dans le dos : la boule l'y rejoint, il attend là, genoux pliés, puis les jambes poussent, et il reste sur la pointe des pieds, la main au ciel
    "point-grue": {
        "droit": True, "sans": (), "rythme": (1.0, 1.35),
        "bras_r": [(-7, 62, -12, 0.56, 30), (-5.7, 68, -12, 0.54, 30), (-4.4, 61, -12, 0.56, 30), (-3.2, 66, -12, 0.55, 30), (-2.7, 84, -4, 0.8, 25), (-2.3, 80, -4, 0.82, 25), (-1.75, 10, 4, 0.86, 40), (-1.3, None), (0.16, None), (0.42, 146, 2, 0.99, 15), (1.0, 158, 4, 0.992, 15), (1.9, 152, 2, 0.99, 15), (2.7, 60, 4, 0.9, 25), (3.5, 14, 8, 0.93, 25), (6.6, 10, 8, 0.93, 25)],
        "bras_l": [(-7, -34, -2, 0.7, 70), (-1.7, -34, -2, 0.7, 70), (-0.46, -44, 0, 0.72, 68), (0.4, -32, -2, 0.7, 70), (6.6, -34, -2, 0.7, 70)],
        "jambes": [(-7, 0.988), (-3, 0.986), (-2.3, 0.98), (-1.3, None), (0.1, None), (0.4, 0.993), (1.9, 0.993), (2.8, 0.985), (6.6, 0.988)],
        "talon_l": [(-7, 0), (-0.1, 0), (0.35, 34), (1.0, 36), (1.9, 28), (2.4, 0), (6.6, 0)], "talon_r": [(-7, 0), (-0.05, 0), (0.38, 28), (1.0, 32), (1.9, 26), (2.4, 0), (6.6, 0)],
        "bassin_penche": [(-7, 0), (-2.3, 1), (-1.3, 11), (-0.46, 12), (0, 5), (0.4, -2), (1.9, -2), (2.8, 0), (6.6, 0)], "bassin_roule": [(-7, -2), (6.6, -2)], "bassin_lacet": [(-7, 4), (-0.46, -4), (0.4, 8), (1.9, 8), (6.6, 4)],
        "dos_penche": [(-7, 1), (-5, 3), (-3.2, 1), (-2.3, 3), (-1.3, 16), (-0.46, 14), (0.05, 7), (0.4, -4), (1.9, -7), (2.8, 1), (6.6, 1)], "dos_roule": [(-7, 2), (-0.46, -9), (0.05, -5), (0.4, 0), (6.6, 2)], "dos_lacet": [(-7, 4), (-0.46, -14), (0.05, 4), (0.4, 14), (1.9, 12), (6.6, 4)],
        "tete_roule": [(-7, 5), (-4.5, 0), (-3.2, 4), (0, 2), (1.0, -5), (1.9, 6), (6.6, 4)],
        "bras_r_paume": [(-7, -70), (-3.2, -70), (-2.5, 20), (-1.6, 80), (0.1, 84), (0.5, 60), (1.9, 40), (2.8, 40), (6.6, 25)], "bras_r_poignet": [(-7, -12), (-3.2, -12), (-2.4, 14), (-1.5, 16), *FOUET, (0.6, -34), (1.9, -30), (2.8, 10), (6.6, 10)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (1.9, "ouverte"), (2.7, "souple")],
    },
    # Debout, tout droit : le bras bat comme un balancier, lance sec, puis bat encore, de moins en moins
    "point-metronome": {
        "droit": True, "sans": (), "rythme": (1.0, 1.0), "ecart": -0.5,
        "bras_r": [(-7, 24, 6, 0.98, 15), (-6.2, -14, 6, 0.98, 15), (-5.4, 24, 6, 0.98, 15), (-4.6, -14, 6, 0.98, 15), (-3.8, 24, 6, 0.98, 15), (-2.9, 26, 6, 0.98, 15), (-2.0, 22, 6, 0.98, 15), (-1.3, None), (0.1, None), (0.3, 84, 0, 0.99, 15), (0.95, 80, 0, 0.99, 15), (1.4, -30, 8, 0.985, 15), (1.95, 28, 6, 0.985, 15), (2.5, -20, 6, 0.985, 15), (3.05, 16, 6, 0.985, 15), (3.6, -8, 6, 0.985, 15), (4.2, 4, 6, 0.985, 15), (6.6, 4, 6, 0.985, 15)],
        "bras_l": [(-7, 2, 7, 0.985, 30), (-0.46, 0, 8, 0.985, 30), (0.1, -6, 10, 0.985, 30), (6.6, 2, 7, 0.985, 30)],
        "jambes": [(-7, 0.99), (-0.46, 0.984), (0.2, 0.992), (6.6, 0.99)], "talon_l": [(-7, 0), (6.6, 0)], "talon_r": [(-7, 0), (6.6, 0)],
        "bassin_penche": [(-7, 0), (-0.46, 3), (0, 8), (0.5, 0), (6.6, 0)], "bassin_roule": [(-7, 0), (6.6, 0)], "bassin_lacet": [(-7, 0), (6.6, 0)],
        "dos_penche": [(-7, 0), (-1.3, 1), (-0.46, 5), (0, 12), (0.5, -3), (0.95, -4), (1.6, 0), (6.6, 0)], "dos_roule": [(-7, 0), (-0.46, -4), (0.3, 0), (6.6, 0)], "dos_lacet": [(-7, 0), (-0.46, -4), (0, 0), (0.3, 5), (1.4, -2), (6.6, 0)],
        "tete_roule": [(-7, 0), (6.6, 0)],
        "bras_r_paume": [(-7, 20), (-3, 40), (-1.4, 80), (0.1, 84), (0.5, 70), (1.4, 20), (6.6, 15)], "bras_r_poignet": [(-7, 6), (-1.5, 12), *FOUET, (0.5, 10), (0.95, 16), (1.4, 0), (6.6, 6)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (0.9, "ouverte"), (1.3, "souple")],
    },
    # Accroupi, la boule à bout de bras : un grand balancier d'un trait, puis le bras se replie, poing fermé devant la poitrine
    "point-boxeur": {
        "droit": False, "sans": SOL, "rythme": (0.85, 1.0),
        "bras_r": [(-7, 82, -4, 0.97, 20), (-5.6, 88, -4, 0.98, 20), (-4.4, 81, -4, 0.97, 20), (-3.2, 87, -4, 0.98, 20), (-2.2, 84, -4, 0.98, 20), (-1.5, 80, -3, 0.98, 20), (-1.05, None), (0.1, None), (0.24, 112, -4, 0.9, 22), (0.5, 84, -16, 0.5, 25), (0.75, 74, -18, 0.42, 25), (1.0, 80, -17, 0.47, 25), (1.25, 72, -18, 0.41, 25), (2.3, 72, -18, 0.42, 25), (3.2, 70, -4, 0.9, 20), (6.6, 82, -4, 0.97, 20)],
        "bras_l": [(-7, 30, 14, 0.7, 50), (-1.5, 30, 14, 0.7, 50), (-0.46, 34, 16, 0.72, 45), (0, -30, 14, 0.94, 30), (0.3, -58, 14, 0.985, 30), (1.0, -50, 14, 0.98, 30), (2.3, -44, 14, 0.97, 30), (3.2, 26, 14, 0.72, 50), (6.6, 30, 14, 0.7, 50)],
        "bassin": [(-7, 0.02, 0.14), (-0.46, 0.03, 0.165), (0.1, 0.02, 0.09), (0.5, 0.015, 0.1), (2.3, 0.02, 0.12), (6.6, 0.02, 0.14)], "bassin_haut": [(-7, 0.4), (-0.46, 0.4), (0.1, 0.46), (0.5, 0.45), (2.3, 0.42), (6.6, 0.4)],
        "bassin_penche": [(-7, 5), (-0.46, 14), (0.2, 3), (6.6, 5)], "bassin_roule": [(-7, 0), (6.6, 0)], "bassin_lacet": [(-7, 0), (-0.46, -10), (0.3, 8), (2.3, 4), (6.6, 0)],
        "dos_penche": [(-7, 10), (-1.5, 12), (-0.46, 24), (0.2, 6), (0.6, 10), (2.3, 11), (6.6, 10)], "dos_roule": [(-7, 0), (-0.46, -9), (0.3, 0), (6.6, 0)], "dos_lacet": [(-7, 2), (-0.46, -22), (0.05, 4), (0.4, 24), (2.3, 18), (3.2, 2), (6.6, 2)],
        "tete_roule": [(-7, 2), (0.3, 2), (0.7, -7), (2.3, -6), (3.2, 2), (6.6, 2)],
        "bras_r_paume": [(-7, 84), (0.1, 84), (0.3, 30), (0.55, -10), (2.3, -10), (3.2, 60), (6.6, 84)], "bras_r_poignet": [(-7, 12), (-1.5, 16), *FOUET, (0.5, 6), (2.3, 6), (6.6, 12)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (0.22, "ouverte"), (0.5, "poing"), (2.3, "poing"), (3.1, "souple")],
    },
    # Accroupi, couché du côté de la boule qui frôle le sol, l'autre main dans le dos. Très lent. Puis la main dit « doucement »
    "point-taupe": {
        "droit": False, "sans": SOL, "rythme": (1.3, 1.0), "ecart": 0.5,
        "bras_r": [(-7, 26, 8, 0.97, 20), (-5.8, 18, 8, 0.98, 20), (-4.5, 26, 8, 0.97, 20), (-3.2, 20, 8, 0.98, 20), (-2.6, None), (0.1, None), (0.32, 84, -2, 0.985, 18), (0.7, 58, -10, 0.98, 18), (1.0, 68, -12, 0.98, 18), (1.3, 52, -12, 0.98, 18), (1.6, 62, -12, 0.98, 18), (1.9, 48, -10, 0.98, 18), (2.3, 46, -8, 0.98, 18), (3.3, 26, 8, 0.97, 20), (6.6, 26, 8, 0.97, 20)],
        "bras_l": [(-7, -36, 4, 0.68, 66), (-0.46, -44, 6, 0.7, 66), (0.3, -34, 4, 0.68, 66), (6.6, -36, 4, 0.68, 66)],
        "bassin": [(-7, -0.005, 0.15), (-0.46, -0.005, 0.15), (0.2, 0.015, 0.12), (2.3, 0.01, 0.12), (6.6, -0.005, 0.15)], "bassin_haut": [(-7, 0.385), (-0.46, 0.387), (0.2, 0.42), (2.3, 0.4), (6.6, 0.385)],
        "bassin_penche": [(-7, 9), (-0.46, 9), (0.2, 6), (6.6, 9)], "bassin_roule": [(-7, -9), (-0.46, -9), (0.3, -4), (2.3, -4), (6.6, -9)], "bassin_lacet": [(-7, 0), (6.6, 0)],
        "dos_penche": [(-7, 23), (-0.46, 22), (0.2, 14), (0.8, 17), (2.3, 18), (6.6, 23)], "dos_roule": [(-7, -20), (-0.46, -20), (0.2, -10), (0.8, -2), (2.3, -2), (3.3, -18), (6.6, -20)], "dos_lacet": [(-7, 0), (-0.46, -3), (0.3, 12), (2.3, 10), (6.6, 0)],
        "tete_roule": [(-7, -12), (-0.46, -14), (0.3, -4), (1.0, 5), (2.3, 5), (3.3, -10), (6.6, -12)],
        "bras_r_paume": [(-7, 70), (-2.6, 80), (0.1, 84), (0.6, 88), (2.3, 88), (6.6, 70)], "bras_r_poignet": [(-7, 8), (-1.5, 12), *FOUET, (0.7, 14), (1.0, -18), (1.3, 14), (1.6, -16), (1.9, 10), (6.6, 8)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (2.3, "ouverte"), (3.2, "souple")],
    },
    # Accroupi, recroquevillé, figé longtemps. Un geste court et sec, et l'avant-bras retombe sur la cuisse : il regarde
    "point-penseur": {
        "droit": False, "sans": SOL, "rythme": (0.6, 1.0), "ecart": 0.5,
        "bras_r": [(-7, 38, -22, 0.62, 30), (-1.7, 38, -22, 0.62, 30), (-1.0, None), (0.08, None), (0.24, 92, -8, 0.88, 22), (0.55, 48, -10, 0.68, 30), (0.8, 42, -8, 0.64, 32), (6.6, 40, -14, 0.63, 30)],
        "bras_l": [(-7, 44, -20, 0.6, 35), (-1.7, 44, -20, 0.6, 35), (-0.46, -52, 26, 0.62, 45), (0.1, -40, 24, 0.66, 45), (0.6, 40, -16, 0.6, 35), (6.6, 44, -20, 0.6, 35)],
        "bassin": [(-7, 0.02, 0.15), (-0.46, 0.02, 0.16), (0.15, 0.02, 0.12), (0.8, 0.02, 0.15), (6.6, 0.02, 0.15)], "bassin_haut": [(-7, 0.39), (-0.46, 0.39), (0.15, 0.42), (0.8, 0.39), (6.6, 0.39)],
        "bassin_penche": [(-7, 14), (6.6, 14)], "bassin_roule": [(-7, 0), (6.6, 0)], "bassin_lacet": [(-7, 0), (6.6, 0)],
        "dos_penche": [(-7, 34), (-4.6, 35), (-1.7, 34), (-0.46, 34), (0.15, 20), (0.7, 32), (2.5, 35), (6.6, 34)], "dos_roule": [(-7, 0), (-0.46, -10), (0.3, 0), (6.6, 0)], "dos_lacet": [(-7, 0), (-0.46, -14), (0.2, 8), (0.8, 0), (6.6, 0)],
        "tete_roule": [(-7, 0), (0.8, 0), (1.8, 10), (3.2, 10), (6.6, 0)],
        "bras_r_paume": [(-7, 20), (-1.8, 20), (-1.0, 80), (0.08, 84), (0.4, 50), (0.8, 40), (6.6, 30)], "bras_r_poignet": [(-7, 4), (-1.4, 12), *FOUET, (0.5, 6), (6.6, 6)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (0.3, "ouverte"), (0.6, "tombe"), (3.0, "tombe"), (3.6, "souple")],
    },
    # Accroupi, les deux bras tendus devant : la boule part plus haut que la tête derrière lui, et il finit bras grands ouverts
    "point-moulin": {
        "droit": False, "sans": SOL, "rythme": (1.1, 1.0), "ecart": 0.1,
        "bras_r": [(-7, 88, -6, 0.98, 20), (-5.7, 94, -6, 0.98, 20), (-4.4, 87, -6, 0.98, 20), (-3.2, 92, -6, 0.98, 20), (-2.0, 88, -6, 0.98, 20), (-1.5, None), (0.1, None), (0.34, 118, 10, 0.985, 15), (0.8, 112, 48, 0.99, 15), (1.6, 100, 62, 0.99, 15), (2.3, 92, 60, 0.99, 15), (3.3, 80, -4, 0.96, 20), (6.6, 88, -6, 0.98, 20)],
        "bras_l": [(-7, 90, 2, 0.98, 20), (-5.7, 84, 2, 0.98, 20), (-4.4, 91, 2, 0.98, 20), (-3.2, 86, 2, 0.98, 20), (-1.8, 88, 4, 0.98, 20), (-0.46, 84, 14, 0.98, 20), (0, 60, 48, 0.985, 20), (0.35, 60, 66, 0.99, 20), (0.8, 84, 66, 0.99, 20), (2.3, 86, 62, 0.99, 20), (3.3, 86, 4, 0.98, 20), (6.6, 90, 2, 0.98, 20)],
        "bassin": [(-7, 0.02, 0.15), (-0.46, 0.03, 0.18), (0.1, 0.02, 0.08), (0.7, 0.01, 0.07), (2.3, 0.01, 0.075), (3.3, 0.02, 0.14), (6.6, 0.02, 0.15)], "bassin_haut": [(-7, 0.4), (-1.5, 0.41), (-0.46, 0.44), (0.05, 0.46), (0.7, 0.54), (2.3, 0.53), (3.3, 0.42), (6.6, 0.4)],
        "bassin_penche": [(-7, 6), (-0.46, 22), (0.2, 4), (0.7, 0), (2.3, 0), (6.6, 6)], "bassin_roule": [(-7, 0), (6.6, 0)], "bassin_lacet": [(-7, 0), (-0.46, -12), (0.3, 8), (2.3, 4), (6.6, 0)],
        "dos_penche": [(-7, 12), (-1.8, 14), (-0.46, 34), (0.2, 8), (0.7, 0), (2.3, 0), (3.3, 12), (6.6, 12)], "dos_roule": [(-7, 0), (-0.46, -10), (0.3, 0), (0.9, -7), (1.6, 7), (2.3, 0), (6.6, 0)], "dos_lacet": [(-7, 0), (-0.46, -22), (0.05, 2), (0.4, 14), (0.9, 4), (6.6, 0)],
        "tete_roule": [(-7, 0), (0.4, 0), (0.9, 6), (1.6, -6), (2.3, 0), (6.6, 0)],
        "bras_r_paume": [(-7, 84), (0.1, 84), (0.5, 60), (2.3, 60), (6.6, 84)], "bras_r_poignet": [(-7, 8), (-1.5, 14), *FOUET, (0.6, -20), (2.3, -14), (6.6, 8)],
        "doigts_r": [(-7, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (2.3, "ouverte"), (3.2, "souple")],
    },
}


def rythme(jeu):
    """(l'heure des clés à chaque instant du geste, l'instant où il quitte sa fin)."""
    d, e = jeu.get("rythme", (1, 1))
    t = np.arange(-8, 8, 1 / 240)
    doux = lambda a, b: (lambda x: x * x * (3 - 2 * x))(np.clip((t - a) / (b - a), 0, 1))
    # Autour du balancier et du lâcher, l'heure passe comme dans la capture
    vite = 1 + (1 / d - 1) * (1 - doux(-1.0, -0.5)) + (1 / e - 1) * doux(0.2, 0.45)
    h = np.cumsum(vite) / 240
    h -= np.interp(0, t, h)
    return lambda x: np.interp(x, t, h), float(np.interp(1.12, h, t))


def clefs(t, cles):
    """(valeurs, parts) d'une liste de clés de JEUX : la part vaut 0 là où la capture garde la main."""
    pleines = [k for k in cles if k[1] is not None]
    v = [piste(t, *((k[0], k[j]) for k in pleines), lisse=0.03) for j in range(1, len(pleines[0]))]
    return v, np.clip(piste(t, *((k[0], float(k[1] is not None)) for k in cles), lisse=0.02), 0, 1)


def capte(sq, mains, tir, lacher=None, jeu=None, point=False):
    """Un tir relevé sur une vidéo (capter.py, tirs.json), posé sur la base de `tire` : elle garde les mains, le regard, l'avant et
    l'après. `lacher` : la place où la boule doit partir. Le bras et le bassin y vont, le moins possible. `jeu` : voir JEUX.
    `point` : un point, posé sur `pointe`. Ses clés, à l'heure du geste, tiennent tout le reste (POINTS)."""
    T, jeu = np.array(tir["t"]), jeu or {}
    if point:
        tir = {k: v for k, v in tir.items() if k not in jeu["sans"]}
        tir["bras_r_ecart"] = [x * jeu.get("ecart", 1) for x in tir["bras_r_ecart"]]
    regle = np.zeros(5)  # bras (degrés), écart (degrés), buste (degrés), bassin (centimètres, deux sens)

    heure, fini = rythme(jeu)

    def courbes(t, c, deg, p, debut, fin):
        h = heure(t) if jeu else t
        cle = t if point else h
        part = np.ones_like(t) if point else p((-4.3, 0), (-3.45, 1), (fini, 1), (fini + (0.42 if fini > 1.3 else 0.3), 0), lisse=0.03) if jeu else p((T[0] - 0.75, 0), (T[0] + 0.1, 1), (min(T[-1], 1.0) - 0.06, 1), (1.36, 0), lisse=0.03)
        pres, large = (np.exp(-0.5 * (t / l) ** 2) for l in (0.16, 0.3))
        sur = lambda nom: flou(np.interp(h, T, tir[nom]), t, 0.018)
        out = {}
        for nom in tir:
            if nom in ("t", "bassin_x", "bassin_y") or nom[7:] in ("angle", "ecart", "coude"):
                continue
            x = sur(nom)
            if nom in jeu:
                (v,), k = clefs(cle, jeu[nom])
                x = x + (v - x) * k
            if nom == "dos_penche":
                x = x + regle[2] * pres
            if "long" not in nom and nom != "jambes":
                x = rad(x)
            base = np.broadcast_to(np.asarray(c.get(nom, 0.0), float), t.shape)
            out[nom] = base + (x - base) * part
        # Un bras tendu sur le côté n'a plus d'angle sûr : les bras se mélangent par leur direction et celle du coude
        for s_ in "rl":
            dehors = SENS[s_]
            noms = [f"bras_{s_}_{k}" for k in ("angle", "ecart", "coude")]

            def sens(th, ph, w):
                d = np.stack([dehors * np.sin(ph), -np.sin(th) * np.cos(ph), -np.cos(th) * np.cos(ph)], -1)
                e = np.stack([dehors * np.sin(w), np.cos(th) * np.cos(w), -np.sin(th) * np.cos(w)], -1)
                return d, unit(e - d * (e * d).sum(1, keepdims=True))
            tenu = [np.stack([np.interp(h, T, x[:, k]) for k in range(3)], 1) for x in sens(*(rad(np.array(tir[n])) for n in noms))]
            if f"bras_{s_}" in jeu:
                (an, ec, lo, co), k = clefs(cle, jeu[f"bras_{s_}"])
                tenu = [unit(x + (y - x) * k[:, None]) for x, y in zip(tenu, sens(rad(an), rad(ec), rad(co)))]
                x = sur(f"bras_{s_}_long")
                x = x + (lo - x) * k
                x = c[f"bras_{s_}_long"] + (x - c[f"bras_{s_}_long"]) * part
                out[f"bras_{s_}_long"] = np.minimum(x, 0.995)
            repos = sens(*(np.broadcast_to(np.asarray(c[n], float), t.shape) for n in noms))
            d, e = (unit(flou(x * (1 - part[:, None]) + y * part[:, None], t, k)) for x, y, k in zip(repos, tenu, (0.02, 0.06)))
            i0 = int(np.argmin(np.abs(t)))
            th = np.unwrap(np.arctan2(-d[:, 1], -d[:, 2]))
            th -= 2 * np.pi * np.round((th[i0] - rad(40 if s_ == "r" else -50)) / (2 * np.pi))
            ar = np.stack([0 * th, np.cos(th), -np.sin(th)], -1)
            de = np.array([dehors, 0, 0.0]) - d * d[:, :1] * dehors
            w = np.unwrap(np.arctan2((e * de).sum(1) / np.maximum((de ** 2).sum(1), 0.01), (e * ar).sum(1)))
            out[noms[0]] = th + (rad(regle[0]) * pres if s_ == "r" else 0)
            out[noms[1]] = np.arcsin(np.clip(d[:, 0] * dehors, -1, 1)) + (rad(regle[1]) * pres if s_ == "r" else 0)
            out[noms[2]] = w
        if point:
            k = regle[3:] / 100 * large[:, None]
            for nom in ("bassin_haut", "bras_r_paume", "bras_r_poignet", "bras_l_paume", "bras_l_poignet", "tete_penche"):
                if nom in jeu:
                    v = clefs(t, jeu[nom])[0][0]
                    out[nom] = v if nom == "bassin_haut" else rad(v)
            out["doigts_r"] = jeu["doigts_r"]
            if not jeu["droit"]:
                out["bassin"] = np.stack(clefs(t, jeu["bassin"])[0], 1) + k
                return out
        b = np.stack([sur("bassin_x") + regle[3] / 100 * large, sur("bassin_y") + regle[4] / 100 * large], 1)
        b = np.clip(b, [-0.12, -0.12], [0.1, 0.2])
        out["bassin"] = c["bassin"] + (b - c["bassin"]) * part[:, None]
        # La main après le lâcher, et un pied qui quitte le sol
        for nom in ("paume", "poignet"):
            if nom in jeu and not point:
                (v,), k = clefs(h, jeu[nom])
                out["bras_r_" + nom] = c["bras_r_" + nom] + (rad(v) - c["bras_r_" + nom]) * k * part
        if jeu and not point:
            suite = [x for x in c["doigts_r"] if x[0] > fini + 0.15]
            out["doigts_r"] = [x for x in c["doigts_r"] if x[0] < 0.1] + [(fini, "ouverte")] + suite
        if "pied_l_haut" in jeu:
            loin, haut = (clefs(h, jeu["pied_l_" + k])[0][0] for k in ("loin", "haut"))
            out["pied_l_haut"] = haut
            out["pied_l"] = c["pied_l"] + np.stack([0 * t, loin], 1)
        # Les pieds pivotent sur la pointe avec les hanches, quand les talons sont levés
        for s_, repos in (("l", 20), ("r", 10)):
            leve = np.clip(out[f"talon_{s_}"] / rad(18), 0, 1)
            out[f"pied_{s_}_ouvre"] = rad(repos) + SENS[s_] * 0.55 * np.clip(out["bassin_lacet"], rad(-20), rad(50)) * leve
        return out

    faire = lambda: pointe(sq, mains, courbes=courbes, droit=jeu["droit"]) if point else tire(sq, mains, courbes=courbes)
    g = faire()
    if lacher is None:
        return g
    i0 = int(np.argmin(np.abs(g["t"])))
    pas, poids, borne = np.array([4.0, 4, 4, 2, 2]), np.array([10.0, 6, 4, 3, 5]), np.array([24, 14, 20, 7, 18])
    mieux = None
    for _ in range(12):
        e = g["boule"][i0] - lacher
        if mieux is None or np.linalg.norm(e) < mieux[0]:
            mieux = np.linalg.norm(e), regle.copy(), g
        if mieux[0] < 0.012:
            break
        garde, A = regle.copy(), []
        for k in range(5):
            regle[:] = garde
            regle[k] += pas[k]
            A.append((faire()["boule"][i0] - g["boule"][i0]) / pas[k])
        # L'écart à ce qui a été capté reste le plus petit possible
        A = np.array(A).T * poids
        x = np.linalg.solve(A.T @ A + np.eye(5) * 2e-5, A.T @ (A @ (garde / poids) - e))
        regle[:] = np.clip(garde + np.clip(x * poids - garde, -6, 6), -borne, borne)
        g = faire()
    _, regle, g = mieux
    g["regle"], g["reste"] = regle, float(np.linalg.norm(g["boule"][i0] - lacher))
    return g


def unit_mix(a, b, k, depuis_):
    """D'un point regardé à l'autre, en tournant plutôt qu'en ligne droite."""
    da, db = np.asarray(a, float) - depuis_, np.asarray(b, float) - depuis_
    na, nb = np.linalg.norm(da), np.linalg.norm(db)
    d = unit(da / na * (1 - k) + db / nb * k)
    return depuis_ + d * (na * (1 - k) + nb * k)


def clignements(t, quand):
    out = np.zeros_like(t)
    for q in quand:
        x = (t - q) / 0.075
        out = np.maximum(out, np.where(x < 0, np.clip(1 + x, 0, 1), np.clip(1 - x * 0.55, 0, 1)))
    return out


def accroupi(t):
    return {
        "accroupi": 1.0, "pied_r": np.array([-0.085, -0.1]), "pied_l": np.array([0.135, 0.02]), "pied_r_ouvre": rad(4), "pied_l_ouvre": rad(24),
        "talon_r": rad(38), "talon_l": rad(56), "genou_r": rad(2), "genou_l": rad(38), "genou_r_haut": 0.75, "genou_l_haut": 0.25,
        "bassin": np.array([0.02, 0.135]), "bassin_haut": 0.42,
        "bras_l_angle": rad(18), "bras_l_ecart": rad(26), "bras_l_long": 0.86, "bras_l_coude": rad(45), "bras_l_paume": rad(30), "doigts_l": [(t[0], "prise")],
    }


def pointe(sq, mains, dt=1 / 120, debut=-7.0, fin=6.6, but=8.2, donnee=5.2, courbes=None, droit=False):
    """Le point, accroupi : il fait sauter la boule, vise la donnée, lance en demi-portée, puis pousse la boule du corps.
    `courbes` : ce qui change dans un autre style, qui garde la boule en main. `droit` : il pointe debout."""
    t = np.arange(debut, fin + dt / 2, dt)
    c = accroupi(t)
    deg = lambda *k, lisse=0.0: rad(piste(t, *k, lisse=lisse))
    p = lambda *k, lisse=0.0: piste(t, *k, lisse=lisse)
    haut, lache, vit = rad(-52), rad(54), 7.6
    th = piste(t, (debut, rad(40)), (-2.9, rad(40)), (-2.1, rad(66)), (-1.55, rad(68)), lisse=0.06)
    a = quintique(t, -1.5, -0.62, rad(68), 0, 0, rad(-50), -0.2, 0.5)
    th = np.where(t > -1.5, a, th)
    a = quintique(t, -0.62, -0.4, rad(-50), -0.2, 0.5, haut, 0, 4)
    th = np.where(t > -0.62, a, th)
    a = quintique(t, -0.4, 0, haut, 0, 4, lache, vit, 3)
    th = np.where(t > -0.4, a, th)
    a = quintique(t, 0, 0.32, lache, vit, 3, rad(102), 0, 0)
    th = np.where(t > 0, a, th)
    a = piste(t, (0.32, rad(102)), (0.8, rad(96)), (1.4, rad(88)), (2.0, rad(80)), (2.6, rad(84)), (3.6, rad(82)), (4.4, rad(46)), (fin, rad(40)), lisse=0.05)
    th = np.where(t > 0.32, a, th)
    c["bras_r_angle"] = th
    c["bras_r_ecart"] = deg((debut, 2), (-2.9, 2), (-2.0, -3), (-1.5, -3), (-0.9, 13), (-0.4, 15), (-0.12, 13), (0.05, 6), (0.32, -4), (1.2, -2), (1.9, 6), (2.7, 22), (3.5, 24), (4.4, 4), (fin, 2), lisse=0.03)
    c["bras_r_long"] = p((debut, 0.77), (-2.9, 0.77), (-2.0, 0.95), (-1.5, 0.96), (-0.9, 0.985), (0.0, 0.99), (0.25, 0.965), (0.8, 0.9), (1.6, 0.88), (3.6, 0.88), (4.4, 0.77), (fin, 0.77), lisse=0.03)
    c["bras_r_coude"] = deg((debut, 20), (-2.0, 25), (-0.9, 14), (0.3, 24), (2.0, 30), (fin, 20), lisse=0.05)
    # La boule saute deux fois dans la main avant de lancer
    sauts = [] if courbes else [(-5.9, 0.125), (-4.75, 0.16)]
    creux = sum(np.exp(-((t - (a_ - 0.09)) / 0.075) ** 2) * -1 + np.exp(-((t - (a_ + 0.02)) / 0.05) ** 2) * 0.55 + np.exp(-((t - (a_ + 2 * np.sqrt(2 * h / G) + 0.05)) / 0.085) ** 2) * -1.0 for a_, h in sauts)
    c["bras_r_angle"] = c["bras_r_angle"] + 0.075 * creux
    c["bras_r_paume"] = deg((debut, -84), (-3.1, -84), (-2.2, 74), (-1.5, 84), (0.05, 84), (0.35, 70), (1.2, 60), (2.0, 20), (2.7, -28), (3.5, -30), (4.4, -20), (fin, -20), lisse=0.03)
    c["bras_r_poignet"] = deg((debut, -14), (-3.0, -10), (-2.1, 14), (-1.5, 16), (-0.7, 34), (-0.35, 38), (-0.08, 26), (0.0, 6), (0.08, -16), (0.26, -26), (0.6, 14), (1.0, 34), (1.7, 24), (2.7, -18), (3.5, -20), (4.3, 10), (fin, 10), lisse=0.012)
    c["doigts_r"] = [(debut, "coupe"), (-3.2, "coupe"), (-2.4, "prise"), (-0.045, "prise"), (0.02, "ouverte"), (0.4, "ouverte"), (0.95, "tombe"), (2.0, "tombe"), (2.7, "ouverte"), (3.5, "ouverte"), (4.3, "souple")]
    pousse = p((1.35, 0), (2.2, 0.55), (2.9, 1.0), (3.5, 1.0), (4.1, 0), lisse=0.1)  # il pousse la boule du corps, de loin
    c["bassin"] = p((debut, (0.02, 0.14)), (-2.6, (0.02, 0.14)), (-1.5, (0.02, 0.12)), (-0.5, (0.025, 0.165)), (0.0, (0.02, 0.11)), (0.3, (0.012, 0.075)), (1.2, (0.012, 0.09)), (fin, (0.02, 0.125)), lisse=0.06) + pousse[:, None] * [0.045, 0]
    c["bassin_haut"] = p((debut, 0.405), (-2.6, 0.405), (-1.5, 0.43), (-0.5, 0.415), (0.0, 0.455), (0.3, 0.485), (1.0, 0.46), (3.6, 0.45), (fin, 0.415), lisse=0.06)
    c["bassin_penche"] = deg((debut, 6), (-2.6, 6), (-1.5, 2), (-0.5, 16), (0.0, 8), (0.3, 2), (1.2, 1), (fin, 5), lisse=0.05)
    c["dos_penche"] = deg((debut, 15), (-2.6, 15), (-1.5, 9), (-0.5, 19), (0.0, 12), (0.35, 6), (1.2, 8), (2.8, 5), (fin, 13), lisse=0.05)
    c["dos_lacet"] = deg((debut, 4), (-1.5, 6), (-0.5, -11), (0.0, 1), (0.32, 11), (1.2, 8), (fin, 5), lisse=0.045)
    c["bassin_lacet"] = deg((debut, 0), (-1.5, 0), (-0.5, -4), (0.3, 3), (fin, 0), lisse=0.05)
    c["dos_roule"] = deg((debut, 0), (-1.5, 0), (-0.5, -7), (0.0, -6), (0.4, -2), (1.2, 0), (fin, 0), lisse=0.05) + rad(13) * pousse
    c["bassin_roule"] = rad(5) * pousse
    c["tete_roule"] = deg((debut, 3), (-2.0, 4), (0.0, 2), (1.2, 0), (fin, 0), lisse=0.06) + rad(17) * pousse
    c["bras_l_angle"] = deg((debut, 22), (-1.5, 18), (-0.5, 24), (0.0, -10), (0.3, -28), (1.0, -16), (2.0, 4), (fin, 20), lisse=0.05)
    c["bras_l_ecart"] = deg((debut, 27), (-1.5, 28), (0.3, 40), (1.4, 32), (fin, 27), lisse=0.05) + rad(-12) * pousse
    c["bras_l_long"] = p((debut, 0.84), (0.3, 0.9), (fin, 0.84), lisse=0.05)
    c["talon_l"] = deg((debut, 56), (-0.5, 56), (0.3, 62), (1.4, 58), (fin, 56), lisse=0.05)
    c["talon_r"] = deg((debut, 38), (-0.5, 34), (0.3, 44), (1.4, 40), (fin, 38), lisse=0.05)
    if courbes:
        if droit:
            c.update({k: v for k, v in debout(t).items() if not k.startswith("bras")}, accroupi=0.0, genou_r_haut=0.0, genou_l_haut=0.0, talon_l=0.0, talon_r=0.0)
        c.update(courbes(t, c, deg, p, debut, fin))
    D, B = np.array([0.0, -donnee, 0.0]), np.array([0.12, -but, 0.03])
    k = p((-4.35, 1), (-3.9, 0), (-3.3, 0), (-2.95, 1), (-2.5, 1), (-2.1, 0), (0.9, 0), (1.7, 0.7), (3.4, 1), (fin, 1))[:, None]
    c["regard"] = D * (1 - k) + B * k
    c["tete_penche"] = deg((debut, 0), (4.0, 0), (4.25, 9), (4.5, -3), (4.8, 6), (5.1, 0), (fin, 0), lisse=0.03)  # « pas mal »
    R, at, infos = poser(sq, mains, t, c)
    glisse = np.clip((t + 0.11) / 0.11, 0, 1) ** 1.6  # elle roule jusqu'au bout des doigts
    centre = boule_en_main(sq, mains, R, at, "r", glisse)
    i0 = int(np.argmin(np.abs(t)))
    v0 = (3 * centre[i0] - 4 * centre[i0 - 1] + centre[i0 - 2]) / (2 * dt)
    p0 = centre[i0].copy()
    monte = np.arctan2(v0[2], np.hypot(v0[0], v0[1]))
    L, dz = np.hypot(D[0] - p0[0], D[1] - p0[1]), RAYON - SEMELLE - p0[2]
    vit_juste = np.sqrt(G * L * L / (2 * np.cos(monte) ** 2 * (L * np.tan(monte) - dz)))
    dirh = unit(D[:2] - p0[:2])
    v1 = np.array([*(dirh * np.cos(monte) * vit_juste), np.sin(monte) * vit_juste])
    apres = t > t[i0]
    centre[apres] = vol(p0, v1, t[apres] - t[i0])
    for a_, h in sauts:  # en l'air, la boule ne suit plus la main
        T = 2 * np.sqrt(2 * h / G)
        i, j_ = int(np.argmin(np.abs(t - a_))), int(np.argmin(np.abs(t - a_ - T)))
        x = (t[i:j_ + 1] - t[i]) / (t[j_] - t[i])
        T = t[j_] - t[i]
        droit = centre[i] * (1 - x)[:, None] + centre[j_] * x[:, None]
        droit[:, 2] += G / 2 * T * T * x * (1 - x)
        centre[i:j_ + 1] = droit
    mines = {
        "ferme": clignements(t, [-6.4, -4.1, -3.0, 0.75, 2.05, 4.3, 5.6]),
        "ferme_g": np.zeros_like(t),
        "plisse": p((debut, 0.3), (-2.2, 0.7), (-0.3, 0.8), (0.3, 0.35), (1.6, 0.6), (3.0, 0.8), (3.9, 0.5), (fin, 0.45), lisse=0.03),
        "sourcils": p((debut, 0.1), (-2.2, -0.45), (-0.2, -0.6), (0.25, 0.3), (1.6, 0.5), (2.8, 0.95), (3.5, 0.9), (4.0, 0.1), (4.3, 0.6), (fin, 0.3), lisse=0.03),
        "sourire": p((debut, 0.15), (-2.0, 0.0), (1.6, 0.0), (2.9, 0.1), (3.6, 0.35), (4.1, 0.85), (fin, 0.8), lisse=0.03),
        "souffle": p((1.6, 0), (2.4, 0.4), (3.2, 0.5), (3.7, 0), lisse=0.03),
        "bouche": np.zeros_like(t),
    }
    return {"t": t, "R": R, "at": at, "boule": centre, "boule_g": boule_en_main(sq, mains, R, at, "l"), "lache": 0.0, "v0": v1, "bras": v0, "mines": mines, "infos": infos, "impact": L / (np.cos(monte) * vit_juste)}


def releve(sq, mains, dt=1 / 120, debut=0.0, fin=5.2, camera=(1.6, -3.4, 1.5)):
    """Il se relève après avoir pointé : une main sur le genou, puis dans le dos. Le dos, c'est le métier."""
    t = np.arange(debut, fin + dt / 2, dt)
    deg = lambda *k, lisse=0.0: rad(piste(t, *k, lisse=lisse))
    p = lambda *k, lisse=0.0: piste(t, *k, lisse=lisse)
    a, b = accroupi(t), debout(t)
    haut = p((0.45, 1), (1.05, 0.62), (1.75, 0.02), (2.0, 0), lisse=0.05)  # 1 accroupi, 0 debout
    c = {k: b.get(k, 0.0) for k in set(a) | set(b)}
    for k in a:
        if not k.startswith(("doigts", "bras")) and k not in ("accroupi", "bassin_haut", "bassin"):
            x, y = np.asarray(a[k], float), np.asarray(b.get(k, 0.0), float)
            c[k] = x * haut[:, None] + y * (1 - haut[:, None]) if x.ndim else x * haut + y * (1 - haut)
    c["jambes"] = p((0, 0.955), (1.6, 0.955), (2.1, 0.984), (fin, 0.988), lisse=0.05)
    c["accroupi"], c["bassin_haut"] = haut, 0.415
    c["bassin"] = p((0, (0.02, 0.125)), (0.5, (0.015, 0.06)), (1.1, (0.0, 0.075)), (1.8, (-0.004, 0.055)), (2.3, (0.0, 0.0)), (3.4, (0.0, 0.002)), (4.2, (-0.008, 0.045)), (fin, (-0.004, 0.05)), lisse=0.06)
    c["bassin_penche"] = deg((0, 5), (0.5, 17), (1.1, 26), (1.8, 8), (2.35, -9), (3.4, -9), (4.2, 0), (fin, 0), lisse=0.06)
    c["dos_penche"] = deg((0, 13), (0.5, 22), (1.1, 26), (1.8, 12), (2.4, -12), (2.9, -9), (3.3, -13), (4.2, 2), (fin, 2), lisse=0.06)
    c["dos_lacet"] = deg((0, 5), (1.0, -3), (2.4, 7), (3.4, 3), (fin, 3), lisse=0.08)
    c["bassin_lacet"] = deg((0, 0), (2.4, 4), (fin, 5), lisse=0.08)
    c["dos_roule"] = deg((0, 0), (0.9, -4), (1.8, 0), (2.4, 4), (2.9, 1), (3.3, 4), (fin, 2), lisse=0.08)
    c["bassin_roule"] = deg((0, 0), (2.4, -3), (fin, -2), lisse=0.08)
    c["tete_penche"] = deg((0, 0), (0.9, -12), (1.8, -8), (2.5, -10), (3.4, -6), (4.0, 0), (fin, 0), lisse=0.05)
    c["tete_roule"] = deg((0, 0), (1.0, 4), (2.5, 8), (2.9, 3), (3.3, 7), (4.2, -3), (fin, 0), lisse=0.06)
    c["bras_r_angle"] = deg((0, 40), (0.4, 44), (1.6, 40), (2.2, 6), (2.9, -4), (fin, -2), lisse=0.05)
    c["bras_r_ecart"] = deg((0, 2), (1.6, 10), (2.3, 14), (fin, 10), lisse=0.05)
    c["bras_r_long"] = p((0, 0.77), (0.5, 0.86), (1.6, 0.9), (2.4, 0.93), (fin, 0.94), lisse=0.05)
    c["bras_r_paume"] = deg((0, -20), (0.5, 60), (1.7, 55), (2.4, 25), (fin, 22), lisse=0.05)
    c["bras_r_coude"], c["bras_r_poignet"] = rad(25), rad(8)
    c["doigts_r"] = [(0, "souple"), (0.45, "appui"), (1.45, "appui"), (2.1, "tombe"), (fin, "souple")]
    c["bras_l_angle"] = deg((0, 20), (0.9, -6), (1.6, -30), (3.4, -30), (4.3, -10), (fin, -10), lisse=0.05)
    c["bras_l_ecart"] = deg((0, 27), (0.9, 24), (1.7, 24), (3.4, 24), (4.3, 10), (fin, 9), lisse=0.05)
    c["bras_l_long"] = p((0, 0.84), (1.0, 0.9), (3.4, 0.86), (4.3, 0.94), (fin, 0.94), lisse=0.05)
    c["bras_l_coude"] = rad(40)
    c["doigts_l"] = [(0, "prise")]
    J = sq.J

    def cuisse(i):  # la main droite pousse sur la cuisse, juste au-dessus du genou
        k, h = i["genou"]["r"], i["at"]["pelvis"] + mul(i["R"]["pelvis"], J["thigh_r"] - J["pelvis"])
        os_ = unit(k - h)
        dessus = unit(np.cross(np.cross(os_, HAUT + 0.35 * AVANT), os_))
        lo = unit(os_ * 0.75 + np.array([0.55, 0, 0.0]) - dessus * 0.12)
        return k - os_ * 0.1 + dessus * 0.09 + np.array([-0.045, 0, 0]), np.array([-0.9, 0.35, 0.1]), lo, -dessus

    dos = self_dos(sq)

    def reins(i):  # le poing gauche, avec la boule, se pose au creux des reins, et masse un peu
        R, a_ = i["R"]["spine_01"], i["at"]["pelvis"]
        frotte = 0.014 * np.sin(2 * np.pi * 1.5 * (t - 2.3)) * np.clip((t - 2.3) / 0.3, 0, 1) * np.clip((3.4 - t) / 0.3, 0, 1)
        q = np.repeat((dos + [0.045, 0.03, 0.0] - J["pelvis"])[None], len(t), 0) + np.stack([frotte * 0, frotte * 0, frotte], -1)
        return a_ + mul(R, q), np.array([0.75, 0.75, -0.15]), unit(mul(R, np.array([-0.95, 0.1, 0.12]))), unit(mul(R, np.array([0.12, 1.0, 0.05])))

    c["bras_r_cible"] = [(p((0.12, 0), (0.5, 1), (1.45, 1), (1.95, 0), lisse=0.03), cuisse)]
    c["bras_l_cible"] = [(p((1.35, 0), (2.15, 1), (3.45, 1), (4.15, 0), lisse=0.04), reins)]
    sol, cam = np.array([0.12, -8.2, 0.03]), np.array(camera, float)
    k = p((0.3, 0), (0.7, 0), (3.5, 0), (3.95, 1), (fin, 1))[:, None]
    loin = sol + np.array([0, 5.2, 0]) * p((0.3, 0), (0.8, 1), (1.7, 0.5), (2.3, 0), (fin, 0), lisse=0.05)[:, None]
    c["regard"] = unit_mix(loin, cam, k, np.array([0, 0, 1.4]))
    R, at, infos = poser(sq, mains, t, c)
    mines = {
        "ferme": np.maximum(clignements(t, [0.35, 3.85, 4.8]), p((2.05, 0), (2.35, 0.9), (2.95, 0.8), (3.3, 0.0), lisse=0.03)),
        "ferme_g": np.zeros_like(t),
        "plisse": p((0, 0.45), (0.9, 0.7), (2.3, 1), (3.2, 0.8), (3.7, 0.3), (fin, 0.4), lisse=0.03),
        "sourcils": p((0, 0.3), (0.9, -0.5), (2.3, -0.7), (3.0, 0.6), (3.6, 0.5), (4.1, 0.9), (fin, 0.3), lisse=0.03),
        "sourire": p((0, 0.8), (0.8, 0.0), (3.4, 0.0), (4.0, 0.8), (fin, 0.6), lisse=0.03),
        "souffle": p((0.8, 0), (1.2, 0.7), (1.7, 0.5), (2.2, 0), lisse=0.03),
        "bouche": p((1.9, 0), (2.4, 0.55), (3.1, 0.35), (3.6, 0), lisse=0.03),
    }
    boule = np.repeat(sol[None], len(t), 0)
    return {"t": t, "R": R, "at": at, "boule": boule, "boule_g": boule_en_main(sq, mains, R, at, "l"), "lache": -1.0, "v0": np.zeros(3), "bras": np.zeros(3), "mines": mines, "infos": infos, "impact": 0.0}


def gagne(sq, mains, dt=1 / 120, debut=0.0, fin=5.2, camera=(0.9, -2.5, 1.5)):
    """La victoire : il se ramasse, les deux poings partent en l'air avec un grand cri, puis il envoie un baiser du bout des doigts."""
    t = np.arange(debut, fin + dt / 2, dt)
    c = debout(t)
    deg = lambda *k, lisse=0.0: rad(piste(t, *k, lisse=lisse))
    p = lambda *k, lisse=0.0: piste(t, *k, lisse=lisse)
    c["jambes"] = p((0, 0.985), (0.2, 0.92), (0.42, 0.995), (0.66, 0.945), (0.87, 0.993), (1.1, 0.955), (1.32, 0.991), (1.8, 0.985), (2.5, 0.97), (2.98, 0.993), (fin, 0.988), lisse=0.025)
    c["talon_l"] = deg((0.2, 0), (0.42, 27), (0.63, 0), (0.87, 19), (1.08, 0), (1.32, 9), (1.6, 0), (2.7, 0), (2.98, 11), (3.6, 0), lisse=0.022)
    c["talon_r"] = deg((0.2, 0), (0.42, 24), (0.63, 0), (0.87, 16), (1.08, 0), (1.32, 7), (1.6, 0), lisse=0.022)
    c["bassin"] = p((0, (-0.012, 0.045)), (0.2, (-0.012, 0.1)), (0.42, (0.0, -0.005)), (1.1, (0.0, 0.03)), (1.8, (0.01, 0.045)), (2.5, (0.014, 0.055)), (2.98, (0.012, 0.01)), (fin, (0.012, 0.045)), lisse=0.04)
    c["bassin_penche"] = deg((0, 2), (0.2, 14), (0.42, -7), (0.66, 5), (0.87, -5), (1.1, 4), (1.32, -3), (2.0, 0), (2.5, 3), (2.98, -4), (fin, 0), lisse=0.03)
    c["dos_penche"] = deg((0, 2), (0.2, 17), (0.42, -11), (0.66, 7), (0.87, -9), (1.1, 5), (1.32, -6), (2.0, 0), (2.5, 6), (2.98, -7), (3.8, -3), (fin, -2), lisse=0.03)
    c["bassin_lacet"] = deg((0, 2), (1.4, 0), (2.2, 9), (fin, 9), lisse=0.06)
    c["dos_lacet"] = deg((0, 2), (0.42, 5), (0.87, -4), (1.32, 4), (2.2, 6), (2.6, 2), (2.98, 14), (fin, 8), lisse=0.05)
    c["dos_roule"] = deg((0, 0), (0.42, 3), (0.87, -4), (1.32, 3), (2.5, -4), (2.98, 4), (fin, 2), lisse=0.05)
    c["bassin_roule"] = deg((0, 0), (1.6, 0), (2.4, -3), (fin, -3), lisse=0.08)
    for s, k in (("r", 1.0), ("l", 0.94)):  # rien n'est jamais tout à fait pareil des deux côtés
        b = f"bras_{s}_"
        fin_angle = ((1.62, 118), (2.1, 72), (2.7, 72), (2.98, 87), (3.8, 82), (4.6, 34), (fin, 20)) if s == "r" else ((1.62, 104), (2.15, 14), (2.98, -16), (3.6, -8), (fin, -8))
        fin_long = ((1.62, 0.66), (2.1, 0.7), (2.7, 0.7), (2.98, 0.95), (3.8, 0.92), (4.6, 0.84), (fin, 0.9)) if s == "r" else ((1.62, 0.64), (2.15, 0.88), (fin, 0.93))
        fin_ecart = ((1.62, 26), (2.1, 10), (2.98, -29), (3.8, -26), (4.6, 4), (fin, 8)) if s == "r" else ((1.62, 28), (2.15, 16), (2.98, 18), (fin, 10))
        c[b + "angle"] = deg((0, 14), (0.2, -40), (0.42, 143 * k), (0.66, 112 * k), (0.87, 145 * k), (1.1, 116 * k), (1.32, 141 * k), *fin_angle, lisse=0.02)
        c[b + "long"] = p((0, 0.9), (0.2, 0.62), (0.42, 0.75), (0.66, 0.6), (0.87, 0.76), (1.1, 0.61), (1.32, 0.74), *fin_long, lisse=0.02)
        c[b + "ecart"] = deg((0, 10), (0.2, 16), (0.42, 34), (1.32, 34), *fin_ecart, lisse=0.03)
        c[b + "coude"] = deg((0, 25), (0.2, 25), (0.42, 64), (1.4, 62), (2.1, 32), (fin, 25), lisse=0.03)
        c[b + "monte"] = p((0.2, 0), (0.42, 0.24), (1.35, 0.22), (2.0, 0), lisse=0.03)
        c[b + "poignet"] = deg((0, 8), (0.42, 4), (1.6, 6), (fin, 8))
    c["bras_r_paume"] = deg((0, 10), (0.42, 0), (1.6, 0), (2.6, -20), (2.98, -74), (3.8, -70), (4.6, 0), (fin, 10), lisse=0.03)
    c["bras_l_paume"] = deg((0, 10), (0.42, 0), (1.6, 0), (2.2, 25), (fin, 25), lisse=0.03)
    c["bras_r_poignet"] = deg((0, 8), (0.42, 4), (1.6, 6), (2.6, 10), (2.98, -44), (3.8, -36), (4.6, 8), (fin, 8), lisse=0.02)
    c["doigts_r"] = [(0, "tombe"), (0.18, "poing"), (1.62, "poing"), (2.1, "bouquet"), (2.72, "bouquet"), (2.93, "ouverte"), (3.8, "ouverte"), (4.5, "souple")]
    c["doigts_l"] = [(0, "tombe"), (0.18, "poing"), (1.7, "poing"), (2.3, "tombe")]
    # Les boules, le ciel, puis la caméra
    boules, ciel, cam = np.array([0.0, -7.5, 0.0]), np.array([0.5, -5.0, 2.9]), np.array(camera, float)
    k1, k2 = p((0.2, 0), (0.45, 1), (fin, 1))[:, None], p((1.3, 0), (1.72, 1), (fin, 1))[:, None]
    yeux = np.array([0, 0, 1.55])
    c["regard"] = np.where(t[:, None] < 1.0, unit_mix(boules, ciel, k1, yeux), unit_mix(ciel, cam, k2, yeux))
    c["tete_penche"] = deg((0, 0), (0.2, 8), (0.42, -7), (0.66, 3), (0.87, -7), (1.1, 2), (1.32, -5), (2.0, 0), (2.5, 6), (2.98, -8), (3.7, 0), (4.0, 5), (4.25, -2), (fin, 0), lisse=0.03)
    c["tete_roule"] = deg((0, 0), (0.42, 4), (0.87, -5), (1.32, 4), (2.4, -4), (2.98, 7), (3.8, -4), (4.1, -9), (fin, -4), lisse=0.05)

    def baiser(i):  # le bout des doigts sur les lèvres
        T = i["R"]["head"]
        q = i["at"]["head"] + mul(T, (sq.J["eye_l"] + sq.J["eye_r"]) / 2 - sq.J["head"])
        doigts = unit(mul(T, np.array([0.42, 0.18, 0.89])))
        paume = mul(T, np.array([0.30, 0.95, -0.1]))
        paume = unit(paume - doigts * (paume * doigts).sum(1, keepdims=True))
        l, p_ = sq.main["r"]
        pose = mains.poses["r"]["bouquet"]
        b = np.mean([mains.chaine("r", d, pose)[-1] for d in ("index", "middle", "ring")], 0) - sq.J["hand_r"]
        levres = q + mul(T, np.array([0.0, -0.027 - 0.009, -0.068]))
        return levres - doigts * (b @ l) - paume * (b @ p_) - np.cross(paume, doigts) * (b @ np.cross(p_, l)), np.array([-0.8, 0.15, -0.8]), doigts, paume
    c["bras_r_cible"] = [(p((1.62, 0), (2.2, 1), (2.7, 1), (2.92, 0), lisse=0.02), baiser)]
    R, at, infos = poser(sq, mains, t, c)
    mines = {
        "ferme": np.maximum(clignements(t, [1.5, 3.4, 4.8]), p((2.28, 0), (2.45, 1), (2.7, 1), (2.84, 0), lisse=0.015)),
        "ferme_g": p((3.92, 0), (4.02, 1), (4.27, 1), (4.42, 0)),
        "plisse": p((0, 0.2), (0.2, 0.5), (0.42, 0.9), (1.5, 0.7), (2.4, 0.9), (2.95, 0.6), (3.9, 0.8), (fin, 0.6), lisse=0.03),
        "sourcils": p((0, -0.1), (0.2, -0.6), (0.42, 0.9), (0.7, 0.1), (0.9, 0.9), (1.6, 0.4), (2.4, -0.2), (2.95, 1.0), (3.7, 0.4), (4.05, 0.9), (fin, 0.4), lisse=0.03),
        "sourire": p((0, 0.3), (0.2, 0.6), (0.42, 1.25), (1.6, 1.1), (2.15, 0.4), (2.4, 0), (2.72, 0), (2.95, 1.3), (3.7, 1.25), (fin, 1.2), lisse=0.03),
        "souffle": p((2.15, 0), (2.4, 0.95), (2.72, 0.95), (2.84, 0), lisse=0.015),
        "bouche": p((0.1, 0), (0.24, 0.4), (0.42, 1.6), (0.68, 1.1), (0.88, 1.5), (1.35, 1.0), (1.9, 0.15), (2.72, 0), (2.95, 0.8), (3.5, 0.45), (4.3, 0.2), (fin, 0.15), lisse=0.02),
    }
    loin = np.repeat(np.array([[0.12, -8.2, 0.03]]), len(t), 0)
    return {"t": t, "R": R, "at": at, "boule": loin, "boule_g": boule_en_main(sq, mains, R, at, "l"), "lache": -1.0, "v0": np.zeros(3), "bras": np.zeros(3), "mines": mines, "infos": infos, "impact": 0.0}


def self_dos(sq):
    """Le creux des reins, sur la peau."""
    v, z = sq.v[:13380], sq.J["pelvis"][2] + 0.095
    m = (np.abs(v[:, 2] - z) < 0.02) & (np.abs(v[:, 0] - 0.05) < 0.02) & (v[:, 1] > sq.J["pelvis"][1])
    return np.array([0.05, v[m, 1].max(), z])


GESTES = {"tire": tire, "aerien": aerien, "pointe": pointe, "releve": releve, "gagne": gagne}


if __name__ == "__main__":
    import time
    sq = Squelette()
    m = Mains(sq)
    for n, f in GESTES.items():
        a = time.time()
        g = f(sq, m)
        i = int(np.argmin(np.abs(g["t"])))
        print("%-7s %4d images, %.1f s de calcul | lâcher à %.2f m du sol, bras %.1f m/s, il faut %.1f m/s vers %.0f° | arrivée après %.2f s | épaule %.2f m" % (
            n, len(g["t"]), time.time() - a, g["boule"][i, 2], np.linalg.norm(g["bras"]), np.linalg.norm(g["v0"]), np.degrees(np.arctan2(g["v0"][2], np.hypot(*g["v0"][:2]))), g["impact"], g["at"]["upperarm_r"][i, 2]))

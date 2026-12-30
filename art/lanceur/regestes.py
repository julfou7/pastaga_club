"""Recalcule un geste debout sans refaire le corps ni le tissu : python art/lanceur/regestes.py [verifie]
Les os et les poses des doigts viennent de public/lanceur, les courbes de geste.py. Les plis des habits sont ceux du geste
`tire`, gardés instant par instant : un geste qui change de rythme demanderait de simuler le tissu à nouveau (tissu.py)."""
import gzip, json, struct, sys, types
from pathlib import Path
import numpy as np

# corps.py et perso.py demandent les fichiers de MakeHuman, absents du dépôt : rien ici n'en a besoin.
for nom in ("corps", "perso"):
    sys.modules.setdefault(nom, types.ModuleType(nom))
import geste
from squelette import DOIGTS, NUM, OS, PARENT, SENS, Squelette, depuis, dot, quat, unit

JEU = Path(__file__).resolve().parents[2] / "public/lanceur"
TIRS = Path(__file__).resolve().parent / "tirs.json"
IPS = 30
# Du monde de geste.py (z en haut, il regarde vers -y) à celui du jeu (y en haut, il regarde vers +z).
C = np.array([[1.0, 0, 0], [0, 0, 1], [0, -1, 0]])


class Lu:
    """Un paquet du jeu : l'inverse de `Paquet` (alleger.py)."""

    def __init__(self, nom):
        b = gzip.decompress((JEU / f"{nom}.bin").read_bytes())
        n = struct.unpack("<I", b[:4])[0]
        self.tete, self.brut = json.loads(b[4:4 + n]), b[4 + n:]

    def octets(self, nom):
        T = self.tete["tables"][nom]
        return self.brut[T["ou"]:T["ou"] + T["forme"][0] * T["forme"][1] * int(T["genre"][1])]

    def entiers(self, nom):
        T = self.tete["tables"][nom]
        n, c = T["forme"]
        assert "voisins" not in T
        b = np.frombuffer(self.octets(nom), np.uint8).astype(np.int64)
        z = b if T["genre"][1] == "1" else b[:n * c] | b[n * c:] << 8
        e = ((z >> 1) ^ -(z & 1)).reshape(c, n).T
        for _ in range(T.get("ordre", 1)):
            e = np.cumsum(e, 0)
        return e.astype({"i1": np.int8, "u1": np.uint8, "i2": np.int16, "u2": np.uint16}[T["genre"]]).astype(np.int64)

    def reels(self, nom):
        T = self.tete["tables"][nom]
        return self.entiers(nom) * T["pas"] + np.array(T.get("bas", 0))


def ecarts(d, genre, ordre):
    e = d.copy()
    for _ in range(ordre):
        e[1:] = e[1:] - e[:-1]
    e = e.T.ravel()
    if genre[1] == "2":
        s = e.astype(np.uint16).astype(np.int16).astype(np.int32)
        z = ((s << 1) ^ (s >> 15)).astype(np.uint16)
        return np.concatenate([(z & 255).astype(np.uint8), (z >> 8).astype(np.uint8)]).tobytes()
    s = e.astype(np.uint8).astype(np.int8).astype(np.int16)
    return ((s << 1) ^ (s >> 7)).astype(np.uint8).tobytes()


class Os(Squelette):
    """Le squelette, lu dans le jeu."""

    def __init__(self):
        P = Lu("corps").reels("repos") @ C
        J = self.J = {o: P[i] for i, o in enumerate(OS)}
        n = lambda a, b: np.linalg.norm(J[a] - J[b])
        # Le bout d'un doigt n'est pas un os : à peine moins loin que la phalange d'avant.
        self.bout = {f"{d}_03_{s}": J[f"{d}_03_{s}"] + (J[f"{d}_03_{s}"] - J[f"{d}_02_{s}"]) * 0.94 for d in DOIGTS for s in "lr"}
        self.bras = {s: (n("lowerarm_" + s, "upperarm_" + s), n("hand_" + s, "lowerarm_" + s)) for s in "lr"}
        self.jambe = {s: (n("calf_" + s, "thigh_" + s), n("foot_" + s, "calf_" + s)) for s in "lr"}
        self.main = {}
        for s in "lr":
            long = unit(J["middle_01_" + s] - J["hand_" + s])
            paume = np.cross(long, unit(J["index_01_" + s] - J["pinky_01_" + s])) * SENS[s]
            self.main[s] = (long, unit(paume - long * dot(paume, long)))


class Mains(geste.Mains):
    """Les poses des doigts, relues dans un geste du jeu à un instant où elles sont tenues."""

    ou = {"r": {"prise": -3, "ouverte": 0.2, "tombe": 1.0, "poing": 1.8, "pistolet": 3.5, "souple": 5.5}, "l": {"prise": -3}}

    def __init__(self, sq, R, at, boule, debut):
        self.sq, self.poses, self.tenue = sq, {}, {}
        for s, poses in self.ou.items():
            self.repere(s)
            image = lambda t: round((t - debut) * IPS)
            self.poses[s] = {p: {(d, k): (R[PARENT[f"{d}_0{k}_{s}"]][image(t)].T @ R[f"{d}_0{k}_{s}"][image(t)]) for d in DOIGTS for k in (1, 2, 3)} for p, t in poses.items()}
            i = image(-3)
            self.tenue[s] = R["hand_" + s][i].T @ (boule[s][i] - at["hand_" + s][i])


def relire(P, nom, sq):
    """Les tours et les places des os d'un geste du jeu, dans le monde de geste.py."""
    q = P.entiers(nom + ".tours").reshape(-1, len(OS), 4) / 12000
    R = {}
    for i, o in enumerate(OS):
        local = C.T @ depuis(q[:, i]) @ C
        R[o] = local if not PARENT[o] else R[PARENT[o]] @ local
    at = sq.place(R, P.reels(nom + ".bassin") @ C)
    at["ventre"] = P.reels(nom + ".ventre") @ C
    return R, at, {"r": P.reels(nom + ".boule") @ C, "l": P.reels(nom + ".boule_g") @ C}


def tables(g):
    """Ce que le jeu garde d'un geste, comme `geste_leger` (alleger.py)."""
    k = np.arange(0, len(g["t"]), 120 // IPS)
    seul = lambda o: g["R"][o][k] if not PARENT[o] else np.swapaxes(g["R"][PARENT[o]][k], -1, -2) @ g["R"][o][k]
    q = np.stack([quat(C @ seul(o) @ C.T) for o in OS], 1)
    for i in range(1, len(q)):
        q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    out = {"tours": (np.round(q.reshape(len(k), -1) * 12000).astype(np.int64), {"genre": "i2", "ordre": 2})}
    for nom, x in (("bassin", g["at"]["pelvis"]), ("ventre", g["at"]["ventre"]), ("boule", g["boule"]), ("boule_g", g["boule_g"])):
        x = (x @ C.T)[k]
        bas = x.min(0)
        pas = np.maximum(x.max(0) - bas, 1e-6) / 65535
        out[nom] = (np.clip(np.round((x - bas) / pas), 0, 65535).astype(np.int64), {"genre": "u2", "bas": [float("%.7g" % y) for y in bas], "pas": [float("%.7g" % y) for y in pas], "ordre": 2})
    return out


def ecrire(P, neufs):
    """Le même paquet, avec les gestes de `neufs` remplacés ou ajoutés. Un nouveau prend les mimiques et les plis de `tire`."""
    noms = list(P.tete["tables"])
    for nom in neufs:
        if nom not in P.tete["gestes"]:
            noms += [f"{nom}.{x.split('.')[1]}" for x in P.tete["tables"] if x.startswith("tire.")]
            P.tete["gestes"][nom] = dict(P.tete["gestes"]["tire"])
    tete, brut, n = {**P.tete, "tables": {}}, [], 0
    for x in noms:
        nom, quoi = x.split(".")
        if nom in neufs and quoi in neufs[nom]:
            d, plus = neufs[nom][quoi]
            b, T = ecarts(d, plus["genre"], plus["ordre"]), {"forme": list(d.shape), **plus}
        else:
            source = x if x in P.tete["tables"] else "tire." + quoi
            b, T = P.octets(source), P.tete["tables"][source]
        tete["tables"][x] = {**T, "ou": n}
        brut.append(b)
        n += len(b)
    h = json.dumps(tete, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    (JEU / "gestes.bin").write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + b"".join(brut), 9, mtime=0))


def ecrire_tir(P, nom, neuf):
    """Un style de tir dans son propre fichier, tirs/<nom>.bin : ses os seulement. Le jeu prend les mimiques et les plis de `tire`."""
    tete, brut, n = {"gestes": {nom: dict(P.tete["gestes"]["tire"])}, "tables": {}}, [], 0
    for quoi, (d, plus) in neuf.items():
        b = ecarts(d, plus["genre"], plus["ordre"])
        tete["tables"][f"{nom}.{quoi}"] = {"forme": list(d.shape), **plus, "ou": n}
        brut.append(b)
        n += len(b)
    h = json.dumps(tete, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    (JEU / "tirs").mkdir(exist_ok=True)
    (JEU / f"tirs/{nom}.bin").write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + b"".join(brut), 9, mtime=0))


def degres(A, B):
    return np.degrees(np.arccos(np.clip((np.einsum("kij,kij->k", A, B) - 1) / 2, -1, 1)))


if __name__ == "__main__":
    sq, P = Os(), Lu("gestes")
    R, at, boule = relire(P, "tire", sq)
    m = Mains(sq, R, at, boule, P.tete["gestes"]["tire"]["debut"])
    if "verifie" in sys.argv:
        g = geste.tire(sq, m)
        for o in OS:
            e = degres(g["R"][o][::4], R[o])
            p = np.linalg.norm(g["at"][o][::4] - at[o], axis=1)
            if e.max() > 1 or p.max() > 0.004:
                print("%-14s %5.1f° à %+.2f s, %4.1f mm à %+.2f s" % (o, e.max(), e.argmax() / IPS - 6.4, 1000 * p.max(), p.argmax() / IPS - 6.4))
        print("lâcher", g["boule"][768], boule["r"][192])
    else:
        ecrire(P, {n: tables(geste.GESTES[n](sq, m)) for n in ("tire", "aerien")})
        print("%.0f Ko" % ((JEU / "gestes.bin").stat().st_size / 1024))
        for nom, tir in json.loads(TIRS.read_text()).items():
            g = geste.capte(sq, m, tir, boule["r"][192])
            ecrire_tir(P, nom, tables(g))
            print("%-12s lâcher à %.1f cm, réglages %s, %.0f Ko" % (nom, 100 * g["reste"], g["regle"].round(1), (JEU / f"tirs/{nom}.bin").stat().st_size / 1024))

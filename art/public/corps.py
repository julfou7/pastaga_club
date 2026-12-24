"""The two bases, man and woman, and everything that varies on them: numbers in, points out. No Blender here.
Data: MakeHuman, released under CC0 1.0 (see README.md). Points come out in metres: x to the person's left, y behind,
z up. The person looks towards -y, as in Blender."""
import functools, gzip, json, os
import numpy as np

SOURCES = os.environ.get("PERSONNAGES", "sources")
MPFB = SOURCES + "/anny/anny/data/mpfb2/"
PACKS = SOURCES + "/ara3d-data/package/assets/"
COUNT = 19158
KINDS = {"Float32Array": "<f4", "Uint32Array": "<u4", "Uint16Array": "<u2", "Int16Array": "<i2", "Uint8Array": "u1"}


@functools.lru_cache(None)
def pack(name):
    """A file of ara3d-data: its description, then its lists of numbers."""
    raw = gzip.decompress(open(PACKS + name, "rb").read())
    n = int.from_bytes(raw[4:8], "little")
    head = json.loads(raw[8:8 + n])
    return head["meta"], {
        a["name"]: np.frombuffer(raw, np.dtype(KINDS[a["type"]]), a["length"], 8 + n + a["offset"]) for a in head["arrays"]
    }


@functools.lru_cache(None)
def base():
    """The neutral mesh: points, faces with their part (body, helper-tights...), and unwrapped places."""
    v, vt, faces, part = [], [], {}, None
    for line in open(MPFB + "3dobjs/base.obj"):
        w = line.split()
        if not w:
            continue
        if w[0] == "v":
            v.append([float(c) for c in w[1:4]])
        elif w[0] == "vt":
            vt.append([float(c) for c in w[1:3]])
        elif w[0] == "g":
            part = w[1]
        elif w[0] == "f":
            faces.setdefault(part, []).append([[int(c or 0) - 1 for c in (p.split("/") + ["0"])[:2]] for p in w[1:]])
    return np.array(v), np.array(vt), faces


@functools.lru_cache(None)
def target(name):
    out = np.zeros((COUNT, 3), np.float32)
    for line in gzip.open(MPFB + "targets/" + name + ".target.gz", "rt"):
        w = line.split()
        if len(w) == 4 and w[0][0] != "#":
            out[int(w[0])] = [float(c) for c in w[1:]]
    return out


def split(v, low, middle, high):
    return {high: max(0, 2 * v - 1), low: max(0, 1 - 2 * v), middle: 1 - abs(2 * v - 1)}


def years(age):
    """MakeHuman counts from 0 (1 year) to 0.5 (25 years) then 1 (90 years)."""
    return (age - 1) / 48 if age < 25 else 0.5 + (age - 25) / 130


def body(p):
    """The points of a person described by `p`: homme, age, muscle, poids, taille, traits..."""
    v = base()[0].copy()
    a = years(p["age"])
    baby = max(0, 1 - a / 0.1875)
    child = 1 - baby if a < 0.1875 else max(0, 1 - (a - 0.1875) / 0.3125)
    old = max(0, 2 * a - 1)
    ages = {"baby": baby, "child": child, "young": 1 - baby - child - old, "old": old}
    man = p["homme"]
    sexes = {"male": man, "female": 1 - man}
    muscles = split(p.get("muscle", 0.5), "minmuscle", "averagemuscle", "maxmuscle")
    weights = split(p.get("poids", 0.5), "minweight", "averageweight", "maxweight")
    heights = split(p.get("taille", 0.5), "minheight", "", "maxheight")
    shapes = split(p.get("proportions", 0.5), "uncommonproportions", "", "idealproportions")
    origins = p.get("origine", {"caucasian": 1})
    for sex, s in sexes.items():
        for age, g in ages.items():
            if s * g < 1e-3:
                continue
            for origin, o in origins.items():
                v += s * g * o * target(f"macrodetails/{origin}-{sex}-{age}")
            for m, mw in muscles.items():
                for w, ww in weights.items():
                    k = s * g * mw * ww
                    if k < 1e-3:
                        continue
                    v += k * target(f"macrodetails/universal-{sex}-{age}-{m}-{w}")
                    for folder, extra in (("height", heights), ("proportions", shapes)):
                        for e, ew in extra.items():
                            if e and ew > 1e-3:
                                v += k * ew * target(f"macrodetails/{folder}/{sex}-{age}-{m}-{w}-{e}")
    for name, k in p.get("traits", {}).items():
        for side in ("l-", "r-") if "/@" in name else ("",):
            v += k * target(name.replace("@", side))
    return v


def metres(v):
    """MakeHuman's decimetres, y up, to Blender's metres, z up."""
    return np.c_[v[:, 0], -v[:, 2], v[:, 1]] / 10


@functools.lru_cache(None)
def rig():
    """Bones, with the points whose mean gives each end, and the weights of every point."""
    bones = json.load(open(MPFB + "rigs/standard/rig.game_engine.json"))
    groups = json.load(open(MPFB + "mesh_metadata/basemesh_vertex_groups.json"))
    names = list(bones)
    w = np.zeros((COUNT, len(names)), np.float32)
    for name, pairs in json.load(open(MPFB + "rigs/standard/weights.game_engine.json"))["weights"].items():
        for i, k in pairs:
            w[i, names.index(name)] = k
    w /= np.maximum(w.sum(1, keepdims=True), 1e-6)

    def end(e):
        if "cube_name" in e:
            return np.concatenate([np.arange(a, b + 1) for a, b in groups[e["cube_name"]]])
        return np.array(e["vertex_indices"])

    return names, {n: (end(b["head"]), end(b["tail"]), b["parent"]) for n, b in bones.items()}, w


def joints(v):
    """Where the bones of these points start and end."""
    names, bones, _ = rig()
    return {n: (v[bones[n][0]].mean(0), v[bones[n][1]].mean(0)) for n in names}


def worn(name, v):
    """A piece of MakeHuman (hair, shoes, eyes...) put on the points `v`: points, faces, places, weights, material."""
    meta, a = pack("proxies/" + name + ".pack")
    refs, k, off = a["refs"].reshape(-1, 3), a["weights"].reshape(-1, 3), a["offsets"].reshape(-1, 3)
    size = np.array([abs(v[s[0], i] - v[s[1], i]) / s[2] if s else 1 for i, s in enumerate(meta["scale"])])
    points = (v[refs] * k[..., None]).sum(1) + off * size
    w = np.clip((rig()[2][refs] * k[..., None]).sum(1), 0, None)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    cuts = np.cumsum(a["faceSizes"].astype(int))[:-1]
    return points, np.split(a["faceVerts"].astype(int), cuts), np.split(a["faceUVs"].astype(int), cuts), a["uvs"].reshape(-1, 2), w, meta.get("material")

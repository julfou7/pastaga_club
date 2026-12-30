"""Gathers the people made by fabrique.py in the files of the game: python assemble.py out ../../public/gens [marseille]"""
import gzip, json, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from gens import GENS, TENUES, recipe

BONES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", *(b + s for s in ("_l", "_r") for b in ("clavicle", "upperarm", "lowerarm", "hand")),
         *(b + s for s in ("_l", "_r") for b in ("thigh", "calf", "foot"))]
PARENTS = {"spine_01": "pelvis", "spine_02": "spine_01", "spine_03": "spine_02", "neck_01": "spine_03", "head": "neck_01", "clavicle": "spine_03", "upperarm": "clavicle",
           "lowerarm": "upperarm", "hand": "lowerarm", "thigh": "pelvis", "calf": "thigh", "foot": "calf"}
parent = [-1 if b == "pelvis" else BONES.index(PARENTS.get(b) or PARENTS[b[:-2]] + (b[-2:] if PARENTS[b[:-2]] not in BONES else "")) for b in BONES]
SIZE, WIDE = 1024, 4
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # Blender to three.js


def quaternion(m):
    k = np.array([[m[0, 0] + m[1, 1] + m[2, 2], 0, 0, 0], [m[2, 1] - m[1, 2], m[0, 0] - m[1, 1] - m[2, 2], 0, 0], [m[0, 2] - m[2, 0], m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0],
                  [m[1, 0] - m[0, 1], m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1]]])
    k = k + k.T - np.diag(np.diag(k))
    w, x, y, z = np.linalg.eigh(k)[1][:, -1]
    return [x, y, z, w] if w >= 0 else [-x, -y, -z, -w]


def hands(d, size):
    """Where the hands are in the picture, from 0 to 1 from the forearm to the fingers."""
    k, uv = d["w0"][:, [BONES.index("hand_l"), BONES.index("hand_r")]].sum(1) * (d["kind0"] == 3), d["uv0"] * size
    im = Image.new("F", (size, size))
    draw = ImageDraw.Draw(im)
    for t in d["i0"].reshape(-1, 3):
        if k[t].max() > 0.05:
            draw.polygon([tuple(q) for q in uv[t]], fill=float(k[t].mean()), outline=float(k[t].mean()))
    return np.asarray(im)


def picture(file):
    """Colour under the soft light of the sky, spread past the edges of what is cut out."""
    d = np.load(file)
    c, light, a = d["color"][..., :3].astype(np.float32), d["light"].astype(np.float32), d["alpha"].astype(np.float32)
    on = light > 0
    for _ in range(3):  # the noise of the light, not its folds
        s, n = np.zeros_like(light), np.zeros_like(light)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                r, m = np.roll(light, (dy, dx), (0, 1)), np.roll(on, (dy, dx), (0, 1))
                s += r * m
                n += m
        light, on = np.where(n > 0, s / np.maximum(n, 1), 0), n > 0
    # At rest the palms look at the ground and the fingers hide each other: kept as it is, this shade makes brown gloves.
    light += hands(d, SIZE // 2) * 0.65 * np.maximum(0, 0.95 * np.percentile(light[light > 0], 80) - light) * on
    light = np.asarray(Image.fromarray(light).resize((SIZE, SIZE), Image.BILINEAR))
    lit = np.clip(light / np.percentile(light[light > 0], 80), 0.18, 1.15)
    c = np.clip(c * (0.3 + 0.7 * lit)[..., None], 0, 1)
    solid = (a > 0.35) & (d["color"][..., 3] > 0)
    c[~solid] = 0
    m = spread(c, solid, 12)
    c[~m] = c[solid].mean(0)
    c = np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    a = np.where(d["color"][..., 3] > 0, a, 1)  # solid outside the islands: smaller sizes stay clean
    return Image.fromarray((np.dstack([c, np.clip(a, 0, 1)]) * 255 + 0.5).astype(np.uint8)[::-1], "RGBA"), relief(d)


def spread(c, m, steps):
    """Carries the colours past the edges of what is painted, so that smaller sizes stay clean."""
    m = m.copy()
    for _ in range(steps):
        s, n = np.zeros_like(c), np.zeros(m.shape, np.float32)
        for by, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            r = np.roll(m, by, ax)
            s += np.roll(c, by, ax) * r[..., None]
            n += r
        new = ~m & (n > 0)
        c[new] = s[new] / n[new][:, None]
        m |= new
    return m


def relief(d):
    """Which way every point of the skin and of the cloth looks, on the person at rest, in the axes of the game."""
    n = d["relief"].astype(np.float32)
    on = n[..., 3] > 0
    n = (n[..., :3] * 2 - 1) @ C.T.astype(np.float32)
    n[~on] = 0
    spread(n, on, 10)
    n = n.reshape(SIZE // 2, 2, SIZE // 2, 2, 3).mean((1, 3))
    n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-3)
    return Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype(np.uint8)[::-1], "RGB")


def main(src, out, place=None):
    names = [f"{n}@{place}" if place else n for n in (TENUES[place] if place else GENS)]
    label = place or "gens"
    rows = -(-len(names) // WIDE)
    sheet, shape = Image.new("RGBA", (WIDE * SIZE, rows * SIZE)), Image.new("RGB", (WIDE * SIZE // 2, rows * SIZE // 2), (128, 128, 128))
    head, blobs, at = {"bones": BONES, "parents": parent, "people": {}}, [], 0

    def put(a):
        nonlocal at
        b = a.tobytes()
        b += b"\0" * (-len(b) % 4)
        blobs.append(b)
        at += len(b)
        return [at - len(b), a.size, a.dtype.name]

    with ProcessPoolExecutor(4) as pool:
        pictures = list(pool.map(picture, [f"{src}/{n}.npz" for n in names]))
    for k, name in enumerate(names):
        d = np.load(f"{src}/{name}.npz")
        cx, cy = k % WIDE, k // WIDE
        sheet.paste(pictures[k][0], (cx * SIZE, cy * SIZE))
        shape.paste(pictures[k][1], (cx * SIZE // 2, cy * SIZE // 2))
        floor = np.array([0, 0, float(d["floor"])])
        joints = (d["joints"] - floor) @ C.T
        who = {"joints": joints.round(4).tolist(), "tall": round(float((d["p0"] - floor)[:, 2].max()), 3), "holds": recipe(name).get("objet", [None, ""]), "poses": {}, "levels": []}
        for key in d.files:
            if not key.startswith("turns_"):
                continue
            R = [C @ m @ C.T for m in d[key]]
            local = [R[i] if q < 0 else R[q].T @ R[i] for i, q in enumerate(parent)]
            who["poses"][key[6:]] = {"q": np.round([quaternion(m) for m in local], 4).ravel().tolist(), "at": (C @ d["shift_" + key[6:]]).round(4).tolist()}
        for level in range(3):
            p = (d[f"p{level}"] - floor) @ C.T
            lo, span = p.min(0), np.ptp(p, axis=0)
            w = d[f"w{level}"]
            order = np.argsort(-w, axis=1)[:, :4]
            four = np.take_along_axis(w, order, 1)
            four = np.round(four / four.sum(1, keepdims=True) * 255)
            four[:, 0] += 255 - four.sum(1)
            uv = d[f"uv{level}"]
            uv = np.c_[(cx + uv[:, 0]) / WIDE, 1 - (cy + 1 - uv[:, 1]) / rows]
            n = np.c_[np.round(d[f"n{level}"] @ C.T * 127), d[f"kind{level}"]]
            who["levels"].append({
                "from": lo.tolist(), "span": span.tolist(), "p": put(np.round((p - lo) / span * 65535).astype(np.uint16)), "n": put(n.astype(np.int8)),
                "uv": put(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)), "j": put(order.astype(np.uint8)), "w": put(four.astype(np.uint8)), "i": put(d[f"i{level}"].astype(np.uint16))})
        # Some heads of hair cannot get as simple as asked: Blender then eats the body instead. Rather the level before.
        skin = [np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1).sum() for t in (d[f"p{v}"][d[f"i{v}"].reshape(-1, 3)] for v in range(3))]
        for level in (1, 2):
            if skin[level] < .8 * skin[0]:
                who["levels"][level] = who["levels"][level - 1]
        head["people"][name.split("@")[0]] = who
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-(len(h) + 4) % 4)
    z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(blobs), 9, mtime=0)
    open(f"{out}/{label}.bin", "wb").write(z)
    sheet.save(f"{out}/{label}.webp", quality=80, method=4)
    half = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
    half.save(f"{out}/{label}-2k.webp", quality=78, method=4)
    shape.save(f"{out}/{label}-relief.webp", quality=74, method=4)
    print("points and poses", len(z) // 1024, "KB")


if __name__ == "__main__":
    import os
    os.makedirs(sys.argv[2], exist_ok=True)
    main(*sys.argv[1:4])

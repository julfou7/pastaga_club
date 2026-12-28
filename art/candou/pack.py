"""Gathers the meshes in one small file: a line of JSON, then 16-bit numbers. With --keep, only the meshes named are made
again: the others stay as they are in the file."""
import numpy as np, json, os, argparse, gzip
q = argparse.ArgumentParser(); q.add_argument("names", nargs="+"); q.add_argument("--to", default="../../public/candou/parc.bin"); q.add_argument("--keep", action="store_true"); q = q.parse_args()
O = "out/"; D = q.to; os.makedirs(os.path.dirname(D), exist_ok=True)
head, blobs, at = {}, [], 0
def put(a):
    global at
    b = a.tobytes(); b += b"\0" * (-len(b) % 4); blobs.append(b); s = at; at += len(b); return [s, a.size, a.dtype.name]
def flip(p): return np.c_[p[:, 0], p[:, 2], -p[:, 1]]
def squeeze(p):
    lo, hi = p.min(0), p.max(0); s = (hi - lo) / 65535; return np.round((p - lo) / s).astype(np.uint16), lo.tolist(), (hi - lo).tolist()
if q.keep:
    old = gzip.decompress(open(D, "rb").read()); k = 4 + int.from_bytes(old[:4], "little")
    for name, part in json.loads(old[4:k]).items():
        if name not in q.names: head[name] = {a: put(np.frombuffer(old, v[2], v[1], k + v[0])) if a not in ("at", "size") else v for a, v in part.items()}
names = list(head)
for name in q.names:
    d = np.load(O + name + ".npz"); q, lo, size = squeeze(flip(d["p"])); i = d["i"]
    head[name] = {"at": lo, "size": size, "p": put(q), "uv": put(np.round(d["uv"] * 65535).astype(np.uint16)), "i": put(i.astype(np.uint32 if len(q) > 65535 else np.uint16))}
for name in ("crown", "grass"):
    if name in names or not os.path.exists(O + name + ".npz"): continue
    d = np.load(O + name + ".npz"); o = np.random.default_rng(1).permutation(len(d["p"])); q, lo, size = squeeze(flip(d["p"])[o]); pick = d["pick"] if "pick" in d else np.random.default_rng(2).random(len(o))
    head[name] = {"at": lo, "size": size, "p": put(q), "own": put(np.round(np.c_[d["size"] / 3, d["sun"], d["sky"], pick][o] * 255).clip(0, 255).astype(np.uint8))}
h = json.dumps(head).encode(); h += b" " * (-(len(h) + 4) % 4)
z = gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(blobs), 9, mtime=0); open(D, "wb").write(z); print(os.path.basename(D), len(z) // 1024, "KB", {k: v["p"][1] // 3 for k, v in head.items()})

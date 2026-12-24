"""Tools for the last step: pictures with their final colours, at the size of the game."""
from PIL import Image, ImageFilter; import numpy as np, os
from grade import grade
def save(im, path, q): im.save(path + ".webp", quality=q, method=6); print(os.path.basename(path), im.size, os.path.getsize(path + ".webp") // 1024, "KB", flush=True)
def toned(path): return Image.fromarray((grade(np.asarray(Image.open(path).convert("RGB"), np.float32) / 255) * 255 + .5).astype(np.uint8))
lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v < .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
def shade(bare, trees):
    """What the trees take from the light of the ground: the game multiplies the bare ground by it."""
    soft = lambda im: lin(np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)), np.float64) / 255); r = np.clip(soft(trees) / np.maximum(soft(bare), .004), 0, 1) ** .85   # a little lighter than life, so that the boules stay easy to read
    return Image.fromarray((srgb(r) * 255 + .5).clip(0, 255).astype(np.uint8)).resize((512, 1536), Image.LANCZOS)
def sizes(im, path, big, less, q=78): save(im.resize(big, Image.LANCZOS) if im.size != tuple(big) else im, path, q); save(im.resize(less, Image.LANCZOS), path + "-2k", q - 2)
def spread(im, turns=24):
    """The colour of the needles goes on under what is cut out: no dark or white fringe."""
    a = np.array(im.convert("RGBA")).astype(np.float32); m = a[..., 3] > 60; c = a[..., :3]; c[~m] = 0
    for _ in range(turns):
        s = np.zeros_like(c); k = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); s += np.roll(c, sh, ax) * r[..., None]; k += r
        n = ~m & (k > 0); c[n] = s[n] / k[n][:, None]; m |= n
    c[~m] = c[m].mean(0); a[..., :3] = c; return Image.fromarray(a.astype(np.uint8), "RGBA")

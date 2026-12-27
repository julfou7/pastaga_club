"""The grain of the courts, from photographed grounds of Poly Haven (CC0): python gravel.py [port vague ciotat masters]
Fetches each picture once into tex/, lights its relief with the sun of its place, and writes it in ../../public/."""
import os, sys, urllib.request
import numpy as np
from PIL import Image

# Photograph, file of the game, width in points, quality, way to the sun (right, away from the player, up, as in the
# file of the place in lib/), force of the relief, share kept of the large patches.
GROUNDS = {
    "port": ("gravelly_sand", "port/gravillon", 1280, 70, (6.2, -5.6, 5.6), .75, .3),
    "vague": ("brown_mud_dry", "vague/terre", 1024, 68, (-8, 2.7, 5.2), .8, .7),
    "ciotat": ("gravel_floor_04", "ciotat/stabilise", 1024, 68, (5, 4.2, 7.2), .9, .4),
    "masters": ("gravel_floor_02", "masters/gravillon", 1024, 68, (5, -7, 8), .7, .3),
}
GREY = .22  # mean of every picture (linear)
# Twigs, flowers and large stones, covered with plain gravel: they would show the repetition, and pass for the
# stones that turn a boule. Middle and radius in the 2048 picture.
COVERED = {"gravelly_sand": [
    (324, 82, 68), (250, 178, 78), (774, 285, 72), (880, 312, 60), (1440, 130, 28), (1428, 678, 28), (1620, 1048, 28), (548, 475, 62), (488, 655, 52), (414, 685, 48),
    (206, 636, 40), (296, 835, 88), (42, 1042, 68), (134, 1072, 36), (66, 695, 44), (1222, 662, 48), (1870, 715, 62), (1970, 730, 72), (1470, 505, 62), (948, 955, 52),
    (1776, 1000, 40), (950, 1506, 72), (858, 1560, 60), (784, 1585, 48), (578, 1535, 44), (1340, 1420, 44), (1142, 1908, 46), (570, 1955, 72), (690, 1968, 62), (442, 1605, 48),
    (820, 1942, 44), (1000, 1975, 44), (690, 1600, 52), (1118, 1590, 80), (1940, 1370, 80),
]}


def picture(name, kind):
    path = f"tex/{name}_{kind}_2k.jpg"
    if not os.path.exists(path):
        os.makedirs("tex", exist_ok=True)
        ask = urllib.request.Request(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{name}/{name}_{kind}_2k.jpg", headers={"User-Agent": "texture-fetch"})
        with urllib.request.urlopen(ask) as answer, open(path, "wb") as f:
            f.write(answer.read())
    return np.asarray(Image.open(path).convert("RGB"), np.float32) / 255


def covered(name, image):
    out, S = image.copy(), len(image)
    for i, (x, y, r) in enumerate(COVERED.get(name, [])):
        # From the plain part, at the lower right, never twice from the same place.
        fx, fy = 1300 + (i * 211) % 480, 1590 + (i * 97) % 330
        yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
        keep = np.clip((r - np.hypot(xx, yy)) / 14, 0, 1)[..., None]
        to = (y + yy) % S, (x + xx) % S
        out[to] = out[to] * (1 - keep) + image[(fy + yy) % S, (fx + xx) % S] * keep
    return out


def linear(v): return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
def screen(v): return np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)


for place in sys.argv[1:] or GROUNDS:
    name, to, size, quality, sun, relief, patches = GROUNDS[place]
    sun, out = np.array(sun) / np.linalg.norm(sun), f"../../public/{to}.webp"
    colour = linear(covered(name, picture(name, "diff")))
    S = colour.shape[0]
    # Large patches would show that the picture repeats: the big picture of the court already has its own.
    far = np.exp(-(np.hypot(np.fft.fftfreq(S)[:, None], np.fft.rfftfreq(S)[None]) * S / 5) ** 2)
    wide = np.stack([np.fft.irfft2(np.fft.rfft2(colour[..., c]) * far, s=(S, S)) for c in range(3)], -1)
    colour = colour / wide * (wide / wide.mean((0, 1))) ** patches
    light = np.clip((covered(name, picture(name, "nor_gl")) * 2 - 1) @ sun / sun[2], 0, 2.6)[..., None]
    colour *= 1 + relief * (light / light.mean() - 1)
    colour *= GREY / colour.mean((0, 1))
    Image.fromarray((screen(colour.clip(0, 1)).clip(0, 1) * 255 + .5).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(out, quality=quality, method=6)
    # The mean that `gravel` needs in the file of the place, in lib/. Another one there tints the ground.
    print(place, "mean", linear(np.asarray(Image.open(out).convert("RGB"), np.float32) / 255).mean((0, 1)).round(4), os.path.getsize(out) // 1000, "KB")

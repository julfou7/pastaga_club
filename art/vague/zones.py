"""Where the ground is hard, soft or grassy. In the game, the zones of the court are drawn for each game
(`zones` in lib/ground.mjs): these ones only serve the pictures made in Blender."""
import numpy as np
from PIL import Image
X0, X1, Y0, Y1 = -22., 22., -26., 30.
# x, y, radius, kind
COURT = [(-.7, 3.6, 1.15, "hard"), (1.15, 6.7, .95, "soft"), (-1.05, 8.3, .9, "hard"), (.75, 10.6, 1.1, "hard"), (-1.1, 11.9, .85, "soft"),
         (.9, 1.6, .8, "soft"), (1.3, 13.6, .8, "hard")]

def noise(w, h, cell, seed):
    a = np.random.default_rng(seed).integers(0, 256, (int(h / cell) + 3, int(w / cell) + 3), np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), np.float32) / 255 - .5

def mask(path, px=40, court="zones"):
    """`court`: "zones" for the pictures made here, or "bare", "hard", "soft": the whole court alike, for the game."""
    w, h = int((X1 - X0) * px), int((Y1 - Y0) * px)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / px
    x += X0
    y = Y1 - y
    edge = .9 * noise(w, h, 40, 1) + .7 * noise(w, h, 14, 2) + .55 * noise(w, h, 5, 3) + .3 * noise(w, h, 2, 6)
    out = np.zeros((h, w, 3), np.float32)
    away = np.clip((np.abs(x) - 2.6) / 1.5, 0, 1)
    away = np.maximum(away, np.clip((np.maximum(-1 - y, y - 16)) / 1.5, 0, 1))
    big = noise(w, h, 130, 4) + .5 * noise(w, h, 50, 5)
    out[..., 0] = away * np.clip((big - .1) * 5, 0, 1)
    out[..., 1] = away * np.clip((-big - .12) * 5, 0, 1)
    if court in ("hard", "soft"):
        out[..., ("hard", "soft").index(court)] = np.maximum(out[..., ("hard", "soft").index(court)], (np.abs(x) < 2.75) & (y > -1.25) & (y < 16.25))
        out[..., ("soft", "hard").index(court)] *= ~((np.abs(x) < 2.75) & (y > -1.25) & (y < 16.25))
    for cx, cy, r, kind in COURT if court == "zones" else ():
        d = np.hypot(x - cx, (y - cy) * .8) / r + edge * .75
        k = 0 if kind == "hard" else 1
        out[..., k] = np.maximum(out[..., k], np.clip((1 - d) * 2.4, 0, 1))
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(path)
    return out

if __name__ == "__main__":
    mask("tex/zones.png")

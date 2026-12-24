"""Signs of the waste ground. The brands are invented: no link with a real one."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import glob, os, random, numpy as np
os.makedirs("tex", exist_ok=True)
rnd = random.Random(2009)

def face(name, size):
    return ImageFont.truetype(glob.glob(f"/usr/share/fonts/**/{name}.ttf", recursive=True)[0], size)

def text(d, xy, s, size, fill, wide=None, name="DejaVuSans-Bold"):
    f = face(name, size)
    while wide and d.textlength(s, font=f) > wide:
        size -= 2
        f = face(name, size)
    d.text(xy, s, fill, f, "mm")

def cloud(w, h, cell, seed):
    """Soft grey noise, from 0 to 255."""
    a = np.random.default_rng(seed).integers(0, 256, (max(2, h // cell), max(2, w // cell)), np.uint8)
    return Image.fromarray(a).resize((w, h), Image.BICUBIC)

def weathered(im, fade, stain="#6f5a3c", seed=1):
    """Fifteen summers in the sun: washed out, with runs of rust from the top."""
    w, h = im.size
    im = Image.blend(im, Image.new("RGB", im.size, "#e9e2cf"), fade)
    runs = cloud(w, max(8, h // 8), 14, seed).resize((w, h), Image.BICUBIC)
    down = Image.linear_gradient("L").resize((w, h)).transpose(Image.FLIP_TOP_BOTTOM)
    mask = ImageChops.multiply(runs.point(lambda v: max(0, v - 120) * 2), down).point(lambda v: int(v * .55))
    im = Image.composite(Image.new("RGB", im.size, stain), im, mask)
    peel = ImageChops.multiply(cloud(w, h, 9, seed + 1), cloud(w, h, 60, seed + 2)).point(lambda v: 255 if v > 168 else 0)
    return Image.composite(Image.new("RGB", im.size, "#cfc6b2"), im, peel.filter(ImageFilter.GaussianBlur(1)))

# The developer's board: a drawing of the houses to come, never changed since 2009.
w, h = 1600, 1000
im = Image.new("RGB", (w, h), "#8fc3e6")
d = ImageDraw.Draw(im)
d.ellipse((1240, 60, 1420, 240), fill="#ffd95a")
d.rectangle((0, 560, w, 700), fill="#7fb24a")
for i, x in enumerate((90, 470, 850, 1230)):
    d.rectangle((x, 400, x + 290, 600), fill=("#f4dfb8", "#f0cfa6")[i % 2])
    d.polygon([(x - 30, 400), (x + 145, 285), (x + 320, 400)], fill="#c4603c")
    d.rectangle((x + 30, 460, x + 90, 520), fill="#4e86ad")
    d.rectangle((x + 120, 470, x + 165, 600), fill="#7a4a2c")
    d.rectangle((x + 190, 480, x + 275, 600), fill="#fbf7ee")
    d.ellipse((x + 285, 480, x + 365, 600), fill="#4f8b3a")
d.rectangle((0, 660, w, h), fill="#d8402f")
d.rectangle((0, 0, w, 185), fill="#fdf8ea")
text(d, (560, 95), "PROMO-LOT", 150, "#d8402f", 1000)
text(d, (1330, 95), "Le bonheur en série", 52, "#33546c", 480, "LiberationSans-BoldItalic")
text(d, (w / 2, 760), "BIENTÔT 40 PAVILLONS", 122, "#fffbe9", w * .93)
text(d, (w / 2, 895), "Livraison : été 2009", 84, "#ffe07a", w * .9)
weathered(im, .34, seed=5).save("tex/promolot.png")

im = Image.new("RGB", (1200, 420), "#f1c232")
d = ImageDraw.Draw(im)
d.rectangle((14, 14, 1185, 405), outline="#23262b", width=10)
text(d, (600, 160), "GARAGE ÇATOUSSE", 130, "#23262b", 1080)
text(d, (600, 315), "On répare, on sait pas quoi", 66, "#a3261c", 1060)
weathered(im, .12, seed=11).save("tex/garage.png")

# Orders that nobody obeys any more.
im = Image.new("RGB", (640, 820), "#f6f3ea")
d = ImageDraw.Draw(im)
d.rectangle((0, 0, 640, 190), fill="#c8281e")
text(d, (320, 95), "CHANTIER", 110, "#ffffff", 580)
d.ellipse((190, 230, 450, 490), fill="#c8281e")
d.rectangle((225, 335, 415, 385), fill="#ffffff")
text(d, (320, 580), "INTERDIT", 100, "#1f2226", 580)
text(d, (320, 680), "AU PUBLIC", 80, "#1f2226", 580)
text(d, (320, 765), "sauf boulistes", 58, "#2358a8", 560, "LiberationSans-BoldItalic")
weathered(im, .12, seed=21).save("tex/interdit.png")

# Painted by hand on a board, by the regulars.
im = Image.new("RGB", (1200, 460), "#8d6f4c")
d = ImageDraw.Draw(im)
for y in range(0, 460, 115):
    d.rectangle((0, y, 1200, y + 109), fill=("#a4835a", "#977550", "#ab8b62", "#9b7a53")[y // 115])
for s, x, y, size in (("BOULODROME", 600, 150, 122), ("ouvert quand il pleut pas", 600, 325, 74)):
    f = face("DejaVuSans-Bold", size)
    x -= d.textlength(s, font=f) / 2
    for c in s:
        d.text((x, y + rnd.uniform(-9, 9)), c, "#f7f1df", f, "lm")
        x += d.textlength(c, font=f)
weathered(im, .02, seed=31).save("tex/boulodrome.png")

"""Signs of the port. The brands are invented: no link with a real one."""
from PIL import Image, ImageDraw, ImageFont; import os, glob
os.makedirs("tex", exist_ok=True); F = os.environ.get("FONT", "")
def font(size, bold=True): return ImageFont.truetype(F or next(iter(glob.glob("/usr/share/fonts/**/*DejaVuSans%s.ttf" % ("-Bold" if bold else ""), recursive=True))), size)
def text(d, xy, s, size, fill, wide=None, **k):
    f = font(size)
    while wide and d.textlength(s, f) > wide: size -= 2; f = font(size)
    d.text(xy, s, fill, f, "mm", **k)
im = Image.new("RGB", (2048, 176), "#8e2f22"); d = ImageDraw.Draw(im); d.rectangle((8, 8, 2039, 167), outline="#f0d9a6", width=6); text(d, (1024, 88), "BAR DES MAUVAIS PERDANTS", 116, "#f7e6bd", 1900); im.save("tex/bar.png")
def cover(name, back, ink, big, small, size=128):
    im = Image.new("RGB", (1024, 308), back); d = ImageDraw.Draw(im); text(d, (512, 122), big, size, ink, 940); text(d, (512, 240), small, 50, ink, 900); im.save(f"tex/{name}.png")
cover("savon", "#f4efe2", "#2a6b50", "SAVON LA GLISSADE", "Lave tout, sauf une Fanny")
cover("cagnard", "#c8452c", "#fbeecb", "LE GRAND CAGNARD", "Concours du Vieux-Port")
cover("navettes", "#1f5f94", "#fff4d8", "NAVETTES PEUT-ÊTRE", "Des biscuits, quand on arrive")
# Behind the first circle, as large words as those of the flags.
cover("cover-red", "#c5402c", "#fbeecb", "LE GRAND CAGNARD", "Ici, on finit toujours à l'ombre")
cover("cover-yellow", "#f2bd1d", "#1d4f86", "SARDINE TRANSPORTS", "On bloque le port, pas votre colis", 92)
cover("cover-blue", "#23689f", "#fff4d8", "ANIS MÉDISANT", "Il délie les langues")
def tall(name, back, ink, big, small):
    im = Image.new("RGB", (2048, 340), back); d = ImageDraw.Draw(im); text(d, (900, 150), big, 190, ink, 1450); d.text((720, 276), small, ink, font(56), "lm"); im.save(f"tex/tall-{name}.png")   # further on, the flag is too narrow
tall("yellow", "#f2bd1d", "#1d4f86", "SARDINE TRANSPORTS", "On bloque le port, pas votre colis")
tall("blue", "#23689f", "#fff4d8", "ANIS MÉDISANT", "Il délie les langues")
tall("red", "#c5402c", "#fbeecb", "LE GRAND CAGNARD", "Vieux-Port")

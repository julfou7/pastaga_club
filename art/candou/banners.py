"""Banners of the contest: invented names only."""
from PIL import Image, ImageDraw, ImageFont
import glob
F = lambda s, w="Bold": ImageFont.truetype(next(p for p in FONTS if w in p), s)
FONTS = sorted(glob.glob("/usr/share/fonts/**/*Sans*Bold*.ttf", recursive=True)) or sorted(glob.glob("/usr/share/fonts/**/*Bold*.ttf", recursive=True))
print(FONTS[:4])
def banner(name, bg, ink, big, small, w=1536, h=384, small_ink=None, deco=None):
    im = Image.new("RGB", (w, h), bg); d = ImageDraw.Draw(im)
    if deco: deco(d, w, h)
    s = 210
    while d.textlength(big, F(s)) > w * .86: s -= 4
    d.text((w / 2, h * (.42 if small else .5)), big, ink, F(s), anchor="mm")
    if small: d.text((w / 2, h * .8), small, small_ink or ink, F(58), anchor="mm")
    im.save(f"tex/{name}.png")
stripe = lambda c: lambda d, w, h: (d.rectangle((0, 0, w, 26), c), d.rectangle((0, h - 26, w, h), c))
banner("grisou", "#5b2418", "#ffd35c", "COUP D'GRISOU", "le biscuit qui pète sous la dent", deco=stripe("#ffd35c"))
banner("kasse", "#0b5d56", "#f6fffb", "VERRES KASSÉ", "fragile depuis toujours")
banner("mineur", "#17191f", "#ff8a3c", "CHAUFFAGE LE MINEUR", "on va le chercher au fond", small_ink="#ffffff")
banner("terril", "#f7f3e6", "#1e4f8f", "GARAGE DU TERRIL", "on remonte toujours la pente", small_ink="#c33a22", deco=stripe("#c33a22"))
banner("galerie", "#c9222f", "#fff6e6", "BOULANGERIE LA GALERIE", "des miches qui viennent du fond")
banner("title", "#fbf8ef", "#a92317", "LES MAÎTRES DU BOUCHON", "", w=2400, h=300)
banner("ville", "#fbf8ef", "#1d3f73", "PARC DU CANDOU  ·  CARMAUX", "", w=2400, h=300)

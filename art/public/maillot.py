"""The print of the football shirts: an invented sponsor and an invented badge. No real club, no real brand."""
import os, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

BOLD = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/Library/Fonts/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"]


def make():
    """White on nothing: the fabric gives the colour. 34 cm across the chest."""
    n = 1024
    im = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(im)
    file = next(f for f in BOLD if os.path.exists(f))
    for text, wide, y in (("SARDINE", 800, 520), ("TRANSPORTS", 640, 660)):
        size = 40
        while d.textlength(text, ImageFont.truetype(file, size + 2)) < wide:
            size += 2
        d.text((n / 2, y), text, 255, ImageFont.truetype(file, size), anchor="mm")
    # The badge, on the heart: a sardine jumping over a boule.
    x, y = 760, 235
    d.ellipse((x - 92, y - 92, x + 92, y + 92), outline=255, width=13)
    d.ellipse((x - 30, y + 8, x + 30, y + 68), fill=255)
    d.chord((x - 62, y - 58, x + 44, y + 22), 180, 360, fill=255)
    d.polygon([(x + 34, y - 20), (x + 70, y - 46), (x + 64, y + 2)], fill=255)
    out = Image.new("RGBA", (n, n), (255, 255, 255, 0))
    out.putalpha(im)
    path = os.path.join(tempfile.gettempdir(), "maillot-%d.png" % os.getpid())
    out.save(path)
    return path

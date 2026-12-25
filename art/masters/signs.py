"""LED boards and screens as Blender sees them: there, they only light the floor. The game draws its own
(lib/masters.js). The brands are invented: no link with a real one."""
import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs("tex", exist_ok=True)
F = "../../node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff"
font = lambda size: ImageFont.truetype(F, size)
W, H = 4096, 290
im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
panels = [("PASTAGA MASTERS", "#04343c", "#f6efd9"), ("OBTUS", "#0a6f78", "#ffffff"), ("PASTAG TV", "#04343c", "#f4d23e"), ("ANIS MÉDISANT", "#0a6f78", "#f6efd9")]
for i, (words, back, ink) in enumerate(panels):
    x = i * W // 4; d.rectangle((x, 0, x + W // 4, H), fill=back); d.text((x + W // 8, H // 2), words, ink, font(118), "mm")
im.save("tex/led.png")
W, H = 1792, 512
im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
for x in range(W): d.line((x, 0, x, H), fill=tuple(int(a + (b - a) * abs(2 * x / W - 1)) for a, b in zip((10, 96, 108), (4, 40, 50))))
d.text((W // 2, H // 2), "PASTAGA MASTERS", "#f6efd9", font(200), "mm"); im.save("tex/screen.png")
Image.new("RGB", (64, 8), "#0a7f86").save("tex/ribbon.png")

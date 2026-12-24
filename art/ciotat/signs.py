"""Signs of La Ciotat. The brands are invented: no link with a real one."""
from PIL import Image, ImageDraw, ImageFont; import os, glob, math
os.makedirs("tex", exist_ok=True)
def face(name, size): return ImageFont.truetype(next(iter(glob.glob(f"/usr/share/fonts/**/{name}.ttf", recursive=True))), size)
def text(d, xy, s, size, fill, wide=None, name="DejaVuSans-Bold"):
    f = face(name, size)
    while wide and d.textlength(s, f) > wide: size -= 2; f = face(name, size)
    d.text(xy, s, fill, f, "mm")
def cover(name, back, ink, big, small, w=1024, h=336):
    im = Image.new("RGB", (w, h), back); d = ImageDraw.Draw(im); text(d, (w / 2, h * .4), big, 130, ink, w * .92); text(d, (w / 2, h * .78), small, 54, ink, w * .88); im.save(f"tex/{name}.png")
cover("chantier", "#1f5f94", "#fff4d8", "CHANTIER TANQUÉ", "Des bateaux qui bougent pas"); cover("mutuelle", "#f7f2e6", "#b03a5b", "MUTUELLE DU BUT NUL", "On rembourse les boules perdues"); cover("cine", "#26262c", "#f2c84b", "CINÉ L'ARRIVÉE DU BUS", "Il a toujours du retard", 1100, 330); cover("pain", "#e9b44a", "#5a2f1a", "BOULANGERIE LA CROÛTE", "Du pain sur la planche", 1100, 330)
im = Image.new("RGB", (2048, 208), "#e8dcc6"); d = ImageDraw.Draw(im); text(d, (1024, 104), "Berceau de la Pétanque", 168, "#241f1c", 1900, "LiberationSerif-BoldItalic"); im.save("tex/bar.png")
# The figure of a man who points, feet together in his circle.
def man(d, x, y, k, ink):
    p = lambda a, b: (x + a * k, y + b * k); w = int(k * .17); d.ellipse((*p(-.34, 2.36), *p(.4, 2.5)), outline=ink, width=max(2, int(k * .04)))
    for q in (-.05, .12): d.line([p(q, 1.35), p(q + .12, 1.9), p(q, 2.4)], ink, w, "curve")
    d.line([p(.02, 1.4), p(.2, .7)], ink, int(k * .32)); d.line([p(.22, .72), p(-.35, .95), p(-.7, 1.25)], ink, int(k * .12), "curve"); d.line([p(.24, .7), p(.7, .95), p(1.02, .62)], ink, int(k * .12), "curve")
    d.ellipse((*p(.12, .2), *p(.48, .58)), fill=ink); d.rectangle((*p(.08, .2), *p(.62, .28)), fill=ink); d.ellipse((*p(1., .44), *p(1.2, .64)), fill=ink)
im = Image.new("RGB", (1100, 750), "#d9c9a8"); d = ImageDraw.Draw(im); d.rectangle((0, 560, 1100, 750), fill="#b98f5e"); d.ellipse((760, 70, 930, 240), fill="#e9a530"); man(d, 330, 90, 225, "#5a3626"); text(d, (800, 420), "1910", 170, "#5a3626", 420); im.save("tex/pointeur.png")
im = Image.new("RGB", (900, 900), "#7cc0d8"); d = ImageDraw.Draw(im); d.ellipse((560, 90, 760, 290), fill="#f3c842"); d.polygon([(0, 470), (120, 330), (250, 250), (330, 330), (420, 480)], fill="#a5653f"); d.rectangle((0, 470, 900, 900), fill="#2b78a5")
for i in range(6): d.line([(x, 540 + 62 * i + 12 * math.sin(x / 45 + i)) for x in range(0, 901, 15)], "#8fd0e0", 9)
d.polygon([(500, 640), (740, 640), (700, 710), (540, 710)], fill="#c5402c"); d.polygon([(620, 380), (620, 620), (760, 620)], fill="#fbf4e2"); d.ellipse((150, 700, 290, 840), fill="#c9ced2"); d.ellipse((320, 780, 360, 820), fill="#e9a530"); im.save("tex/mer.png")
im = Image.new("RGB", (1300, 940), "#f6f2e6"); d = ImageDraw.Draw(im); d.line([(180, 60), (60, 60), (60, 880), (180, 880)], "#3d6fb0", 10); text(d, (560, 150), "BOULODROME", 118, "#1d1a1a", 860); text(d, (560, 290), "JULES LE NOIR", 118, "#1d1a1a", 860); text(d, (560, 420), "Berceau de la Pétanque", 66, "#1d1a1a", 860); text(d, (530, 570), "Ici, en juin 1910, on joua", 52, "#3d6fb0", 800); text(d, (530, 640), "pour la première fois", 52, "#3d6fb0", 800); text(d, (530, 710), "les pieds tanqués", 52, "#3d6fb0", 800); man(d, 1010, 330, 210, "#1d1a1a"); im.save("tex/plaque.png")

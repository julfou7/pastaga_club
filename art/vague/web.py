"""Last step: pictures at the size and weight of the game. python web.py [names]"""
import sys, os; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "port")]; from pictures import *
O, D = "out/", "../../public/vague/"; os.makedirs(D, exist_ok=True); has = lambda n: (not sys.argv[1:] or n.split("-")[0] in sys.argv[1:]) and os.path.exists(O + n + ".png")
def swept(im, dark=38):
    """The foot of small things comes out as black dots: the ground around fills them."""
    a = np.array(im, np.float32); black = Image.fromarray(((a.mean(-1) < dark) * 255).astype(np.uint8)); big = black.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MaxFilter(21))
    k = np.asarray(Image.fromarray(np.where(np.asarray(big) > 0, 0, np.asarray(black)).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))) > 0; m = ~k; a[k] = 0
    for _ in range(24):
        c = np.zeros_like(a); n = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); c += np.roll(a, sh, ax) * r[..., None]; n += r
        f = ~m & (n > 0); a[f] = c[f] / n[f][:, None]; m |= f
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
if has("court-bare"):
    bare = toned(O + "court-bare.png")
    for n, f in (("bare", "piste"), ("hard", "dur"), ("soft", "mou")): save(toned(O + f"court-{n}.png").resize((1024, 3072), Image.LANCZOS), D + f, 82)
    t = toned(O + "court-trees.png"); save(shade(bare.resize(t.size, Image.LANCZOS), t), D + "ombre", 82)
if has("ground"): save(swept(toned(O + "ground.png")), D + "sol", 82)
if has("round"): save(toned(O + "round.png"), D + "reflet", 80)
for n, f in (("around-houses", "cote-lotissement"), ("around-works", "cote-chantier")):
    if has(n): sizes(toned(O + n + ".png"), D + f, (5120, 1991), (3072, 1195), 78)
for n, f, big in (("trunks", "troncs", 2048), ("props", "objets", 4096), ("works", "engins", 4096)):
    if has(n): sizes(toned(O + n + ".png"), D + f, (big, big), (min(2048, big),) * 2 if big > 2048 else (1024, 1024))
if has("leaves"):
    im = Image.open(O + "leaves.png"); out = Image.new("RGBA", (1024, 1024))
    for k in range(4):
        x, y = (k % 2) * 512, (k // 2) * 512; c = im.crop((x, y, x + 512, y + 512)); b = c.getbbox(); w = max(b[2] - b[0], b[3] - b[1]) + 8; cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        out.paste(c.crop((int(cx - w / 2), int(cy - w / 2), int(cx + w / 2), int(cy + w / 2))).resize((496, 496), Image.LANCZOS), (x + 8, y + 8))
    save(spread(out), D + "feuilles", 82)
if has("grass"): save(spread(Image.open(O + "grass.png"), 40), D + "herbes", 84)

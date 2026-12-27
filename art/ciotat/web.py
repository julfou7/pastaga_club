"""Last step: pictures at the size and weight of the game."""
import sys, os; from PIL import ImageFilter; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "port")); from pictures import *
O, D = "out/", "../../public/ciotat/"; os.makedirs(D, exist_ok=True); has = lambda n: (not sys.argv[1:] or n in sys.argv[1:]) and os.path.exists(O + n + ".png")
if has("court"): a = toned(O + "court.png"); save(a.resize((1024, 3072), Image.LANCZOS), D + "piste", 84); save(shade(a, toned(O + "court-trees.png")), D + "ombre", 82)
def swept(im, dark=42):
    """The foot of small things comes out as black dots: the ground around fills them. Trunks and walls stay."""
    from PIL import ImageFilter; a = np.array(im, np.float32); black = Image.fromarray(((a.mean(-1) < dark) * 255).astype(np.uint8)); big = black.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MaxFilter(21))
    small = Image.fromarray(np.where(np.asarray(big) > 0, 0, np.asarray(black)).astype(np.uint8)).filter(ImageFilter.MaxFilter(11)); k = np.asarray(small) > 0; m = ~k; a[k] = 0
    for _ in range(24):
        c = np.zeros_like(a); n = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); c += np.roll(a, sh, ax) * r[..., None]; n += r
        f = ~m & (n > 0); a[f] = c[f] / n[f][:, None]; m |= f
    return Image.fromarray(a.astype(np.uint8))
if has("ground"): save(swept(toned(O + "ground.png")), D + "sol", 82)
if has("round"): save(toned(O + "round.png"), D + "reflet", 80)
for n, f in (("around-wall", "cote-mur"), ("around-bar", "cote-bar")):
    if has(n): sizes(toned(O + n + ".png"), D + f, (4096, 1593), (2816, 1095), 76)
for n, f in (("trunks", "platanes"), ("wall", "mur"), ("bar", "bar")):
    if has(n): sizes(toned(O + n + ".png"), D + f, (3072, 3072), (2048, 2048))
if has("scooters"): sizes(toned(O + "scooters.png"), D + "scooters", (2048, 2048), (1024, 1024))
if has("bord"): sizes(toned(O + "bord.png"), D + "bord", (1024, 1024), (768, 768))
if has("shadow-full-0"):
    # The shadow of what bord.py puts there, laid on the ground of the game. Once: laid again on the same file, it would be twice as dark.
    a = np.asarray(Image.open(D + "sol.webp").convert("RGB"), np.float64); n = a.shape[0]; k = n / 44
    for i, y in enumerate((17.2, -1.2)):
        full, bare = (np.asarray(toned(O + "shadow-%s-%d.png" % (w, i)).filter(ImageFilter.GaussianBlur(.6)).resize((round(11 * k), round(5.5 * k)), Image.LANCZOS), np.float64) for w in ("full", "bare"))
        r = np.clip(full / np.maximum(bare, 1), 0, 1); r[r > .96] = 1; x0, y0 = round((22 - 5.5) * k), round(n - (y + 2.75 + 18) * k); a[y0:y0 + r.shape[0], x0:x0 + r.shape[1]] *= r
    save(Image.fromarray(a.round().astype(np.uint8)), D + "sol", 88)

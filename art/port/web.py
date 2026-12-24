"""Last step: pictures at the size and weight of the game. python web.py [names]: out/ gives the day, out-night/ the night."""
from PIL import Image, ImageFilter; import numpy as np, os, sys
from grade import grade
D = "../../public/port/"; os.makedirs(D, exist_ok=True); only = sys.argv[1:]
def save(im, n, q): im.save(D + n + ".webp", quality=q, method=6); print(n, im.size, os.path.getsize(D + n + ".webp") // 1024, "KB", flush=True)
def toned(path): return Image.fromarray((grade(np.asarray(Image.open(path).convert("RGB"), np.float32) / 255) * 255 + .5).astype(np.uint8))
lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v < .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
def want(n): return not only or n in only
def spread(im, turns=24):
    """The colour of the needles goes on under what is cut out: no dark or white fringe."""
    a = np.array(im.convert("RGBA")).astype(np.float32); m = a[..., 3] > 60; c = a[..., :3]; c[~m] = 0
    for _ in range(turns):
        s = np.zeros_like(c); k = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); s += np.roll(c, sh, ax) * r[..., None]; k += r
        n = ~m & (k > 0); c[n] = s[n] / k[n][:, None]; m |= n
    c[~m] = c[m].mean(0); a[..., :3] = c; return Image.fromarray(a.astype(np.uint8), "RGBA")
for O, N in (("out/", ""), ("out-night/", "nuit-")):
    has = lambda n: want(n) and os.path.exists(O + n + ".png")
    if has("court") and has("court-pines") or want("court") and os.path.exists(O + "court-pines.png"):
        a, b = toned(O + "court.png"), toned(O + "court-pines.png"); save(a.resize((1024, 3072), Image.LANCZOS), N + "piste", 84)
        soft = lambda im: lin(np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)), np.float64) / 255); r = np.clip(soft(b) / np.maximum(soft(a), .004), 0, 1); save(Image.fromarray((srgb(r) * 255 + .5).clip(0, 255).astype(np.uint8)).resize((512, 1536), Image.LANCZOS), N + "ombre", 82)
    if has("ground"): save(toned(O + "ground.png"), N + "quai", 82)
    if has("front"): im = toned(O + "front.png"); save(im, N + "face", 80); save(im.resize((2816, 1408), Image.LANCZOS), N + "face-2k", 80)
    if has("back"): save(toned(O + "back.png"), N + "tour", 74)
    if has("round"): save(toned(O + "round.png"), N + "reflet", 80)
    for n, f, big in (("trunks", "pins", 2048), ("stands", "tribunes", 3072), ("props", "decor", 4096)):
        if has(n): im = toned(O + n + ".png"); save(im.resize((big, big), Image.LANCZOS), N + f, 78); save(im.resize((big // 2 if big != 3072 else 2048,) * 2, Image.LANCZOS), N + f + "-2k", 76)
if want("leaves") and os.path.exists("out/leaves.png"):
    im = Image.open("out/leaves.png"); out = Image.new("RGBA", (1024, 1024))
    for k in range(4):
        x, y = (k % 2) * 512, (k // 2) * 512; c = im.crop((x, y, x + 512, y + 512)); b = c.getbbox(); w = max(b[2] - b[0], b[3] - b[1]) + 8; cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        out.paste(c.crop((int(cx - w / 2), int(cy - w / 2), int(cx + w / 2), int(cy + w / 2))).resize((496, 496), Image.LANCZOS), (x + 8, y + 8))
    save(spread(out), "aiguilles", 82)
if want("grit"):
    # 1.5 m of loose earth, seamless: fine sand, then grit of 1 to 4 mm. Nothing bigger: the stones that play are drawn by the game.
    r = np.random.default_rng(7); S = 1024; f = np.fft.rfft2(r.normal(size=(S, S))); k = np.hypot(np.fft.fftfreq(S)[:, None], np.fft.rfftfreq(S)[None]) * S
    band = lambda lo, hi, e: (lambda x: x / x.std())(np.fft.irfft2(f * np.where((k > lo) & (k < hi), np.maximum(k, 1) ** e, 0), s=(S, S)))
    t = np.repeat((.5 + .055 * band(120, 512, -.2) + .04 * band(6, 120, -1))[..., None], 3, 2); yy, xx = np.mgrid[-5:6, -5:6]
    for tone, count in ((-1, 5200), (1, 7600)):
        for _ in range(count):
            x, y = r.integers(0, S, 2); rad = .7 + 1.5 * r.random() ** 3; m = np.clip(rad + .5 - np.hypot(xx * (.75 + .5 * r.random()), yy), 0, 1)[..., None]; i, j = (y + yy) % S, (x + xx) % S
            t[(i + 1) % S, (j - 1) % S] *= 1 - .28 * m; c = (.63 + .13 * r.random()) * np.array([1.02, 1., .96]) if tone > 0 else (.36 + .1 * r.random()) * np.array([1.02, .98, .94]); t[i, j] = t[i, j] * (1 - m) + c * m * (1 + .12 * (xx - yy)[..., None] / 5)
    im = Image.fromarray((t.clip(0, 1) * 255).astype(np.uint8)); save(im, "gravier", 80); print("grit", lin(np.asarray(Image.open(D + "gravier.webp").convert("RGB")) / 255.).mean((0, 1)).round(4))

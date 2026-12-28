"""Last step: pictures at the size and weight of the game. python web.py [names]: out/ gives the day, out-night/ the night."""
import sys; from pictures import *
D = "../../public/port/"; os.makedirs(D, exist_ok=True); only = sys.argv[1:]
def want(n): return not only or n in only
for O, N in (("out/", D), ("out-night/", D + "nuit-")):
    has = lambda n: want(n) and os.path.exists(O + n + ".png")
    if has("court"):
        a = b = toned(O + "court.png")
        if N.endswith("nuit-"):
            # The floodlights cross in the middle: the two ends and the edges are a little darker, as on a stage.
            h, w = a.height, a.width; y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x / w - .5) * 5.4 / 3.6, (16.2 - 17.4 * y / h - 8.2) / 10.5); k = 1.42 - .95 * np.clip((d - .15) / .85, 0, 1) ** 1.5
            b = Image.fromarray((srgb(lin(np.asarray(a) / 255.) * k[..., None]) * 255 + .5).clip(0, 255).astype(np.uint8))
        save(b.resize((1024, 3072), Image.LANCZOS), N + "piste", 84); save(shade(a, toned(O + "court-pines.png")), N + "ombre", 82)
    if has("ground"): save(toned(O + "ground.png"), N + "quai", 82)
    if has("front"): sizes(toned(O + "front.png"), N + "face", (4096, 2048), (2816, 1408), 80)
    if has("town"): sizes(toned(O + "town.png"), N + "ville", (4096, 1638), (2816, 1126), 80)
    for n, f, high in (("right", "large", 2208), ("left", "maisons", 2624)):
        if has(n):
            a = toned(O + n + ".png")
            if os.path.exists(O + n + "-town.png"):
                u = np.linspace(0, 1, a.width) if n == "right" else np.linspace(1, 0, a.width); a = Image.composite(toned(O + n + "-town.png"), a, Image.fromarray(np.tile((u * u * (3 - 2 * u) * 255 + .5).astype(np.uint8), (a.height, 1))))
            sizes(a, N + f, (3072, high), (1792, high * 7 // 12), 78)
    if has("back"): save(toned(O + "back.png"), N + "tour", 74)
    if has("round"): save(toned(O + "round.png"), N + "reflet", 80)
    for n, f, big in (("trunks", "pins", 2048), ("stands", "tribunes", 3072), ("props", "decor", 4096), ("boats", "bateaux", 3072), ("bout", "bout", 2048)):
        if has(n): sizes(toned(O + n + ".png"), N + f, (big, big), (1536 if n == "boats" else min(2048, big * 2 // 3),) * 2)
if want("leaves") and os.path.exists("out/leaves.png"):
    im = Image.open("out/leaves.png"); out = Image.new("RGBA", (1024, 1024))
    for k in range(4):
        x, y = (k % 2) * 512, (k // 2) * 512; c = im.crop((x, y, x + 512, y + 512)); b = c.getbbox(); w = max(b[2] - b[0], b[3] - b[1]) + 8; cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        out.paste(c.crop((int(cx - w / 2), int(cy - w / 2), int(cx + w / 2), int(cy + w / 2))).resize((496, 496), Image.LANCZOS), (x + 8, y + 8))
    save(spread(out), D + "aiguilles", 82)
if want("grit"):
    # 1.5 m of loose earth, seamless: fine sand, then grit of 1 to 4 mm. Nothing bigger: the stones that play are drawn by the game.
    r = np.random.default_rng(7); S = 1024; f = np.fft.rfft2(r.normal(size=(S, S))); k = np.hypot(np.fft.fftfreq(S)[:, None], np.fft.rfftfreq(S)[None]) * S
    band = lambda lo, hi, e: (lambda x: x / x.std())(np.fft.irfft2(f * np.where((k > lo) & (k < hi), np.maximum(k, 1) ** e, 0), s=(S, S)))
    t = np.repeat((.5 + .055 * band(120, 512, -.2) + .04 * band(6, 120, -1))[..., None], 3, 2); yy, xx = np.mgrid[-5:6, -5:6]
    for tone, count in ((-1, 5200), (1, 7600)):
        for _ in range(count):
            x, y = r.integers(0, S, 2); rad = .7 + 1.5 * r.random() ** 3; m = np.clip(rad + .5 - np.hypot(xx * (.75 + .5 * r.random()), yy), 0, 1)[..., None]; i, j = (y + yy) % S, (x + xx) % S
            t[(i + 1) % S, (j - 1) % S] *= 1 - .28 * m; c = (.63 + .13 * r.random()) * np.array([1.02, 1., .96]) if tone > 0 else (.36 + .1 * r.random()) * np.array([1.02, .98, .94]); t[i, j] = t[i, j] * (1 - m) + c * m * (1 + .12 * (xx - yy)[..., None] / 5)
    im = Image.fromarray((t.clip(0, 1) * 255).astype(np.uint8)); save(im, D + "gravier", 80); print("grit", lin(np.asarray(Image.open(D + "gravier.webp").convert("RGB")) / 255.).mean((0, 1)).round(4))

"""Multiplies the bare colour by the light, then gives it the same photographic look as the still pictures.
Other terrains: --out folder --bare folder (where the bare colours are) --look name --exposure stops."""
import bpy, numpy as np, argparse
q = argparse.ArgumentParser(); q.add_argument("names", nargs="+"); q.add_argument("--out", default="out/"); q.add_argument("--bare"); q.add_argument("--look", default="Medium High Contrast"); q.add_argument("--exposure", type=float, default=1.0); q = q.parse_args()
O, B = q.out, q.bare or q.out; sc = bpy.context.scene; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - " + q.look; sc.view_settings.exposure = q.exposure
def smooth(L, r=4):
    """Takes the noise out, not the edges of the shadows: a mean weighted by likeness, judged on a blurred copy."""
    M = L.sum(-1) > 0; m = M.astype(np.float32)
    def soft(a, n):
        for _ in range(n):
            for ax in (0, 1): a = (np.roll(a, 1, ax) + 2 * a + np.roll(a, -1, ax)) / 4
        return a
    lg = np.log(np.minimum(soft(L.mean(-1) * m, 3) / np.maximum(soft(m, 3), 1e-3), 50) + .03)
    out = np.zeros_like(L); W = np.zeros(L.shape[:2], np.float32); top = np.percentile(L[M], 99.7); L = np.minimum(L, top)
    for dx in range(-r, r + 1):
        for dy in range(-r, r + 1):
            w = np.roll(m, (dy, dx), (0, 1)) * np.exp(-(dx * dx + dy * dy) / (r * r * .7) - (np.roll(lg, (dy, dx), (0, 1)) - lg) ** 2 / .05); W += w; out += np.roll(L, (dy, dx), (0, 1)) * w[..., None]
    return out / np.maximum(W, 1e-6)[..., None]
def fill(a, m, turns):
    """Spreads the colours past the edges of the islands, so that small sizes stay clean."""
    a, m = a.copy(), m.copy()
    for _ in range(turns):
        s = np.zeros_like(a); c = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); s += np.roll(a, sh, ax) * r[..., None]; c += r
        n = ~m & (c > 0); a[n] = s[n] / c[n][:, None]; m |= n
    return a
for name in q.names:
    A = np.load(B + name + "-albedo.npy").astype(np.float32); L = smooth(np.load(O + name + "-light.npy").astype(np.float32)); k = A.shape[0] // L.shape[0]
    m = A.sum(-1) > 0; L = fill(L, L.sum(-1) > 0, 6); L = L.repeat(k, 0).repeat(k, 1)
    if k > 1: L = (L + np.roll(L, 1, 0) + np.roll(L, 1, 1) + np.roll(np.roll(L, 1, 0), 1, 1)) / 4
    C = fill(A * L, m, 8); C[C.sum(-1) == 0] = C[m].mean(0); h = C.shape[0]
    im = bpy.data.images.new(name, h, h, float_buffer=True); im.pixels.foreach_set(np.concatenate([C, np.ones((h, h, 1), np.float32)], -1).ravel()); im.update()
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"; im.save_render(O + name + ".png", scene=sc); print(name, "ok", flush=True)

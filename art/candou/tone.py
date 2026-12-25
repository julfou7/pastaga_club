"""Multiplies the bare colour by the light, then gives it the same photographic look as the still pictures.
Other terrains: --out folder --bare folder (where the bare colours are) --look name --exposure stops."""
import bpy, numpy as np, argparse, os
q = argparse.ArgumentParser(); q.add_argument("names", nargs="+"); q.add_argument("--out", default="out/"); q.add_argument("--bare"); q.add_argument("--look", default="Medium High Contrast"); q.add_argument("--exposure", type=float, default=1.0)
q.add_argument("--clean", action="store_true", help="many small lamps leave a lot of noise: takes it out with the denoiser of Blender"); q = q.parse_args()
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
def cleaned(L):
    """The denoiser of Blender works on renders: this one is a flat picture of the light, seen from above."""
    M = L.sum(-1) > 0; h = L.shape[0]; near = np.sort(np.stack([np.roll(L.mean(-1), d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (2, 0), (0, 2))]), 0)[5]
    L = L * np.minimum(1, (near * 3 + .02) / np.maximum(L.mean(-1), 1e-6))[..., None]   # no lone bright points
    L = fill(L, M, 10); s = bpy.data.scenes.new("clean"); im = bpy.data.images.new("light", h, h, float_buffer=True); im.pixels.foreach_set(np.concatenate([L, np.ones((h, h, 1), np.float32)], -1).ravel()); im.update()
    me = bpy.data.meshes.new("flat"); me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set("uv", (0, 0, 1, 0, 1, 1, 0, 1)); m = bpy.data.materials.new("flat"); m.use_nodes = True; T = m.node_tree; T.nodes.clear()
    t, e, o = (T.nodes.new("ShaderNode" + n) for n in ("TexImage", "Emission", "OutputMaterial")); t.image = im; t.interpolation = "Closest"; T.links.new(t.outputs[0], e.inputs[0]); T.links.new(e.outputs[0], o.inputs[0]); me.materials.append(m); s.collection.objects.link(bpy.data.objects.new("flat", me))
    c = bpy.data.cameras.new("top"); c.type, c.ortho_scale = "ORTHO", 1; k = bpy.data.objects.new("top", c); k.location = (.5, .5, 1); s.collection.objects.link(k); s.camera = k
    s.render.engine = "CYCLES"; s.cycles.samples = 1; s.cycles.use_adaptive_sampling = False; s.cycles.pixel_filter_type = "BOX"; s.cycles.filter_width = .01; s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.cycles.denoising_input_passes = "RGB"; s.render.resolution_x = s.render.resolution_y = h
    s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; s.render.filepath = os.path.abspath(O + "clean.exr"); bpy.ops.render.render(write_still=True, scene=s.name)
    r = bpy.data.images.load(s.render.filepath); r.colorspace_settings.name = "Non-Color"; a = np.empty(h * h * r.channels, np.float32); r.pixels.foreach_get(a); a = a.reshape(h, h, -1)[..., :3].copy(); os.remove(s.render.filepath); a[~M] = 0; return np.maximum(a, 0)
def fill(a, m, turns):
    """Spreads the colours past the edges of the islands, so that small sizes stay clean."""
    a, m = a.copy(), m.copy()
    for _ in range(turns):
        s = np.zeros_like(a); c = np.zeros(m.shape, np.float32)
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): r = np.roll(m, sh, ax); s += np.roll(a, sh, ax) * r[..., None]; c += r
        n = ~m & (c > 0); a[n] = s[n] / c[n][:, None]; m |= n
    return a
for name in q.names:
    A = np.load(B + name + "-albedo.npy").astype(np.float32); L = (cleaned if q.clean else smooth)(np.load(O + name + "-light.npy").astype(np.float32)); k = A.shape[0] // L.shape[0]
    m = A.sum(-1) > 0; L = fill(L, L.sum(-1) > 0, 6); L = L.repeat(k, 0).repeat(k, 1)
    if k > 1: L = (L + np.roll(L, 1, 0) + np.roll(L, 1, 1) + np.roll(np.roll(L, 1, 0), 1, 1)) / 4
    C = A * L
    if os.path.exists(O + name + "-shine.npy"): C += smooth(np.load(O + name + "-shine.npy").astype(np.float32), 2)   # see `shine` in baking.py
    C = fill(C, m, 8); C[C.sum(-1) == 0] = C[m].mean(0); h = C.shape[0]
    im = bpy.data.images.new(name, h, h, float_buffer=True); im.pixels.foreach_set(np.concatenate([C, np.ones((h, h, 1), np.float32)], -1).ravel()); im.update()
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"; im.save_render(O + name + ".png", scene=sc); print(name, "ok", flush=True)

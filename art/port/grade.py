"""The last touch on the pictures: deeper colours, a little more contrast, warm lights. Same for the stills and the game."""
import numpy as np
def grade(a):
    """`a`: sRGB from 0 to 1."""
    a = np.clip(a, 0, 1); a = a + .32 * (a * a * (3 - 2 * a) - a); l = (a @ np.array([.3, .59, .11], a.dtype))[..., None]; a = l + (a - l) * 1.2
    return np.clip(a * (1 + np.array([.035, .008, -.04], a.dtype) * l), 0, 1)
def halo(im):
    """The glow around the lamps, at night. `im`: a PIL picture."""
    from PIL import Image, ImageChops, ImageFilter
    w, h = im.size; q = im.resize((w // 4, h // 4), Image.BOX); lum = q.convert("L").point(lambda v: max(0, v - 215) * 6); core = Image.composite(q, Image.new("RGB", q.size), lum)
    for r, k in ((h / 260, .5), (h / 60, .55), (h / 18, .4)): im = ImageChops.screen(im, core.filter(ImageFilter.GaussianBlur(r)).point(lambda v, k=k: int(v * k)).resize((w, h), Image.BICUBIC))
    return im
if __name__ == "__main__":
    import sys; from PIL import Image
    night = "--night" in sys.argv
    for f in (f for f in sys.argv[1:] if f != "--night"): a = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255; im = Image.fromarray((grade(a) * 255 + .5).astype(np.uint8)); (halo(im) if night else im).save(f)

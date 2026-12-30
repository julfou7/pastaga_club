"""Last step: pictures at the size and weight of the game, in public/masters."""
import os, sys
from PIL import Image
D = "../../public/masters/"; os.makedirs(D, exist_ok=True)
def save(im, name, quality): im.save(D + name + ".webp", quality=quality, method=6); print(name, im.size, os.path.getsize(D + name + ".webp") // 1024, "KB")
def sizes(im, name, quality=82):
    save(im, name, quality); save(im.resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS), name + "-2k", quality)
has = lambda n: os.path.exists(f"out/{n}.png") and (len(sys.argv) < 2 or n in sys.argv[1:])
pic = lambda n: Image.open(f"out/{n}.png").convert("RGB")
if has("court"): save(pic("court").resize((1024, 3072), Image.LANCZOS), "piste", 84)
if has("ground"): save(pic("ground"), "sol", 84)
if has("round"): save(pic("round"), "reflet", 82)
for n in ("gradins", "decor", "grill"):
    if has(n): sizes(pic(n), n)
for n in ("public", "mains"):
    if has(n): im = Image.open(f"out/{n}.png").convert("RGBA"); save(im, n, 84); save(im.resize((im.width * 4 // 5, im.height * 4 // 5), Image.BICUBIC), n + "-2k", 66)

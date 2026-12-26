"""Monte le petit film : les images prises par film.mjs, et les sons du jeu, dans un fichier MP4.
blender -b -P monter.py -- dossier_des_images dossier_des_sons sortie.mp4 [qualite]
Les bruits qui manquent au jeu (la boule qui retombe dans la main, le souffle) sont fabriqués ici."""
import json
import os
import sys
import wave

import aud
import bpy
import numpy as np

images, sons, sortie = sys.argv[sys.argv.index("--") + 1:][:3]
qualite = (sys.argv[sys.argv.index("--") + 4:] or ["HIGH"])[0]
film = json.load(open(images + "/film.json", encoding="utf8"))
HZ, duree = 48000, film["total"] / film["ips"]
plan = {p["nom"]: p for p in film["plans"]}
E = film["evenements"]
piste = np.zeros((int(HZ * duree), 2), np.float32)


def lire(nom):
    x = np.array(aud.Sound(f"{sons}/{nom}").resample(HZ, 2).data(), np.float32)
    return x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1)


def debut_utile(x):
    """Les secondes de silence avant le premier mot, comme leadOf dans lib/sound.mjs."""
    n = HZ // 200
    e = np.sqrt((x[: len(x) // n * n].reshape(-1, n, 2) ** 2).mean((1, 2)))
    return max(0, int((np.argmax(e > 0.05 * e.max()) * 0.005 - 0.01) * HZ))


def poser(x, quand, force=1.0, vers=None):
    vers = piste if vers is None else vers
    a = int(quand * HZ)
    if a < 0:
        x, a = x[-a:], 0
    n = min(len(x), len(vers) - a)
    if n > 0:
        vers[a:a + n] += x[:n] * force
    return a / HZ, (a + n) / HZ


def filtre(x, bas, haut):
    """Ne garde que les fréquences de `bas` à `haut` (Hz), sans bord net."""
    f = np.fft.rfftfreq(len(x), 1 / HZ)
    g = 1 / (1 + (f / haut) ** 4) * (1 - 1 / (1 + (f / max(bas, 1e-3)) ** 4))
    return np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], len(x), axis=0).astype(np.float32)


hasard = np.random.default_rng(7)
bruit = lambda s: hasard.standard_normal((int(HZ * s), 1)).astype(np.float32).repeat(2, 1)


def paume(force):
    x = bruit(0.12)
    t = np.arange(len(x)) / HZ
    x = filtre(x, 120, 1100) * np.exp(-t / 0.016)[:, None]
    return x / np.abs(x).max() * force


def souffle(s, force):
    x = bruit(s)
    k = np.arange(len(x)) / len(x)
    x = filtre(x, 700, 3800) * (np.sin(np.pi * k ** 0.6) ** 1.5)[:, None]
    return x / np.abs(x).max() * force


# Le fond : le public au loin et les cigales, qui se taisent un peu quand on lance et quand on parle
fond = np.zeros_like(piste)
for nom, force in (("public-loin.mp3", 0.24), ("cigales.mp3", 0.22), ("fond-3.mp3", 0.22)):
    poser(lire(nom)[int(2.0 * HZ):], 0, force, fond)
baisse = np.ones(len(piste), np.float32)


def recule(a, b, niveau):
    t = np.arange(len(piste)) / HZ
    k = np.clip((t - a + 0.15) / 0.15, 0, 1) * np.clip((b + 0.5 - t) / 0.5, 0, 1)
    np.minimum(baisse, 1 - (1 - niveau) * k, out=baisse)


def dit(nom, quand, force=1.1, vitesse=1.0):
    x = lire(f"voix/{nom}.mp3")
    a, b = poser(x[debut_utile(x):], quand, force)
    recule(a, b, 0.35)
    print("%-14s de %.2f à %.2f s" % (nom, a, b))
    return b


# La boule saute dans la main, tombe sur la donnée, roule
for t, f in ((-5.9, 0.10), (-5.9 + 0.32, 0.16), (-4.75, 0.10), (-4.75 + 0.36, 0.18)):
    poser(paume(f), plan["saute"]["debut"] + t + 6.2)
recule(E["lache_point"] - 1.8, E["donnee"], 0.55)
poser(lire("gravier-portee-2.wav"), E["donnee"], 0.75)
roule = lire("gravier-pointage-1.wav")
poser(roule[int(0.12 * HZ):], E["donnee"] + 0.28, 0.35)
fin = dit("live-vient-1", E["donnee"] + 0.12, 0.95)
poser(lire("bois.wav"), E["arret"] - 0.35, 0.10)
dit("biberon-3", max(E["arret"], fin + 0.08), 1.1)
# Le tir
dit("live-tir-1", plan["vise"]["debut"] + 0.35, 0.95)
recule(plan["tire"]["debut"], E["carreau"], 0.75)
poser(lire("carreau.wav"), E["carreau"], 1.0)
poser(lire("gravier-portee-1.wav"), E["carreau"] + 0.55, 0.3)
poser(lire("bravo-1.mp3"), E["carreau"] + 0.35, 0.62)
poser(lire("clap-2.mp3"), E["carreau"] + 0.8, 0.40)
dit("carreau-3", E["carreau"] + 0.75, 1.3)
poser(souffle(0.42, 0.10), E["souffle"])
poser(lire("bois.wav"), E["change"], 0.7)  # clac, il a changé d'équipe

mix = piste + fond * baisse[:, None]
n = int(0.12 * HZ)
mix[:n] *= np.linspace(0, 1, n)[:, None]
n = int(0.6 * HZ)
mix[-n:] *= (np.linspace(1, 0, n) ** 1.5)[:, None]
# Au niveau d'une vidéo ordinaire, puis un limiteur doux : les coups ne saturent pas
mix *= 10 ** (-18.5 / 20) / np.sqrt((mix ** 2).mean())
fort = np.abs(mix).max(1)
pas = HZ // 500
pic = np.repeat(fort[: len(fort) // pas * pas].reshape(-1, pas).max(1), pas)
pic = np.concatenate([pic, np.full(len(fort) - len(pic), pic[-1])])
gain = np.minimum(1, 0.8 / np.maximum(pic, 1e-6))
noyau = np.hanning(HZ // 60)
gain = np.minimum(gain, np.convolve(np.minimum.reduce([np.roll(gain, k) for k in range(-HZ // 120, HZ // 120, pas)]), noyau / noyau.sum(), "same"))
mix = np.tanh(mix * gain[:, None] * 1.05) * 0.92
print("son : crête %.2f, moyenne %.1f dB" % (np.abs(mix).max(), 20 * np.log10(np.sqrt((mix ** 2).mean()))))
with wave.open(images + "/son.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(HZ)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())

# ---- Le montage
scene = bpy.context.scene
fichiers = sorted(f for f in os.listdir(images) if f.endswith(".jpg"))
assert len(fichiers) == film["total"], (len(fichiers), film["total"])
taille = bpy.data.images.load(images + "/" + fichiers[0]).size
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = taille[0], taille[1], 100
r.fps, r.fps_base = film["ips"], 1
scene.frame_start, scene.frame_end = 1, len(fichiers)
scene.view_settings.view_transform = "Standard"
scene.sequencer_colorspace_settings.name = "sRGB"
ed = scene.sequence_editor_create()
bandes = ed.strips if hasattr(ed, "strips") else ed.sequences
b = bandes.new_image("film", images + "/" + fichiers[0], 1, 1)
for f in fichiers[1:]:
    b.elements.append(f)
bandes.new_sound("son", images + "/son.wav", 2, 1)
r.use_sequencer = True
if hasattr(r.image_settings, "media_type"):
    r.image_settings.media_type = "VIDEO"
r.image_settings.file_format = "FFMPEG"
f = r.ffmpeg
f.format, f.codec, f.ffmpeg_preset, f.gopsize = "MPEG4", "H264", "GOOD", 60
if qualite.isdigit():  # un débit, en kbit/s, pour tenir sous un poids donné
    f.constant_rate_factor, f.ffmpeg_preset = "NONE", "BEST"
    f.video_bitrate, f.minrate, f.maxrate, f.buffersize = int(qualite), 0, 2 * int(qualite), 2 * int(qualite)
else:
    f.constant_rate_factor = qualite
f.audio_codec, f.audio_bitrate, f.audio_mixrate = "AAC", 192, HZ
r.filepath = sortie
bpy.ops.render.render(animation=True)
print("écrit", sortie, os.path.getsize(sortie) // 1024, "Ko")

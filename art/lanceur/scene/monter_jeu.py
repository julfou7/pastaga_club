"""Assemble en une vidéo des parties filmées par partie.mjs avec film=1 : ses images, à leur heure, et le son du jeu.
blender -b --factory-startup -P monter_jeu.py -- sortie.mp4 debit partie.film[:de:a] ...
`debit` en kbit/s. `de` et `a`, en secondes du film : le morceau gardé."""
import bisect
import json
import os
import sys
import tempfile
import wave

import aud
import bpy
import numpy as np

HZ, IPS = 48000, 60
sortie, debit, *morceaux = sys.argv[sys.argv.index("--") + 1:]


def lire(chemin):
    x = np.array(aud.Sound(chemin).resample(HZ, 2).data(), np.float32)
    return x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1)


scene = bpy.context.scene
ed = scene.sequence_editor_create()
bandes = ed.strips if hasattr(ed, "strips") else ed.sequences
piste, image = [], 1
for m, morceau in enumerate(morceaux):
    # Un chemin de Windows a lui-même un « : » après la lettre du disque.
    dossier, _, reste = morceau.partition(".film")
    dossier += ".film"
    bornes = [float(v) for v in reste.split(":") if v]
    film = json.load(open(dossier + "/film.json", encoding="utf8"))
    heures = film["images"]
    de, a = bornes if len(bornes) == 2 else (0, heures[-1])
    n = round((a - de) * IPS)
    noms = ["%05d.jpg" % max(0, bisect.bisect_right(heures, de + i / IPS) - 1) for i in range(n)]
    b = bandes.new_image("film%d" % m, dossier + "/" + noms[0], 1, image)
    for nom in noms[1:]:
        b.elements.append(nom)
    if m == 0:
        taille = bpy.data.images.load(dossier + "/" + noms[0]).size[:]
    # Le son commence `film["son"]` secondes après la première image.
    x = np.zeros((round(n / IPS * HZ), 2), np.float32)
    if os.path.exists(dossier + "/son.webm"):
        son = lire(dossier + "/son.webm")
        d = round((de - film["son"]) * HZ)
        vers, son = max(0, -d), son[max(0, d):]
        k = min(len(son), len(x) - vers)
        x[vers:vers + k] = son[:k]
    bord = HZ // 25
    x[:bord] *= np.linspace(0, 1, bord)[:, None]
    x[-bord:] *= np.linspace(1, 0, bord)[:, None]
    piste.append(x)
    image += n
    print("%s : %d images, crête du son %.2f" % (os.path.basename(dossier), n, np.abs(x).max()))

mix = np.concatenate(piste)
mix *= 0.89 / max(np.abs(mix).max(), 1e-6)
son = os.path.join(tempfile.mkdtemp(), "son.wav")
with wave.open(son, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(HZ)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
bandes.new_sound("son", son, 2, 1)

r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = taille[0], taille[1], 100
r.fps, r.fps_base = IPS, 1
scene.frame_start, scene.frame_end = 1, image - 1
scene.view_settings.view_transform = "Standard"
scene.sequencer_colorspace_settings.name = "sRGB"
r.use_sequencer = True
if hasattr(r.image_settings, "media_type"):
    r.image_settings.media_type = "VIDEO"
r.image_settings.file_format = "FFMPEG"
f = r.ffmpeg
f.format, f.codec, f.ffmpeg_preset, f.gopsize, f.constant_rate_factor = "MPEG4", "H264", "GOOD", 60, "NONE"
f.video_bitrate, f.minrate, f.maxrate, f.buffersize = int(debit), 0, 2 * int(debit), 2 * int(debit)
f.audio_codec, f.audio_bitrate, f.audio_mixrate = "AAC", 192, HZ
r.filepath = sortie
bpy.ops.render.render(animation=True)
print("écrit", sortie, os.path.getsize(sortie) // 1024, "Ko, %.1f s" % ((image - 1) / IPS))

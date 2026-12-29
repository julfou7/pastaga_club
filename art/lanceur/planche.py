"""Assemble les images du studio WebGL. Les vignettes suivent l'ordre de lib/joueurs.mjs."""
import json, sys, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root = Path(__file__).resolve().parents[2]
src = Path(sys.argv[1])
dest = Path(__file__).resolve().parent
players = json.loads(subprocess.check_output(["node","--input-type=module","-e",
    """import {players} from './lib/joueurs.mjs'; import {cupLooks} from './lib/cup-looks.mjs';
    console.log(JSON.stringify(Object.values(players).map(p=>({...cupLooks[p.name],role:p.role}))))"""], cwd=root))
assert len(players)==50
ink, orange, paper, green = "#132e41", "#ffb95c", "#f6f3ec", "#124f4b"
def text(d, x, y, label, size, color=ink, bold=False, anchor="la"):
    try: font=ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",size)
    except OSError: font=ImageFont.truetype("arialbd.ttf" if bold else "arial.ttf",size)
    d.text((x,y),label,font=font,fill=color,anchor=anchor)
def paste(board, name, x,y,w,h):
    with Image.open(src/(name+".jpg")) as im:
        board.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
atlas = Image.new("RGB",(1280,640))
board = Image.new("RGB",(1850,3540),paper)
d=ImageDraw.Draw(board)
d.rectangle((0,0,1850,115),fill=ink)
text(d,38,24,"PASTAGA CLUB   /   TOURNOI À DEUX",25,orange,True)
text(d,38,54,"Les 50 adversaires",44,"white",True)
text(d,1810,68,"25 pointeurs    •    25 tireurs    •    9 gauchers",26,"white",False,"ra")
for n,p in enumerate(players):
    paste(atlas,'face'+str(n),n%10*128,n//10*128,128,128)
    x=35+n%5*358
    y=184+n//5*326+(70 if n>=25 else 0)
    if n in [0,25]:
        text(d,38,y-50,"01    LES POINTEURS" if not n else "02    LES TIREURS",26,green,True)
    d.rounded_rectangle((x,y,x+346,y+309),10,fill="white")
    paste(board,'silhouette'+str(n),x+5,y+6,155,247)
    paste(board,'face'+str(n),x+167,y+6,174,174)
    text(d,x+178,y+189,f"{p['height']} cm    ·    {p['age']} ans",17)
    left=p["motion"]["hand"]=="left"
    text(d,x+178,y+218,"GAUCHE" if left else "DROITE",16,green if not left else "#943e11",True)
    text(d,x+14,y+266,p["name"],24,ink,True)
atlas.save(root/"public/joueurs.webp",quality=85,method=6)
board.save(dest/"tournoi-50.jpg",quality=90,optimize=True)
board=Image.new("RGB",(1470,2200),paper)
d=ImageDraw.Draw(board)
d.rectangle((0,0,1470,155),fill=ink)
text(d,35,22,"PASTAGA CLUB    /    LES GESTES DU TOURNOI",24,orange,True)
text(d,35,62,"Du balancier au suivi",45,"white",True)
for j,s in enumerate(["Préparation   −1,60 s","Armé   −0,56 s","Suivi   +0,19 s"]):
    text(d,540+356*j,163,s,21,ink,True,"ma")
for k,n in enumerate([0,13,25,32,33,46]):
    p=players[n]; y=205+k*328
    d.rectangle((26,y,1445,y+318),fill="white")
    text(d,47,y+69,p['name'],29,ink,True)
    text(d,47,y+117,("Tir" if p['role'] else "Point")+" · "+("main gauche" if p['motion']['hand']=='left' else "main droite"),20)
    text(d,47,y+174,p['motion']['style'].upper(),23,green,True)
    text(d,47,y+214,str(p['height'])+" cm",19)
    for j in range(3): paste(board,f'geste{n}-{j}',386+j*356,y,304,318)
board.save(dest/"tournoi-gestes.jpg",quality=90,optimize=True)

# Les six modèles d'origine ouvrent la galerie pour comparer les familles.
gallery = Image.new("RGB",(1510,3200),paper)
d = ImageDraw.Draw(gallery)
d.rectangle((0,0,1510,104),fill=ink)
text(d,32,18,"PASTAGA CLUB    /    LES VISAGES DU TOURNOI",27,orange,True)
text(d,32,57,"Les six personnages historiques",30,"white",True)
for j,n in enumerate([0,5,12,25,26,27]):
    x=26+j*245
    paste(gallery,"face"+str(n),x,122,232,232)
    text(d,x+116,362,players[n]["name"],21,ink,True,"ma")
text(d,34,418,"Les 50 joueurs    /    Pointeurs puis tireurs",31,green,True)
for n,p in enumerate(players):
    x,y=34+n%5*290,484+n//5*270
    paste(gallery,"face"+str(n),x+18,y,224,224)
    text(d,x+130,y+230,p["name"],21,ink,True,"ma")
gallery.save(dest/"tournoi-visages.jpg",quality=91,optimize=True)

# Comparaison facultative avec le répertoire des prises précédentes.
if len(sys.argv)>2:
    old=Path(sys.argv[2])
    compare=Image.new("RGB",(1510,770),paper)
    d=ImageDraw.Draw(compare)
    for row,(folder,label) in enumerate([(old,"Première version"),(src,"Nouveaux visages")]):
        y=385*row
        d.rectangle((0,y,1510,y+68),fill=ink)
        text(d,32,y+14,label,32,"white",True)
        for j,n in enumerate([36,10,13,39,33,40]):
            x=26+j*245
            with Image.open(folder/f"face{n}.jpg") as face:
                compare.paste(face.resize((232,232),Image.Resampling.LANCZOS),(x,y+84))
            text(d,x+116,y+329,players[n]["name"],20,ink,True,"ma")
    compare.save(dest/"tournoi-comparaison.jpg",quality=92,optimize=True)

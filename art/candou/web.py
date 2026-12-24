"""Last step: pictures at the size and weight of the game."""
from PIL import Image, ImageFilter; import numpy as np, os, sys
O="out/"; D="../../public/candou/"; os.makedirs(D,exist_ok=True)
def save(im,n,q): im.save(D+n+".webp",quality=q,method=6); print(n,im.size,os.path.getsize(D+n+".webp")//1024,"KB")
def spread(im,turns=24):
    """The colour of the leaves goes on under what is cut out: no dark or white fringe."""
    a=np.array(im.convert("RGBA")).astype(np.float32); m=a[...,3]>8; c=a[...,:3]; c[~m]=0
    for _ in range(turns):
        s=np.zeros_like(c); k=np.zeros(m.shape,np.float32)
        for sh,ax in((1,0),(-1,0),(1,1),(-1,1)): r=np.roll(m,sh,ax); s+=np.roll(c,sh,ax)*r[...,None]; k+=r
        n=~m&(k>0); c[n]=s[n]/k[n][:,None]; m|=n
    c[~m]=c[m].mean(0); a[...,:3]=c; return Image.fromarray(a.astype(np.uint8),"RGBA")
E_=lambda n: os.path.exists(O+n+".png")
if E_("leaves"):
    im=Image.open(O+"leaves.png"); out=Image.new("RGBA",(1024,1024))
    for k in range(4):
        x,y=(k%2)*512,(k//2)*512; c=im.crop((x,y,x+512,y+512)); b=c.getbbox(); w=max(b[2]-b[0],b[3]-b[1])+8; cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2
        out.paste(c.crop((int(cx-w/2),int(cy-w/2),int(cx+w/2),int(cy+w/2))).resize((496,496),Image.LANCZOS),(x+8,y+8))
    save(spread(out),"feuilles",82)
if E_("bed1"):
    out=Image.new("RGBA",(1024,1024)); out.paste(Image.open(O+"bed0.png"),(0,0)); out.paste(Image.open(O+"bed1.png"),(0,512)); save(spread(out),"massifs",80)
if E_("ground"): save(Image.open(O+"ground.png").convert("RGB"),"sol",86)
if E_("wood"): save(Image.open(O+"wood.png").convert("RGB").resize((4096,797),Image.LANCZOS),"bois",74)
for n,f in(("trunks","troncs"),("built","pavillon"),("arcades","arcades")):
    if E_(n): im=Image.open(O+n+".png").convert("RGB"); save(im.resize((3072,3072),Image.LANCZOS),f,74); save(im.resize((2048,2048),Image.LANCZOS),f+"-2k",70)
lin=lambda a: np.where(a<.04045,a/12.92,((a+.055)/1.055)**2.4)
if E_("turf"):
    im=Image.open(O+"turf.png").convert("RGB").resize((1024,1024),Image.LANCZOS); a=lin(np.array(im)/255.); y=a@np.array([.2126,.7152,.0722]); r_=.75*(y/y.mean())[...,None]+.25*np.minimum(a/a.mean((0,1)),3); v=np.clip(r_*.2,0,1); im=Image.fromarray((255*np.where(v<.0031308,v*12.92,1.055*v**(1/2.4)-.055)).astype(np.uint8)); save(im,"herbe",74); print("turf",lin(np.array(im)/255.).mean((0,1)).round(4))
s=np.array(Image.open("../../public/sand.webp").convert("RGB").resize((1024,1024))).astype(np.float32)
low=np.array(Image.fromarray(s.astype(np.uint8)).filter(ImageFilter.GaussianBlur(60))).astype(np.float32); d=s-low; d=d*.55+d.mean(-1,keepdims=True)*.45
r=np.random.default_rng(3); t=np.clip(150+d*1.15+r.normal(0,5,(1024,1024,1)),0,255); h=t[:512,:512]; t=np.block([[[h],[h[:,::-1]]],[[h[::-1]],[h[::-1,::-1]]]]) if False else t
# Seamless: the edges are mixed with the opposite ones.
k=96; w=np.linspace(0,1,k)
for ax in (0,1):
    t=np.moveaxis(t,ax,0); a=t[:-k].copy(); a[:k]=(t[:k].T*w+t[-k:].T*(1-w)).T; t=np.moveaxis(a,0,ax)
im=Image.fromarray(t.astype(np.uint8)).resize((1024,1024),Image.LANCZOS); save(im,"sable",78); print("sand",lin(np.array(im)/255.).mean((0,1)).round(4))

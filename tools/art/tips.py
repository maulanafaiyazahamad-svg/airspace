# Where does a finger end? Draws the colours beyond the fingertips, read with tools/rows.js from films of a hand, and where the way in js/engine/outline.js sees the end (cyan).
# For trying a better way on many films at once: python tips.py out.png rows1.json[:snap+snap] rows2.json ...
import json, math, sys, numpy as np
from PIL import Image, ImageDraw
N=64; C=32; Z=12
def feel(a): r,g,b=a[...,0],a[...,1],a[...,2]; s=4.4/(r+g+b+.06); return np.stack([(r-g)*.707*s,b*1.225*s,np.log(np.floor((.3*r+.6*g+.1*b)*1024)/1024+.06)*.55],-1)
def end(F,c=C,W=9):
    own=F[2:12].mean(0); best=(-9,C); U=np.concatenate([[0],np.cumsum(np.clip((np.sqrt(((F-own)**2).sum(1))-.08)/.35,0,1))])
    for e in range(W+2,N-W+1):
        v=F[e+1:e+W].mean(0)-own; q=(v*v).sum(); con=math.sqrt(q)
        if con<.05: continue
        p=np.clip(((F[e-W:e+W]-own)@v)/q,0,1); t=(p[W:].mean()-p[:W].mean())*(.35+.65*min(1,(con-.05)/.2))-.0012*(e-c)**2-.045*U[e]
        if t>best[0]: best=(t,e)
    return best[1],best[0]
out=[]
for n in sys.argv[2:]:
    f,_,k=n.partition(':'); a=json.load(open(f))
    for snap in [int(x) for x in (k or '3').split('+')]:
        q=a[snap]; b=np.array(q['bytes'],np.uint8).reshape(-1,N,4)
        for j in range(5):
            r=b[q['TIPS']+j,:,:3]; e,v=end(feel(r.astype(np.float32)/255)); im=Image.fromarray(np.repeat(r[None],1,0)).resize((N*Z,20),Image.NEAREST); d=ImageDraw.Draw(im); d.line([(e*Z,8),(e*Z,20)],fill=(0,255,255),width=2); d.text((N*Z-170,4),f"{f.split('/')[-1][:14]} {snap} {j} {v:.2f}",fill=(255,255,255)); out.append(im)
O=Image.new('RGB',(N*Z,len(out)*23)); [O.paste(im,(0,i*23)) for i,im in enumerate(out)]; O.save(sys.argv[1]); print(O.size)

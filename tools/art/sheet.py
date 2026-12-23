# packs pictures into one sheet, so that a game draws them all in one go: sheet.py <src folder> <out without ending> <width> <quality> name[:width] name+name[:width] (a+b: cut to the same box, for halves that belong together)
import sys, json, os
from PIL import Image
src,out,W,q=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); P=[]
for a in sys.argv[5:]:
    n,_,w=a.partition(':'); names=n.split('+'); ims=[Image.open(x if '/' in x else f'{src}/{x}.png').convert('RGBA') for x in names]; bx=[i.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox() for i in ims]; b=(min(x[0] for x in bx),min(x[1] for x in bx),max(x[2] for x in bx),max(x[3] for x in bx))
    for x,i in zip(names,ims):
        i=i.crop(b)
        if w: i=i.resize((int(w),round(i.height*int(w)/i.width)),Image.LANCZOS)
        P.append((os.path.basename(x).replace('.png',''),i))
P.sort(key=lambda p:-p[1].height); x=y=h=0; pad=6; at={}
for n,i in P:
    if x+i.width+pad>W: x=0; y+=h+pad; h=0
    at[n]=[x,y,i.width,i.height]; x+=i.width+pad; h=max(h,i.height)
H=(y+h+3)//4*4; S=Image.new('RGBA',(W,H),(0,0,0,0))
for n,i in P: S.paste(i,tuple(at[n][:2]))
S.save(out+'.webp','WEBP',quality=q,alpha_quality=92,method=6); json.dump(at,open(out+'.json','w'),separators=(',',':')); print(os.path.basename(out),S.size,os.path.getsize(out+'.webp')//1024,'KB',at)

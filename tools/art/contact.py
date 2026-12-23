import sys, glob, os, math
from PIL import Image, ImageDraw
d,out,sz,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); names=sys.argv[5:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(d+'/*.png'))
s=Image.new('RGB',(cols*sz,math.ceil(len(names)/cols)*(sz+12)),(58,74,82)); g=ImageDraw.Draw(s)
for i,n in enumerate(names):
    im=Image.open(f'{d}/{n}.png').convert('RGBA'); k=min((sz-8)/im.width,(sz-8)/im.height); im=im.resize((max(1,int(im.width*k)),max(1,int(im.height*k))),Image.LANCZOS); x=(i%cols)*sz; y=(i//cols)*(sz+12); s.paste(im,(x+(sz-im.width)//2,y+(sz-im.height)//2),im); g.text((x+4,y+sz-2),n,fill=(230,240,240))
s.save(out)

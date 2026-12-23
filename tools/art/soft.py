# soft versions for depth, and one soft dot, so that a whole game fits into one picture
from PIL import Image, ImageFilter, ImageEnhance
import math
for i,(n,w,b,d) in enumerate((('patte1',150,3.4,.8),('patte3',150,3.4,.72))):
    im=Image.open(f'k2/{n}.png').convert('RGBA'); im=im.crop(im.getchannel('A').getbbox()); im=im.crop((0,round(im.height*.2),im.width,im.height)); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    p=Image.new('RGBA',(im.width+24,im.height+24)); p.paste(im,(12,12)); r,g,bl,a=p.split(); pm=Image.merge('RGBA',[Image.composite(c,Image.new('L',p.size),a) for c in (r,g,bl)]+[a]).filter(ImageFilter.GaussianBlur(b))
    px=pm.load()
    for y in range(pm.height):
        for x in range(pm.width):
            R,G,B,A=px[x,y]
            if A: px[x,y]=tuple(min(255,int(c*255/A*d)) for c in (R,G,B))+(A,)
    pm.save(f'k2/dhundh{i+1}.png')
s=Image.new('RGBA',(64,64)); q=s.load()
for y in range(64):
    for x in range(64): r=min(1,math.hypot(x-31.5,y-31.5)/31); q[x,y]=(255,255,255,int(255*(1-r)**1.7))
s.save('k2/soft.png')

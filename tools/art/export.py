# trims the renders and saves them as small webp files for the app
import sys, os, json
from PIL import Image
src,dst,q=sys.argv[1],sys.argv[2],int(sys.argv[3]); names=dict(a.split(':') if ':' in a else (a,a) for a in sys.argv[4:]) or {f[:-4]:f[:-4].rstrip('_') for f in os.listdir(src) if f.endswith('.png')}
tot=0
for a,b in names.items():
    im=Image.open(f'{src}/{a}.png').convert('RGBA'); box=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); im=im.crop(box); os.makedirs(dst,exist_ok=True); p=f'{dst}/{b}.webp'; im.save(p,'WEBP',quality=q,alpha_quality=90,method=6); tot+=os.path.getsize(p)
    if len(names)<4: print(b,im.size,box)
print(len(names),'pictures',tot//1024,'KB')

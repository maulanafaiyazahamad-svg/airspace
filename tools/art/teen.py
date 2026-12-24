# The hand that shows how to play against the robot: fist, open hand and V, seen from its back and from its palm, each fading out at the wrist.
# First: SIDES=back,palm PX=900 python hand_render.py fist v open ; then: python teen.py <folder for the pictures>
import sys, json, os, numpy as np
from PIL import Image
OUT=sys.argv[1]; W,H=300,336; Z=.5
for side in ('back','palm'):
    o=Image.new('RGBA',(W*3,H)); at={}
    for i,p in enumerate(('fist','open','v')):
        a=np.asarray(Image.open(f'hand/{side}_{p}.png').convert('RGBA')).astype(np.float32); n=a.shape[0]; y=np.arange(n)/n
        a[...,3]*=np.clip((.695-y)/.10,0,1)[:,None]; im=Image.fromarray(a.astype(np.uint8)); w,h=int(W/Z),int(H/Z); x=(n-w)//2; im=im.crop((x,0,x+w,h)).resize((W,H),Image.LANCZOS); o.paste(im,(W*i,0)); at[p]=[W*i,0,W,H]
    f=f'{OUT}/teen_{side}'; o.save(f+'.webp',quality=86,method=6); json.dump(at,open(f+'.json','w'),separators=(',',':')); print(side,o.size,os.path.getsize(f+'.webp')//1024,'KB')

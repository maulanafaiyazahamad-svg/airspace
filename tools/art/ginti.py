# The hand that shows how many fingers to hold up (Ginti Rail): one to five, seen from its back and from its palm, each fading out at the wrist.
# First: SIDES=back,palm PX=900 python hand_render.py one v three four open ; then: python ginti.py <folder for the pictures>
import sys, json, os, numpy as np
from PIL import Image
OUT=sys.argv[1]; W,H=264,336; Z=.5
for side in ('back','palm'):
    o=Image.new('RGBA',(W*5,H)); at={}
    for i,p in enumerate(('one','v','three','four','open')):
        a=np.asarray(Image.open(f'hand/{side}_{p}.png').convert('RGBA')).astype(np.float32); n=a.shape[0]; y=np.arange(n)/n; al=a[...,3]>40; c=(np.where(al[:int(.62*n)].any(0))[0][[0,-1]].sum())/2
        a[...,3]*=np.clip((.695-y)/.10,0,1)[:,None]; im=Image.fromarray(a.astype(np.uint8)); h=int(H/Z*n/900); w=int(W/Z*n/900); x=int(c-w/2); q=Image.new('RGBA',(w,h)); q.paste(im,(-x,0)); q=q.resize((W,H),Image.LANCZOS); o.paste(q,(W*i,0)); at['g%d'%(i+1)]=[W*i,0,W,H]
    f=f'{OUT}/ginti_{side}'; o.save(f+'.webp',quality=86,method=6); json.dump(at,open(f+'.json','w'),separators=(',',':')); print(side,o.size,os.path.getsize(f+'.webp')//1024,'KB')

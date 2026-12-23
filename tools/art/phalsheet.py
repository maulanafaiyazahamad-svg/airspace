# skins/ + caps/ + a leaf + plain colours -> one sheet for js/engine/solid.js: python phalsheet.py <out without ending> <quality>
import sys, json, os, numpy as np
from PIL import Image
from skins import F
out,q=sys.argv[1],int(sys.argv[2]); N=list(F); S=Image.new('RGB',(2048,1280),(60,60,40)); at={}
cells=[(x,y) for y in (0,256,512) for x in (0,512,1024,1536)]+[(0,768)]
for n,(x,y) in zip(N,cells): S.paste(Image.open(f'skins/{n}.png'),(x,y)); at[n]=[x+8,y+8,496,240]
cc=[(512+256*i,768) for i in range(6)]+[(256*i,1024) for i in range(7)]
for n,(x,y) in zip(N,cc):
    im=Image.open(f'caps/{n}.png').convert('RGB'); a=np.asarray(im).astype(np.float32); k=a.shape[0]; yy,xx=np.mgrid[0:k,0:k]; r=np.hypot(xx-k/2+.5,yy-k/2+.5)/(k/2); rim=a[(r>.975)&(r<.995)].mean(0); a[r>.99]=rim; im=Image.fromarray(a.astype(np.uint8)).resize((244,244),Image.LANCZOS); S.paste(tuple(int(c) for c in rim),(x,y,x+256,y+256)); S.paste(im,(x+6,y+6)); at[n+'_']=[x+6,y+6,244,244]
# the leaf: along x, its middle rib in the centre
W,H=240,104; y,x=np.mgrid[0:H,0:W].astype(np.float32); u=x/W; v=(y+.5)/H*2-1; c=lambda h:np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255; mix=lambda A,B,t:A*(1-t[...,None])+B*t[...,None]
i=mix(np.ones((H,W,3),np.float32)*c(0x2f7d2a),c(0x4f9c38),np.clip(np.abs(v)*.8+.25*np.sin(u*9),0,1)); ph=(u*9-np.abs(v)*1.6)%1; vein=np.exp(-(np.minimum(ph,1-ph)/.075)**2)*(1-np.abs(v))**.5; i=mix(i,c(0x86bd5a),vein*.55); i=mix(i,c(0x1f5a20),np.exp(-((ph-.25)/.12)**2)*.3); i=mix(i,c(0xb4d67e),np.exp(-(v/.055)**2)*.9); S.paste(Image.fromarray((np.clip(i,0,1)*255).astype(np.uint8)),(1800,1032)); at['leaf']=[1800,1032,W,H]
for k,(n,h) in enumerate(dict(stem=0x6b4a26,hara=0x4b8a2c,sukha=0x8d8a45,anarlal=0xb02a30,kala=0x3a2814,halka=0x86a844).items()): S.paste(((h>>16)&255,(h>>8)&255,h&255),(1792+40*k,1152,1792+40*k+40,1192)); at[n]=[1792+40*k+12,1164,16,16]
S.save(out+'.webp','WEBP',quality=q,method=6); json.dump(at,open(out+'.json','w'),separators=(',',':')); print(S.size,os.path.getsize(out+'.webp')//1024,'KB')

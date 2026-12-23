# the rendered glass and juice made ready for the game: python gpost.py (reads and writes g1/)
from PIL import Image
import numpy as np
d='g1/'; W=336
def pad(n): i=Image.open(d+n+'.png').convert('RGBA'); q=Image.new('RGBA',(W,i.height)); q.paste(i,((W-i.width)//2,0)); return q
g=pad('gilas'); r=pad('ras')
def clean(i,least=40):                               # without the two specks
    a=np.asarray(i).copy(); al=a[...,3]>8; keep=al.sum(1)>least; a[~keep]=0; c=al.sum(0)>least; a[:,~c]=0; return a
G=clean(g); K=clean(r); a=K[...,3]>120
for y in range(K.shape[0]):                           # round shading on the juice: darker at the sides, a soft light on the left
    x=np.where(a[y])[0]
    if len(x)<9: continue
    c=(x[0]+x[-1])/2; h=(x[-1]-x[0])/2+.5; u=(np.arange(K.shape[1])-c)/h; s=np.clip(.90-.34*np.abs(u)**2.6+.14*np.exp(-((u+.52)/.20)**2)-.05*u,0,1); K[y,:,:3]=np.clip(255*s,0,255)[:,None]
Image.fromarray(G).save(d+'gilas2.png'); Image.fromarray(K).save(d+'ras2.png'); b=Image.fromarray(G).getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); k=Image.fromarray(K).getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); print('glass box',b,'juice box',k)
# the glass as one picture: its bright reflections, and a light darkening at the edges, so that the juice keeps its colour
P=G.astype(np.float32)/255; al=P[...,3]; lum=(P[...,:3]*al[...,None])@np.array([.3,.6,.1],np.float32); Hh=np.clip((lum-.15)/.62,0,1)**.9; dark=np.clip(al*(1-lum*1.6),0,1); xs=np.arange(G.shape[1]); E=np.zeros_like(al)
for y in range(G.shape[0]):
    x=np.where(al[y]>.03)[0]
    if len(x)<9: continue
    c=(x[0]+x[-1])/2; h=(x[-1]-x[0])/2+.5; E[y]=np.clip((np.abs(xs-c)/h-.72)/.28,0,1)**1.5
D=dark*(.10+.55*E); a=1-(1-Hh)*(1-D); rgb=(Hh/np.maximum(a,1e-3))[...,None]*np.array([1,1,1],np.float32); Image.fromarray(np.dstack([(np.clip(rgb,0,1)*255).astype(np.uint8),(np.clip(a,0,1)*255).astype(np.uint8)])).save(d+'gilas2.png')

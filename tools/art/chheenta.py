# splashes of juice: chheenta1..4 in light grey with their own shading (to be coloured), chamak1..4 only the shine on them
import numpy as np, sys, os
from PIL import Image
N=512; y,x=np.mgrid[0:N,0:N].astype(np.float32); u=(x+.5)/N*2-1; v=(y+.5)/N*2-1; out=sys.argv[1]; os.makedirs(out,exist_ok=True)
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
for k in range(4):
    r=np.random.default_rng(40+k); F=np.zeros((N,N),np.float32)
    def blob(cx,cy,R,w=1.): global F; d2=((u-cx)**2+(v-cy)**2)/(R*R); F+=w*np.exp(-d2*1.6)
    blob(0,0,.30,1.5)
    for i in range(9): a=r.uniform(0,6.28); q=r.uniform(.10,.26); blob(q*np.cos(a),q*np.sin(a),r.uniform(.10,.20),1.1)
    n=r.integers(9,13)
    for i in range(n):                                # arms: thin threads that end in a drop
        a=(i+r.uniform(-.48,.48))*6.283/n; L=.34+.54*r.random()**1.7; w0=r.uniform(.030,.075); bend=r.uniform(-.55,.55)
        for t in np.linspace(.2,1,26): b=a+bend*(t-.2)**2; q=L*t; blob(q*np.cos(b),q*np.sin(b),w0*(1.25-.95*t)+.004,.95)
        b=a+bend*.64; blob(L*np.cos(b),L*np.sin(b),r.uniform(.030,.062),1.5)
        if r.random()<.6: q=min(.93,L+r.uniform(.07,.14)); blob(q*np.cos(b),q*np.sin(b),r.uniform(.014,.030),1.6)
    for i in range(26): a=r.uniform(0,6.28); q=r.uniform(.42,.95); blob(q*np.cos(a),q*np.sin(a),r.uniform(.010,.034)*(1.25-q*.7),1.7)
    al=sm(.50,.62,F); h=np.sqrt(np.clip(np.minimum(F,1.7)-.5,0,None)); gy,gx=np.gradient(h); s=26; nx,ny=-gx*s,-gy*s; nz=1/np.sqrt(1+nx*nx+ny*ny); nx*=nz; ny*=nz
    lit=np.clip(.86+.26*(-.5*nx-.72*ny)+.06*nz,0,1); rim=1-.16*(1-sm(.62,1.0,F)); g=np.clip(lit*rim,0,1)
    hl=np.clip(-.52*nx-.62*ny+.58*nz,0,1)**34*1.1+.35*np.clip(.55*nx+.62*ny+.5*nz,0,1)**22; hl=np.clip(hl,0,1)*al
    a8=lambda q:(np.clip(q,0,1)*255).astype(np.uint8)
    Image.fromarray(np.dstack([a8(g)]*3+[a8(al)])).save(f'{out}/chheenta{k+1}.png'); Image.fromarray(np.dstack([a8(np.ones_like(g))]*3+[a8(hl)])).save(f'{out}/chamak{k+1}.png')
Y,X=np.mgrid[0:96,0:96]; d=np.hypot(X-47.5,Y-47.5)/48; a=np.clip(1-d,0,1)**1.7; Image.fromarray(np.dstack([np.full((96,96),255,np.uint8)]*3+[(a*255).astype(np.uint8)])).save(f'{out}/soft.png')

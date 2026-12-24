# a film of a hand, seen from its back or its palm, that opens, closes slowly, stays a fist that turns a little, and opens again: for things worn on the hand, which must vanish and come back in time.
# python mkfist.py back|palm     (first: SIDES=back PX=600 python hand_render.py fist fo1 fo2 fist_lose relax open)
import json, sys, math, glob, numpy as np
import mkvideo
for f in glob.glob('hand/pts_*.json'): mkvideo.pts.update(json.load(open(f)))
from mkvideo import *
side=sys.argv[1]; bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H)); rng2=np.random.default_rng(6); C={}
def hand(p):
    if p not in C: im=load(f'{side}_{p}'); C[p]=(im,np.array(mkvideo.pts[f'{side}_{p}'])*im.width)
    return C[p]
SEQ=[('open',30),('relax',5),('fo2',4),('fo1',4),('fist',95),('fo1',4),('fo2',4),('relax',5),('open',29)]; fr=[]; n=0
for p,k in SEQ:
    im,P=hand(p); hw,hh=im.size; c=P[[0,5,9,13,17]].mean(0)
    for j in range(k):
        t=n/30; S=600/hw; r=.10*math.sin(t*1.3); yw=.35*math.sin(t*1.1); x=235+10*math.sin(t*1.7); y=360+8*math.cos(t*1.4); F=1500.; co=math.cos(r); si=math.sin(r)
        def put(q): a=(q[0]-c[0])*S; b=(q[1]-c[1])*S; X=a*math.cos(yw); Z=a*math.sin(yw); X,Y=X*co-b*si,X*si+b*co; k=F/(F+Z); return x+X*k,y+Y*k
        A=[];B=[]
        for (u,v),(X,Y) in zip([(0,0),(hw,0),(hw,hh),(0,hh)],[put(q) for q in [(0,0),(hw,0),(hw,hh),(0,hh)]]): A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]]; B+=[u,v]
        i=im.transform((W,H),Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(B,float)),Image.BICUBIC); f=bg.copy(); f.paste(i,(0,0),i); a=np.asarray(f).astype(np.int16)+rng2.integers(-4,5,(H,W,1)); f=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(f)
        for b in range(12): d.rectangle((180+b*10,4,180+b*10+9,13),fill=(255,)*3 if n>>b&1 else (0,)*3)
        fr.append(f); n+=1
write(f'fist_{side}.mjpeg',fr); print(n/30,'s'); fr[80].save(f'fist_{side}.png')

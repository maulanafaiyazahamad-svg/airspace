# film for things worn on the hand: an open hand with its arm moves, turns, leans and comes nearer. The number of every picture is written into its top left corner
# as twelve black or white squares, and worn_<side>.json says where the 21 points really are, so that the slip can be measured. python mkworn.py palm|back
import json, sys, math, numpy as np
from mkvideo import *
import mkvideo
side=sys.argv[1]; bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H)); P=np.array(pts[f'{side}_open'])*600; hand=load(f'{side}_open'); hw,hh=hand.size
def pose(t):
    """seconds -> middle x, y, size, roll, yaw, pitch"""
    s=math.sin; still=lambda a,b:1 if a<=t<b else 0
    if t<3: return 240,330,1.0,0,0,0
    if t<7: u=t-3; return 240+95*s(u*1.9),330+45*s(u*2.6),1.0,0,0,0
    if t<10: u=t-7; return 240,340,1.,.5*s(u*2.1),0,0
    if t<14: u=t-10; return 240,335,1.0,.1*s(u),.85*s(u*1.57),0
    if t<17: u=t-14; return 240,330,1.0,0,0,.6*s(u*2.1)
    u=t-17; return 240+20*s(u*4),330,1.+.35*s(u*1.57),.15*s(u*5),.2*s(u*3),0
def quad_of(t):
    x,y,z,r,yw,pt=pose(t); S=560*z/600; c=P[[0,5,9,13,17]].mean(0); f=1500.
    def put(q):
        a=(q[0]-c[0])*S; b=(q[1]-c[1])*S; X=a*math.cos(yw); Z=a*math.sin(yw); Y=b*math.cos(pt); Z+=b*math.sin(pt); X,Y=X*math.cos(r)-Y*math.sin(r),X*math.sin(r)+Y*math.cos(r); k=f/(f+Z); return x+X*k,y+Y*k
    return put
rng2=np.random.default_rng(1); true=[]; fr=[]; N=int(20.0*30)
def solve(src,dst):
    """perspective map from picture places back to places of the hand"""
    A=[];B=[]
    for (X,Y),(u,v) in zip(dst,src): A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]]; B+=[u,v]
    return np.linalg.solve(np.array(A,float),np.array(B,float))
for n in range(N):
    put=quad_of(n/30); cor=[(0,0),(hw,0),(hw,hh),(0,hh)]; co=solve(cor,[put(c) for c in cor]); im=hand.transform((W,H),Image.PERSPECTIVE,co,Image.BICUBIC); f=bg.copy(); f.paste(im,(0,0),im); d=ImageDraw.Draw(f)
    a=np.asarray(f).astype(np.int16)+rng2.integers(-4,5,(H,W,1)); f=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(f)
    for b in range(12): d.rectangle((180+b*10,4,180+b*10+9,13),fill=(255,)*3 if n>>b&1 else (0,)*3)
    fr.append(f); true.append([[round(v,1) for v in put(p)] for p in P])
write(f'worn_{side}.mjpeg',fr); json.dump(true,open(f'worn_{side}.json','w')); print(len(fr)/30,'s')
fr[330].save('../v2.png')

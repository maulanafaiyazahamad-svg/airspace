# film for counting with the fingers (Ginti Rail): a hand shows one number after the other, 90 pictures (3 s) each, with a fist in between. The number of every picture is written into its
# top edge as in mkpkk.py, so that tools/counts.js knows what is really shown. python mkginti.py palm|back [one,v,three,...] [name]
# Before: SIDES=palm python hand_render.py one three four gun2 gun3 ; the poses fist, v and open too
import json, sys, math, glob, numpy as np
import mkvideo
for f in glob.glob('hand/pts_*.json'): mkvideo.pts.update(json.load(open(f)))
from mkvideo import *
side=sys.argv[1]; shown=(sys.argv[2] if len(sys.argv)>2 else 'one,v,three,four,open,gun2,gun3,open_shut').split(','); name=sys.argv[3] if len(sys.argv)>3 else 'ginti'
bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H)); rng2=np.random.default_rng(5); N={'fist':0,'one':1,'point':1,'thumb':1,'v':2,'v_lazy':2,'gun2':2,'three':3,'gun3':3,'four':4,'open':5,'open_shut':5}
PLACE=[(250,430,1,0,0),(215,440,.95,.12,.25),(275,425,1.05,-.12,-.25),(240,450,.9,0,.4),(260,430,1,-.2,0)]                    # place, size, how the hand is turned
hands={}
def img(p):
    if p not in hands: im=load(f'{side}_{p}'); hands[p]=(im,np.array(mkvideo.pts[f'{side}_{p}'])*im.width)
    return hands[p]
def put_hand(f,p,x,y,z,r,yw):
    im,P=img(p); hw,hh=im.size; S=560*z/hw; c=P[[0,5,9,13,17]].mean(0); F=1500.
    def put(q): a=(q[0]-c[0])*S; b=(q[1]-c[1])*S; X=a*math.cos(yw); Z=a*math.sin(yw); X,Y=X*math.cos(r)-b*math.sin(r),X*math.sin(r)+b*math.cos(r); k=F/(F+Z); return x+X*k,y+Y*k
    A=[];B=[]
    for (u,v),(X,Y) in zip([(0,0),(hw,0),(hw,hh),(0,hh)],[put(q) for q in [(0,0),(hw,0),(hw,hh),(0,hh)]]): A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]]; B+=[u,v]
    t=im.transform((W,H),Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(B,float)),Image.BICUBIC); f.paste(t,(0,0),t)
fr=[]
for i,k in enumerate(shown):
    x,y,z,r,yw=PLACE[i%len(PLACE)]; x1,y1,z1,r1,yw1=PLACE[(i+1)%len(PLACE)]
    for n in range(90):
        g=max(0,(n-80)/10); g=g*g*(3-2*g); a=[q+(w-q)*g for q,w in zip((x,y,z,r,yw),(x1,y1,z1,r1,yw1))]; f=bg.copy(); p='fist' if n<6 or n>=82 else k
        put_hand(f,p,a[0]+4*math.sin(n*.11+i),a[1]+4*math.cos(n*.09),a[2],a[3]+.03*math.sin(n*.08),a[4]+.06*math.sin(n*.07+i)); s=np.asarray(f).astype(np.int16)+rng2.integers(-4,5,(H,W,1)); f=Image.fromarray(s.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(f); M=i*90+n
        for c in range(12): d.rectangle((180+c*10,4,180+c*10+9,13),fill=(255,)*3 if M>>c&1 else (0,)*3)
        fr.append(f)
write(f'{name}_{side}.mjpeg',fr); json.dump([N[k] for k in shown],open(f'{name}_{side}.json','w')); print(len(fr)/30,'s')

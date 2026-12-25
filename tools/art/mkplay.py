# films for playing the app with the real tracker: writes the letter A as the app shows it on a 412x915 screen, holds the hand open, grabs the letter and throws it; and one that draws a heart
import json, sys, math, numpy as np
from mkvideo import *
side=sys.argv[1]; K=915/H; OX=(W*K-412)/2; cam=lambda p:((p[0]+OX)/K,p[1]/K); S=(float(sys.argv[2]) if len(sys.argv)>2 else 560)*H/640
try: bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H)); import mkvideo; mkvideo.bg=bg
except Exception as e: print(e)
def along(path,n):
    L=[0]; 
    for a,b in zip(path,path[1:]): L.append(L[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    for i in range(n):
        u=i/(n-1); u=u*u*(3-2*u); d=u*L[-1]; j=max(1,next((k for k,l in enumerate(L) if l>=d),len(L)-1)); f=(d-L[j-1])/max(1e-6,L[j]-L[j-1]); yield (path[j-1][0]+(path[j][0]-path[j-1][0])*f,path[j-1][1]+(path[j][1]-path[j-1][1])*f)
r=np.random.default_rng(2); shake=lambda p:(p[0]+r.normal(0,.7),p[1]+r.normal(0,.7))
def shot(pose,p,anchor=8): x,y=cam(p); x,y=shake((x,y)); return frame(f'{side}_{pose}',x,y,S,anchor)
A=json.load(open('pathA.json')); fr=[]
for i,s in enumerate(A):
    if i: fr+=[shot('relax',p) for p in along([A[i-1][-1],s[0]],14)]
    fr+=[shot('point',s[0])]*5; fr+=[shot('point',p) for p in along(s,36)]
fr+=[shot('open',(300,620),9) for _ in range(34)]
fr+=[shot(f'pinch{5-min(5,i//2)}',(206,352),8) for i in range(12)]; fr+=[shot('pinch0',(206,352),8)]*8; fr+=[shot('pinch0',p,8) for p in along([(206,352),(350,180)],7)]; fr+=[shot('pinch5',(362,165),8)]*8
write(f'play_A_{side}.mjpeg',fr); print(len(fr)/30,'s')
heart=[(206+118*math.sin(t)**3,400-118*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16) for t in [i/90*2*math.pi for i in range(91)]]
fr=[shot('open',(206,560),9) for _ in range(16)]+[shot('point',heart[0])]*6+[shot('point',p) for p in along(heart,84)]+[shot('point',heart[-1])]*2+[shot('open',(250,560),9) for _ in range(40)]
write(f'play_heart_{side}.mjpeg',fr); print(len(fr)/30,'s')

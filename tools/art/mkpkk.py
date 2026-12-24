# film for Patthar Kaagaz Kainchi: a hand swings three times as a fist and then shows a sign, blurred like in a real camera. Every round takes 120 pictures (4 s).
# The number of every picture is written into its top edge as twelve black or white squares, so that tools/signs.js knows which sign is really shown. python mkpkk.py palm|back
# Before: SIDES=palm python hand_render.py fv1 fv2 fo1 fo2 v_lazy open_shut fist_lose ; the poses fist, v and open too
import json, sys, math, glob, numpy as np
import mkvideo
for f in glob.glob('hand/pts_*.json'): mkvideo.pts.update(json.load(open(f)))
from mkvideo import *
side=sys.argv[1]; bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H)); rng2=np.random.default_rng(5)
#       the sign, how many pictures too early or too late, place, size, how the hand is turned
ROUNDS=[('fist',0,250,410,1,0,0),('open',0,250,410,1,0,0),('v',0,250,410,1,0,0),('v_lazy',2,215,430,.95,.12,.2),('open_shut',3,270,430,1.05,-.15,.3),('fist_lose',0,235,420,1,.2,-.2),('v',5,300,400,.85,-.25,0),('open',6,200,420,.9,.2,-.3),('fist',0,280,440,1.1,.1,.35),('open',-2,240,400,.8,0,.45),('v',-3,250,430,1.1,.3,-.35),('fist',0,220,400,.85,-.2,0),('v_lazy',4,270,410,.8,-.1,-.4),('open_shut',5,230,420,.9,.25,.4)]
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
LEAD,BEAT=10,21
def lift(n):
    u=(n-LEAD)/BEAT
    if u<=0 or u>=3: return 0
    f=u%1; return math.sin(f/.52*math.pi/2) if f<.52 else 1-((f-.52)/.48)**2.4
part,of=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (0,1)      # python mkpkk.py palm 0 2: only the first half, as pkk_palm_0.mjpeg
fr=[]
for i,(sign,late,x,y,z,r,yw) in enumerate(ROUNDS):
    if i*of//len(ROUNDS)!=part: continue
    k='v' if sign.startswith('v') else 'open' if sign.startswith('open') else 'fist'; show=LEAD+3*BEAT-2+late
    for n in range(120):
        a,b=lift(n),lift(n+1); dy=(b-a)*120*z; m=max(1,min(7,int(abs(dy)*.55/4))); s=np.zeros((H,W,3),np.float32)
        p='fist' if n<show or n>112 else sign if k=='fist' or n>=show+4 else {'v':('fv1','fv1','fv2','fv2'),'open':('fo1','fo1','fo2','fo2')}[k][n-show]
        for j in range(m): f=bg.copy(); q=.55*(j+.5)/m; put_hand(f,p,x+3*math.sin(n*.3),y-(a+(b-a)*q)*120*z+3*math.cos(n*.23),z,r+.03*math.sin(n*.2),yw); s+=np.asarray(f).astype(np.float32)
        g=(s/m).astype(np.int16)+rng2.integers(-4,5,(H,W,1)); f=Image.fromarray(g.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(f); N=i*120+n
        for c in range(12): d.rectangle((180+c*10,4,180+c*10+9,13),fill=(255,)*3 if N>>c&1 else (0,)*3)
        fr.append(f)
tag=f'{side}_{part}' if of>1 else side; write(f'pkk_{tag}.mjpeg',fr); print(len(fr)/30,'s')
json.dump([['fist','open','v'].index('v' if r[0].startswith('v') else 'open' if r[0].startswith('open') else 'fist') for r in ROUNDS],open(f'pkk_{side}.json','w'))

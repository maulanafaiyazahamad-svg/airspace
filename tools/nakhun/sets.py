# Paints the looks of the nails: python sets.py [id ...] -> assets/khel/n_<id>.webp. One picture per look: five nails with their colours, then the same five as
# red = metal, green = how much glitter, blue = height. The top row lies at the cuticle, the bottom row at the free end. Order: first finger, middle, ring, little finger, thumb.
import sys, os, math, numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=HERE+'../../assets/khel/'
CW,CH=112,192; Z=4; W=CW*Z; ARC=1.80/0.92                       # one nail; how wide the picture is, in finger radii
class Nail:
    """x: across, -1..1 at the widest place; y: from the cuticle in finger radii; v: the same from 0 to 1"""
    def __init__(s,long,f,seed=0):
        s.L=1.52+long; s.f=f; s.H=int(round(W*s.L/ARC)); X=(np.arange(W)+.5)/W*2-1; s.x,s.y=np.meshgrid(X*ARC/2,(np.arange(s.H)+.5)/s.H*s.L); s.v=s.y/s.L; s.c=np.zeros((s.H,W,3)); s.m=np.zeros((s.H,W,3)); s.r=np.random.default_rng(seed*10+f+1); s.px=ARC/W
    def fill(s,rgb): s.c[:]=np.array(rgb)/255. if max(rgb)>1 else rgb; return s
    def lay(s,a,rgb=None,metal=None,glitter=None,height=None):
        """paints with a mask of 0..1"""
        a=np.clip(a,0,1)[...,None]
        if rgb is not None: s.c=s.c*(1-a)+(np.array(rgb)/255. if np.ndim(rgb)==1 else rgb)*a
        for i,q in enumerate((metal,glitter,height)):
            if q is not None: s.m[...,i]=s.m[...,i]*(1-a[...,0])+(q*a[...,0])
        return s
    def edge(s,d,soft=1.2): return np.clip(.5-d/(soft*s.px*2),0,1)      # a signed distance (inside < 0) as a mask
    def cloud(s,k,octaves=4,seed=0):
        """soft noise, k spots per finger radius"""
        r=np.random.default_rng(1000+seed*7+s.f); o=np.zeros((s.H,W)); t=0
        for i in range(octaves):
            n=max(2,int(k*2**i*s.L)+2); m=max(2,int(k*2**i*ARC)+2); g=Image.fromarray((r.random((n,m))*255).astype(np.uint8)).resize((W,s.H),Image.BICUBIC); w=.55**i; o+=np.asarray(g)/255.*w; t+=w
        o/=t; return (o-o.min())/(o.max()-o.min())
def stone(n,x,y,r,rgb=(235,240,255),rim=(236,190,96)):
    """a small set stone: a ring of metal around a cut glass"""
    d=np.hypot(n.x-x,n.y-y); a=np.arctan2(n.y-y,n.x-x); n.lay(n.edge(d-r*1.22),rim,1,0,.62); f=np.floor((a+math.pi)/(math.pi/4)); tone=.62+.38*np.array([1,.35,.8,.25,.9,.45,.7,.3,1])[np.clip(f,0,8).astype(int)]; in_=d<r*.5; tone=np.where(in_,1.06,tone); n.lay(n.edge(d-r),np.clip(np.array(rgb)/255.*tone[...,None],0,1),0,.0,np.clip(1.05-.35*(d/r)**2,0,1)*(.86+.14*tone)); return n
def small(a): return np.stack([np.asarray(Image.fromarray(a[...,i].astype(np.float32)).resize((CW,CH),Image.LANCZOS)) for i in range(3)],-1)

LOOKS={}
def look(id,long):
    def deco(fn): LOOKS[id]=(fn,long); return fn
    return deco
@look('1',.95)
def laal(n):                                                       # deep red, one nail with gold and stones
    n.fill((190,6,30)); n.lay(1-n.v,(206,12,36))
    if n.f==2:
        n.lay(np.clip(1.25-n.v*2.1,0,1)*.9,(244,186,84),.35,.0); n.m[...,1]=np.clip(1.15-n.v*1.5,0,1)*.9
        for k in range(5): stone(n,(k-2)*.30,.36+.10*(k-2)**2*.55,.105 if k!=2 else .15)
    return n
def mixc(a,b,t): t=np.clip(t,0,1)[...,None]; return (np.array(a)/255.)*(1-t)+(np.array(b)/255.)*t
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
@look('2',.95)
def french(n):                                                     # milky rose with a white tip; stones on one nail
    n.c=mixc((244,196,186),(250,214,204),n.v); d=n.v-(.66-.16*(1-(n.x/.9)**2)+.0); n.lay(n.edge(-d*n.L,1.6),(252,251,248),height=.18); n.lay(np.exp(-(d*n.L/.03)**2)*(n.f!=2),(236,190,110),1,0,.4)
    if n.f==2:
        for k in range(9): x=-.72+k*.18; stone(n,x,(.66-.16*(1-(x/.9)**2))*n.L,.075)
        stone(n,0,.30,.13)
    return n
@look('3',1.15)
def sheesha(n):                                                    # mirror
    t=n.y*.55+n.x*.35+n.f*.35; c=np.stack([.80+.13*np.sin(t*2.4+a) for a in (0,2.1,4.2)],-1); n.c=np.clip(.35*c+.65*.88,0,1); n.m[...,0]=1; return n
@look('4',.95)
def sona(n):                                                       # gold glitter that gets thicker towards the tip
    n.c=mixc((236,176,150),(246,196,166),n.v); g=np.clip((n.v-.16)*1.35,0,1) if n.f!=1 else np.ones_like(n.v); n.lay(ss(.1,.95,g),(240,176,70),.25); n.m[...,1]=np.clip(g*1.08,0,1)
    if n.f==1: stone(n,0,.42,.17)
    return n
@look('5',1.05)
def makhmal(n):                                                    # velvet with a wandering light
    a,b=[((4,40,34),(20,170,120)),((6,24,70),(40,110,240)),((46,8,64),(180,60,230)),((70,6,30),(235,40,90)),((4,44,58),(20,180,210))][n.f]; q=n.cloud(7,3); n.c=mixc(a,b,.55+.45*q); n.m[...,1]=.34+.25*q; return n
def daisy(n,x,y,r,petal=(255,255,255),eye=(255,190,40),k=6,a0=0):
    a=np.arctan2(n.y-y,n.x-x)+a0; d=np.hypot(n.x-x,n.y-y); w=(a*k/(2*math.pi))%1-.5; q=np.hypot((d-r*.62)/(r*.42),w*d*2*math.pi/k/(r*.27)); n.lay(np.clip((1.05-q)*9,0,1),mixc((214,206,232),petal,np.clip((1.0-q)*3.2+.35,0,1)*1.),height=np.clip(1.2-q,0,.6)); n.lay(n.edge(d-r*.27),eye,height=.85); n.lay(n.edge(d-r*.13),(236,140,20)); return n
def leaf(n,x,y,r,a,c=(70,150,84)):
    u=(n.x-x)*math.cos(a)+(n.y-y)*math.sin(a); v=-(n.x-x)*math.sin(a)+(n.y-y)*math.cos(a); w=r*.30*np.clip(1-(u/r)**2,0,1); n.lay(n.edge(np.where(np.abs(u)<r,np.abs(v)-w,9)),c,height=.3); return n
@look('6',.5)
def phool(n):                                                      # little flowers on soft colours
    n.fill([(196,170,240),(168,226,214),(255,190,206),(255,226,160),(170,208,250)][n.f]); r=n.r; L=n.L
    for x,y,s,a in [[(-.28,L*.30,.36,.2),(.38,L*.62,.31,.6),(-.42,L*.78,.20,.1)],[(.12,L*.47,.46,.3),(-.52,L*.80,.20,.5),(.52,L*.17,.19,0)],[(.32,L*.28,.33,.1),(-.30,L*.56,.37,.4),(.34,L*.84,.22,.2)],[(0,L*.42,.42,.2),(.44,L*.78,.20,.3)],[(-.34,L*.34,.35,.5),(.30,L*.62,.40,.1),(-.46,L*.82,.19,.2)]][n.f]:
        for b in (.7,2.6,4.5): leaf(n,x+math.cos(b+a)*s*1.02,y+math.sin(b+a)*s*1.02,s*.40,b+a)
        daisy(n,x,y,s,a0=a)
    return n
@look('7',.45)
def phal(n):                                                       # five kinds of fruit
    L=n.L; x,y=n.x,n.y
    if n.f==0:                                                     # strawberry
        n.c=mixc((236,38,48),(196,14,34),n.v)
        for j in range(8):
            for i in range(-3,4):
                a,b=i*.36+(j%2)*.18,.34+j*.26; d=np.hypot((x-a)/.055,(y-b)/.085); n.lay(np.exp(-(d/1.9)**4)*.45,(150,6,22)); n.lay(np.clip((1-d)*3,0,1),(255,214,110),height=.35)
        q=np.abs(((x+3)*2.6)%1-.5)*2; n.lay(n.edge(y-(.10+.26*q)),(74,164,62),height=.3)
    elif n.f==1:                                                   # water melon
        n.c=mixc((255,84,92),(236,40,62),n.v); d=n.v; n.lay(ss(.70,.74,d),(240,250,214)); n.lay(ss(.76,.80,d),(66,168,74)); s=np.abs(((x+3)*3.2+.12*np.sin(y*9))%1-.5); n.lay(ss(.76,.80,d)*n.edge(.26-s),(26,112,48))
        for a,b in [(-.42,.42),(.02,.30),(.46,.44),(-.20,.72),(.26,.74),(.0,1.06),(-.50,.94),(.52,.98)]: dd=np.hypot((x-a)/.062,(y-b)/.105); n.lay(np.clip((1-dd)*3.5,0,1),(34,18,16),height=.5)
    elif n.f==2 or n.f==3:                                         # slices of kiwi, orange
        kiwi=n.f==2; cy=L*.50; a=np.arctan2(y-cy,x); d=np.hypot(x,(y-cy)*.80)/.86; r=n.cloud(9,3)
        if kiwi:
            n.fill((128,176,40)); n.lay(1-ss(.0,1.05,d),(176,214,70)); n.lay(ss(.94,1.0,d),(124,86,44)); rays=.5+.5*np.cos(a*22); n.lay(rays*ss(.18,.34,d)*(1-ss(.70,.95,d))*.45,(214,236,130)); n.lay(n.edge((d-.25)*.86),(246,248,206))
            for k in range(20): t=k/20*2*math.pi; rr=.41+.05*(k%2); dd=np.hypot((x-math.cos(t)*rr*.86)/.034,(y-cy-math.sin(t)*rr*.86/.80)/.052); n.lay(np.clip((1.15-dd)*3,0,1),(26,20,14),height=.5)
        else:
            n.fill((255,150,30)); n.lay(1-ss(.93,.97,d),(255,232,190)); seg=np.abs(((a/(2*math.pi)*9)%1)-.5)*2; w=(1-seg)*d*2.2; n.lay(ss(.05,.12,w)*ss(.10,.17,d)*(1-ss(.84,.89,d)),mixc((255,160,36),(255,132,10),.5+.6*(r-.5)+.4*d),height=.2)
    else:                                                          # lemon
        cy=L*.5; a=np.arctan2(y-cy,x); d=np.hypot(x,(y-cy)*.80)/.86; n.fill((255,214,20)); n.lay(1-ss(.93,.97,d),(255,250,214)); seg=np.abs(((a/(2*math.pi)*8)%1)-.5)*2; w=(1-seg)*d*2.2; n.lay(ss(.05,.12,w)*ss(.10,.17,d)*(1-ss(.84,.89,d)),mixc((255,236,96),(250,214,30),n.cloud(9,3)),height=.2)
    return n
@look('8',1.05)
def raat(n):                                                       # the night sky
    q=n.cloud(2.2,5); p=n.cloud(3,4,5); n.c=mixc((10,10,44),(52,30,120),ss(.35,.75,q)); n.lay(ss(.55,.95,p)*.85,(210,64,170)); n.lay(ss(.62,1,1-p)*.7,(20,130,190)); n.m[...,1]=.05+.20*ss(.5,.9,q)
    for k in range(46): a,b=n.r.uniform(-.95,.95),n.r.uniform(.05,n.L); s=n.r.choice([.012,.018,.03],p=[.55,.33,.12]); d=np.hypot(n.x-a,n.y-b); n.lay(np.clip(np.exp(-(d/s)**2)*1.2+.35*np.exp(-(d/s/3)**2)*(s>.02),0,1),(255,250,235))
    if n.f==2: d=np.maximum(np.hypot(n.x,n.y-n.L*.42)-.40,.355-np.hypot(n.x-.19,n.y-n.L*.42+.07)); n.lay(np.exp(-(np.clip(d,0,9)/.10)**2)*.35,(255,224,150)); n.lay(n.edge(d),(255,226,150),.55,.0,.6)
    if n.f==0 or n.f==4:
        a=np.arctan2(n.x,-(n.y-n.L*.45)); r=np.hypot(n.x,n.y-n.L*.45); w=math.pi/5; b=np.abs((a+20*math.pi+w)%(2*w)-w); out,inn=.36,.17       # a star: every tip is folded onto the same line
        ex,ey=inn*math.cos(w)-out,inn*math.sin(w); l=math.hypot(ex,ey); d=((r*np.cos(b)-out)*ey-r*np.sin(b)*ex)/l; n.lay(np.exp(-(np.clip(d,0,9)/.10)**2)*.3,(255,224,150)); n.lay(n.edge(d-.015),(255,226,150),.55,0,.6)
    return n
@look('9',1.0)
def neon(n): n.fill([(255,40,140),(60,220,255),(170,80,255),(80,255,150),(255,150,30)][n.f]); return n       # the line itself is drawn by the shader in this colour
@look('10',2.1)
def panja(n):                                                      # a claw of horn
    q=n.cloud(3,4); s=.5+.5*np.sin(n.x*26+6*n.cloud(2,3,3)); n.c=mixc((226,196,150),(70,46,32),ss(.02,.50,n.v+.10*(q-.5))); n.lay(ss(.45,.98,n.v),(24,16,14)); n.lay(s*.30*(1-n.v),(120,84,54)); n.m[...,2]=.22*s; return n
@look('grid',.95)
def grid(n):                                                       # for tests: lines at every tenth
    n.fill((240,240,240)); n.lay((np.abs((n.v*10)%1-.5)>.44)*1.,(20,40,200)); n.lay((np.abs(n.x)<.02)*1.,(220,0,0)); n.lay((np.abs(np.abs(n.x)-.45)<.012)*1.,(0,140,0)); return n
def make(id):
    fn,long=LOOKS[id]; o=np.zeros((CH,CW*10,3))
    for f in range(5): n=fn(Nail(long,f,sum(map(ord,id)))); o[:,f*CW:(f+1)*CW]=small(n.c); o[:,(f+5)*CW:(f+6)*CW]=small(n.m)
    im=Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)); p=OUT+f'n_{id}.webp'; im.save(p,quality=92,method=6); print(p,im.size,os.path.getsize(p)//1024,'KB')
if __name__=='__main__':
    for id in sys.argv[1:] or [k for k in LOOKS if k!='grid']: make(id)

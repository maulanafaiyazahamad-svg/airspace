# A henna cone made of numbers: lines with a width, drawn one after the other onto the picture of an open hand.
# Everything is in units of the hand picture times 1000 (the hand is about 700 high). Fingers up, thumb on the right (palm side).
import json, math, os, tempfile, numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=os.path.join(tempfile.gettempdir(),'mehndi')+'/'; os.makedirs(OUT,exist_ok=True)      # pictures to look at go to OUT
from PIL import Image
from scipy import ndimage as nd
K=1000; pi=math.pi
P=np.array(json.load(open(HERE+'points.json')))*K
TALL=1100                                               # the picture goes on below the hand: the forearm
_a=np.asarray(Image.open(HERE+'hand_palm.webp').convert('RGBA').resize((K,K),Image.LANCZOS))[...,3]/255.
IN=np.zeros((TALL,K),bool); IN[:K]=_a>.5
def armline(y):
    """middle and half width of the forearm at height y"""
    return 490-(y-640)*.012,88+np.maximum(0,y-660)*.075
for y in range(640,TALL): m,w=armline(y); IN[y]=False; IN[y,int(m-w):int(m+w)]=True
EDGE=nd.distance_transform_edt(np.pad(IN,((0,60),(0,0)),mode='edge'))[:TALL]-nd.distance_transform_edt(~IN)             # how far inside the hand a place is
def inside(x,y): return float(nd.map_coordinates(EDGE,[[y],[x]],order=1,mode='nearest')[0])
def catmull(p,n=14,closed=False):
    p=np.asarray(p,float); m=len(p); out=[]; g=(lambda i:p[i%m]) if closed else (lambda i:p[min(m-1,max(0,i))])
    for i in range(m if closed else m-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n): t=k/n; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    out.append(p[0] if closed else p[-1]); return np.array(out)
def even(p,step=2.2):
    p=np.asarray(p,float); d=np.hypot(*np.diff(p,axis=0).T); s=np.concatenate([[0],np.cumsum(d)]); n=max(2,int(s[-1]/step)+1); q=np.linspace(0,s[-1],n); return np.c_[np.interp(q,s,p[:,0]),np.interp(q,s,p[:,1])]
def length(p): return float(np.hypot(*np.diff(np.asarray(p),axis=0).T).sum())
def normals(p): t=np.gradient(np.asarray(p,float),axis=0); t/=np.maximum(1e-6,np.hypot(*t.T))[:,None]; return np.c_[t[:,1],-t[:,0]],t       # to the left of the way (up when going right... y points down)
def rot(p,a,c=(0,0)): p=np.asarray(p,float)-c; k,s=math.cos(a),math.sin(a); return np.c_[p[...,0]*k-p[...,1]*s,p[...,0]*s+p[...,1]*k]+c
class Hand:
    """strokes in drawing order; `lane` says which strokes are drawn at the same time"""
    def __init__(s): s.S=[]; s.lane=0
    def on(s,lane): s.lane=lane; return s
    def line(s,p,w=3.4,taper=(1.,1.),clip=True,edge=4):
        """w = width; taper = part of the width at both ends"""
        p=even(p); n=len(p); u=np.linspace(0,1,n); k=np.minimum(1,np.minimum(taper[0]+(1-taper[0])*u/.22,taper[1]+(1-taper[1])*(1-u)/.22)); s.S.append((s.lane,p,np.asarray(w)*k*np.ones(n),edge if clip else None)); return s
    def dot(s,x,y,r=4.): s.S.append((s.lane,np.array([[x,y],[x+.01,y]]),np.array([2*r,2*r]),4)); return s
    def dots(s,p,step,r=3.,r1=None):
        q=even(p,step); 
        for i,(x,y) in enumerate(q): s.dot(x,y,r if r1 is None else r+(r1-r)*i/max(1,len(q)-1))
        return s
    def fill(s,poly,w=6):
        """fills a closed shape with lines, from the rim inwards"""
        from shapely.geometry import Polygon
        g=Polygon(poly).buffer(-w*.5); todo=[g]
        while todo:
            g=todo.pop(0)
            for q in (g.geoms if hasattr(g,'geoms') else [g]):
                if q.is_empty: continue
                r=np.array(q.exterior.coords); s.line(r,w+1.2); 
                for h in q.interiors: s.line(np.array(h.coords),w+1.2)
                m=q.buffer(-w*.8)
                if not m.is_empty: todo.append(m)
                else: c=q.centroid; s.dot(c.x,c.y,w*.5)
        return s
# ---------- the picture ----------
X0,Y0,X1,Y1=200,0,800,1060                              # the part that goes into the app
def render(h,start=(490,690),scale=1.4,front=520.,run=900.):
    """coverage, and the moment (0..1) at which every place is drawn: the design grows from `start` outwards. front = how fast it spreads, run = how fast a line is drawn"""
    W,Hh=int((X1-X0)*scale),int((Y1-Y0)*scale); cov=np.zeros((Hh,W),np.float32); when=np.full((Hh,W),99.,np.float32); s0=np.array(start,float)
    edge=nd.zoom(EDGE[Y0:Y1,X0:X1],scale,order=1)[:Hh,:W]
    for l,p,w,e in h.S:
        d=np.hypot(*(p-s0).T); w=np.broadcast_to(w,(len(p),))
        if len(p)>8 and np.hypot(*(p[0]-p[-1]))<6: k=int(np.argmin(d)); p=np.concatenate([p[k:-1],p[:k+1]]); w=np.concatenate([w[k:-1],w[:k+1]])            # a ring begins at its nearest place
        elif d[-1]<d[0]: p=p[::-1]; w=w[::-1]
        d0=float(np.hypot(*(p[0]-s0))); L=max(2.,length(p)); a=d0/front; q=(p-[X0,Y0])*scale; r=w*scale/2; n=len(q)
        for i in range(n-1):
            (ax,ay),(bx,by)=q[i],q[i+1]; R=max(r[i],r[i+1])+1; x0,x1=int(max(0,min(ax,bx)-R)),int(min(W,max(ax,bx)+R+2)); y0,y1=int(max(0,min(ay,by)-R)),int(min(Hh,max(ay,by)+R+2))
            if x1<=x0 or y1<=y0: continue
            Y,X=np.mgrid[y0:y1,x0:x1]; X=X+.5; Y=Y+.5; dx,dy=bx-ax,by-ay; k=np.clip(((X-ax)*dx+(Y-ay)*dy)/max(1e-6,dx*dx+dy*dy),0,1); D=np.hypot(X-ax-dx*k,Y-ay-dy*k); c=np.clip(r[i]+(r[i+1]-r[i])*k-D+.5,0,1)
            if e is not None: c=c*np.clip((edge[y0:y1,x0:x1]-e)*scale/2+.5,0,1)
            t=a+min(1.2,L*(i+.5)/(n-1)/run); z=cov[y0:y1,x0:x1]; o=when[y0:y1,x0:x1]; m=c>.3; o[m]=np.minimum(o[m],t); np.maximum(z,c,out=z)
    i=nd.distance_transform_edt(when>98,return_distances=False,return_indices=True); when=when[tuple(i)]; return cov,when/when.max()
_arm=None
def hand_picture(side):
    """the hand with a forearm, on grey"""
    base=Image.open(HERE+f'hand_{side}.webp').convert('RGBA').resize((K,K),Image.LANCZOS); a=np.asarray(base).astype(np.float32)/255; out=np.ones((TALL,K,3),np.float32)*[.59,.63,.66]; y0=655; row=a[y0-6:y0].mean(0); xs=np.where(row[:,3]>.6)[0]; l,r=xs[0]+2,xs[-1]-2
    out[:K]=a[...,:3]*a[...,3:]+out[:K]*(1-a[...,3:])
    for y in range(y0,TALL):
        m,w=armline(y); m=K-m if side=='back' else m; x=np.arange(K); s=(x-m)/w; src=np.clip(((s+1)/2*(r-l)+l),l,r); k=np.clip((1-np.abs(s))*w+.5,0,1)[:,None]; c=np.stack([np.interp(src,x,row[:,j]/np.maximum(.01,row[:,3])) for j in range(3)],1); out[y]=c*k+np.array([.59,.63,.66])*(1-k)
    return out
def show(cov,when,side='palm',t=1.,paste=False,size=700):
    """how it looks on the hand"""
    a=hand_picture(side); c=np.zeros((TALL,K),np.float32); z=(np.asarray(Image.fromarray((cov*(when<=t)*255).astype(np.uint8)).resize((X1-X0,Y1-Y0),Image.LANCZOS))/255.); c[Y0:Y1,X0:X1]=z
    if side=='back': c=c[:,::-1]
    if paste:
        g=nd.gaussian_filter(c,1.2); gy,gx=np.gradient(g); n=np.dstack([-gx*2.2,-gy*2.2,np.ones_like(g)]); n/=np.linalg.norm(n,axis=2,keepdims=True); l=np.array([-.45,-.6,.66]); sp=np.clip((n*l).sum(2),0,1); col=np.array([.17,.12,.06])*(.45+.8*sp[...,None])+.42*np.clip((sp-.93)/.07,0,1)[...,None]**2; a=a*(1-c[...,None])+col*c[...,None]
    else: a=a*(1-c[...,None]*(1-np.array([.47,.17,.10])))
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).crop((X0-20,0,X1+20,Y1)).resize((int(size*(X1-X0+40)/(Y1-Y0)),size),Image.LANCZOS)

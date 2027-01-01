# the pictures for training: what the network gets to see, and what it should say. The same sums as in js/engine (canonical frame), see frame()
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
import json,glob,numpy as np,cv2
from scipy import ndimage as N
cv2.setNumThreads(1)
W,H,UW=96,128,2.5                     # points of the network, how many palm lengths they are wide
TOP=2.32                              # so far above the wrist the picture ends, in palm lengths
BONES=((5,6),(6,7),(7,8),(9,10),(10,11),(11,12),(13,14),(14,15),(15,16),(17,18),(18,19),(19,20),(1,2),(2,3),(3,4))
def frame(P):
    """P: 21 points. Gives the 2x3 matrix that takes a point of the network's picture (x, y in its points) to the place in the photograph"""
    d=P[9]-P[0]; l=np.hypot(*d); k=max(l,1.25*np.hypot(*(P[5]-P[17])),1e-3); u=d/max(l,1e-6); r=np.array([-u[1],u[0]]); Q=(P-P[0]); x=Q.dot(r)/k; y=Q.dot(u)/k
    z=max(1,(np.abs(x).max()+.14)/(UW/2),(y.max()+.16)/TOP,(-y.min()+.1)/(UW*H/W-TOP)); k*=z; s=UW*k/W          # a hand that doesn't fit is looked at from farther away
    return np.array([[r[0]*s,-u[0]*s,P[0][0]-r[0]*s*W/2+u[0]*TOP*k],[r[1]*s,-u[1]*s,P[0][1]-r[1]*s*W/2+u[1]*TOP*k]],np.float64),k
def clean(z,P):
    """only the piece with the hand, without small holes. z: 256x256 logits, P in it"""
    on=z>0; o=N.binary_opening(on,iterations=1); lab,n=N.label(o); 
    if n==0: return None
    x=np.clip(P.astype(int),0,z.shape[0]-1); ids=lab[x[:,1],x[:,0]]; ids=ids[ids>0]
    if len(ids)<6: return None
    c=np.bincount(ids); keep=np.isin(lab,[i for i in range(1,n+1) if i<len(c) and c[i]>=2]); keep=N.binary_dilation(keep,iterations=2)&on; hl,hn=N.label(~keep); size=np.bincount(hl.ravel(),minlength=hn+1); small=np.isin(hl,[i for i in range(1,hn+1) if size[i]<14]); return keep|small
def load(D,keep=lambda k,v:True,limit=None):
    J={}
    for f in glob.glob(D+'/labels_*.json'): J.update({k:v for k,v in json.load(open(f)).items() if v})
    # what the small tracker says about the same hands: the natural errors of its points
    lite={}
    for f in glob.glob(S+'oi/seen_lite*.json'): lite.update(json.load(open(f)))
    out=[]; names=sorted(J); why=dict(q=0,piece=0,points=0,shape=0)
    for k in names:
        v=J[k]
        if not keep(k,v): continue
        if v['q']<.86: why['q']+=1; continue
        z=cv2.imread(D+'/'+k+'.png',0).astype(np.float32); z=(z-128)/12; P=np.array(v['p'],np.float32); m=clean(z,P*256)
        if m is None: why['piece']+=1; continue
        b=v['box']; w,h=v['size']; x0,y0,x1,y1=[(0-b[0])/b[2],(0-b[1])/b[2],(w-b[0])/b[2],(h-b[1])/b[2]]; inside=(P[:,0]>x0+.004)&(P[:,0]<x1-.004)&(P[:,1]>y0+.004)&(P[:,1]<y1-.004); q=np.clip((P*256).astype(int),0,255); on=N.binary_dilation(m,iterations=2)[q[:,1],q[:,0]]
        if inside.sum()<13 or on[inside].mean()<.88: why['points']+=1; continue
        # does it look like a hand at all? next to thick lines along the bones
        S_=silhouette(P*256,v['len']/b[2]*256); yy=(np.arange(256)+.5)/256; vis=np.ones((256,256),bool); vis[:,yy<x0]=0; vis[:,yy>x1]=0; vis[yy<y0]=0; vis[yy>y1]=0; d=(P[0]-P[9]); up=((np.stack(np.meshgrid(yy,yy),-1)-P[0]).dot(d)<0)&vis; A=m&up; B=S_&up; iou=(A&B).sum()/max(1,(A|B).sum())
        if iou<.62: why['shape']+=1; continue
        im=cv2.imread(D+'/'+k+'.jpg')[:,:,::-1]; zz=np.where(m,np.maximum(z,.3),np.minimum(z,-.3)); out.append(dict(name=k,im=im,z=zz.astype(np.float32),P=P*512,win=(x0*512,y0*512,x1*512,y1*512),iou=iou,q=v['q'],side=v.get('side')))
        L=np.array(v['lite'],np.float32) if v.get('lite') else (np.array(lite[k]['p'],np.float32)[:,:2]-np.array(b[:2],np.float32))/b[2] if k in lite else None
        if L is not None:
            e=np.sqrt(((L-P)**2).sum(1).mean())/(v['len']/b[2]); out[-1]['off']=float(e)
            if e<.16: out[-1]['lite']=L*512
        if limit and len(out)>=limit: break
    print(D.split('/')[-1],len(names),'labels,',len(out),'good; left out:',why,flush=True); return out
FAT=((.101,.088,.079,.073),(.098,.09,.082,.077),(.092,.082,.074,.071),(.088,.073,.067,.062),(.131,.108,.087,.077)); FING=((5,6,7,8),(9,10,11,12),(13,14,15,16),(17,18,19,20),(1,2,3,4))
def silhouette(P,ln,n=256):
    m=np.zeros((n,n),np.uint8); t=lambda a,b,r: cv2.line(m,tuple(int(round(v)) for v in a),tuple(int(round(v)) for v in b),255,max(1,int(round(2*r*ln))))
    for f,R in zip(FING,FAT):
        for i in range(3): t(P[f[i]],P[f[i+1]],(R[i]+R[i+1])/2)
    for a in (5,9,13,17): t(P[0]*.85+P[a]*.15,P[a],.13)
    t(P[0]*.7+P[1]*.3,P[1],.14); t(P[1],P[5]*.6+P[1]*.4,.13); cv2.fillPoly(m,[np.array([P[i] for i in (0,1,5,9,13,17)]).round().astype(np.int32)],255); return m>0

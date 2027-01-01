# SAM 2 (Apache 2.0, as ONNX from the releases of X-AnyLabeling) as a teacher: the true edge of a hand, asked with the 21 points of the tracker
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
import numpy as np, onnxruntime as ort
from PIL import Image
D=S+'sam2/'; URL='https://github.com/CVHub520/X-AnyLabeling/releases/download/v2.4.0/'
def there(n):
    if not os.path.exists(D+n): os.makedirs(D,exist_ok=True); os.system('curl -sL -o %s %s'%(D+n,URL+n))
    return D+n
BONES=((0,1),(1,2),(2,3),(3,4),(0,5),(5,6),(6,7),(7,8),(9,10),(10,11),(11,12),(13,14),(14,15),(15,16),(0,17),(17,18),(18,19),(19,20),(5,9),(9,13),(13,17))
MIDS=((0,9),(0,5),(0,17),(5,6),(7,8),(9,10),(11,12),(13,14),(15,16),(17,18),(19,20),(3,4),(1,2))
def far(P,X):
    """how far the places X lie from the bones of the hand"""
    d=np.full(len(X),1e9)
    for a,b in BONES:
        A,B=P[a],P[b]; v=B-A; t=np.clip(((X-A)@v)/max(1e-6,v.dot(v)),0,1); d=np.minimum(d,np.hypot(*(X-A-t[:,None]*v).T))
    return d
def outside(P,size,n=8,seed=0):
    """places that are surely room: well away from the bones, spread out, some of them between the fingers"""
    w,h=size; ln=max(np.hypot(*(P[9]-P[0])),np.hypot(*(P[5]-P[17]))*1.3); lo,hi=P.min(0)-ln*.3,P.max(0)+ln*.3; r=np.random.RandomState(seed); X=r.rand(4000,2)*(hi-lo)+lo; v=P[0]-P[9]; v=v/max(1,np.hypot(*v))
    X=X[(X[:,0]>2)&(X[:,0]<w-2)&(X[:,1]>2)&(X[:,1]<h-2)&((X-P[0]).dot(v)<0)]            # not beside the arm
    if len(X)==0: return np.zeros((0,2),np.float32)
    d=far(P,X); X=X[(d>ln*.27)&(d<ln*.6)]; out=[]
    while len(X) and len(out)<n:
        if not out: out.append(X[0]); continue
        e=np.min([np.hypot(*(X-o).T) for o in out],0); i=int(np.argmax(e)); 
        if e[i]<ln*.2: break
        out.append(X[i])
    return np.array(out,np.float32).reshape(-1,2)
class Sam:
    def __init__(s,size='tiny',threads=1):
        o=ort.SessionOptions(); o.intra_op_num_threads=threads; o.log_severity_level=3
        s.e=ort.InferenceSession(there('sam2_hiera_%s.encoder.onnx'%size),o,providers=['CPUExecutionProvider']); s.d=ort.InferenceSession(there('sam2_hiera_%s.decoder.onnx'%size),o,providers=['CPUExecutionProvider'])
    def box(s,P,pad=.3):
        lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; r=max((hi-lo).max()/2*(1+pad*1.2),20); return [c[0]-r,c[1]-r,2*r]
    def crop(s,im,b,n=1024):
        x,y,w=b; return im.transform((n,n),Image.AFFINE,(w/n,0,x,0,w/n,y),Image.BICUBIC,fillcolor=(124,116,104))
    def look(s,im,b):
        x=np.asarray(s.crop(im,b),np.float32)/255; x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]; return s.e.run(None,{'image':x})
    def ask(s,seen,b,pts,lab,box=None,twice=False):
        k=1024/b[2]; q=lambda p:(np.asarray(p,np.float32).reshape(-1,2)-np.array(b[:2],np.float32))*k; c=q(pts); l=list(lab)
        if box is not None: c=np.concatenate([c,q(box)]); l+=[2,3]
        h0,h1,e=seen; f={'image_embed':e,'high_res_feats_0':h0,'high_res_feats_1':h1,'point_coords':c[None].astype(np.float32),'point_labels':np.array([l],np.float32),'mask_input':np.zeros((1,1,256,256),np.float32),'has_mask_input':np.zeros(1,np.float32)}
        m,iou=s.d.run(None,f); i=int(np.argmax(iou[0]))
        if twice: f['mask_input']=np.clip(m[0,i:i+1][None],-32,32).astype(np.float32); f['has_mask_input']=np.ones(1,np.float32); m,iou=s.d.run(None,f); i=int(np.argmax(iou[0]))
        return m[0,i],float(iou[0,i])

# the teacher's masks for all hands that the tracker found. label.py <seen.json ...> <outdir> <part> <parts>
import json,time
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
from sam2 import *
files,out,part,parts=sys.argv[1:-3],sys.argv[-3],int(sys.argv[-2]),int(sys.argv[-1]); os.makedirs(out,exist_ok=True); L={}
for f in files: L.update(json.load(open(f)))
names=sorted(L); np.random.RandomState(1).shuffle(names); m=Sam('tiny',1); t0=time.time(); done=0; J={}; jf=out+'/labels_%d.json'%part
if os.path.exists(jf): J=json.load(open(jf))
for i,k in enumerate(names):
    if i%parts!=part or k in J: continue
    v=L[k]; f=v['file'] if os.path.isabs(v['file']) else S+'img/'+v['file']; im=Image.open(f).convert('RGB'); P=np.asarray(v['p'],np.float32)[:,:2]; w,h=im.size
    ln=max(np.hypot(*(P[9]-P[0])),np.hypot(*(P[5]-P[17]))*1.3)
    if ln<45: J[k]=None; continue
    lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; r=max((hi-lo).max()/2*1.7,ln*1.25); b=[float(c[0]-r),float(c[1]-r),float(2*r)]; ok=lambda p:1<p[0]<w-1 and 1<p[1]<h-1
    M=[(P[a]+P[d])/2 for a,d in MIDS if ok(P[a]) and ok(P[d])]; O=outside(P,(w,h),9)
    if len(M)<5: J[k]=None; continue
    z,q=m.ask(m.look(im,b),b,M+list(O),[1]*len(M)+[0]*len(O),None,True)
    m.crop(im,b,512).save(out+'/'+k+'.jpg',quality=93); Image.fromarray(np.clip(z*12+128,0,255).astype(np.uint8)).save(out+'/'+k+'.png'); J[k]=dict(p=((P-np.array(b[:2]))/b[2]).round(5).tolist(),w=v.get('w'),side=v.get('side'),q=round(q,3),box=[round(x,1) for x in b],size=[w,h],len=round(float(ln),1)); done+=1
    if done%20==0: json.dump(J,open(jf,'w')); print(done,'%.0f s'%(time.time()-t0),flush=True)
json.dump(J,open(jf,'w')); print('done',done,'%.0f s'%(time.time()-t0))

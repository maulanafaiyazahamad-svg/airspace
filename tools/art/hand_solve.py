import sys; sys.path.insert(0,'.'); from handlib import *
import json
H=load(); n=None
J=H['J']; n=np.cross(J['index-finger-phalanx-proximal']-J['wrist'],J['pinky-finger-phalanx-proximal']-J['wrist']); n/=np.linalg.norm(n)
if n[0]>0: n=-n
out={}
curl=dict(fist=[(78,95,55),(82,98,58),(82,98,58),(80,95,55)],point=[(4,4,3),(76,96,58),(80,98,58),(78,95,55)],v=[(0,3,2),(0,3,2),(80,98,58),(78,95,55)])
sp=dict(fist=(0,0,0,0),point=(0,0,0,0),v=(9,-9,0,0))
for k,f in curl.items():
    j=(7 if k=='fist' else 11 if k=='point' else 15); a=(6 if k=='fist' else 10 if k=='point' else 14)
    t,c=reach(H,f,sp[k],lambda P:(P[a]*.5+P[j]*.5)+n*.012); out[k]=dict(fl=f,thumb=t,spread=sp[k]); print(k,[round(x) for x in t],round(c*1000,1),'mm')
# pinch: open -> closed in steps, tips 13 mm apart when they touch
for s in range(6):
    u=s/5; f=[(20+22*u,28+22*u,14+14*u),(14+6*u,18+8*u,10+4*u),(12+4*u,18+6*u,10+4*u),(12+2*u,20+4*u,12)]
    t,c=reach(H,f,(2,0,-4,-9),lambda P:P[8]+(P[4]-P[8])/np.linalg.norm(P[4]-P[8])*(.013+.05*(1-u)),start=(30,10,10,12)); out[f'pinch{s}']=dict(fl=f,thumb=t,spread=(2,0,-4,-9)); print('pinch',s,[round(x) for x in t],round(c*1000,1),'mm')
out['open']=dict(fl=[(-6,2,2)]*4,thumb=(-8,0,0,0),spread=(7,1,-6,-13)); out['relax']=dict(fl=[(8,14,8),(10,16,9),(12,18,10),(14,20,12)],thumb=(0,0,0,0),spread=(3,0,-2,-5))
json.dump(out,open('poses.json','w'))

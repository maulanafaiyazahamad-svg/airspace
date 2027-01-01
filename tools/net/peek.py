# a sheet of what the network is taught with
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
from lesson import *
D=load(S+'lab',limit=300); s=Set(D,[d['im'] for d in D]); n=13; T=np.zeros((5*H*2,n*W*2,3),np.uint8); t=time.time()
for i in range(65):
    rgb,see,cover,wt,P,k,fine=s[i]; a=(rgb.numpy().transpose(1,2,0)*255); c=cover[0].numpy()[...,None]; w=wt[0].numpy()[...,None]; b=a*(.35+.65*c)+np.array([42,91,215])*.4*(1-c); b=np.where(w==0,b*.5+np.array([200,60,60])*.3,b); b=cv2.resize(b.astype(np.float32),(W*2,H*2),interpolation=cv2.INTER_LINEAR)
    for q in P.numpy(): cv2.circle(b,(int(q[0]*2),int(q[1]*2)),2,(255,255,0),-1)
    y,x=divmod(i,n); T[y*H*2:(y+1)*H*2,x*W*2:(x+1)*W*2]=np.clip(b,0,255)
print('%.1f ms each'%((time.time()-t)/65*1000)); cv2.imwrite(S+'peek.png',T[:,:,::-1])

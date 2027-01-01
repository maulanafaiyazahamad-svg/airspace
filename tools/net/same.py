# makes a test: a random network (or a given one), a picture, points, and what comes out
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
from lesson import *; from export import export
D=load(S+'lab',limit=3); d=D[int(sys.argv[2]) if len(sys.argv)>2 else 0]
if len(sys.argv)>1 and sys.argv[1]!='-': ck=torch.load(sys.argv[1],weights_only=False)
else:
    torch.manual_seed(3); m=Net(); 
    for _ in range(60): m(torch.randn(8,12,H,W))
    ck=dict(net=m.state_dict(),w=m.w,n=m.n)
export(ck,S+'same.bin'); m=Net(ck['w'],ck['n']); m.load_state_dict(ck['net']); m.eval()
P=d['P'].astype(np.float64); A,k=frame(P); q=np.dot(np.c_[P,np.ones(21)],np.linalg.inv(np.vstack([A,[0,0,1]])).T)[:,:2]; kn=max(np.hypot(*(q[9]-q[0])),1.25*np.hypot(*(q[5]-q[17]))); r=3; C=A.copy(); C[:,:2]/=r; half=C[:,:2]@np.array([.5,.5])+C[:,2]; Ci=np.c_[C[:,:2],half-.5]
im=cv2.warpAffine(d['im'],Ci,(W*r,H*r),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255; X=np.arange(W*r)+.5; Y=np.arange(H*r)+.5; gx=C[0,0]*X[None]+C[0,1]*Y[:,None]+C[0,2]; gy=C[1,0]*X[None]+C[1,1]*Y[:,None]+C[1,2]; see=((gx>0)&(gx<512)&(gy>0)&(gy<512)).astype(np.float32); sm=lambda a:a.reshape(H,r,W,r,-1).mean((1,3)); rgb=torch.from_numpy(sm(im).transpose(2,0,1)[None].astype(np.float32)); see=torch.from_numpy((sm(see)[...,0]>.99).astype(np.float32)[None,None]); x=inputs(rgb,see,torch.from_numpy(q[None].astype(np.float32)),torch.tensor([kn],dtype=torch.float32),torch.from_numpy(np.clip(details(im),-1,1)[None].astype(np.float32)))
with torch.no_grad(): z,z0=m(x); st=m.stem(x)
cv2.imwrite(S+'same.png',d['im'][:,:,::-1]); json.dump(dict(P=P.tolist(),A=A.tolist(),q=q.tolist(),z=z[0,0].numpy().round(5).tolist(),x=x[0].numpy().round(4).tolist(),stem=st[0].numpy().round(4).tolist()),open(S+'same.json','w')); print('there',float(z.min()),float(z.max()))

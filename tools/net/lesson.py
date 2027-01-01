# the pictures that teach the network, and how good it is. teach.py uses them
import time,json,glob
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
from data import *; from net import *
import torch
class Set(torch.utils.data.Dataset):
    def __init__(s,D,rooms,train=True,size=1<<30): s.D=D; s.rooms=rooms; s.train=train; s.size=size if train else len(D)
    def __len__(s): return s.size
    def __getitem__(s,i):
        R=np.random.RandomState((i*7919+os.getpid()*104729+int(time.time()*1e6))&0x7fffffff) if s.train else np.random.RandomState(i); d=s.D[R.randint(len(s.D)) if s.train else i]; T=s.train
        P=d['P'].astype(np.float64).copy(); ln=max(np.hypot(*(P[9]-P[0])),1.25*np.hypot(*(P[5]-P[17]))); Q=P.copy() if T or 'lite' not in d else d['lite'].astype(np.float64).copy()       # tested with what the small tracker of a cheap phone says
        if T:
            if 'lite' in d and R.rand()<.6: Q=d['lite'].astype(np.float64); Q=P+(Q-P)*R.uniform(.5,1.25); Q=Q+R.randn(1,2)*ln*.008+R.randn(21,2)*ln*.005
            else:                                                                      # the same kind of errors, made up: turned, larger, a little beside, every finger for itself
                a=R.randn()*.05; z_=np.exp(R.randn()*.045); c=P[[0,5,9,13,17]].mean(0); Q=np.dot(P-c,[[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])*z_+c+R.randn(1,2)*ln*.018+R.randn(21,2)*ln*.011; Q[0]+=R.randn(2)*ln*.035; Q[1]+=R.randn(2)*ln*.02
        if T:
            if R.rand()<.15: Q=Q+R.randn(1,2)*ln*.035                                   # the hand was faster than the tracker
            for f in FING:                                                             # a finger that is seen a little beside where it is
                v=Q[f[3]]-Q[f[0]]; l=np.hypot(*v)+1e-6; n=np.array([-v[1],v[0]])/l*R.randn()*ln*.018
                for j,p in enumerate(f): Q[p]+=n*(j/3)
        A,k=frame(Q); s_=UW*k/W
        if T:                                                                          # turned, nearer or farther, a little beside
            a=R.randn()*.10; z=np.exp(R.randn()*.07); c,s0=np.cos(a)*z,np.sin(a)*z; t=R.randn(2)*2; B=np.array([[c,-s0,W/2-c*W/2+s0*H*.6+t[0]],[s0,c,H*.6-s0*W/2-c*H*.6+t[1]],[0,0,1]]); A=(np.vstack([A,[0,0,1]])@B)[:2]
            if R.rand()<.5: A=np.dot(np.vstack([A,[0,0,1]]),[[-1,0,W],[0,1,0],[0,0,1.]])[:2]
        inv=np.linalg.inv(np.vstack([A,[0,0,1]])); q=(np.c_[Q,np.ones(21)]@inv.T)[:,:2]; kn=max(np.hypot(*(q[9]-q[0])),1.25*np.hypot(*(q[5]-q[17]))); m=3; C=A.copy(); C[:,:2]/=m
        half=np.dot(C[:,:2],[.5,.5])+C[:,2]; Ci=np.c_[C[:,:2],half-.5]; im=cv2.warpAffine(d['im'],Ci,(W*m,H*m),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255; Cz=np.c_[C[:,:2]/2,half/2-.5]; z=cv2.warpAffine(d['z'],Cz,(W*m,H*m),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        X=(np.arange(W*m)+.5); Y=(np.arange(H*m)+.5); gx=C[0,0]*X[None]+C[0,1]*Y[:,None]+C[0,2]; gy=C[1,0]*X[None]+C[1,1]*Y[:,None]+C[1,2]; w=d['win']; see=((gx>w[0])&(gx<w[2])&(gy>w[1])&(gy<w[3])&(gx>0)&(gx<512)&(gy>0)&(gy<512)).astype(np.float32); on=(z>0).astype(np.float32); paste=False
        whole=((d['P'][:,0]>w[0]+6)&(d['P'][:,0]<w[2]-6)&(d['P'][:,1]>w[1]+6)&(d['P'][:,1]<w[3]-6))[1:].all()
        if T: im,lit=s.light(R,im,on)
        if T and whole and R.rand()<.6: im,see,paste=s.room(R,im,on,see,q*m,kn*m,lit)
        if T and R.rand()<.3: im=s.lines(R,im,on,kn*m)
        # a bare arm: then its edges count too. Sometimes it gets a sleeve
        d0=np.array([0.,1.]); wr=q[0]*m; ks=kn*m; yy,xx=np.mgrid[0:H*m,0:W*m]+.5; vx,vy=xx-wr[0],yy-wr[1]; rr=np.hypot(vx,vy); ring=(rr>.35*ks)&(rr<.85*ks)&(vy>-.25*ks)&(on>.5)&(see>.5); bare=ring.sum()>.09*ks*ks
        if bare:
            d0=np.array([vx[ring].mean(),vy[ring].mean()]); d0/=np.hypot(*d0)+1e-6; along=vx*d0[0]+vy*d0[1]
            if T and d0[1]>.62 and R.rand()<.45:
                c=R.uniform(.08,.8)*ks; bend=R.uniform(-.25,.25); part=along+bend*(vx*-d0[1]+vy*d0[0])>c; arm=((on>.5)&part&(np.abs(vx*-d0[1]+vy*d0[0])<.8*ks)).astype(np.uint8); w_=int(R.uniform(0,.13)*ks)
                if arm.sum()>50:
                    if w_>0: arm=cv2.dilate(arm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w_+1,2*w_+1)))
                    arm=(arm>0)&part; al=cv2.GaussianBlur(arm.astype(np.float32),(0,0),1.0)[...,None]; col=(im[on>.5].mean(0)*np.exp(R.randn(3)*.1) if R.rand()<.25 else np.clip(R.rand(3)*.5+R.rand()*.6,.02,1)).astype(np.float32); u=np.linspace(0,1,arm.shape[0])[:,None]
                    fold=cv2.resize(R.randn(R.randint(3,16),R.randint(2,8)).astype(np.float32),(W*m,H*m),interpolation=cv2.INTER_CUBIC)*R.uniform(.03,.3); bl=cv2.GaussianBlur(arm.astype(np.float32),(0,0),.07*ks+1); fold=fold+(bl-.6)*R.uniform(0,1.1)
                    cloth=col*np.exp(fold)[...,None]
                    if R.rand()<.25: f_=R.uniform(.02,.12)*ks; st=((along if R.rand()<.5 else vx*-d0[1]+vy*d0[0])%f_)<f_*.5; cloth=cloth*np.where(st,1,R.uniform(.4,1.5))[...,None]
                    im=im*(1-al)+cloth.astype(np.float32)*al; on=np.maximum(on,arm.astype(np.float32)); z=np.where(arm,6,z)
        if T and R.rand()<.14:                                                         # a fast hand: hand and picture are smeared in one direction
            l=int(R.uniform(.03,.2)*ks); a=R.rand()*np.pi; K=np.zeros((2*l+1,2*l+1),np.float32); cv2.line(K,(int(round(l-np.cos(a)*l/2)),int(round(l-np.sin(a)*l/2))),(int(round(l+np.cos(a)*l/2)),int(round(l+np.sin(a)*l/2))),1.0,1); K/=max(K.sum(),1); im=cv2.filter2D(im,-1,K,borderType=cv2.BORDER_REPLICATE); on=cv2.filter2D(on.astype(np.float32),-1,K,borderType=cv2.BORDER_REPLICATE)
        if T: im=s.camera(R,im)
        im=np.clip(im,0,1).astype(np.float32); fine=details(im); small=lambda a: cv2.resize(a.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA); im=small(im); cover=small(on); see=(small(see)>.99).astype(np.float32); sure=np.minimum(1,np.abs(small(z))/2.2)
        # beside the arm nobody knows whether a sleeve belongs to it: it isn't counted. A pixel the teacher wasn't sure of counts little, unless it lies at the edge
        yy,xx=np.mgrid[0:H,0:W]+.5; below=(yy-q[0,1])/kn; side=np.abs(xx-q[0,0])/kn; ign=(below>-.02)&(side<.75)&(cover<.5)&(not bare); edge=cv2.dilate(cover,np.ones((5,5)))-cv2.erode(cover,np.ones((5,5))); wt=see*np.where(ign,0,1)*np.maximum(sure,.25+(edge>.5)); wt=np.minimum(wt,1)*(1+3*(edge>.02)); wt*=np.where(below>.3,.5,1)
        return torch.from_numpy(im.transpose(2,0,1).astype(np.float32)),torch.from_numpy(see[None]),torch.from_numpy(cover[None].astype(np.float32)),torch.from_numpy(wt[None].astype(np.float32)),torch.from_numpy(q.astype(np.float32)),torch.tensor(kn,dtype=torch.float32),torch.from_numpy(np.clip(fine,-1,1).astype(np.float32))
    def room(s,R,im,on,see,q,k,lit=None):
        """the hand in front of another room: a piece of some other picture, or a wall, often one of the colour of the skin"""
        h,w=on.shape; soft=cv2.GaussianBlur(cv2.erode(on,np.ones((3,3))),(0,0),1.1); inside=im[on>.5]; 
        if len(inside)<200: return im,see,False
        if R.rand()<.4:
            o=s.rooms[R.randint(len(s.rooms))]; z=R.uniform(.35,1.15)*min(o.shape[0]/h,o.shape[1]/w); a=R.uniform(-.5,.5); c,s0=np.cos(a)*z,np.sin(a)*z; x=R.uniform(.2,.8)*o.shape[1]; y=R.uniform(.2,.8)*o.shape[0]; B=np.array([[c,-s0,x-c*w/2+s0*h/2],[s0,c,y-s0*w/2-c*h/2]]); bg=cv2.warpAffine(o,B,(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT_101).astype(np.float32)/255
            if R.rand()<.35: bg=cv2.GaussianBlur(bg,(0,0),R.uniform(1,5))
        else:
            v=R.rand(); rim=(on>.5)&(cv2.erode((on>.5).astype(np.uint8),np.ones((2*int(.05*k)+1,)*2,np.uint8))==0); a=lit[rim] if lit is not None and rim.sum()>50 else None        # the hard ones: a wall that looks just like the bright side of the fingers, or like the dark one
            c=(im[rim][a>=np.percentile(a,72)].mean(0)*np.exp(R.randn(3)*.025+R.randn()*.06) if v<.42 else im[rim][a<=np.percentile(a,25)].mean(0)*np.exp(R.randn(3)*.03+R.randn()*.08)) if a is not None and v<.54 else inside[R.randint(len(inside))]*np.exp(R.randn(3)*.05+R.randn()*.16) if v<.8 else np.clip(R.rand(3)*.4+R.rand()*.7,0,1); bg=np.ones((h,w,3),np.float32)*c.astype(np.float32); g=R.randn(2)*.25; yy,xx=np.mgrid[0:h,0:w]/h-.5; bg*=np.exp(g[0]*xx+g[1]*yy)[...,None].astype(np.float32); t=cv2.resize(R.randn(R.randint(6,60),R.randint(6,50)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*R.uniform(0,.05); bg*=np.exp(t)[...,None]
            for _ in range(R.randint(0,3)):                                            # skirting, door frames, folds
                a=R.rand()*np.pi; e=np.cos(a)*xx+np.sin(a)*yy-R.uniform(-.4,.4); bg*=(1+R.uniform(-.5,.35)*1/(1+np.exp(-e*h/R.uniform(1,12))))[...,None].astype(np.float32)
        if R.rand()<.55:                                                               # the shadow of the hand
            sh=cv2.warpAffine(on,np.float32([[1,0,R.randn()*k*.22],[0,1,R.randn()*k*.22]]),(w,h)); sh=cv2.GaussianBlur(sh,(0,0),R.uniform(2,16)); bg*=(1-R.uniform(.1,.55)*sh)[...,None]
        ends=on[-6:,:].max()>.5 or (on[int(min(h-1,q[0,1]+k*.35)):,:].max()>.5)
        return im*soft[...,None]+bg*(1-soft[...,None]),np.ones_like(see),True
    def light(s,R,im,on):
        """light from one side: one side of every finger bright, the other dark"""
        lit=None
        if R.rand()<.62:
            b=cv2.GaussianBlur(on,(0,0),R.uniform(3,9)); gx=cv2.Sobel(b,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(b,cv2.CV_32F,0,1,ksize=3); a=R.rand()*2*np.pi; n=(gx*np.cos(a)+gy*np.sin(a)); n=n/(np.percentile(np.abs(n[on>.5]),95)+1e-4 if (on>.5).any() else 1); im=im*np.exp(np.clip(n,-1.3,1.3)*R.uniform(.05,.55)*on)[...,None]; lit=n
        else:                                                                          # which side is the bright one in the photograph itself?
            e=(on>.5)
            if e.sum()>200: lit=cv2.GaussianBlur(im.mean(-1)*on,(0,0),2)
        return im,lit
    def lines(s,R,im,on,k):
        """edges of doors, tables and frames, cables: they run close by the fingers and are no part of them"""
        h,w=on.shape; soft=cv2.GaussianBlur(on.astype(np.float32),(0,0),.8)[...,None]; bg=im
        for _ in range(R.randint(1,3)):
            yx=np.argwhere(on>.5); 
            if len(yx)<50: return im
            c=yx[R.randint(len(yx))]+R.randn(2)*.25*k; a=R.rand()*np.pi; d=np.array([np.cos(a),np.sin(a)])*3*k; l=np.zeros((h,w),np.float32); cv2.line(l,tuple(int(v) for v in (c[::-1]-d)),tuple(int(v) for v in (c[::-1]+d)),1.0,max(1,int(R.uniform(.012,.09)*k)),cv2.LINE_AA); l=cv2.GaussianBlur(l,(0,0),R.uniform(.5,2.5))[...,None]; bg=bg*(1-l*(1-(R.uniform(.35,1.3)*np.exp(R.randn(3)*.08)).astype(np.float32)))
        return (im*soft+bg*(1-soft)).astype(np.float32)
    def camera(s,R,im):
        """what a camera makes of it: colours, brightness, contrast, out of focus, noise, pressed as JPEG"""
        g=float(np.exp(R.randn()*.16)); im=np.clip(im.astype(np.float32)*np.exp(R.randn(3)*.07+R.randn()*.28).astype(np.float32),0,2); im=cv2.pow(im,g); c=np.exp(R.randn()*.13); q=np.exp(R.randn()*.22); im=cv2.transform(im,np.c_[c*(q*np.eye(3)+(1-q)/3),np.full(3,im.mean()*(1-c))].astype(np.float32))
        if R.rand()<.3: im=cv2.GaussianBlur(im,(0,0),R.uniform(.7,2.6))
        if R.rand()<.12: im=cv2.imdecode(cv2.imencode('.jpg',(np.clip(im,0,1)*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,int(R.uniform(35,85))])[1],1).astype(np.float32)/255
        n=im.size; o=R.randint(len(NOISE)-n); return im+NOISE[o:o+n].reshape(im.shape)*np.float32(R.uniform(0,.03) if R.rand()<.85 else R.uniform(.03,.1))
NOISE=np.random.RandomState(7).randn(1<<22).astype(np.float32)
def measure(net,L):
    """how wide the room is that comes along (rim) and how much of the hand is missing (eaten), in hundredths of a palm length"""
    net.eval(); out=[]
    with torch.no_grad():
        for rgb,see,cover,wt,P,k,fine in L:
            z,_=net(inputs(rgb,see,P,k,fine)); p=((torch.sigmoid(z)-.32)/.3).clamp(0,1); p=p*p*(3-2*p); y,x=torch.meshgrid(torch.arange(H)+.5,torch.arange(W)+.5,indexing='ij'); above=(y[None]<P[:,0,1,None,None]).float()[:,None]*see; e=(cover>.5).float(); n=((e-F.avg_pool2d(F.pad(e,(1,1,1,1),mode='replicate'),3,1)).abs()>.05).float(); edge=(n*above).sum((1,2,3))/2; d=(p-cover)*above; ok=edge>40
            out+=[(float(a),float(b)) for a,b,o in zip(d.clamp(min=0).sum((1,2,3))/edge/k*100,(-d).clamp(min=0).sum((1,2,3))/edge/k*100,ok) if o]
    net.train(); a=np.array(out); return a

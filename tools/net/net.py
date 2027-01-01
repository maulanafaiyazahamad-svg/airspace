# the network, small enough for the graphics chip of a cheap phone, and what it is given to look at
import torch,torch.nn as nn,torch.nn.functional as F
W,H=96,128
SEG=[(5,6,.101,.088),(6,7,.088,.079),(7,8,.079,.073),(9,10,.098,.09),(10,11,.09,.082),(11,12,.082,.077),(13,14,.092,.082),(14,15,.082,.074),(15,16,.074,.071),(17,18,.088,.073),(18,19,.073,.067),(19,20,.067,.062),(1,2,.131,.108),(2,3,.108,.087),(3,4,.087,.077)]
PALM=[(0,5,.13),(0,9,.13),(0,13,.13),(0,17,.13),(0,1,.14),(1,5,.13)]; BEYOND=.045
MIDS=[(0,9,.35),(0,9,.65),(0,5,.6),(0,17,.6),(0,13,.7),(5,6,.5),(9,10,.5),(13,14,.5),(17,18,.5),(6,7,.5),(10,11,.5),(14,15,.5),(2,3,.5),(0,5,.85)]
def seg(x,y,a,b):
    dx,dy=(b-a)[:,0,None,None],(b-a)[:,1,None,None]; px,py=x-a[:,0,None,None],y-a[:,1,None,None]; t=((px*dx+py*dy)/(dx*dx+dy*dy).clamp(min=1e-4)).clamp(0,1); return torch.sqrt((px-dx*t)**2+(py-dy*t)**2+1e-6),t
def prior(P,k):
    """P: [n,21,2] in points of the network, k: how long the palm is there. Gives [n,4,H,W]: finger, palm, another finger next to it, tip"""
    y,x=torch.meshgrid(torch.arange(H,device=P.device)+.5,torch.arange(W,device=P.device)+.5,indexing='ij'); x,y=x[None],y[None]; k=k[:,None,None]; best=[]
    for f in range(5):
        v=None
        for a,b,r0,r1 in SEG[f*3:f*3+3]:
            A,B=P[:,a],P[:,b]
            if b in (4,8,12,16,20): d=B-A; B=B+d/d.norm(dim=1,keepdim=True).clamp(min=1e-3)*BEYOND*k[:,:,0]
            q,t=seg(x,y,A,B); s=1-q/(2*(r0+(r1-r0)*t)*k); v=s if v is None else torch.maximum(v,s)
        best.append(v)
    best=torch.stack(best,1).clamp(min=0); top=best.topk(2,dim=1).values; palm=None
    for a,b,r in PALM: q,_=seg(x,y,P[:,a],P[:,b]); s=1-q/(2*r*k); palm=s if palm is None else torch.maximum(palm,s)
    tip=None
    for a,b,r in ((7,8,.073),(11,12,.077),(15,16,.071),(19,20,.062),(3,4,.077)): q=torch.sqrt((x-P[:,b,0,None,None])**2+(y-P[:,b,1,None,None])**2); s=1-q/(3*r*k); tip=s if tip is None else torch.maximum(tip,s)
    return torch.stack([top[:,0],palm.clamp(min=0),top[:,1],tip.clamp(min=0)],1)
def inputs(rgb,valid,P,k,fine):
    """rgb: [n,3,H,W] 0..1, valid: [n,1,H,W], fine: [n,4,H,W], see details(). The colours next to the mean colour of the hand, the prior and what happens inside every point"""
    L=torch.log(rgb+.05); at=torch.stack([P[:,a]+(P[:,b]-P[:,a])*t for a,b,t in MIDS],1); g=torch.stack([at[...,0]/W*2-1,at[...,1]/H*2-1],-1)[:,None]; s=F.grid_sample(torch.cat([L*valid,valid],1),g,align_corners=False,padding_mode='zeros')[:,:,0]; m=s[:,:3].sum(2)/s[:,3:].sum(2).clamp(min=.5)
    return torch.cat([(L-m[:,:,None,None])*valid,valid,prior(P,k),fine*valid],1)
def details(im):
    """im: [H*3,W*3,3] 0..1 (numpy). A point of the network is several px of the camera wide, and the edge between a bright finger and a bright wall is a thin line in it that the mean colour doesn't show. So: how much brighter it gets to the right,
    downwards, and how far the darkest and the brightest of the 9 places inside the point are from their mean"""
    import numpy as np,cv2
    y=cv2.log(cv2.transform(im,np.array([[.3,.6,.1,.05]],np.float32))); m=cv2.blur(y,(3,3))[1::3,1::3]; a=cv2.blur(y,(1,3)); b=cv2.blur(y,(3,1)); k=np.ones((3,3)); return np.stack([a[1::3,2::3]-a[1::3,0::3],b[2::3,1::3]-b[0::3,1::3],cv2.erode(y,k)[1::3,1::3]-m,cv2.dilate(y,k)[1::3,1::3]-m],0)*FINE
FINE=4
class CB(nn.Sequential):
    def __init__(s,a,b,k=3,stride=1): super().__init__(nn.Conv2d(a,b,k,stride,k//2,bias=False),nn.BatchNorm2d(b),nn.ReLU())
class Sep(nn.Module):
    """9 reads for the places around, then all channels mixed: two passes on the chip"""
    def __init__(s,a,b,stride=1,dil=1): super().__init__(); s.dw=nn.Conv2d(a,a,3,stride,dil,dil,groups=a,bias=False); s.pw=nn.Conv2d(a,b,1,bias=False); s.bn=nn.BatchNorm2d(b); s.res=stride==1 and a==b
    def forward(s,x): y=F.relu(s.bn(s.pw(s.dw(x)))); return x+y if s.res else y
class Net(nn.Module):
    def __init__(s,w=(16,32,48),n=(1,2,3)):
        super().__init__(); a,b,c=w; s.w=w; s.n=n; s.stem=CB(12,a,3,2); s.e1=nn.ModuleList(Sep(a,a) for _ in range(n[0])); s.d2=Sep(a,b,2); s.e2=nn.ModuleList(Sep(b,b) for _ in range(n[1])); s.d3=Sep(b,c,2); s.e3=nn.ModuleList(Sep(c,c,dil=1+(i%2)) for i in range(n[2]))
        s.u2=CB(c,b,1); s.f2=Sep(b,b); s.u1=CB(b,a,1); s.f1=Sep(a,a); s.head=nn.Conv2d(a,4,1); s.r1=nn.Conv2d(12,4,3,1,1); s.r2=nn.Conv2d(4,1,3,1,1)
    def forward(s,x):
        a=s.stem(x)
        for m in s.e1: a=m(a)
        b=s.d2(a)
        for m in s.e2: b=m(b)
        c=s.d3(b)
        for m in s.e3: c=m(c)
        up=lambda q: F.interpolate(q,scale_factor=2,mode='bilinear',align_corners=False); b=s.f2(s.u2(up(c))+b); a=s.f1(s.u1(up(b))+a); z=F.pixel_shuffle(s.head(a),2); q=torch.cat([z,x[:,:4],x[:,4:7],x[:,8:12]],1); return z+s.r2(F.relu(s.r1(q))),z
def count(m): return sum(p.numel() for p in m.parameters())
if __name__=='__main__':
    import time
    for w in ((16,32,48),(24,48,64)):
        m=Net(w).to(memory_format=torch.channels_last); x=torch.randn(32,12,H,W).to(memory_format=torch.channels_last); m(x)[0].mean().backward(); t=time.time()
        for _ in range(3): m(x)[0].mean().backward()
        print(w,count(m),'%.2f s for 32'%((time.time()-t)/3))

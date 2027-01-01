# teaches the network. teach.py <out> [minutes] [w1,w2,w3] [n1,n2,n3]   env LEARNERS=3 MAKERS=1 POOL=9000 BS=32 LR=5e-3 FROM=net.pt
# Two things keep the processor busy: MAKERS fill a pool with pictures for the lesson all the time (making one costs more than learning from it, so every picture is used several times before it is replaced), and LEARNERS each learn from
# their own handful of it and then share what they found. One learner on three cores is no faster than one on a single core. Time during which it is stopped (kill -STOP) doesn't count.
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
from lesson import *
import multiprocessing as mp, mmap
E=os.environ.get; N=int(E('POOL','9000')); PIX=H*W; LOG=torch.log(torch.arange(256)/255+.05)
def shared(n,dt): b=mmap.mmap(-1,int(n)*np.dtype(dt).itemsize); return np.frombuffer(b,dt)
def maker(T,rooms,A,made,m,i,ms):
    cv2.setNumThreads(1); torch.set_num_threads(1); os.nice(1); s=Set(T,rooms); R=np.random.RandomState(os.getpid())
    while True:
        rgb,see,cover,wt,P,k,fine=s[int(R.randint(1<<30))]; x=inputs(rgb[None],see[None],P[None],k[None],fine[None])[0]; j=i%N; q=A['pic'][j]; b=lambda a,z=255: np.clip(a.numpy()*z+.5,0,255).astype(np.uint8)
        q[:3]=b(rgb); q[3]=b(see[0]); q[4]=b(cover[0]); q[5]=b(wt[0],60); q[6:10]=b(x[4:8]); q[10:]=(x[8:].numpy()*127+128.5).astype(np.uint8); rgb8=torch.from_numpy(q[:3]); A['skin'][j]=((LOG[rgb8.long()]*see-x[:3])*see).sum((1,2)).numpy()/max(1,float(see.sum())); made[m]+=1; i+=ms
def batch(A,j):
    q=torch.from_numpy(A['pic'][j]); f=q[:,4:].float(); see=q[:,3:4].float()/255; L=torch.log(q[:,:3].float()/255+.05)-torch.from_numpy(A['skin'][j])[:,:,None,None]; return torch.cat([L*see,see,f[:,2:6]/255,(f[:,6:]-128)/127],1).contiguous(memory_format=torch.channels_last),f[:,:1]/255,f[:,1:2]/60
def loss(net,x,cover,wt):
    z,z0=net(x); bce=lambda q:(F.binary_cross_entropy_with_logits(q,cover,reduction='none')*wt).sum()/wt.sum(); p=torch.sigmoid(z); dice=1-(2*(p*cover*wt).sum((1,2,3))+1)/((p*wt).sum((1,2,3))+(cover*wt).sum((1,2,3))+1); return bce(z)+.3*bce(z0)+.5*dice.mean()+.6*((p-cover).abs()*wt).sum()/wt.sum()
def learner(r,rs,w,n,A,made,base,ms,grads,stop,bar,start,mins,out,vl):
    torch.set_num_threads(1); net=Net(w,n).to(memory_format=torch.channels_last); net.load_state_dict(start); ps=list(net.parameters()); bs=int(E('BS','32')); lr0=float(E('LR','5e-3')); opt=torch.optim.AdamW(ps,lr0,weight_decay=1e-3); ema={k:v.clone() for k,v in net.state_dict().items()}; R=np.random.RandomState(5+r); i=was=0; sumL=0.; now=last=time.time(); spent=0.
    def score(m): a=measure(m,vl); return 'rim %.2f eaten %.2f sum %.2f (half: %.2f, 90%%: %.2f)'%(a[:,0].mean(),a[:,1].mean(),a.sum(1).mean(),np.median(a.sum(1)),np.percentile(a.sum(1),90))
    def keep(): m=Net(w,n); m.load_state_dict(ema); torch.save(dict(net=ema,w=w,n=n),out); return score(m)
    while True:
        if r==0: q=time.time(); spent+=min(q-now,3); now=q; stop[1]=spent/60/mins; stop[2]=int(min(base+made[:ms].min()*ms,N))
        bar.wait(); u=stop[1]
        if u>=1: break
        for g in opt.param_groups: g['lr']=lr0*min(1,(i+1)/200)*(.5+.5*np.cos(np.pi*min(1,u)))+1e-5
        x,cover,wt=batch(A,np.sort(R.choice(int(stop[2]),bs,replace=False))); L=loss(net,x,cover,wt); opt.zero_grad(); L.backward(); grads[r]=np.concatenate([p.grad.numpy().reshape(-1) for p in ps]); bar.wait(); g=torch.from_numpy(grads.mean(0)); at=0; bar.wait()
        for p in ps: p.grad=g[at:at+p.numel()].reshape(p.shape).contiguous(memory_format=torch.channels_last if p.dim()==4 else torch.contiguous_format); at+=p.numel()
        torch.nn.utils.clip_grad_norm_(ps,2.); opt.step(); i+=1; sumL+=L.item(); e=min(.999,(i+1)/(i+20))
        if r: continue
        with torch.no_grad():
            for k,v in net.state_dict().items(): ema[k]=ema[k]*e+v*(1-e) if v.is_floating_point() else v.clone()
        if time.time()-last>max(40,mins*60/14): last=time.time(); print('%6d %5.1f min  loss %.3f  made %d  %s'%(i,spent/60,sumL/max(1,i-was),base+made.sum(),keep()),flush=True); sumL=0; was=i
    if r==0: print('end',i,'steps ',keep(),flush=True)
def main():
    out=sys.argv[1]; mins=float(sys.argv[2]) if len(sys.argv)>2 else 20; w=tuple(map(int,sys.argv[3].split(','))) if len(sys.argv)>3 else (16,32,48); n=tuple(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 else (1,2,3); D=[]
    for d in sorted(glob.glob(S+'lab*')):
        if os.path.isdir(d) and glob.glob(d+'/labels_*.json') and 'rps' not in d: D+=load(d)
    part=lambda d: sum(map(ord,d['name'].split('_')[0]))%12; test=[d for d in D if part(d)==0 and 'back' not in d['name'] and 'palm' not in d['name']][:160]; T=[d for d in D if part(d)]; rooms=[d['im'] for d in T]; print(len(T),'to learn from,',len(test),'to test,',sum('lite' in d for d in T),'with the points of the small tracker',flush=True)
    A=dict(pic=shared(N*14*PIX,np.uint8).reshape(N,14,H,W),skin=shared(N*3,np.float32).reshape(N,3)); ms=int(E('MAKERS','1')); rs=int(E('LEARNERS','3')); made=shared(4,np.int64); C=mp.get_context('fork'); torch.set_num_threads(1)
    torch.manual_seed(1); net=Net(w,n); print(w,n,count(net),'numbers',flush=True)
    if E('FROM'):                                                                  # goes on with another one. It may have been given less to look at: what is new counts nothing at first
        old=torch.load(E('FROM'),weights_only=False)['net']; now=net.state_dict()
        for q,v in old.items():
            if v.shape!=now[q].shape: g=torch.zeros_like(now[q]); g[tuple(slice(0,a) for a in v.shape)]=v; v=g
            now[q]=v
        net.load_state_dict(now)
    val=Set(test,rooms,False); vl=[]; b=[]
    for i in range(len(test)): b.append(val[i]); (len(b)==32 or i==len(test)-1) and (vl.append([torch.stack(q) for q in zip(*b)]),b.clear())
    makers=lambda k,base: [C.Process(target=maker,args=(T,rooms,A,made,m,base+m,k),daemon=True) for m in range(k)]
    more=makers(4,0); [p.start() for p in more]                                     # at first everybody makes pictures
    while made.min()*4<min(N,int(E('FIRST','3000'))): time.sleep(.3)
    [p.terminate() for p in more]; [p.join() for p in more]; base=int(made.min())*4; made[:]=0; more=makers(ms,base); [p.start() for p in more]; grads=shared(rs*count(net),np.float32).reshape(rs,-1); stop=shared(4,np.float64); bar=C.Barrier(rs); L=[C.Process(target=learner,args=(r,rs,w,n,A,made,base,ms,grads,stop,bar,net.state_dict(),mins,out,vl)) for r in range(rs)]; [p.start() for p in L]; [p.join() for p in L]; [p.terminate() for p in more]
if __name__=='__main__': main()

# puts light, haze and colour on the city and saves both pictures:  python milao.py <din|shaam|raat> <city.npy> <pixels per screen height> [preview.png]
from skylib import *
which,src,K=sys.argv[1],sys.argv[2],int(sys.argv[3]); BOX=(-.35,.35,.58,1.06); SBOX=(-.35,.35,-.06,.86)
def grade(a,y,top,low,p=1.): t=np.clip(y/HY,0,1)**p; return a*((1-t)[...,None]*np.array(top)+t[...,None]*np.array(low))
#            sky photo                              yaw  light sat  colour at the top / at the horizon   city: light, colour, haze length, haze strength
SET=dict(din=('kloofendal_48d_partly_cloudy_puresky',-45,.74,1.16,(1,1,1),(1,1,1),1.0,(1.06,1.0,.92),420,.95),
 shaam=('kloppenheim_06_puresky',27,.155,1.25,(1.25,.80,1.05),(2.0,.95,.55),.42,(1.35,.95,.72),420,.9),
 raat=('kloppenheim_02_puresky',24,.20,1.15,(.55,.75,1.25),(.75,.85,1.15),.20,(.95,.95,1.05),900,.85))
n,yaw,ex,sat,top,low,cex,ccol,HL,HS=SET[which]; E=load(n)
def sky(box,k):
    W,H=round((box[1]-box[0])*k),round((box[3]-box[2])*k); y=(box[2]+(np.arange(H)+.5)/k)[:,None]*np.ones((1,W)); a=grade(look(E,np.radians(yaw),*box,k),np.minimum(y,HY),top,low)
    if which=='raat': a=a*(.35+.65*np.clip(y/HY,0,1)**1.5)[...,None]
    return a
hz=sky((BOX[0],BOX[1],HY-.05,HY-.005),K).mean(0); k=max(1,K//12); hz=np.stack([np.convolve(np.pad(hz[:,i],k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid') for i in range(3)],1)
def blur(a,s):
    r=max(1,round(s))
    for ax in (0,1):
        for _ in range(3): c=np.cumsum(np.concatenate([np.repeat(np.take(a,[0],ax)*0,r+1,ax),a,np.repeat(np.take(a,[0],ax)*0,r,ax)],ax),ax); n=a.shape[ax]; a=(np.take(c,range(2*r+1,2*r+1+n),ax)-np.take(c,range(0,n),ax))/(2*r+1)
    return a
def city(part):
    C=np.load(f'{src}_{part}.npy'); a,z=C[...,:4].astype(np.float64),C[...,4]; rgb=a[...,:3]*np.array(ccol)*cex/ex; f=HS*(1-np.exp(-np.maximum(z-14,0)/HL)); rgb=rgb*(1-f[...,None])+hz[None]*f[...,None]*a[...,3:]; al=np.clip(a[...,3],0,1); un=rgb/np.maximum(al,1e-3)[...,None]
    # light that spills over: bulbs and windows glow
    if which!='din':
        br=np.maximum(un*ex-1.0,0)*al[...,None]; un=un+sum(blur(br,K*r)*w for r,w in ((.0016,.7),(.005,.7),(.014,.7)))/ex
    return tone(un,ex,sat),al
s=tone(sky(SBOX,K),ex,sat); rest,near=city('rest'),city('near')
if len(sys.argv)>4:
    full=np.zeros((round(1.0*K),round(.70*K),3)); o=round(.06*K); S0=s[o:]; full[:min(len(S0),len(full))]=S0[:len(full)]; r=round(BOX[2]*K)
    for c,al in (rest,near): c=c[:len(full)-r]; A=al[:len(full)-r][...,None]; full[r:r+len(c)]=full[r:r+len(c)]*(1-A)+c*A
    save(full[:,round(.125*K):round(.575*K)],sys.argv[4])
np.save(f'sky/{which}_rest.npy',np.dstack(rest).astype(np.float32)); np.save(f'sky/{which}_near.npy',np.dstack(near).astype(np.float32)); np.save(f'sky/{which}_sky.npy',s.astype(np.float32))

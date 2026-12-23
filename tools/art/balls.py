# paints the balls of Ball Uchhalo, unrolled like the skins of the fruit (skins.py): python balls.py [names] -> skins/<name>.png
from skins import *
import itertools
P3=np.stack([X,Y,Z],-1); lum=lambda i,k: i*k[...,None]
def seam(d,w,soft=.45): return 1-smooth(w*(1-soft),w*(1+soft),d)                 # 1 on the line, 0 beside it
def football():
    g=(1+5**.5)/2; V=[np.array(p,float) for s in (1,-1) for t in (g,-g) for p in ((0,s,t),(s,t,0),(t,0,s))]; V=[v/np.linalg.norm(v) for v in V]; near=max(a @ b for a,b in itertools.combinations(V,2))
    F3=[(a+b+c) for a,b,c in itertools.combinations(V,3) if min(a @ b,b @ c,a @ c)>near-1e-6]; F3=[f/np.linalg.norm(f) for f in F3]; tilt=np.array([[1,0,0],[0,np.cos(.5),-np.sin(.5)],[0,np.sin(.5),np.cos(.5)]]) @ np.array([[np.cos(.35),0,np.sin(.35)],[0,1,0],[-np.sin(.35),0,np.cos(.35)]])
    A=np.stack([(P3 @ (tilt @ v))/2.32744 for v in V]+[(P3 @ (tilt @ f))/2.26728 for f in F3]); o=np.sort(A,0); d=(o[-1]-o[-2])*2.3; who=A.argmax(0); dark=who<12
    i=flat(0xf6f5f1)*(.955+.05*fbm(5,1))[...,None]; i=np.where(dark[...,None],flat(0x17191f)*(.9+.3*fbm(7,3))[...,None],i); i=lum(i,1-.10*np.exp(-(d/.035)**2)*(~dark)); return mixc(i,flat(0x50514f)*np.where(dark,.30,1)[...,None],seam(d,.0105))
def basket():
    n=cells(30,2,jit=.5)[0]; i=flat(0xd9661f)*(.90+.16*fbm(3,2))[...,None]; i=lum(i,.86+.20*smooth(.18,.55,n)); f=np.abs(np.abs(Y)-np.sqrt(np.clip(.30-.02*X**2+.42*Z**2,0,1))); d=np.minimum(np.minimum(np.abs(Y),np.abs(Z)),f*.8); return mixc(i,flat(0x1b1512),seam(d,.021,.3))
def curve(a=.44):
    t=np.linspace(0,2*np.pi,420,endpoint=False); a,b=1-a/1.75,a/1.75; c=2*(a*b)**.5; C=np.stack([a*np.cos(t)+b*np.cos(3*t),a*np.sin(t)-b*np.sin(3*t),c*np.sin(2*t)],-1); C/=np.linalg.norm(C,axis=1)[:,None]; m=np.full(X.shape,-1.)
    for q in range(0,420,60): m=np.maximum(m,(P3 @ C[q:q+60].T).max(-1))
    return np.arccos(np.clip(m,-1,1))
def tennis():
    d=curve(); hair=fbm((26,26,26),4,3); i=flat(0xcfe32a)*(.74+.46*hair)[...,None]; i=lum(i,1-.22*np.exp(-((d-.055)/.022)**2)); return mixc(i,flat(0xf5f6ec)*(.93+.1*hair)[...,None],seam(d,.036,.25))
def beach():
    c=[0xf7f7f4,0xf0342c,0xf7f7f4,0xffc414,0xf7f7f4,0x1f7fe6]; b=(np.arctan2(Y,X)/(2*np.pi)*6+.25)%6; k=np.floor(b).astype(int); d=np.minimum(b-k,1-(b-k))*np.sin(a)*1.05; i=np.zeros(X.shape+(3,),np.float32)
    for j,h in enumerate(c): i[k==j]=hexc(h)
    top=np.minimum(a,np.pi-a); i=np.where((top<.20)[...,None],flat(0xf7f7f4),i); s=np.maximum(seam(d,.010)*(top>.20),seam(np.abs(top-.20),.010)); i=lum(i,1-.24*s); i=lum(i,1+.0*X); v=np.arccos(np.clip(P3 @ (np.array([.30,.2,.93])/np.linalg.norm([.30,.2,.93])),-1,1)); return mixc(i,flat(0xc9c9c4),seam(np.abs(v-.045),.012)*.8)
def leather():
    i=flat(0xa51b1d)*(.80+.34*fbm(4,3))[...,None]; i=lum(i,.93+.10*fbm(22,5)); i=mixc(i,flat(0x6b0d10),seam(np.abs(Y),.007)*(np.abs(Z)>.2)*.55); L=np.arcsin(np.clip(Z,-1,1)); i=lum(i,1-.30*np.exp(-((np.abs(L)-.20)/.02)**2)); i=lum(i,1-.45*seam(np.abs(L),.010))
    for r,(q,n) in enumerate(((.045,74),(.095,74),(.150,74))):
        for s in (1,-1):
            t=(np.arctan2(Y,X)/(2*np.pi)*n+r*.5+(s>0)*.5+s*(L-s*q)*2.2)%1; dash=smooth(.12,.22,t)*(1-smooth(.74,.86,t))*seam(np.abs(L-s*q),.0155,.35); i=mixc(i,flat(0xf3ead6)*(.86+.2*smooth(.2,.5,t))[...,None],dash)
    return i
def safed():                                         # the white ball for matches at night
    i=flat(0xf1eee4)*(.90+.13*fbm(4,3))[...,None]; i=lum(i,.95+.07*fbm(22,5)); i=mixc(i,flat(0xc9bfa6),smooth(.60,.78,fbm((5,5,5),9,4))*.5); L=np.arcsin(np.clip(Z,-1,1)); i=mixc(i,flat(0x9d9582),seam(np.abs(Y),.006)*(np.abs(Z)>.2)*.5); i=lum(i,1-.22*np.exp(-((np.abs(L)-.20)/.02)**2)); i=lum(i,1-.45*seam(np.abs(L),.010))
    for r,(q,n) in enumerate(((.045,74),(.095,74),(.150,74))):
        for s in (1,-1): t=(np.arctan2(Y,X)/(2*np.pi)*n+r*.5+(s>0)*.5+s*(L-s*q)*2.2)%1; dash=smooth(.12,.22,t)*(1-smooth(.74,.86,t))*seam(np.abs(L-s*q),.0165,.35); i=mixc(i,flat(0x1d5a3e)*(.86+.2*smooth(.2,.5,t))[...,None],dash)
    return i
def gubbara():
    k=1-.16*smooth(.35,1.,v)-.22*smooth(.86,1.,v); i=flat(0xffffff)*(k*(.985+.03*fbm(2,3)))[...,None]; return i
F=dict(safed=safed,gubbara=gubbara,beach=beach,football=football,basket=basket,tennis=tennis,leather=leather)
if __name__=='__main__':
    os.makedirs('skins',exist_ok=True)
    for n in sys.argv[1:] or F: Image.fromarray((np.clip(F[n](),0,1)*255).astype(np.uint8)).save(f'skins/{n}.png')

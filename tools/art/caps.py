# paints the inside of cut fruit as a round picture (512 px); the edge of the disc is the skin
import numpy as np, sys, os
from PIL import Image
N=640; rng=np.random.default_rng(5); y,x=np.mgrid[0:N,0:N].astype(np.float32); u=(x+.5)/N*2-1; v=1-(y+.5)/N*2; r=np.hypot(u,v); a=np.arctan2(v,u)
hexc=lambda h:np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255
def smooth(e0,e1,t): t=np.clip((t-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def noise(sx,sy=None,seed=1):
    """soft noise, sx x sy cells"""
    sy=sy or sx; g=np.random.default_rng(seed).random((sy+2,sx+2)).astype(np.float32); im=Image.fromarray((g*255).astype(np.uint8)).resize((int(N*(sx+2)/sx),int(N*(sy+2)/sy)),Image.BICUBIC); q=np.asarray(im).astype(np.float32)/255; return q[N//sy//2:N//sy//2+N,N//sx//2:N//sx//2+N][:N,:N]
def polar(na,nr,seed=1):
    """noise in rings and rays: na cells around, nr from the middle to the edge"""
    g=np.random.default_rng(seed).random((nr+1,na)).astype(np.float32); ai=((a+np.pi)/(2*np.pi)*na)%na; ri=np.clip(r,0,1)*nr*.999; a0=ai.astype(int)%na; r0=ri.astype(int); fa=ai-np.floor(ai); fr=ri-r0; fa=fa*fa*(3-2*fa); fr=fr*fr*(3-2*fr); a1=(a0+1)%na; r1=np.minimum(r0+1,nr)
    return (g[r0,a0]*(1-fa)+g[r0,a1]*fa)*(1-fr)+(g[r1,a0]*(1-fa)+g[r1,a1]*fa)*fr
def mixc(A,B,t): return A*(1-t[...,None])+B*t[...,None]
def flat(c): return np.ones((N,N,3),np.float32)*hexc(c)
def ring(img,c,r0,r1,soft=.012): return mixc(img,hexc(c),smooth(r0-soft,r0+soft,r)*(1-smooth(r1-soft,r1+soft,r)))
def seed(img,cx,cy,rot,L,W,c,hi=.55,tip=.6):
    """a drop-shaped seed pointing along rot"""
    dx,dy=u-cx,v-cy; p=dx*np.cos(rot)+dy*np.sin(rot); q=-dx*np.sin(rot)+dy*np.cos(rot); w=W*(1-tip*np.clip(p/L*.5+.5,0,1)); e=np.hypot(p/L,q/np.maximum(w,1e-3)); m=1-smooth(.86,1.06,e); sh=1-smooth(.9,1.5,np.hypot((p-.006)/L,(q+.010)/np.maximum(w,1e-3))); img=mixc(img,img*.62,sh*.6); img=mixc(img,hexc(c),m); h=np.exp(-(((p+.15*L)/(.35*L))**2+((q-.3*W)/(.22*W))**2)); return mixc(img,np.array([1,1,1],np.float32),h*m*hi)
def grain(img,k,n): return np.clip(img*(1+(n[...,None]-.5)*k),0,1)
def tarbooz():
    i=mixc(flat(0xd9121f),hexc(0xf2414a),1-smooth(.0,.75,r)); i=grain(i,.34,polar(70,9,2)); i=grain(i,.22,noise(60,60,3)); i=mixc(i,hexc(0xf7a7a0),smooth(.80,.875,r)); i=mixc(i,hexc(0xf4f3d6),smooth(.862,.892,r)); i=mixc(i,hexc(0xbfd98a),smooth(.915,.95,r)); i=mixc(i,hexc(0x2a6a28),smooth(.955,.975,r))
    for k in range(13): an=k*2*np.pi/13+rng.uniform(-.13,.13); rr=rng.uniform(.46,.70) if k%2 else rng.uniform(.34,.6); i=seed(i,rr*np.cos(an),rr*np.sin(an),an+np.pi,.062,.040,0x17100d)
    return i
def citrus(n,skin,pith,f0,f1,mem,core=.085,sd=4):
    i=flat(pith); ph=(a/(2*np.pi)*n+.3)%1; off=np.abs(ph-.5)*2; edge=(1-off)*np.pi/n*np.maximum(r,.02)
    cell=smooth(.010,.030,edge)*(1-smooth(.838,.868,r+.03*off**6))*smooth(core,core+.05,r)
    f=mixc(flat(f1),hexc(f0),smooth(.15,.8,r)); f=grain(f,.55,polar(150,7,sd)); f=grain(f,.30,polar(80,13,sd+1)); f=mixc(f,hexc(0xffffff),np.clip(polar(110,9,sd+2)-.78,0,1)*1.5); i=mixc(i,f,cell); i=mixc(i,hexc(mem),(1-smooth(.0,core,r))*.6); i=mixc(i,hexc(skin),smooth(.925,.95,r)); return i
def santra(): return citrus(10,0xff8412,0xffe9c4,0xff8a08,0xffa52c,0xfff2d8)
def nimbu(): return citrus(9,0xf7d51d,0xfbf6cf,0xf3dc55,0xfbec94,0xfffbe0,.07,9)
def kiwi():
    i=mixc(flat(0x5c9c17),hexc(0x9bd13c),1-smooth(.2,.9,r)); i=mixc(i,hexc(0xc6e67a),np.clip(polar(64,2,5)-.45,0,1)*1.3*smooth(.2,.35,r)*(1-smooth(.62,.86,r))); i=grain(i,.2,noise(70,70,8)); rc=np.hypot(u/1.05,v/.92); i=mixc(i,hexc(0xf3f2c8),1-smooth(.15,.225,rc))
    for k in range(40): an=k*2*np.pi/40+rng.uniform(-.05,.05); rr=rng.uniform(.29,.44); i=seed(i,rr*np.cos(an),rr*np.sin(an),an+np.pi,.036,.019,0x15120e,.4)
    i=mixc(i,hexc(0x7fb02c),smooth(.90,.94,r)); return mixc(i,hexc(0x6b4a22),smooth(.965,.98,r))
def seb():
    i=mixc(flat(0xfff3cf),hexc(0xf6e7a8),smooth(.35,.9,r)); i=grain(i,.10,noise(40,40,4)); rc=np.hypot(u/.30,(v+.02)/.40); line=np.exp(-((rc-1)/.07)**2); i=mixc(i,hexc(0xd9cf86),line*.65); i=mixc(i,hexc(0xf1ecb8),(1-smooth(.5,1.,rc))*.7)
    for s in (-1,1):
        q=np.hypot((u-s*.105)/.075,(v+.02)/.17); i=mixc(i,hexc(0xe0cf95),(1-smooth(.8,1.05,q))); i=seed(i,s*.10,-.04,np.pi/2+s*.12,.10,.046,0x5b2c12)
    i=mixc(i,hexc(0xd8c983),np.exp(-(u/.012)**2)*smooth(.38,.5,v)*.8); return mixc(i,hexc(0xb01c1c),smooth(.965,.985,r))
def aam():
    i=mixc(flat(0xff9c0c),hexc(0xffc02e),smooth(.3,.85,r)); i=grain(i,.18,noise(50,50,5)); i=grain(i,.18,polar(90,5,6)); rc=np.hypot(u/.34,v/.62); i=mixc(i,hexc(0xffb63c),1-smooth(.95,1.25,rc)); g=mixc(flat(0xf1dca2),hexc(0xd9b56a),smooth(.4,1.,rc)); g=grain(g,.35,noise(14,90,7)); i=mixc(i,g,1-smooth(.92,1.0,rc)); return mixc(i,hexc(0xe08a14),smooth(.955,.985,r))
def nariyal():
    i=flat(0xfbf8ec); i=grain(i,.05,noise(40,40,3)); i=mixc(i,hexc(0xe9e5d6),1-smooth(.60,.70,r)); i=mixc(i,hexc(0x6b4322),smooth(.905,.925,r)); return grain(i,.3,np.where(r>.91,polar(160,30,2),.5))
def amrood():
    i=mixc(flat(0xf4637a),hexc(0xffd9cf),smooth(.40,.72,r)); i=mixc(i,hexc(0xfdf5df),smooth(.66,.86,r)); i=grain(i,.16,noise(60,60,3))
    for k in range(120): an=rng.uniform(0,2*np.pi); rr=.56*np.sqrt(rng.uniform(.10,1)); i=seed(i,rr*np.cos(an),rr*np.sin(an),rng.uniform(0,6),.026,.020,0xf7e3b0,.5,.2)
    i=mixc(i,hexc(0xc9dc7c),smooth(.92,.95,r)); return mixc(i,hexc(0x7fae3a),smooth(.965,.985,r))
def papita():
    i=mixc(flat(0xff7a22),hexc(0xffa03c),smooth(.45,.92,r)); i=grain(i,.16,noise(50,50,3)); i=grain(i,.12,polar(80,5,4)); rc=np.hypot(u/.40,v/.62)*(1+.05*np.cos(5*a)); i=mixc(i,hexc(0xffc07a),np.exp(-((rc-1.03)/.07)**2)*.8); i=mixc(i,hexc(0xb34a12),1-smooth(.93,1.0,rc))
    P=[(rng.uniform(-.34,.34),rng.uniform(-.56,.56)) for _ in range(150)]
    for cx,cy in P:
        if np.hypot(cx/.36,cy/.57)<1: i=seed(i,cx,cy,rng.uniform(0,6),.052,.044,0x1d1a18,.7,.1)
    i=mixc(i,hexc(0xf0c04a),smooth(.93,.955,r)); return mixc(i,hexc(0x8aa63a),smooth(.97,.988,r))
def tamatar():
    i=mixc(flat(0xe2301d),hexc(0xf4604a),1-smooth(.0,.9,r)); i=grain(i,.16,noise(60,60,3)); n=5; ph=((a/(2*np.pi)*n+.1)%1-.5)*2; w=np.abs(ph)*np.pi/n*r; g=smooth(.0,.06,np.pi/n*r-w-.055)*smooth(.24,.32,r)*(1-smooth(.76,.82,r+.05*ph**4)); gel=mixc(flat(0xd8431a),hexc(0xf08a2c),noise(16,16,5)); i=mixc(i,gel,g); i=mixc(i,hexc(0x9c1408),g*(1-smooth(.0,.05,np.pi/n*r-w-.075))*.5)
    for k in range(n):
        for j in range(11): an=((k+.4)+rng.uniform(-.30,.30))*2*np.pi/n; rr=rng.uniform(.38,.70); i=seed(i,rr*np.cos(an),rr*np.sin(an),rng.uniform(0,6),.036,.026,0xf6dc9a,.5,.3)
    i=mixc(i,hexc(0xffb09a),(1-smooth(.05,.2,r))*.7); return mixc(i,hexc(0xc41810),smooth(.955,.98,r))
def anar():
    pts=[]; 
    while len(pts)<330:
        p=rng.uniform(-.9,.9,2)
        if np.hypot(*p)<.88 and all(np.hypot(p[0]-q[0],p[1]-q[1])>.072 for q in pts): pts.append(p)
        elif rng.random()<.0008: break
    d1=np.full((N,N),9.,np.float32); d2=d1.copy(); idx=np.zeros((N,N),int)
    for k,(cx,cy) in enumerate(pts): d=np.hypot(u-cx,v-cy); c=d<d1; d2=np.where(c,d1,np.minimum(d2,d)); idx=np.where(c,k,idx); d1=np.where(c,d,d1)
    gap=d2-d1; j=rng.random(len(pts))[idx]; ar=mixc(flat(0xb00822),hexc(0xef2a48),j); ar=ar*(1-.45*smooth(.015,.055,d1))[...,None]; P=np.array(pts)[idx]; hl=np.exp(-(((u-P[...,0]+.012)/.013)**2+((v-P[...,1]-.014)/.011)**2)); ar=mixc(ar,np.array([1,1,1],np.float32),hl*.85)
    i=flat(0xf7dfae); i=mixc(i,ar,smooth(.006,.018,gap)); n=6; ph=np.abs(((a/(2*np.pi)*n+.2)%1-.5)*2); w=(1-ph)*np.pi/n*r; i=mixc(i,hexc(0xf9e6bd),(1-smooth(.014,.034,w+.012*(polar(40,8,3)-.5)))); i=mixc(i,hexc(0xf9e6bd),1-smooth(.05,.11,r)); i=mixc(i,hexc(0xfbe9c4),smooth(.862,.885,r)); return mixc(i,hexc(0xb5182a),smooth(.945,.965,r))
def mirchi():
    i=mixc(flat(0xffb27a),hexc(0xf4622c),smooth(.3,.78,r)); i=grain(i,.2,noise(20,20,3)); i=mixc(i,hexc(0xd8180e),smooth(.72,.80,r)); i=mixc(i,hexc(0xffe2b0),1-smooth(.2,.3,r))
    for k in range(9): an=k*.698; i=seed(i,.47*np.cos(an),.47*np.sin(an),an,.15,.12,0xf8dc9c,.6,.2)
    return i
def kela():
    i=mixc(flat(0xfff3cf),hexc(0xfbe6a6),smooth(.2,.8,r)); i=grain(i,.14,polar(60,6,3)); i=grain(i,.10,noise(50,50,3)); t=np.abs(((a/(2*np.pi)*3+.2)%1-.5)*2)
    i=mixc(i,hexc(0xe9cf86),np.exp(-((1-t)/.05)**2)*smooth(.05,.2,r)*(1-smooth(.35,.5,r))*.8); i=mixc(i,hexc(0xe2c57a),1-smooth(.04,.09,r))
    for k in range(18): an=k*2*np.pi/18+rng.uniform(-.1,.1); rr=rng.uniform(.17,.33); i=seed(i,rr*np.cos(an),rr*np.sin(an),an,.022,.014,0x5a4020,.3)
    i=mixc(i,hexc(0xf6d98a),np.exp(-((r-.60)/.05)**2)*.5); i=mixc(i,hexc(0xfff6d8),smooth(.80,.84,r)); return mixc(i,hexc(0xf2c21a),smooth(.90,.93,r))
os.makedirs('caps',exist_ok=True); F=dict(tarbooz=tarbooz,santra=santra,nimbu=nimbu,kiwi=kiwi,seb=seb,aam=aam,nariyal=nariyal,amrood=amrood,papita=papita,tamatar=tamatar,anar=anar,mirchi=mirchi,kela=kela)
for n in sys.argv[1:] or F: Image.fromarray((np.clip(F[n](),0,1)*255).astype(np.uint8)).save(f'caps/{n}.png')

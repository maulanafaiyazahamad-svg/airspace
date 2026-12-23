# paints the skins of the fruit, unrolled: across = once around (seam where the fruit is cut), down = from the stem to the bottom
import numpy as np, sys, os
from PIL import Image
W,H,PAD=496,240,8
u=((np.arange(-PAD,W+PAD)+.5)/W)[None,:].repeat(H+2*PAD,0).astype(np.float32); v=np.clip(((np.arange(-PAD,H+PAD)+.5)/H),.002,.998)[:,None].repeat(W+2*PAD,1).astype(np.float32)
b=(u-.25)*2*np.pi; a=v*np.pi; X=np.sin(a)*np.cos(b); Y=np.sin(a)*np.sin(b); Z=np.cos(a)
hexc=lambda h:np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255
def smooth(e0,e1,t): t=np.clip((t-e0)/(e1-e0),0,1); return t*t*(3-2*t)
LAT=np.random.default_rng(7).random((32,32,32)).astype(np.float32)
def noise(f,o=0,p=(X,Y,Z)):
    """soft noise in space, so that it has no seam; f = how fine (one number, or one for each direction)"""
    fx,fy,fz=(f,f,f) if np.isscalar(f) else f; q=[p[0]*fx+o*3.7+40,p[1]*fy+o*1.9+40,p[2]*fz+o*5.3+40]; i=[np.floor(c).astype(int) for c in q]; t=[c-j for c,j in zip(q,i)]; t=[c*c*(3-2*c) for c in t]; r=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1): r=r+LAT[(i[0]+dx)%32,(i[1]+dy)%32,(i[2]+dz)%32]*(t[0] if dx else 1-t[0])*(t[1] if dy else 1-t[1])*(t[2] if dz else 1-t[2])
    return r
def fbm(f,o=0,n=4,p=(X,Y,Z)):
    r=0; k=1; s=0
    for j in range(n): g=[c*2**j for c in f] if not np.isscalar(f) else f*2**j; r=r+noise(g,o+j*7,p)*k; s+=k; k*=.5
    return r/s
def cells(f,o=0,p=(X,Y,Z),jit=.8):
    """distance to the nearest of many scattered points: pores, dots"""
    q=[p[0]*f+o*2.3+50,p[1]*f+o*4.1+50,p[2]*f+o*1.3+50]; i=[np.floor(c).astype(int) for c in q]; best=np.full(X.shape,9.,np.float32); who=np.zeros(X.shape,np.float32)
    for dx in (-1,0,1):
        for dy in (-1,0,1):
            for dz in (-1,0,1):
                c=[(i[0]+dx),(i[1]+dy),(i[2]+dz)]; h=LAT[c[0]%32,c[1]%32,c[2]%32]; h2=LAT[(c[1]+5)%32,(c[2]+9)%32,(c[0]+3)%32]; h3=LAT[(c[2]+11)%32,(c[0]+7)%32,(c[1]+13)%32]; d=np.sqrt((c[0]+.5+(h-.5)*jit-q[0])**2+(c[1]+.5+(h2-.5)*jit-q[1])**2+(c[2]+.5+(h3-.5)*jit-q[2])**2); m=d<best; best=np.where(m,d,best); who=np.where(m,h,who)
    return best,who
def mixc(A,B,t): return A*(1-t[...,None])+B*t[...,None]
def flat(c): return np.ones(X.shape+(3,),np.float32)*hexc(c)
def scale(i,m): return np.clip(i*m[...,None],0,1)
def dots(i,c,f,r,amount,o=0,some=1.):
    d,w=cells(f,o); return mixc(i,hexc(c),(1-smooth(r*.5,r,d))*amount*(w<some))
def pole(c,i,r,top=True,soft=.35,wob=0,k=1.): t=(a if top else np.pi-a)+wob; return mixc(i,hexc(c),(1-smooth(r*(1-soft),r*(1+soft),t))*k)
def tarbooz():
    w=(fbm(3.2,1)-.5)*1.5+(fbm(9,2)-.5)*.75; s=.5+.5*np.cos(9*b+w*2.6*np.sin(a)**.5); band=smooth(.50,.72,s+(noise(24,4)-.5)*.40); vein=smooth(.60,.74,fbm((9,9,5),9,4))
    dark=mixc(flat(0x123f1b),hexc(0x1c5a26),fbm(5,3)); dark=mixc(dark,hexc(0x2c7434),vein*.55); lite=mixc(flat(0x6fa548),hexc(0xa5c86a),fbm(6,5)); lite=mixc(lite,hexc(0x3c7a34),smooth(.55,.72,fbm(16,11,3))*.7)
    i=mixc(dark,lite,band*(1-(1-smooth(.10,.34,np.minimum(a,np.pi-a)))*.7)); i=pole(0xc9c06a,i,.55,False,.5,(fbm(4,8)-.5)*.5,.55); return pole(0x6b6a35,i,.09)
def citrus(c0,c1,c2,pore,f,o,navel):
    i=mixc(flat(c0),hexc(c1),smooth(.3,.75,fbm(3,o))); i=mixc(i,hexc(c2),smooth(.55,.85,fbm(2,o+4))*.5); d,w=cells(f,o); i=mixc(i,hexc(pore),(1-smooth(.12,.36,d))*.62); i=mixc(i,hexc(c2),smooth(.55,.8,d)*.35); i=pole(navel,i,.13,True,.45,(.5+.5*np.cos(5*b))*-.05,.9); return pole(navel,i,.07,False,.5,0,.6)
def santra(): return citrus(0xff8a0c,0xfb7506,0xffa52e,0xd95c00,19,3,0x6f7a2c)
def nimbu(): return citrus(0xfbdc1e,0xf3c808,0xffea58,0xd8a800,15,5,0x9aa22c)
def kiwi():
    i=mixc(flat(0x8a6a38),hexc(0x5f431c),fbm(4,2)); s=fbm((26,26,7),3,3); i=mixc(i,hexc(0xb5925a),smooth(.50,.70,s)*.75); i=mixc(i,hexc(0x3d2a12),smooth(.52,.36,s)*.7); i=pole(0x2e2110,i,.13,True,.5); return pole(0x3a2812,i,.10,False,.5)
def seb():
    st=fbm((13,13,1.6),2,4); i=mixc(flat(0xb40c16),hexc(0xd8242a),smooth(.35,.7,st)); lo=noise(1.7,6); i=mixc(i,hexc(0xf3a63c),smooth(.56,.80,st*.55+lo*.55)*.80); i=mixc(i,hexc(0x8d0711),smooth(.5,.3,st)*.5); i=dots(i,0xf7d9a4,10,.10,.75,3); i=pole(0xd9b24a,i,.42,True,.55,(st-.5)*.7,.85); i=pole(0x7a6a2a,i,.16,True,.5); return pole(0x5a3a1c,i,.11,False,.5)
def aam():
    i=mixc(flat(0xffb71e),hexc(0xff9c12),smooth(.3,.8,fbm(2.4,2))); sun=np.sqrt((X+.62)**2+(Y+.55)**2+(Z-.55)**2); i=mixc(i,hexc(0xe2401c),(1-smooth(.25,1.25,sun+(fbm(5,5)-.5)*.35))*.88); i=mixc(i,hexc(0xf47a1a),(1-smooth(.7,1.7,sun))*.45); i=dots(i,0xffe7a0,17,.13,.65,4,.6); return pole(0x8a8a2c,i,.17,True,.7,0,.8)
def nariyal():
    s=fbm((20,20,1.5),2,4); f=np.sin(b*70+(fbm(5,3)-.5)*9)*.5+.5; i=mixc(flat(0x5b3a1e),hexc(0x3a2412),smooth(.6,.35,s)); i=mixc(i,hexc(0xa87b46),smooth(.52,.74,s)*.85); i=mixc(i,hexc(0xc79a62),smooth(.80,1.,f)*smooth(.45,.65,fbm((9,9,3),9,3))*.7); i=mixc(i,hexc(0x2c1a0c),smooth(.2,.0,f)*.45)
    for k in range(3): d=np.hypot((a-.27)*1.,((b-k*2.094-.5+np.pi)%(2*np.pi)-np.pi)*np.sin(a)); i=mixc(i,hexc(0x24140a),1-smooth(.05,.085,d)); i=mixc(i,hexc(0x8d6336),(1-smooth(.02,.04,np.abs(d-.10)))*.8)
    return i
def amrood():
    i=mixc(flat(0xa9cf52),hexc(0x87b83a),smooth(.3,.75,fbm(3,2))); i=mixc(i,hexc(0xd6df78),smooth(.55,.8,fbm(2,7))*.8); d,w=cells(7,3); i=scale(i,1.05-.24*(1-smooth(.1,.55,d))); i=dots(i,0x6c8c2c,15,.14,.6,5,.5); i=pole(0x5b5a2a,i,.13,False,.5,(.5+.5*np.cos(5*b))*-.05); return pole(0x5a6a26,i,.10)
def papita():
    g=fbm(2.6,3); i=mixc(flat(0xffab1e),hexc(0xf98a12),smooth(.35,.75,g)); i=mixc(i,hexc(0x6f9f34),smooth(.12,.62,(Z*.5+.5)*.9+(g-.5)*1.0-.38)*.95); i=mixc(i,hexc(0x4f842e),smooth(.55,.95,(Z*.5+.5)*.9+(fbm(6,5)-.5)*.8-.15)*.7); i=scale(i,1-.10*(.5+.5*np.cos(5*b))); i=dots(i,0xf6d989,14,.12,.4,6,.35); return pole(0x6a7434,i,.10)
def tamatar():
    i=mixc(flat(0xe3200e),hexc(0xc8140a),smooth(.3,.8,fbm(2.5,3))); i=mixc(i,hexc(0xf2591e),smooth(.9,.25,a)*.55*(.6+.4*np.cos(5*b+.4))); i=dots(i,0xf6b04a,22,.12,.35,2,.6); i=pole(0xb7a02c,i,.20,True,.6,0,.6); return pole(0x8a3a10,i,.05,False)
def anar():
    n=fbm(3,4); i=mixc(flat(0xb5122a),hexc(0x8f0c22),smooth(.35,.7,fbm(5,2))); i=mixc(i,hexc(0xe0803a),smooth(.55,.80,n)*.75); i=mixc(i,hexc(0xd93a3c),smooth(.45,.7,fbm(7,8))*.5); i=dots(i,0x7a2a18,13,.13,.6,5,.55); i=dots(i,0xf0c07a,18,.10,.5,9,.4); return pole(0x7d3a1c,i,.09,False,.5)
# long ones: down = along the length, across = once around
Lx,Ly,Lz=np.cos(b),np.sin(b),v*6
def kela():
    p=(Lx,Ly,Lz); i=mixc(flat(0xffd52a),hexc(0xf6c014),smooth(.35,.75,fbm(2.2,3,4,p))); e=.5+.5*np.cos(5*b); i=mixc(i,hexc(0xe2a90e),smooth(.86,1.,e)*.55); d,w=cells(5.5,4,p); i=mixc(i,hexc(0x7a4a12),(1-smooth(.05,.15+.12*w,d))*.75*(w<.5)); i=mixc(i,hexc(0x9a6a1c),smooth(.52,.72,fbm((9,9,1.2),6,3,p))*.35); i=mixc(i,hexc(0xb7bf3a),smooth(.16,.05,v)*.8); i=mixc(i,hexc(0x8a7a34),smooth(.045,.015,v)*.9); return mixc(i,hexc(0x3a2712),smooth(.955,.985,v))
def mirchi():
    p=(Lx,Ly,Lz); i=mixc(flat(0xd90f10),hexc(0xb30709),smooth(.35,.75,fbm(1.6,3,4,p))); i=mixc(i,hexc(0xf23a1c),smooth(.55,.8,fbm((3,3,.6),8,3,p))*.6); return mixc(i,hexc(0x8f0508),smooth(.9,1.,v)*.6)
F=dict(tarbooz=tarbooz,santra=santra,nimbu=nimbu,kiwi=kiwi,seb=seb,aam=aam,nariyal=nariyal,amrood=amrood,papita=papita,tamatar=tamatar,anar=anar,kela=kela,mirchi=mirchi)
if __name__=='__main__':
    os.makedirs('skins',exist_ok=True)
    for n in sys.argv[1:] or F: Image.fromarray((np.clip(F[n](),0,1)*255).astype(np.uint8)).save(f'skins/{n}.png')

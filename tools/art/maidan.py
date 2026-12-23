# the cricket ground at night, seen from behind the batsman: stands full of people, grass, pitch. It gets see-through towards the bottom, where the player's own hand is
# python maidan.py <out.webp> <quality> [height in px]. The numbers of the view (HY, F, HC, ZT) are the same as in js/games/cricket.js
import sys, os
from skins import noise, fbm, hexc, smooth
import numpy as np
from PIL import Image, ImageFilter
out,q=sys.argv[1],int(sys.argv[2]); HP=int(sys.argv[3]) if len(sys.argv)>3 else 1280
TOP,WIDE=.10,.62; HY,F,HC=.30,.80,1.55                      # everything in parts of the screen's height ; HY horizon, F lens, HC height of the eyes in m
WP=round(HP*WIDE/(1-TOP)/4)*4; x=((np.arange(WP)+.5)/WP-.5)*WIDE; y=TOP+(np.arange(HP)+.5)/HP*(1-TOP); x,y=np.meshgrid(x.astype(np.float32),y.astype(np.float32)); rng=np.random.default_rng(4)
C=lambda h:np.ones(x.shape+(3,),np.float32)*hexc(h); mix=lambda A,B,t:A*(1-t[...,None])+B*t[...,None]; band=lambda v,a,b,s:smooth(a-s,a+s,v)*(1-smooth(b-s,b+s,v))
th=np.arctan2(x,F); ring=lambda R:(11*np.cos(th)+np.sqrt(R*R-(11*np.sin(th))**2))*np.cos(th)       # how far a round wall is, in every direction
# ---- grass
Z=np.where(y>HY+1e-4,F*HC/np.maximum(y-HY,1e-4),1e4); Z=np.minimum(Z,400); X=x*Z/F; px=Z*Z/(F*HC)*(1-TOP)/HP      # px: how many metres one picture row covers here
near=lambda size:np.clip(size/np.maximum(px,1e-6)*.6,0,1)                                            # details too small to be seen are left out
r=np.sqrt(X**2+(Z-11)**2); s=np.sin((Z-1.2)/4.6*np.pi); stripe=smooth(-.25,.25,s)*near(3.)+.5*(1-near(3.)); g=mix(C(0x2a6b34),C(0x43893f),stripe)
tex=(fbm(7.,2,3,(X,Z*.6,X*0))-.5)*near(.3)+(fbm(38.,5,2,(X,Z*.35,X*0))-.5)*near(.05)*1.1+(fbm(.5,9,3,(X,Z,X*0))-.5)*.5; g=g*(1+tex*.42)[...,None]
g=mix(g,C(0x1b4a2a),smooth(50.2,50.8,r)); g=mix(g,C(0xf5f5f0),band(r,49.55,50.2,.12)*np.clip(near(1.2)*1.4,0,1)*.95)
# ---- pitch
hw=.62; ed=(fbm(5.,11,3,(X,Z,X*0))-.5)*.10; P=1-smooth(hw-.05,hw+.03,np.abs(X)+ed); P*=1-smooth(18.9,19.5,Z+ed*3); c=mix(C(0xbfa273),C(0xd6bd8c),fbm(2.2,3,4,(X*1.6,Z*.7,X*0))); c=mix(c,C(0x9c7b48),smooth(.50,.80,fbm((3.4,1.4,1.),17,4,(X,Z,X*0)))*.55)
c=mix(c,C(0x8a9a4a),smooth(.55,.75,fbm((6.,2.2,1.),23,3,(X,Z,X*0)))*.30+.35*smooth(hw-.22,hw,np.abs(X))); c=c*(1+(fbm(46.,31,2,(X,Z*.5,X*0))-.5)*.35*near(.04))[...,None]
n1,n2=fbm(4.2,41,4,(X,Z*.55,X*0)),fbm(4.2,47,4,(X+9,Z*.55,X*0)); crack=np.maximum(1-smooth(.0,.012,np.abs(n1-.5)),1-smooth(0,.012,np.abs(n2-.5)))*near(.06)*smooth(.42,.6,fbm(.9,51,2,(X,Z,X*0)))*smooth(3.6,6.5,Z); c=c*(1-.30*crack)[...,None]
for a,b,d in ((-.17,3.55,.24),(.20,3.35,.20),(.10,16.6,.3)): c=c*(1-.24*np.exp(-(((X-a)/d)**2+((Z-b)/(d*2.1))**2))*(.6+.8*fbm(9.,61,2,(X,Z,X*0))))[...,None]       # worn by feet
f=mix(g,c,P); w=.028; chalk=.90+.18*(fbm(24.,71,2,(X,Z,X*0))-.5)
L=np.maximum.reduce([band(Z,2.98,2.98+2*w,.008)*(np.abs(X)<.98),band(Z,1.90,1.90+1.4*w,.008)*(np.abs(X)<.66),band(np.abs(X),.70,.70+1.3*w,.006)*(Z<3.0)]); far=np.maximum(band(Z,17.0,17.35,.08)*(np.abs(X)<1.0),band(Z,18.5,18.8,.08)*(np.abs(X)<.75))*.7; f=mix(f,C(0xffffff)*chalk[...,None],np.clip(np.maximum(L*.93,far),0,1))
f*=(1.12-.36*smooth(3,30,np.abs(X))-.10*smooth(18,60,Z)+.16*np.exp(-((Z-9)/7)**2)*np.exp(-(X/3.2)**2))[...,None]
# ---- boards and stands
def wall(R): z=ring(R); return z, HC+(HY-y)*z/F, th*R                                              # distance, height above the ground, place along the wall
im=f; a=np.where(y>HY,1.,0.).astype(np.float32)
z,h,sx=wall(53.5); led=band(h,.0,1.15,.05); hue=(sx/9.)%1; col=np.where((np.floor(sx/9.)%3==0)[...,None],C(0x1d6bff),np.where((np.floor(sx/9.)%3==1)[...,None],C(0xff3d7a),C(0xffa51f))); col=col*(1.0+.5*smooth(.3,.5,hue)*(1-smooth(.5,.7,hue)))[...,None]
z2,h2,s2=wall(58.); roof=17.2; st=band(h2,1.0,roof,.10); row=.62; k=np.floor(h2/row); u=s2/.60+(k%2)*.5; i=np.floor(u); fx,fy=u-i,h2/row-k
rnd=lambda n:rng.random((64,512)).astype(np.float32)[np.clip(k,0,63).astype(int),(i.astype(int)+256)%512]
shirt=np.array([hexc(c) for c in (0x2b7de0,0x2b7de0,0x1c5fc4,0x1c5fc4,0xf2f2f2,0xffa030,0xe8e2d4,0xd8343a,0xffd23c,0x3fae58,0x7c4bd0,0xf07fb0)],np.float32)[(rnd(0)*12).astype(int)]; skin=np.array([hexc(c) for c in (0x8a5a3c,0xb27a52,0x6d4630)],np.float32)[(rnd(1)*3).astype(int)]
jx,jy=(rnd(2)-.5)*.24,(rnd(3)-.5)*.2; body=np.exp(-(((fx-.5-jx)/.30)**4+((fy-.30-jy)/.30)**4)); head=np.exp(-(((fx-.5-jx)/.155)**4+((fy-.76-jy)/.20)**4)); full=rnd(4)>.06
crowd=C(0x10141f); crowd=mix(crowd,shirt*(.45+.75*rnd(5))[...,None],body*full); crowd=mix(crowd,skin*(.7+.5*rnd(6))[...,None],head*full)
stair=(np.abs((s2/13.+.5)%1-.5)<.035); crowd=np.where(stair[...,None],C(0x59606e)*(.7+.3*(fy>.5))[...,None],crowd); gap=band(h2,8.0,9.5,.06); crowd=mix(crowd,C(0x0a0d16),gap); rib=band(h2,8.35,9.15,.05); pat=(s2/16.+.3)%1; crowd=mix(crowd,mix(C(0x12c8ff),C(0x7a3dff),smooth(.2,.8,np.abs(pat*2-1)))*1.25,rib)
crowd*=(.62+.38*smooth(1.,8.,h2)*(1-smooth(12.5,16.5,h2)))[...,None]*(1-.35*smooth(.16,.31,np.abs(x)))[...,None]; top=band(h2,16.1,roof,.06); crowd=mix(crowd,C(0xaab4c4)*(.55+.6*(np.abs((s2/3.)%1-.5)<.17))[...,None],top)
up=(y<=HY+F*(HC-1.0)/z2).astype(np.float32)*st; im=mix(im,crowd,up); a=np.maximum(a,up); im=mix(im,col*.86,led); a=np.maximum(a,led)
soft=np.asarray(Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(HP/1280*1.5))).astype(np.float32)/255; im=mix(im,soft,(y<HY+.004).astype(np.float32)); haze=np.exp(-((y-HY)/.05)**2)*.16; im=mix(im,C(0xbfe0ff),haze*a)
# ---- light and how much of the room is seen through
im*=(1.06-.30*smooth(.20,.34,np.abs(x)))[...,None]; see=1-.70*smooth(.46,.86,y); see=np.where(y<HY,.96,see); a*=see
z3,h3,_=wall(58.); a=np.maximum(a,0)
R=np.dstack([np.clip(im,0,1),np.clip(a,0,1)]); Image.fromarray((R*255).astype(np.uint8),'RGBA').save(out,'WEBP',quality=q,alpha_quality=80,method=6); print(WP,HP,os.path.getsize(out)//1024,'KB')

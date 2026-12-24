# what is printed on the board: base lines, arrows, the rosette. cm from the middle; 0 paper, 1 black, 2 red (as two masks in one picture)
import numpy as np
from PIL import Image
N=2960; HALF=37.0; c=(np.arange(N)+.5)/N*2*HALF-HALF; x,y=np.meshgrid(c.astype(np.float32),-c.astype(np.float32)); px=2*HALF/N
cov=lambda d:np.clip(.5-d/px,0,1)                                      # how much of a pixel a shape covers, from the distance to its edge
hyp=np.hypot
def seg(ax,ay,bx,by,w,X=x,Y=y):
    dx,dy=bx-ax,by-ay; t=np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy),0,1); return hyp(X-ax-dx*t,Y-ay-dy*t)-w/2
ring=lambda X,Y,r,w:np.abs(hyp(X,Y)-r)-w/2
def tri(X,Y,pts):
    d=None
    for (ax,ay),(bx,by) in zip(pts,pts[1:]+pts[:1]):
        l=np.hypot(bx-ax,by-ay); e=((X-ax)*(by-ay)-(Y-ay)*(bx-ax))/l; d=e if d is None else np.maximum(d,e)
    return d
B=np.full(x.shape,9.,np.float32); R=B.copy()
def black(d): np.minimum(B,d,out=B)
def red(d): np.minimum(R,d,out=R)
GAP=3.9; LINE=25.2; LONG=22.6                                         # the two base lines are a coin apart, the striker stands on both
for X,Y in ((x,y),(y,-x),(-x,-y),(-y,x)):                              # four sides
    black(seg(-LONG,-LINE-GAP/2,LONG,-LINE-GAP/2,.62,X,Y)); black(seg(-LONG,-LINE+GAP/2,LONG,-LINE+GAP/2,.27,X,Y))
    for s in (-1,1): black(ring(X-s*LONG,Y+LINE,GAP/2,.22)); red(hyp(X-s*LONG,Y+LINE)-GAP/2+.42)
    # the arrow to a pocket, along the diagonal
    u=(X+Y)/np.sqrt(2); v=(Y-X)/np.sqrt(2)                             # u along it, v across
    black(seg(15.2,0,40.2,0,.28,u,v)); black(tri(u,v,[(42.6,0),(39.6,1.05),(39.6,-1.05)]))
    a=np.degrees(np.arctan2(v,u-18.6)); q=ring(u-18.6,v,3.5,.24); q=np.where(np.abs(a)<143,9.,q)      # the loop at its foot, open towards the pocket
    for s in (-1,1):
        ex,ey=18.6+3.5*np.cos(np.radians(s*143)),3.5*np.sin(np.radians(s*143)); q=np.minimum(q,hyp(u-ex,v-ey)-.36)
    q2=ring(u-18.6,v,3.5,.24); q2=np.where((np.abs(a)>112)|(np.abs(a)<28),9.,q2); black(q2)
    for s in (-1,1): black(tri(u,s*v,[(18.6+3.5*np.cos(np.radians(112))-1.5,3.5*np.sin(np.radians(112))-.95),(18.6+3.5*np.cos(np.radians(112))+.25,3.5*np.sin(np.radians(112))-.62),(18.6+3.5*np.cos(np.radians(112))-.30,3.5*np.sin(np.radians(112))+.62)][::-1]))
    red(hyp(u-30.2,v)-.55); red(hyp(u-28.6,v)-.36); red(hyp(u-31.8,v)-.36)
# the middle: rings and a flower
r=hyp(x,y); th=np.arctan2(y,x)
black(np.abs(r-10.1)-.30); black(np.abs(r-9.35)-.08); black(np.abs(r-2.55)-.10); red(r-1.95)
def petals(n,r0,r1,wide,turn=0.):                                      # n leaves between two radii
    s=2*np.pi/n; a=(th-turn+s/2)%s-s/2; X=r*np.cos(a); Y=np.abs(r*np.sin(a)); m,h=(r0+r1)/2,(r1-r0)/2; R0=(h*h+wide*wide)/(2*wide); return hyp(X-m,Y+R0-wide)-R0
p=petals(8,2.9,9.05,1.32); red(p+.36); black(np.abs(p)-.09)
q=petals(8,4.6,9.05,.92,np.pi/8); q=np.maximum(q,-p-.02); black(q+.10)
for k in range(8):
    a=(k+.5)*np.pi/4; red(hyp(x-3.75*np.cos(a),y-3.75*np.sin(a))-.34)
out=np.dstack([cov(B)*255,cov(R)*(1-cov(B))*255,np.zeros_like(B)]).round().astype(np.uint8); Image.fromarray(out).save('out/print.png'); print(out.shape)
# to look at
w=np.asarray(Image.open('tex/white_maple_veneer.jpg').convert('RGB').resize((N,N))).astype(np.float32)/255; w=w*np.array([1.0,.90,.70]); k=out[...,:1]/255.; e=out[...,1:2]/255.
im=w*(1-k)+np.array([.10,.07,.06])*k; im=im*(1-e)+np.array([.66,.10,.08])*e; Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).resize((1100,1100),Image.LANCZOS).save('out/print_look.png')

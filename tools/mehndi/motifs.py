# What henna is made of: flowers, leaves, mangoes, nets, bands. All are drawn with pen.Hand.
from pen import *
from shapely.geometry import Polygon, LineString
from shapely import affinity
# ---------- a finger as a strip: t = 0 at its root, 1 at its very end ; s = -1..1 from its left to its right edge ----------
class Finger:
    def __init__(f,a,b,c,d,root=.46):
        A,B,C,D=P[a],P[b],P[c],P[d]; u=(D-C)/np.hypot(*(D-C)); e=0
        while inside(*(D+u*(e+1)))>0 and e<60: e+=1
        ax=even(catmull([A+(B-A)*root,B,C,D,D+u*e],20),1.5); n,t=normals(ax); f.ax=ax; f.L=length(ax); f.left=[]; f.right=[]
        for p,q in zip(ax,n):
            for side,lst in ((1,f.left),(-1,f.right)):
                k=0.
                while k<46 and inside(*(p+q*side*k))>0: k+=.5
                lst.append(k)
        f.left=nd.gaussian_filter1d(np.minimum(np.array(f.left),np.median(f.left)*1.25),6,mode='nearest'); f.right=nd.gaussian_filter1d(np.minimum(np.array(f.right),np.median(f.right)*1.25),6,mode='nearest'); f.n=n; f.t=t; f.half=float(np.median(f.left+f.right)/2)
    def at(f,t,s,bow=0.):
        """bow: how much a line across bulges towards the tip, in half widths (a finger is round)"""
        i=np.clip((np.asarray(t,float)+bow*(1-np.asarray(s,float)**2)*f.half/f.L)*(len(f.ax)-1),0,len(f.ax)-1); j=i.astype(int); w=np.where(np.asarray(s)<0,f.left[j],f.right[j]); return f.ax[j]+(f.ax[np.minimum(j+1,len(f.ax)-1)]-f.ax[j])*(i-j)[...,None]-f.n[j]*(np.asarray(s)*w)[...,None]
    def across(f,t,s0=-1.05,s1=1.05,bow=.3): s=np.linspace(s0,s1,18); return f.at(np.full(18,t),s,bow)
    def px(f,n): return n/f.L                       # so much of t are n units
FI=[Finger(5,6,7,8),Finger(9,10,11,12),Finger(13,14,15,16),Finger(17,18,19,20),Finger(2,3,3,4,.15) if False else Finger(1,2,3,4,.72)]          # first finger .. little finger, thumb
# ---------- on fingers ----------
def band(h,f,t,w=3.4,bow=.3): h.line(f.across(t,bow=bow),w)
def arches(h,f,t,n=4,height=9,w=3.,bow=.3,up=1,dots=0.,fill=False):
    """a row of small arches across a finger, with their feet at t"""
    for i in range(n):
        a,b=-1+2*i/n,-1+2*(i+1)/n; u=np.linspace(0,1,12); p=f.at(t+up*np.sin(u*pi)**.8*f.px(height),a+(b-a)*u,bow); h.line(p,w)
        if fill: h.line(f.at(t+up*np.sin(u*pi)*f.px(height*.45),a+(b-a)*u,bow),w*1.4)
        if dots: q=f.at(np.array([t+up*f.px(height+dots*2.2)]),np.array([(a+b)/2]),bow)[0]; h.dot(q[0],q[1],dots)
def dotrow(h,f,t,n=5,r=2.4,bow=.3):
    for s in np.linspace(-.8,.8,n): q=f.at(np.array([t]),np.array([s]),bow)[0]; h.dot(q[0],q[1],r)
def zigzag(h,f,t0,t1,n=4,w=3.,bow=.3):
    s=np.linspace(-1,1,2*n+1); t=np.where(np.arange(2*n+1)%2,t1,t0); u=np.linspace(0,2*n,16*n+1); h.line(f.at(np.interp(u,np.arange(2*n+1),t),np.interp(u,np.arange(2*n+1),s),bow),w)
def checks(h,f,t0,t1,n=3,w=2.4,dot=2.):
    """a net on a finger, with a dot in every hole"""
    m=max(2,round((t1-t0)*f.L/(f.half*2/n))); u=np.linspace(0,1,40)
    for d in (1,-1):
        for k in range(-n,m+1):
            a=np.array([[k+u_*n if d>0 else k+n-u_*n,u_*2-1] for u_ in u]); a=a[(a[:,0]>=0)&(a[:,0]<=m)]
            if len(a)>2: h.line(f.at(t0+a[:,0]/m*(t1-t0),a[:,1],.3),w)
    if dot:
        for i in range(m):
            for j in range(n): q=f.at(np.array([t0+(i+(.5 if True else 0))/m*(t1-t0)]),np.array([-1+2*(j+.5)/n]),.3)[0]; h.dot(q[0],q[1],dot) if (i+j)%1==0 else None
def sprig(h,f,t0,t1,n=5,w=3.,lean=48.):
    """a stem with pairs of leaves, along a finger; the leaves stay apart, or they run into one blot"""
    u=np.linspace(0,1,30); h.line(f.at(t0+(t1-t0)*u,np.zeros(30)),w*.9,(1,.5)); gap=(t1-t0)*f.L/n; L=min(f.half*.88,gap*1.45); a=math.radians(lean); half=min(L*.2,gap*.25)
    for i in range(n):
        t=t0+(t1-t0)*(i+.12)/n; k=1-.18*i/n
        for d in (-1,1): p=f.at(np.array([t+f.px(2.)]),np.array([d*2.5/f.half]))[0]; q=f.at(np.array([t+f.px(L*k*math.cos(a))]),np.array([d*L*k*math.sin(a)/f.half]))[0]; leaf(h,p,q,half/L,'fill',2.2)
    e=t1+f.px(1.); p,q=f.at(np.array([e,e+f.px(L*.62)]),np.zeros(2)); leaf(h,p,q,half/L*1.2,'fill',2.2)
def cap(h,f,t0,w=5.5,rim=True,to=None):
    """a fingertip filled with henna, up to its end (to = where to stop instead, on the back of the hand the nail stays free)"""
    if to is None: e=f.ax[-1]; u=f.t[-1]; A,B=f.at(np.array([t0]),np.array([-1.2]))[0],f.at(np.array([t0]),np.array([1.2]))[0]; S=np.linspace(t0,.97,12); L=f.at(S,np.full(12,-1.25)); R=f.at(S[::-1],np.full(12,1.25)); T=np.array([L[-1]+u*16,e+u*14,R[0]+u*16])
    else: S=np.linspace(t0,to,12); L=f.at(S,np.full(12,-1.25)); R=f.at(S[::-1],np.full(12,1.25)); T=f.across(to,-1.2,1.2,-.55)
    h.fill(np.concatenate([L,T,R,f.across(t0,1.2,-1.2)]),w)
    if rim: band(h,f,t0-f.px(8),3.); arches(h,f,t0-f.px(12),4,8,2.8,up=-1,dots=2.4)
# ---------- free pieces ----------
def circle(h,c,r,w=3.4,a0=0.,turn=1.): a=a0+np.linspace(0,2*pi*turn,max(16,int(r*1.4))); h.line(np.c_[c[0]+r*np.cos(a),c[1]+r*np.sin(a)],w)
def spiral(h,c,r,turns=2.2,w=3.,a0=0.,d=1): u=np.linspace(0,1,60); a=a0+d*u*turns*2*pi; h.line(np.c_[c[0]+r*u*np.cos(a),c[1]+r*u*np.sin(a)],w,(1,.6))
def crescent(h,a,b,bulge,w=9.,thin=.12):
    """a line that is thick in the middle and runs out at both ends"""
    a,b=np.asarray(a,float),np.asarray(b,float); d=b-a; n=np.array([d[1],-d[0]]); u=np.linspace(0,1,26)[:,None]; p=even(a+d*u+n*bulge*4*u*(1-u)); k=np.sin(np.linspace(0,pi,len(p))); h.S.append((h.lane,p,w*(thin+(1-thin)*k**.8),4))
def blade(a,b,fat=.3,lean=0.):
    """the outline of a leaf from a to b"""
    a,b=np.asarray(a,float),np.asarray(b,float); d=b-a; n=np.array([d[1],-d[0]]); u=np.linspace(0,1,24)[:,None]; k=np.sin(u**.8*pi)*fat; c=4*u*(1-u)*lean; return a+d*u+n*(k+c),a+d*u+n*(c-k)
def leaf(h,a,b,fat=.3,style='vein',w=3.,lean=0.):
    p,q=blade(a,b,fat,lean); o=np.concatenate([p,q[::-1]])
    if style=='fill': h.fill(o,max(3.,w*1.3)); return
    h.line(p,w,(.5,.7)); h.line(q[::-1],w,(.7,.5)); m=(p+q)/2; L=np.hypot(*(np.asarray(b)-a))
    if style=='vein':
        h.line(m[:20],w*.8,(1,.4)); 
        for i in range(4,20,4): h.line(np.array([m[i],p[min(23,i+3)]*.8+m[min(23,i+3)]*.2]),w*.7,(1,.4)); h.line(np.array([m[i],q[min(23,i+3)]*.8+m[min(23,i+3)]*.2]),w*.7,(1,.4))
    if style=='half':                                                         # one half dark, as henna artists shade
        h.fill(np.concatenate([p,m[::-1]]),max(3.,w*1.2))
    if style=='lines':
        for i in range(3,22,3): h.line(np.array([p[i],p[i]*.35+q[i]*.65]),w*.75,(1,.25))
def petals(h,c,r0,r1,n,w=3.6,a0=0.,fat=.92,inner=True,shade=True,dots=0.,point=0.,lanes=None):
    """a ring of petals between two radii"""
    base=h.lane
    for i in range(n):
        if lanes: h.on(lanes[i%len(lanes)])
        A=a0+2*pi*i/n; B=pi/n*fat; u=np.linspace(-1,1,28); k=(1-np.abs(u)**2.4)**.62; k=k+point*np.exp(-(u/.16)**2); rr=r0+(r1-r0)*k; aa=A+u*B; o=np.c_[c[0]+rr*np.cos(aa),c[1]+rr*np.sin(aa)]; h.line(o,w)
        if inner: k2=(1-np.abs(u)**2.4)**.62+point*.6*np.exp(-(u/.2)**2); r2=r0+(r1-r0)*k2*.62; a2=A+u*B*.62; h.line(np.c_[c[0]+r2*np.cos(a2),c[1]+r2*np.sin(a2)],w*.75)
        if shade:
            for v in np.linspace(-.42,.42,5): g=A+v*B; R=r0+(r1-r0)*(.5-.32*abs(v)); h.line(np.array([[c[0]+r0*np.cos(g),c[1]+r0*np.sin(g)],[c[0]+R*np.cos(g),c[1]+R*np.sin(g)]]),w*.8,(1,.2))
        if dots: g=A; h.dot(c[0]+(r1+dots*2.6)*np.cos(g),c[1]+(r1+dots*2.6)*np.sin(g),dots); g=A+pi/n; h.dot(c[0]+(r0+(r1-r0)*.62)*np.cos(g),c[1]+(r0+(r1-r0)*.62)*np.sin(g),dots*.8)
    h.on(base)
def ringdots(h,c,r,n,s=3.,a0=0.):
    for i in range(n): a=a0+2*pi*i/n; h.dot(c[0]+r*math.cos(a),c[1]+r*math.sin(a),s)
def rose(h,c,r,a0=0.,n=5,w=1.):
    """a full flower: a small spiral, then rows of thick curved petals"""
    spiral(h,c,r*.2,1.6,3.2*w,a0); circle(h,c,r*.27,3*w)
    for row,(r0,r1,m,wd) in enumerate(((.33,.52,n,7.),(.56,.80,n+2,9.))):
        for i in range(m):
            a=a0+row*.5+2*pi*i/m; b=pi/m*1.02; u=np.linspace(-1,1,26); k=np.sqrt(np.maximum(0,1-u*u)); rr=r*(r0+(r1-r0)*k); p=np.c_[c[0]+rr*np.cos(a+u*b),c[1]+rr*np.sin(a+u*b)]; q=even(p); h.S.append((h.lane,q,w*(2.2+(wd-2.2)*np.sin(np.linspace(0,pi,len(q)))**1.4*r/60),4))
            for v in (-.35,0,.35): g=a+v*b; h.line(np.array([[c[0]+r*(r0+.01)*np.cos(g),c[1]+r*(r0+.01)*np.sin(g)],[c[0]+r*(r0+(r1-r0)*.45)*np.cos(g),c[1]+r*(r0+(r1-r0)*.45)*np.sin(g)]]),2.2*w,(1,.3))
    m=n+2; 
    for i in range(m*2): a=a0+.5+pi*i/m; h.dot(c[0]+r*.93*math.cos(a),c[1]+r*.93*math.sin(a),2.6*w if i%2 else 3.4*w)
AMBI=np.array([(0,0),(-26,-14),(-40,-42),(-34,-72),(-10,-96),(18,-104),(40,-92),(44,-72),(32,-62),(24,-72),(27,-80)],float)   # half of a mango shape: from the foot up the left side to the curl
def mango(h,c,size,a=0.,flip=1,w=3.6,inside_='flower',scallop=True):
    """the mango of Indian patterns (paisley)"""
    k=size/110.; body=catmull(np.array([(6,2),(-24,-8),(-40,-36),(-36,-66),(-14,-92),(16,-104),(38,-96),(46,-78),(38,-64)],float),12); back=catmull(np.array([(38,-64),(24,-66),(26,-50),(34,-30),(28,-8),(6,2)],float),12); place=lambda p:rot(np.asarray(p,float)*[flip*k,k],a)+c
    h.line(place(body),w); h.line(place(back),w); g=Polygon(np.concatenate([body,back])); sm=g.buffer(-9)
    if not sm.is_empty: r=np.array((sm if sm.geom_type=='Polygon' else max(sm.geoms,key=lambda q:q.area)).exterior.coords); h.line(place(r),w*.75)
    if inside_=='flower':
        q=place([(-4,-38)])[0]; petals(h,q,6*k,19*k,6,2.8,a,inner=False,shade=False); h.dot(q[0],q[1],4*k); 
        for u,v in ((-8,-68),(6,-78),(-22,-56)): z=place([(u,v)])[0]; h.dot(z[0],z[1],2.8*k)
    if inside_=='drops':                                                      # a small spray that follows the bend of the shape
        st=place(catmull(np.array([(0,-10),(-10,-34),(-10,-62),(6,-82)],float),10)); h.line(st,2.6,(1,.5)); N,Tn=normals(st)
        for i,j in enumerate((5,12,19,26)):
            for d in (-1,1): leaf(h,st[j],st[j]+(Tn[j]*.62+N[j]*d*.78)*(15-1.6*i)*k,.2,'fill',2.)
    if scallop:
        r=np.concatenate([body,back]); o=np.array(Polygon(r).buffer(5).exterior.coords); L=length(o); n=int(L/15); q=even(o,L/n); N,_=normals(q); C=np.array([-4.,-50.]); 
        for i in range(len(q)-1):
            m=(q[i]+q[i+1])/2; out=(m-C)/np.hypot(*(m-C)); u=np.linspace(0,1,9)[:,None]; p=q[i]+(q[i+1]-q[i])*u+out*7*np.sin(u*pi); h.line(place(p),2.5)
            if i%2==0: z=place([m+out*12.5])[0]; h.dot(z[0],z[1],2.)
def vine(h,p,w=3.6,every=34,size=30,style=('fill','vein'),first=1,curl=True,taper=(1,.5)):
    """a winding stem with leaves to both sides"""
    p=even(p); h.line(p,w,taper); N,T=normals(p); L=length(p); n=int(L/every); 
    for i in range(1,n):
        j=int(i/n*(len(p)-1)); d=first*(1 if i%2 else -1); k=1-.25*i/n; dir=T[j]*.62+N[j]*d*.78; b=p[j]+dir*size*k; leaf(h,p[j],b,.3,style[i%len(style)],3.,lean=.10*d)
        if curl and i%2==0: c=p[j]-N[j]*d*size*.46*k+T[j]*8; spiral(h,c,8*k,1.5,2.4,0,d)
        elif curl: z=p[j]-N[j]*d*size*.42*k; h.dot(z[0],z[1],2.8); z=z+T[j]*9-N[j]*d*3; h.dot(z[0],z[1],2.)
def net(h,poly,step=17,w=2.3,a=pi/4,dot=2.2,border=0.):
    """jaali: a net inside a shape, with a dot in every hole"""
    g=Polygon(poly); c=np.array(g.centroid.coords[0]); R=max(np.hypot(*(np.asarray(poly)-c).T))+step; k=np.arange(-R,R+1,step)
    for d in (a,a+pi/2):
        u,v=np.array([math.cos(d),math.sin(d)]),np.array([-math.sin(d),math.cos(d)])
        for q in k:
            s=LineString([c+v*q-u*R,c+v*q+u*R]).intersection(g)
            for l in (s.geoms if hasattr(s,'geoms') else [s]):
                if not l.is_empty and l.length>4: h.line(np.array(l.coords),w)
    if dot:
        from shapely.geometry import Point
        gi=g.buffer(-step*.42)
        for x in k:
            for y in k: z=c+np.array([math.cos(a),math.sin(a)])*(x+step/2)+np.array([-math.sin(a),math.cos(a)])*(y+step/2); h.dot(z[0],z[1],dot) if gi.contains(Point(*z)) else None
    if border: h.line(np.concatenate([poly,poly[:1]]),border)
def scallops(h,p,size=16,height=9,side=1,w=3.,dots=2.4,fill=False):
    """arches along a line"""
    p=np.asarray(p,float); L=length(p); n=max(1,round(L/size)); q=even(p,L/n)[:n+1]; N,_=normals(q)
    for i in range(len(q)-1):
        m=(N[i]+N[i+1])/2*side; u=np.linspace(0,1,10)[:,None]; s=np.sin(u*pi)**.8; h.line(q[i]+(q[i+1]-q[i])*u+m*height*s,w)
        if fill: h.line(q[i]+(q[i+1]-q[i])*u+m*height*.42*s,w*1.5)
        if dots: z=(q[i]+q[i+1])/2+m*(height+dots*2.4); h.dot(z[0],z[1],dots)
# ---------- the wrist ----------
def wrist(y,s0=-1.02,s1=1.02,bow=10.):
    """a line across the wrist at height y, bulging down as on a round arm"""
    r=np.where(EDGE[int(min(y,TALL-1))]>0)[0]; a,b=r[0],r[-1]; s=np.linspace(s0,s1,30); return np.c_[(a+b)/2+s*(b-a)/2,y+bow*(1-s**2)]

# A rescue helicopter: skids with floor and seats, shell with big windows, two doors, engine, tail, two rotors. python heli.py
from kit3d import *
rad=math.radians
# the skin of the cabin: y = along (nose in front), a = angle from the top (0 = up, 90 = the right side)
ST=[(-1.30,.27,1.62,1.17),(-1.15,.36,1.74,1.02),(-.95,.50,1.85,.86),(-.70,.64,1.92,.72),(-.40,.72,1.95,.64),(-.05,.755,1.95,.61),(.30,.76,1.93,.60),(.60,.745,1.86,.60),(.88,.70,1.72,.62),(1.12,.62,1.53,.66),(1.32,.50,1.33,.72),(1.46,.35,1.16,.79),(1.54,.18,1.04,.86),(1.565,.0,.95,.95)]
def at(y):
    n=len(ST)
    for i in range(n-1):
        if y<=ST[i+1][0] or i==n-2:
            p0,p1,p2,p3=ST[max(0,i-1)],ST[i],ST[i+1],ST[min(n-1,i+2)]; t=(y-p1[0])/(p2[0]-p1[0]); o=[]
            for k in (1,2,3):
                m1=(p2[k]-p0[k])/(p2[0]-p0[0])*(p2[0]-p1[0]); m2=(p3[k]-p1[k])/(p3[0]-p1[0])*(p2[0]-p1[0]); o.append((2*t**3-3*t*t+1)*p1[k]+(t**3-2*t*t+t)*m1+(-2*t**3+3*t*t)*p2[k]+(t**3-t*t)*m2)
            return o
def skin(y,a,out=0):
    w,t,b=at(y); c=(t+b)/2-.0; h=(t-b)/2; s,k=math.sin(a),math.cos(a); e=2/2.45; x=w*abs(s)**e*(1 if s>0 else -1); z=c+h*abs(k)**e*(1 if k>0 else -1); L=math.hypot(x,(z-c)) or 1; return V((x+out*x/L,y,z+out*(z-c)/L))
def patch(ys,As,mat,out=0,thick=0,hole=None):
    """a piece of the skin; mat may be a function (y, a in degrees) -> material or None for a hole"""
    bm=bmesh.new(); g=[[bm.verts.new(skin(y,rad(a),out)) for a in As] for y in ys]; back=[[bm.verts.new(skin(y,rad(a),out-thick)) for a in As] for y in ys] if thick else None; F={}
    for i in range(len(ys)-1):
        for j in range(len(As)-1):
            m=mat((ys[i]+ys[i+1])/2,(As[j]+As[j+1])/2) if callable(mat) else mat
            if m is None: continue
            q=[g[i][j+1],g[i+1][j+1],g[i+1][j],g[i][j]]
            try: f=bm.faces.new(q)
            except ValueError: continue
            f.material_index=ID[m]; F[i,j]=m
    if thick:
        for (i,j),m in F.items(): f=bm.faces.new([back[i][j],back[i+1][j],back[i+1][j+1],back[i][j+1]]); f.material_index=ID['glass' if m=='glass' else 'dark']
        for (i,j),m in F.items():
            for (di,dj),(a,b) in (((-1,0),((i,j),(i,j+1))),((1,0),((i+1,j+1),(i+1,j))),((0,-1),((i+1,j),(i,j))),((0,1),((i,j+1),(i+1,j+1)))):
                if (i+di,j+dj) not in F: f=bm.faces.new([back[a[0]][a[1]],back[b[0]][b[1]],g[b[0]][b[1]],g[a[0]][a[1]]]); f.material_index=ID['dark']
    bm.normal_update(); me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    for m in MATS: me.materials.append(bpy.data.materials[m])
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); x=o.modifiers.new('e','EDGE_SPLIT'); x.split_angle=rad(40); PARTS[now[0]].append(o); return o
def span(a,b,n): return [a+(b-a)*i/n for i in range(n+1)]
def join(*l):
    o=[]
    for x in l: o+=[v for v in x if not o or v>o[-1]+1e-6]
    return o
D0,D1,A0,A1=-.40,.52,24,128                                      # where the doors are
def rim(path,r=.016,mat='dark',closed=True): tube([skin(y,rad(a),.004) for y,a in path],r,mat,8,closed=closed)
def loop(y0,y1,a0,a1,n=10,r=.0):
    """a window's edge with round corners, in skin places"""
    o=[]; ry=min(.12,(y1-y0)*.3); ra=min(12,(a1-a0)*.3)
    for cx,cy,s in ((y1-ry,a1-ra,0),(y0+ry,a1-ra,90),(y0+ry,a0+ra,180),(y1-ry,a0+ra,270)):
        for i in range(6): t=rad(s+i*18); o.append((cx+ry*math.cos(t),cy+ra*math.sin(t)))
    out=[]
    for i in range(len(o)):
        p,q=o[i],o[(i+1)%len(o)]; k=max(1,int(max(abs(q[0]-p[0])/.09,abs(q[1]-p[1])/9))); out+=[(p[0]+(q[0]-p[0])*t/k,p[1]+(q[1]-p[1])*t/k) for t in range(k)]
    return out

part('base')
for s in (1,-1):
    tube(bend([(s*.86,-1.15,.045),(s*.86,1.22,.045),(s*.86,1.52,.20)],.22,8),.042,'dark',14); turn([(0,.03),(.043,.025),(.046,0)],'steel',14,axis='y',at=(s*.86,-1.15,.045),rot=(pi/2,0,0))
    for y in (-.62,.72): tube(bend([(s*.86,y,.045),(s*.72,y,.30),(s*.40,y,.56),(0,y,.58)],.14,6),.034,'steel',12); tube([(s*.86,y-.09,.05),(s*.86,y+.09,.05)],.056,'dark',14)
    box(s*.86,.05,.10,.13,.66,.022,'dark',.008); [box(s*.86,-.22+i*.09,.114,.11,.016,.008,'steel',.002) for i in range(7)]
def inside(y,z,m=.035): w,t,b=at(y); c,h=(t+b)/2,(t-b)/2; return max(.02,w*(1-min(1,abs((z-c)/h))**2.45)**(1/2.45)-m)
yy=span(-.62,1.18,12); plate([(inside(y,.75),y) for y in yy]+[(-inside(y,.75),y) for y in yy[::-1]],.725,.765,'dark',0,axis='z'); [box(0,-.5+i*.2,.768,2*inside(-.5+i*.2,.75)-.06,.02,.008,'steel',.002) for i in range(8)]
for s in (1,-1):
    box(s*.33,-.08,.83,.44,.46,.13,'seat',.045,seg=3); box(s*.33,-.31,1.12,.42,.12,.52,'seat',.045,seg=3,n=(1,1,4),warp=lambda x,y,z:(x,y-.14*(z-.86),z)); box(s*.33,-.40,1.45,.25,.09,.14,'seat',.03,seg=3); [tube([(s*.33+d,-.385,1.36),(s*.33+d,-.39,1.42)],.009,'chrome',6) for d in (-.06,.06)]
    tube(bend([(s*.33,.42,.70),(s*.33,.36,.92),(s*.33,.24,1.02)],.06),.014,'chrome',8); turn([(0,.05),(.02,.045),(.022,-.04),(0,-.05)],'black',10,at=(s*.33,.235,1.05)); [tube([(s*.33+d,.68,.69),(s*.33+d,.74,.80)],.012,'steel',6) for d in (-.09,.09)]; [box(s*.33+d,.75,.82,.08,.02,.10,'dark',.006,rot=(0,0,0)) for d in (-.09,.09)]
box(0,.80,.92,.52,.26,.46,'dark',.05,seg=3,n=(1,1,3),warp=lambda x,y,z:(x*(1+.5*max(0,z-.95)),y,z)); box(0,.675,1.14,.62,.05,.20,'black',.015)
for x,z,r in ((-.21,1.17,.045),(-.09,1.17,.045),(.09,1.17,.045),(.21,1.17,.045),(-.15,1.085,.03),(0,1.085,.03),(.15,1.085,.03)): turn([(0,.005),(r*.86,.005),(r,.012),(r*1.1,0)],None,18,axis='y',at=(x,.648,z),rot=(pi/2,0,0),mats=['white','chrome','chrome'])
o=[skin(-.62,rad(a),-.03) for a in span(-180,170,35)]; plate([(p.x,p.z) for p in o],-.65,-.61,'dark',0,axis='y')

part('shell')
ys=join(span(-1.30,D0,9),[D0],span(D0,D1,8),[D1,.60],span(.60,1.36,9),span(1.36,1.565,5)); As=join([-180],span(-180,-A1,5),span(-A1,-A0,9),span(-A0,-3.0,3),[-3,3],span(3,A0,3),span(A0,A1,9),span(A1,180,5))
def mat(y,a):
    b=abs(a)
    if D0<y<D1 and A0<b<A1: return None
    if y>.60 and y<1.36:
        if 3<b<100: return 'glass'
        if 112<b<160 and y>.95: return 'glass'
    if D0<y<D1 and 5<b<A0: return 'glass' if y>-.1 else 'paint'
    if y<-.52 and y>-.98 and 48<b<88: return 'glass'
    return 'white' if b>118 else 'paint' if b>98 or y<.6 else 'paint'
As=join(As,[]) ; As=sorted(set([round(v,3) for v in As]+[100,112,-100,-112,118,-118,48,88,-48,-88,5,-5,160,-160,98,-98])); ys=sorted(set([round(v,3) for v in ys]+[-.98,-.52,.95,-.1]))
patch(ys,As,mat,0,.022)
for s in (1,-1): rim(loop(.60,1.36,3.5,100) if s>0 else [(y,-a) for y,a in loop(.60,1.36,3.5,100)],.015); rim([(y,s*a) for y,a in loop(-.98,-.52,48,88)],.013); rim([(y,s*a) for y,a in loop(D0,D1,A0,A1)],.013,'steel'); rim([(y,s*a) for y,a in loop(.95,1.36,112,160)],.013)
turn([(0,.05),(.085,.042),(.10,.02),(.10,-.02),(0,-.03)],None,24,at=(0,1.40,.735),rot=(rad(150),0,0),mats=['lamp','chrome','chrome','dark']); point('lamp',0,1.46,.66); tube(bend([(-.20,1.545,.92),(-.20,1.95,.92)],.02),.012,'steel',8); tube([(.20,1.52,.92),(.20,1.60,.92)],.02,'steel',8)
for s in (1,-1): p=skin(.05,rad(150*s),.01); box(p.x,p.y,p.z,.05,.30,.03,'steel',.01)
turn([(0,.03),(.02,.028),(.03,0)],'tail',12,at=(0,-.6,.655),rot=(pi,0,0)); tube([(0,.55,1.86),(0,.42,2.08)],.007,'dark',6)

for s,name in ((1,'doorR'),(-1,'doorL')):
    part(name); y=join(span(D0+.008,D0+.075,2),span(D0+.075,D1-.075,7),span(D1-.075,D1-.008,2)); a=join(span(A0+1,A0+8,2),span(A0+8,86,7),span(86,A1-1,5)); m=lambda y,b:'glass' if D0+.075<y<D1-.075 and A0+8<abs(b)<86 else ('white' if abs(b)>118 else 'paint'); a=sorted(set(a+[118]))
    patch(y,[s*v for v in (a if s>0 else a[::-1])],m,.010,.034); rim([(q,s*b) for q,b in loop(D0+.07,D1-.07,A0+7,87)],.014); p=skin(D0+.13,rad(s*96),.030); box(p.x,p.y+.03,p.z,.03,.15,.035,'chrome',.012,seg=3)
    for q in (.30,.0): p=skin(D1-.02,rad(s*(70+q*110)),.02); box(p.x,p.y,p.z,.035,.07,.045,'dark',.01)
    o=[(q,s*(101+0*q)) for q in span(D0+.02,D1-.02,8)]; tube([skin(q,rad(b),.008) for q,b in o],.010,'white',6)

part('engine')
top=lambda x,y,z:(x*(1-.35*max(0,(z-1.95)/.42))*(1-.25*max(0,(-y-.35)/.7)),y,z-.16*max(0,(y-.02)/.4)**2*(1 if z>2 else .2)-.10*max(0,(-y-.45)/.6)**2*(1 if z>2 else .3))
box(0,-.40,2.08,.86,1.36,.40,'paint',.09,n=(4,10,3),seg=4,warp=top); box(0,-.42,2.285,.34,.80,.05,'white',.02,n=(1,6,1),warp=lambda x,y,z:(x,y,z-.02*abs(y+.42)))
for s in (1,-1):
    turn([(.13,-.10),(.15,.10),(.165,.11),(.175,.10),(.17,-.10)],'steel',28,axis='y',at=(s*.25,.24,2.10),rot=(-pi/2,0,0)); turn([(0,.02),(.14,.02)],'black',24,axis='y',at=(s*.25,.28,2.10)); [plate([(.02,-.012),(.135,-.022),(.135,.022),(.02,.012)],-.004,.004,'steel',0,axis='y',at=(s*.25,.315,2.10),rot=(0,2*pi*i/9,0)) for i in range(9)]; turn([(0,.07),(.02,.05),(.03,.02)],'chrome',14,axis='y',at=(s*.25,.30,2.10))
    tube(bend([(s*.24,-.70,2.12),(s*.42,-.92,2.18),(s*.56,-1.12,2.22)],.12,6),.088,'steel',18,cap=False); tube(bend([(s*.24,-.70,2.12),(s*.42,-.92,2.18),(s*.555,-1.115,2.219)],.12,6),.074,'black',16)
    [box(s*.415,-.30-i*.085,2.06,.03,.045,.17,'dark',.006,rot=(0,0,0)) for i in range(4)]
turn([(.20,2.24),(.17,2.30),(.10,2.36),(.075,2.42),(.0,2.42)],'dark',28,at=(0,-.10,0)); tube([(0,-.10,2.30),(0,-.10,2.52)],.045,'chrome',16)

part('tail')
E0,E1=V((0,-1.22,1.42)),V((0,-3.95,1.78)); n=16; pts=[E0+(E1-E0)*(i/n) for i in range(n+1)]; tube(pts,.2,'paint',24,radii=[.262-.165*(i/n)**.85 for i in range(n+1)])
for t,m,w in ((.18,'white',.10),(.27,'white',.03)): c=E0+(E1-E0)*t; q=.262-.165*t**.85; tube([c,c+(E1-E0)*w*.35],q+.004,m,24)
plate([(-3.55,1.72),(-3.92,2.62),(-4.22,2.62),(-4.18,1.95),(-4.02,1.70)],-.035,.035,'paint',.03,seg=3); plate([(-3.70,1.72),(-3.98,1.28),(-4.14,1.28),(-4.06,1.72)],-.03,.03,'paint',.026,seg=3); plate([(-3.86,2.30),(-3.95,2.55),(-4.19,2.55),(-4.18,2.30)],-.038,.038,'white',.006)
for s in (1,-1): plate([(s*.10,-3.05),(s*.80,-3.18),(s*.80,-3.46),(s*.10,-3.42)],1.655,1.695,'white',.018,axis='z',seg=3); plate([(-3.12,1.52),(-3.20,1.86),(-3.50,1.86),(-3.50,1.52)],s*.80-.018,s*.80+.018,'paint',.016)
turn([(0,.03),(.025,.025),(.032,0)],'tail',12,at=(0,-4.07,2.62)); point('blink',0,-4.07,2.66); tube(bend([(0,-4.06,1.30),(0,-4.30,1.22)],.02),.013,'steel',8); turn([(.055,0),(.055,.10),(.03,.12),(0,.12)],'dark',18,axis='x',at=(.03,-4.02,2.02),rot=(0,pi/2,0)); tube([(.02,-4.02,2.02),(.20,-4.02,2.02)],.022,'chrome',12)
tube([E0+V((0,-.1,.27)),E0+(E1-E0)*.96+V((0,0,.125))],.016,'steel',8)

def blade(r0,r1,w,t,mat,tip,axis,at=(0,0,0),rot=(0,0,0),twist=.16,droop=0):
    bm=bmesh.new(); N=14; prof=[(-.5,0),(-.38,.42),(-.15,.5),(.2,.36),(.5,.0),(.2,-.18),(-.15,-.3),(-.38,-.28)]; rows=[]; M=[]
    for i in range(N+1):
        q=i/N; r=r0+(r1-r0)*q; k=1 if q<.93 else 1-.35*(q-.93)/.07; a=twist*(1-q)+.04; rows.append([bm.verts.new((r,(x*w*k)*math.cos(a)-(z*t)*math.sin(a),(x*w*k)*math.sin(a)+(z*t)*math.cos(a)-droop*q*q)) for x,z in prof])
        M.append(tip if q>.86 and q<.985 else mat)
    for i in range(N):
        for j in range(8): f=bm.faces.new([rows[i][j],rows[i+1][j],rows[i+1][(j+1)%8],rows[i][(j+1)%8]]); f.material_index=ID[M[i+1] if i<N-1 else mat]
    [setattr(bm.faces.new(q),'material_index',ID[mat]) for q in (rows[0],rows[-1][::-1])]; finish(bm,None,0,at=at,rot=rot)
part('rotor')
turn([(0,.13),(.05,.125),(.075,.09),(.085,.05),(.13,.03),(.14,-.02),(.09,-.06),(.055,-.14),(0,-.14)],'steel',24,bevel=.004)
for k in range(4):
    a=(0,0,k*pi/2+.3); box(.26,0,0,.36,.11,.05,'steel',.014,rot=a); box(.40,0,0,.14,.15,.075,'dark',.02,rot=a); [tube([(.40+d,.0,-.05),(.40+d,0,.055)],.018,'chrome',8,rot=a) for d in (-.03,.03)]; tube([(.10,.10,-.12),(.36,.09,-.01)],.012,'chrome',8,rot=a)
    blade(.42,2.62,.21,.040,'dark','gold','z',rot=a,droop=.07)
turn([(.055,-.12),(.17,-.105),(.18,-.085),(.17,-.07),(.055,-.07)],'chrome',24)
part('trotor')
turn([(0,.06),(.03,.055),(.045,.02),(.045,-.05),(0,-.05)],'chrome',16,axis='x')
for k in range(4): blade(.05,.50,.085,.018,'dark','gold','x',rot=(k*pi/2,-pi/2,0),twist=.2)
save('heli',{'slots':{'rotor':[[0,-.10,2.60,0]],'trotor':[[.20,-4.02,2.02,0]]}},around={'engine':['shell'],'tail':['shell'],'base':[]})

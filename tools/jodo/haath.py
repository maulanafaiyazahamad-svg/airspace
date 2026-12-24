# A robot's hand with its forearm, for the games against the robot. python haath.py
# Every part has its joint at 0,0,0 and grows upwards (z). The back of the hand looks to -y (at the player), the thumb is on the side +x. The hand is about 1 long.
from kit3d import *
rad=math.radians

def shell(w,d,t,r,a,b,mat,reach=.30,bevel=.004,taper=1.,slant=0.,n=5,**k):
    """the cover of a finger: a U around its back and its sides, from height a to b"""
    h=w/2; y0=-d/2; y1=d*reach; o=[(h,y1)]+arc(h-r,y0+r,r,0,-90,n)+arc(-h+r,y0+r,r,-90,-180,n)+[(-h,y1)]; i=[(-h+t,y1)]+arc(-h+r,y0+r,r-t,180,270,n)+arc(h-r,y0+r,r-t,-90,0,n)+[(h-t,y1)]
    return plate(o+i,a,b,mat,bevel,axis='z',warp=lambda x,y,z:(x*(1+(taper-1)*(z-a)/(b-a)),y*(1+(taper-1)*(z-a)/(b-a)),z+slant*(-y/d)*(1 if z>(a+b)/2 else -1)),**k)
def drum(r,w,mat='steel',cap='paint2',at=(0,0,0),n=28):
    q=w/2; turn([(0,-q-.003),(r*.50,-q-.003),(r*.56,-q),(r*.86,-q),(r,-q+.006),(r,q-.006),(r*.86,q),(r*.56,q),(r*.50,q+.003),(0,q+.003)],None,n,axis='x',at=at,mats=[cap,'chrome',mat,mat,mat,mat,mat,'chrome',cap])
def lug(x,t,r,L,z0,mat,bevel=.003,n=10): plate(arc(0,L,r,0,180,n)+[(-r*.86,z0),(r*.86,z0)],x-t/2,x+t/2,mat,bevel,axis='x')
def disc(x,r,L,s,mat='chrome',cap='paint2'): turn([(0,.0055),(r*.52,.0055),(r*.60,.0035),(r*.92,.0035),(r,0)],None,20,axis='x',at=(x,0,L),rot=(0,s*pi/2,0),mats=[cap,'dark',mat,mat])
def bolt(p,r,h,to=(-1,0,0),mat='steel'):
    """a hexagon screw at p; to = which way it looks: x, y or z"""
    E={(-1,0,0):(0,-pi/2,0),(1,0,0):(0,pi/2,0),(0,-1,0):(pi/2,0,0),(0,1,0):(-pi/2,0,0),(0,0,1):(0,0,0)}[to]; turn([(0,h*.55),(r*.45,h*.55),(r*.5,h),(r*.86,h),(r,h*.7),(r,0)],mat,6,at=p,rot=E,flat=True)
def guard(r,t,w,a,b,mat,n=8,bevel=.005): plate(arc(0,0,r+t,a,b,n)+arc(0,0,r,b,a,n),-w/2,w/2,mat,bevel,axis='x',seg=3)     # armour that turns with a joint
def pad(y,z0,z1,w,t,cuts=2,mat='rubber'):
    n=cuts+1; h=(z1-z0)/n
    for i in range(n): box(0,y,z0+h*(i+.5),w,t,h-.0045,mat,.006,seg=3)

# ---------- a finger, in three pieces
L1,L2,L3=.235,.155,.138
part('f1')
drum(.042,.066); guard(.045,.014,.088,118,236,'paint'); box(0,-.004,.118,.054,.056,.178,'dark',.008); shell(.094,.094,.011,.024,.052,.186,'paint',slant=.028,taper=.95)
box(0,-.0465,.119,.030,.010,.096,'paint2',.004); [bolt((0,-.0510,z),.0078,.004,(0,-1,0)) for z in (.086,.152)]; [box(s*.0465,-.006,.119,.0032,.034,.076,'black',.001) for s in (1,-1)]
[tube([(s*.017,.031,.020),(s*.017,.031,.216)],.0052,'chrome',8) for s in (1,-1)]; pad(.0345,.066,.176,.062,.022)
for s in (1,-1): lug(s*.0405,.0125,.035,L1,.150,'steel'); disc(s*.0465,.030,L1,s)
tube([(-.041,0,L1),(.041,0,L1)],.011,'steel',12)
part('f2')
drum(.033,.062); guard(.0355,.012,.078,112,232,'paint2'); box(0,-.003,.078,.046,.046,.112,'dark',.007); shell(.082,.082,.010,.021,.043,.119,'paint',slant=.022,taper=.95)
box(0,-.0405,.081,.024,.008,.046,'paint2',.003); bolt((0,-.0438,.081),.0070,.004,(0,-1,0)); [tube([(s*.015,.026,.016),(s*.015,.026,.140)],.0046,'chrome',8) for s in (1,-1)]; pad(.0290,.046,.112,.054,.018,1)
for s in (1,-1): lug(s*.0365,.0110,.029,L2,.092,'steel'); disc(s*.0418,.025,L2,s)
tube([(-.037,0,L2),(.037,0,L2)],.010,'steel',12)
part('f3')
drum(.0275,.054); guard(.0295,.011,.066,108,226,'paint2'); turn([(0,.012),(.026,.012),(.0330,.024),(.0350,.060),(.0338,.092),(.0275,.117),(.0165,.1315),(0,.1370)],'rubber',26,scale=(1,.98,1),at=(0,.003,0))
shell(.0780,.0770,.0085,.0215,.034,.094,'paint',reach=.18,slant=.024,taper=.93); plate([(-.0195,.090),(.0195,.090),(.0185,.112),(.0115,.1235),(-.0115,.1235),(-.0185,.112)],-.0375,-.0255,'chrome',.004,axis='y',warp=lambda x,y,z:(x,y+max(0,z-.095)*.42+x*x*9,z))
[box(0,.0345,z,.040,.006,.0065,'black',.002) for z in (.060,.076,.092)]

# ---------- the root of the thumb, thicker. Its other two pieces are f2 and f3, a little bigger
T1=.190
part('thumb')
drum(.053,.092); guard(.0565,.015,.106,120,240,'paint'); box(0,-.004,.098,.070,.070,.140,'dark',.010); shell(.114,.112,.012,.030,.056,.148,'paint',slant=.030,taper=.93)
box(0,-.0555,.100,.036,.010,.066,'paint2',.004); [bolt((s*.030,-.0560,.100),.0072,.0045,(0,-1,0)) for s in (1,-1)]; pad(.0420,.060,.150,.078,.024,1); [tube([(s*.021,.037,.020),(s*.021,.037,.170)],.0060,'chrome',8) for s in (1,-1)]
for s in (1,-1): lug(s*.0450,.0135,.040,T1,.112,'steel'); disc(s*.0515,.034,T1,s)
tube([(-.045,0,T1),(.045,0,T1)],.012,'steel',12)

# ---------- the palm: chassis, walls that hold the fingers, rubber inside
KN=[(.165,-.002,.444),(.055,-.012,.462),(-.055,-.010,.448),(-.165,.004,.408)]         # where the fingers begin: index, middle, ring, little finger
part('palm')
OUT=[(-.095,.030),(.095,.030),(.135,.068),(.168,.098),(.190,.180),(.212,.275),(.226,.330),(.226,.392),(.113,.408),(.0,.408),(-.113,.392),(-.226,.352),(-.226,.262),(-.196,.170),(-.150,.075)]
plate(OUT,-.050,.044,'dark',.014,axis='y',seg=3); turn([(.062,-.020),(.100,-.014),(.112,-.004),(.112,.030),(.104,.042),(.062,.046)],'steel',36,scale=(1,.72,1),at=(0,-.002,0)); [bolt((s*.080,-.060,.018),.010,.006,(0,-1,0)) for s in (1,-1)]
for x,z in ((.2205,.446),(.110,.456),(0,.458),(-.110,.430),(-.2205,.408)): lug(x,.0125,.045,z,.330,'steel'); [disc(x+s*.0062,.026,z,s,'chrome','dark') for s in ((1,) if x>.2 else (-1,) if x<-.2 else ())]
for x,y,z in KN: tube([(x-.052,y,z),(x+.052,y,z)],.012,'steel',12)
box(.058,.058,.150,.150,.034,.170,'rubber',.016,seg=3,n=(1,1,3)); box(-.112,.057,.170,.130,.032,.190,'rubber',.016,seg=3); [box(x,.056,.338,.094,.032,.082,'rubber',.013,seg=3) for x in (.165,.055,-.055)]; box(-.165,.056,.308,.094,.032,.078,'rubber',.013,seg=3)
[box(.010+.0*i,.0462,.268-.016*i,.150,.004,.007,'steel',.0015) for i in range(3)]
turn([(0,.050),(.040,.046),(.058,.026),(.062,0),(.058,-.03)],'steel',26,at=(.190,.026,.108),rot=(rad(-28),rad(52),0)); [box(-.2265,-.004,z,.006,.050,.010,'steel',.002) for z in (.285,.305,.325)]; [tube(bend([(-.05+d,.046,.045),(-.05+d,.060,.075),(-.03+d*1.5,.060,.225)],.02),.0052,m,8) for d,m in ((0,'tail'),(.016,'gold'),(.032,'rubber'))]

# ---------- the plate on the back of the hand, with three lamps: lamp, tail and amber are lit one by one
def edge(z,side):
    o=[(.045,.080,.080),(.090,.128,.128),(.160,.158,.150),(.250,.186,.190),(.330,.204,.206),(.386,.206,.206)]
    for (z0,r0,l0),(z1,r1,l1) in zip(o,o[1:]):
        if z<=z1 or z1==.386: t=(z-z0)/(z1-z0); return (r0+(r1-r0)*t) if side>0 else -(l0+(l1-l0)*t)
def face(u,v):
    z=.045+.341*v; a,b=edge(z,-1),edge(z,1); x=a+(b-a)*u; z=z-.040*max(0,-x/.2)*v**2; q=1-abs(2*u-1)**3.2; e=1-abs(2*v-1)**6; return V((x,-.050-.040*max(0,q)**.55*(.35+.65*max(0,e)**.6),z))
part('back')
bm=bmesh.new(); nu,nv=24,18; us=[i/nu for i in range(nu+1)]; vs=[j/nv for j in range(nv+1)]; g=[[bm.verts.new(face(u,v)) for u in us] for v in vs]; b=[[bm.verts.new((p.co.x*.96,-.046,p.co.z)) for p in r] for r in g]
for j in range(nv):
    for i in range(nu):
        u=(us[i]+us[i+1])/2; m='paint2' if 10<=i<14 else 'paint'; f=bm.faces.new([g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]]); f.material_index=ID[m]
for r0,r1 in ((g[0],b[0]),(b[-1],g[-1]),([r[0] for r in b],[r[0] for r in g]),([r[-1] for r in g],[r[-1] for r in b])):
    for i in range(len(r0)-1): f=bm.faces.new([r0[i],r1[i],r1[i+1],r0[i+1]]); f.material_index=ID['paint']
finish(bm,None,.004,seg=2)
def on(x,z,out=0):
    v=(z-.045)/.341; a,c=edge(z,-1),edge(z,1); p=face((x-a)/(c-a),v); return (x,p.y-out,z)
for x,m in ((-.066,'amber'),(0,'tail'),(.066,'lamp')): turn([(0,.0125),(.0090,.0110),(.0165,.0050),(.0190,.0075),(.0235,.0070),(.0265,.0)],None,24,at=on(x,.108,-.002),rot=(pi/2,0,0),mats=[m,m,'chrome','chrome','dark'])
[box(s*.112,on(s*.112,.300)[1]-.0005,.300-d,.070,.007,.008,'black',.002) for s in (1,-1) for d in (0,.020,.040)]; [bolt(on(x,z,-.001),.0095,.0055,(0,-1,0)) for x,z in ((.165,.345),(-.165,.315),(.140,.190),(-.135,.185))]
box(0,on(0,.250)[1]-.002,.250,.046,.008,.120,'dark',.004,n=(1,1,6),warp=lambda x,y,z:(x,on(0,min(.38,max(.05,z)))[1]-(.006 if y<on(0,.250)[1]-.002 else -.004),z)); point('back',0,-.1,.108)

# ---------- the forearm: what is inside, and the two halves of its cover
part('arm')
turn([(0,.066),(.040,.054),(.062,.028),(.070,0),(.062,-.030),(.050,-.046)],'chrome',32); turn([(.050,-.030)]+[(.074+(.013 if i%2 else 0),-.034-.0105*i) for i in range(11)]+[(.050,-.150)],'rubber',36)
turn([(.050,-.142),(.128,-.144),(.142,-.156),(.146,-.172),(.146,-.226),(.138,-.240),(.050,-.240)],'dark',44,bevel=.003); turn([(.1462,-.186),(.1500,-.190),(.1500,-.206),(.1462,-.210)],'amber',44)
[bolt((.112*math.cos(a),.112*math.sin(a),-.1455),.010,.006,(0,0,1)) for a in [i*pi/4+.2 for i in range(8)]]; tube([(0,0,-.2),(0,0,-1.72)],.046,'steel',20)
for x,y in ((.088,-.052),(-.088,-.052),(.0,.088)): tube([(x,y,-.232),(x,y,-.66)],.0165,'chrome',14); turn([(.017,-.585),(.034,-.590),(.040,-.600),(.040,-.640),(.0345,-.650),(.0345,-1.36),(.024,-1.38),(.0,-1.38)],None,20,at=(x,y,0),mats=['gold','gold','gold','gold','dark','dark','dark']); turn([(0,.014),(.024,.012),(.026,0),(.024,-.02),(0,-.02)],'steel',18,at=(x,y,-.244))
for z in (-.46,-1.02,-1.50): turn([(.046,.013),(.142,.013),(.150,.006),(.150,-.006),(.142,-.013),(.046,-.013)],'dark',36,at=(0,0,z),scale=(1,.84,1))
for k,(m,p) in enumerate((('tail',[(.03,-.10,-.235),(.045,-.128,-.40),(-.030,-.122,-.70),(.020,-.118,-1.05),(.0,-.118,-1.72)]),('gold',[(-.02,-.10,-.235),(-.020,-.130,-.45),(.038,-.124,-.80),(-.030,-.120,-1.20),(-.02,-.118,-1.72)]),('rubber',[(.0,-.105,-.235),(.004,-.136,-.55),(-.006,-.132,-.95),(.024,-.124,-1.72)]))): tube(bend(p,.14,6),.0105,m,10)
RZ=[(-.248,.150),(-.300,.168),(-.40,.183),(-.60,.196),(-.90,.205),(-1.25,.200),(-1.72,.190)]
def cover(z,a,out=0):
    for (z0,r0),(z1,r1) in zip(RZ,RZ[1:]):
        if z>=z1 or z1==-1.72: t=(z-z0)/(z1-z0); r=r0+(r1-r0)*(t*t*(3-2*t)*.3+t*.7); break
    r+=out; return V((r*math.cos(rad(a)),.84*r*math.sin(rad(a)),z))
def half(side):
    zs=sorted(set([-.248,-.256,-.300,-.345,-.360,-.385,-.400,-.45,-.52,-.56,-.60,-.70,-.80,-.90,-.94,-1.0,-1.12,-1.25,-1.4,-1.55,-1.72])); As=[-84,-80,-70,-58,-46,-34,-22,-11,0,11,22,34,46,58,70,80,84]; bm=bmesh.new(); T=.013
    def mat(z,a):
        if -.90<z<-.60 and abs(a+40)<18: return None                      # a window: the pistons can be seen working
        return 'paint2' if -.385<z<-.360 or -.345<z<-.300 and False or z<-1.12 and z>-1.25 else 'paint'
    P=lambda z,a,o:bm.verts.new(cover(z,a if side>0 else 180-a,o)); f=[[P(z,a,0) for a in As] for z in zs]; b=[[P(z,a,-T) for a in As] for z in zs]; F={}
    for i in range(len(zs)-1):
        for j in range(len(As)-1):
            m=mat((zs[i]+zs[i+1])/2,(As[j]+As[j+1])/2)
            if m: F[i,j]=m; q=bm.faces.new([f[i][j],f[i][j+1],f[i+1][j+1],f[i+1][j]]); q.material_index=ID[m]; q=bm.faces.new([b[i][j],b[i+1][j],b[i+1][j+1],b[i][j+1]]); q.material_index=ID['dark']
    for (i,j),m in F.items():
        for (di,dj),(p,q) in (((-1,0),((i,j),(i,j+1))),((1,0),((i+1,j+1),(i+1,j))),((0,-1),((i+1,j),(i,j))),((0,1),((i,j+1),(i+1,j+1)))):
            if (i+di,j+dj) not in F: q_=bm.faces.new([f[p[0]][p[1]],b[p[0]][p[1]],b[q[0]][q[1]],f[q[0]][q[1]]]); q_.material_index=ID['paint2' if m=='paint' else 'paint']
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); finish(bm,None,.003,seg=2)
    for z,a in ((-.275,-70),(-.275,0),(-.275,60),(-.52,-74),(-.98,-74),(-.98,0)): p=cover(z,a if side>0 else 180-a,.001); n=cover(z,a if side>0 else 180-a,.1)-p; e=n.to_track_quat('Z','Y').to_euler(); turn([(0,.004),(.006,.004),(.0062,.007),(.0105,.007),(.012,.004),(.012,-.003)],'steel',6,at=tuple(p),rot=tuple(e),flat=True)
    for k in range(4): z=-.44-.026*k; p=[cover(z,a if side>0 else 180-a,.0015) for a in (-44,-34,-22,-11,0,11)]; tube(p,.0048,'black',6)
part('shellR'); half(1)
part('shellL'); half(-1)
# ---------- a small panel with the player's own three lamps
part('panel')
box(0,0,0,.40,.10,.13,'paint',.022,seg=4); box(0,-.034,0,.36,.045,.092,'dark',.014,seg=3); [bolt((s*.183,-.050,0),.010,.006,(0,-1,0)) for s in (1,-1)]
for x,m in ((-.105,'amber'),(0,'tail'),(.105,'lamp')): turn([(0,.030),(.016,.027),(.028,.017),(.033,.006),(.037,.010),(.043,.009),(.047,0)],None,28,at=(x,-.056,0),rot=(pi/2,0,0),mats=[m,m,m,'chrome','chrome','dark'])
if __name__=='__main__': save('haath',{'knuckles':KN,'long':[L1,L2,L3,T1]},around={'back':['palm'],'palm':['back'],'shellR':['arm'],'shellL':['arm']})

# The robot's hand that the player wears: python dastana.py
# Every finger bone is a part of its own: its joint at 0,0,0, y runs along the bone to the next joint, z looks out of the back of the finger, x across.
# One unit is half the width of the finger. js/games/dastana.js stretches every part to the length its bone has on the player's hand.
# The palm, the plate on the back and the cover of the arm are measured in hundredths of the template hand (assets/khel/haath.json): x to the thumb, y to the fingers, the wrist at 0.
from kit3d import *
rad=math.radians

def armour(sec,y0,y1,mat,t=.16,rows=6,cols=1,bevel=.035,seg=2,inner='dark',cut=None,**k):
    """a bent plate: sec = its section [(x,z), ...] from one side over the back to the other, y0 and y1 = where it begins and ends, as numbers or functions of how far along the section (0 to 1)"""
    pts=[]; n=len(sec)
    for i in range(n-1):
        for j in range(cols): u=j/cols; pts.append((sec[i][0]*(1-u)+sec[i+1][0]*u,sec[i][1]*(1-u)+sec[i+1][1]*u))
    pts.append(sec[-1]); m=len(pts); nor=[]
    for i in range(m):
        a=pts[max(0,i-1)]; b=pts[min(m-1,i+1)]; d=(b[0]-a[0],b[1]-a[1]); l=math.hypot(*d) or 1; nor.append((d[1]/l,-d[0]/l))
    f=lambda y,u:y(u) if callable(y) else y; bm=bmesh.new(); A=[];B=[]
    for i,(x,z) in enumerate(pts):
        u=i/(m-1); a,b=f(y0,u),f(y1,u); q=1/max(.5,abs(nor[i][0]*nor[max(0,i-1)][0]+nor[i][1]*nor[max(0,i-1)][1]))**.5
        A.append([bm.verts.new((x,a+(b-a)*j/rows,z)) for j in range(rows+1)]); B.append([bm.verts.new((x-nor[i][0]*t*q,a+(b-a)*j/rows,z-nor[i][1]*t*q)) for j in range(rows+1)])
    def face(q,m_): fc=bm.faces.new(q); fc.material_index=ID[m_]
    for i in range(m-1):
        for j in range(rows): face([A[i][j],A[i+1][j],A[i+1][j+1],A[i][j+1]],mat if isinstance(mat,str) else mat(i/(m-1),j/rows)); face([B[i][j],B[i][j+1],B[i+1][j+1],B[i+1][j]],inner)
        face([A[i][0],B[i][0],B[i+1][0],A[i+1][0]],mat if isinstance(mat,str) else mat(i/(m-1),0)); face([A[i][rows],A[i+1][rows],B[i+1][rows],B[i][rows]],mat if isinstance(mat,str) else mat(i/(m-1),1))
    for i in (0,m-1):
        for j in range(rows): face([A[i][j],A[i][j+1],B[i][j+1],B[i][j]],mat if isinstance(mat,str) else mat(i/(m-1),j/rows))
    return finish(bm,None,bevel,seg=seg,**k)
def disc(x,y,z,r,s,mat='chrome',cap='paint2',h=.10): turn([(0,h),(r*.50,h),(r*.58,h*.62),(r*.90,h*.62),(r,0)],None,16,axis='x',at=(x,y,z),rot=(0,s*pi/2,0),mats=[cap,'dark',mat,mat])
def bolt(p,r,h,to=(0,0,1),mat='steel'):
    E={(-1,0,0):(0,-pi/2,0),(1,0,0):(0,pi/2,0),(0,-1,0):(pi/2,0,0),(0,1,0):(-pi/2,0,0),(0,0,1):(0,0,0),(0,0,-1):(pi,0,0)}[to] if to in ((-1,0,0),(1,0,0),(0,-1,0),(0,1,0),(0,0,1),(0,0,-1)) else tuple(V(to).to_track_quat('Z','Y').to_euler())
    for o in turn([(0,h*.55),(r*.45,h*.55),(r*.5,h),(r*.86,h),(r,h*.7),(r,0)],mat,6,at=p,rot=E,flat=True): o['fine']=1
def drum(r,w,mat='rubber',n=22): turn([(0,-w),(r*.80,-w),(r,-w+.14),(r,w-.14),(r*.80,w),(0,w)],mat,n,axis='x')
def sleeve(prof,mat='rubber',n=20,flat=.96): turn(prof,mat,n,axis='y',scale=(1,1,1))
def ribs(a,b,r,k,deep=.085):
    o=[]
    for i in range(k): y=a+(b-a)*i/k; h=(b-a)/k; o+=[(r-deep,y),(r,y+h*.28),(r,y+h*.62),(r-deep,y+h*.90)]
    return o+[(r-deep,b)]
def lug(x,y,L,r,t,mat='steel',bevel=.03,n=9): plate([(y,-r*.8)]+[(L+r*math.cos(rad(a)),r*math.sin(rad(a))) for a in [-90+180*i/n for i in range(n+1)]]+[(y,r*.8)],x-t/2,x+t/2,mat,bevel,axis='x')
def slot(x,y,z,w,h,d,mat,a=0,bevel=.012):
    c,q=math.cos(a),math.sin(a); plate([(x+u*w/2*c-v*h/2*q,y+u*w/2*q+v*h/2*c) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))],z,z+d,mat,bevel,axis='z')
def pad(y0,y1,w,z,t,mat='rubber',bevel=.09,taper=1.): plate([(-w/2,y0),(w/2,y0),(w/2*taper,y1),(-w/2*taper,y1)],-z,-z-t,mat,bevel,axis='z',seg=3)

SEC=lambda w,top,side,low,c=.46:[(w,low),(w,side),(w-c,top),(-w+c,top),(-w,side),(-w,low)]          # from the side of the thumb over the back to the other side
# ---------- first bone of a finger, 5.8 long. Its lower half lies in the hand, so there only its back has a plate
L1,L2,L3=5.8,3.4,3.0
def f1():
    part('f1'); L=L1
    drum(1.02,1.06,'dark'); sleeve([(.0,-.1),(.98,-.1),(1.06,.4),(1.07,2.6)]+[(1.06,4.3)]+ribs(4.45,5.75,1.09,4)+[(0,5.75)])
    # the plate: a tongue from the knuckle, then right around the back
    y0=lambda u:3.05-1.95*max(0,1-(abs(u-.5)/.36)**4) if abs(u-.5)<.36 else 3.05+.35*(abs(u-.5)-.36)/.14
    armour(SEC(1.30,1.26,.52,-.46),y0,lambda u:5.02-.30*(2*abs(u-.5))**2,'paint',rows=7,cols=3)
    plate([(-.36,1.55),(.36,1.55),(.44,1.95),(.44,4.30),(.26,4.62),(-.26,4.62),(-.44,4.30),(-.44,1.95)],1.20,1.40,'paint2',.05,axis='z')
    box(0,3.18,1.41,.20,1.90,.06,'lamp',.02); [bolt((s*.98,4.42,.93),.17,.11,(s*.72,0,.69)) for s in (1,-1)]; bolt((0,1.80,1.38),.21,.12)
    # over the knuckle: a round shield that turns with the finger
    armour([(1.34*math.sin(rad(a)),1.34*math.cos(rad(a))) for a in (-62,-40,-20,0,20,40,62)],-.62,.92,'paint2',t=.20,rows=6,bevel=.05,warp=lambda x,y,z:(x,y,z*(1-.16*(y/.9)**2)))
    for s in (1,-1): lug(s*1.17,4.35,L,.60,.17); disc(s*1.25,L,0,.47,s)
    # inside: grips of rubber, a steel sinew between them
    tube([(0,.2,-1.05),(0,5.6,-1.05)],.13,'chrome',8); pad(.10,1.18,2.06,1.02,.36,taper=1.); pad(1.30,2.50,2.06,1.02,.34,taper=.92); pad(2.95,3.74,1.62,.98,.26); pad(3.86,4.60,1.62,.98,.26,taper=.94)
def f2():
    part('f2'); L=L2
    drum(1.10,.98,'dark'); sleeve([(0,0)]+ribs(.0,.85,1.06,3)+[(1.03,1.0),(1.02,2.25)]+ribs(2.35,3.35,1.04,3)+[(0,3.35)])
    armour(SEC(1.25,1.21,.50,-.44),lambda u:.98+.30*(2*abs(u-.5))**2,lambda u:2.72-.26*(2*abs(u-.5))**2,'paint',rows=4,cols=2)
    plate([(-.40,1.22),(.40,1.22),(.40,2.28),(.22,2.50),(-.22,2.50),(-.40,2.28)],1.15,1.34,'paint2',.05,axis='z'); box(0,1.82,1.35,.18,.70,.06,'lamp',.02)
    armour([(z,y) for z,y in ((.78,1.26),(.0,1.36),(-.78,1.26))],-.55,.72,'paint2',t=.18,rows=6,bevel=.05,warp=lambda x,y,z:(x,y,math.sqrt(max(.05,z*z-y*y*.9))))
    for s in (1,-1): lug(s*1.13,2.1,L,.55,.16); disc(s*1.21,L,0,.43,s)
    tube([(0,.1,-1.02),(0,3.3,-1.02)],.12,'chrome',8); pad(.92,1.62,1.56,.96,.24); pad(1.74,2.42,1.52,.96,.24,taper=.96)
def f3():
    part('f3'); L=L3
    drum(1.04,.92,'dark'); turn([(0,.1),(.90,.1),(.98,.5),(1.02,1.2),(1.00,1.9),(.90,2.42),(.70,2.80),(.42,3.02),(0,3.10)],'rubber',22,axis='y')
    armour(SEC(1.19,1.17,.48,-.36),lambda u:.66+.26*(2*abs(u-.5))**2,lambda u:2.12-.34*(2*abs(u-.5))**2,'paint',rows=4,cols=2,warp=lambda x,y,z:(x*(1-.05*max(0,y-1)),y,z))
    armour([(.66*math.sin(rad(a)),.66*math.cos(rad(a))+.50) for a in (74,50,25,0,-25,-50,-74)],1.84,lambda u:3.30-.62*(2*abs(u-.5))**2.4,'chrome',t=.16,rows=6,bevel=.05,warp=lambda x,y,z:(x*(1-.10*max(0,y-1.9)**2),y,z-.20*max(0,y-1.9)**2))      # the nail of steel
    armour([(z,y) for z,y in ((.72,1.18),(.0,1.28),(-.72,1.18))],-.48,.52,'paint2',t=.17,rows=5,bevel=.05,warp=lambda x,y,z:(x,y,math.sqrt(max(.05,z*z-y*y*.9))))
    for i in range(5): w=.80-.10*max(0,i-2); box(0,.92+.36*i,-.98+.05*max(0,i-2)**1.6,w*2*.86,.20,.20,'black',.06)
# ---------- the thumb: its first bone lies in the ball of the hand and is thick
def t1():
    part('t1'); L=3.4
    turn([(0,-.7),(1.0,-.6),(1.42,.0),(1.50,1.0),(1.36,2.1),(1.16,2.9)]+[(1.10,3.2),(0,3.4)],'rubber',22,axis='y')
    armour(SEC(1.72,1.52,.62,-.62,.62),lambda u:-.55+.45*(2*abs(u-.5))**2,lambda u:2.72-.34*(2*abs(u-.5))**2,'paint',t=.19,rows=6,cols=3,warp=lambda x,y,z:(x*(1-.085*max(0,y+.2)),y,z*(1-.045*max(0,y))))
    plate([(-.60,.10),(.60,.10),(.62,1.30),(.40,2.05),(-.40,2.05),(-.62,1.30)],1.36,1.62,'paint2',.06,axis='z',warp=lambda x,y,z:(x,y,z-.06*y)); [bolt((s*.36,y,1.60-.06*y),.15,.10) for s in (1,-1) for y in (.42,1.50)]
    for s in (1,-1): lug(s*1.22,2.2,L,.62,.18); disc(s*1.31,L,0,.48,s)
    tube([(0,-.3,-1.42),(0,3.2,-1.12)],.14,'chrome',8); pad(-.55,.62,2.30,1.28,.34,bevel=.12); pad(.76,1.86,2.10,1.22,.34,bevel=.12,taper=.9)

# ---------- the palm
FEET=((.66,1.30),(.10,1.56),(-.44,1.52),(-1.00,1.22))
def body():
    part('palm')
    OUT=[(-.78,.10),(.78,.10),(.98,.62),(1.02,1.40),(1.14,2.10),(1.18,2.72),(1.02,3.02),(.10,3.12),(-.62,2.92),(-1.30,2.62),(-1.42,2.30),(-1.44,1.80),(-1.34,1.20),(-1.10,.55)]
    plate(OUT,-.40,.40,'dark',.10,axis='z',seg=3)
    # inside: a press of steel in the middle, grips around it, sinews from the wrist to every finger
    for x0,x1,y1 in ((.26,.80,2.95),(.08,.10,3.06),(-.10,-.52,2.84),(-.28,-1.10,2.48)): tube(bend([(x0,.12,-.43),(x0*.9+x1*.1,.70,-.46),(x1,y1,-.44)],.3),.045,'chrome',8)
    plate([(-1.40,2.22),(-1.28,1.18),(-1.02,.62),(-.58,.52),(-.50,.95),(-.66,1.55),(-.80,2.20),(-1.10,2.36)],-.36,-.62,'rubber',.09,axis='z',seg=3); [slot(-1.02-.03*i+(.05 if i==3 else 0),.92+.34*i,-.66,.50-.05*(i==3),.07,.05,'steel',-.16) for i in range(4)]
    # the press: a frame, a plate of steel with treads that point to the fingers
    H=lambda k,dx=0,dy=0:[(.06+dx+x*k,1.72+dy+y*k) for x,y in ((-.44,-.70),(.44,-.70),(.70,-.40),(.70,.44),(.40,.74),(-.40,.74),(-.62,.44),(-.62,-.40))]
    plate(H(1.),-.38,-.60,'paint',.05,axis='z',seg=3); plate(H(.84),-.52,-.645,'steel',.03,axis='z')
    for i in range(4):
        y=1.30+.265*i; w=.44-.05*(i==3)-.04*(i==0); plate([(.07-w,y-.17),(.07,y+.05),(.07+w,y-.17),(.07+w,y-.055),(.07,y+.165),(.07-w,y-.055)],-.62,-.72,'dark',.025,axis='z')
    [bolt((.06+x*.93,1.72+y*.93,-.59),.05,.04,(0,0,-1)) for x,y in ((-.42,-.68),(.42,-.68),(.67,0),(-.59,0),(.38,.72),(-.38,.72))]
    plate([(-.42,.22),(.52,.22),(.66,.74),(.40,.94),(-.24,.94),(-.46,.74)],-.38,-.56,'paint',.05,axis='z'); [box(.08,.40+.13*i,-.565,.62-.05*i,.05,.03,'black',.012) for i in range(3)]
def back():
    part('back')
    dome=lambda x,y,z:(x,y,z+.16*(1-(x/1.5)**2)*(1-((y-1.4)/2.2)**2))
    # the hood over the wrist half, the frame of the pistons before it
    plate([(-.78,.16),(.76,.16),(.95,.66),(1.00,1.28),(.62,1.56),(.40,1.74),(-.52,1.74),(-.78,1.56),(-1.30,1.36),(-1.22,1.05),(-1.02,.56)],.36,.58,'paint',.07,axis='z',seg=3,warp=dome)
    plate([(-.50,.30),(.50,.30),(.60,.70),(.60,1.10),(.36,1.42),(-.40,1.42),(-.62,1.10),(-.62,.70)],.50,.74,'paint2',.05,axis='z',warp=dome)
    box(0,.92,.86,.92,.22,.10,'dark',.03); [turn([(0,.062),(.045,.055),(.062,.03),(.062,0)],'dark',14,at=(-.32+.16*i,.92,.90)) for i in range(5)]       # five lamps go in here
    [bolt((x,y,.60+.12),.062,.05) for x,y in ((.80,.80),(-.96,.84),(.80,1.26),(-1.02,1.22))]; [box(s*.42,.42,.84,.20,.035,.03,'black',.01) for s in (1,-1)]
    for x,y in FEET: plate([(x-.10,y-.16),(x+.10,y-.16),(x+.10,y+.04),(x+.06,y+.10),(x-.06,y+.10),(x-.10,y+.04)],.56,.80,'steel',.025,axis='z')        # where the pistons are held
    # rails between the pistons and a bar over the knuckles
    for (x0,y0),(x1,y1) in (((.92,1.32),(1.10,2.52)),((-1.24,1.32),(-1.36,2.16))): d=V((x1-x0,y1-y0,0)); n=V((-d.y,d.x,0)).normalized()*.055; plate([(x0+n.x,y0+n.y),(x0-n.x,y0-n.y),(x1-n.x,y1-n.y),(x1+n.x,y1+n.y)],.36,.56,'steel',.02,axis='z')
    tube(bend([(1.12,2.56,.44),(.55,2.80,.52),(-.18,2.80,.54),(-.86,2.50,.50),(-1.36,2.18,.42)],.3,5),.075,'paint2',10)
# a lamp of the row, a piston in two halves (its foot at 0, 1 long)
def small():
    part('led'); turn([(0,.040),(.030,.036),(.046,.020),(.050,0)],'lamp',14)
    part('nali'); turn([(0,-.10),(.085,-.09),(.095,-.04),(.095,.02),(.078,.04),(.078,.60),(.092,.62),(.092,.70),(.050,.72),(0,.72)],None,16,axis='y',mats=['steel','steel','steel','steel','gold','steel','steel','steel','steel'])
    part('dandi'); turn([(0,-.72),(.040,-.72),(.040,-.10),(.070,-.08),(.070,.06),(.045,.09),(0,.09)],None,12,axis='y',mats=['chrome','chrome','steel','steel','steel','steel'])
    # the same row once more, for the top of the screen
    part('bar'); plate([(-.60,-.05),(-.52,-.15),(.52,-.15),(.60,-.05),(.60,.05),(.52,.15),(-.52,.15),(-.60,.05)],-.10,-.01,'paint',.022,axis='z',seg=2); plate([(-.50,-.045),(-.45,-.098),(.45,-.098),(.50,-.045),(.50,.045),(.45,.098),(-.45,.098),(-.50,.045)],-.05,.022,'paint2',.016,axis='z')
    [turn([(0,.040),(.052,.040),(.058,.052),(.070,.046),(.074,.010)],'dark',18,at=(-.32+.16*i,0,0)) for i in range(5)]; [bolt((s*.535,0,-.005),.022,.02) for s in (1,-1)]
    # a small sign that hangs from it, for the diamonds
    part('tag'); plate([(-.25,.12),(-.25,-.06),(-.18,-.125),(.18,-.125),(.25,-.06),(.25,.12)],-.12,-.06,'paint',.02,axis='z',seg=2); plate([(-.215,.09),(-.215,-.045),(-.165,-.092),(.165,-.092),(.215,-.045),(.215,.09)],-.07,-.045,'black',.012,axis='z')
# ---------- wrist and arm: y runs to the hand, 0 is the wrist
def arm():
    part('wrist'); turn([(0,.42),(.74,.42)]+[(.92-(.10 if i%2 else 0),.34-.085*i) for i in range(11)]+[(0,-.52)],'rubber',32,axis='y',scale=(1,1,.66))
    def shell(name,side):
        part(name); ys=[-.42,-.50,-.86,-.94,-1.5,-2.2,-2.32,-2.9,-3.0]; Rr=[.98,1.10,1.15,1.20,1.24,1.28,1.32,1.33,1.26]; As=[4,14,26,40,54,68,80,90,100,112,126,140,154,166,176]; bm=bmesh.new()
        P=lambda i,a,o:bm.verts.new(((Rr[i]+o)*math.cos(rad(a)),ys[i],side*(Rr[i]*.74+o+(.10 if 55<a<125 and side>0 and 1<i<6 else 0))*math.sin(rad(a)))); f=[[P(i,a,0) for a in As] for i in range(len(ys))]; b=[[P(i,a,-.10) for a in As] for i in range(len(ys))]
        def add(q,m): bm.faces.new(q).material_index=ID[m]
        for i in range(len(ys)-1):
            for j in range(len(As)-1): m='paint2' if i in (1,6) else 'steel' if i==0 else 'paint'; add([f[i][j],f[i][j+1],f[i+1][j+1],f[i+1][j]],m); add([b[i][j],b[i+1][j],b[i+1][j+1],b[i][j+1]],'dark')
        for i in (0,len(ys)-1): [add([f[i][j],f[i][j+1],b[i][j+1],b[i][j]],'steel') for j in range(len(As)-1)]
        for j in (0,len(As)-1): [add([f[i][j],f[i+1][j],b[i+1][j],b[i][j]],'dark') for i in range(len(ys)-1)]
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); finish(bm,None,.025,seg=2)
        z=lambda i,a:side*(Rr[i]*.74+(.10 if 55<a<125 and side>0 and 1<i<6 else 0))*math.sin(rad(a))
        if side>0:
            plate([(-.34,-1.16),(.34,-1.16),(.44,-1.40),(.44,-2.0),(.26,-2.16),(-.26,-2.16),(-.44,-2.0),(-.44,-1.40)],.98,1.10,'paint2',.04,axis='z'); [box(0,-1.42-.16*i,1.11,.52,.06,.04,'lamp',.015) for i in range(4)]
        else: [box(0,-1.3-.2*i,-.95,.8,.07,.06,'black',.02) for i in range(5)]
        [bolt((1.22*math.cos(rad(a)),-.68,side*(.86)*math.sin(rad(a))),.06,.05,(math.cos(rad(a)),0,side*math.sin(rad(a)))) for a in (28,152)]
    shell('cuffA',1); shell('cuffB',-1)
f1(); f2(); f3(); t1(); body(); back(); small(); arm()
if __name__=='__main__': save('dastana',{'long':[L1,L2,L3,3.4],'feet':[list(f) for f in FEET]},around={'back':['palm'],'palm':['back']},low=.34)

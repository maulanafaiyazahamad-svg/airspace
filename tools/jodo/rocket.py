# A rocket on its stand: engines, two tanks, capsule with rescue tower, side rockets, fins. python rocket.py
from kit3d import *
rad=math.radians
def ring(r,z0,z1,mat,n=48,b=0,at=(0,0,0),**k): turn([(r-.03,z0),(r,z0),(r,z1),(r-.03,z1)],mat,n,at=at,bevel=b,closed=True,**k)
def around(n,f,r=1,a0=0):
    for i in range(n): a=a0+2*pi*i/n; f(a,r*math.cos(a),r*math.sin(a))
def bell(x,y,z,r,h,n=28):                                      # a nozzle, open below, thin and curved
    prof=[(r*(.34+.66*(t/9)**.62),z-h*t/9) for t in range(10)]; inner=[(p[0]-r*.045,p[1]+.002) for p in prof][::-1]
    turn([(r*.30,z+h*.12),(r*.36,z+h*.04)]+prof+inner+[(r*.22,z+h*.02),(0,z)],None,n,at=(x,y,0),mats=['steel','steel']+['gold']*3+['steel']*6+['steel']+['dark']*11)
    for t in (3,5,7): p=prof[t]; ring(p[0]+.012,p[1]-.008,p[1]+.008,'steel',n,at=(x,y,0))
part('pad')
# stand
turn([(0,.10),(1.16,.10),(1.20,.075),(1.20,-.02),(1.12,-.06),(0,-.06)],'dark',56,bevel=.006); turn([(.62,.105),(.62,.13),(1.02,.13),(1.02,.105)],'steel',56,bevel=.004)
for i in range(36): a=2*pi*i/36; box(1.205,0,.028,.012,.105,.088,'gold' if i%2 else 'black',.002,rot=(0,0,a))
around(28,lambda a,x,y: box(.82,0,.135,.36,.018,.012,'dark',.002,rot=(0,0,a)))
for k in range(4):
    a=pi/4+k*pi/2; r=(0,0,a)
    plate([(.98,.10),(1.12,.10),(1.02,.62),(.80,1.02),(.70,1.02),(.70,.94),(.90,.58)],-.045,.045,'paint',.014,axis='y',rot=r); box(.625,0,.98,.17,.15,.09,'dark',.015,rot=r); tube([(.90,.075,.14),(.80,.075,.62)],.018,'chrome',8,rot=r); tube([(.90,-.075,.14),(.80,-.075,.62)],.018,'chrome',8,rot=r)
around(4,lambda a,x,y: tube([(x*.5,y*.5,-.02),(x*.5,y*.5,.13)],.04,'steel',10),1.8)

part('engine')
turn([(0,.74),(.44,.74),(.485,.77),(.50,.82),(.50,1.05),(.47,1.06),(0,1.06)],'dark',56,bevel=.004); ring(.512,.86,.90,'steel'); ring(.512,.98,1.02,'steel'); around(24,lambda a,x,y: box(.506,0,.94,.02,.022,.06,'steel',.003,rot=(0,0,a)))
bell(0,0,.74,.165,.40); around(4,lambda a,x,y: bell(x,y,.74,.150,.36),.305,pi/4); around(4,lambda a,x,y: tube(bend([(x*.55,y*.55,.75),(x*.6,y*.6,.60),(x,y,.62),(x,y,.74)],.05),.018,'chrome',8),.24,0)
point('fire',0,0,.36)

part('tank1')
Z0,Z1=1.06,2.74
turn([(0,Z0),(.47,Z0),(.50,Z0+.03),(.50,1.34),(.50,1.40),(.50,1.46),(.50,1.52),(.50,2.30),(.50,2.50),(.50,Z1-.03),(.47,Z1),(0,Z1)],None,64,mats=['steel','steel','white','paint2','white','paint','white','white','black','white','steel'])
for z in (1.10,1.62,2.10,2.68): ring(.508,z-.012,z+.012,'steel',64)
for s in (1,-1): box(s*.0,.53,1.90,.12,.075,1.52,'white',.03,seg=3,rot=(0,0,pi/2+s*pi/2)); tube([(s*.10,.515,1.12),(s*.10,.515,2.66)],.016,'chrome',8); tube([(s*.135,.51,1.12),(s*.135,.51,2.66)],.011,'gold',8)
for z in (1.3,1.6,1.9,2.2,2.5): box(0,.535,z,.33,.05,.028,'steel',.006); box(0,-.535,z,.13,.05,.028,'steel',.006)
frame(rounded(-.13,1.70,.13,2.05,.05),rounded(-.105,1.725,.105,2.025,.035),-.512,-.488,'steel',.004,axis='y'); box(0,-.497,1.875,.20,.02,.29,'white',.008); turn([(0,.02),(.018,.018),(.022,0)],'dark',10,axis='y',at=(.07,-.505,1.87),rot=(pi/2,0,0))
around(32,lambda a,x,y: turn([(0,.008),(.009,.006),(.011,0)],'steel',6,at=(x,y,2.68),rot=(0,pi/2,a),flat=True),.511)
[tube(bend([(s*.44,.10,1.25+j*1.2),(s*.56,.10,1.25+j*1.2)],.01),.03,'dark',8) for s in (1,-1) for j in (0,1)]

part('tank2')
z0,z1=2.74,3.92
turn([(0,z0),(.46,z0),(.46,z0+.03),(0,z0+.03)],'dark',48); turn([(.44,z0+.02),(.44,3.02),(.0,3.02)],'dark',40)
for i in range(16):
    a,b=2*pi*i/16,2*pi*(i+1)/16; p=lambda t,z:(.478*math.cos(t),.478*math.sin(t),z); tube([p(a,z0+.02),p(b,3.02)],.013,'steel',6); tube([p(b,z0+.02),p(a,3.02)],.013,'steel',6)
ring(.50,z0,z0+.045,'steel',64,.004); turn([(0,2.99),(.47,2.99),(.50,3.02),(.50,3.14),(.50,3.22),(.50,3.58),(.485,3.70),(.43,3.88),(.42,z1),(0,z1)],None,64,mats=['steel','steel','white','paint','white','white','white','steel','steel'])
for z in (3.10,3.40,3.60): ring(.507,z-.010,z+.010,'steel',64)
around(4,lambda a,x,y:(box(.505,0,3.50,.07,.10,.16,'white',.02,rot=(0,0,a)),[turn([(.012,0),(.030,.05),(.026,.05),(.008,0)],'dark',14,axis='x',at=(.54*math.cos(a)-dy*math.sin(a),.54*math.sin(a)+dy*math.cos(a),3.50+dz),rot=(0,pi/2,a),closed=True) for dy,dz in ((.028,.04),(-.028,.04),(.028,-.04),(-.028,-.04))]),1,pi/4)
for s in (1,-1): tube(bend([(s*.10,.505,3.05),(s*.10,.505,3.60),(s*.09,.44,3.86)],.06),.015,'chrome',8)
around(40,lambda a,x,y: box(.503,0,3.30,.010,.012,.12,'dark',.002,rot=(0,0,a)))

part('nose')
C=[(.425,3.92),(.435,3.96),(.425,4.00),(.18,4.62),(.165,4.66),(.0,4.67)]; turn([(0,3.92)]+C,None,56,mats=['steel','steel','dark','white','steel','steel'])
sl=math.atan2(.245,.62)
def onCone(a,z,out=0): r=.425-(z-4.0)*.395+out; return (r*math.cos(a),r*math.sin(a),z)
# one big window looks at the player and a hatch sits next to it. Two windows side by side looked like the eyes of a face
F0=-pi/2-.42
for a,k in ((F0,1.32),(F0+pi*.92,1.0)):
    p=onCone(a,4.31,.004); R3=(0,pi/2-sl,a); q=lambda pr: [(r*k,z) for r,z in pr]
    turn(q([(.062,0),(.066,.016),(.088,.016),(.092,0)]),'chrome',32,at=p,rot=R3,closed=True); turn(q([(0,.008),(.064,.006)]),'glass',28,at=p,rot=R3); turn(q([(0,.002),(.064,.002)]),'black',28,at=p,rot=R3)
for a in (F0+1.32,F0-1.32):
    p=onCone(a,4.27,.004); R3=(0,pi/2-sl,a); box(0,0,0,.33,.235,.016,'dark',.02,at=p,rot=R3); box(0,0,.008,.305,.21,.020,'white',.02,at=p,rot=R3); box(-.02,.062,.022,.10,.014,.014,'chrome',.004,at=p,rot=R3)
for i in range(3): z=4.10+i*.17; r=.425-(z-4.0)*.395; ring(r+.006,z-.006,z+.006,'steel',56)
ring(.440,3.94,3.985,'paint',56)
part('tower')
for k in range(4): a=pi/4+k*pi/2; tube([(.12*math.cos(a),.12*math.sin(a),4.64),(.045*math.cos(a),.045*math.sin(a),5.02)],.012,'paint',8)
for z,r in ((4.76,.094),(4.89,.070)): tube([(r*math.cos(pi/4+i*pi/2),r*math.sin(pi/4+i*pi/2),z) for i in range(4)],.008,'paint',6,closed=True)
turn([(0,4.98),(.058,4.99),(.062,5.03),(.062,5.32),(.050,5.37),(.018,5.50),(0,5.52)],None,24,mats=['steel','paint','white','paint','paint','paint']); around(4,lambda a,x,y: turn([(.010,0),(.024,.075),(.019,.075),(.006,0)],'steel',12,at=(x*.052,y*.052,5.06),rot=(0,pi*.80,a),closed=True))
point('top',0,0,5.5)

part('booster')
turn([(0,.62),(.21,.62),(.24,.65),(.24,1.02),(.24,1.12),(.24,2.55),(.24,2.72),(.24,2.86),(.225,3.02),(.18,3.20),(.10,3.36),(.035,3.43),(0,3.44)],None,44,mats=['dark','steel','white','black','white','paint','white','paint','paint','paint','paint','steel'])
bell(0,0,.62,.17,.30,26)
for z in (.68,1.55,2.10,2.80): ring(.247,z-.011,z+.011,'steel',44)
for z in (1.02,2.42): [tube([(-.16,s*.10,z),(-.31,s*.05,z+.05)],.020,'dark',8) for s in (1,-1)]; box(-.245,0,z+.02,.05,.24,.08,'dark',.012)
box(.0,.245,1.75,.055,.035,1.9,'white',.012); tube([(.05,.243,.72),(.05,.243,2.76)],.009,'chrome',6); around(20,lambda a,x,y: turn([(0,.007),(.007,.005),(.009,0)],'steel',6,at=(x,y,2.80),rot=(0,pi/2,a),flat=True),.249)
turn([(0,.05),(.018,.04),(.03,0)],'steel',10,axis='x',at=(.236,0,2.98),rot=(0,pi/2,0)); point('bfire',0,0,.32)

part('fin')
O=[(.495,.88),(.495,1.62),(.60,1.56),(.98,1.02),(1.00,.66),(.93,.62),(.62,.84)]; prof=[(x,z) for x,z in O]
plate(prof,-.032,.032,'paint',.026,axis='y',seg=3); plate([(.70,1.35),(.965,.98),(.985,.80),(.70,1.18)],-.036,.036,'white',.006,axis='y'); box(.505,0,1.25,.05,.11,.72,'steel',.012); [turn([(0,.045),(.012,.043),(.015,.036),(.015,-.036),(.012,-.043),(0,-.045)],'steel',8,axis='y',at=(.505,0,z)) for z in (.98,1.16,1.34,1.52)]
tube([(.97,0,.64),(.985,0,.55)],.022,'dark',10); turn([(0,.02),(.07,.018),(.075,0),(.07,-.012),(0,-.012)],'dark',18,at=(.99,0,.545))
# the parachute the capsule comes home with: its middle is where the lines meet
part('chute')
def dome(a,q): k=1+.030*math.cos(16*a)*q; r=1.45*math.sin(q*1.30)*k; return (r*math.cos(a),r*math.sin(a),2.05+1.02*math.cos(q*1.30)-.05*abs(math.sin(8*a))*q)
for out in (0,1):
    bm=bmesh.new(); n=96; m=12; g=[[bm.verts.new(V(dome(2*pi*i/n,max(.045,j/m)))-V((0,0,.012*out))) for i in range(n)] for j in range(m+1)]
    for j in range(m):
        for i in range(n): q=[g[j][i],g[j+1][i],g[j+1][(i+1)%n],g[j][(i+1)%n]]; f=bm.faces.new(q if not out else q[::-1]); f.material_index=ID['paint' if (i*16//n)%2 else 'white']
    me=bpy.data.meshes.new('m'); bm.normal_update(); bm.to_mesh(me); bm.free(); [me.materials.append(bpy.data.materials[x]) for x in MATS]; [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); PARTS['chute'].append(o)
for i in range(16): a=2*pi*i/16; p=V(dome(a,1)); tube([(0,0,0),p*.5,p],.007,'white',5)
turn([(0,.05),(.05,.03),(.05,-.03),(0,-.05)],'dark',12)
fin=[[0,0,0,pi/4+k*pi/2] for k in range(4)]
save('rocket',{'slots':{'booster':[[.80,0,0,0],[-.80,0,0,pi]],'fin':fin}},around={})

# The train for the counting game: a small steam engine, a wagon in two halves (what is loaded sits between them), wheels, rods, track and numbers.
# python rail.py   Runs to +x, the player looks at the side -y, z is up, the top of the rails is at z=0. A wagon and its coupling are 2.1 long.
from kit3d import *
rad=math.radians; FONT=os.environ.get('FONT') or HERE+'/baloo700.ttf'
def ring(r,a,b,mat,n=40,t=.03,at=(0,0,0),axis='x',bev=.004): turn([(r-t,a),(r,a),(r,b),(r-t,b)],mat,n,axis=axis,at=at,bevel=bev,closed=True)
def both(f):
    for s in (1,-1): f(s)
def spokes(R,n,rim,hub,w,mat,at=(0,0,0),phase=0):
    for i in range(n):
        a=phase+2*pi*i/n; L=R-rim-hub*.6; m=(R-rim+hub*.6)/2; box(0,0,0,L,w,R*.085,mat,.006,at=(at[0]+math.cos(a)*m,at[1],at[2]+math.sin(a)*m),rot=(0,-a,0))

part('engine')
# frame, footplate, red beams with buffers
box(0,0,.36,2.34,.46,.18,'black',.012); box(0,0,.515,2.42,1.00,.045,'black',.012); both(lambda s: box(0,s*.492,.50,2.42,.022,.075,'paint2',.006))
for s in (1,-1):
    box(s*1.235,0,.42,.06,1.00,.25,'paint2',.014); frame(rounded(-.485,.305,.485,.535,.02),rounded(-.462,.328,.462,.512,.014),s*1.268-.004,s*1.268+.004,'white',.002)
    for y in (.31,-.31): turn([(0,.0),(.052,.0),(.052,.05),(.030,.055),(.030,.12),(.082,.125),(.086,.14),(.070,.158),(0,.166)],None,24,axis='x',at=(s*1.262,y,.42),rot=(0,s*pi/2,0),mats=['black','black','black','steel','chrome','chrome','chrome','chrome'])
    tube(bend([(s*1.26,0,.43),(s*1.36,0,.43),(s*1.37,0,.36),(s*1.31,0,.34)],.03),.016,'steel',8)
# the plough in front of the wheels
for i in range(9): y=(i-4)*.105; tube([(1.24,y,.31),(1.24+.23-.03*abs(i-4),y*.90,.055)],.016,'paint2',8)
tube([(1.36,-.40,.05),(1.47,-.12,.05),(1.47,.12,.05),(1.36,.40,.05)],.020,'paint2',8)
# boiler with brass bands, smokebox with its door
Z=.98
turn([(0,-.42),(.352,-.42),(.352,.78),(0,.78)],'paint',56,axis='x',at=(0,0,Z)); [ring(.360,x-.016,x+.016,'gold',56,at=(0,0,Z)) for x in (-.27,.02,.31,.60)]
turn([(0,.76),(.368,.76),(.372,.78),(.372,1.06),(.362,1.085),(.335,1.092),(0,1.092)],'black',56,axis='x',at=(0,0,Z)); ring(.378,.768,.796,'gold',56,at=(0,0,Z))
turn([(.292,1.090),(.300,1.104),(.286,1.120),(.20,1.146),(.10,1.158),(0,1.160)],'black',48,axis='x',at=(0,0,Z)); ring(.312,1.088,1.106,'steel',48,.018,at=(0,0,Z),bev=.003)
for z in (.13,-.13): box(1.143-.012*0,.15,Z+z,.018,.30,.032,'steel',.006); turn([(0,-.026),(.018,-.026),(.018,.026),(0,.026)],'steel',10,axis='z',at=(1.128,.305,Z+z))
turn([(0,.020),(.020,.020),(.022,-.02),(0,-.02)],'chrome',14,axis='x',at=(1.185,0,Z)); turn([(.052,-.007),(.064,-.007),(.064,.007),(.052,.007)],'chrome',24,axis='x',at=(1.192,0,Z),closed=True); [tube([(1.192,0,Z),(1.192,.055*math.cos(a),Z+.055*math.sin(a))],.006,'chrome',6) for a in (0,pi/2,pi,-pi/2)]
for a in range(0,360,30): p=(1.093,.342*math.cos(rad(a)),Z+.342*math.sin(rad(a))); turn([(0,.010),(.009,.008),(.011,0)],'steel',6,axis='x',at=p,flat=True)
plate([(-.30,.52),(.30,.52),(.24,.66),(-.24,.66)],.80,1.04,'black',.012)                       # saddle under the smokebox
# chimney, dome, sand box, valves, whistle
turn([(.205,1.300),(.175,1.335),(.138,1.375),(.118,1.43),(.112,1.52),(.122,1.665),(.128,1.69)],'black',40,at=(.93,0,0)); turn([(.126,1.685),(.150,1.690),(.176,1.715),(.180,1.742),(.166,1.756),(.140,1.756),(.118,1.735),(.108,1.60),(0,1.60)],None,40,at=(.93,0,0),mats=['gold']*6+['dark','dark']); point('smoke',.93,0,1.76)
turn([(.222,1.292),(.196,1.325),(.168,1.355),(.156,1.40),(.156,1.50),(.146,1.560),(.118,1.605),(.070,1.632),(0,1.640)],'gold',44,at=(.455,0,0)); ring(.162,1.405,1.425,'gold',44,.02,at=(.455,0,0),axis='z',bev=.003)
turn([(.165,1.300),(.138,1.330),(.118,1.355),(.112,1.45),(.098,1.490),(.060,1.510),(0,1.515)],'paint',36,at=(.155,0,0)); ring(.120,1.360,1.380,'gold',36,.02,at=(.155,0,0),axis='z',bev=.003); turn([(.030,1.51),(.034,1.525),(.018,1.54),(0,1.542)],'gold',16,at=(.155,0,0))
for y in (.055,-.055): turn([(.040,1.31),(.040,1.36),(.024,1.365),(.024,1.45),(.034,1.455),(.034,1.475),(.012,1.485),(0,1.486)],'gold',18,at=(-.10,y,0))
turn([(.014,1.32),(.014,1.42),(.030,1.425),(.032,1.50),(.024,1.515),(0,1.52)],'gold',16,at=(-.235,-.09,0)); point('whistle',-.235,-.09,1.53)
# head lamp
box(1.075,0,1.392,.10,.13,.075,'black',.012); turn([(0,-.095),(.080,-.095),(.098,-.075),(.100,.050),(.112,.055),(.112,.075),(.094,.078),(.088,.062),(0,.062)],None,32,axis='x',at=(1.085,0,1.51),mats=['black','black','black','gold','gold','gold','gold','chrome']); turn([(.090,.058),(.060,.076),(0,.084)],'lamp',28,axis='x',at=(1.085,0,1.51)); turn([(.040,.095),(.034,.135),(0,.14)],'gold',16,axis='z',at=(1.06,0,1.51)); point('lamp',1.17,0,1.51)
# cab: sides with a window, front wall, roof
C0,C1=-1.03,-.40
for s in (1,-1):
    y=s*.452; a,b=y-.016,y+.016; box((C0+C1)/2,y,.78,C1-C0,.032,.49,'paint',.006); frame(rounded(C0,1.02,C1,1.62,.012,5),rounded(C0+.105,1.105,C1-.105,1.535,.05,5),a,b,'paint',.005,axis='y')
    frame(rounded(C0+.088,1.088,C1-.088,1.552,.06,5),rounded(C0+.112,1.112,C1-.112,1.528,.046,5),y+s*.016-.008,y+s*.016+.008,'gold',.003,axis='y')
    frame(rounded(C0+.05,.575,C1-.05,.985,.03,4),rounded(C0+.064,.589,C1-.064,.971,.022,4),y+s*.0175-.0025,y+s*.0175+.0025,'gold',.001,axis='y')         # a thin golden line
    tube(bend([(C1+.02,s*.50,.56),(C1+.02,s*.50,1.45)],.02),.012,'gold',8); tube([(C1+.02,s*.46,1.45),(C1+.02,s*.50,1.45)],.012,'gold',8)
    box((C0+C1)/2,s*.492,1.085,(C1-C0)*.74,.075,.026,'seat',.008)                                    # arm rest
    for z,q in ((.40,.30),(.22,.24)): box(-.86,s*.47,z,q,.12,.018,'black',.004)
    for x in (-.98,-.74): box(x,s*.44,.33,.018,.05,.36,'black',.004)
box(C1,0,1.05,.030,.90,1.10,'paint',.006); box(C0,0,.80,.030,.90,.52,'paint',.006)
for y in (.27,-.27): turn([(.082,0),(.098,0),(.098,.020),(.082,.020)],'gold',28,axis='x',at=(C1+.012,y,1.43),closed=True); turn([(0,.010),(.084,.010)],'glass',24,axis='x',at=(C1+.012,y,1.43))
n=14; O=[(-.56+1.12*i/n,1.62+.155*(1-(2*i/n-1)**2)) for i in range(n+1)]; plate(O+[(y,z-.032) for y,z in O[::-1]],C0-.14,C1+.12,'white',.006,angle=60); plate([(y,z+.004) for y,z in O]+[(y,z-.036) for y,z in O[::-1]],C1+.112,C1+.135,'paint2',.003,angle=60); plate([(y,z+.004) for y,z in O]+[(y,z-.036) for y,z in O[::-1]],C0-.155,C0-.132,'paint2',.003,angle=60)
plate([(-.45,1.60)]+[(y,z-.03) for y,z in O[2:-2]]+[(.45,1.60)],C1-.012,C1+.012,'paint',.002,angle=60)
box((C0+C1)/2,0,1.838,.22,.20,.030,'white',.010); box((C0+C1)/2,0,1.80,.17,.15,.05,'dark',.006)
turn([(0,-.455),(.30,-.455),(.30,-.43),(0,-.43)],'black',32,axis='x',at=(0,0,.95)); box(-.462,0,.80,.02,.17,.13,'fire',.01); [turn([(0,.02),(.045,.02),(.05,0)],'gold',16,axis='x',at=(-.455,y,z),rot=(0,-pi/2,0)) for y,z in ((-.16,1.20),(.0,1.24),(.16,1.20))]; tube([(-.47,-.2,1.05),(-.60,.05,1.10)],.012,'chrome',8)
# coal behind the cab
box(-1.135,0,.72,.21,.90,.38,'paint',.012); box(-1.135,0,.915,.235,.93,.022,'gold',.005)
r=random.Random(3)
for i in range(44):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); w=r.uniform(.030,.055); x,y=r.uniform(-.075,.075),r.uniform(-.40,.40)
    for v in bm.verts: v.co*=r.uniform(.75,1.15)
    finish(bm,'black',0,at=(-1.135+x,y,.925+.085*(1-abs(x)/.09)*(1-(abs(y)/.44)**2)+r.uniform(-.01,.02)),rot=(r.uniform(0,6),r.uniform(0,6),0),scale=(w,w,w*.8),flat=True)
# rails to hold on to, pipes, cylinders
for s in (1,-1):
    tube([(-.38,s*.385,1.12),(1.04,s*.385,1.12)],.013,'gold',10); [tube([(x,s*.34,1.10),(x,s*.385,1.12)],.014,'gold',8) for x in (-.30,.05,.40,.74,1.02)]
    tube(bend([(.93,s*.30,.80),(.93,s*.44,.72),(.90,s*.45,.50)],.08),.040,'black',12)
    turn([(0,-.20),(.112,-.20),(.128,-.185),(.128,.185),(.112,.20),(0,.20)],None,32,axis='x',at=(.86,s*.47,.33),mats=['chrome','chrome','paint','chrome','chrome']); [ring(.134,.86+x-.012,.86+x+.012,'gold',32,at=(0,s*.47,.33)) for x in (-.15,.15)]; turn([(.05,.20),(.05,.225),(.02,.235),(0,.235)],'chrome',18,axis='x',at=(.86,s*.47,.33))
    tube([(.42,s*.47,.33),(.68,s*.47,.33)],.017,'chrome',10); [box(.53,s*.47,.33+z,.34,.045,.020,'steel',.004) for z in (.062,-.062)]
    tube(bend([(-.32,s*.40,.62),(-.10,s*.42,.62),(-.05,s*.40,.80),(.10,s*.37,.86)],.05),.014,'gold',8); box(.30,s*.43,.585,.40,.09,.10,'black',.02)
    turn([(0,.13),(.072,.12),(.078,.02),(.078,-.10),(0,-.10)],'black',24,axis='x',at=(-.16,s*.43,.62))
point('cross',.42,-.47,.33); point('drive',-.42,0,.30); point('front',.22,0,.30); point('guide',.93,0,.17); point('fire',-.50,0,.85)

part('wheel')                                                     # r = .30, its outside looks to -y. The pin of the rods is at .13 below the middle
R=.30; turn([(R-.062,-.036),(R-.004,-.036),(R,-.030),(R,.026),(R+.030,.034),(R+.030,.050),(R-.062,.050)],None,56,axis='y',mats=['steel','steel','chrome','steel','steel','steel','paint2'],closed=True,bevel=.002)
turn([(0,-.052),(.030,-.052),(.034,-.045),(.062,-.044),(.066,-.036),(.066,.040),(0,.040)],None,28,axis='y',mats=['chrome','chrome','paint2','paint2','paint2','paint2']); spokes(R,12,.055,.062,.044,'paint2')
o=arc(0,0,R-.050,58,122,12); plate(o+[(x,z) for x,z in arc(0,-.02,.165,118,62,8)],-.030,.030,'paint2',.006,axis='y')
turn([(0,-.044),(.040,-.044),(.044,-.036),(.044,.01),(0,.01)],'paint2',20,axis='y',at=(0,0,-.13)); turn([(0,-.140),(.020,-.140),(.022,-.130),(.022,-.03)],'chrome',16,axis='y',at=(0,0,-.13))
part('small')                                                     # r = .17, for the wagons and in front of the engine
R=.17; turn([(R-.040,-.030),(R-.003,-.030),(R,-.025),(R,.022),(R+.022,.030),(R+.022,.042),(R-.040,.042)],None,40,axis='y',mats=['steel','steel','chrome','steel','steel','steel','paint2'],closed=True,bevel=.002); turn([(0,-.046),(.026,-.046),(.030,-.036),(.044,-.032),(.046,.03),(0,.03)],None,20,axis='y',mats=['chrome','chrome','paint2','paint2','paint2']); spokes(R,8,.036,.044,.036,'paint2')
part('pairs')                                                     # the wheels of a wagon in one piece
for x in (.56,-.56):
    tube([(x,-.30,.17),(x,.30,.17)],.022,'steel',6)
    for t in (1,-1): turn([(.125,-.030),(.17,-.030),(.17,.030),(.125,.030)],'steel',20,axis='y',at=(x,-t*.30,.17),closed=True); turn([(0,-.030),(.04,-.030),(.04,.03),(0,.03)],'paint2',10,axis='y',at=(x,-t*.30,.17)); spokes(.17,6,.036,.044,.030,'paint2',at=(x,-t*.30,.17))
part('axle'); tube([(0,-.34,0),(0,.34,0)],.022,'steel',10)

part('rod')                                                       # joins the two big wheels: from its middle .32 to both sides
for x in (.32,-.32): turn([(0,-.026),(.036,-.026),(.044,-.020),(.044,.020),(.036,.026),(0,.026)],None,22,axis='y',at=(x,0,0),mats=['gold','steel','steel','steel','gold'])
plate([(-.31,-.020),(.31,-.020),(.31,.020),(-.31,.020)],-.012,.012,'steel',.004,axis='y'); box(0,-.0125,0,.50,.004,.016,'paint2',.002)
part('piston')                                                    # from the pin (0,0,0) to the crosshead .56 further to the right
turn([(0,-.024),(.034,-.024),(.040,-.018),(.040,.018),(0,.022)],None,22,axis='y',mats=['gold','chrome','chrome','chrome']); plate([(.0,-.026),(.56,-.017),(.56,.017),(.0,.026)],-.011,.011,'steel',.004,axis='y'); turn([(0,-.024),(.024,-.024),(.028,-.018),(.028,.018),(0,.022)],None,18,axis='y',at=(.56,0,0),mats=['gold','chrome','chrome','chrome'])
part('cross'); box(.0,0,0,.13,.060,.100,'steel',.012); turn([(0,-.055),(.022,-.055),(.022,0)],'chrome',14,axis='y')

# the wagon: chassis, floor, ends and the side behind
P0,P1=.485,.815; W2=.475; BED=.735; CUP=.335
part('wagon')
both(lambda s: box(0,s*.20,.36,1.80,.055,.13,'black',.010)); [box(x,0,.36,.05,.42,.10,'black',.006) for x in (-.55,0,.55)]; box(0,0,.455,1.86,.94,.050,'seat',.008)
for s in (1,-1):
    box(s*.915,0,.38,.055,.90,.17,'paint2',.012)
    for y in (.29,-.29): turn([(0,0),(.042,0),(.042,.035),(.022,.04),(.022,.082),(.064,.086),(.067,.098),(.050,.112),(0,.116)],None,20,axis='x',at=(s*.94,y,.38),rot=(0,s*pi/2,0),mats=['black','black','black','steel','chrome','chrome','chrome','chrome'])
    for k in range(3): box(s*.905,0,P0+.055+k*.108,.034,.93,.102,'paint',.008)
    [box(s*.926,y,(P0+P1)/2,.022,.040,P1-P0+.02,'black',.004) for y in (.28,-.28)]; box(s*.905,0,P1+.004,.052,.98,.026,'gold',.011)
for k in range(3): box(0,W2-.012,P0+.055+k*.108,1.80,.034,.102,'paint',.008)
box(0,W2-.012,P1+.004,1.86,.052,.026,'gold',.011); [box(x,W2+.008,(P0+P1)/2,.040,.022,P1-P0+.02,'black',.004) for x in (-.62,0,.62)]
[box(0,-.36+j*.18,BED-.016,1.77,.172,.030,'seat',.006) for j in range(5)]                                  # what is loaded lies high, so that it is seen over the side
tube(bend([(.94,0,.38),(1.04,0,.37),(1.10,0,.37)],.02),.018,'steel',8); tube(bend([(-.94,0,.38),(-1.05,0,.36)],.02),.018,'steel',8)
for x in (.56,-.56):
    for s in (1,-1): plate([(x-.10,.40),(x+.10,.40),(x+.055,.13),(x-.055,.13)],s*.345-.012,s*.345+.012,'black',.006,axis='y'); box(x,s*.375,.175,.10,.050,.095,'black',.012); turn([(0,.012),(.026,.010),(.030,0)],'gold',14,axis='y',at=(x,s*.402,.175),rot=(s*-pi/2,0,0))
    for s in (1,-1): [box(x,s*.372,.295+j*.018,.30-.05*j,.042,.013,'steel',.003) for j in range(4)]                                     # leaf springs
part('side')                                                      # the side in front, with the white plate for the number
for k in range(3): box(0,-W2+.012,P0+.055+k*.108,1.80,.034,.102,'paint',.008)
box(0,-W2+.012,P1+.004,1.86,.052,.026,'gold',.011); [box(x,-W2-.008,(P0+P1)/2,.040,.022,P1-P0+.02,'black',.004) for x in (-.62,.62)]
for x in (-.88,.88): box(x,-W2-.004,(P0+P1)/2,.055,.030,P1-P0+.03,'black',.006)
for x in (-.62,.62): [turn([(0,.008),(.010,.006),(.012,0)],'steel',6,axis='y',at=(x,-W2-.019,z),rot=(pi/2,0,0),flat=True) for z in (.54,.65,.76)]
turn([(0,.022),(.236,.022),(.244,.030),(.262,.036),(.272,.022),(.272,0),(0,0)],None,56,axis='y',at=(0,-W2-.012,.590),rot=(pi/2,0,0),mats=['white','white','gold','gold','gold','gold']); [turn([(0,.008),(.010,.006),(.012,0)],'gold',8,axis='y',at=(.215*math.cos(a),-W2-.036,.590+.215*math.sin(a)),rot=(pi/2,0,0)) for a in (pi/4,3*pi/4,-pi/4,-3*pi/4)]
point('plate',0,-W2-.036,.590)
part('cup'); turn([(.118,0),(.150,0),(.158,.012),(.150,.026),(.136,.026),(.118,.006)],'lamp',36,closed=True); turn([(0,.003),(.12,.003)],'black',28)       # one place for one thing, on the floor of the wagon
def places(n):
    if n<=5: return [((i-(n-1)/2)*CUP,0) for i in range(n)]
    return [((i-2)*CUP,.195) for i in range(5)]+[((i-2)*CUP,-.195) for i in range(n-5)]
for n in range(1,11):                                             # a whole load of plain round things, for the train that is far away
    part('load%d'%n)
    for x,y in places(n): turn([(0,-.150)]+[(.150*math.cos(a),.150*math.sin(a)) for a in [rad(d) for d in (-60,-30,0,30,60)]]+[(0,.150)],'paint',14,at=(x,y,BED+.128)); turn([(0,.045),(.010,.04),(.013,0)],'black',5,at=(x,y,BED+.128+.140),flat=True)
part('tail'); box(0,0,0,.07,.11,.13,'black',.014); turn([(.050,0),(.050,.020),(.040,.026),(0,.034)],None,20,axis='x',at=(-.034,0,0),rot=(0,-pi/2,0),mats=['chrome','tail','tail'])

# track: a straight piece of 1.05. The game bends it into a circle (bend in js/engine/model.js)
def rails(path,s0,s1,n,sleepers):
    S=[(-.030,-.060),(.030,-.060),(.030,-.048),(.010,-.042),(.010,-.026),(.025,-.020),(.025,0),(-.025,0),(-.025,-.020),(-.010,-.026),(-.010,-.042),(-.030,-.048)]
    for y0 in (.30,-.30):
        bm=bmesh.new(); rows=[]
        for i in range(n+1): rows.append([bm.verts.new(path(s0+(s1-s0)*i/n,y0+a,b)) for a,b in S])
        for a,b in zip(rows,rows[1:]):
            for j in range(len(S)): bm.faces.new([a[j],a[(j+1)%len(S)],b[(j+1)%len(S)],b[j]])
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
        finish(bm,'steel',0,flat=True)[0]['keep']=1                        # the light version keeps its joints too, or the ring gets corners
    for i in range(sleepers):
        s=s0+(s1-s0)*(i+.5)/sleepers; a=path(s,0,0); b=path(s+.01,0,0); box(0,0,0,.145,.94,.070,'seat',.012,at=(a[0],a[1],-.095),rot=(0,0,math.atan2(b[1]-a[1],b[0]-a[0])))
        for y0 in (.30,-.30):
            for d in (.045,-.045): p=path(s,y0+d,-.055); turn([(0,.014),(.012,.012),(.015,0)],'dark',6,at=p,flat=True)[0]['fine']=1
part('track'); rails(lambda s,y,z:(s,y,z),-.525,.525,5,4)

# numbers and signs, .40 high, their middle at 0,0,0, front to -y
F=bpy.data.fonts.load(FONT)
def sign(name,text,h=.40,deep=.050,b=.010):
    part(name); c=bpy.data.curves.new('t','FONT'); c.font=F; c.body=text; c.size=h/.62; c.extrude=deep/2-b; c.bevel_depth=b; c.bevel_resolution=2; c.resolution_u=5; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); xs=[v.co.x for v in bm.verts]; ys=[v.co.y for v in bm.verts]; m=V(((min(xs)+max(xs))/2,(min(ys)+max(ys))/2,0)); [setattr(v,'co',v.co-m) for v in bm.verts]
    finish(bm,'paint',0,rot=(pi/2,0,0),angle=30)
for i in range(11): sign('n%d'%i,str(i))
for k,t in (('plus','+'),('minus','\u2212'),('equal','=')): sign(k,t)
if __name__=='__main__': save('rail',{'pitch':2.1,'r':[.30,.17],'crank':.13,'piece':1.05,'bed':BED,'cup':CUP},around={'side':['wagon'],'wagon':['side']},low=.3,lows={'small':.22,'pairs':.22,'cup':.5,'wheel':.26,**{'n%d'%i:.24 for i in range(11)}})

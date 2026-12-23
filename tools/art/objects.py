import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *
O={}
def obj(f): O[f.__name__]=f; return f
def cc(name,model,rot=(0,0,0),keep=None,tilt=.16):
    def f(): bring(model,rot,keep); return tilt
    O[name]=f
cc('apple','food_apple_01',(0,0,.4)); cc('duck','rubber_duck_toy',(0,0,-.5)); cc('elephant','carved_wooden_elephant',(0,0,.25)); cc('horse','horse_statue_01',(0,0,.3)); cc('jug','jug_01',(0,0,.15)); cc('lemon','lemon',(.15,.7,.2))
cc('onion','yellow_onion'); cc('anar','food_pomegranate_01',(0,0,.5)); cc('ainak','round_spectacles',(.25,0,.5)); cc('gamla','planter_pot_clay'); cc('ghadi','wall_clock',(0,0,.18),tilt=.05); cc('dhakkan','brass_pot_01',tilt=.3); cc('ship','ship_pinnace',(0,0,.55),tilt=.12); cc('cake','carrot_cake',tilt=.5); cc('kiwi','food_kiwi_01'); cc('lychee','food_lychee_01'); cc('lime','food_lime_01',(.1,.5,0)); cc('ukulele','Ukulele_01',(0,.35,.25)); cc('chammach','wooden_spoon',(1.25,0,.7)); cc('hammer','cross_pein_hammer',(0,.5,.3))
cc('thermos','modified_thermos',(0,0,.4)); cc('doorbeen','binoculars',(.3,0,.5),tilt=.3); cc('dibba','wooden_crate_01',(0,0,.5),tilt=.4); cc('sher','lion_head',(0,0,.25)); cc('vriksh','tree_small_02',tilt=.03); cc('gyan','book_encyclopedia_set_01',(0,0,.35),tilt=.2); cc('cake2','strawberry_chocolate_cake',(0,0,.4),tilt=.5); cc('puranifootball','dirty_football')
WOOD=lambda c=0x9a6234: M(c,.45,mix=(0x5f3517,3,1.6,(1,1,9)),bump=(30,.25))
GOLD=lambda: M(0xffc23a,.18,1)
LEAF=lambda c=0x2f8a2a: M(c,.42,sss=.05,mix=(0x1d5c1c,6,2),coat=.2)
def leaf(loc,rot,L=.34,W=.15,m=None): return petal(L,W,.25,.5,m or LEAF(),loc,rot)
@obj
def mango(s=1):
    def f(a,b,d):
        t=(d.z+1)/2; return 1
    vs=ball(.5,mat=None,seg=96)
    for v in vs.data.vertices:
        x,y,z=[c*2 for c in v.co]; t=(z+1)/2; r=.60+.24*math.sin(pi*min(1,max(0,t*.92+.06)))**.8; c=.20*math.sin(t*pi*.9)-.16*(1-t)**2; v.co=(.5*(x*r*.98+c*.55-.08),.5*y*r*.86,.5*(z*1.05+.02*math.sin(3*x)))
    m=M(0xffb01a,.32,sss=.15,coat=.3,two=(0xb81f0c,.0,.66)); n=m.node_tree.nodes; vs.data.materials.append(m)
    tube([(.02,0,.5),(.04,0,.58),(.10,0,.66)],.022,WOOD(0x5b3a1c),radii=[1.3,1,.9]); leaf((.06,0,.6),(0,-.25,.35),.5,.17); leaf((.05,.03,.6),(.2,.1,2.7),.42,.15); return .1
@obj
def orange():
    ball(.5,mat=M(0xff8a10,.42,sss=.12,coat=.25,bump=(46,.55),mix=(0xff7400,3,1.4)),fn=lambda a,b,d:1-.05*math.exp(-((math.pi-a)/.25)**2)-.08*math.exp(-(a/.16)**2)); 
    for k in range(5): petal(.09,.05,.1,.2,LEAF(0x4e7a2c),(0,0,.458),(0,-.1,k*1.257))
    leaf((0,0,.46),(0,-.5,.5),.42,.19); return .22
@obj
def tomato():
    ball(.5,mat=M(0xe2210f,.16,sss=.12,coat=.7,mix=(0xf0451a,2,1.3)),scale=(1,1,.82),fn=lambda a,b,d:1+.035*math.cos(5*b+.4)*max(0,math.sin(a))**.5*(1 if a<1.9 else .4)-.14*math.exp(-(a/.3)**2)); g=LEAF(0x3c7d26)
    for k in range(6): petal(.3,.075,.1,-.55+.2*(k%2),g,(0,0,.345),(0,-.15,k*1.047+.2))
    tube([(0,0,.33),(.01,0,.42),(.05,0,.5)],.022,g,radii=[1.4,1,1.1]); return .3
@obj
def watermelon():
    rind=M(0x2f8f35,.3,coat=.35); n=rind.node_tree.nodes; l=rind.node_tree.links; b=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],s.inputs[0]); at=n.new('ShaderNodeMath'); at.operation='ARCTAN2'; l.new(s.outputs[1],at.inputs[0]); l.new(s.outputs[2],at.inputs[1])
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=7; no.inputs['Detail'].default_value=5; l.new(tc.outputs['Object'],no.inputs[0]); ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; l.new(no.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=.55; l.new(at.outputs[0],ad.inputs[2])
    si=n.new('ShaderNodeMath'); si.operation='MULTIPLY'; l.new(ad.outputs[0],si.inputs[0]); si.inputs[1].default_value=10; sn=n.new('ShaderNodeMath'); sn.operation='SINE'; l.new(si.outputs[0],sn.inputs[0]); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[0].color=srgb(0x0f4a1c); r.color_ramp.elements[1].position=.62; r.color_ramp.elements[1].color=srgb(0x6fbf4a); l.new(sn.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    ball(.42,(.08,.25,.05),rind,(1.22,1,1),(0,.1,.35),64)
    # a slice in front
    red=M(0xe8202c,.35,sss=.2,mix=(0xff5a50,9,1.4),bump=(30,.3)); n0=36; R0,R1,R2=.40,.43,.47; th=.07
    def fan(r0,r1,mat,t=th):
        vs=[];fs=[]
        for i in range(n0+1):
            a=pi+pi*i/n0
            for r in (r0,r1):
                for y in(-t,t): vs.append((math.cos(a)*r,y,math.sin(a)*r))
        for i in range(n0): k=i*4; fs+=[(k,k+4,k+6,k+2),(k+1,k+3,k+7,k+5),(k+2,k+6,k+7,k+3),(k,k+1,k+5,k+4)]
        fs+=[(0,2,3,1),(n0*4,n0*4+1,n0*4+3,n0*4+2)]; return mesh(vs,fs,mat,smooth=False)
    P=[fan(.001,R0,red),fan(R0,R1,M(0xf3f5d8,.4,sss=.1)),fan(R1,R2,M(0x2d7d2f,.3,coat=.3))]; sd=M(0x1c120c,.25,coat=.5)
    for r,k in ((.18,3),(.29,6)):
        for i in range(k): a=pi+pi*(i+.5)/k; P.append(ball(.024,(math.cos(a)*r,-th-.004,math.sin(a)*r),sd,(.7,.5,1.2),(0,-a+pi/2,0),12))
    e=join(P); e.location=(-.12,-.38,-.02); e.rotation_euler=(-.12,.25,.1); return .16
@obj
def ball_():
    cs=[0xff3b30,0xffffff,0x1e7bff,0xffffff,0xffc400,0xffffff]; ms=[M(c,.18,coat=.6) for c in cs]; o=ball(.5,seg=96); 
    for m in ms: o.data.materials.append(m)
    for p in o.data.polygons: c=p.center; p.material_index=int(((math.atan2(c.y,c.x)/(2*pi))%1)*6)%6 if abs(c.z)<.487 else 1
    o.rotation_euler=(.5,.45,.3); return .1
@obj
def football():
    me=bpy.data.meshes.new('f'); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.5); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bmesh.ops.bevel(bm,geom=bm.verts[:]+bm.edges[:],offset=1/3*(bm.edges[0].calc_length()),affect='VERTICES',segments=1,profile=.5); 
    pent=[f for f in bm.faces if len(f.verts)==5]; idx=set(f.index for f in pent)
    for f in bm.faces: f.material_index=1 if len(f.verts)==5 else 0
    bmesh.ops.split_edges(bm,edges=bm.edges[:]); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1); 
    r=bmesh.ops.inset_individual(bm,faces=bm.faces[:],thickness=.012,depth=0); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=3,use_grid_fill=True)
    for v in bm.verts:
        edge=v.is_boundary; v.co=v.co.normalized()*(.488 if edge else .5)
    bm.to_mesh(me); bm.free(); o=link(bpy.data.objects.new('f',me)); shade(o,[M(0xf4f4f2,.3,coat=.4,bump=(120,.08)),M(0x14151a,.3,coat=.4,bump=(120,.08))]); ball(.485,mat=M(0x222222,.6)); o.rotation_euler=(.35,.3,.2); return .1
@obj
def grapes():
    m=[M(c,.2,sss=.2,coat=.4,mix=(0x7a3a8e,2,1.4)) for c in (0x4a1660,0x5a1d70,0x3a1150)]; P=[]
    for z in range(8):
        r=.30*(1-(z/8.2)**1.6)+.03; k=max(1,int(2*pi*r/.17)); 
        for i in range(k): a=2*pi*i/k+z*.7; P.append((math.cos(a)*r,math.sin(a)*r,.32-z*.115+R.uniform(-.02,.02)))
    for p in P: ball(.093,p,R.choice(m),(1,1,1.08),seg=28)
    tube([(0,0,.3),(.01,0,.48),(.07,0,.62)],.022,WOOD(0x6b4a26)); leaf((.02,0,.5),(0,-.2,.3),.45,.36,LEAF(0x4f9a35)); leaf((.0,0,.5),(.1,-.1,2.6),.36,.3,LEAF(0x4f9a35)); return .1
@obj
def icecream():
    c=M(0xd99a4e,.6,mix=(0xb87432,8,1.5)); lathe([(0,-.62),(.03,-.61),(.23,.02),(.25,.06),(.22,.06)],c); 
    for k in range(9):
        for s in(1,-1): tube([( (.03+.2*u)*math.cos(k*.698+s*u*1.7),(.03+.2*u)*math.sin(k*.698+s*u*1.7),-.6+.62*u) for u in [i/9 for i in range(10)]],.007,c)
    n=lambda s:(lambda a,b,d:1+.05*noise.noise(d*3+V((s,0,0)))+.03*noise.noise(d*9+V((s,0,0))))
    lathe([(.25,.04),(.285,.055),(.29,.09),(.25,.12)],M(0xff8fb2,.5,sss=.2),fn=lambda b,z:1+.05*math.sin(b*9)+.03*math.sin(b*5)); ball(.27,(0,0,.2),M(0xff8fb2,.5,sss=.25,mix=(0xff6f9b,4,1.5),bump=(22,.5)),fn=n(1)); ball(.225,(.02,0,.52),M(0xfff0cf,.5,sss=.25,mix=(0xffe2ab,4,1.4),bump=(22,.5)),fn=n(5))
    lathe([(0,.72),(.12,.71),(.2,.64),(.225,.54),(.222,.49),(.21,.49)],M(0x4a1f10,.15,coat=.8),fn=lambda b,z:1.03+(.02*math.sin(b*7) if z<.6 else 0)); ball(.065,(.02,0,.77),M(0xd4101c,.12,sss=.1,coat=.9)); tube([(.02,0,.82),(.05,0,.92),(.12,0,.97)],.009,M(0x4c7a2a)); return .06
@obj
def kite(c=(0xff2d55,0xffc400,0x12b5ff,0x34c759)):
    q=[(0,.5),(.42,.12),(0,-.5),(-.42,.12)]; bow=lambda x,z:.05-.32*x*x
    def panel(a,b,c1,m):
        n=10;vs=[];fs=[];ix={}
        for i in range(n+1):
            for j in range(n+1-i): u,v=i/n,j/n; x=a[0]*u+b[0]*v+c1[0]*(1-u-v); z=a[1]*u+b[1]*v+c1[1]*(1-u-v); ix[i,j]=len(vs); vs.append((x,bow(x,z),z))
        for i in range(n):
            for j in range(n-i): fs.append((ix[i,j],ix[i+1,j],ix[i,j+1])); 
        for i in range(1,n):
            for j in range(n-i): fs.append((ix[i,j],ix[i,j+1],ix[i-1,j+1]))
        o=mesh(vs,fs,m); return o
    ctr=(0,.12)
    for i in range(4): panel(q[i],q[(i+1)%4],ctr,M(c[i],.5,sheen=.3))
    w=WOOD(0xd8b072); tube([(0,.045,.52),(0,.045,-.52)],.011,w); tube([(x/10*.43,bow(x/10*.43,0)-.005,.12+.0) for x in range(-10,11)],.009,w); tube([(*(p[0],bow(p[0],0),p[1]),) for p in q],.006,M(0xffffff,.5),closed=True,kind='POLY')
    s=[(0+.05*math.sin(u*7),.03,-.5-.55*u) for u in [i/12 for i in range(13)]]; tube(s,.006,M(0xf5f5f5,.5))
    for i,k in enumerate((3,6,9,12)):
        for sg in(1,-1): petal(.13,.09,.2,.3,M(c[i],.5),s[k],(pi/2,0 if sg>0 else pi,0))
    return .05
@obj
def nest():
    ms=[M(c,.7) for c in (0x8a5a2c,0x6b431f,0xa9773f,0x55341a)]
    for i in range(330):
        a=R.uniform(0,2*pi); r=.40+R.gauss(0,.045); z=R.gauss(0,.075)-.02; L=R.uniform(.5,1.5); t=R.uniform(-.12,.12); pts=[]
        for k in range(6): u=k/5-.5; b=a+u*L; pts.append((math.cos(b)*(r+t*u*.8),math.sin(b)*(r+t*u*.8),z+t*u*1.1+R.uniform(-.012,.012)))
        tube(pts,R.uniform(.006,.012),R.choice(ms),res=2)
    ball(.40,(0,0,-.06),M(0x5b3a1c,.8,bump=(20,.8)),(1,1,.42)); 
    for p,r in(((-.13,-.06,.17),(.3,.5,0)),((.14,-.08,.17),(.4,-.4,0)),((.02,.13,.19),(-.2,.1,0))): ball(.125,p,M(0x9fd8e6,.35,sss=.1,mix=(0x6fa3a8,14,6)),(1,1,1.3),r)
    return .5
@obj
def pencil():
    P=[]; n=6; hexa=lambda r,z:[(r*math.cos(i*pi/3),r*math.sin(i*pi/3),z) for i in range(n)]; f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    P.append(mesh(hexa(.085,-.42)+hexa(.085,.40),f,M(0xffb300,.22,coat=.6),smooth=False,bevel=.012)); P.append(lathe([(.082,-.42),(.034,-.60)],M(0xe7b67a,.6,bump=(40,.2)),sub=0)); P.append(lathe([(.034,-.60),(.004,-.68),(0,-.68)],M(0x2a2a2e,.35),sub=0)); P.append(lathe([(.082,.39),(.09,.395),(.09,.42),(.083,.425),(.09,.43),(.09,.455),(.083,.46),(.09,.465),(.09,.5),(.08,.5)],M(0xcfd3da,.22,1))); P.append(lathe([(.08,.49),(.08,.57),(.06,.6),(0,.605)],M(0xf07c8e,.6,sss=.1)))
    join(P).rotation_euler=(.15,.62,0); return .1
@obj
def crown():
    g=GOLD(); n=120; vs=[];fs=[]
    for j in range(n):
        a=2*pi*j/n; w=(math.cos(a*7)+1)/2; top=.02+.40*w**2.2; 
        for r,z in((.42,-.28),(.45+.05*w,top)): vs+=[(r*math.cos(a),r*math.sin(a),z)]
    for j in range(n): k=(j+1)%n; fs.append((j*2,k*2,k*2+1,j*2+1))
    o=mesh(vs,fs,g); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.03
    for z,r in((-.28,.43),(-.12,.435)): tube([(r*math.cos(i*.2618),r*math.sin(i*.2618),z) for i in range(24)],.028,g,closed=True)
    gm=[M(0xe01030,.03,coat=1,trans=.35),M(0x1746d6,.03,coat=1,trans=.35),M(0x10a858,.03,coat=1,trans=.35)]
    for j in range(7): a=2*pi*j/7; ball(.045,(.505*math.cos(a),.505*math.sin(a),.44),M(0xfdf6ea,.15,coat=.8)); 
    for j in range(14): a=2*pi*(j+.5)/14; ball(.05,(.445*math.cos(a),.445*math.sin(a),-.2),gm[j%3],(1,1,1),seg=16)
    lathe([(.40,-.2),(.36,.1),(.2,.24),(0,.28)],M(0x8c0f2a,.8,sheen=1)); return .25
@obj
def umbrella():
    cs=[0xff3b30,0xff9500,0xffd60a,0x34c759,0x12b5ff,0x5e5ce6,0xaf52de,0xff2d92]; P=[]; n=8
    for k in range(n):
        vs=[];fs=[];A,B=10,8
        for i in range(A+1):
            u=i/A; 
            for j in range(B+1): v=j/B; a=2*pi*(k+v)/n; sag=1-.075*math.sin(pi*v)*u; r=.55*math.sin(u*1.35)/math.sin(1.35)*sag; z=.30*math.cos(u*1.45)+.03*math.sin(pi*v)*u*u; vs.append((r*math.cos(a),r*math.sin(a),z))
        for i in range(A):
            for j in range(B): q=i*(B+1)+j; fs.append((q,q+B+1,q+B+2,q+1))
        o=mesh(vs,fs,M(cs[k],.45,sheen=.4)); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.006; P.append(o)
    P.append(tube([(0,0,.36),(0,0,-.55),(0,0,-.66),(.05,0,-.73),(.12,0,-.70),(.14,0,-.62)],.016,M(0x6b3a1a,.3,coat=.6),kind='NURBS')); P.append(lathe([(0,.40),(.012,.37),(.016,.29)],GOLD())); join(P).rotation_euler=(.5,.38,0); return .0
@obj
def vase(): bring('brass_vase_01'); return .12
@obj
def xylophone():
    cs=[0xff3b30,0xff9500,0xffd60a,0x34c759,0x12b5ff,0x5e5ce6,0xaf52de]; w=WOOD(0xb77a3e); P=[]
    for i,c in enumerate(cs): x=(i-3)*.15; L=.72-.055*i; P.append(box((.12,L,.045),(x,0,.06),mat=M(c,.2,coat=.6),bevel=.015)); P+= [ball(.014,(x,s*L*.36,.087),M(0xdddddd,.2,1),seg=12) for s in(1,-1)]
    for s in(1,-1): P.append(box((1.1,.06,.06),(0,s*.21,0),(0,0,-s*.055),w))
    P.append(tube([(-.32,-.44,.16),(.20,-.12,.22)],.012,w,kind='POLY')); P.append(ball(.05,(.22,-.11,.225),M(0xff2d55,.3,coat=.5))); P.append(tube([(.52,-.42,.14),(.1,-.25,.2)],.012,w,kind='POLY')); P.append(ball(.05,(.09,-.245,.205),M(0x12b5ff,.3,coat=.5)))
    join(P).rotation_euler=(0,0,.25); return .95
@obj
def yoyo():
    P=[]; prof=[(0,.05),(.08,.05),(.10,.06),(.34,.075),(.44,.12),(.46,.17),(.42,.22),(.30,.235),(.27,.215),(0,.215)]
    for s,c in((1,0xff2d55),(-1,0xff2d55)): P.append(lathe([(r,z*s) for r,z in prof],M(c,.12,coat=.8))); P.append(lathe([(0,.222*s),(.262,.222*s),(.265,.212*s)],M(0xffc400,.15,coat=.8),sub=0)); P.append(lathe([(0,.235*s),(.07,.232*s),(.09,.215*s)],M(0xffffff,.2,coat=.6)))
    e=join(P); e.rotation_euler=(pi/2+.25,0,.65); st=M(0xf7f7f7,.7); tube([(.02,.05,.1),(.02,.05,.46),(.0,.03,.78)],.011,st); tube([(.0+.045*math.cos(a*.52),.03,.83+.055*math.sin(a*.52)) for a in range(12)],.010,st,closed=True); return .08
@obj
def zip_():
    P=[]; t=M(0x1e5fff,.85,sheen=.6,bump=(90,.4)); g=M(0xd9b13c,.2,1); n=22
    X=lambda z:0 if z<.02 else .26*((z-.02)/.5)**1.5
    for s in(1,-1):
        vs=[];fs=[]
        for i in range(41): z=-.52+1.04*i/40; x=X(z); vs+=[(s*(x+.02),0,z),(s*(x+.2),.0,z)]
        for i in range(40): a=i*2; fs.append((a,a+2,a+3,a+1))
        o=mesh(vs,fs,t); q=o.modifiers.new('k','SOLIDIFY'); q.thickness=.018; P.append(o)
        for i in range(n): z=-.49+i*.047+(.0235 if s>0 else 0); P.append(box((.062,.035,.02),(s*(X(z)+(.012 if z<.02 else .02)),-.01,z),(0,-s*.9*min(1,max(0,(z-.02)/.5)),0),g,.006))
    P.append(box((.13,.07,.15),(0,-.015,.05),(0,0,0),g,.03,.8)); P.append(tube([(0,-.06,.0),(.03,-.07,-.05),(.035,-.075,-.13),(0,-.08,-.17),(-.035,-.075,-.13),(-.03,-.07,-.05)],.012,g,closed=True)); P.append(box((.075,.02,.17),(0,-.085,-.22),(.05,0,0),g,.02)); return .05
@obj
def robot(): return None
@obj
def imli():
    m=M(0x8a5426,.75,mix=(0x5d3315,7,1.6),bump=(28,.7)); 
    for k,(dx,rot,c) in enumerate(((-.16,.35,.5),(.05,-.05,-.4),(.24,-.45,.35))):
        pts=[];rd=[]
        for i in range(23): u=i/22; a=(u-.5)*1.5; pts.append((math.cos(a)*c*.5-c*.42,0,(.5-u)*.95)); rd.append((.55+.45*abs(math.sin(u*pi*4.5)))*min(1,(math.sin(pi*u)+.12)*2.2))
        o=tube(pts,.082,m,radii=rd,res=8); o.location=(dx,k*.04,0); o.rotation_euler=(0,rot,0)
    tube([(.02,.02,.42),(.04,.02,.56),(.12,.02,.62)],.014,WOOD(0x5b3a1c)); return .05
@obj
def eekh():
    for k,(x,r,y) in enumerate(((-.12,.22,.05),(.02,.0,0),(.15,-.2,.05))):
        prof=[];z=-.6; 
        while z<.58: prof+=[(.055,z),(.050,z+.05),(.050,z+.12),(.055,z+.165),(.062,z+.172),(.055,z+.18)]; z+=.185
        o=lathe([(0,-.6)]+prof+[(0,z)],M(0x7fae3a,.35,coat=.4,two=(0x8d3a55,-.3,.5),mix=(0xa9c25a,3,2,(1,1,5)))); o.location=(x,y,0); o.rotation_euler=(0,-r,0)
        for j in range(3): petal(.55,.055,.2,1.0,LEAF(0x5ba23a),(x+r*.55,y,.5),(0,-1.0,j*2.1+k))
    return .06
@obj
def gift():
    b=M(0xff2d55,.3,coat=.4); r=M(0xffcf33,.25,sheen=.6,coat=.3); box((.72,.72,.52),(0,0,-.12),(0,0,0),b,.02); box((.78,.78,.14),(0,0,.2),(0,0,0),b,.02)
    for a in(0,1): 
        s=(.13,.735,.53) if a else (.735,.13,.53); t=(.13,.795,.145) if a else (.795,.13,.145); box(s,(0,0,-.12),mat=r,bevel=.004); box(t,(0,0,.201),mat=r,bevel=.004)
    for s,ang in((1,.35),(-1,.35),(1,-.9),(-1,-.9)):
        pts=[(0,0,.28),(s*.12,ang*.1,.42),(s*.27,ang*.22,.45),(s*.30,ang*.25,.35),(s*.15,ang*.12,.29),(0,0,.28)]; n=16;P=[]
        q=lambda u:sum((V(pts[i])*(math.comb(5,i)*u**i*(1-u)**(5-i)) for i in range(6)),V((0,0,0))); vs=[];fs=[]; w=V((-ang,1*s,0)).normalized()*.055
        for i in range(n+1): p=q(i/n); vs+=[p-w,p+w]
        for i in range(n): k=i*2; fs.append((k,k+2,k+3,k+1))
        o=mesh(vs,fs,r); k=o.modifiers.new('k','SOLIDIFY'); k.thickness=.012
    ball(.055,(0,0,.31),r); everything((0,0,.45)); return .35
@obj
def oon():
    ms=[M(c,.9,sheen=.8,bump=(80,.5)) for c in(0xff4f8b,0xff6aa0)]; ball(.455,mat=ms[0])
    for k in range(15):
        q=Euler((R.uniform(0,pi),R.uniform(0,pi),R.uniform(0,pi))).to_matrix(); off=R.uniform(-.1,.1)
        for j in range(7): z=off+(j-3)*.033; r=math.sqrt(max(.01,.47**2-z*z))+R.uniform(0,.012); tube([q@V((r*math.cos(i*.3927),r*math.sin(i*.3927),z)) for i in range(16)],.018,ms[(k+j)%2],closed=True,res=3)
    tube([(.3,-.3,-.3),(.48,-.36,-.42),(.66,-.3,-.46),(.8,-.34,-.44)],.018,ms[0]); 
    for a in(.55,-.5): e=join([tube([(0,0,-.75),(0,0,.72)],.014,M(0xe8c07a,.35,coat=.4),kind='POLY'),ball(.04,(0,0,.74),M(0x12b5ff,.2,coat=.6))]); e.rotation_euler=(.25,a,0); e.location=(0,.12,.08)
    return .12
def letter3d(t,mat):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.extrude=.09; c.bevel_depth=.022; c.bevel_resolution=4; c.align_x='CENTER'; c.align_y='CENTER'; c.font=bpy.data.fonts.load(HERE+'/../fonts/baloo2-Baloo2[wght].ttf'); c.materials.append(mat); o=link(bpy.data.objects.new('t',c)); o.rotation_euler=(pi/2,0,.28); return o
@obj
def ek(): letter3d('1',GOLD()); return .1
@obj
def okhli():
    s=M(0x8b8d92,.55,mix=(0x55575c,16,2.2),bump=(60,.4)); lathe([(0,-.42),(.26,-.42),(.30,-.39),(.27,-.33),(.18,-.27),(.24,-.16),(.40,.08),(.44,.24),(.43,.27),(.38,.26),(.33,.08),(.16,-.06),(0,-.08)],s); e=join([lathe([(0,-.42),(.07,-.41),(.095,-.34),(.07,-.2),(.045,0),(.05,.3),(.075,.4),(.06,.46),(0,.47)],s)]); e.location=(.12,-.02,.32); e.rotation_euler=(.1,.5,0); return .28
@obj
def auzar():
    a=bring('cross_pein_hammer'); turn(a,(0,.6,.1)); m=M(0xd6d9de,.18,1); r=M(0xe0261b,.2,coat=.6); e=join([lathe([(0,-.5),(.05,-.5),(.075,-.44),(.07,-.3),(.06,-.12),(.035,-.07)],r,fn=lambda b,z:1+(.06*math.cos(6*b) if -.45<z<-.12 else 0)),lathe([(.02,-.08),(.02,.36),(.026,.42),(.018,.5),(0,.5)],m,sub=0)]); e.rotation_euler=(0,-.6,0); e.location=(0,-.1,0); return .05
@obj
def kamal():
    ms=lambda d:M(0xffd9e6,.5,sss=.25,two=(0xf0508c,-.05,.42+d)); 
    for k,(n,L,W,ti,cu,z,s) in enumerate(((10,.56,.24,-.12,.55,-.06,.0),(9,.52,.23,-.42,.5,-.04,.35),(8,.45,.21,-.75,.42,-.02,.1),(6,.34,.17,-1.05,.3,.0,.6))):
        for j in range(n): petal(L,W,.55,cu,ms(k*.03),(0,0,z),(0,ti,j*2*pi/n+s),tip=1.25)
    lathe([(0,.16),(.07,.16),(.085,.13),(.05,-.02)],M(0xf4c32c,.5)); 
    for j in range(26): a=j*2.4; ball(.012,(.10*math.cos(a),.10*math.sin(a),.17+.02*(j%3)),M(0xffd23c,.5),seg=8)
    return .34
@obj
def kharbuja():
    ball(.5,mat=M(0xd9b25e,.6,mix=(0xf1dfae,26,2.2),bump=(26,.9)),fn=lambda a,b,d:(1-.035*(.5+.5*math.cos(10*b))**6*math.sin(a))*(1-.05*math.exp(-(a/.2)**2))); tube([(0,0,.46),(.01,0,.55),(.06,0,.6)],.026,M(0x7d8a45,.6),radii=[1.6,1,1.2]); return .2
@obj
def jhoola():
    rp=M(0xd9b27a,.8,bump=(60,.8)); w=WOOD(0xb9783c); box((.9,.3,.055),(0,0,-.42),mat=w,bevel=.02)
    for x in(-.38,.38):
        tube([(x,0,-.4),(x,0,.1),(x*.98,0,.62)],.018,rp)
        for k in range(12): z=-.36+k*.085; ball(.034,(x,-.02,z),M((0xff3b6b,0xffb300,0xffffff)[k%3],.6),(1,1,.8),seg=10); leaf((x,-.01,z+.03),(0,-.3,k*2.2),.09,.05)
    tube([(-.6,0,.62),(-.2,0,.655),(.2,0,.645),(.62,0,.61)],.05,WOOD(0x7a5230)); return .1
@obj
def thappa():
    lathe([(0,.5),(.10,.5),(.15,.44),(.15,.36),(.08,.28),(.055,.12),(.06,-.05),(.12,-.12)],WOOD(0xc8803c)); lathe([(.12,-.1),(.27,-.12),(.29,-.15),(.29,-.24),(.27,-.26)],GOLD()); lathe([(.27,-.25),(.27,-.33),(0,-.33)],M(0xb51d2a,.7),sub=0); return .12
@obj
def dhanush():
    w=WOOD(0x8a4b20); P=[]; pts=[(.0+.26*math.cos(t*1.25)-.02,0,.62*math.sin(t*1.25)/math.sin(1.25)) for t in [i/12-1 for i in range(25)]]; P.append(tube(pts,.026,w,radii=[.45+.55*math.cos(pi/2*abs(i/12-1))+.1 for i in range(25)])); P.append(tube([pts[0],(-.12,0,0),pts[-1]],.006,M(0xfafafa,.5),kind='POLY')); P.append(tube([(-.12,-.01,0),(.62,-.01,0)],.012,WOOD(0xe0b070),kind='POLY')); P.append(lathe([(0,.12),(.045,0),(0,.02)],M(0xd6d9de,.2,1),loc=(.6,-.01,0),rot=(0,pi/2,0),sub=0)); P.append(tube([(.235,0,-.09),(.24,0,.09)],.036,M(0xb3202c,.7)))
    for s in(1,-1): P.append(petal(.16,.08,.05,.05,M(0xff3b30,.6),(-.12,-.01,0),(pi/2 if s>0 else -pi/2,0,0)))
    join(P).rotation_euler=(0,-.35,0); return .03
@obj
def nariyal():
    b=M(0x6b4524,.85,mix=(0x3e2512,12,1.6,(1,1,.25)),bump=(60,1.0)); ball(.36,(.2,.14,.06),b,(1,1,1.12)); 
    for k in range(70): a=R.uniform(0,2*pi); z=R.uniform(-.8,.95); r=.36*math.sqrt(1-z*z)+.004; tube([(.2+r*math.cos(a),.14+r*math.sin(a),.06+.40*z),(.2+(r+.02)*math.cos(a+.1),.14+(r+.02)*math.sin(a+.1),.06+.40*z+.05),(.2+(r+.015)*math.cos(a+.22),.14+(r+.015)*math.sin(a+.22),.06+.40*z+.12)],.0035,b,res=1)
    e=join([lathe([(0,-.30),(.18,-.25),(.29,-.12),(.33,.02),(.335,.05),(.31,.055)],b),lathe([(.318,.054),(.30,.058),(.245,.05),(.22,-.06),(.12,-.16),(0,-.19)],M(0xfffdf6,.3,sss=.3,coat=.3))]); e.location=(-.22,-.2,-.12); e.rotation_euler=(.75,-.25,0); return .2
@obj
def phool():
    P=[]; m=M(0xff5a1f,.55,sss=.2,two=(0xffb52a,.0,.16)); m2=M(0xff3d3d,.55,sss=.2)
    for k,(n,L,W,t,c,mm) in enumerate(((16,.5,.15,-.05,.2,m2),(16,.45,.14,-.2,.35,m),(13,.32,.11,-.45,.5,m))):
        for j in range(n): P.append(petal(L,W,.2,c,mm,(0,0,k*.02),(0,t,j*2*pi/n+k*.2)))
    for j in range(150): a=j*2.39996; r=.135*math.sqrt(j/150); P.append(ball(.014,(r*math.cos(a),r*math.sin(a),.075+.03*math.cos(r*9)),M(0x5b2b12 if j>70 else 0xd9a21b,.6),seg=6))
    P.append(tube([(0,0,0),(0,.0,-.2),(.06,.35,-.3),(.05,.62,-.32)],.024,LEAF(0x4b8f35))); e=join(P); e.rotation_euler=(1.1,.15,0); return .1
@obj
def bhutta():
    P=[]; k=M(0xffc928,.25,sss=.2,coat=.5); k2=M(0xffb514,.25,sss=.2,coat=.5)
    for i in range(27):
        z=-.46+i*.04; r=.155*math.sqrt(max(.02,1-((z+.12)/.72)**2 if z>-.12 else 1-((z+.12)/1.2)**2))
        for j in range(14): a=2*pi*(j+.5*(i%2)*.0)/14; P.append(ball(.036,(r*math.cos(a),r*math.sin(a),z),R.choice((k,k,k2)),(1,1,.62),(0,0,a),seg=10))
    P.append(lathe([(0,-.5),(.1,-.48),(.14,-.2),(.12,.3),(.03,.5),(0,.5)],M(0xf6dd8a,.6))); g=M(0x7db84a,.55,sss=.1,mix=(0x4d8a2c,5,1.5,(6,6,1)))
    for a,t,L in((.4,1.25,.75),(2.6,1.2,.72),(4.3,1.3,.6),(5.4,1.05,.66)): P.append(petal(L,.34,-.5,.5,g,(.05*math.cos(a),.05*math.sin(a),-.52),(0,-t,a)))
    P.append(tube([(0,0,-.5),(0,0,-.62)],.045,g,kind='POLY')); join(P).rotation_euler=(.1,.45,0); return .1
@obj
def matar():
    g=M(0x5cb531,.35,sss=.15,coat=.35,mix=(0x3f9420,4,1.4)); p=M(0x7fd043,.25,sss=.25,coat=.4); P=[]
    for i in range(7): x=(i-3)*.148; P.append(ball(.088*(1-.05*abs(i-3)**1.4),(x,-.02,.03-.012*(i-3)**2),p,seg=32))
    for s in(1,-1):
        n,m=30,8; vs=[];fs=[]
        for i in range(n+1):
            u=i/n*2-1; w=(1-abs(u)**2.6)**.62; 
            for j in range(m+1): a=j/m*2.0; vs.append((u*.62,s*math.sin(a)*.125*w*(1.25 if s<0 else 1),-.012*(u*3.9)**2+.03-math.cos(a)*.135*w-(.02 if s<0 else 0)*a))
        for i in range(n):
            for j in range(m): q=i*(m+1)+j; fs.append((q,q+m+1,q+m+2,q+1))
        o=mesh(vs,fs,g); k=o.modifiers.new('k','SOLIDIFY'); k.thickness=.016; P.append(o)
    P.append(tube([(.6,0,-.16),(.7,0,-.17),(.8,0,-.1)],.018,g)); 
    for k in range(4): P.append(petal(.16,.05,.2,.6,g,(.62,0,-.15),(k*1.57,-.3,2.9)))
    join(P).rotation_euler=(.35,-.35,0); return .5
@obj
def rocket():
    P=[]; w=M(0xf3f5f8,.2,coat=.6); r=M(0xff2f2f,.2,coat=.6); P.append(lathe([(0,.62),(.05,.56),(.12,.40),(.165,.2),(.175,.18)],r)); P.append(lathe([(.172,.19),(.185,.02),(.18,-.18),(.145,-.36),(.13,-.38)],w)); P.append(lathe([(.13,-.37),(.10,-.40),(.12,-.47),(.10,-.48),(0,-.42)],M(0x6b7078,.25,1)))
    P.append(ball(.072,(0,-.165,.05),M(0x2aa8ff,.05,coat=1),(1,.45,1))); P.append(tube([(.08*math.cos(i*.3927),-.175,.05+.08*math.sin(i*.3927)) for i in range(16)],.016,M(0xc9ced6,.2,1),closed=True))
    for k in range(3):
        a=k*2.094-pi/2+.5; q=Matrix.Rotation(a,3,'Z'); v=[(.15,-.12),(.34,-.40),(.33,-.56),(.27,-.5),(.12,-.36)]; vs=[q@V((x,t,z)) for t in(-.018,.018) for x,z in v]; n=5; P.append(mesh(vs,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],r,smooth=False,bevel=.012))
    for c,s,z in((0xffd23c,1,-.62),(0xff7a1a,1.35,-.60)): P.append(ball(.075*s,(0,0,z),M(c,.5,emit=3 if s==1 else 1.6,alpha=1 if s==1 else .75),(1,1,2.1),fn=lambda a,b,d:1 if d.z>0 else 1-.35*abs(d.z)**.7))
    join(P).rotation_euler=(.12,.45,0); return .05
@obj
def lattu():
    P=[lathe([(0,.62),(.035,.61),(.045,.56),(.032,.5),(.035,.36),(.09,.33)],GOLD())]
    for a,b,c in(((.09,.335),(.30,.28),0xff2d55),((.30,.28),(.43,.17),0xffc400),((.43,.17),(.44,.06),0x1e9bff),((.44,.06),(.34,-.10),0x34c759),((.34,-.10),(.19,-.26),0xff2d55),((.19,-.26),(.05,-.38),0xffc400)): m=((a[0]+b[0])/2+.012,(a[1]+b[1])/2+(.01 if a[1]>.06 else -.008)); P.append(lathe([a,m,b],M(c,.14,coat=.8)))
    P.append(lathe([(.05,-.37),(.028,-.42),(.006,-.52),(0,-.52)],M(0xd6d9de,.15,1))); join(P).rotation_euler=(.1,.28,0); return .18
@obj
def shatkon(): 
    g=GOLD(); q=[(.46*math.cos(i*pi/3),.46*math.sin(i*pi/3)) for i in range(6)]; P=[mesh([(x,-.09,z) for x,z in q]+[(x,.09,z) for x,z in q],[tuple(range(6)),tuple(range(11,5,-1))]+[(i,6+i,6+(i+1)%6,(i+1)%6) for i in range(6)],M(0x1e7bff,.12,coat=.9),smooth=False,bevel=.03),tube([(x*1.06,-.03,z*1.06) for x,z in q],.045,g,closed=True,kind='POLY')]; join(P).rotation_euler=(0,0,.3); return .1
@obj
def tribhuj():
    q=[(.52*math.cos(pi/2+i*2*pi/3),.52*math.sin(pi/2+i*2*pi/3)) for i in range(3)]; P=[mesh([(x,-.09,z) for x,z in q]+[(x,.09,z) for x,z in q],[(0,1,2),(5,4,3)]+[(i,3+i,3+(i+1)%3,(i+1)%3) for i in range(3)],M(0xff8a00,.12,coat=.9),smooth=False,bevel=.03),tube([(x*1.08,-.03,z*1.08) for x,z in q],.045,GOLD(),closed=True,kind='POLY')]; join(P).rotation_euler=(0,0,.3); return .1

# ---- small things to draw with ----
@obj
def dil():
    n=96; rings=18; vs=[]; fs=[]; t=[2*pi*i/n for i in range(n)]; X=[16*math.sin(a)**3/34 for a in t]; Z=[(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a)+2.5)/34 for a in t]
    for side in (1,-1):
        for j in range(rings+1):
            r=math.sin(j/rings*pi/2); y=.23*math.cos(j/rings*pi/2)**.85
            for i in range(n): vs.append((X[i]*r,-side*y,Z[i]*r))
    for s in (0,1):
        b=s*(rings+1)*n
        for j in range(rings):
            for i in range(n): k=(i+1)%n; q=(b+j*n+i,b+(j+1)*n+i,b+(j+1)*n+k,b+j*n+k); fs.append(q if s==0 else q[::-1])
    o=mesh(vs,fs,M(0xf0103c,.12,sss=.15,coat=1)); o.rotation_euler=(.1,0,-.25); return .2
@obj
def tara():
    vs=[(0,-.17,0),(0,.17,0)]; fs=[]
    for i in range(10): r=.5 if i%2==0 else .235; a=pi/2+i*pi/5; vs.append((math.cos(a)*r,0,math.sin(a)*r))
    for i in range(10): k=(i+1)%10; fs+=[(0,2+i,2+k),(1,2+k,2+i)]
    o=mesh(vs,fs,M(0xffc21a,.16,metal=.85,coat=1),smooth=False) if 'smooth' in mesh.__code__.co_varnames else mesh(vs,fs,M(0xffc21a,.16,metal=.85,coat=1)); b=o.modifiers.new('b','BEVEL'); b.width=.022; b.segments=3; o.rotation_euler=(.12,0,-.3); return .2
def pom(cols,white=False):
    P=[]; ms=[M(c,.6,sss=.25) for c in cols]
    for k in range(8):
        u=k/7; n=int(19-u*10); L=.46-.33*u
        for j in range(n): P.append(petal(L*(1+.1*math.sin(j*5.1+k)),.15-.05*u,.32,.35+.5*u,ms[(j+k)%len(ms)],(0,0,.035*k),(0,-.12-u*1.05,j*2*pi/n+k*.37)))
    e=join(P); e.rotation_euler=(1.35,0,0); return .1
@obj
def genda(): return pom((0xff7a00,0xff8f12,0xff6a00))
@obj
def genda2(): return pom((0xffc400,0xffd02a,0xffb600))
@obj
def mogra():
    P=[]; m=M(0xfffdf6,.45,sss=.3); g=M(0xe9e27a,.5)
    for k,(n,L,W,t) in enumerate(((8,.46,.2,-.02),(8,.38,.18,-.28),(6,.26,.14,-.7),(4,.17,.1,-1.05))):
        for j in range(n): P.append(petal(L,W,.18,.3+.15*k,m,(0,0,k*.03),(0,t,j*2*pi/n+k*.42)))
    P.append(ball(.05,(0,0,.14),g)); e=join(P); e.rotation_euler=(1.3,0,0); return .1
@obj
def patta():
    e=petal(.9,.32,.1,.15,LEAF(0x2f9e3c),(-.45,0,0),(0,0,0)); e.rotation_euler=(1.45,0,.0); return .1

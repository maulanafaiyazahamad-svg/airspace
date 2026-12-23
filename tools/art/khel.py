# things for the games: the mango tree, the basket
from objects import *
def leafy(L,W,curl,mat,rib,loc=(0,0,0),rot=(0,0,0),wave=.6,ph=0):
    """a long mango leaf along +x with its light middle rib"""
    n,m=22,8; vs=[]; fs=[]; k=curl*1.6 or 1e-4
    def at(u,v,w): a=k*u; return (math.sin(a)/k*L, v*w/2, (1-math.cos(a))/k*L+.30*v*v*w+wave*math.sin(u*17+v*2.2+ph)*w*.10*abs(v))
    for i in range(n+1):
        u=i/n; w=W*max(.012,math.sin(pi*min(1,u**.82*.97+.03))**.85)*(1-.15*u)
        for j in range(m+1): vs.append(at(u,j/m*2-1,w))
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; fs.append((a,a+m+1,a+m+2,a+1))
    o=mesh(vs,fs,mat,sub=1); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.004
    t=tube([(x,y,z+.002) for x,y,z in (at(i/10*.96,0,W) for i in range(11))],.0042,rib,radii=[1.3-.09*i for i in range(11)]); e=join([o,t]); e.location=loc; e.rotation_euler=rot; return e
def bunch(seed,n,greens,twig=True):
    r=random.Random(seed); P=[]; rib=M(0x7fa548,.45); W=[M(c,.34,sss=.06,mix=(d,5,1.6),coat=.35,bump=(30,.12)) for c,d in greens]
    for i in range(n):
        az=2*pi*(i+.5*r.random())/n; el=r.uniform(-.25,.75) if i%3 else r.uniform(.7,1.15); L=r.uniform(.50,.72); P.append(leafy(L,r.uniform(.135,.175),-r.uniform(.35,.8),r.choice(W),rib,(0,0,0),(r.uniform(-.5,.5),el,az),ph=r.random()*6))
    if twig: P.append(tube([(0,.02,.0),(-.02,.04,.10),(-.01,.06,.22)],.016,WOOD(0x5f4a2c)))
    e=join(P); return .12
G1=((0x2d7d2b,0x1c5a20),(0x3c8f30,0x276d24),(0x57a336,0x33792a)); G2=((0x357f2c,0x1f5f20),(0x7fb83e,0x4c8f30),(0x4b9a34,0x2f7628))
@obj
def patte1(): return bunch(3,11,G1)
@obj
def patte2(): return bunch(11,10,G2)
@obj
def patte3(): return bunch(24,12,G1)
@obj
def patte4(): return bunch(31,8,((0xa8572e,0x7c3f24),(0xb9743a,0x8a5a2c),(0x6f8f34,0x4f7a2c)))
def dots(m,c,k=46,amount=.5):                      # the small pale dots on a mango's skin
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF'].inputs['Base Color']; src=b.links[0].from_socket; tc=n.new('ShaderNodeTexCoord'); v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=k; l.new(tc.outputs['Object'],v.inputs['Vector']); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.20; r.inputs[2].default_value=.08; r.inputs[4].default_value=amount; l.new(v.outputs['Distance'],r.inputs[0])
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[7].default_value=srgb(c); l.new(src,x.inputs[6]); l.new(r.outputs[0],x.inputs[0]); l.new(x.outputs[2],b)
@obj
def ekpatta():
    e=leafy(.95,.24,-.35,M(0x3f9231,.34,sss=.06,mix=(0x276d24,5,1.6),coat=.35,bump=(30,.12)),M(0x7fa548,.45),(-.45,0,0),(0,0,0)); e.rotation_euler=(1.2,0,0); return .1
def aam(a,b,z0,z1,blush=None):
    vs=ball(.5,mat=None,seg=96)
    for v in vs.data.vertices:
        x,y,z=[c*2 for c in v.co]; t=(z+1)/2; r=.60+.24*math.sin(pi*min(1,max(0,t*.92+.06)))**.8; c=.20*math.sin(t*pi*.9)-.16*(1-t)**2; v.co=(.5*(x*r*.98+c*.55-.08),.5*y*r*.86,.5*(z*1.05+.02*math.sin(3*x)))
    m=M(a,.42,sss=.14,coat=.12,two=(b,z0,z1),bump=(70,.10)); vs.data.materials.append(m); dots(m,0xffe9a8 if b!=0x4f9430 else 0xe4eeb0)
    if blush:                                     # the side that saw the sun
        n=m.node_tree.nodes; l=m.node_tree.links; tc=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeVectorMath'); s.operation='DISTANCE'; s.inputs[1].default_value=(-.34,-.3,.22); l.new(tc.outputs['Object'],s.inputs[0]); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.52; r.inputs[2].default_value=.08; r.inputs[4].default_value=.85; l.new(s.outputs[1],r.inputs[0])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; b0=n['Principled BSDF'].inputs['Base Color']; src=b0.links[0].from_socket; x.inputs[7].default_value=srgb(blush); l.new(src,x.inputs[6]); l.new(r.outputs[0],x.inputs[0]); l.new(x.outputs[2],b0)
    ball(.035,(.015,0,.522),M(0x4d3a1e,.7),scale=(1.3,1.3,.6)); tube([(.015,0,.52),(.012,0,.57),(.0,0,.62)],.016,WOOD(0x5f5a2c)); return .06
@obj
def aam1(): return aam(0xffb21c,0xf08a12,.0,.5,0xd6281a)
@obj
def aam2(): return aam(0xffc52e,0xff9d14,-.1,.5)
@obj
def aam3(): return aam(0x8fbf3a,0x4f9430,-.3,.45,0xb8b030)
@obj
def daal():
    B=M(0x6a4d33,.85,bump=(26,1.0,8),mix=(0x3f2d1f,9,2.2,(1,1,5))); P=[]
    main=[(-1.35,0,.10),(-1.0,.02,.17),(-.62,0,.15),(-.25,-.02,.19),(.12,0,.13),(.5,.02,.10),(.85,0,.0),(1.2,0,-.10)]; P.append(tube(main,.075,B,radii=[1.25,1.1,1.0,.9,.78,.62,.45,.28],res=10))
    for (x,z),pts,r in (((-.95,.16),((.06,0,.13),(.2,-.02,.24),(.38,0,.30)),.034),((-.45,.16),((.03,-.03,-.07),(.13,-.05,-.17),(.2,-.06,-.23)),.024),((.0,.16),((.08,0,.10),(.22,.02,.17),(.36,.02,.18)),.026),((.3,.11),((.03,-.03,-.07),(.09,-.05,-.15),(.18,-.06,-.2)),.019),((.62,.07),((.09,0,.06),(.2,0,.09),(.32,0,.07)),.017)):
        P.append(tube([(x,0,z)]+[(x+a,b,z+c) for a,b,c in pts],r,B,radii=[1.5,1,.8,.5]))
    for x,z,r in ((-.7,.2,.05),(-.12,.13,.045),(.33,.16,.035)): P.append(ball(r,(x,-.045,z),B,scale=(1.2,.6,1)))
    return .06
def basket():
    """a round cane basket, front half and back half apart, so that fruit can lie between them"""
    R=lambda z:.345+.155*max(0,(z+.32)/.44)**.75; N=30; back=[]; front=[]; C=[M(c,.55,mix=(d,26,1.6,(1,1,9)),bump=(60,.25)) for c,d in ((0xdca95a,0xb98238),(0xc98f45,0xa06c2c),(0xe6bb70,0xc9944a))]
    def ring(z,row,a0,a1,mat):
        n=150; vs=[]; fs=[]; sec=[(math.cos(i/8*2*pi)*.0085,math.sin(i/8*2*pi)*.0155) for i in range(8)]
        for j in range(n+1):
            t=a0+(a1-a0)*j/n; o=.013*math.cos(N/2*t+pi*row)
            for dr,dz in sec: rr=R(z+dz)+o+dr; vs.append((rr*math.cos(t),rr*math.sin(t),z+dz))
        for j in range(n):
            for i in range(8): a=j*8+i; b=j*8+(i+1)%8; fs.append((a,b,b+8,a+8))
        return mesh(vs,fs,mat)
    rows=13
    for q in range(rows):
        z=-.295+q*.0315
        back.append(ring(z,q,0,pi,C[(q*2)%3])); front.append(ring(z,q,pi,2*pi,C[(q*2)%3]))
    for i in range(N):
        t=2*pi*(i+.5)/N*1.0; zs=[-.31+.42*k/8 for k in range(9)]; o=tube([(R(z)*math.cos(t),R(z)*math.sin(t),z) for z in zs],.0085,C[1]); (back if math.sin(t)>0 else front).append(o)
    for ph in (0,pi):
        for g,(a0,a1) in ((back,(0,pi)),(front,(pi,2*pi))):
            pts=[]; n=110
            for j in range(n+1): t=a0+(a1-a0)*j/n; f=17*t+ph; rr=.503+.017*math.cos(f); pts.append((rr*math.cos(t),rr*math.sin(t),.118+.017*math.sin(f)))
            g.append(tube(pts,.0165,C[0] if ph else C[2]))
    back.append(lathe([(.001,-.30),(.34,-.30)],C[1],n=48,sub=0)); return back,front
@obj
def tokri():
    b,f=basket(); tilt=.30; frame(tilt=tilt,px=PX,samples=SM); r=bpy.context.scene.render; r.threads_mode='FIXED'; r.threads=2
    for name,off in (('tokri_back',f),('tokri_front',b)):
        for o in b+f: o.hide_render=o in off
        shoot(f'{OUT}/{name}.png')
    return None

# ---------- cricket ----------
def strip(pts,mat,y=-.0345,t=.0012):                 # a flat sticker in front of the bat's face: pts = corners (x, z)
    o=mesh([(x,y,z) for x,z in pts],[tuple(range(len(pts)))],mat,smooth=False); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=t; return o
@obj
def balla():
    """the bat, handle up, its face towards us"""
    wood=M(0xecd0a0,.42,coat=.25,mix=(0xd3a767,7,1.3,(16,1,.55)),bump=(60,.05)); n,m=46,14; vs=[]; fs=[]; L=.63; z0=-.5
    for i in range(n+1):
        t=i/n; z=z0+L*t; w=.088*(1-.05*t)
        if t<.05: w*=.72+.28*math.sin(pi/2*t/.05)
        if t>.86: k=(t-.86)/.14; w=w*(1-k**1.7)+.030*k**1.7
        for j in range(m): 
            a=2*pi*j/m; c,s=math.cos(a),math.sin(a); x=w*math.copysign(abs(c)**.45,c); sp=.030+.030*math.exp(-((t-.32)/.24)**2)*(1-min(1,abs(x)/.088))        # a thick back, thickest where the ball is hit
            y=-.032*abs(s)**.35 if s<0 else sp*abs(s)**.5; 
            if t>.86: k=(t-.86)/.14; y*=1-.25*k
            if t<.04: y*=.7+.3*t/.04
            vs.append((x,y,z))
    for i in range(n):
        for j in range(m): fs.append((i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j))
    fs+=[tuple(reversed(range(m))),tuple(n*m+j for j in range(m))]; blade=mesh(vs,fs,wood,sub=1)
    grip=M(0x1746c8,.62,bump=(18,.3)); band=M(0xffffff,.5); top=M(0x0d1b45,.5)
    h=lathe([(.001,.10),(.0265,.10),(.0265,.12)]+[(.0275+.0022*math.sin(i*1.9),.12+i*.0062) for i in range(58)]+[(.029,.484),(.024,.498),(.001,.5)],grip,n=40); h2=lathe([(.0285,.118),(.0300,.122),(.0300,.136),(.0285,.140)],band,n=40); h3=lathe([(.0300,.455),(.0325,.462),(.0325,.488),(.026,.500),(.001,.502)],top,n=40)
    red=M(0xf2391f,.35,coat=.5); org=M(0xffa012,.35,coat=.5); navy=M(0x12235e,.35,coat=.5); y=-.0345; P=[blade,h,h2,h3]
    for k,(c,z) in enumerate(((navy,-.035),(red,-.085),(org,-.119))): d=(.034,.022,.012)[k]; P.append(strip([(-.0835,z-.062),(.0835,z+.012),(.0835,z+.012+d),(-.0835,z-.062+d)],c))
    P.append(strip([(-.083,-.462),(.083,-.462),(.083,-.448),(-.083,-.448)],navy)); P.append(strip([(-.083,-.442),(.083,-.442),(.083,-.437),(-.083,-.437)],red))
    e=join(P); e.rotation_euler=(0,0,.30); return .02
@obj
def stump():
    w=M(0xe9b872,.32,coat=.5,mix=(0xcf9550,9,1.4,(9,9,.7))); b=M(0xe5261f,.35,coat=.5); s=M(0xf6f6f6,.35,coat=.5); r=.052
    a=lathe([(.001,-.5),(r,-.5)]+[(r,-.5+.05*i) for i in range(1,20)]+[(r*.98,.475),(r*.80,.496),(r*.45,.500),(.001,.488)],w,n=48); q=[lathe([(r+.0005,z),(r+.0022,z+.004),(r+.0022,z+h-.004),(r+.0005,z+h)],c,n=48) for c,z,h in ((b,.30,.085),(s,.265,.028),(s,.392,.028))]; join([a]+q); return .03
@obj
def gilli():
    w=M(0xf0c587,.3,coat=.6); r=lathe([(.001,-.5),(.055,-.49),(.055,-.33),(.030,-.30),(.030,-.27),(.085,-.23),(.098,-.02),(.098,.02),(.085,.23),(.030,.27),(.030,.30),(.055,.33),(.055,.49),(.001,.5)],w,n=48); r.rotation_euler=(0,pi/2,0); return .05
@obj
def machine():
    """the machine that throws the ball: two orange wheels on three legs"""
    blk=M(0x1b1f27,.4,metal=.3); blu=M(0x1557d6,.3,coat=.6); ora=M(0xff7a12,.45); st=M(0xc9ced6,.25,metal=1); P=[]
    for a in (-.62,.62,pi): x,y=math.sin(a)*.30,-math.cos(a)*.26; P+=[tube([(x*.12,y*.12,.02),(x,y,-.5)],.020,blk),ball(.032,(x,y,-.49),blk,seg=16)]
    P.append(tube([(0,0,.0),(0,0,.16)],.034,st)); P.append(box((.30,.26,.13),(0,.02,.20),(0,0,0),blu,bevel=.03)); P.append(box((.16,.02,.05),(0,-.115,.20),(0,0,0),M(0x0b0e14,.2),bevel=.008))
    for s in (-1,1): P.append(lathe([(.001,-.045),(.10,-.045),(.135,-.030),(.142,0),(.135,.030),(.10,.045),(.001,.045)],ora,n=64,loc=(s*.155,-.02,.345),rot=(.10,0,0))); P.append(lathe([(.001,.046),(.045,.046),(.04,.062),(.001,.064)],st,n=32,loc=(s*.155,-.02,.345),rot=(.10,0,0)))
    P.append(tube([(0,.30,.50),(0,.16,.42),(0,.05,.37)],.045,st)); join(P); return .16
@obj
def khamba():
    """a floodlight of a stadium"""
    st=M(0x9aa6b5,.4,metal=.8); dk=M(0x39424f,.5,metal=.5); P=[]; W0,W1=.075,.034; z0,z1=-.5,.27
    for s in (-1,1): P.append(tube([(s*W0,0,z0),(s*W1,0,z1)],.0085,st,kind='POLY',res=3))
    for i in range(9): a,b=i/9,(i+1)/9; w=lambda t:W0+(W1-W0)*t; z=lambda t:z0+(z1-z0)*t; s=1 if i%2 else -1; P.append(tube([(-s*w(a),0,z(a)),(s*w(b),0,z(b))],.005,st,kind='POLY',res=2)); P.append(tube([(-w(b),0,z(b)),(w(b),0,z(b))],.005,st,kind='POLY',res=2))
    P.append(box((.40,.03,.235),(0,.012,.375),(.10,0,0),dk,bevel=.006)); lamp=M(0xfff6df,.3,emit=9); rim=M(0xd5dae2,.3,metal=.9)
    for i in range(6):
        for j in range(4): x=-.163+i*.0652; z=.292+j*.0555; P.append(lathe([(.001,0),(.0205,0),(.0205,.004),(.001,.0045)],lamp,n=20,loc=(x,-.012-.004*j,z),rot=(pi/2+.10,0,0))); P.append(lathe([(.021,-.002),(.0255,.006),(.021,.008)],rim,n=20,loc=(x,-.008-.004*j,z),rot=(pi/2+.10,0,0)))
    join(P); return .0

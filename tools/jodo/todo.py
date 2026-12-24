# Things to crush for the robot's hand (js/games/robo.js): python todo.py
# Every thing is there twice: whole, and cut into pieces that fit together (its name and a number). 1 = about its radius, its middle at 0,0,0, z up, y away from the player.
from kit3d import *
from anguthi import brilliant, gem, GEMS
rad=math.radians; meta={'pieces':{}}
def ico(n,r=1.0): bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=n,radius=r); return bm
def ids(bm,mat):
    for f in bm.faces: f.material_index=ID[mat]
def sharp(o,angle=34):
    """no soft edges where two sides meet, but smooth on a round one"""
    o.modifiers.clear(); me=o.data; bm=bmesh.new(); bm.from_mesh(me)
    for e in bm.edges: e.smooth=not(len(e.link_faces)==2 and (e.calc_face_angle(0)>rad(angle) or e.link_faces[0].material_index!=e.link_faces[1].material_index))
    bm.to_mesh(me); bm.free(); me.update(); return o
def whole(name,bm,angle=34): part(name); return sharp(finish(bm.copy(),None)[0],angle)
def shatter(name,bm,seeds,inner,angle=34,extra=None):
    """cuts a closed thing into one piece around every seed: where another seed is nearer it is cut away"""
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); n=0
    for i,s in enumerate(seeds):
        b=bm.copy()
        for j,q in enumerate(seeds):
            if i==j or not b.verts: continue
            no=(V(q)-V(s)); g=b.verts[:]+b.edges[:]+b.faces[:]; e=[x for x in bmesh.ops.bisect_plane(b,geom=g,dist=1e-6,plane_co=(V(q)+V(s))/2,plane_no=no.normalized(),clear_outer=True)['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]
            if e:
                for x in bmesh.ops.triangle_fill(b,edges=e,use_beauty=True,use_dissolve=False,normal=no)['geom']:
                    if isinstance(x,bmesh.types.BMFace): x.material_index=ID[inner]
        if len(b.faces)<4: b.free(); continue
        part(f'{name}{n}'); o=sharp(finish(b,None)[0],angle)
        if extra: extra(o,V(s),lambda p:min(range(len(seeds)),key=lambda k:(V(seeds[k])-V(p)).length)==i)
        n+=1
    meta['pieces'][name]=n
def spread(n,r,seed,flat=(1,1,1),core=0):
    """places all around, as even as they can be, but a little restless"""
    Q=random.Random(seed); out=[]
    for i in range(n): z=1-2*(i+.5)/n; a=i*2.39996+seed; k=math.sqrt(1-z*z); p=[k*math.cos(a),k*math.sin(a),z]; m=r*Q.uniform(.75,1.15); out.append(tuple(p[c]*m*flat[c]+Q.uniform(-.09,.09) for c in range(3)))
    return out+[(Q.uniform(-.1,.1),Q.uniform(-.1,.1),Q.uniform(-.1,.1)) for _ in range(core)]

# ---------- a can, pressed flat in five steps ----------
def can():
    n,R0,H=30,.60,1.08; prof=[(0,-H+.10,'silver'),(.36,-H+.10,'silver'),(.42,-H,'silver'),(.47,-H+.02,'silver'),(.58,-H+.14,'silver'),(R0,-H+.22,'paint'),(R0,-.72,'paint'),(R0,-.56,'paint2'),(R0,-.40,'white'),(R0,-.20,'white'),(R0,0,'white'),(R0,.20,'white'),(R0,.40,'paint2'),(R0,.56,'paint'),(R0,.72,'paint'),(R0,H-.20,'silver'),(.53,H-.08,'silver'),(.52,H,'silver'),(.48,H-.01,'silver'),(.46,H-.07,'silver'),(0,H-.07,'silver')]
    Q=random.Random(3); folds=[(Q.uniform(-.6,.6),Q.uniform(0,2*pi),Q.uniform(.5,1.)) for _ in range(9)]
    for step in range(5):
        s=step/4; part(f'can{step}'); bm=bmesh.new(); rows=[]
        for r,z,_ in prof:
            if r==0: rows.append([bm.verts.new((0,0,z))]); continue
            rows.append([bm.verts.new((r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z)) for i in range(n)])
        for k in range(len(prof)-1):
            a,b=rows[k],rows[k+1]; m=ID[prof[k+1][2] if k<4 else prof[k][2]]
            for i in range(n):
                q=[a[0],b[(i+1)%n],b[i]] if len(a)==1 else [a[i],a[(i+1)%n],b[0]] if len(b)==1 else [a[i],a[(i+1)%n],b[(i+1)%n],b[i]]; f=bm.faces.new(q); f.material_index=m
        # a small picture on the label: a slice of orange
        def bend_(x,y,z):
            t=math.atan2(y,x); r=math.hypot(x,y); w=math.exp(-(z/.62)**2); d=0
            if r>.4 and s>0:
                for z0,t0,k in folds: u=(z-z0)/.30+math.sin(t-t0)*1.6; d+=k*max(0,1-abs(u))*(.5+.5*math.cos(t-t0))
                for i in range(5): u=(t-i*2*pi/5-.4*z+pi)%(2*pi)-pi; d+=.75*max(0,1-abs(u)/.42)*w
            r2=max(.10,r-s*.135*d*(1 if abs(z)<.9 else .25)); x,y=r2*math.cos(t),r2*math.sin(t); y*=1-.74*s*w; x*=1+.26*s*w; z*=1-.50*s; g=s*.72*(1 if z>0 else -1)*min(1,abs(z)/.4); y+=.16*s*math.sin(z*2.2); c,q=math.cos(g*.5),math.sin(g*.5); return (x*c+z*q*.35,y,z*c-x*q*.55)
        sharp(finish(bm,None,warp=bend_)[0],26)
        for t0 in (-pi/2,pi/2):                                                                  # a slice of orange on both sides
            bm=bmesh.new()
            def patch(r0,r1,a0,a1,mat,up,k=5):
                P=lambda rho,a:bm.verts.new(((R0+up)*math.cos(t0+rho*math.cos(a)/R0),(R0+up)*math.sin(t0+rho*math.cos(a)/R0),rho*math.sin(a))); A=[P(r0,a0+(a1-a0)*i/k) for i in range(k+1)]; M=[P((r0+r1)/2,a0+(a1-a0)*i/k) for i in range(k+1)]; B=[P(r1,a0+(a1-a0)*i/k) for i in range(k+1)]
                for u,w_ in ((A,M),(M,B)):
                    for i in range(k): bm.faces.new((u[i],u[i+1],w_[i+1],w_[i])).material_index=ID[mat]
            patch(.300,.345,0,2*pi,'paint',.008,24)
            for i in range(8): a=i*pi/4; patch(.055,.265,a+.10,a+pi/4-.10,'paint',.008,3)
            bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); o=finish(bm,None,warp=bend_)[0]; o['sticker']=True; me=o.data; c=V((0,0,0)); flip=[p.index for p in me.polygons if p.normal.dot(V((p.center.x,p.center.y,0)))<0]
            if len(flip)>len(me.polygons)/2: me.flip_normals()
            sharp(o,26)
        if step<2: tube([(-.13,.0,(H-.05)*(1-.50*s)),(.0,.02,(H-.03)*(1-.50*s)),(.18,.0,(H-.03)*(1-.50*s))],.035,'silver',6)
    meta['pieces']['can']=0
# ---------- a small melon ----------
def tarbuj():
    bm=ico(4,.95); ids(bm,'melon')
    for v in bm.verts: v.co=V((v.co.x,v.co.y,v.co.z*1.06))
    whole('tarbuj',bm); part('tarbuj'); tube([(0,0,.98),(.02,.03,1.08),(.09,.05,1.16)],.035,'seat',6)
    def seeds(o,s,mine):
        Q=random.Random(int(abs(s.x*1000))); fs=[p for p in o.data.polygons if p.material_index==ID['flesh'] and p.area>.004]; k=0; tries=0
        while k<5 and tries<160 and fs:
            tries+=1; p=Q.choice(fs); v=[o.data.vertices[i].co for i in p.vertices]; a,b=sorted((Q.random(),Q.random())); c=v[0]*a+v[1]*(b-a)+v[2]*(1-b); e=c.length
            if .40<e<.72: turn([(0,.5),(.6,.42),(1,0),(.6,-.42),(0,-.5)],'black',7,at=c,rot=p.normal.to_track_quat('Z','Y').to_euler(),scale=(.034,.055,.03)); k+=1
    shatter('tarbuj',bm,spread(9,.55,4),'flesh',extra=seeds)
# ---------- a money box of burnt clay, full of coins ----------
def gullak():
    out=[(.0,-.80),(.46,-.80),(.52,-.74),(.76,-.46),(.90,-.10),(.88,.22),(.70,.52),(.42,.70),(.22,.78),(.17,.86),(.20,.94),(.13,1.03),(0,1.06)]; col=['clay','clay','clay','clay','white','paint','white','clay','clay','clay','clay','clay']
    cr=lambda p0,p1,p2,p3,t:.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3); outer=[]
    for i in range(len(out)-1):
        q=[out[max(0,i-1)],out[i],out[i+1],out[min(len(out)-1,i+2)]]; k=max(1,round(math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1])/.11)) if 1<i<8 else 2 if i>8 else 1; outer+=[tuple(max(0,cr(*(p[c] for p in q),t/k)) if c==0 else cr(*(p[c] for p in q),t/k) for c in (0,1)) for t in range(k)]
    outer.append(out[-1]); near=lambda y:col[max(0,min(len(col)-1,sum(1 for q in out[1:] if q[1]<=y)))]
    inner=[(max(0,r-.13),y-(.13 if y>.6 else 0)+(.13 if y<-.7 else 0)) for r,y in out if y<.75]; inner=[(0,-.67)]+[q for q in inner if q[0]>0]+[(0,.60)]
    def make():
        bm=bmesh.new(); n=36
        def lathe(prof,flip,mat):
            rows=[[bm.verts.new((0,0,z))] if r<1e-6 else [bm.verts.new((r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z)) for i in range(n)] for r,z in prof]
            for (a,b),(p,q) in zip(zip(rows,rows[1:]),zip(prof,prof[1:])):
                for i in range(n): f=[a[0],b[(i+1)%n],b[i]] if len(a)==1 else [a[i],a[(i+1)%n],b[0]] if len(b)==1 else [a[i],a[(i+1)%n],b[(i+1)%n],b[i]]; bm.faces.new(f[::-1] if flip else f).material_index=ID[mat((p[1]+q[1])/2)]
        lathe(outer,False,near); lathe(inner,True,lambda y:'clay'); return bm
    bm=make(); whole('gullak',bm,40); part('gullak')
    def slot(): turn([(0,.02),(.8,.02),(1,.0),(1,-.05),(0,-.05)],'black',18,at=(0,-.592,.615),rot=(rad(38),0,0),scale=(.19,.036,1))
    slot()
    shatter('gullak',bm,spread(11,.8,2),'clay',40)
    for i in range(14):                                                                          # white dots under the bands, on the whole one only
        a=i*2*pi/14; part('gullak'); o=turn([(0,.012),(.7,.012),(1,0)],'white',9,at=(.845*math.cos(a),.845*math.sin(a),-.27),rot=V((math.cos(a),math.sin(a),-.52)).to_track_quat('Z','Y').to_euler(),scale=(.045,.045,1)); [x.__setitem__('fine',1) for x in o]
    part('sikka'); turn([(0,.030),(.78,.030),(.80,.055),(.97,.055),(1,.035),(1,-.035),(.97,-.055),(.80,-.055),(.78,-.030),(0,-.030)],'gilt',26,scale=(.24,.24,.55)); [turn([(0,.045),(.10,.045),(.12,.030)],'gilt',5,at=(.12*math.cos(a),.12*math.sin(a),.0),scale=(.3,.3,.6),flat=True) for a in [i*2*pi/6 for i in range(6)]]
# ---------- a coconut ----------
def nariyal():
    def ball(r,flip): b=ico(4,r); return b
    bm=ico(4,.85); ids(bm,'husk')
    for v in bm.verts: k=1+.05*v.co.z/.85-.05*(1-abs(v.co.z)/.85)+.018*noise.noise(v.co*4); v.co*=k
    whole('nariyal',bm)
    b=ico(3,.60); ids(b,'coco'); bmesh.ops.reverse_faces(b,faces=b.faces); me=bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); bm.from_mesh(me)
    n=[f for f in bm.faces]; shell(bm); shatter_shell('nariyal',bm,spread(8,.7,6),'coco')
def shell(bm): pass
def shatter_shell(name,bm,seeds,inner,angle=34):
    """like shatter, for something hollow: recalc_face_normals would turn its inner side"""
    keep=bmesh.ops.recalc_face_normals
    shatter(name,bm,seeds,inner,angle)
# ---------- a brick ----------
def eent():
    bm=bmesh.new(); X,Y,Z=1.18,.52,.40; nx,ny,nz=10,5,4
    bmesh.ops.create_cube(bm,size=2); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=11,use_grid_fill=True)
    for v in bm.verts:
        p=V((v.co.x*X,v.co.y*Y,v.co.z*Z)); q=V((max(-X+.07,min(X-.07,p.x)),max(-Y+.07,min(Y-.07,p.y)),max(-Z+.07,min(Z-.07,p.z)))); d=p-q; l=max(d.length,1e-6); p=q+d*(min(1,.07/l)) if d.length>1e-6 else p
        f=noise.noise(p*3.4)*.022+noise.noise(p*9)*.012; p+=p.normalized()*f; v.co=p
    # the hollow in the front side
    for v in bm.verts:
        if v.co.y<-Y+.12 and abs(v.co.x)<.82 and abs(v.co.z)<.22: v.co.y+=.13
    ids(bm,'brick'); whole('eent',bm,40); shatter('eent',bm,[(-.92,.1,.12),(-.62,-.15,-.2),(-.30,.12,.2),(-.05,-.1,-.17),(.25,.15,.14),(.46,-.12,-.18),(.78,.12,.16),(1.0,-.1,-.12),(.62,-.3,.22),(-.72,-.35,.25)],'brick',40)
# ---------- ice ----------
def barf():
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1.44); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.10,segments=3,affect='EDGES',profile=.6); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.5],cuts=3,use_grid_fill=True)
    for v in bm.verts: v.co+=v.co.normalized()*(noise.noise(v.co*2.2)*.05)
    ids(bm,'ice'); whole('barf',bm,60); shatter('barf',bm,spread(10,.6,3),'ice',20)
# ---------- a rock with crystals in it ----------
def rough(bm,k,seed,fine=.05):
    for v in bm.verts: p=v.co.normalized(); o=V((seed,seed*.7,0)); a=noise.noise(p*1.5+o)*.9+noise.noise(p*3.2+o)*.45; a=round(a*5)/5*.45+a*.55; v.co*=1+k*a+fine*noise.noise(p*8+o)
def patthar():
    bm=ico(4,.93); rough(bm,.20,3.); ids(bm,'stone'); whole('patthar',bm,24); hole=ico(3,.50); rough(hole,.14,9.); ids(hole,'agate'); bmesh.ops.reverse_faces(hole,faces=hole.faces); me=bpy.data.meshes.new('t'); hole.to_mesh(me); hole.free(); bm.from_mesh(me)
    Q=random.Random(8); C=[]
    for i in range(64): z=1-2*(i+.5)/64; a=i*2.39996; k=math.sqrt(1-z*z); C.append(V((k*math.cos(a),k*math.sin(a),z)))
    def crystals(o,s,mine):
        for d in C:
            if not mine(d*.50): continue
            l=Q.uniform(.13,.27); w=Q.uniform(.045,.075); t=(-d+V((Q.uniform(-.3,.3),Q.uniform(-.3,.3),Q.uniform(-.3,.3)))).normalized(); turn([(0,1),(.75,.62),(1,.5),(.9,-.3)],'agate',6,at=d*.52,rot=t.to_track_quat('Z','Y').to_euler(),scale=(w,w,l),flat=True)
    shatter('patthar',bm,spread(8,.7,5),'band',24,extra=crystals)
# ---------- coal, and what is in it ----------
def koyla():
    bm=ico(3,.86); rough(bm,.30,14.,.16); ids(bm,'coal'); whole('koyla',bm,9); shatter('koyla',bm,spread(9,.62,9),'fire',9)
    gem('heera',brilliant(),.62,(0,0,0),[.02,.012,.0])
# ---------- an alarm clock ----------
def ghadi():
    """its pieces are real parts: the ring in front, the face, hands, bells, hammer, wheels, a spring"""
    f=lambda i:part(f'ghadi{i}'); P=(0,0,0)
    f(0); turn([(.0,.40),(.62,.40),(.76,.30),(.80,.10),(.80,-.22),(.0,-.22)],'paint',36,axis='y')                                   # the case, open in front
    f(1); turn([(.68,-.30),(.72,-.37),(.80,-.37),(.86,-.30),(.86,-.18),(.68,-.18)],'chrome',40,axis='y',closed=True)                    # the ring
    f(2); turn([(0,-.225),(.71,-.225),(.71,-.19),(0,-.19)],'white',36,axis='y')
    for i in range(12): a=i*pi/6; w=.045 if i%3==0 else .022; h=.13 if i%3==0 else .08; q=[(-w/2,.65-h),(w/2,.65-h),(w/2,.65),(-w/2,.65)]; plate([(x*math.cos(a)+z*math.sin(a),-x*math.sin(a)+z*math.cos(a)) for x,z in q],-.236,-.222,'black',.002,axis='y')
    f(3); plate([(-.035,-.06),(.035,-.06),(.022,.36),(0,.40),(-.022,.36)],-.262,-.245,'black',.004,axis='y')
    f(4); plate([(-.026,-.08),(.026,-.08),(.014,.54),(0,.57),(-.014,.54)],-.285,-.268,'black',.004,axis='y'); turn([(0,-.31),(.05,-.30),(.055,-.24),(0,-.24)],'chrome',14,axis='y')
    for i,s in ((5,-1),(6,1)):
        f(i); M=(.44*s,.04,.86); E=(0,.46*s,0); turn([(0,.24),(.10,.232),(.20,.19),(.27,.11),(.30,0),(.28,0),(.0,.18)],'chrome',28,at=M,rot=E); turn([(0,.30),(.045,.29),(.05,.24),(0,.24)],'chrome',12,at=M,rot=E); tube([(.36*s,.04,.66),M],.03,'steel',8)
    f(7); tube([(0,.04,.74),(0,.04,.98)],.022,'steel',8); turn([(0,.07),(.055,.05),(.07,0),(.055,-.05),(0,-.07)],'paint2',14,at=(0,.04,1.0)); tube([(-.34,.04,1.05),(-.2,.04,1.22),(0,.04,1.28),(.2,.04,1.22),(.34,.04,1.05)],.035,'chrome',10)
    for i,s in ((8,-1),(9,1)): f(i); tube([(.46*s,.0,-.62),(.62*s,.0,-.98)],.05,'chrome',10,radii=[.06,.045]); turn([(0,.06),(.05,.04),(.065,0),(.05,-.04),(0,-.06)],'chrome',12,at=(.63*s,0,-1.0))
    def wheel(r,n,w,mat,at):
        pts=[]; 
        for i in range(n*4): a=2*pi*i/(n*4); q=r*(1.12 if i%4 in (1,2) else .94); pts.append((q*math.cos(a),q*math.sin(a)))
        plate(pts,-w,w,mat,.006,axis='y'); turn([(0,w*2.4),(r*.22,w*2.4),(r*.24,-w*2.4),(0,-w*2.4)],'steel',12,axis='y'); turn([(r*.62,w*1.15),(r*.72,w*1.15),(r*.72,-w*1.15),(r*.62,-w*1.15)],'dark',24,axis='y',closed=True)
    for i,(r,n,x,z) in enumerate(((.30,14,-.2,.12),(.22,11,.26,.18),(.16,9,.1,-.28))): f(10+i); wheel(r,n,.028,'gilt',(x,0,z))
    f(13); tube([(.12*math.cos(i*.5),i*.0115-.3,.12*math.sin(i*.5)) for i in range(54)],.016,'steel',6)
    meta['pieces']['ghadi']=14
ALL=[can,tarbuj,gullak,nariyal,eent,barf,patthar,koyla,ghadi]
if __name__=='__main__':
    only=sys.argv[1:]; [f() for f in ALL if not only or f.__name__ in only]
    save('todo'+('_'+only[0] if only else ''),{**meta,'gems':{k:dict(v) for k,v in GEMS.items()},'grain':1},low=.42,lows={**{f'can{i}':1. for i in range(5)},'gullak':.9,**{f'gullak{i}':.62 for i in range(11)}})      # painted bands get ragged edges when corners are taken away

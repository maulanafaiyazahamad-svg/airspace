# the carrom board and its pieces, rendered. 1 unit = 10 cm.   python board.py <what> <samples> <width>      what: board | pieces
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix
what,spp,W=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); HERE=os.path.dirname(os.path.abspath(__file__)); D=math.pi/180; cm=.1
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
HALF,RP,PC,FR,ELEV,DIST=37.,3.3,33.9,4.7,60*D,230.                       # half the playing surface, pocket and its middle, width of the frame, view
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; build(n,l,n['Principled BSDF']); return m
def img(n,path,color=True):
    t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.join(HERE,path)); t.interpolation='Cubic'
    if not color: t.image.colorspace_settings.name='Non-Color'
    return t
def rgb(h): return tuple(((h>>s&255)/255)**2.2 for s in (16,8,0))+(1,)
def obj(name,me,m,smooth=True):
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def plain(name,h,rough,metal=0.,coat=0.):
    def b(n,l,p): p.inputs['Base Color'].default_value=rgb(h); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.08
    return mat(name,b)
def lathe(prof,n=128,m=None,name='l'):
    bm=bmesh.new(); rings=[]
    for r,z in prof: rings.append([bm.verts.new((r*cm*math.cos(2*math.pi*i/n),r*cm*math.sin(2*math.pi*i/n),z*cm)) for i in range(n)] if r>1e-5 else [bm.verts.new((0,0,z*cm))])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            j=(i+1)%n; q=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; s=[]; [s.append(v) for v in q if v not in s]
            if len(s)>2: bm.faces.new(s)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); return obj(name,me,m)
def sharp(o,a=32): 
    bpy.context.view_layer.objects.active=o; [x.select_set(False) for x in bpy.data.objects]; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=a*D)
brass=plain('brass',0xd9a441,.24,1.); dark=plain('dark',0x050505,.9)
def board():
    def wood(n,l,p):
        c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(.5,.5,0); mp.inputs['Scale'].default_value=(1/(2*HALF*cm),)*3; l.new(c.outputs['Object'],mp.inputs['Vector'])
        t=img(n,'tex/white_maple_veneer.jpg'); k=img(n,'out/print.png',False); [l.new(mp.outputs['Vector'],i.inputs['Vector']) for i in (t,k)]
        tint=n.new('ShaderNodeMix'); tint.data_type='RGBA'; tint.blend_type='MULTIPLY'; tint.inputs['Factor'].default_value=1; tint.inputs['B'].default_value=(1.04,.75,.38,1); l.new(t.outputs['Color'],tint.inputs['A'])
        s=n.new('ShaderNodeSeparateColor'); l.new(k.outputs['Color'],s.inputs['Color']); prev=tint.outputs['Result']
        for out,col in (('Red',rgb(0x17100d)),('Green',rgb(0xb01c1a))):
            x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs['B'].default_value=col; l.new(prev,x.inputs['A']); l.new(s.outputs[out],x.inputs['Factor']); prev=x.outputs['Result']
        l.new(prev,p.inputs['Base Color']); p.inputs['Roughness'].default_value=.38; p.inputs['Coat Weight'].default_value=.55; p.inputs['Coat Roughness'].default_value=.10; p.inputs['Coat IOR'].default_value=1.45
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(2*HALF*cm+.02,2*HALF*cm+.02,.12); o.location=(0,0,-.06); bpy.ops.object.transform_apply(location=True,scale=True); o.data.materials.append(mat('wood',wood))
    for sx in (-1,1):
        for sy in (-1,1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=RP*cm,depth=1,location=(sx*PC*cm,sy*PC*cm,0)); k=bpy.context.object; md=o.modifiers.new('b','BOOLEAN'); md.object=k; md.operation='DIFFERENCE'; md.solver='EXACT'; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(k)
    cord=plain('cord',0x8c1f1c,.8); hole=plain('hole',0x050404,1.)
    for sx in (-1,1):
        for sy in (-1,1):
            at=Vector((sx*PC*cm,sy*PC*cm,0)); r=lathe([(RP,-.5),(RP,.03),(RP+.10,.055),(RP+.50,.055),(RP+.60,.0)],128,brass,'inlay'); r.location=at; sharp(r)
            b=lathe([(RP+.02,-1.1),(RP*1.02,-3),(RP*.95,-6),(RP*.72,-8.6),(RP*.3,-10),(0,-10.3)],48,hole,'bag'); b.location=at
            net=lathe([(RP*.98,-1.2),(RP*.97,-2.6),(RP*.94,-4),(RP*.86,-5.6),(RP*.72,-7.2),(RP*.5,-8.6),(RP*.2,-9.4)],14,cord,'net'); net.location=at; md=net.modifiers.new('w','WIREFRAME'); md.thickness=.018; md.use_replace=True
    # the frame: a profile led around the square, its corners are round outside and sharp inside
    def rose(n,l,p):
        u=n.new('ShaderNodeUVMap'); t=img(n,'tex/rosewood_veneer1.jpg'); l.new(u.outputs['UV'],t.inputs['Vector']); h=n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=1.02; h.inputs['Value'].default_value=.86; l.new(t.outputs['Color'],h.inputs['Color']); l.new(h.outputs['Color'],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.36; p.inputs['Coat Weight'].default_value=1.; p.inputs['Coat Roughness'].default_value=.05
    rm=mat('rose',rose); prof=[(0,-.4),(0,1.55),(.06,1.80),(.22,1.98),(.45,2.06),(1.6,2.20),(2.6,2.20),(3.5,2.02),(4.15,1.66),(4.52,1.12),(4.68,.4),(4.70,-.6),(4.70,-2.6),(4.5,-3.0),(3.6,-3.1),(.2,-3.1)]
    def sweep(name,m,prof,a0,ext,uv=True,lift=0.):                             # one side with half of each corner; ext None: the whole side
        for k in range(4):
            path=[]; steps=14; far=HALF if ext is None else ext
            if ext is None:
                for i in range(steps+1): a=(-45+45*i/steps)*D; path.append(((-HALF,-HALF),(math.sin(a),-math.cos(a))))
                for i in range(1,30): path.append(((-HALF+2*HALF*i/30,-HALF),(0,-1)))
                for i in range(steps+1): a=(45*i/steps)*D; path.append(((HALF,-HALF),(math.sin(a),-math.cos(a))))
            else:                                                              # a cap around the corner
                for i in range(7): path.append(((HALF-ext*(1-i/6),-HALF),(0,-1)))
                for i in range(1,2*steps): a=(90*i/(2*steps))*D; path.append(((HALF,-HALF),(math.sin(a),-math.cos(a))))
                for i in range(7): path.append(((HALF,-HALF+ext*i/6),(1,0)))
            bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); rows=[[bm.verts.new(((p[0]+q[0]*t)*cm,(p[1]+q[1]*t)*cm,(z+lift)*cm)) for t,z in prof] for p,q in path]; ln=[0]
            for a,b in zip(prof,prof[1:]): ln.append(ln[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
            for i in range(len(rows)-1):
                for j in range(len(prof)-1):
                    f=bm.faces.new((rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]))
                    for lp,(a,b) in zip(f.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): v=rows[a][b].co; lp[L].uv=((ln[b]/26.+.13*k),(v.x/cm/52.+.5+.21*k))
            if ext is not None:
                for r in (rows[0],rows[-1]): bm.faces.new(r)
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); o=obj(name,me,m); o.rotation_euler=(0,0,k*math.pi/2); sharp(o,40)
    sweep('frame',rm,prof,0,None)
    cap=[(2.35,2.0),(2.35,2.26),(2.45,2.32),(2.7,2.30),(3.5,2.13),(4.2,1.76),(4.60,1.18),(4.78,.42),(4.80,-.6),(4.80,-2.3),(4.6,-2.4)]; sweep('cap',brass,cap,0,5.2)
    for k in range(4):                                                        # a round-headed screw at both ends of every cap
        for s in (0,1):
            o=lathe([(0,.16),(.12,.155),(.24,.12),(.32,.04),(.34,-.05)],32,brass,'screw'); q=Matrix.Rotation(k*math.pi/2,4,'Z') @ Matrix.Translation(((HALF-4.2)*cm,-(HALF+3.3)*cm,2.18*cm) if s else ((HALF+3.3)*cm,(-HALF+4.2)*cm,2.18*cm)); o.matrix_world=q @ Matrix.Rotation(14*D*(1 if s else 0),4,'X') @ Matrix.Rotation(14*D*(0 if s else 1),4,'Y')
def look(ortho=None,w=W,h=W,at=(0,0,0)):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o; f=Vector((0,math.cos(ELEV),-math.sin(ELEV))); o.location=Vector(at)-f*DIST*cm; o.rotation_euler=(math.pi/2-ELEV,0,0); c.sensor_fit='HORIZONTAL'; c.sensor_width=36
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    c.clip_end=100; sc.render.resolution_x=w; sc.render.resolution_y=h; return c
def light(kind,loc,size,power,col,to=(0,0,0)):
    l=bpy.data.lights.new('l',kind); l.energy=power; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc
    if kind=='AREA': l.shape='RECTANGLE'; l.size,l.size_y=size
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def stage():
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.80,.88,1,1); b.inputs[1].default_value=.42
    light('AREA',(-9,5,13),(5,5),1150,(1,.94,.84)); light('AREA',(9,-6,10),(6,6),190,(.80,.90,1))
    for i in range(2):                                                         # a window that mirrors in the lacquer
        for j in range(2): light('AREA',(-5.4+i*2.3,9.5+j*1.35,17.6-j*.8),(2.0,1.35),46,(1,.98,.94),(-5.4+i*2.3,-3,0))
    sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=6; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=-.30; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('THREADS','4'))
if what=='board':
    board(); stage(); H=round(W*.86); c=look(w=W,h=H); se,ce=math.sin(ELEV),math.cos(ELEV)
    def view(x,y,z): d=DIST+y*ce-z*se; return x/d,(y*se+z*ce)/d               # board cm -> direction of the eye
    o=HALF+FR; c.lens=36*.985/(2*view(o,-o+3,2)[0]); f=c.lens/36*W; top=view(0,o,1.6)[1]*f; low=view(0,-o,-3)[1]*f; c.shift_y=((top+low)/2)/W; sc.render.resolution_y=H=int(top-low)+14; print('CAM',json.dumps(dict(w=W,h=H,f=round(f/W,5),cy=round((H/2+(top+low)/2)/W,5),elev=60,dist=DIST)))
    sc.render.filepath=os.path.join(HERE,'out/board.png'); bpy.ops.render.render(write_still=True)

def kinds():
    import numpy as np
    def wood(tint,rough):
        def b(n,l,p):
            c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1,1.1,1.1); mp.inputs['Location'].default_value=(.3,.62,0); l.new(c.outputs['Object'],mp.inputs['Vector']); t=img(n,'tex/white_maple_veneer.jpg'); t.projection='BOX'; t.projection_blend=.2; l.new(mp.outputs['Vector'],t.inputs['Vector'])
            x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; x.inputs['B'].default_value=tint; l.new(t.outputs['Color'],x.inputs['A']); l.new(x.outputs['Result'],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=.8; p.inputs['Coat Roughness'].default_value=.12
        return b
    coin=[(0,.70),(.22,.70),(.30,.74),(.36,.82),(.44,.86),(.86,.88),(.92,.80),(1.0,.80),(1.06,.88),(1.30,.88),(1.36,.80),(1.44,.80),(1.50,.88),(1.66,.87),(1.80,.81),(1.88,.70),(1.90,.58),(1.90,.26),(1.86,.10),(1.74,0),(0,0)]
    big=[(0,.98),(1.62,.98),(1.68,.93),(1.76,.93),(1.82,.98),(2.22,.96),(2.38,.88),(2.47,.74),(2.50,.58),(2.50,.30),(2.45,.12),(2.32,0),(0,0)]
    # the picture on the striker
    N=700; c=(np.arange(N)+.5)/N*5-2.5; x,y=np.meshgrid(c,-c); r=np.hypot(x,y); th=np.arctan2(y,x); px=5/N; cov=lambda d:np.clip(.5-d/px,0,1)[...,None]
    def petals(n,r0,r1,wide,turn=0.): s=2*np.pi/n; a=(th-turn+s/2)%s-s/2; X=r*np.cos(a); Y=np.abs(r*np.sin(a)); m,h=(r0+r1)/2,(r1-r0)/2; R=(h*h+wide*wide)/(2*wide); return np.hypot(X-m,Y+R-wide)-R
    im=np.ones((N,N,3))*np.array([.93,.90,.82]); put=lambda im,d,col:im*(1-cov(d))+np.array(col)*cov(d)
    im=put(im,np.abs(r-2.05)-.10,(.05,.20,.55)); im=put(im,r-1.60,(.04,.17,.50)); im=put(im,petals(6,.36,1.46,.36),(.98,.72,.20)); im=put(im,petals(6,.62,1.44,.17,np.pi/6),(.93,.90,.82)); im=put(im,r-.34,(.75,.10,.09)); im=put(im,np.abs(r-.36)-.045,(.98,.95,.88))
    a=bpy.data.images.new('st',N,N); q=np.ones((N,N,4),np.float32); q[...,:3]=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4) if False else im; a.pixels.foreach_set(q[::-1].ravel()); a.update()
    def print_(n,l,p):
        c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(.5,.5,0); mp.inputs['Scale'].default_value=(2,2,2); l.new(c.outputs['Object'],mp.inputs['Vector']); t=n.new('ShaderNodeTexImage'); t.image=a; l.new(mp.outputs['Vector'],t.inputs['Vector']); l.new(t.outputs['Color'],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.25; p.inputs['Coat Weight'].default_value=1; p.inputs['Coat Roughness'].default_value=.04
    return dict(safed=(coin,mat('w',wood((1.25,1.12,.88,1),.4))),kaali=(coin,mat('k',wood((.040,.030,.028,1),.32))),rani=(coin,mat('q',wood((.78,.022,.030,1),.30))),striker=(big,mat('s',print_)))
def pieces():
    stage(); c=look(.54,W,W,(0,0,.045))
    for name,(prof,m) in kinds().items():
        o=lathe(prof,160,m,name); sharp(o,50); sc.render.filepath=os.path.join(HERE,'out/'+name+'.png'); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
if what=='pieces': pieces()
if what=='tile':                                                               # for the home screen: a corner of the board, the queen at the edge of the pocket
    board(); stage(); K=kinds(); H=round(W*295/560); sc.render.resolution_x=W; sc.render.resolution_y=H
    made={k:lathe(p,160,m,k) for k,(p,m) in K.items()}; [sharp(o,50) for o in made.values()]
    for i,(k,x,y) in enumerate([('rani',29.3,-29.9),('striker',19.6,-20.4),('kaali',9.5,-27.5),('safed',26.5,-11.),('kaali',22.5,-4.),('safed',1.5,-21.),('kaali',-2.,-9.),('safed',6.5,-7.5),('kaali',12.5,4.5),('safed',-8.,2.5),('kaali',-15.,-15.),('safed',17.,14.),('kaali',-3.,14.),('safed',-20.,-4.),('safed',-26.,-22.),('kaali',27.,20.)]):
        o=made[k].copy(); sc.collection.objects.link(o); o.location=(x*cm,y*cm,0); o.rotation_euler=(0,0,i*1.7)
    for o in made.values(): o.location=(0,0,-50)
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o; at=Vector((18.2,-19.2,0))*cm; o.location=Vector((63,-64,43))*cm; o.rotation_euler=(at-o.location).to_track_quat('-Z','Y').to_euler(); c.lens=39; c.clip_end=100
    c.dof.use_dof=True; c.dof.focus_distance=(Vector((25,-26,0))*cm-o.location).length; c.dof.aperture_fstop=float(os.environ.get('STOP','.35')); sc.view_settings.exposure=.22
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.10                          # an evening lamp over the board
    for l in [q for q in bpy.data.objects if q.type=='LIGHT']: l.data.energy*=.16
    light('AREA',(-1.5,3.2,8.5),(1.5,1.5),560,(1,.80,.54),(1.2,-1.4,0))
    sc.render.filepath=os.path.join(HERE,'out/tile.png'); bpy.ops.render.render(write_still=True)

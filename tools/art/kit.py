# small modelling kit for Blender: everything is about 1 unit big, around the origin, z up, seen from -y
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, Euler, noise
R=random.Random(7); HERE=os.path.dirname(os.path.abspath(__file__)); PH=HERE+'/../ph/m/'
pi=math.pi; V=Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); R.seed(7)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def srgb(c):
    if isinstance(c,int): c=((c>>16)&255,(c>>8)&255,c&255); c=[x/255 for x in c]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def M(col,rough=.4,metal=0,sss=0,coat=0,bump=None,mix=None,emit=0,sheen=0,alpha=1,trans=0,two=None):
    """bump=(scale,strength[,detail]) mix=(colour2,scale,sharpness[,stretch]) two=(colour2,z0,z1) blend along z"""
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=srgb(col); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.08; I['Sheen Weight'].default_value=sheen; I['Transmission Weight'].default_value=trans; I['Alpha'].default_value=alpha
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.12,.05,.03)
    if emit: I['Emission Color'].default_value=srgb(col); I['Emission Strength'].default_value=emit
    tc=n.new('ShaderNodeTexCoord'); src=None
    if two:
        s=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],s.inputs[0]); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=two[1]; r.inputs[2].default_value=two[2]; l.new(s.outputs[2],r.inputs[0])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=srgb(col); x.inputs[7].default_value=srgb(two[0]); l.new(r.outputs[0],x.inputs[0]); src=x.outputs[2]; l.new(src,I['Base Color'])
    if mix:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=mix[1]; t.inputs['Detail'].default_value=6
        if len(mix)>3: mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=mix[3]; l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs[0])
        else: l.new(tc.outputs['Object'],t.inputs[0])
        r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.5-.5/mix[2]; r.inputs[2].default_value=.5+.5/mix[2]; l.new(t.outputs[0],r.inputs[0])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=srgb(col); x.inputs[7].default_value=srgb(mix[0]); l.new(r.outputs[0],x.inputs[0])
        if src: l.new(src,x.inputs[6])
        l.new(x.outputs[2],I['Base Color'])
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bump[0]; t.inputs['Detail'].default_value=bump[2] if len(bump)>2 else 3; l.new(tc.outputs['Object'],t.inputs[0])
        u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump[1]; u.inputs['Distance'].default_value=.02; l.new(t.outputs[0],u.inputs['Height']); l.new(u.outputs[0],I['Normal'])
    return m
def shade(o,mats=None,smooth=True,sub=0,bevel=0):
    for m in (mats if isinstance(mats,(list,tuple)) else [mats] if mats else []): o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
    if bevel: x=o.modifiers.new('b','BEVEL'); x.width=bevel; x.segments=3; x.harden_normals=False; x.limit_method='ANGLE'
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
    return o
def mesh(verts,faces,mat=None,**k):
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in verts],[],faces); me.update(); return shade(link(bpy.data.objects.new('o',me)),mat,**k)
def place(o,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    o.location=loc; o.rotation_euler=rot; o.scale=scale if hasattr(scale,'__len__') else (scale,)*3; return o
def ball(r=.5,loc=(0,0,0),mat=None,scale=(1,1,1),rot=(0,0,0),seg=48,fn=None):
    vs=[]; fs=[]; n=seg; m=seg//2
    for i in range(m+1):
        a=pi*i/m
        for j in range(n): b=2*pi*j/n; d=V((math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a))); vs.append(d*r*(fn(a,b,d) if fn else 1))
    for i in range(m):
        for j in range(n): fs.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
    o=mesh(vs,fs,mat); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(o.data); bm.free(); shade(o); return place(o,loc,rot,scale)
def lathe(prof,mat=None,n=64,loc=(0,0,0),rot=(0,0,0),sub=1,scale=1,fn=None):
    vs=[]; fs=[]; k=len(prof)
    for r,z in prof:
        for j in range(n): b=2*pi*j/n; q=max(r,1e-4)*(fn(b,z) if fn else 1); vs.append((q*math.cos(b),q*math.sin(b),z))
    for i in range(k-1):
        for j in range(n): fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    return place(mesh(vs,fs,mat,sub=sub),loc,rot,scale)
def tube(pts,r=.02,mat=None,closed=False,radii=None,loc=(0,0,0),rot=(0,0,0),kind='NURBS',res=6):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True; s=c.splines.new(kind); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    s.use_cyclic_u=closed; s.use_endpoint_u=True; s.order_u=4 if kind=='NURBS' else 2; s.resolution_u=8
    o=link(bpy.data.objects.new('t',c)); 
    if mat: c.materials.append(mat)
    return place(o,loc,rot)
def box(size,loc=(0,0,0),rot=(0,0,0),mat=None,bevel=.02,taper=1):
    x,y,z=[s/2 for s in size]; t=taper; return place(mesh([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x*t,-y*t,z),(x*t,-y*t,z),(x*t,y*t,z),(-x*t,y*t,z)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,bevel=bevel),loc,rot)
def petal(L=.5,W=.2,cup=.3,curl=.3,mat=None,loc=(0,0,0),rot=(0,0,0),tip=1.0,wave=0):
    """a leaf lying along +x, bending up (+z)"""
    n,m=14,8; vs=[]; fs=[]
    for i in range(n+1):
        u=i/n; w=W*math.sin(pi*min(1,u**.75*.96+.04))**(.8*tip) if u<1 else 0.002
        for j in range(m+1): v=j/m*2-1; y=v*w/2; a=curl*u*1.6; x=math.sin(a)/(curl*1.6)*L if curl else u*L; z=(1-math.cos(a))/(curl*1.6)*L if curl else 0; vs.append((x,y,z+cup*v*v*w+wave*math.sin(u*14+v*3)*w*.1))
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; fs.append((a,a+m+1,a+m+2,a+1))
    o=mesh(vs,fs,mat,sub=1); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.008; return place(o,loc,rot)
def join(objs):
    e=bpy.data.objects.new('e',None); link(e)
    for o in objs: o.parent=e
    return e
def bring(name,rot=(0,0,0),keep=None):
    """a CC0 model from Poly Haven, centred and one unit big"""
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}{name}/{name}.gltf'); new=[o for o in bpy.data.objects if o not in old]
    if keep:
        for o in list(new):
            if o.type=='MESH' and not any(k in o.name for k in keep): new.remove(o); bpy.data.objects.remove(o)
    bpy.context.view_layer.update(); lo=V((1e9,)*3); hi=-lo
    for o in new:
        if o.type=='MESH':
            for c in o.bound_box: p=o.matrix_world@V(c); lo=V(map(min,lo,p)); hi=V(map(max,hi,p))
    k=1/max(hi-lo); c=(lo+hi)/2; e=link(bpy.data.objects.new('e',None)); e.matrix_world=Euler(rot).to_matrix().to_4x4()@Matrix.Scale(k,4)@Matrix.Translation(-c)
    for o in new:
        if o.parent is None: o.parent=e
    return e
def turn(e,rot): e.matrix_world=Euler(rot).to_matrix().to_4x4()@e.matrix_world; return e
def everything(rot=(0,0,0)): return turn(join([o for o in bpy.context.scene.objects if o.parent is None and o.type in('MESH','CURVE','EMPTY','FONT')]),rot)
def frame(pad=1.08,tilt=.16,px=384,samples=48,dist=6):
    """camera from the front, a little above, tight around everything"""
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.cycles.max_bounces=8
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree; bg=n.nodes['Background']; t=n.nodes.new('ShaderNodeTexEnvironment'); t.image=bpy.data.images.load(HERE+'/studio.hdr'); mp=n.nodes.new('ShaderNodeMapping'); tc=n.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,2.2); n.links.new(tc.outputs['Generated'],mp.inputs[0]); n.links.new(mp.outputs[0],t.inputs[0]); n.links.new(t.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.75
    for loc,s,p in (((-2.6,-3,3.4),1.6,190),((3.4,-1.2,1.2),1.4,60),((.8,3.2,2.6),1.6,170)):
        a=bpy.data.lights.new('a','AREA'); a.size=s; a.energy=p; o=link(bpy.data.objects.new('a',a)); o.location=loc; o.rotation_euler=(-V(loc)).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c'); c.lens=85; co=link(bpy.data.objects.new('c',c)); sc.camera=co; d=V((0,-math.cos(tilt),math.sin(tilt))); rot=(-d).to_track_quat('-Z','Y'); co.rotation_euler=rot.to_euler(); co.location=d*dist
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); q=rot.to_matrix(); R3,U3=q@V((1,0,0)),q@V((0,1,0)); lo=[1e9,1e9]; hi=[-1e9,-1e9]
    for o in sc.objects:
        if o.type in('MESH','CURVE','FONT') :
            e=o.evaluated_get(dg); me=e.to_mesh(); mw=e.matrix_world
            for v in me.vertices:
                p=mw @ v.co; dep=dist-p.dot(d); a=p.dot(R3)/dep; b=p.dot(U3)/dep; lo=[min(lo[0],a),min(lo[1],b)]; hi=[max(hi[0],a),max(hi[1],b)]
            e.to_mesh_clear()
    W=(hi[0]-lo[0])*pad; H=(hi[1]-lo[1])*pad; S=max(W,H); c.sensor_width=36; c.sensor_fit='AUTO'; sc.render.resolution_x=max(16,round(px*W/S)); sc.render.resolution_y=max(16,round(px*H/S)); c.lens=36/S; c.shift_x=(lo[0]+hi[0])/2/S; c.shift_y=(lo[1]+hi[1])/2/S
def shoot(path): bpy.context.scene.render.filepath=path; bpy.context.scene.render.image_settings.file_format='PNG'; bpy.context.scene.render.image_settings.color_mode='RGBA'; bpy.ops.render.render(write_still=True)

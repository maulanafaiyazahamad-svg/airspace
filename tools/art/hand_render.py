import sys, math, bpy, json, numpy as np
sys.path.insert(0,'.'); from handlib import *
from mathutils import Vector
H=load(); PO=json.load(open('poses.json'))
S=0.30; PX=int(__import__('os').environ.get('PX','600')); SIDES=__import__('os').environ.get('SIDES','back,palm').split(','); OUT=__import__('os').environ.get('HANDS','hand')      # PX=1120 HANDS=handbig for films with BIG=1
def forearm(V,faces):
    # the open edge at the wrist, pulled down into a forearm
    from collections import Counter
    e=Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in faces for i in range(len(f)))
    edge=[k for k,c in e.items() if c==1]; ids=sorted({i for k in edge for i in k if V[i][2]<np.percentile(V[:,2],12)})
    V=V.tolist(); faces=list(faces); c=np.mean([V[i] for i in ids],0); last={i:i for i in ids}
    for z,k in ((-.012,1.0),(-.05,1.04),(-.10,1.12),(-.17,1.2)):
        new={}
        for i in ids: p=np.array(V[i]); q=[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k,c[2]+z]; new[i]=len(V); V.append(q)
        for a,b in edge:
            if a in last and b in last: faces.append((last[a],last[b],new[b],new[a]))
        last=new
    return np.array(V),faces
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.samples=32; sc.cycles.use_denoising=True; sc.render.film_transparent=True
    sc.render.resolution_x=PX; sc.render.resolution_y=PX; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0.55
    for loc,s,p in (((-.35,-.5,.5),.25,4.6),((.5,-.3,.2),.25,2.0),((0,.5,.4),.3,3)):
        l=bpy.data.lights.new('a','AREA'); l.size=s; l.energy=p; o=bpy.data.objects.new('a',l); o.location=loc; sc.collection.objects.link(o)
        o.rotation_euler=(Vector((0,0,.08))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=S; co=bpy.data.objects.new('c',c); co.location=(0,-1,.045); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
    return sc
def skin():
    m=bpy.data.materials.new('skin'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(0.50,0.255,0.155,1); b.inputs['Roughness'].default_value=.45; b.inputs['Subsurface Weight'].default_value=.18; b.inputs['Subsurface Radius'].default_value=(.012,.005,.003); b.inputs['Subsurface Scale'].default_value=1
    no=n.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=420; bu=n.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.0006
    n.links.new(no.outputs['Fac'],bu.inputs['Height']); n.links.new(bu.outputs[0],b.inputs['Normal']); return m
names=sys.argv[1:]; pts={}; W={}      # W: the same points in space as the tracker gives them (metres; right, down, away from the viewer)
for side in SIDES:
    for k in names:
        p=PO[k]; V,P=pose(H,p['fl'],p['thumb'],p['spread']); V=upright(V,side=='palm'); P=upright(P,side=='palm'); off=np.array([P[9][0],0,P[0][2]]); V-=off; P-=off
        V,f=forearm(V,H['faces']); sc=scene(); me=bpy.data.meshes.new('h'); me.from_pydata(V.tolist(),[],f); me.update(); o=bpy.data.objects.new('h',me); sc.collection.objects.link(o)
        for q in me.polygons: q.use_smooth=True
        bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
        s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2; me.materials.append(skin())
        sc.render.filepath=f'{sys.path[0] if False else "."}/{OUT}/{side}_{k}.png'; bpy.ops.render.render(write_still=True)
        W[f'{side}_{k}']=[[round(float(q[0]),4),round(float(-q[2]),4),round(float(q[1]),4)] for q in P]
        pts[f'{side}_{k}']=[[round(float((q[0]/S+.5)),4),round(float(.5-(q[2]-.045)/S),4)] for q in P]
tag=names[0]+('' if len(SIDES)>1 else '_'+SIDES[0])       # two runs for the two sides at once must not write into the same file
json.dump(pts,open(OUT+'/pts_'+tag+'.json','w')); json.dump(W,open(OUT+'/world_'+tag+'.json','w'))

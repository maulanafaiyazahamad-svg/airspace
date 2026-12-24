# Many views of a hand for checking how signs are read: every pose from the palm and from the back, turned and leaning towards the camera, with nails.
# python hand_views.py palm|back out_folder pose pose ...      Writes <pose>_<side>_<pitch>_<yaw>.png, 480x640, the hand in front of a room.
import sys, math, bpy, json, numpy as np
sys.path.insert(0,'.'); from handlib import *
from mathutils import Vector
from PIL import Image
side,out,names=sys.argv[1],sys.argv[2],sys.argv[3:]; H=load(); PO=json.load(open('poses.json')); S=.36; PX=360
VIEWS=[(0,0),(35,0),(60,0),(-30,0),(0,38),(0,-38),(30,30)]     # pitch: the fingers lean towards the camera; yaw: the hand turns round its own length
PO.update({
 'one':PO['point'],'two':PO['v'],
 'three':dict(fl=[[0,3,2],[0,3,2],[0,4,3],[78,95,55]],thumb=[-22,-14,58,72],spread=[8,0,-8,0]),
 'four':dict(fl=[[-4,3,2]]*4,thumb=[-24,-16,60,64],spread=[6,1,-5,-11]),
 'five':PO['open'],
 'gun3':dict(fl=[[0,3,2],[0,3,2],[82,98,58],[80,95,55]],thumb=[-8,0,0,0],spread=[8,-6,0,0]),      # three with thumb, first and middle finger
 'gun2':dict(fl=[[0,3,2],[80,98,58],[82,98,58],[80,95,55]],thumb=[-8,0,0,0],spread=[0,0,0,0]),
 'thumb':dict(fl=[[78,95,55],[82,98,58],[82,98,58],[80,95,55]],thumb=[-8,0,0,0],spread=[0,0,0,0]),
})
# nails: small curved plates on the last bone of every finger, as extra corners of the mesh that follow that bone
J=H['J']; nails=[]; V=H['V']; W=H['W']; palmn=np.cross(J['index-finger-phalanx-proximal']-J['wrist'],J['pinky-finger-phalanx-proximal']-J['wrist']); palmn/=np.linalg.norm(palmn); palmn=-palmn if palmn[0]>0 else palmn
for f in ['thumb']+F:
    c,t=J[f+'-phalanx-distal'],J[f+'-tip']; b=H['names'].index(f+'-phalanx-distal'); al=(t-c); L=np.linalg.norm(al); al/=L; mine=[i for i in range(len(H['V'])) if H['W'][i][b]>.5]
    up=-palmn if f!='thumb' else None
    if up is None:                                                      # the thumb's nail looks sideways: across its own bending plane
        a=J['thumb-phalanx-proximal']; up=np.cross(np.cross(palmn,al),al); up=-up if np.dot(up,palmn)>0 else up; up=up/np.linalg.norm(up)*.75+np.array([0,1,0])*.0
    up=up-al*np.dot(up,al); up/=np.linalg.norm(up); ac=np.cross(al,up); P=(H['V'][mine]-c); r=np.percentile(P@up,98); w=np.percentile(np.abs(P@ac),92); n0=len(V); g=[]
    for v in range(9):
        for u in range(9):
            a=(u/8*2-1); y=.42+.62*v/8; edge=1-.10*(v==0)*(abs(a)**2); x=a*w*.82*(1-.22*(abs(v/8*2-1)**6)); h=r*(1.03-.12*max(0,(y-.7)/.35)**2)*math.sqrt(max(0,1-(a*.80)**2)); g.append(c+al*L*y*edge+ac*x+up*h)
    V=np.r_[V,np.array(g)]; e=np.zeros((81,W.shape[1])); e[:,b]=1; W=np.r_[W,e]; nails+=[(n0+v*9+u,n0+v*9+u+1,n0+v*9+u+10,n0+v*9+u+9) for v in range(8) for u in range(8)]
N0=len(H['V']); H['V']=V; H['W']=W
def arm(V):
    """the hand mesh ends closed at the wrist: a slowly wider tube goes on from there"""
    z0=V[:N0,2].min(); ring=V[:N0][(V[:N0,2]<z0+.016)]; c=ring.mean(0); a,b=[(ring[:,i].max()-ring[:,i].min())/2 for i in (0,1)]; P=[]; f=[]
    for k,(dz,g) in enumerate(((.022,.90),(.008,.985),(-.03,1.0),(-.09,1.08),(-.17,1.24),(-.30,1.42))):
        for m in range(24): t=m/24*2*math.pi; P.append((c[0]+a*g*math.cos(t),c[1]+(b*g if k<2 else b*(.94+.12*k)*g**.5)*math.sin(t),z0+dz))
        if k: f+=[(k*24-24+m,k*24-24+(m+1)%24,k*24+(m+1)%24,k*24+m) for m in range(24)]
    return np.array(P),f
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=10; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=PX; sc.render.resolution_y=PX; sc.view_settings.view_transform='Standard'; sc.render.threads_mode='FIXED'; sc.render.threads=2
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=.55
for loc,s,p in (((-.35,-.5,.5),.25,4.6),((.5,-.3,.2),.25,2.0),((0,.5,.4),.3,3)):
    l=bpy.data.lights.new('a','AREA'); l.size=s; l.energy=p; o=bpy.data.objects.new('a',l); o.location=loc; sc.collection.objects.link(o); o.rotation_euler=(Vector((0,0,.08))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('c'); c.lens=50; c.sensor_width=36; D=.55; c.angle=2*math.atan(S/2/D); co=bpy.data.objects.new('c',c); co.location=(0,-D,.03); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
def mat(name,col,rough,sss,bump):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.012,.005,.003); b.inputs['Subsurface Scale'].default_value=1
    if bump: no=n.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=420; bu=n.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.0006; n.links.new(no.outputs['Fac'],bu.inputs['Height']); n.links.new(bu.outputs[0],b.inputs['Normal'])
    return m
skin,nail=mat('skin',(.50,.255,.155),.45,.18,True),mat('nail',(.78,.50,.42),.18,.05,False); room=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((480,640)); rng=np.random.default_rng(3); obs=[]
for k in names:
    p=PO[k]; V0,P0=pose(H,p['fl'],p['thumb'],p['spread']); V0=upright(V0,side=='palm'); P0=upright(P0,side=='palm'); off=np.array([P0[9][0],0,P0[0][2]]); V0-=off; P0-=off; Va=V0; aV,af=arm(V0); mid=P0[[0,5,9,13,17]].mean(0)
    for o in obs: bpy.data.objects.remove(o)
    obs=[]
    for Vv,F_,m,sub in ((Va,H['faces'],skin,2),(Va,nails,nail,1),(aV,af,skin,1)):
        me=bpy.data.meshes.new('h'); me.from_pydata((Vv-mid).tolist(),[],F_); me.update(); o=bpy.data.objects.new('h',me); sc.collection.objects.link(o); obs.append(o); [setattr(q,'use_smooth',True) for q in me.polygons]
        bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub; me.materials.append(m)
    for pi,ya in VIEWS:
        from mathutils import Matrix
        R=Matrix.Rotation(math.radians(pi),4,'X')@Matrix.Rotation(math.radians(ya),4,'Z')           # +pitch: the fingertips come towards the camera at -Y
        for o in obs: o.matrix_world=Matrix.Translation((0,0,.05))@R
        f=f'{out}/{k}_{side}_{pi}_{ya}.png'; sc.render.filepath=f; bpy.ops.render.render(write_still=True); h=Image.open(f).convert('RGBA').resize((430,430),Image.LANCZOS); im=room.copy(); im.paste(h,(25,140),h)
        # the arm goes on to the lower edge
        a=np.asarray(h); row=a[425]; b=np.asarray(im).copy(); xs=np.where(row[:,3]>200)[0]
        if len(xs): b[565:640,25+xs]=row[xs,:3]
        b=np.clip(b.astype(int)+rng.integers(-5,6,(640,480,1)),0,255).astype(np.uint8); Image.fromarray(b).save(f)

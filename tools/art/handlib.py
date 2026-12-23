# Poses the open-licence hand mesh with numpy (its bones have no parents) and gives the 21 points
# MediaPipe uses. Fingers up is +Z, the palm looks to -Y (towards the camera) for face="palm".
import bpy, math, numpy as np, os
GLB="xr/package/dist/profiles/generic-hand/right.glb"  # npm pack @webxr-input-profiles/assets
F=['index-finger','middle-finger','ring-finger','pinky-finger']
def load():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; me=bpy.data.objects['r_handMeshNode']
    V=np.array([v.co[:] for v in me.data.vertices]); faces=[tuple(p.vertices) for p in me.data.polygons]
    J={b.name:np.array(b.head_local[:]) for b in arm.data.bones}
    names=[g.name for g in me.vertex_groups]; W=np.zeros((len(V),len(names)))
    for i,v in enumerate(me.data.vertices):
        for g in v.groups: W[i,g.group]=g.weight
    W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    # merge split vertices so subdivision stays smooth
    key={}; remap=[]; keep=[]
    for i,v in enumerate(V):
        k=tuple(np.round(v,5)); 
        if k not in key: key[k]=len(keep); keep.append(i)
        remap.append(key[k])
    faces=[tuple(dict.fromkeys(remap[i] for i in f)) for f in faces]; faces=[f for f in faces if len(f)>2]
    return dict(V=V[keep],W=W[keep],faces=faces,J=J,names=names)
def rot(axis,a):
    x,y,z=axis/np.linalg.norm(axis); c,s=math.cos(a),math.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def about(p,R): M=np.eye(4); M[:3,:3]=R; M[:3,3]=p-R@p; return M
def pose(H,fl,thumb=(0,0,0,0),spread=(0,0,0,0)):
    """fl: 4 x (mcp,pip,dip) degrees of curl; thumb: (across palm, lift to palm, mcp, ip)"""
    J=H['J']; wrist=J['wrist']; im,pm=J['index-finger-phalanx-proximal'],J['pinky-finger-phalanx-proximal']
    n=np.cross(im-wrist,pm-wrist); n/=np.linalg.norm(n)
    if n[0]>0: n=-n                                  # points out of the palm
    M={k:np.eye(4) for k in H['names']}; P=[wrist]
    d=math.radians
    # thumb
    T=[J['thumb-metacarpal'],J['thumb-phalanx-proximal'],J['thumb-phalanx-distal'],J['thumb-tip']]
    along=(J['middle-finger-phalanx-proximal']-wrist); along/=np.linalg.norm(along)
    ax_flex=np.cross(T[2]-T[1],T[3]-T[2]); 
    bend=np.cross(T[1]-T[0],np.cross(along,n)); bend/=np.linalg.norm(bend)
    m1=about(T[0],rot(along,d(thumb[0]))@rot(np.cross(along,n),d(thumb[1])))
    fa=np.cross(T[2]-T[1],n); fa/=np.linalg.norm(fa)
    ta=np.cross(T[2]-T[1],np.cross(T[2]-T[1],along)); ta/=np.linalg.norm(ta)
    m2=m1@about(T[1],rot(ta,d(thumb[2]))); m3=m2@about(T[2],rot(ta,d(thumb[3])))
    M['thumb-metacarpal']=m1; M['thumb-phalanx-proximal']=m2; M['thumb-phalanx-distal']=m3; M['thumb-tip']=m3
    ap=lambda m,p:(m @ np.append(p,1))[:3]
    P+= [ap(m1,T[0]),ap(m1,T[1]),ap(m2,T[2]),ap(m3,T[3])]
    for k,f in enumerate(F):
        a,b,c,t=[J[f+s] for s in ('-phalanx-proximal','-phalanx-intermediate','-phalanx-distal','-tip')]
        fd=(c-a)/np.linalg.norm(c-a); ax=np.cross(fd,n); ax/=np.linalg.norm(ax)
        m1=about(a,rot(n,-d(spread[k]))@rot(ax,d(fl[k][0]))); m2=m1@about(b,rot(ax,d(fl[k][1]))); m3=m2@about(c,rot(ax,d(fl[k][2])))
        M[f+'-phalanx-proximal']=m1; M[f+'-phalanx-intermediate']=m2; M[f+'-phalanx-distal']=m3; M[f+'-tip']=m3
        P+=[a,ap(m1,b),ap(m2,c),ap(m3,t)]
    T_=np.stack([M[k] for k in H['names']]); Vh=np.c_[H['V'],np.ones(len(H['V']))]
    out=np.einsum('vb,bij,vj->vi',H['W'],T_,Vh)[:,:3]
    return out,np.array(P)
def upright(X,palm=True):
    """fingers up, centred on the wrist, palm (or back) towards the camera at -Y"""
    # model: fingers -Z, palm -X, thumb +Y
    if palm: R=np.array([[0,1,0],[1,0,0],[0,0,-1.]])     # palm -X -> -Y ; thumb +Y -> +X ; fingers -Z -> +Z
    else:    R=np.array([[0,-1,0],[-1,0,0],[0,0,-1.]])   # back towards the camera
    return X@R.T
def reach(H,fl,spread,target,start=(20,10,15,20),w=0.0):
    """thumb angles that bring the thumb tip next to target(P) -> point"""
    lim=[(-20,75),(-30,60),(-5,55),(-5,75)]; best=np.array(start,float)
    def cost(t): P=pose(H,fl,tuple(t),spread)[1]; return np.linalg.norm(P[4]-target(P))+w*np.abs(t-start).sum()
    c=cost(best); step=16.0
    while step>.4:
        moved=False
        for i in range(4):
            for s in (step,-step):
                t=best.copy(); t[i]=np.clip(t[i]+s,*lim[i]); k=cost(t)
                if k<c-1e-7: best,c,moved=t,k,True
        if not moved: step/=2
    return tuple(best),c
POSES={
 'open': dict(fl=[(-6,2,2)]*4,thumb=(-8,0,0,0),spread=(7,1,-6,-13)),
 'relax':dict(fl=[(8,14,8),(10,16,9),(12,18,10),(14,20,12)],thumb=(0,0,0,0),spread=(3,0,-2,-5)),
 'fist': dict(fl=[(78,95,55),(82,98,58),(82,98,58),(80,95,55)],thumb=(38,18,30,40)),
 'point':dict(fl=[(4,4,3),(76,96,58),(80,98,58),(78,95,55)],thumb=(36,16,26,38)),
 'v':    dict(fl=[(0,3,2),(0,3,2),(80,98,58),(78,95,55)],thumb=(44,18,34,40),spread=(8,-8,0,0)),
}

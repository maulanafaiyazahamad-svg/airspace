# Makes the hand of the app: assets/hand3d/hand.bin (fine), hand_s.bin (for weak phones). Needs bpy and numpy.
# hand.npz is the right hand and arm of the MakeHuman body (CC0), taken out by nikal.py: the wrist lies at 0, y runs to the first joint of the
# middle finger, which is 1 away, x to the side of the little finger, z out of the back of the hand. Every corner knows by how much it follows which bone.
import bpy, bmesh, math, json, struct, gzip, os, numpy as np
from mathutils import Vector as V, noise
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../assets/hand3d/'; d=np.load(HERE+'/hand.npz'); P=d['P'].astype(float).copy(); F=d['F']; UV=d['UV']; U=d['U']; W=d['W'].copy(); B=[str(b) for b in d['bones']]; J={str(k):v.astype(float) for k,v in zip(d['jn'],d['jp'])}; pi=math.pi
LONGER=[.03,.10,.11,.11,.10]                                     # thumb to little finger: so much longer than on the body, which has short fingers
# ---------- longer fingers: everything on a bone moves along it
D=np.zeros_like(P); N={}
for f in range(1,6):
    push=np.zeros(3)
    for j in range(1,4):
        a,b=J[f'f{f}{j}'],J[f'f{f}{j+1}']; u=b-a; L=np.linalg.norm(u); u/=L; w=W[:,B.index(f'f{f}{j}')]; s=np.clip((P-a)@u,0,None); D+=w[:,None]*(push+np.outer(s*LONGER[f-1],u)); N[f'f{f}{j}']=a+push; push=push+u*L*LONGER[f-1]
    N[f'f{f}4']=J[f'f{f}4']+push
P+=D; J.update(N)
# ---------- nails: the big faces in these boxes around the end of every finger (left, right, lower and upper edge, seen from the nail's side); a narrow rim runs around them
BOX=[(-.066,.022,-.100,.010),(-.058,.045,-.130,-.002),(-.062,.030,-.130,-.010),(-.052,.047,-.110,.020),(-.040,.032,-.056,.018)]; nail=np.zeros(len(P)); many=[]; UP=[]
for f in range(1,6):
    a,b=d['jp'][list(d['jn']).index(f'f{f}3')],d['jp'][list(d['jn']).index(f'f{f}4')]; u=(b-a)/np.linalg.norm(b-a); up=np.array([0,0,1.]) if f>1 else np.array([-.62,-.10,.78]); up=up-u*(up@u); up/=np.linalg.norm(up); r=np.cross(u,up); at=b-u*.02; Z=d['P'][F]; c=Z.mean(1)-at; n=np.cross(Z[:,2]-Z[:,0],Z[:,3]-Z[:,1])/2; size=np.linalg.norm(n,axis=1); x,y=c@r,c@u; q=BOX[f-1]
    ok=(np.linalg.norm(c,axis=1)<.17)&(x>q[0])&(x<q[1])&(y>q[2])&(y<q[3])&((n@up)/size>.35)&(size>(.0004 if f==5 else .0006)); nail[np.unique(F[ok])]=1; many.append(int(ok.sum())); UP.append(n[ok].sum(0)/np.linalg.norm(n[ok].sum(0)))
print('faces on the nails',many,'they look to',[u.round(2).tolist() for u in UP])
# ---------- finer, by Blender; the weights go along as extra colours
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def finer(P,F,U,extra,levels,limit=0):
    """the mesh after so many subdivisions, its corners where they would lie after endlessly many of them (for none at all: after `limit` more)"""
    me=bpy.data.meshes.new('m'); me.from_pydata(P.tolist(),[],F.tolist()); me.update(); l=me.uv_layers.new(name='u'); l.data.foreach_set('uv',UV[U.ravel()].ravel().astype(np.float32)); o=bpy.data.objects.new('o',me); sc.collection.objects.link(o)
    for i in range(extra.shape[1]):
        g=o.vertex_groups.new(name=str(i))
        for v in np.nonzero(extra[:,i]>.001)[0]: g.add([int(v)],float(extra[v,i]),'REPLACE')
    s=o.modifiers.new('s','SUBSURF'); s.use_limit_surface=levels>0; s.quality=5
    def at(n):
        s.levels=n; dg=bpy.context.evaluated_depsgraph_get(); dg.update(); e=o.evaluated_get(dg); m=e.to_mesh(); q=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',q); return e,m,q.reshape(-1,3).copy()
    e,m,q=at(levels); f=np.empty(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',f); uvs=np.empty(len(m.loops)*2,np.float32); m.uv_layers[0].data.foreach_get('uv',uvs); X=np.zeros((len(q),extra.shape[1]))
    for v in m.vertices:
        for g in v.groups: X[v.index,g.group]=g.weight
    f=f.reshape(-1,4).copy(); uvs=uvs.reshape(-1,4,2).copy(); e.to_mesh_clear()
    if limit and not levels: e,m,big=at(limit); q=big[:len(q)].copy(); e.to_mesh_clear()
    bpy.data.objects.remove(o); return q.astype(float),f,uvs,X
def normals(P,F):
    n=np.zeros_like(P); a=P[F]; c=np.cross(a[:,2]-a[:,0],a[:,3]-a[:,1])
    for k in range(4): np.add.at(n,F[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
# ---------- the sleeve: a cuff folded over and the cloth behind it, in folds
def ringfit(y):
    """middle and half widths of the arm at y"""
    q=[]
    for k in range(4):
        a,b=P[F[:,k]],P[F[:,(k+1)%4]]; i=(a[:,1]-y)*(b[:,1]-y)<0; t=((y-a[i,1])/(b[i,1]-a[i,1]))[:,None]; q.append(a[i]+(b[i]-a[i])*t)
    q=np.concatenate(q); return (q[:,0].max()+q[:,0].min())/2,(q[:,2].max()+q[:,2].min())/2,(q[:,0].max()-q[:,0].min())/2,(q[:,2].max()-q[:,2].min())/2
def sleeve(n,fine):
    prof=[(-.70,-.03),(-.60,.030),(-.545,.055),(-.520,.080),(-.515,.100),(-.530,.122),(-.56,.130),(-.70,.134),(-.85,.138),(-.985,.142),(-1.005,.136),(-1.012,.112),(-1.02,.086)]+[(-1.02-.085*i,.098+.03*math.sin(min(1,i/5)*pi/2)-.004*i) for i in range(1,16)]; pts=[]; q=[]; cloth=[]
    if not fine: prof=[p for i,p in enumerate(prof) if i<13 and i not in (2,4,8) or i>=13 and i%2==0]
    C=[ringfit(max(-2.2,min(-.62,y))) for y,_ in prof]; C=[np.mean(C[max(0,i-2):i+3],0) for i in range(len(C))]
    for i,(y,g) in enumerate(prof):
        cx,cz,rx,rz=C[i]
        for k in range(n):
            a=2*pi*k/n; back=max(0,-1.02-y); near=math.exp(-back*2.6)*min(1,back*9); w=.026*near*math.sin(y*30+2.4*math.sin(a+.7)+1.2*math.sin(2*a))+.020*min(1,back*3)*(math.sin(2*a+y*3.4+1.1*math.sin(y*2.6))+.55*math.sin(3*a-y*5.1+2))+.006*math.sin(2*a+1)
            pts.append((cx+(rx+g+w)*math.cos(a),y+.010*math.sin(2*a+.4)+.012*math.sin(a),cz+(rz+g+w)*math.sin(a))); cloth.append((k/n,(y+.5)/-1.9))
    for i in range(len(prof)-1):
        for k in range(n): q.append((i*n+k,(i+1)*n+k,(i+1)*n+(k+1)%n,i*n+(k+1)%n))
    return np.array(pts),np.array(q),np.array(cloth)
# ---------- one file
from skin import ISLANDS
def atlas(uv):
    o=np.zeros_like(uv)
    for x0,y0,x1,y1,X,Y,k in ISLANDS: i=(uv[...,0]>=x0)&(uv[...,0]<=x1)&(uv[...,1]>=y0)&(uv[...,1]<=y1); o[i]=np.stack([(X+(uv[i][:,0]-x0)*k)/512,(Y+(y1-uv[i][:,1])*k)/384],1)
    return o
def pack(name,levels,limit,n,fine):
    ex=np.c_[W,AO,nail]; Q,f,uv,X=finer(P,F,U,ex,levels,limit); nl=np.clip(X[:,-1],0,1); w=X[:,:-2]; w/=np.maximum(w.sum(1,keepdims=True),1e-9); no=normals(Q,f); S,sf,_=sleeve(n,fine); sn=normals(S,sf); mid=S.reshape(-1,n,3).mean(1)
    if ((S-np.repeat(mid,n,0))*sn).sum(1)[n*8:].mean()<0: sf=sf[:,::-1]; sn=-sn
    A=np.clip(X[:,-2],0,1); As=light(np.r_[Q,S],np.r_[f,sf+len(Q)],S,sn,.40,24)
    # corners that lie on a seam of the picture are doubled
    key={}; v=[]; idx=[]
    for a in range(len(f)):
        if Q[f[a],1].max()<-.85: continue                          # the arm inside the sleeve is never seen
        r=[]
        for k in range(4):
            q=(int(f[a,k]),round(float(uv[a,k,0]),5),round(float(uv[a,k,1]),5)); r.append(key.setdefault(q,len(key))); (len(v)<len(key)) and v.append(q)
        idx+=[r[0],r[1],r[2],r[0],r[2],r[3]]
    vi=np.array([q[0] for q in v]); vu=atlas(np.array([[q[1],q[2]] for q in v])); ns=len(vi); half=max(np.abs(P).max(),np.abs(S).max())*1.001
    pos=np.r_[Q[vi],S]; nor=np.r_[no[vi],sn]; ao=np.r_[A[vi],As]; na=np.r_[nl[vi],np.zeros(len(S))]; uvs=np.r_[vu,_cloth(S,n)]; ww=np.r_[w[vi],np.tile(np.eye(len(B))[B.index('arm')],(len(S),1))]; ii=idx+[int(ns+a) for q in sf for a in (q[0],q[1],q[2],q[0],q[2],q[3])]
    top=np.argsort(-ww,1)[:,:4]; wv=np.take_along_axis(ww,top,1); wv/=wv.sum(1,keepdims=True); wb=np.round(wv*255).astype(int); wb[:,0]+=255-wb.sum(1); top[wv<.002]=0
    o=np.zeros(len(pos),np.dtype([('p','<i2',3),('m','<u2'),('n','<u4'),('uv','<u2',2),('b','u1',4),('w','u1',4)])); o['p']=np.round(pos/half*32767); o['m']=np.round(np.clip(ao,0,1)*255).astype(np.uint16)|(np.round(np.clip(na,0,1)*255).astype(np.uint16)<<8); q=np.round(nor*511).astype(np.int64)&1023; o['n']=q[:,0]|(q[:,1]<<10)|(q[:,2]<<20); o['uv']=np.round(np.clip(uvs,0,1)*65535); o['b']=top; o['w']=wb
    h={'n':len(o),'i':len(ii),'half':float(half),'parts':[[0,len(idx)],[len(idx),len(ii)-len(idx)]],'bones':B,'up':[[round(float(c),3) for c in u] for u in UP],'joints':{k:[round(float(c),4) for c in J[k]] for k in J},'cut':-2.3}; raw=json.dumps(h,separators=(',',':')).encode(); raw+=b' '*(-len(raw)%4); data=struct.pack('<I',len(raw))+raw+o.tobytes()+np.array(ii,'<u2').tobytes(); os.makedirs(OUT,exist_ok=True); open(OUT+name+'.bin','wb').write(gzip.compress(data,9,mtime=0)); print(name,len(o),'corners',len(ii)//3,'triangles',os.path.getsize(OUT+name+'.bin')//1024,'KB','ao',ao.min().round(2))
def _cloth(S,n): r=len(S)//n; return np.array([[k/n,i/(r-1)] for i in range(r) for k in range(n)])
def light(P,F,p,n,far,rays):
    """how much light reaches every corner p past what is close to it"""
    t=BVHTree.FromPolygons([tuple(q) for q in P],[tuple(int(i) for i in f) for f in F]); o=np.ones(len(p)); dirs=[]
    for i in range(rays): z=math.sqrt(1-(i+.5)/rays); a=i*2.39996; q=math.sqrt(1-z*z); dirs.append((q*math.cos(a),q*math.sin(a),z))
    for i in range(len(p)):
        m=V(n[i]).normalized(); a=m.orthogonal().normalized(); b=m.cross(a); s=0; c=V(p[i])+m*.004
        for e in dirs: h=t.ray_cast(c,a*e[0]+b*e[1]+m*e[2],far)[3]; s+=1 if h is None else (h/far)**.7
        o[i]=s/rays
    return o
if __name__=='__main__':
    q,f,_,_=finer(P,F,U,np.zeros((len(P),1)),1); q0,_,_,_=finer(P,F,U,np.zeros((len(P),1)),0,2); AO=light(q,f,q0,normals(q0,F),.20,36); S,sf,_=sleeve(40,True); i=P[:,1]<-.3; AO[i]=light(np.r_[q,S],np.r_[f,sf+len(q)],q0[i],normals(q0,F)[i],.40,36); print('light',AO.min().round(2),AO.mean().round(2))
    pack('hand',1,2,40,True); pack('hand_s',0,2,22,False)

# Models made of parts for the game Jodo. Everything is built from code: boxes, plates, turned things, tubes, with soft edges, in metres, x to the right of the
# driver, y forward, z up. save() works out how much light every corner gets (ao), and writes one file with all parts for js/engine/model.js.
import bpy, bmesh, math, json, struct, gzip, sys, os, random, numpy as np
from mathutils import Vector as V, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
pi=math.pi; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../assets/jodo/'; R=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS=['paint','paint2','plastic','rubber','chrome','steel','glass','lamp','tail','amber','seat','white','black','gold','fire','dark','skin','pearl','gem','silver','gilt','agate','stone','brick','clay','coal','husk','melon','flesh','coco','band','ice','willow']
ID={m:i for i,m in enumerate(MATS)}
for m in MATS: bpy.data.materials.new(m)
PARTS={}; ORDER=[]; now=[None]; POINTS={}
def part(name): now[0]=name; PARTS.setdefault(name,[]); (name in ORDER) or ORDER.append(name)
def point(name,x,y,z): POINTS[name]=[x,y,z]                      # places the game wants to know, like the lamps
def finish(bm,mat,bevel=0,seg=2,warp=None,at=(0,0,0),rot=(0,0,0),flat=False,sub=0,angle=32,mirror=False,scale=None):
    if warp:
        for v in bm.verts: v.co=V(warp(*v.co))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); outs=[]
    for side in ((1,-1) if mirror else (1,)):
        b=bm.copy(); M=Matrix.Translation(V(at)) @ Euler(rot).to_matrix().to_4x4()
        if scale: M=M @ Matrix.Diagonal((*scale,1))
        b.transform(M)
        if side<0: b.transform(Matrix.Diagonal((-1,1,1,1))); bmesh.ops.reverse_faces(b,faces=b.faces)
        me=bpy.data.meshes.new('m'); b.to_mesh(me); b.free()
        for m in MATS: me.materials.append(bpy.data.materials[m])
        for p in me.polygons:
            if mat is not None: p.material_index=ID[mat]
            p.use_smooth=not flat
        o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o)
        if bevel: x=o.modifiers.new('b','BEVEL'); x.width=bevel; x.segments=seg; x.limit_method='ANGLE'; x.angle_limit=math.radians(angle); x.use_clamp_overlap=True; x.profile=.6
        if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
        if not flat: x=o.modifiers.new('w','WEIGHTED_NORMAL'); x.keep_sharp=False; x.weight=80; x.mode='FACE_AREA'
        PARTS[now[0]].append(o); outs.append(o)
    bm.free(); return outs
def box(x,y,z,sx,sy,sz,mat,bevel=.012,n=(1,1,1),**k):
    """middle, full size; n = into how many pieces its sides are divided (for warp)"""
    bm=bmesh.new(); nx,ny,nz=n; idx={}
    def vert(i,j,l):
        q=(i,j,l)
        if q not in idx: idx[q]=bm.verts.new((x+sx*(i/nx-.5),y+sy*(j/ny-.5),z+sz*(l/nz-.5)))
        return idx[q]
    for i in range(nx):
        for j in range(ny):
            for l in (0,nz): bm.faces.new([vert(i,j,l),vert(i+1,j,l),vert(i+1,j+1,l),vert(i,j+1,l)])
    for i in range(nx):
        for l in range(nz):
            for j in (0,ny): bm.faces.new([vert(i,j,l),vert(i+1,j,l),vert(i+1,j,l+1),vert(i,j,l+1)])
    for j in range(ny):
        for l in range(nz):
            for i in (0,nx): bm.faces.new([vert(i,j,l),vert(i,j+1,l),vert(i,j+1,l+1),vert(i,j,l+1)])
    return finish(bm,mat,bevel,**k)
def plate(pts,a,b,mat,bevel=.012,axis='x',**k):
    """a flat outline pushed from a to b along an axis. axis x: pts are (y,z); y: (x,z); z: (x,y)"""
    P={'x':lambda p,t:(t,p[0],p[1]),'y':lambda p,t:(p[0],t,p[1]),'z':lambda p,t:(p[0],p[1],t)}[axis]; bm=bmesh.new(); A=[bm.verts.new(P(p,a)) for p in pts]; B=[bm.verts.new(P(p,b)) for p in pts]; n=len(pts)
    bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new([A[i],B[i],B[(i+1)%n],A[(i+1)%n]])
    return finish(bm,mat,bevel,**k)
def frame(outer,inner,a,b,mat,bevel=.01,axis='x',**k):
    """a flat ring: an outline with a hole, both with the same number of points"""
    P={'x':lambda p,t:(t,p[0],p[1]),'y':lambda p,t:(p[0],t,p[1]),'z':lambda p,t:(p[0],p[1],t)}[axis]; bm=bmesh.new(); r=[[bm.verts.new(P(p,t)) for p in q] for q in (outer,inner) for t in (a,b)]; n=len(outer)
    for i in range(n):
        j=(i+1)%n; bm.faces.new([r[0][i],r[1][i],r[1][j],r[0][j]]); bm.faces.new([r[2][j],r[3][j],r[3][i],r[2][i]]); bm.faces.new([r[0][j],r[2][j],r[2][i],r[0][i]]); bm.faces.new([r[1][i],r[3][i],r[3][j],r[1][j]])
    return finish(bm,mat,bevel,**k)
def turn(prof,mat,n=32,axis='z',at=(0,0,0),bevel=0,arc=2*pi,mats=None,closed=False,rot=None,**k):
    """a turned thing: prof = [(radius, height), ...]; mats = the material of every ring if they differ"""
    bm=bmesh.new(); full=abs(arc-2*pi)<1e-6; m=n if full else n+1; rows=[[bm.verts.new((r*math.cos(arc*i/n),r*math.sin(arc*i/n),h)) for i in range(m)] if r>1e-5 else [bm.verts.new((0,0,h))]*m for r,h in prof]; N=len(prof); last=N if closed else N-1; fm=[]
    for j in range(last):
        a,b=rows[j],rows[(j+1)%N]
        for i in range(n):
            q=[a[i],a[(i+1)%m],b[(i+1)%m],b[i]]; u=[]
            for v in q:
                if v not in u: u.append(v)
            if len(u)>2: f=bm.faces.new(u); f.material_index=ID[mats[j] if mats else mat]
    E={'z':(0,0,0),'x':(0,pi/2,0),'y':(-pi/2,0,0)}[axis]; return finish(bm,None,bevel,at=at,rot=rot or E,**k)
def tube(pts,r,mat,n=10,closed=False,radii=None,cap=True,**k):
    """a pipe along points"""
    P=[V(p) for p in pts]; N=len(P); bm=bmesh.new(); rows=[]; up=None
    for i in range(N):
        d=((P[(i+1)%N]-P[i-1]) if closed else (P[min(N-1,i+1)]-P[max(0,i-1)])).normalized()
        if up is None: up=d.orthogonal().normalized()
        up=(up-d*up.dot(d)).normalized(); s=d.cross(up); q=radii[i] if radii else r; rows.append([bm.verts.new(P[i]+(up*math.cos(2*pi*j/n)+s*math.sin(2*pi*j/n))*q) for j in range(n)])
    for i in range(N if closed else N-1):
        a,b=rows[i],rows[(i+1)%N]
        for j in range(n): bm.faces.new([a[j],a[(j+1)%n],b[(j+1)%n],b[j]])
    if cap and not closed: bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    return finish(bm,mat,0,**k)
def bend(pts,r=.06,n=4):
    """rounds the corners of a line of points"""
    P=[V(p) for p in pts]; o=[P[0]]
    for i in range(1,len(P)-1):
        a,b,c=P[i-1],P[i],P[i+1]; u=(a-b); v=(c-b); q=min(r,u.length*.48,v.length*.48); A=b+u.normalized()*q; C=b+v.normalized()*q
        for t in range(n+1): t/=n; o.append(A*(1-t)**2+b*2*t*(1-t)+C*t*t)
    return o+[P[-1]]
def arc(cx,cy,r,a,b,n=12): return [(cx+r*math.cos(math.radians(a+(b-a)*i/n)),cy+r*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]
def rounded(x0,y0,x1,y1,r,n=5): return arc(x1-r,y1-r,r,0,90,n)+arc(x0+r,y1-r,r,90,180,n)+arc(x0+r,y0+r,r,180,270,n)+arc(x1-r,y0+r,r,270,360,n)
def bolts(pts,r,h,mat='steel',axis='x',n=6):
    for p in pts: turn([(0,h),(r*.7,h),(r,h*.6),(r,0)],mat,n,axis=axis,at=p,flat=True)

PLAIN={}                       # how many corners of a part throw a shadow: thin stickers (o['sticker']) come last and don't
def grab(name,light=1.0):
    """all corners and triangles of a part: place, direction, material"""
    PARTS[name].sort(key=lambda o:bool(o.get('sticker')))
    dg=bpy.context.evaluated_depsgraph_get(); P=[];N=[];M=[];T=[]; base=0
    for o in PARTS[name]:
        e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nn=np.empty(len(me.loops)*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3)
        n=len(me.loop_triangles); li=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('loops',li); vi=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('vertices',vi); mi=np.empty(n,np.int32); me.loop_triangles.foreach_get('material_index',mi)
        P.append(co[vi]); N.append(nn[li]); M.append(np.repeat(mi,3)); e.to_mesh_clear(); PLAIN[name]=PLAIN.get(name,0)*(len(P)>1)+(0 if o.get('sticker') else n*3)
    return np.concatenate(P),np.concatenate(N),np.concatenate(M)
def shadows(P,N,extra=None,rays=40,far=.55,plain=None):
    """how open every corner is to the light, by looking around from it"""
    tri=np.arange(len(P)).reshape(-1,3)[:None if plain is None else plain//3]; vs=[tuple(p) for p in P]; ts=[tuple(t) for t in tri]
    if extra is not None: b=len(vs); vs+= [tuple(p) for p in extra]; ts+=[tuple(t) for t in (np.arange(len(extra)).reshape(-1,3)+b)]
    tree=BVHTree.FromPolygons(vs,ts,epsilon=0); key={}; ao=np.ones(len(P),np.float32); dirs=[]
    for i in range(rays): z=math.sqrt(1-(i+.5)/rays); a=i*2.39996; q=math.sqrt(1-z*z); dirs.append((q*math.cos(a),q*math.sin(a),z))
    for i in range(len(P)):
        k=tuple(np.round(P[i],3))+tuple(np.round(N[i],1))
        if k in key: ao[i]=key[k]; continue
        n=V(N[i]).normalized(); t=n.orthogonal().normalized(); b=n.cross(t); o=V(P[i])+n*.004; s=0
        for d in dirs:
            h=tree.ray_cast(o,t*d[0]+b*d[1]+n*d[2],far)[3]
            s+=1 if h is None else min(1,(h/far))**.8
        ao[i]=key[k]=s/rays
    return ao
def save(name,meta=None,around={},low=.42,grain={},lows={}):
    """around: which other parts darken a part, because it is always seen together with them. low: how much of the corners the light version keeps, lows: {part: how much} for single parts; things marked o['fine'] are left out of it. grain: {part: (how much, how fine)} makes a surface spotted, like stone"""
    os.makedirs(OUT,exist_ok=True); data={p:grab(p) for p in ORDER}; many=dict(PLAIN); info={}; half=max(np.abs(np.concatenate([d[0] for d in data.values()])).max(),.001)
    for fine in (1,0):
        verts=[]; index=[]; parts=[]; at=0
        for p in ORDER:
            if fine: P,N,M=data[p]; plain=many[p]
            else:
                for o in [o for o in PARTS[p] if o.get('fine')]: PARTS[p].remove(o); bpy.data.objects.remove(o)
                for o in PARTS[p]:
                    if len(o.data.polygons)>40 or any(m.type=='BEVEL' for m in o.modifiers):
                        for m in o.modifiers:
                            if m.type=='BEVEL': m.segments=1
                        if not o.get('keep') and len(o.data.polygons)>40: x=o.modifiers.new('d','DECIMATE'); x.ratio=lows.get(p,low); x.use_collapse_triangulate=True
                bpy.context.view_layer.update(); P,N,M=grab(p); plain=PLAIN[p]
            ex=[data[q][0] for q in around.get(p,[])]; A=shadows(P,N,np.concatenate(ex) if ex else None,rays=40 if fine else 24,plain=plain); mid=(P.min(0)+P.max(0))/2
            if p in grain: k,f=grain[p]; A=A*(1-k*np.clip(np.array([.5+.9*noise.fractal(V(q)*f,1.,2.1,4) for q in P]),0,1))
            r=float(np.linalg.norm(P-mid,axis=1).max())
            q=np.concatenate([np.round(P/half*32767),np.round(N*511),(M*256+np.round(np.clip(A,0,1)*255))[:,None]],1).astype(np.int64); u,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.reshape(-1,3); good=(inv[:,0]!=inv[:,1])&(inv[:,1]!=inv[:,2])&(inv[:,0]!=inv[:,2]); inv=inv[good]; m=M.reshape(-1,3)[good][:,0]; clear=m==ID['glass']
            tri=np.concatenate([inv[~clear],inv[clear]]); start=sum(len(i) for i in index); first=sum(len(v) for v in verts); verts.append(u); index.append(tri.reshape(-1)+first); solid=int((~clear).sum()*3)
            parts.append({'name':p,'solid':[start,solid],'glass':[start+solid,int(clear.sum()*3)],'mid':[round(float(v),4) for v in mid],'r':round(r,4)})
        v=np.concatenate(verts); i=np.concatenate(index); n=len(v); assert n<65536,n
        pack=np.zeros(n,dtype=[('p','<i2',3),('m','<i2'),('n','<u4')]); pack['p']=v[:,:3]; pack['m']=v[:,6]; b=v[:,3:6]&1023; pack['n']=(b[:,0]|(b[:,1]<<10)|(b[:,2]<<20)).astype(np.uint32)
        head=json.dumps({'half':round(float(half),5),'n':n,'i':len(i),'parts':parts,'points':POINTS,**(meta or {})},separators=(',',':')).encode(); head+=b' '*((4-len(head)%4)%4); raw=struct.pack('<I',len(head))+head+pack.tobytes()+i.astype('<u2').tobytes(); f=OUT+name+('' if fine else '_s')+'.bin'; open(f,'wb').write(gzip.compress(raw,9,mtime=0))
        print(name,'fine' if fine else 'light',n,'corners',len(i)//3,'triangles',os.path.getsize(f)//1024,'KB',{p['name']:(p['solid'][1]+p['glass'][1])//3 for p in parts})

# Stone, paper, scissors for the game against the robot. python cheez.py
# stone: 0.6 wide. sheetL + sheetR: a page of a school copy in two halves, cut along the middle, flat in x and z (js/engine/model.js bends it). ball: the page wrapped around the stone.
# bladeA + bladeB: scissors, both turn about 0,0,0, tips up (z), A lies in front (-y).
from kit3d import *
from mathutils import noise
def ico(sub):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); return bm
part('stone')
bm=ico(5); r=random.Random(11); cuts=[]
while len(cuts)<17:
    n=V((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()
    if all(n.dot(m)<.80 for m,_ in cuts): cuts.append((n,r.uniform(.70,.90)))
for v in bm.verts:
    p=v.co.normalized(); s=1.
    for n,d in cuts:
        q=p.dot(n)
        if q>1e-3: s=min(s,d/q)
    s*=1+.035*noise.fractal(p*3.1+V((4,1,7)),1.,2.1,4)+.012*noise.noise(p*17); v.co=V((p.x*s*.335,p.y*s*.285,p.z*s*.290))
finish(bm,'seat',0)

LINES=[.255-.078*i for i in range(9)]; Z0,Z1,X1=-.43,.43,.305
def sheet(name,xs,side):
    part(name); rows=sorted(set([Z0,Z1]+[z+d for z in LINES for d in (-.0032,.0032)]+[z-.039 for z in LINES]+[.30,.345,.39])); rows=[z for z in rows if Z0<=z<=Z1]; bm=bmesh.new(); T=.0035
    X=lambda x,z:x+(.0045*math.sin(z*31)+.003*math.sin(z*77) if x==0 else 0); g=[[[bm.verts.new((X(x,z),y,z)) for x in xs] for z in rows] for y in (-T/2,T/2)]
    for k in (0,1):
        for j in range(len(rows)-1):
            for i in range(len(xs)-1):
                z=(rows[j]+rows[j+1])/2; x=(xs[i]+xs[i+1])/2; m='paint' if any(abs(z-l)<.0032 for l in LINES) else 'tail' if -.2045<x<-.1975 else 'white'; f=bm.faces.new([g[k][j][i],g[k][j][i+1],g[k][j+1][i+1],g[k][j+1][i]]); f.material_index=ID[m]
    def rim(a,b):
        for i in range(len(a)-1): f=bm.faces.new([a[i],b[i],b[i+1],a[i+1]]); f.material_index=ID['white']
    rim(g[0][0],g[1][0]); rim(g[0][-1],g[1][-1]); rim([r[0] for r in g[0]],[r[0] for r in g[1]]); rim([r[-1] for r in g[0]],[r[-1] for r in g[1]]); [o.__setitem__('keep',1) for o in finish(bm,None,0,flat=True)]
sheet('sheet',[-X1,-.255,-.2045,-.1975,-.15,-.10,-.05,.05,.10,.15,.20,.25,X1],0); sheet('sheetL',[-X1,-.255,-.2045,-.1975,-.15,-.10,-.05,0],-1); sheet('sheetR',[0,.05,.10,.15,.20,.25,X1],1)

# crumpled paper: a skin of flat, crooked triangles between points that lie nearer and further out, with pieces of the blue lines on them
part('ball')
r=random.Random(4); pts=[]
while len(pts)<150:
    n=V((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()
    if all((n-m).length>.17 for m in pts): pts.append(n)
bm=bmesh.new(); [bm.verts.new(p) for p in pts]; bmesh.ops.convex_hull(bm,input=bm.verts); far={v:r.choice((.86,.93,.99,1.05,1.09))+r.uniform(-.03,.03) for v in bm.verts}; tris=[[v.co*far[v] for v in f.verts] for f in bm.faces]; bm.free(); bm=bmesh.new()
def strip(poly,d,a,b):
    """the piece of a flat polygon that lies between a and b along d"""
    for s_,l in ((1,a),(-1,-b)):
        o=[]
        for p,q in zip(poly,poly[1:]+poly[:1]):
            x,y=p.dot(d)*s_-l,q.dot(d)*s_-l
            if x>=0: o.append(p)
            if x*y<0: o.append(p+(q-p)*(x/(x-y)))
        poly=o
        if len(poly)<3: return None
    return poly
for t in tris:
    t=[V((p.x*.352,p.y*.315,p.z*.318)) for p in t]; n=(t[1]-t[0]).cross(t[2]-t[0]); c=(t[0]+t[1]+t[2])/3
    if n.dot(c)<0: t=t[::-1]
    d=(V((.25,.1,1))+V((noise.noise(c*2.2),noise.noise(c*2.2+V((5,0,0))),noise.noise(c*2.2+V((0,5,0)))))*1.1).normalized(); lo=min(p.dot(d) for p in t); hi=max(p.dot(d) for p in t); k=math.floor(lo/.078)-1
    while k*.078<hi+.08:
        for a,b,m in ((k*.078+.0033,(k+1)*.078-.0033,'white'),((k+1)*.078-.0033,(k+1)*.078+.0033,'paint')):
            q=strip(t,d,a,b)
            if q and len(q)>2: f=bm.faces.new([bm.verts.new(p) for p in q]); f.material_index=ID[m]
        k+=1
me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); [me.materials.append(bpy.data.materials[m]) for m in MATS]; o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); o['keep']=1; PARTS['ball'].append(o)

def blade(name,s,y0,y1):
    """s = which side the blade lies on; its handle is on the other one"""
    part(name); P=lambda q:[(s*x,z) for x,z in q]
    plate(P([(-.016,.02),(-.011,.14),(-.004,.42),(.003,.640),(.013,.612),(.040,.42),(.060,.20),(.066,.05),(.052,-.045),(-.030,-.185),(-.066,-.262),(-.118,-.236),(-.088,-.150),(-.046,-.055)]),y0,y1,'steel',.0045,axis='y',seg=2)
    m=(y0+y1)/2; out=-1 if y0<0 else 1; plate(P([(-.0135,.05),(-.0055,.40),(.0035,.622),(.0105,.606),(.0140,.40),(.0080,.05)]),*sorted((m+out*.0085,m+out*.0120)),'chrome',.0012,axis='y')
    ring=[V((s*(-.142+.088*math.cos(a)-.018*math.sin(a)),m*.35,-.385+.128*math.sin(a)+.010*math.cos(a))) for a in [2*pi*i/40 for i in range(40)]]; tube(ring,.0275,'paint',14,closed=True); tube([p+(V((s*-.142,m*.35,-.385))-p)*.17 for p in ring],.0165,'dark',10,closed=True)
    tube(bend([(s*-.052,m,-.178),(s*-.094,m*.8,-.236),(s*-.118,m*.5,-.290)],.05),.030,'paint',14,radii=None); tube([(s*-.030,m,-.140),(s*-.060,m,-.190)],.026,'paint',14)
blade('bladeA',1,-.019,-.001); turn([(0,.013),(.012,.013),(.0125,.009),(.026,.009),(.032,.004),(.033,0)],'chrome',26,at=(0,-.019,0),rot=(pi/2,0,0)); box(0,-.0325,0,.022,.002,.0045,'black',0)
blade('bladeB',-1,.001,.019); turn([(0,.010),(.024,.009),(.030,.004),(.031,0)],'chrome',26,at=(0,.019,0),rot=(-pi/2,0,0))
save('cheez',{},low=.30,grain={'stone':(.46,12.)})

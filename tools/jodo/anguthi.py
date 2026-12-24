# The rings for js/games/anguthi.js. python anguthi.py [set] writes assets/jodo/angu_<set>.bin and the light version, without a name all of them.
# A ring sits on a finger of radius 1 that lies along y (its tip forward), the back of the finger is up (z). Every ring has a part of its own, what moves by itself is a part more.
# The part f_<ring> is the piece of finger under it: nobody sees it, but it hides the far side of the ring and carries the shadow the ring throws on the skin.
# Big stones are drawn by following the light through them (gems in js/engine/model.js), so the file also says where their flat sides are.
import sys, itertools
from kit3d import *
import kit3d as K
rad=math.radians; GEMS={}; SETS={}
def on(a,y,r): a=rad(a); return (r*math.sin(a),y,r*math.cos(a))          # a place on the ring: a = degrees from the top towards +x
def val(f,a): return f(a) if callable(f) else f
def soft(a,b,x): x=max(0,min(1,(x-a)/(b-a))); return x*x*(3-2*x)
COURT=[(-1,0),(-1,.32),(-.84,.68),(-.5,.93),(0,1),(.5,.93),(.84,.68),(1,.32),(1,0)]; KNIFE=[(-1,0),(-1,.25),(-.5,.66),(0,1),(.5,.66),(1,.25),(1,0)]; FLAT=[(-1,0),(-1,.80),(-.90,1),(.90,1),(1,.80),(1,0)]; CHANNEL=[(-1,0),(-1,.88),(-.92,1),(-.72,1),(-.66,.70),(.66,.70),(.72,1),(.92,1),(1,.88),(1,0)]
def band(w,t,mat,prof=COURT,n=64,r=1.0,a0=0,a1=360,y=0,mats=None):
    """a hoop around the finger: w = half its breadth, t = how thick, both may depend on the angle"""
    bm=bmesh.new(); full=abs(a1-a0-360)<1e-6; rows=[]
    for i in range(n if full else n+1):
        a=a0+(a1-a0)*i/n; q=(a+180)%360-180; rows.append([bm.verts.new(on(a,val(y,q)+u*val(w,q),r+v*val(t,q))) for u,v in prof])
    for i in range(n):
        A,B=rows[i],rows[(i+1)%len(rows)]
        for j in range(len(prof)): f=bm.faces.new([A[j],A[(j+1)%len(prof)],B[(j+1)%len(prof)],B[j]]); f.material_index=ID[mats[j] if mats else mat]
    if not full: bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
    return finish(bm,None,0,angle=40)
def turned(a,y=0,spin=0):
    """rotation that puts something standing up (z) out of the finger at the angle a"""
    return (Matrix.Rotation(rad(a),3,'Y') @ Matrix.Rotation(spin,3,'Z')).to_euler()
def stone(p,r,mat='gem',rot=(0,0,0),n=8,h=.55,flat=True,tab=.58):
    """a small cut stone, seen from above"""
    return turn([(r*.86,-h*r*.35),(r,0),(r*tab,h*r*.75),(0,h*r*.78)],mat,n,at=p,rot=rot,flat=flat)
def ball(p,r,mat='gilt',n=10,squash=1,rot=(0,0,0),m=5):
    return turn([(r*math.cos(-pi/2+pi*i/m) if 0<i<m else 0,squash*r*math.sin(-pi/2+pi*i/m)) for i in range(m+1)],mat,n,at=p,rot=rot)
def dome(p,r,h,mat,n=20,rot=(0,0,0),m=5,scale=None): return turn([(r,0)]+[(r*math.cos(pi/2*i/m),h*math.sin(pi/2*i/m)) for i in range(1,m)]+[(0,h)],mat,n,at=p,rot=rot,scale=scale)
def ring3(pts,r,mat='gilt',n=6): return tube(pts,r,mat,n,closed=True)
def ell(a,b,z,n=28,x=0,y=0): return [(x+a*math.cos(2*pi*i/n),y+b*math.sin(2*pi*i/n),z) for i in range(n)]
def smooth(pts,k=6,closed=True):
    """a smooth line through points (Catmull-Rom)"""
    P=[np.array(p,float) for p in pts]; n=len(P); o=[]
    for i in range(n if closed else n-1):
        a,b,c,d=(P[(i-1)%n],P[i],P[(i+1)%n],P[(i+2)%n]) if closed else (P[max(0,i-1)],P[i],P[i+1],P[min(n-1,i+2)])
        for j in range(k): t=j/k; o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    if not closed: o.append(tuple(P[-1]))
    return o
def finger(name,l=4,r=.985,n=40):
    """the skin under a ring: fine rows where the ring is, because the shadow is kept in the corners"""
    part('f_'+name); ys=[-l,-2.3,-1.75,-1.35,-1.05]+[-.8+1.6*i/18 for i in range(19)]+[1.05,1.35,1.75,2.3,l]; bm=bmesh.new(); rows=[[bm.verts.new(on(360*i/n,y,r)) for i in range(n)] for y in ys]
    for a,b in zip(rows,rows[1:]):
        for i in range(n): bm.faces.new([a[i],a[(i+1)%n],b[(i+1)%n],b[i]])
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); finish(bm,'skin',0)[0]['keep']=1

# ---------- cut stones: a list of planes (direction, distance), inside is where all of them say "below" ----------
def plane(az,tilt,p): az=rad(az); t=rad(tilt); n=(math.sin(t)*math.cos(az),math.sin(t)*math.sin(az),math.cos(t)); return (*n,sum(a*b for a,b in zip(n,p)))
def brilliant(sup=None,table=.57,crown=34.5,pav=41.0,g=.05):
    """57 sides like a real diamond. sup(azimuth) = how far the outline reaches in that direction (1 = round)"""
    sup=sup or (lambda a:1.0); out=[]; h=g+(1-table)*math.tan(rad(crown)); at=lambda a,r,z:(r*math.cos(rad(a)),r*math.sin(rad(a)),z); up=lambda s,c:math.degrees(math.atan(math.tan(rad(c))/s)); c8=math.cos(rad(22.5)); c16=math.cos(rad(11.25))
    out.append((0,0,1,h))
    for i in range(8): a=45*i; s=sup(a); out.append(plane(a,up(s,crown),at(a,s,g))); out.append(plane(a,180-up(s,pav),at(a,s,0)))
    for i in range(8): a=45*i+22.5; s=sup(a); out.append(plane(a,up(s,21.5),at(a,s*table*c8,h)))
    for i in range(16): a=22.5*i+11.25; s=sup(a); out.append(plane(a,up(s,crown+7.6),at(a,s*c16,g))); out.append(plane(a,180-up(s,pav+1.35),at(a,s*c16,0)))
    return out,[plane(22.5*i,90,at(22.5*i,sup(22.5*i)*1.0,0)) for i in range(16)]
def stepcut(a=1.0,b=1.34,corner=.40,g=.06):
    """an emerald cut: long steps like a staircase"""
    q=math.sqrt(.5); D=[(0,a),(90,b),(180,a),(270,b)]+[(45+90*i,(a+b-corner)*q) for i in range(4)]; out=[]; up=[(.11,45),(.13,35),(.13,25)]; down=[(.30,50),(.32,42),(2,33)]; ztop=g+sum(r*math.tan(rad(t)) for r,t in up); out.append((0,0,1,ztop))
    for az,d in D:
        x,z=d,g
        for r,t in up: out.append(plane(az,t,(x*math.cos(rad(az)),x*math.sin(rad(az)),z))); x-=r; z+=r*math.tan(rad(t))
        x,z=d,0
        for r,t in down: out.append(plane(az,180-t,(x*math.cos(rad(az)),x*math.sin(rad(az)),z))); x-=r; z-=r*math.tan(rad(t))
    return out,[plane(az,90,(d*math.cos(rad(az)),d*math.sin(rad(az)),0)) for az,d in D]
def corners(P):
    P=np.array(P); n=P[:,:3]; d=P[:,3]; T=np.array(list(itertools.combinations(range(len(P)),3))); A=n[T]; det=np.linalg.det(A); ok=np.abs(det)>1e-5; T=T[ok]; X=np.linalg.solve(A[ok],d[T][...,None])[...,0]; X=X[(X @ n.T <= d+1e-6).all(1)]; return np.unique(np.round(X,5),axis=0)
def gem(name,cut,s,at,color,rot=(0,0,0),scale=(1,1,1),ior=2.42):
    """a big stone. color = how much red, green, blue it swallows on its way"""
    planes,rim=cut; S=np.array(scale,float); f=lambda L:[tuple(np.append(np.array(p[:3])/S,p[3])/np.linalg.norm(np.array(p[:3])/S)) for p in L]; planes=f(planes); rim=f(rim); X=corners(planes+rim); part(name); bm=bmesh.new(); V_=[bm.verts.new(x) for x in X]; M=Euler(rot).to_matrix()
    for p in planes+rim:
        q=np.array(p[:3]); on_=[i for i,x in enumerate(X) if abs(x @ q-p[3])<2e-5]
        if len(on_)<3: continue
        c=X[on_].mean(0); u=np.cross(q,[1,0,0] if abs(q[0])<.8 else [0,1,0]); u/=np.linalg.norm(u); v=np.cross(q,u); on_.sort(key=lambda i:math.atan2((X[i]-c) @ v,(X[i]-c) @ u))
        try: bm.faces.new([V_[i] for i in on_])
        except ValueError: pass
    o=finish(bm,'white',0,at=at,rot=rot,scale=(s,s,s),flat=True)[0]; o['keep']=1
    R_=[round(M[j][i],5) for i in range(3) for j in range(3)]; GEMS[name]={'c':[round(v,4) for v in at],'s':s,'R':R_,'n':ior,'k':color,'planes':[[round(float(v),5) for v in p] for p in planes]}
CLEAR=[.02,.015,.0]; GREEN=[2.6,.22,1.35]; RED=[.10,3.1,2.2]; BLUE=[2.5,1.35,.10]; PINK=[.05,.95,.38]

# ---------- pieces that several rings have ----------
def claws(xy,z0,z1,r0,k=.034,mat='silver',c=(0,0)):
    """prongs from the middle to the edge of a stone, with a little hook"""
    for x,y in xy:
        l=math.hypot(x,y) or 1; u,v=x/l,y/l; P=[(c[0]+u*r0,c[1]+v*r0,z0),(c[0]+x*.80,c[1]+y*.80,z0+(z1-z0)*.52),(c[0]+x*1.045,c[1]+y*1.045,z1-.02),(c[0]+x*1.03,c[1]+y*1.03,z1+.055),(c[0]+x*.90,c[1]+y*.90,z1+.095)]
        tube(smooth(P,4,False),k,mat,7,radii=None); ball((P[-1][0],P[-1][1],P[-1][2]),k*1.12,mat,7,m=4)
def halo(pts,r,z,mat='gem',n=8):
    for x,y in pts: stone((x,y,z),r,mat,n=n)
def shank(w0,w1,t,mat,prof=COURT,a=38): return band(lambda q:w1+(w0-w1)*(1-soft(0,150,abs(q))),t,mat,prof)
def pave(a0,a1,n,r,at,mat='gem',both=True,y=0):
    for i in range(n):
        a=a0+(a1-a0)*i/max(1,n-1)
        for s in ((1,-1) if both else (1,)): stone(on(a*s,y,at),r,mat,turned(a*s),n=8)
def leaf(p,l,w,h,mat,rot,vein='gilt',k=8):
    """a leaf or petal, pointed at both ends, bulging"""
    bm=bmesh.new(); rows=[]
    for i in range(k+1):
        t=i/k; b=w*math.sin(pi*t)**.75*(1.15-.3*t); rows.append([bm.verts.new((b*u,l*t,h*math.sin(pi*t)*(1-u*u*.9)+.012)) for u in (-1,-.55,0,.55,1)])
    for A,B in zip(rows,rows[1:]):
        for j in range(4): bm.faces.new([A[j],A[j+1],B[j+1],B[j]])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); lo=bmesh.ops.extrude_face_region(bm,geom=list(bm.faces)); [setattr(v,'co',V((v.co.x,v.co.y,-.02))) for v in lo['geom'] if isinstance(v,bmesh.types.BMVert)]
    return finish(bm,mat,0,at=p,rot=rot,angle=60)

# ---------- the rings ----------
def solitaire():
    finger('sol'); part('sol'); shank(.125,.085,.10,'silver',KNIFE); pave(33,80,8,.062,1.085); r=.74; z=1.60
    for q,zz,k in ((.30,1.17,.030),(.55,1.36,.027)): ring3(ell(q,q,zz,24),k,'silver')
    claws([(r*math.cos(rad(a)),r*math.sin(rad(a))) for a in (0,60,120,180,240,300)],1.06,z,.15,.040); ball((0,0,1.07),.15,'silver',12,.7)
    gem('sol_g',brilliant(),r,(0,0,z),CLEAR)
def eternity(name='ete',n=22,mat='silver',st='gem'):
    finger(name); part(name); band(.125,.075,mat,CHANNEL,56)
    for i in range(n): a=360*i/n; stone(on(a,0,1.062),.118,st,turned(a),n=8,h=.62)
def emerald():
    finger('pan'); part('pan'); a,b,s=1.0,1.34,.50; z=1.40
    for k in (1,-1): tube([on(q,k*(.045+.20*(1-soft(18,74,abs(q)))),1.045+.10*(1-soft(10,52,abs(q)))) for q in range(-178,182,6)],.062,'gilt',8,closed=True)
    pave(40,86,8,.050,1.10,y=lambda q:0) if 0 else None
    P=[(a*s,(b-.40)*s),((a-.40)*s,b*s)]; O=[(P[0][0],P[0][1]),(P[1][0],P[1][1]),(-P[1][0],P[1][1]),(-P[0][0],P[0][1]),(-P[0][0],-P[0][1]),(-P[1][0],-P[1][1]),(P[1][0],-P[1][1]),(P[0][0],-P[0][1])]; f=lambda k:[(x+math.copysign(k,x)*(1 if abs(x)>P[1][0]+.01 else .7),y+math.copysign(k,y)*(1 if abs(y)>P[0][1]+.01 else .7)) for x,y in O]
    frame(f(.19),f(.012),z-.09,z-.015,'gilt',.012,axis='z'); frame(f(.10),f(-.10),z-.32,z-.25,'gilt',.01,axis='z')
    ring=f(.105); L=[math.dist(ring[i],ring[(i+1)%8]) for i in range(8)]; tot=sum(L); n=26
    for i in range(n):
        d=tot*i/n; j=0
        while d>L[j]: d-=L[j]; j+=1
        p,q=ring[j],ring[(j+1)%8]; t=d/L[j]; stone((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,z-.005),.078,'gem')
    for x,y in ((1,1),(1,-1),(-1,1),(-1,-1)):
        for u,v in ((1,.60),(.62,1)): claws([(x*u*a*s*.98,y*v*b*s*.95)],1.05,z+.02,.10,.026,'gilt')
    gem('pan_g',stepcut(),s,(0,0,z),GREEN,ior=1.95)
def oval(name='man',color=RED,metal='gilt',sx=.47,sy=.62,n=20,ior=2.0):
    finger(name); part(name); shank(.13,.09,.10,metal); pave(34,80,7,.056,1.09); z=1.40; k=sy/sx
    frame([(x,y) for x,y,_ in ell(sx+.19,sy+.19,0,36)],[(x,y) for x,y,_ in ell(sx+.012,sy+.012,0,36)],z-.09,z-.015,metal,.012,axis='z'); ring3(ell(sx*.72,sy*.72,z-.26,28),.028,metal)
    for i in range(n): t=2*pi*i/n; stone(((sx+.10)*math.cos(t),(sy+.10)*math.sin(t),z-.005),.082,'gem')
    claws([(sx*math.cos(rad(a)),sy*math.sin(rad(a))) for a in (38,142,218,322)],1.05,z+.01,.12,.030,metal)
    gem(name+'_g',brilliant(),sx,(0,0,z),color,scale=(1,k,1),ior=ior)
def pear(name='nee'):
    finger(name); part(name); shank(.115,.085,.10,'silver',KNIFE); pave(30,78,8,.058,1.085); s=.50; tip=1.62; z=1.42; sup=lambda a:max(1,tip*math.sin(rad(a))); y0=-.14
    out=[(math.cos(rad(a)),math.sin(rad(a))) for a in range(int(math.degrees(math.pi-math.asin(1/tip)*1)),360+int(math.degrees(math.asin(1/tip)))+1,12)]+[(0,tip)]; q=lambda k:[((x*s)*(1+k),(y*s)*(1+k)+y0) for x,y in smooth([(*p,0) for p in out],1) and [(p[0],p[1]) for p in out]]
    frame(q(.36),q(.03),z-.09,z-.015,'silver',.010,axis='z'); L=[(*p,0) for p in q(.19)]; D=[0]
    for a,b in zip(L,L[1:]+L[:1]): D.append(D[-1]+math.dist(a,b))
    n=19
    for i in range(n):
        d=D[-1]*i/n; j=max(k for k in range(len(L)) if D[k]<=d); a,b=L[j],L[(j+1)%len(L)]; t=(d-D[j])/max(1e-6,D[j+1]-D[j]); stone((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z-.005),.080,'gem')
    claws([(s*math.cos(rad(a)),s*math.sin(rad(a))) for a in (200,340,25,155)],1.05,z+.01,.10,.028,'silver',(0,y0)); claws([(0,tip*s)],1.05,z+.01,.10,.030,'silver',(0,y0))
    gem(name+'_g',brilliant(sup),s,(0,y0,z),BLUE,ior=2.0)
def flower():
    """the big one for a wedding: uncut stones in gold leaf, red and green enamel, pearls"""
    finger('phool'); part('phool'); shank(.34,.20,.09,'gilt',FLAT)
    for y in (-1,1): tube([on(q,y*(.20+.14*(1-soft(0,150,abs((q+180)%360-180)))),1.075) for q in range(0,360,6)],.030,'gilt',6,closed=True)
    H=lambda r:1.46-.21*r*r; tilt=lambda r:math.atan(.42*r)
    turn([(1.10,H(1.10)-.10),(1.12,H(1.10)-.03),(1.02,H(1.02)-.01),(.7,H(.7)-.02),(.35,H(.35)-.02),(0,H(0)-.02)],'gilt',40); turn([(.62,1.02),(1.0,H(1.0)-.14),(1.10,H(1.10)-.10)],'gilt',32)
    turn([(1,0),(.93,.40),(.66,.78),(.30,.96),(0,1)],'gem',10,at=(0,0,H(0)-.01),scale=(.235,.235,.14),flat=True); ring3(ell(.255,.255,H(.25)+.035,24),.034)
    for i in range(16): a=2*pi*i/16; ball((.325*math.cos(a),.325*math.sin(a),H(.32)+.025),.030,n=7,m=4)
    for i in range(8):                                                     # petals: uncut stones
        a=45*i; c=.545; p=(c*math.cos(rad(a)),c*math.sin(rad(a)),H(c)); M=(Matrix.Rotation(rad(a),3,'Z') @ Matrix.Rotation(tilt(c),3,'Y')).to_euler(); o=turn([(1,0),(.90,.45),(.42,.72),(0,.74)],'gem',9,at=p,rot=M,scale=(.170,.140,.12),flat=True); X=Matrix(M.to_matrix()); ring3([tuple(V(p)+X @ V((.185*math.cos(t),.152*math.sin(t),.026))) for t in [2*pi*j/18 for j in range(18)]],.026)
    for i in range(16):                                                    # drops of enamel, red and green in turn
        a=22.5*i+11.25; c=.845; p=(c*math.cos(rad(a)),c*math.sin(rad(a)),H(c)); M=(Matrix.Rotation(rad(a),3,'Z') @ Matrix.Rotation(tilt(c),3,'Y')).to_euler(); dome(p,1,1,'paint' if i%2 else 'paint2',12,rot=M,m=4,scale=(.115,.098,.085)); X=Matrix(M.to_matrix()); ring3([tuple(V(p)+X @ V((.125*math.cos(t),.108*math.sin(t),.016))) for t in [2*pi*j/12 for j in range(12)]],.018,n=5)
    for i in range(26): a=2*pi*i/26; ball((1.075*math.cos(a),1.075*math.sin(a),H(1.07)+.012),.092,'pearl',10,m=6)
def kundan(name='kun'):
    finger(name); part(name); w=.30; band(lambda q:.16+.14*(1-soft(60,170,abs(q))),.085,'gilt',FLAT,64)
    for y in (-1,1):
        for i in range(-13,14): a=i*7.2; q=.16+.14*(1-soft(60,170,abs(a))); ball(on(a,y*(q-.035),1.095),.042,'gilt',7,m=4)
    for i in range(-3,4):
        a=i*27; mat=('gem','paint','paint2')[0 if i==0 else 1 if i%2 else 2]; k=.165 if i==0 else .145; E=turned(a,0,pi/4); turn([(1,0),(.92,.42),(.50,.70),(0,.72)],mat,4 if i else 8,at=on(a,0,1.082),rot=E,scale=(k*1.1,k*1.1,.14),flat=True); X=E.to_matrix(); m=4 if i else 16
        ring3([tuple(V(on(a,0,1.10))+X @ V((k*1.18*math.cos(t),k*1.18*math.sin(t),0))) for t in [2*pi*j/m for j in range(m)]],.024,n=6)
def pearl(name='moti'):
    finger(name); part(name); shank(.075,.070,.085,'gilt')
    for s in (1,-1):
        for q,y in ((23,.10),(23,-.10),(37,0)): leaf(on(q*s,y,1.05),.30,.085,.05,'gilt',(Matrix.Rotation(rad(q*s),3,'Y') @ Matrix.Rotation(-s*pi/2+s*y*3.2,3,'Z')).to_euler())
    ring3(ell(.20,.20,1.16,18),.030); ball((0,0,1.42),.36,'pearl',28,m=14)
def looking():
    """for the thumb: a little mirror with pearls around it, as brides wear"""
    finger('aarsi'); part('aarsi'); shank(.26,.17,.08,'gilt',FLAT); z=1.30; turn([(.80,z-.13),(.84,z-.03),(.80,z),(.72,z+.03),(.70,z+.005)],'gilt',40); turn([(.70,z+.006),(0,z+.012)],'chrome',40); turn([(.45,1.02),(.80,z-.13)],'gilt',32)
    for i in range(26): a=2*pi*i/26; ball((.80*math.cos(a),.80*math.sin(a),z+.045),.082,'pearl',10,m=6)
def daisy(name='gul',petal='white',mid='gilt'):
    finger(name); part(name); shank(.075,.070,.085,'gilt')
    for s in (1,-1): leaf(on(20*s,0,1.05),.42,.12,.05,'paint2',(Matrix.Rotation(rad(26*s),3,'Y') @ Matrix.Rotation(-s*pi/2,3,'Z')).to_euler())
    for k,(n,l,w,z,t) in enumerate(((11,.56,.115,1.20,.10),(11,.44,.10,1.25,.34))):
        for i in range(n): a=2*pi*(i+.5*k)/n; leaf((.10*math.cos(a),.10*math.sin(a),z),l,w,.05,petal,(Matrix.Rotation(a-pi/2,3,'Z') @ Matrix.Rotation(t,3,'X')).to_euler())
    dome((0,0,1.27),.19,.13,mid,18)
    for i in range(22): q=math.sqrt((i+.5)/22)*.165; a=i*2.39996; ball((q*math.cos(a),q*math.sin(a),1.27+.13*math.sqrt(1-(q/.19)**2)),.026,mid,6,m=4)
def vine(name='bel'):
    finger(name); part(name)
    tube([on(q,.13*math.sin(rad(q*4)),1.045) for q in range(0,360,5)],.045,'gilt',7,closed=True)
    for i in range(12):
        q=30*i+15; s=1 if i%2 else -1; leaf(on(q,.10*s,1.06),.27,.085,.045,'paint2' if i%3 else 'gilt',(Matrix.Rotation(rad(q),3,'Y') @ Matrix.Rotation(-.9*s if s>0 else pi+.9,3,'Z')).to_euler()); ball(on(q+15,-.02*s,1.10),.045,'pearl' if i%2 else 'gilt',8,m=5)
def rope(name='dori',mat='gilt'):
    finger(name); part(name)
    for k in range(3): tube([on(q,.062*math.sin(rad(q*14+k*120)),1.075+.045*math.cos(rad(q*14+k*120))) for q in np.arange(0,360,2.8)],.050,mat,6,closed=True)
def butterfly():
    finger('titli'); part('titli'); shank(.085,.075,.09,'gilt')
    for s in (1,-1): leaf(on(24*s,0,1.05),.36,.10,.05,'gilt',(Matrix.Rotation(rad(30*s),3,'Y') @ Matrix.Rotation(-s*pi/2,3,'Z')).to_euler())
    ball((0,0,1.16),.10,'gilt',10)
    part('tan')                                                            # its body, the middle of the wings at 0,0,0
    P=[(0,-.62,-.03),(0,-.45,.0),(0,-.2,.02),(0,.0,.03),(0,.16,.03),(0,.27,.02)]; tube(P,.05,'black',12,radii=[.025,.062,.070,.055,.085,.05])
    for y,r in ((-.50,.062),(-.38,.069),(-.26,.073),(-.14,.068)): ring3([(r*math.cos(t),y,.008+r*math.sin(t)) for t in [2*pi*i/12 for i in range(12)]],.012)
    ball((0,.33,.03),.072,'black',12); [ball((s*.055,.355,.052),.026,'tail',8) for s in (1,-1)]
    for s in (1,-1): tube(smooth([(s*.02,.38,.06),(s*.10,.56,.14),(s*.22,.72,.19),(s*.30,.80,.20)],4,False),.011,'gilt',5); ball((s*.30,.80,.20),.028,'gilt',7)
    # a wing: gold leaf with windows of enamel. Both halves of a side in one part, it turns around the body
    FORE=[(.03,.06),(.22,.44),(.52,.82),(.86,1.06),(1.10,1.10),(1.17,.97),(1.09,.72),(.98,.46),(.76,.22),(.42,.07),(.10,.0)]; HIND=[(.04,.02),(.36,.03),(.66,.06),(.86,-.06),(.92,-.28),(.84,-.50),(.70,-.66),(.62,-.92),(.52,-.94),(.50,-.70),(.34,-.60),(.14,-.36),(.05,-.12)]
    def wing(side):
        part('pankhR' if side>0 else 'pankhL')
        for W,b,rays,h in ((FORE,(.05,.03),6,.0),(HIND,(.05,-.02),6,-.026)):
            L=[(side*p[0],p[1]) for p in smooth([(*q,0) for q in W],5)]; plate(L,h-.010,h+.010,'gilt',0,axis='z'); L2=[(p[0],p[1]) for p in smooth([(*q,0) for q in W],10)]; th=[(math.atan2(y-b[1],x-b[0]),math.hypot(x-b[0],y-b[1])) for x,y in L2]
            def far(a): return max((r for t,r in th if abs((t-a+pi)%(2*pi)-pi)<.05),default=.05)
            lo,hi=(rad(8),rad(74)) if h==0 else (rad(-74),rad(4)); st=(hi-lo)/rays
            for i in range(rays):
                a0,a1=lo+st*i,lo+st*(i+1); gap=.018
                for f0,f1,mat in ((.16,.46,'paint2'),(.50,.79,'paint'),(.83,.955,'black')):
                    ang=[a0+(a1-a0)*j/5 for j in range(6)]; cut=lambda a,r:min(.45*st,gap/max(.05,r)); A=[]; B=[]
                    for j,a in enumerate(ang):
                        r=far(a); R0,R1=r*f0+.008,r*f1; c0,c1=cut(a,R0),cut(a,R1); A.append((R0,min(a1-c0,max(a0+c0,a)))); B.append((R1,min(a1-c1,max(a0+c1,a))))
                    q=[(side*(b[0]+r*math.cos(a)),b[1]+r*math.sin(a)) for r,a in A+B[::-1]]; plate(q,h-.021,h+.021,mat,.006,axis='z')
                a=(a0+a1)/2; r=far(a)*.893; [ball((side*(b[0]+r*math.cos(a)),b[1]+r*math.sin(a),h+z),.026,'white',7,.6,m=4) for z in (.021,-.021)]
    wing(1); wing(-1)
def snake():
    """gold scales that lie over each other, stones along its back. One end of the body is the tail, the head is a part of its own"""
    finger('saanp'); part('saanp'); turns=2.0; pitch=.62; rb=.170; step=.150; long=2*pi*turns*1.15; n=int(long/step); r0=1.0+rb*.84; P=[]; Rr=[]; up=[]
    def at(t):
        a=360*turns*(t-1)+20; y=pitch*turns*(t-.52); g=soft(.92,1,t); return V(on(a,y+.17*g*g,r0+.24*g*g)),rb*(.12+.88*soft(0,.36,t))*(1-.26*soft(.88,.97,t))
    m=14; bm=bmesh.new(); rows=[]
    for i in range(n):
        for u,k in ((0,.80),(.12,.98),(.62,1.0),(.98,.90)):
            t=(i+u)/n; p,R_=at(t); q,_=at(min(1,t+.004)); o_,_=at(max(0,t-.004)); d=(q-o_).normalized(); out=V((p.x,0,p.z)).normalized(); out=(out-d*out.dot(d)).normalized(); s=d.cross(out); row=[]
            for j in range(m): b=2*pi*j/m; v=.10*abs(math.sin(b)); w=k*(1-.10*math.cos(b)**8*(1 if u<.5 else 0)); row.append(bm.verts.new(p-d*(v*step*2.4)+(out*math.cos(b)*.94+s*math.sin(b))*R_*w))
            rows.append(row)
            if u==.62 and i%2 and i>n*.10: up.append((p+out*R_*.90,out,d,R_))
    for i in range(len(rows)-1):
        for j in range(m): bm.faces.new([rows[i][j],rows[i][(j+1)%m],rows[i+1][(j+1)%m],rows[i+1][j]])
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); finish(bm,'gilt',0,angle=34)
    for p,o_,d,R_ in up: M=Matrix((d.cross(o_),d,o_)).transposed(); stone(p,R_*.46,'gem',M.to_euler(),n=8,h=.5)
    part('fan'); e,_=at(1); d=(at(1)[0]-at(.985)[0]).normalized(); H_=[(-.03,.115,.105),(.07,.150,.118),(.18,.236,.140),(.31,.278,.146),(.45,.236,.124),(.57,.156,.088),(.65,.070,.046)]; bm=bmesh.new(); rows=[]
    for y,w,h in H_: rows.append([bm.verts.new((w*math.cos(2*pi*j/16),y,h*math.sin(2*pi*j/16)*(1 if math.sin(2*pi*j/16)>0 else .72))) for j in range(16)])
    for a,b in zip(rows,rows[1:]):
        for j in range(16): bm.faces.new([a[j],a[(j+1)%16],b[(j+1)%16],b[j]])
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); finish(bm,'gilt',0,sub=1,angle=60)
    for s in (1,-1): dome((s*.186,.42,.074),.064,.056,'lamp',12,rot=(0,s*.80,0),m=5); ring3([tuple(V((s*.186,.42,.074))+Euler((0,s*.80,0)).to_matrix() @ V((.070*math.cos(t),.070*math.sin(t),.002))) for t in [2*pi*i/10 for i in range(10)]],.017,n=5)
    for y,k in ((.10,.060),(.21,.078),(.33,.064)): stone((0,y,.112+.028*math.sin(pi*(y+.03)/.6)),k,'gem',(0,0,0),n=8,h=.5)
    for s in (1,-1): stone((s*.105,.27,.118),.046,'gem',(0,s*.35,0),n=8,h=.5)
    part('jeebh'); tube([(0,.60,-.01),(0,.82,-.012)],.018,'fire',5); [tube([(0,.82,-.012),(s*.055,.96,0)],.015,'fire',5) for s in (1,-1)]
    POINTS['sar']=[round(v,4) for v in e]; POINTS['rukh']=[round(v,4) for v in d]; POINTS['pitch']=[pitch,0,0]
def silver(name,stone_,shape='oval',a=.62,b=.80,w=.52):
    """a heavy ring for men: worked silver with dark grounds"""
    finger(name); part(name); W=lambda q:.20+(w-.20)*(1-soft(18,128,abs(q))); band(W,lambda q:.10+.06*(1-soft(0,100,abs(q))),'steel',FLAT,64); T=lambda q:1.10+.06*(1-soft(0,100,abs(q)))
    for s in (1,-1):
        band(lambda q:W(q)*.80,lambda q:.004,'dark',FLAT,20,r=1.163,a0=min(s*52,s*100),a1=max(s*52,s*100)) if 0 else None
        for y in (-1,1): tube([on(s*q,y*W(q)*.86,T(q)+.012) for q in range(36,128,6)],.032,'silver',6)
        for i in range(5):                                                 # scrolls on the shoulders
            q=52+i*15; k=W(q)*.52; tube([on(s*(q+7*math.cos(t)*(1-t/9)),k*math.sin(t)*(1-t/9),T(q)+.018) for t in [j*.42 for j in range(18)]],.022,'silver',5); ball(on(s*(q+7.5),0,T(q)+.02),.030,'silver',6,m=4)
    z=1.22; O=[(x,y) for x,y,_ in ell(a,b,0,40)] if shape=='oval' else rounded(-a,-b,a,b,.12,6); n=len(O); f=lambda k:[(x*(1+k/a),y*(1+k/b)) for x,y in O]
    plate(f(.10),.98,z,'steel',.02,axis='z'); frame(f(.075),f(-.015),z,z+.10,'silver',.022,axis='z'); L=f(.118); N=46; D=[0]
    for p,q in zip(L,L[1:]+L[:1]): D.append(D[-1]+math.dist(p,q))
    for i in range(N):
        d=D[-1]*i/N; j=max(k for k in range(n) if D[k]<=d); p,q=L[j],L[(j+1)%n]; t=(d-D[j])/max(1e-6,D[j+1]-D[j]); ball((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,z+.002),.036,'silver',6,m=4)
    if shape=='oval': dome((0,0,z+.03),1,1,stone_,36,m=8,scale=(a*.97,b*.97,.27))
    else:
        bm=bmesh.new(); r=[[bm.verts.new((x*k,y*k,h)) for x,y in O] for k,h in ((.975,z+.02),(.975,z+.10),(.90,z+.15))]
        for A,B in zip(r,r[1:]):
            for i in range(n): bm.faces.new([A[i],A[(i+1)%n],B[(i+1)%n],B[i]])
        bm.faces.new(r[-1]); finish(bm,stone_,0,angle=20)
        for k in (-1,0,1): box(k*.17,-k*.17,z+.152,.030,1.10-abs(k)*.42,.012,'silver',.004,rot=(0,0,-pi/4)) if 0 else None
        [ring3([(.40*math.cos(q+k*pi/2),.40*math.sin(q+k*pi/2),z+.150) for k in range(4)],.017,'silver',5) for q in (0,pi/4)]; ring3(ell(.185,.185,z+.150,20),.014,'silver',5); stone((0,0,z+.150),.120,'gem',n=8)
def heavy(name='kada'):
    finger(name); part(name); band(.30,.13,'steel',CHANNEL,64)
    for i in range(18): a=20*i; tube([on(a-7,-.13,1.10),on(a-7,.13,1.10),on(a+4,.13,1.10),on(a+4,-.03,1.10),on(a-1.5,-.03,1.10)],.026,'silver',5)
def crown():
    finger('taj'); part('taj'); shank(.075,.075,.085,'gilt'); tube([on(q,-.13,1.075) for q in range(-84,85,4)],.036,'gilt',6); T=[(0,.92),(26,.66),(-26,.66),(50,.46),(-50,.46),(72,.28),(-72,.28)]
    V_=sorted(T); L=[(-84,-.02)]
    for i,(q,y) in enumerate(V_): L.append((q,y)); L.append(((q+V_[i+1][0])/2,.10+.10*(1-abs((q+V_[i+1][0])/2)/80)) if i<len(V_)-1 else (84,-.02))
    P=[];
    for (q0,y0),(q1,y1) in zip(L,L[1:]):
        for j in range(5): t=j/5; P.append((q0+(q1-q0)*t,y0+(y1-y0)*(t**1.6 if y1>y0 else 1-(1-t)**1.6)))
    P.append(L[-1]); tube([on(q,y,1.075+.10*max(0,y)) for q,y in P],.036,'gilt',6); tube([on(q,.05,1.075) for q in range(-82,83,4)],.024,'gilt',6)
    for q,y in T: ball(on(q,y+.075,1.09+.10*y),.085,'pearl',12,m=7); stone(on(q,y*.52,1.10),.075+.045*y,'gem',turned(q))
    for i in range(-9,10): stone(on(i*8.6,-.04,1.09),.052,'gem',turned(i*8.6))
    gem('taj_g',brilliant(),.205,(0,.30,1.24),PINK,rot=(-.10,0,0),scale=(1,1.25,1),ior=2.1); ring3([(.225*math.cos(t),.30+.275*math.sin(t),1.235) for t in [2*pi*i/22 for i in range(22)]],.030)
def heart():
    finger('dil'); part('dil'); shank(.085,.075,.09,'gilt',KNIFE); z=1.20; H=[]
    for i in range(44): t=2*pi*i/44; H.append((.0400*16*math.sin(t)**3,.0400*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))+.05))
    k=lambda s,d:[(x*s,(y-d)*s+d) for x,y in H]; frame(k(1.17,.0),k(.99,.0),z-.05,z+.02,'gilt',.012,axis='z'); bm=bmesh.new(); rows=[]
    for s,h in ((.985,.0),(.95,.10),(.84,.19),(.66,.255),(.44,.29),(.2,.305)): rows.append([bm.verts.new((x*s,(y-.02)*s+.02,z+h)) for x,y in H])
    for a,b in zip(rows,rows[1:]):
        for i in range(44): bm.faces.new([a[i],a[(i+1)%44],b[(i+1)%44],b[i]])
    bm.faces.new(rows[-1]); finish(bm,'paint',0,angle=70); L=k(1.085,.0); D=[0]; n=26
    for p,q in zip(L,L[1:]+L[:1]): D.append(D[-1]+math.dist(p,q))
    for i in range(n): d=D[-1]*(i+.5)/n; j=max(m for m in range(44) if D[m]<=d); p,q=L[j],L[(j+1)%44]; t=(d-D[j])/max(1e-6,D[j+1]-D[j]); stone((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,z+.022),.062,'gem')
    turn([(.14,1.0),(.34,z-.05)],'gilt',24)
def tiny(name='boond',color=CLEAR,metal='gilt'):
    finger(name); part(name); shank(.07,.065,.08,metal); z=1.30; r=.27; ring3(ell(.15,.15,1.13,16),.022,metal); claws([(r*math.cos(rad(a)),r*math.sin(rad(a))) for a in (45,135,225,315)],1.05,z,.07,.026,metal); gem(name+'_g',brilliant(),r,(0,0,z),color)

SETS={
 'heera':lambda:(solitaire(),eternity(),tiny('boond',CLEAR,'silver')),
 'dulhan':lambda:(flower(),kundan(),pearl(),looking()),
 'titli':lambda:(butterfly(),daisy(),vine(),tiny('boond',PINK)),
 'ratan':lambda:(emerald(),oval(),pear()),
 'saanp':lambda:(snake(),rope(),tiny('boond',GREEN)),
 'mard':lambda:(silver('feroza','paint'),silver('sang','black','square',.60,.66,.50),silver('aqeeq','agate','oval',.46,.60,.40),heavy()),
 'rani':lambda:(crown(),heart(),eternity('ete',22,'gilt'),pearl()),
}
if __name__=='__main__':
    for name in (sys.argv[1:] or list(SETS)):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        PARTS.clear(); ORDER.clear(); POINTS.clear(); GEMS.clear(); SETS[name](); gems={k:dict(v) for k,v in GEMS.items()}; near={}
        for p in ORDER:
            if p.startswith('f_'): near[p]=[p[2:]]+[q for q in ORDER if q==p[2:]+'_g']+(['tan'] if p=='f_titli' else [])
            elif 'f_'+p in ORDER: near[p]=['f_'+p]+[q for q in ORDER if q==p+'_g']
        save('angu_'+name,{'gems':gems},around=near,low=.42,grain={'feroza':(.0,1.)})

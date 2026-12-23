# The henna designs of the app. p.. = inside of the hand, b.. = back of the hand (same outline, seen from the other side: the nails stay free).
import sys
from motifs import *
C=P[[0,5,9,13,17]].mean(0)+[6,34]                       # middle of the palm
def ax(f,ts,s=None): ts=np.asarray(ts,float); return f.at(ts,np.zeros(len(ts)) if s is None else np.asarray(s,float))
def cuff(h,y=664,net_=True,rows=1):
    h.line(wrist(y),3.); h.line(wrist(y+6),3.); 
    if net_: net(h,np.concatenate([wrist(y+10),wrist(y+31)[::-1]]),11,2.,dot=0)
    h.line(wrist(y+35),4.6); scallops(h,wrist(y),18,11,1,3.,2.6)
    if rows>1: scallops(h,wrist(y+40),18,11,-1,3.,2.6,True)
def p1():
    """gol tikki: a sun in the palm and dark fingertips"""
    h=Hand(); c=C; h.dot(c[0],c[1],7); circle(h,c,13,4); petals(h,c,17,42,8,3.4,shade=False); ringdots(h,c,48,16,2.8); circle(h,c,56,5.); circle(h,c,63,2.6); petals(h,c,66,98,12,4.2,dots=3.4,point=.12); ringdots(h,c,118,36,2.2)
    for i,f in enumerate(FI):
        h.on(i+1); cap(h,f,.70 if i<4 else .62)
        if i<4: band(h,f,.36); arches(h,f,.39,4,9,dots=2.6); zigzag(h,f,.26,.33,4); band(h,f,.23); arches(h,f,.21,4,9,up=-1,dots=2.4)
        else: sprig(h,f,.02,.42,3)
    h.on(6); cuff(h); return h
def p2():
    """a flowering branch from the wrist to the first finger"""
    h=Hand(); f=FI[0]; stem=catmull([(398,690),(402,640),(430,575),(462,520),(505,462),(548,404),(572,350)],18); h.line(stem,4.,(1,.8))
    rose(h,(478,482),66,.2,5); h.on(1); rose(h,(420,612),42,.6,5,.85); h.on(2); rose(h,(556,372),40,1.,5,.85); h.on(3)
    for a,b,fat,st in (((520,440),(590,455),.30,'half'),((512,520),(560,560),.32,'lines'),((452,540),(508,592),.30,'half'),((440,432),(396,392),.32,'half'),((500,416),(486,352),.32,'lines'),((420,500),(372,470),.30,'lines'),((540,420),(612,400),.28,'fill'),((455,575),(478,634),.30,'fill'),((388,560),(352,512),.28,'fill')): leaf(h,a,b,fat,st,3.4)
    h.on(4); u=ax(f,np.linspace(-.02,.62,24)); vine(h,u,3.4,30,27,('half','lines'),1,False); a,b=ax(f,[.64,.80]); leaf(h,a,b,.34,'half',3.4); cap(h,f,.84,rim=False); band(h,f,.81,3.)
    h.on(5)
    for c,r,a,d in (((604,486),13,1.,1),((536,602),12,0.,-1),((396,436),11,2.,1),((452,366),12,.5,-1),((348,556),10,1.,1)): spiral(h,c,r,1.9,3.,a,d)
    for x,y,r in ((612,430,3.4),(622,440,2.6),(628,452,2.),(566,582,3.2),(574,594,2.5),(578,607,2.),(360,440,3.2),(352,428,2.5),(347,416,2.),(440,340,3.2),(436,327,2.5),(434,315,2.),(520,340,3.),(516,328,2.3)): h.dot(x,y,r)
    for i in (1,2,3): h.on(5+i); g=FI[i]; cap(h,g,.80,rim=False); band(h,g,.77,3.); arches(h,g,.75,4,8,2.8,up=-1,dots=2.3); a,b=ax(g,[.36,.52]); leaf(h,a,b,.36,'half',3.2); a,b=ax(g,[.34,.20]); leaf(h,a,b,.36,'lines',3.2); dotrow(h,g,.35,2,2.6)
    h.on(9); g=FI[4]; cap(h,g,.70,rim=False); band(h,g,.66,3.); arches(h,g,.64,4,8,2.8,up=-1,dots=2.3); a,b=ax(g,[.05,.36]); leaf(h,a,b,.30,'half',3.2); return h
def fingers_full(h,first=1,stop=None,thumb=True):
    """every finger a little different, dense from root to tip"""
    k=[[('arch',.03),('band',.10),('net',.12,.30),('band',.32),('sprig',.36,.60),('band',.67),('zig',.685,.735),('band',.75)],
       [('arch',.03),('band',.10),('sprig',.14,.32),('band',.40),('arches',.42),('net',.49,.66),('band',.68),('dots',.71),('band',.74)],
       [('arch',.03),('band',.10),('zig',.12,.19),('band',.21),('net',.23,.40),('band',.42),('sprig',.46,.64),('band',.71),('arches',.725)],
       [('arch',.04),('band',.12),('sprig',.17,.38),('band',.48),('net',.50,.66),('band',.68),('dots',.72),('band',.76)]]
    for i in range(4):
        h.on(first+i); f=FI[i]
        for m in k[i]:
            t=m[1]
            if stop and max(m[1:])>stop-.03: continue
            if m[0]=='arch': arches(h,f,t+.02,4,9,2.8,up=-1,dots=2.3)
            if m[0]=='band': band(h,f,t,3.2); band(h,f,t+f.px(5),2.4)
            if m[0]=='net': checks(h,f,t,m[2],3)
            if m[0]=='sprig': sprig(h,f,t,m[2],3 if i==3 else 3)
            if m[0]=='zig': zigzag(h,f,t,m[2],5,2.8)
            if m[0]=='arches': arches(h,f,t,4,8,2.8,dots=2.2)
            if m[0]=='dots': dotrow(h,f,t,5,2.6)
        if stop: cap(h,f,stop-.10,rim=False,to=stop)
        else: cap(h,f,.79,rim=False)
    if thumb:
        h.on(first+4); f=FI[4]; sprig(h,f,.02,.30,3); band(h,f,.40); band(h,f,.43,2.4); checks(h,f,.45,.60,3); band(h,f,.62)
        if stop: cap(h,f,.66,rim=False,to=.78)
        else: cap(h,f,.68,rim=False)
def p3():
    """the bride's hand: full from the wrist to the fingertips"""
    h=Hand(); c=C+[-4,-22]; h.dot(c[0],c[1],6); circle(h,c,11,3.4); petals(h,c,14,34,8,3.2,shade=False); circle(h,c,39,4.4); ringdots(h,c,45.5,20,2.3); circle(h,c,52,3.); petals(h,c,54,80,14,3.6,dots=2.8,point=.12)
    h.on(1); rim=np.array([(c[0]+100*math.cos(a),c[1]+97*math.sin(a)) for a in np.linspace(0,2*pi,90)]); h.line(rim,4.4); h.line(c+(rim-c)*1.06,2.6)
    h.on(2); g=Polygon(rim).buffer(8); palm=Polygon([(372,398),(420,352),(470,338),(520,336),(575,350),(603,410),(640,470),(600,540),(566,592),(410,592),(380,520)]); left=palm.difference(g)
    for q in (left.geoms if hasattr(left,'geoms') else [left]):
        r=np.array(q.exterior.coords)
        if q.area>300: net(h,r,14,2.1,dot=2.)
    h.on(3); scallops(h,c+(rim-c)*1.075,15,8,1,2.6,0)
    h.on(4); y=600; h.line(wrist(y),4.4); h.line(wrist(y+6),2.6); 
    for i in range(7): w=wrist(y+20,-.86,.86); q=w[int(i/6*29)]; petals(h,q,3,10,6,2.4,inner=False,shade=False); 
    h.line(wrist(y+34),2.6); h.line(wrist(y+40),4.4); scallops(h,wrist(y+44),18,11,-1,3.,2.6,True); scallops(h,wrist(y),16,9,1,2.8,2.2,True)
    fingers_full(h,5); return h
def p4():
    """the moon, with flowers in it"""
    h=Hand(); c=C+[-2,2]; R=104; r2=82; off=np.array([34,-20]); a=np.linspace(0,2*pi,160); big=Polygon(c+np.c_[np.cos(a),np.sin(a)]*R); small=Polygon(c+off+np.c_[np.cos(a),np.sin(a)]*r2); m=big.difference(small); m=max(m.geoms,key=lambda q:q.area) if hasattr(m,'geoms') else m; o=np.array(m.exterior.coords); h.line(o,5.); q=np.array(m.buffer(-8).exterior.coords); h.line(q,2.6)
    h.on(1); d=-off/np.hypot(*off); mid=lambda t:c+rot(d[None]*((R+ (r2-np.hypot(*off)))/2+ -4),t)[0]
    for t,r in ((0,24),(.62,19),(-.62,19),(1.16,13),(-1.16,13)): z=c+off*.18+rot(d[None],t)[0]*(R*.72-abs(t)*2); petals(h,z,r*.32,r,7 if r>14 else 6,2.8,t,inner=False,shade=r>14); h.dot(z[0],z[1],r*.17)
    for t in (.32,-.32,.92,-.92,1.42,-1.42): z=c+off*.2+rot(d[None],t)[0]*R*.735; h.dot(z[0],z[1],3.)
    h.on(2); s=c+off*1.02+[6,2]; R0=[]; 
    for i in range(10): A=-pi/2+i*pi/5; R0.append(s+np.array([math.cos(A),math.sin(A)])*(34 if i%2==0 else 14.5))
    h.line(np.array(R0+[R0[0]]),4.2); h.fill(np.array(R0)*.52+np.array(s)*.48,4); ringdots(h,s,46,15,2.4)
    h.on(3); scallops(h,o[(np.hypot(*(o-c).T)>R-1.5)][::1] if False else np.array([c+R*1.045*np.array([math.cos(t),math.sin(t)]) for t in np.linspace(math.atan2(d[1],d[0])-1.75,math.atan2(d[1],d[0])+1.75,80)]),17,10,1,3.,2.6)
    h.on(4); vine(h,catmull([(590,556),(612,505),(626,452),(612,408)],16),3.2,24,22,('fill','lines'),1,False); h.on(5); vine(h,catmull([(398,352),(450,336),(505,330),(556,344)],16),3.2,24,20,('lines','fill'),-1,False)
    for i,f in enumerate(FI):
        h.on(6+i); 
        if i<4: cap(h,f,.76); z=ax(f,[.44])[0]; petals(h,z,4,15,6,2.8,.3*i,inner=False,shade=False); h.dot(z[0],z[1],3.4); band(h,f,.30); arches(h,f,.28,4,8,2.8,up=-1,dots=2.3); band(h,f,.57); arches(h,f,.59,4,8,2.8,dots=2.3) if i!=3 else None
        else: cap(h,f,.68); sprig(h,f,.04,.40,3)
    h.on(11); cuff(h,664); return h
def b1():
    """haath phool: a flower on the back, a chain to the middle finger, a band around the wrist"""
    h=Hand(); f=FI[1]; c=np.array([500,452.]); h.dot(c[0],c[1],6); circle(h,c,11,3.4); petals(h,c,14,34,8,3.2,shade=False); circle(h,c,40,4.4); ringdots(h,c,47,20,2.4); circle(h,c,54,2.8); petals(h,c,56,86,12,4.,dots=3.2,point=.14)
    h.on(1); y=350.; 
    for i in range(4): z=np.array([499-i*1.,346-i*21.]); a=z+[0,9]; b=z-[0,9]; leaf(h,a,b,.42,'fill'); 
    band(h,f,.20,4.); band(h,f,.225,2.6); z=ax(f,[.33])[0]; petals(h,z,5,18,8,3.,inner=False,shade=False); h.dot(z[0],z[1],4.); band(h,f,.44,2.6); band(h,f,.465,4.); arches(h,f,.485,4,9,dots=2.6)
    for i,g in ((2,FI[0]),(3,FI[2]),(4,FI[3])): h.on(i); band(h,g,.30,3.6); arches(h,g,.325,4,9,2.9,dots=2.5); arches(h,g,.28,4,9,2.9,up=-1,dots=2.5)
    h.on(5); band(h,FI[4],.30,3.6); arches(h,FI[4],.33,4,9,2.9,dots=2.5); arches(h,FI[4],.27,4,9,2.9,up=-1,dots=2.5)
    h.on(6); cuff(h,660,True,2); h.on(7)
    for i,(x,n) in enumerate(((455,3),(478,4),(501,5),(524,4),(547,3))):
        for k in range(n): h.dot(x,592-k*9,3.2-k*.35)
    return h
def b2():
    """a branch of roses across the back"""
    h=Hand(); f=FI[0]; stem=catmull([(420,690),(424,640),(446,584),(470,520),(510,460),(548,405),(574,350)],18); h.line(stem,4.,(1,.8)); rose(h,(486,492),62,.2,5); h.on(1); rose(h,(552,392),46,1.,5,.9); h.on(2); rose(h,(446,600),40,.6,5,.85); h.on(3)
    for a,b,fat,st in (((530,450),(598,470),.30,'half'),((520,530),(572,568),.30,'lines'),((472,552),(520,606),.30,'half'),((446,444),(402,404),.32,'half'),((508,432),(492,362),.32,'lines'),((428,518),(376,490),.30,'lines'),((408,574),(366,540),.28,'fill'),((486,610),(506,662),.28,'fill')): leaf(h,a,b,fat,st,3.4)
    h.on(4); u=ax(f,np.linspace(-.04,.58,24)); vine(h,u,3.4,30,26,('half','lines'),1,False); a,b=ax(f,[.60,.75]); leaf(h,a,b,.32,'half',3.2)
    h.on(5)
    for c,r,a,d in (((612,506),13,1.,1),((540,610),12,0.,-1),((404,450),11,2.,1),((460,376),12,.5,-1),((372,586),10,1.,1)): spiral(h,c,r,1.9,3.,a,d)
    for x,y,r in ((622,440,3.2),(630,452,2.5),(634,465,2.),(566,592,3.2),(574,604,2.5),(366,456,3.2),(358,444,2.5),(353,432,2.),(446,350,3.2),(442,337,2.5),(440,325,2.)): h.dot(x,y,r)
    for i in (1,2,3): h.on(5+i); g=FI[i]; band(h,g,.40,3.4); arches(h,g,.42,4,9,2.9,dots=2.5); arches(h,g,.38,4,9,2.9,up=-1,dots=2.5); a,b=ax(g,[.56,.72]); leaf(h,a,b,.34,'half',3.2)
    h.on(9); g=FI[4]; a,b=ax(g,[.02,.34]); leaf(h,a,b,.30,'half',3.2); band(h,g,.44,3.2); arches(h,g,.46,4,8,2.8,dots=2.4); return h
def b3():
    """a glove of net"""
    h=Hand(); top=catmull([(392,424),(430,378),(470,372),(500,352),(538,368),(572,362),(600,418)],14); bottom=wrist(590); shape=np.concatenate([top,[(622,470),(612,540)],bottom[::-1],[(384,540),(372,470)]]); net(h,shape,19,2.5,dot=2.6)
    h.on(1); h.line(top,4.4); scallops(h,top,17,10,1,3.,2.8,True); h.on(2); cuff(h,640,False,2); 
    for i in range(7): w=wrist(613,-.84,.84); q=w[int(i/6*29)]; petals(h,q,3,9,6,2.3,inner=False,shade=False)
    for i in range(4): h.on(3+i); g=FI[i]; checks(h,g,.30,.52,3); band(h,g,.28,3.6); band(h,g,.54,3.6); arches(h,g,.56,4,9,2.9,dots=2.5,fill=True); arches(h,g,.26,4,9,2.9,up=-1,dots=2.5,fill=True)
    h.on(8); g=FI[4]; checks(h,g,.16,.40,3); band(h,g,.14,3.6); band(h,g,.42,3.6); arches(h,g,.44,4,8,2.8,dots=2.4); return h
def b4():
    """mangoes and flowers, full like a bride's"""
    h=Hand(); c=np.array([497,470.]); petals(h,c,10,30,8,3.2,shade=False); h.dot(c[0],c[1],5); circle(h,c,36,4.); petals(h,c,38,60,10,3.6,dots=2.8,point=.12); h.on(1); mango(h,(430,560),92,-.9,1,3.4,'flower'); h.on(2); mango(h,(566,560),92,.9,-1,3.4,'flower'); h.on(3); mango(h,(462,404),66,-.5,1,3.2,'drops'); h.on(4); mango(h,(540,402),66,.5,-1,3.2,'drops')
    h.on(5); cuff(h,660,True,2); fingers_full(h,6,.80); return h
ALL=dict(p1=p1,p2=p2,p3=p3,p4=p4,b1=b1,b2=b2,b3=b3,b4=b4)
if __name__=='__main__':
    names=sys.argv[1:] if len(__import__('sys').argv)>1 else list(ALL)
    pics=[]
    for n in names: h=ALL[n](); cov,when=render(h); pics.append(show(cov,when,'palm' if n[0]=='p' else 'back')); print(n,len(h.S),round(float((cov>.5).mean()),3))
    w,H_=pics[0].size; cols=min(4,len(pics)); O=Image.new('RGB',(w*cols,H_*(-(-len(pics)//cols)))); [O.paste(q,((i%cols)*w,(i//cols)*H_)) for i,q in enumerate(pics)]; O.save(OUT+'designs.png'); print(OUT+'designs.png')

# The cricket bat: 1 long from the toe (z -.5) to the end of the handle (z .5), its face to -y, its spine to +y.   $BL balla.py
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'kit3d.py')).read())
part('bat')
Z0,L=-.5,.632; HW=.0865
def width(t):
    w=HW*(1-.05*t)
    if t<.055: w*=.70+.30*math.sqrt(1-(1-t/.055)**2)
    if t>.84: k=(t-.84)/.16; k=k*k*(3-2*k)*.35+.65*k**1.5; w=w*(1-k)+.0365*k
    return w
def section(t):
    """from the left edge over the face to the right one and back over the spine"""
    w=width(t); e=.026+.012*math.exp(-((t-.30)/.30)**2); s=.034+.052*math.exp(-((t-.33)/.27)**2); f=-.030
    if t<.05: k=math.sin(pi/2*min(1,t/.05)); f*=.75+.25*k; e*=.70+.30*k; s=.02+(s-.02)*(.45+.55*k)
    if t>.84: k=(t-.84)/.16; f=f*(1-k)-.0335*k; s=s*(1-k)+.034*k; e=e*(1-k)+.012*k
    p=[(-w,f*.45),(-w*.965,f*.86),(-w*.90,f*.99)]+[(w*x,f*(1+.045*(1-x*x))) for x in (-.6,-.2,.2,.6)]+[(w*.90,f*.99),(w*.965,f*.86),(w,f*.45),(w,e*.45),(w*.965,e*.86)]
    for x in (.88,.72,.55,.38,.22,.10,.035): p.append((w*x,e+(s-e)*(1-x)**1.75*(1-math.exp(-abs(x)/.03)*.06)))
    q=[(-x,y) for x,y in p[-1:-8:-1]]; return p+[(0,s*.992+e*.0)]+q+[(-w*.965,e*.86),(-w,e*.45)]
# the rows run in a V between the toe and the shoulders, so that the stickers have clean edges
MARK=[(.10,.112,'paint2'),(.118,.158,'paint'),(.548,.566,'paint2'),(.576,.660,'paint'),(.670,.682,'white')]
ts=sorted(set([0,.002,.006,.012,.020,.030,.042,.055]+[round(.055+.785*i/20,4) for i in range(1,21)]+[.84+.16*i/7 for i in range(1,8)]+[v for a,b,_ in MARK for v in (a,b)])); ts=[t for i,t in enumerate(ts) if t in (0,1) or any(abs(t-v)<1e-9 for m in MARK for v in m[:2]) or all(abs(t-v)>.008 for m in MARK for v in m[:2])]
bm=bmesh.new(); rows=[]
for t in ts:
    s=section(t); w=width(t); v=.075*max(0,min(1,(t-.42)/.12))*max(0,1-max(0,t-.70)/.16); rows.append([bm.verts.new((x,y,Z0+L*t+v*(abs(x)/w)*1.0-v*.5)) for x,y in s])
m=len(rows[0])
for a,b,t0,t1 in zip(rows,rows[1:],ts,ts[1:]):
    c=next((k for u,w,k in MARK if t0>=u-1e-6 and t1<=w+1e-6),'willow')
    for i in range(m): f=bm.faces.new([a[i],b[i],b[(i+1)%m],a[(i+1)%m]]); f.material_index=ID[c]
f=bm.faces.new(rows[0]); f.material_index=ID['willow']; f=bm.faces.new(rows[-1][::-1]); f.material_index=ID['willow']
finish(bm,None)[0]['keep']=1                           # the light version keeps it whole, or the stickers get ragged
# the handle in a ribbed sleeve of rubber, a ring where it begins, a cap at its end
R0=.0345; rib=[]; n=30; z0,z1=.150,.470
for i in range(n):
    z=z0+(z1-z0)*i/n; d=(z1-z0)/n; rib+=[(R0-.0022,z),(R0+.0010,z+d*.26),(R0+.0010,z+d*.70)]
turn([(.0,.118),(R0-.004,.118),(R0-.0022,.128)]+rib+[(R0-.002,z1),(0,z1)],'rubber',26)
turn([(R0-.004,.112),(R0+.0030,.116),(R0+.0042,.122),(R0+.0042,.142),(R0+.0030,.148),(R0-.004,.152)],'white',26)
turn([(R0-.004,.452),(R0+.0026,.456),(R0+.0044,.463),(R0+.0044,.486),(R0+.0022,.4965),(R0-.006,.5005),(0,.5015)],'paint',26)
save('balla',{'grain':1},low=.34)

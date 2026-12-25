# film for Matka with the real tracker: a pointing finger comes to the clay, goes along the line of the pot from the foot to the rim and down again, then rests on every row. node ../pot.js places 2 > places.json; [FRONT=1] python mkmatka.py palm|back places.json
import sys, os
exec(open('mkplay.py').read().split("A=json.load")[0].replace("(float(sys.argv[2]) if len(sys.argv)>2 else 560)","float(os.environ.get('SIZE','480'))").replace("float(sys.argv[2]) if len(sys.argv)>2 else 560","float(os.environ.get('SIZE','480'))"))
P=json.load(open(sys.argv[2])); FRONT=os.environ.get('FRONT'); m=(lambda p:(412-p[0],p[1])) if FRONT else (lambda p:tuple(p))          # the front camera is shown like a mirror
L=[m(p) for p in P['line']]; R=[m(p) for p in P['rows']]; r2=np.random.default_rng(8); w=[0,0,0,0]; fr=[]; at=m((330,800))
def drift(p):
    for i in (0,1): w[2+i]=w[2+i]*.9+r2.normal(0,.35); w[i]=w[i]*.97+w[2+i]
    return (p[0]+w[0],p[1]+w[1])
def go(path,n):
    global fr,at; fr+=[shot('point',drift(p)) for p in along([at]+list(path),n)]; at=path[-1]
def rest(n):
    global fr; fr+=[shot('point',drift(at)) for _ in range(n)]
rest(12); go([L[0]],20); rest(5)
for k in range(3): go(L[1:],46); rest(3); go(L[::-1][1:],46); rest(3)
for q in R: go([q],14); rest(75)
go([m((330,800))],16); rest(20); name=f'matka_{side}'+('_front' if FRONT else ''); write(name+'.mjpeg',fr); print(name,round(len(fr)/30,1),'s')

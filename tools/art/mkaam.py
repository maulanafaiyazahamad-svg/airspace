# film for the mango game with the real tracker: reach, pinch a mango, pull it off, put it into the basket; then one more, thrown
import sys
exec(open('mkplay.py').read().split("A=json.load")[0])
def hold(a,p): return [shot(a,p,9) if False else shot(a,p,ANC[a]) for _ in range(1)]
import mkvideo
# the pinch point: between thumb tip and finger tip
for k in list(mkvideo.pts):
    P=mkvideo.pts[k]; P.append([(P[4][0]+P[8][0])/2,(P[4][1]+P[8][1])/2])
M=21; fr=[]
def go(pose,a,b,n):
    global fr; fr+=[shot(pose,p,M) for p in along([a,b],n)]
def close(p,n=2,rev=False):
    global fr
    for i in (range(5,-1,-1) if rev else range(0,6)): fr+=[shot(f'pinch{i}',p,M)]*n
bk=(206,690)
for m in ((211,377),(315,383)):                            # where the mangoes of level 1 hang
    go('pinch0',(300,640),m,26); fr+=[shot('pinch0',m,M)]*5; close(m); go('pinch5',m,(m[0]+4,m[1]+165),16); go('pinch5',(m[0]+4,m[1]+165),bk,18); fr+=[shot('pinch5',bk,M)]*5; close(bk,1,True); fr+=[shot('pinch0',bk,M)]*8; go('pinch0',bk,(300,640),10)
m=(71,365); go('pinch0',(300,640),m,28); fr+=[shot('pinch0',m,M)]*4; close(m); go('pinch5',m,(70,560),16); fr+=[shot('pinch5',(70,560),M)]*4; go('pinch5',(70,560),(150,470),5); close((165,460),1,True); fr+=[shot('pinch0',(170,460),M)]*10; go('pinch0',(170,460),(300,640),12)
write(f'aam_{side}.mjpeg',fr); print(len(fr)/30,'s')

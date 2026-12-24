# film for carrom with the real tracker: takes the striker on its line, slides it, pulls it back, waits a moment and lets go, three times. python mkcarrom.py palm|back
import sys
exec(open('mkplay.py').read().split("A=json.load")[0])
import mkvideo
for k in list(mkvideo.pts):
    P=mkvideo.pts[k]; P.append([(P[4][0]+P[8][0])/2,(P[4][1]+P[8][1])/2])   # the pinch point: between thumb tip and finger tip
M=21; fr=[]; true=[]
def go(pose,a,b,n):
    global fr; fr+=[shot(pose,p,M) for p in along([a,b],n)]
def close(p,n=2,rev=False):
    global fr
    for i in (range(5,-1,-1) if rev else range(0,6)): fr+=[shot(f'pinch{i}',p,M)]*n
at=(300,800); line=413
for x,slide,pull in ((206,246,(222,590)),(206,150,(112,600)),(206,206,(214,540))):
    go('pinch0',at,(x,line+14),20); fr+=[shot('pinch0',(x,line+14),M)]*4; close((x,line+14)); go('pinch5',(x,line+14),(slide,line+16),16); fr+=[shot('pinch5',(slide,line+16),M)]*6
    go('pinch5',(slide,line+16),pull,24); fr+=[shot('pinch5',pull,M) for _ in range(16)]; true.append([round(len(fr)/30,2),round(math.degrees(math.atan2(pull[1]-line,slide-pull[0])),1)]); close(pull,1,True); at=(pull[0]+40,pull[1]+110); go('pinch0',pull,at,14); fr+=[shot('open',at,M) for _ in range(62)]
write(f'carrom_{side}.mjpeg',fr); json.dump(true,open(f'carrom_{side}.json','w')); print(len(fr)/30,'s',true)

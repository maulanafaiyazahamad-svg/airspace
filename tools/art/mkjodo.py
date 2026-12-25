# film for the building game with the real tracker: takes the wheel on the left, brings it to its place, then the piece on the right, then the one below; at the end the finger draws a wide circle (the finished thing follows it)
import sys
exec(open('mkplay.py').read().split("A=json.load")[0])
import mkvideo
for k in list(mkvideo.pts):
    P=mkvideo.pts[k]; P.append([(P[4][0]+P[8][0])/2,(P[4][1]+P[8][1])/2])   # the pinch point: between thumb tip and finger tip
M=21; fr=[]
def go(pose,a,b,n):
    global fr; fr+=[shot(pose,p,M) for p in along([a,b],n)]
def close(p,n=2,rev=False):
    global fr
    for i in (range(5,-1,-1) if rev else range(0,6)): fr+=[shot(f'pinch{i}',p,M)]*n
at=(300,820)
for piece,place in (((88,633),(196,415)),((324,643),(215,330)),((200,776),(330,390))):
    go('pinch0',at,piece,22); fr+=[shot('pinch0',piece,M)]*5; close(piece); go('pinch5',piece,place,26); fr+=[shot('pinch5',place,M)]*8; close(place,1,True); fr+=[shot('pinch0',place,M)]*5; at=place
fr+=[shot('point',(206+120*math.sin(t),520+130*math.cos(t))) for t in [i/110*2*math.pi for i in range(111)]]
write(f'jodo_{side}.mjpeg',fr); print(len(fr)/30,'s')

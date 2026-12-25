# film: a hand that rests at one place while it closes and opens the pinch step by step, a second and a half each. python mkpinches.py back|palm
import sys
exec(open('mkplay.py').read().split("A=json.load")[0])
import mkvideo
for k in list(mkvideo.pts):
    P=mkvideo.pts[k]; P.append([(P[4][0]+P[8][0])/2,(P[4][1]+P[8][1])/2])
fr=[]
for i in (0,1,2,3,4,5,4,3,2,1): fr+=[shot(f'pinch{i}',(180,520),21) for _ in range(45)]
write(f'pinches_{side}.mjpeg',fr); print(len(fr)/30,'s')

# film for the fruit game: fast swings across the screen, blurred like in a real camera; first with one finger, then with the open hand
import sys
exec(open('mkplay.py').read().split("A=json.load")[0])
import mkvideo
SH=.55                                               # how much of the time between two pictures the camera's eye is open
def smear(pose,a,b,anchor):
    n=max(1,min(9,int(math.hypot(b[0]-a[0],b[1]-a[1])*SH/5))); s=np.zeros((mkvideo.H,mkvideo.W,3),np.float32)
    for i in range(n): f=SH*(i+.5)/n; s+=np.asarray(frame(f'{side}_{pose}',*cam((a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)),S,anchor)).astype(np.float32)[...,:3]
    return Image.fromarray((s/n).astype(np.uint8))
def swing(pose,a,b,secs,anchor,rest=.36):
    n=max(3,round(secs*30)); P=[]
    for i in range(n+1): u=i/n; u=u*u*(3-2*u); P.append((a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))
    fr.extend(smear(pose,P[i],P[i+1],anchor) for i in range(n)); fr.extend([frame(f'{side}_{pose}',*cam(b),S,anchor)]*round(rest*30))
fr=[]; L,R=(40,400),(375,270); L2,R2=(45,250),(370,390)
for pose,anchor in (('point',8),('open',12)):
    fr+=[shot(pose,L,anchor) for _ in range(20)]
    for secs in (.42,.30,.22): swing(pose,L,R,secs,anchor); swing(pose,R,L2,secs,anchor); swing(pose,L2,R2,secs,anchor); swing(pose,R2,L,secs,anchor)
write(f'swipe_{side}.mjpeg',fr); print(len(fr)/30,'s')

# film for the ball game: the hand taps upwards again and again, now here, now there, blurred like in a real camera; first open, then with one finger
import sys
exec(open('mkswipe.py').read().split("fr=[]; L,R=")[0])
fr=[]; r2=np.random.default_rng(5)
for pose,anchor in (('open',12),('point',8)):
    at=(206,610); fr+=[shot(pose,at,anchor) for _ in range(24)]
    for i in range(9):
        x=206+float(r2.uniform(-70,70)); up=(x,430+float(r2.uniform(-20,30))); low=(x,610); swing(pose,at,low,.2,anchor,.12); swing(pose,low,up,.2,anchor,.03); swing(pose,up,low,.27,anchor,.28); at=low
write(f'ball_{side}.mjpeg',fr); print(len(fr)/30,'s')

# film for the balloon game: a finger goes to five places and taps there, then rests; then the same with an open hand. blurred like in a real camera
import sys
exec(open('mkswipe.py').read().split("fr=[]; L,R=")[0])
fr=[]; P=[(80,330),(206,420),(330,330),(310,600),(100,600)]
for pose,anchor in (('point',8),('open',12)):
    at=(206,740); fr+=[shot(pose,at,anchor) for _ in range(30)]
    for x,y in P: swing(pose,at,(x,y+4),.34,anchor,.42); at=(x,y+4)
    swing(pose,at,(206,740),.4,anchor,1.2)
write(f'tap_{side}.mjpeg',fr); print(len(fr)/30,'s')

# film for the cricket game: a hand that swings like a bat, blurred like in a real camera; first a fist, then the open hand
import sys
exec(open('mkswipe.py').read().split("fr=[]; L,R=")[0])
fr=[]; r2=np.random.default_rng(8)
for pose,anchor in (('fist',9),('open',9)):
    at=(292,700); fr+=[shot(pose,at,anchor) for _ in range(30)]
    for i in range(8):
        a=(292+float(r2.uniform(-15,15)),700+float(r2.uniform(-20,20))); b=(118+float(r2.uniform(-25,25)),590+float(r2.uniform(-40,40))); swing(pose,at,a,.2,anchor,.25); swing(pose,a,b,(.30,.24,.19)[i%3],anchor,.35); swing(pose,b,a,.45,anchor,.1); at=a
write(f'bat_{side}.mjpeg',fr); print(len(fr)/30,'s')

# film for the kite game: a hand that holds a string between thumb and finger, waves it to and fro, tugs, reaches up to catch something, and rests; blurred like in a real camera
import sys
exec(open('mkswipe.py').read().split("fr=[]; L,R=")[0])
fr=[]; r2=np.random.default_rng(5); P='pinch0'; at=(206,700); fr+=[shot(P,at,8) for _ in range(30)]
def go(b,t,k,pose=P,anchor=8):
    global at; swing(pose,at,b,t,anchor,k); at=b
for i in range(5):
    go((96+float(r2.uniform(-14,14)),690+float(r2.uniform(-20,20))),(.75,.4,.28,.5,.24)[i],.12); go((316+float(r2.uniform(-14,14)),700+float(r2.uniform(-20,20))),(.8,.38,.26,.5,.22)[i],.12)
    go((206,800),.16,.02); go((206,680),.35,.3)                                          # a tug
    go((120+170*(i%2),520+float(r2.uniform(-40,30))),.45,.45,('relax','open')[i%2],9); go((206,700),.5,.2)
write(f'patang_{side}.mjpeg',fr); print(len(fr)/30,'s')

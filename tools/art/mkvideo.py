# makes a fake camera film: a hand over a room, following a script of (seconds, pose, x, y, size)
import numpy as np, sys, json, subprocess
from PIL import Image, ImageFilter, ImageDraw
W,H,FPS=480,640,30
rng=np.random.default_rng(4)
bg=Image.new('RGB',(W,H),(196,186,172)); d=ImageDraw.Draw(bg)
d.rectangle((0,430,W,H),fill=(122,98,80)); d.rectangle((300,60,440,300),fill=(150,170,186)); d.rectangle((310,70,430,290),fill=(214,226,236)); d.rectangle((20,250,170,440),fill=(92,74,66)); d.rectangle((30,120,130,210),fill=(70,96,110)); d.ellipse((210,360,300,450),fill=(160,60,50))
bg=bg.filter(ImageFilter.GaussianBlur(7))
def load(p): return Image.open(f'hand/{p}.png').convert('RGBA')
pts={}
for f in ('open','point','pinch1'): pts.update(json.load(open(f'hand/pts_{f}.json')))
cache={}
def frame(pose,x,y,size,anchor):
    """puts landmark `anchor` of the pose at x,y ; size = pixels of the whole 0.30 m picture"""
    k=(pose,int(size)); 
    if k not in cache: cache[k]=load(pose).resize((int(size),int(size)),Image.LANCZOS)
    im=cache[k]; px,py=pts[pose][anchor]; f=bg.copy(); f.paste(im,(int(x-px*size),int(y-py*size)),im)
    a=np.asarray(f).astype(np.int16)+rng.integers(-5,6,(H,W,1)); return Image.fromarray(a.clip(0,255).astype(np.uint8))
def write(name,frames):
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','mjpeg','-pix_fmt','yuvj420p','-q:v','3',name],stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
if __name__=='__main__':
    side=sys.argv[1]; fr=[]
    for pose in ('open','fist','point','v','relax','pinch0','pinch5'):
        for i in range(24): fr.append(frame(f'{side}_{pose}',240+6*np.sin(i/4),330+5*np.cos(i/5),620,9))
    write(f'signs_{side}.mjpeg',fr)
    # writing: the fingertip draws a big A, 24 frames a second of hand time
    P=[(240,170),(130,430),(130,430),(240,170),(240,170),(350,430),(350,430),(175,330),(175,330),(305,330)]; draw=[1,0,0,1,0,0,0,1,0][:9]
    fr=[]
    seg=[((240,170),(130,430),'point',30),((130,430),(240,170),'relax',10),((240,170),(350,430),'point',30),((350,430),(172,335),'relax',12),((172,335),(308,335),'point',22),((308,335),(308,400),'relax',16)]
    for a,b,po,n in seg:
        for i in range(n):
            u=i/(n-1); u=u*u*(3-2*u); fr.append(frame(f'{side}_{po}',a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,560,8))
    write(f'write_{side}.mjpeg',fr)

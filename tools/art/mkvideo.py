# makes a fake camera film: a hand over a room, following a script of (seconds, pose, x, y, size)
# BIG=1: 720x1280 like the camera of a phone, instead of 480x640. Render the poses with PX=1120 into another folder and name it in HANDS=handbig
import numpy as np, sys, json, subprocess, os
from PIL import Image, ImageFilter, ImageDraw
BIG=os.environ.get('BIG'); HANDS=os.environ.get('HANDS','handbig' if BIG else 'hand')
W,H,FPS=(720,1280,30) if BIG else (480,640,30)
rng=np.random.default_rng(4)
bg=Image.new('RGB',(W,H),(196,186,172)); d=ImageDraw.Draw(bg)
d.rectangle((0,430,W,H),fill=(122,98,80)); d.rectangle((300,60,440,300),fill=(150,170,186)); d.rectangle((310,70,430,290),fill=(214,226,236)); d.rectangle((20,250,170,440),fill=(92,74,66)); d.rectangle((30,120,130,210),fill=(70,96,110)); d.ellipse((210,360,300,450),fill=(160,60,50))
bg=bg.filter(ImageFilter.GaussianBlur(7))
ARM=1.0                                            # how much picture is added below for the forearm
def load(p):
    """the picture ends at the wrist; the tracker knows hands that hang on an arm, so the last good row is pulled down into one"""
    im=Image.open(f'{HANDS}/{p}.png').convert('RGBA'); a=np.asarray(im).astype(np.float32); h,w=a.shape[:2]; al=a[...,3]>200; rows=np.where(al.sum(1)>w*0.05)[0]; bot=rows[-1]; y0=int(bot-0.055*h); row=a[y0]; xs=np.where(row[:,3]>128)[0]; c=(xs[0]+xs[-1])/2; half=(xs[-1]-xs[0])/2
    # the arm leans the way the wrist leans
    y1=int(y0-0.05*h); r1=np.where(a[y1][:,3]>128)[0]; lean=np.clip((c-(r1[0]+r1[-1])/2)/(y0-y1),-0.35,0.35)
    H2=int(h*(1+ARM)); out=np.zeros((H2,w,4),np.float32); out[:y0]=a[:y0]; X=np.arange(w)
    for y in range(y0,H2):
        k=(y-y0)/h; s=1+0.55*k; cx=c+lean*(y-y0); src=np.clip((X-cx)/s+c,0,w-1); i=src.astype(int); f=(src-i)[:,None]; j=np.minimum(i+1,w-1); q=row[i]*(1-f)+row[j]*f; out[y]=q; out[y,:,:3]*=1-0.10*min(1,k)
    return Image.fromarray(out.clip(0,255).astype(np.uint8),'RGBA')
pts={}
for f in ('open','point','pinch1'): pts.update(json.load(open(f'{HANDS}/pts_{f}.json')))
cache={}
def frame(pose,x,y,size,anchor):
    """puts landmark `anchor` of the pose at x,y ; size = pixels of the whole 0.30 m picture"""
    k=(pose,int(size)); 
    if k not in cache: cache[k]=load(pose).resize((int(size),int(size*(1+ARM))),Image.LANCZOS)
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

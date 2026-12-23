# Hand and forearm with henna on them, for the pictures of the home screen (tools/tiles.js): tile_palm.webp, tile_back.webp. The place 0,0 is the corner of the template, 1 px = 1 unit.
from designs import *
TALLER=1500
def arm(side,name,dye=(.40,.125,.07)):
    h=ALL[name](); cov,_=render(h,scale=1.0); a=np.asarray(Image.open(HERE+f'hand_{side}.webp').convert('RGBA').resize((K,K),Image.LANCZOS)).astype(np.float32)/255
    o=np.zeros((TALLER,K,4),np.float32); o[:700]=a[:700]; row=a[640:656].mean(0); m0,w0=armline(648)
    for y in range(640,TALLER): m,w=armline(y); X=np.clip((np.arange(K)-m)*w0/w+m0,0,K-1); i=X.astype(int); j=np.minimum(i+1,K-1); f=(X-i)[:,None]; r=row[i]*(1-f)+row[j]*f; t=min(1,(y-640)/15); o[y]=(o[y] if y<700 else 0)*(1-t)+r*t
    c=np.zeros((TALLER,K),np.float32); c[:cov.shape[0],X0:X1]=cov; o[...,:3]*=1-(1-np.array(dye))*c[...,None]
    im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)); f=HERE+f'tile_{side}.webp'; im.save(f,quality=88,method=6); print(f,im.size,os.path.getsize(f)//1024,'KB')
arm('palm','p3'); arm('back','b4')

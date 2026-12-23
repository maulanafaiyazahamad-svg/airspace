# The hand that shows what to do in Sajao: assets/hand/open.webp, an open hand with henna, fading out below the wrist.
from designs import *
h=ALL['p1'](); cov,when=render(h,scale=1.0); a=np.asarray(Image.open(HERE+'hand_palm.webp').convert('RGBA').resize((K,K),Image.LANCZOS)).astype(np.float32)/255
o=np.zeros((900,K,4),np.float32); o[:900]=a[:900]; row=a[655].copy()
for y in range(655,900): m,w=armline(y); m0,w0=armline(655); X=np.clip((np.arange(K)-m)*w0/w+m0,0,K-1).astype(int); o[y]=row[X]
c=np.zeros((900,K),np.float32); c[:,X0:X1]=cov[:900]; o[...,:3]*=1-(1-np.array([.45,.155,.09]))*c[...,None]; o[...,3]*=np.clip((880-np.arange(900))/170,0,1)[:,None]
im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).crop((170,20,830,890)); im=im.resize((im.width*2//3,im.height*2//3),Image.LANCZOS); f=HERE+'../../assets/hand/open.webp'; im.save(f,quality=86,method=6); print(im.size,os.path.getsize(f)//1024,'KB')

# Run mesh.py first. The designs as pictures for the app (assets/khel/m_*.webp): red = henna, green = when it is drawn, blue = how high the paste stands. python pack.py [names]
# A design that is already released gets a new name in js/games/sajao.js, because phones keep the old picture.
import sys, os
from concurrent.futures import ProcessPoolExecutor
from designs import *
def one(n):
    h=ALL[n](); cov,when=render(h,getattr(ALL[n],'start',(490,690)),scale=1.3)
    lab,m=nd.label(cov<.5); k=(np.bincount(lab.ravel())<45)[lab]&(lab>0); when=np.where(k,nd.maximum_filter(when,9),when); cov=np.where(k,1.,cov)          # tiny holes where strokes don't quite meet
    near=nd.distance_transform_edt(cov<.2)<5
    d=nd.distance_transform_edt(cov>.5); high=np.clip(d/4.5,0,1); high=np.sqrt(1-(1-high)**2)*.95; high=nd.gaussian_filter(high,1.1); a=np.dstack([cov*255,np.where(near,when*250+2,0),np.clip(high,0,1)*255]).round().astype(np.uint8); k=cov<.004; a[k,1]=np.where(near[k],a[k,1],0); a[k&(high<.004)]=0
    f=HERE+f'../../assets/khel/m_{n}.webp'; Image.fromarray(a).save(f,lossless=True,quality=100,method=6)
    r=np.random.default_rng(3); ys,xs=np.where(cov>.8); i=r.choice(len(xs),min(90,len(xs)),replace=False); return n,a.shape,os.path.getsize(f)//1024,[int(v) for k in i for v in (xs[k]/1.3+X0,ys[k]/1.3+Y0)]
if __name__=='__main__':
    with ProcessPoolExecutor(3) as pool:
        net=json.load(open(HERE+'../../assets/khel/haath.json')); net.setdefault('crumbs',{})
        for *r,c in pool.map(one,sys.argv[1:] or list(ALL)): print(*r,'KB'); net['crumbs'][r[0]]=c            # places from which dry henna falls
        json.dump(net,open(HERE+'../../assets/khel/haath.json','w'),separators=(',',':'))

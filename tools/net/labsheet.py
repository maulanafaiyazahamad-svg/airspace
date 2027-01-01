import sys,json,glob,numpy as np
from PIL import Image, ImageDraw
D=sys.argv[1]; a,b=int(sys.argv[3]),int(sys.argv[4]); J={}
for f in glob.glob(D+'/labels_*.json'): J.update({k:v for k,v in json.load(open(f)).items() if v})
N=sorted(J)[a:b]; T=190; n=13; out=Image.new('RGB',(T*n,T*((len(N)+n-1)//n)))
for i,k in enumerate(N):
    v=J[k]; im=Image.open(D+'/'+k+'.jpg').resize((T*2,T*2)); z=np.asarray(Image.open(D+'/'+k+'.png').resize((T*2,T*2),Image.BICUBIC),np.float32); A=np.clip((z-128)/24+.5,0,1)[...,None]; o=np.asarray(im,np.float32); o=o*(A*.95+.05*0)+np.array([42,91,215])*.62*(1-A)+o*.38*(1-A); g=Image.fromarray(o.astype(np.uint8)); d=ImageDraw.Draw(g)
    for q in v['p']: x,y=q[0]*T*2,q[1]*T*2; d.ellipse((x-2,y-2,x+2,y+2),fill=(255,255,0))
    g=g.resize((T,T),Image.LANCZOS); ImageDraw.Draw(g).text((2,2),'%d %.2f'%(a+i,v['q']),fill=(255,255,255)); out.paste(g,((i%n)*T,(i//n)*T))
out.save(sys.argv[2]); print(out.size,len(J))

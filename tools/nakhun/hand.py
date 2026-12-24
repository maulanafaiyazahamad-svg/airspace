# The hand that shows what to do for the nails: assets/hand/back.webp, a hand seen from the back that fades out below the wrist, and back.json with its points
# (p: on the picture, 0..1; w: in space, like the tracker gives them). It is made from hand.webp and hand.json, which come from `PX=1500 SIDES=back python hand_render.py nazakat` in tools/art.
import json, os, numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))+'/'; O=H+'../../assets/hand/'; K=1500
a=np.asarray(Image.open(H+'hand.webp').convert('RGBA')).astype(np.float32)/255; j=json.load(open(H+'hand.json')); Y0=965
o=np.zeros((1420,K,4),np.float32); o[:Y0]=a[:Y0]; row=a[Y0-1]; on=np.nonzero(row[:,3]>.5)[0]; m=(on[0]+on[-1])/2
for y in range(Y0,1420): k=1+.10*((y-Y0)/455)**1.3; X=np.clip((np.arange(K)-m)/k+m,0,K-1); i=X.astype(int); f=(X-i)[:,None]; o[y]=row[i]*(1-f)+row[np.minimum(i+1,K-1)]*f
o[...,3]*=np.clip((1400-np.arange(1420))/330,0,1)[:,None]; ys,xs=np.nonzero(o[...,3]>.02); x0,x1,y0,y1=xs.min()-6,xs.max()+7,ys.min()-6,ys.max()+1
im=Image.fromarray((np.clip(o[y0:y1,x0:x1],0,1)*255).astype(np.uint8)); w=480; im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); im.save(O+'back.webp',quality=86,method=6)
json.dump({'p':[[round((x*K-x0)/(x1-x0),4),round((y*K-y0)/(y1-y0),4)] for x,y in j['p']],'w':j['w'],'k':round(K/(x1-x0)/1000,6)},open(O+'back.json','w'),separators=(',',':'))      # k: units of the template hand per picture width
print(im.size,os.path.getsize(O+'back.webp')//1024,'KB')
# The same hand with a long arm, for the pictures of the home screen: arm.webp (1500 px wide, like hand.webp) and in arm.json the middle of the wrist and half its width
T=2700; o=np.zeros((T,K,4),np.float32); o[:Y0]=a[:Y0]
for y in range(Y0-40,T): t=min(1,(y-Y0+40)/40); k=1+.10*(max(0,y-Y0)/455)**1.1; X=np.clip((np.arange(K)-m)/k+m,0,K-1); i=X.astype(int); f=(X-i)[:,None]; r=row[i]*(1-f)+row[np.minimum(i+1,K-1)]*f; o[y]=(a[y] if y<Y0 else 0)*(1-t)+r*t
Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(H+'arm.webp',quality=90,method=6); json.dump({'x':round(m/K,4),'y':round(Y0/K,4),'half':round((on[-1]-on[0])/2/K,4)},open(H+'arm.json','w')); print(os.path.getsize(H+'arm.webp')//1024,'KB',open(H+'arm.json').read())

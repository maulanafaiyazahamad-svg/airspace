# pictures of drawn hands in the same form as the labelled photographs. drawn.py <folder with films of tools/handfilm.js, where tools/cutlab.js has run without and with FULL=1>
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
import json,numpy as np,cv2
FILMS=sys.argv[1]+'/'; out=S+'lab_drawn'; os.makedirs(out,exist_ok=True); J={}
for film in ('back_lounge','back_dark_dim','back_shake','palm_body','palm_dark','palm_blue_blur'):
    b=FILMS+film; d=json.load(open(b+'.json')); seen=json.load(open(b+'_seen.json')); lite=json.load(open(b+'_lite.json')); data=open(b+'.mjpeg','rb').read(); pos=[]; i=0; w,h=d['w'],d['h']
    while True:
        a=data.find(b'\xff\xd8\xff',i)
        if a<0: break
        e=data.find(b'\xff\xd9',a); pos.append((a,e+2)); i=e+2
    for f in range(6,len(pos),10):
        q=seen[f]
        if not q: continue
        P=np.array([[x*w,y*h] for x,y,_ in q['p']],np.float32); im=cv2.imdecode(np.frombuffer(data[pos[f][0]:pos[f][1]],np.uint8),1); m=np.zeros(w*h,np.uint8); on=0; p=0
        for e in d['masks'][f]+[w*h]: m[p:e]=on; on=1-on; p=e
        m=m.reshape(h,w).astype(np.float32); ln=max(np.hypot(*(P[9]-P[0])),np.hypot(*(P[5]-P[17]))*1.3); lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; r=max((hi-lo).max()/2*1.7,ln*1.25); box=[float(c[0]-r),float(c[1]-r),float(2*r)]; k=box[2]/512; M=np.array([[k,0,box[0]+k/2-.5],[0,k,box[1]+k/2-.5]]); a=cv2.warpAffine(im,M,(512,512),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=(104,116,124)); k=box[2]/256; M=np.array([[k,0,box[0]+k/2-.5],[0,k,box[1]+k/2-.5]]); z=cv2.warpAffine(cv2.GaussianBlur(m,(0,0),max(.5,k*.5)),M,(256,256),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP); n='%s_%d'%(film,f)
        cv2.imwrite(out+'/'+n+'.jpg',a,[cv2.IMWRITE_JPEG_QUALITY,93]); cv2.imwrite(out+'/'+n+'.png',np.clip((z-.5)*2*9*12+128,0,255).astype(np.uint8)); J[n]=dict(p=((P-np.array(box[:2]))/box[2]).round(5).tolist(),side=q['side'],q=1,box=box,size=[w,h],len=float(ln))
        if lite[f]: J[n]['lite']=((np.array([[x*w,y*h] for x,y,_ in lite[f]['p']])-np.array(box[:2]))/box[2]).round(5).tolist()
json.dump(J,open(out+'/labels_0.json','w')); print(len(J))

# writes the city of the kite game as pictures for the app:  python pack.py <folder for the pictures>     (after milao.py for din, shaam and raat)
# <time>_a = the sky, <time>_b = the city, <time>_c = the two nearest roofs. All three times lie exactly on each other. Prints where they belong on the screen
import numpy as np, sys, os
from PIL import Image
out=sys.argv[1]; K=1700; BOX=(-.35,.35,.58,1.06); SBOX=(-.35,.35,-.06,.86); T=('din','shaam','raat')
def crop(p):
    al=np.max([np.load(f'sky/{t}_{p}.npy',mmap_mode='r')[...,3] for t in T],0); r=np.where(al.max(1)>.02)[0]; return max(0,r[0]-2),min(al.shape[0],r[-1]+3)
rows={p:crop(p) for p in ('rest','near')}
def bleed(a):                          # colour runs a little beyond the edge, so that no dark rim shows when the picture is made smaller
    c,m=a[...,:3].copy(),a[...,3]; w=(m>.5).astype(np.float32); s=c*w[...,None]
    for _ in range(6):
        t=sum(np.roll(s,d,ax) for ax in (0,1) for d in (1,-1)); n=sum(np.roll(w,d,ax) for ax in (0,1) for d in (1,-1)); new=(w==0)&(n>0); s[new]=t[new]/n[new][:,None]; w[new]=1
    c[m<=.5]=s[m<=.5]*(w[m<=.5][:,None]>0); a=a.copy(); a[...,:3]=np.where((m>.5)[...,None],c,np.where((m>0.02)[...,None]&(w>0)[...,None],s,s)); return a
size=0
for t in T:
    s=np.load(f'sky/{t}_sky.npy'); rng=np.random.default_rng(3); s=s+(rng.random(s.shape)-.5)/255; im=Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)); w=round(.70*1100); h=round((SBOX[3]-SBOX[2])*1100); p=f'{out}/{t}_a.webp'; im.resize((w,h),Image.LANCZOS).save(p,quality=95,method=6); size+=os.path.getsize(p); print(p,(w,h),os.path.getsize(p)//1024)
    for part,l,q in (("rest","b",88),("near","c",86)):
        a=bleed(np.load(f'sky/{t}_{part}.npy')[slice(*rows[part])]); im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8),'RGBA'); p=f'{out}/{t}_{l}.webp'; im.save(p,quality=q,method=6,alpha_quality=90,exact=True); size+=os.path.getsize(p); print(p,im.size,os.path.getsize(p)//1024)
print('all',size//1024,'KB'); print('sky',SBOX); print('city',(BOX[0],BOX[1],*(round(BOX[2]+r/K,5) for r in rows['rest']))); print('near',(BOX[0],BOX[1],*(round(BOX[2]+r/K,5) for r in rows['near'])))

# joins the traced pieces of each Hindi letter into real pen strokes, in the order children learn them
import json, numpy as np, math
from PIL import Image, ImageDraw
RAW=json.load(open('hindi_raw.json'))
def d(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
class S(list): pass
def rev(p): return p[::-1]
def nearest(p,q): return min(range(len(p)),key=lambda i:d(p[i],q))
def join(*ps):
    out=list(ps[0]); 
    if len(ps)>1:                                       # first piece: turn it so that its end meets the second
        n=ps[1]; e=min(d(out[-1],n[0]),d(out[-1],n[-1])); s=min(d(out[0],n[0]),d(out[0],n[-1]))
        if s<e-3: out=out[::-1]
    for p in ps[1:]:
        p=list(p)
        if d(out[-1],p[-1])<d(out[-1],p[0]): p=p[::-1]
        out+= p[1:] if d(out[-1],p[0])<4 else p
    return out
def after(p,q): return p[nearest(p,q):]                # drop what comes before the point nearest to q
def before(p,q): return p[:nearest(p,q)+1]
def startat(loop,q):
    k=nearest(loop,q); return loop[k:-1]+loop[:k+1]
def L(n): return [None]+[ [tuple(x) for x in s] for s in RAW[n] ]
def ink(ch): pass
D={}
r=L('अ');  body=join(r[2],r[3]); D['अ']=[body,r[7],join(r[5],r[4]),r[6]]
for n in ('अं','अः'): r=L(n); D[n]=[join(r[2],r[3]),r[7],join(r[5],r[4]),r[6]]
r=L('आ');  D['आ']=[join(r[1],r[2]),after(r[3],r[2][0]),r[4],r[5],r[6]]
r=L('इ');  D['इ']=[join(r[2],r[1]),r[3]]
r=L('ई');  D['ई']=[join(r[2],r[1]),r[4],rev(r[3])]
r=L('उ');  D['उ']=[join(r[2],r[1]),r[3]]
r=L('ऊ');  D['ऊ']=[join(r[2],r[1]),after(r[3],r[1][0]),r[4]]
r=L('ऋ');  D['ऋ']=[rev(r[1]),r[2],r[3],r[4],r[5],r[6]]
r=L('ए');  D['ए']=[join(r[1],r[2]),r[3],r[4]]
r=L('ऐ');  D['ऐ']=[join(r[1],r[2]),r[4],r[5],r[3]]
r=L('ओ');  D['ओ']=[join(r[1],r[2]),after(r[3],r[2][0]),r[4],r[6],r[7],r[5]]
r=L('औ');  k=max(range(len(r[5])),key=lambda i:r[5][i][0]); D['औ']=[join(r[1],r[2]),after(r[3],r[2][0]),r[4],r[6],r[7],r[5][:k+1],rev(r[5][k:])]
for n in 'क ख ग ङ ज ञ ट ड ढ ण त थ द न प फ ब य र व'.split(): D[n]=L(n)[1:]
r=L('घ');  D['घ']=[join(r[1],r[2]),r[3],r[4]]
r=L('च');  D['च']=[join(before(r[1],r[2][0]),r[2]),r[3],r[4]]
r=L('छ');  D['छ']=[join(r[1],r[2]),r[3],r[4]]
r=L('झ');  D['झ']=[r[2],join(r[3],r[1]),r[4],r[5]]
r=L('ठ');  D['ठ']=[join(r[1],startat(r[2],r[1][-1])),r[3]]
r=L('ध');  D['ध']=[join(before(r[1],r[2][0]) if d(r[1][0],r[2][0])>d(r[1][-1],r[2][0]) else rev(after(r[1],r[2][0])),r[2]),r[3],r[4]]
r=L('भ');  D['भ']=[join(r[2],r[1],r[6]),join(r[4],r[3]),r[5]]
r=L('म');  D['म']=[join(r[2],r[1],r[3]),r[4],r[5]]
r=L('ल');  D['ल']=[join(r[1],r[3]),r[2],r[4]]
r=L('श');  D['श']=[join(r[2],r[5],r[1]),r[3],r[4]]
r=L('ष');  c=min(range(len(r[1])),key=lambda i:r[1][i][0]+r[1][i][1]); D['ष']=[rev(r[1][:c+1]),r[1][c:],r[2],r[3]]
r=L('स');  b=after(r[1],r[2][-1]); D['स']=[join(r[2],b),rev(before(r[1],r[2][-1])),r[3],r[4]]
r=L('ह');  D['ह']=[join(r[1],after(r[2],r[1][-1])),rev(before(r[2],r[1][-1])),r[3]]
r=L('क्ष'); D['क्ष']=[join(r[2],r[1]),r[3],r[7],join(r[5],r[4]),r[6]]
r=L('त्र'); D['त्र']=[join(rev(r[1]),r[2]),r[3],r[4]]
r=L('ज्ञ'); D['ज्ञ']=[join(r[2],r[1]),r[3],r[4],r[5]]
# dots, found in the drawing itself
from scipy import ndimage
names={v:int(k) for k,v in json.load(open('names.json')).items()}
DOTS={}
for n in ('अं','अः','ङ'):
    im=np.array(Image.open(f"h{names[n]}.png").convert('L'))<150; lab,c=ndimage.label(im); o=ndimage.find_objects(lab)
    dots=[((b[1].start+b[1].stop)/2,(b[0].start+b[0].stop)/2) for b in o if b[0].stop-b[0].start<45 and b[1].stop-b[1].start<45]; DOTS[n]=dots
    for q in sorted(dots,key=lambda q:q[1]): D[n].append([q,(q[0]+.1,q[1])])
print('dots',DOTS)
def resample(p,step=11):
    p=np.array(p,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; k=np.r_[True,np.diff(s)>1e-6]; p=p[k]; s=s[k]
    if len(p)<2: return p
    u=(p[-1]-p[0])/max(1e-6,np.hypot(*(p[-1]-p[0]))); w=p-p[0]; dev=np.abs(w[:,0]*u[1]-w[:,1]*u[0]).max() if np.hypot(*(p[-1]-p[0]))>1 else 9
    n=2 if dev<1.6 else max(3,int(round(s[-1]/step))+1); t=np.linspace(0,s[-1],n); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def calm(p,k=2):
    q=np.array(p,float)
    for _ in range(k):
        r=q.copy(); r[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4; q=r
    return q
if __name__=='__main__':
    order="अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ".split()
    out={}; cols=13; sz=146; rows=math.ceil(len(order)/cols); sheet=Image.new('RGB',(cols*sz,rows*sz),(14,18,24)); dr=ImageDraw.Draw(sheet)
    C=[(255,90,90),(255,200,60),(90,230,120),(80,190,255),(200,130,255),(255,130,210),(180,255,240),(255,255,255)]
    for i,n in enumerate(order):
        st=[]
        for s in D[n]:
            q=resample(s) if len(s)>2 or d(s[0],s[-1])>2 else np.array(s[:1],float)
            if len(q)>4: q=resample(calm(resample(s,6),3))
            st.append(q)
        a=np.concatenate(st); lo=a.min(0); hi=a.max(0); st=[(q-lo)*.25 for q in st]      # 520 px letters -> about 100 units tall
        out[n]=[[c for p in s for c in (round(float(p[0]),1),round(float(p[1]),1))] for s in st]
        k=(sz-40)/max((hi-lo).max()*.25,1); ox=(i%cols)*sz+20; oy=(i//cols)*sz+22
        for j,s in enumerate(st):
            p=[(ox+x*k,oy+y*k) for x,y in s]
            if len(p)>1: dr.line(p,fill=C[j%8],width=4)
            x,y=p[0]; dr.ellipse((x-5,y-5,x+5,y+5),fill=C[j%8]); dr.text((x+6,y-11),str(j+1),fill=(255,255,255))
    sheet.save('sheet2.png'); json.dump(out,open('hindi.json','w'),ensure_ascii=False,separators=(',',':')); import os; print(len(out),'letters',os.path.getsize('hindi.json'),'bytes')

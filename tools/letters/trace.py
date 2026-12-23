import json, numpy as np, math, sys
from PIL import Image, ImageDraw
from skimage.morphology import skeletonize
from collections import defaultdict
names={int(k):v for k,v in json.load(open('names.json')).items()}
N8=[(-1,-1),(0,-1),(1,-1),(-1,0),(1,0),(-1,1),(0,1),(1,1)]
def runs(v,gap,minlen):
    out=[]; s=None; last=None
    for i in v:
        if s is None: s=last=i
        elif i-last<=gap: last=i
        else:
            if last-s>=minlen: out.append((s,last))
            s=last=i
    if s is not None and last-s>=minlen: out.append((s,last))
    return out
def edges_of(S):
    S=set(S); nb=lambda p:[(p[0]+a,p[1]+b) for a,b in N8 if (p[0]+a,p[1]+b) in S]
    node=set(p for p in S if len(nb(p))!=2)
    # corners of the skeleton look like junctions; keep only real ones (3+ separate arms) and ends
    lab={}; clusters=[]
    for p in node:
        if p in lab: continue
        st=[p]; lab[p]=len(clusters); c=[p]
        while st:
            q=st.pop()
            for r in nb(q):
                if r in node and r not in lab: lab[r]=len(clusters); st.append(r); c.append(r)
        clusters.append(c)
    cen=[np.mean(c,0) for c in clusters]; E=[]; used=set()
    for i,c in enumerate(clusters):
        for p in c:
            for q in nb(p):
                if q in node or q in used: continue
                path=[q]; used.add(q); prev=p; cur=q; end=None
                while True:
                    nx=[r for r in nb(cur) if r!=prev and r not in used]
                    hit=[r for r in nb(cur) if r in node and not (r in c and len(path)<3)]
                    if hit: end=lab[hit[0]]; break
                    nx=[r for r in nx if r not in node]
                    if not nx: break
                    prev,cur=cur,nx[0]; used.add(cur); path.append(cur)
                E.append((i,end,path))
    loose=[p for p in S if p not in used and p not in node]; seen=set(); loops=[]
    for p in sorted(loose,key=lambda p:(p[1],p[0])):
        if p in seen: continue
        path=[p]; seen.add(p); cur=p
        while True:
            nx=[r for r in nb(cur) if r not in seen]
            if not nx: break
            cur=nx[0]; seen.add(cur); path.append(cur)
        if len(path)>20: loops.append(path+[p])
    return cen,E,loops
def strokes_of(S):
    cen,E,loops=edges_of(S)
    deg=defaultdict(int)
    for a,b,p in E: deg[a]+=1; deg[b]+=1 if b is not None else 0
    E=[e for e in E if not (len(e[2])<13 and (e[1] is None or deg[e[0]]==1 or deg[e[1]]==1))]
    inc=defaultdict(list)
    for i,(a,b,p) in enumerate(E):
        inc[a].append((i,0)); 
        if b is not None: inc[b].append((i,1))
    def d(i,side):
        p=E[i][2]; q=p if side==0 else p[::-1]; k=min(len(q)-1,16); v=np.subtract(q[k],q[0] if len(q)<6 else q[1]).astype(float); return v/(np.linalg.norm(v)+1e-9)
    link={}
    for n,l in inc.items():
        c=[(float(np.dot(d(*x),d(*y))),x,y) for i,x in enumerate(l) for y in l[i+1:]]
        for s,x,y in sorted(c,key=lambda z:z[0]):
            if s<(-.35 if len(l)>2 else .9) and x not in link and y not in link: link[x]=y; link[y]=x
    done=set(); out=[]
    def walk(i,side):
        path=[]; 
        while True:
            if i in done: return path,True
            done.add(i); a,b,p=E[i]; seg=[tuple(cen[a])]+list(p)+([tuple(cen[b])] if b is not None else [])
            path+= seg if side==0 else seg[::-1]
            nx=link.get((i,1-side)); 
            if nx is None: return path,False
            i,side=nx
    for i in range(len(E)):
        for side in (0,1):
            if i not in done and (i,side) not in link: out.append(walk(i,side)[0])
    for i in range(len(E)):
        if i not in done: out.append(walk(i,0)[0])
    return out+loops
def smooth(p,k=5):
    p=np.array(p,float); closed=np.hypot(*(p[0]-p[-1]))<4 and len(p)>40
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; keep=np.r_[True,np.diff(L)>1e-6]; p=p[keep]; L=L[keep]
    n=max(3,int(L[-1]/7)); t=np.linspace(0,L[-1],n); q=np.c_[np.interp(t,L,p[:,0]),np.interp(t,L,p[:,1])]
    for _ in range(k):
        r=q.copy(); r[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
        if closed: r[0]=r[-1]=(q[-2]+2*q[0]+q[1])/4
        q=r
    return q
def letter(i):
    im=np.array(Image.open(f'h{i}.png').convert('L'))<150; sk=skeletonize(im); ys,xs=np.nonzero(sk)
    S=set(zip(xs.tolist(),ys.tolist())); H0=ys.max()-ys.min()
    # the top line
    best=(0,None)
    for y in range(ys.min(),ys.min()+int(H0*.6)):
        r=runs(sorted(x for x,yy in S if abs(yy-y)<=1),6,40); l=sum(b-a for a,b in r)
        if l>best[0]+2: best=(l,y)
    y0=best[1]; top=runs(sorted(x for x,yy in S if abs(yy-y0)<=2),9,45)
    S={p for p in S if not (abs(p[1]-y0)<=4 and any(a-6<=p[0]<=b+6 for a,b in top))}
    bot=max(y for x,y in S); H=bot-y0; bars=[]
    cols=defaultdict(list)
    for x,y in S: cols[x].append(y)
    x=min(cols); xm=max(cols)
    while x<=xm:
        ysx=sorted({y for k in (-2,-1,0,1,2) for y in cols.get(x+k,[])}); r=runs(ysx,5,int(H*.62))
        if r:
            c=[]; k=x
            while k<=x+6: c+= [k]*len([y for y in cols.get(k,[]) if r[0][0]<=y<=r[0][1]]); k+=1
            xc=int(round(np.mean(c))); a,b=r[0]; bars.append((xc,min(a,y0) if a-y0<12 else a,b)); S={p for p in S if not (abs(p[0]-xc)<=4 and a-4<=p[1]<=b+4)}; cols=defaultdict(list)
            for X,Y in S: cols[X].append(Y)
            x+=8
        else: x+=1
    body=[smooth(s) for s in strokes_of(S) if len(s)>=16]
    for q in body:                                       # let the ends touch the lines they grow from
        for e in (0,-1):
            for xc,a,b in bars:
                if abs(q[e][0]-xc)<13 and a-6<q[e][1]<b+6: q[e][0]=xc
            if abs(q[e][1]-y0)<13 and any(a-6<=q[e][0]<=b+6 for a,b in top): q[e][1]=y0
    def orient(q):
        if np.hypot(*(q[0]-q[-1]))<12: 
            k=int(np.argmin(q[:,1]+q[:,0]*.3)); q=np.r_[q[k:-1],q[:k+1]]; return q
        a,b=q[0],q[-1]; 
        if (b[1]<a[1]-H*.10) or (abs(b[1]-a[1])<=H*.10 and b[0]<a[0]): q=q[::-1]
        return q
    body=[orient(q) for q in body]
    items=[(float(np.mean(q[:,0])),0,q) for q in body]+[(x,1,np.array([[x,a],[x,b]],float)) for x,a,b in bars]
    items.sort(key=lambda z:z[0]+(20 if z[1] else 0))
    st=[z[2] for z in items]+[np.array([[a,y0],[b,y0]],float) for a,b in top]
    return st,(y0,bot)
if __name__=='__main__':
    out={}; cols=10; sz=190; rows=math.ceil(len(names)/cols); sheet=Image.new('RGB',(cols*sz,rows*sz),(14,18,24)); dr=ImageDraw.Draw(sheet)
    C=[(255,90,90),(255,200,60),(90,230,120),(80,190,255),(200,130,255),(255,130,210),(180,255,240),(255,255,255)]
    for i,n in names.items():
        st,(y0,bot)=letter(i); out[n]=[[[round(float(x),1),round(float(y),1)] for x,y in s] for s in st]
        allp=np.concatenate(st); lo=allp.min(0); hi=allp.max(0); k=(sz-44)/max(hi-lo); ox=(i%cols)*sz+22; oy=(i//cols)*sz+22
        for j,s in enumerate(st):
            p=[(ox+(x-lo[0])*k,oy+(y-lo[1])*k) for x,y in s]; dr.line(p,fill=C[j%8],width=5); x,y=p[0]; dr.ellipse((x-6,y-6,x+6,y+6),fill=C[j%8]); dr.text((x+7,y-12),str(j+1),fill=(255,255,255))
        dr.text((ox-18,oy-20),str(i),fill=(120,140,160))
    sheet.save('sheet.png'); json.dump(out,open('hindi_raw.json','w'),ensure_ascii=False); print({n:len(s) for n,s in out.items()})

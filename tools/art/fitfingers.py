# Works out the formulas in js/engine/signs.js (fingers) that say whether a finger is stretched, from many sightings of the tracker whose truth is known.
# python fitfingers.py all.json     all.json: [{"k":"three_back_0_38","o":"01110","p":[21 points in the picture],"w":[21 points in space]}, ...], o = thumb, first, middle, ring, little finger
# The sightings come from tools/fingers.js (stills of hand_views.py) and POINTS=file.json tools/counts.js (films of mkginti.py). Sightings with the same k up to the last space are one view and share its weight.
import json, sys, itertools, numpy as np
A=json.load(open(sys.argv[1])); K=[5,9,13,17]; norm=np.linalg.norm
def ang(a,b): return float(np.degrees(np.arccos(np.clip(a @ b/(norm(a)*norm(b)+1e-12),-1,1))))
def unit(a): return a/(norm(a)+1e-9)
def thumb(s):
    p,w=np.array(s['p'],float),np.array(s['w'],float); L3=np.mean([norm(w[0]-w[k]) for k in K]); L2=np.mean([norm(p[0]-p[k]) for k in K]); a2,a3=unit(p[5]-p[17]),unit(w[5]-w[17])
    return dict(out2=float((p[4]-p[5]) @ a2)/L2,out3=float((w[4]-w[5]) @ a3)/L3,low=norm(w[4]-w[6])/L3,ratio=min(3,norm(w[4]-w[17])/(norm(w[2]-w[17])+1e-9)),past2=float((p[4]-p[2]) @ a2)/L2,past3=float((w[4]-w[2]) @ a3)/L3)
def finger(s,i):
    p,w,k=np.array(s['p'],float),np.array(s['w'],float),K[i]; L3=np.mean([norm(w[0]-w[j]) for j in K]); L2=np.mean([norm(p[0]-p[j]) for j in K]); ax,a3=unit(p[k]-p[0]),unit(w[k]-w[0]); j=k-4 if i else k+4; q=p[k+3]-p[k]
    f=dict(far=float(q @ ax)/L2,far3=float((w[k+3]-w[k]) @ a3)/L3,deep=norm(w[0]-w[k+3])/(norm(w[0]-w[k])+1e-9),root=ang(w[k]-w[0],w[k+1]-w[k])/50,len2=sum(norm(p[k+m+1]-p[k+m]) for m in range(3))/L2,gap=(norm(p[k+3]-p[j+3])+norm(p[k+2]-p[j+2]))/2/L2,side=abs(ax[0]*q[1]-ax[1]*q[0])/L2)
    f['less']=f['far']-float((p[j+3]-p[j]) @ unit(p[j]-p[0]))/L2; return f
view=[s['k'].rsplit(' ',1)[0] for s in A]; G=sorted(set(view)); gi=np.array([G.index(v) for v in view]); wt=1/np.sqrt(np.bincount(gi)[gi])
def fit(X,y,w,reg=.02):
    m,s=X.mean(0),X.std(0)+1e-9; Z=np.c_[(X-m)/s,np.ones(len(X))]; b=np.zeros(Z.shape[1])
    for _ in range(30):
        q=1/(1+np.exp(-np.clip(Z @ b,-30,30))); g=Z.T @ (w*(q-y))+reg*len(G)*np.r_[b[:-1],0]; H=(Z*(w*q*(1-q)+1e-9)[:,None]).T @ Z+reg*len(G)*np.diag(np.r_[np.ones(len(b)-1),1e-9]); st=np.linalg.solve(H,g); b-=st
        if np.abs(st).max()<1e-6: break
    return m,s,b
def tried(X,y,folds=10):                     # every view is judged by a formula that never saw it
    r=np.zeros(len(y)); f=np.random.default_rng(1).integers(0,folds,len(G))[gi]
    for k in range(folds): t=f==k; m,s,b=fit(X[~t],y[~t],wt[~t]); r[t]=np.c_[(X[t]-m)/s,np.ones(t.sum())] @ b
    return (wt*((r>0)==y)).sum()/wt.sum()
for i,name in enumerate(['thumb','first','middle','ring','little']):
    F=[thumb(s) if i==0 else finger(s,i-1) for s in A]; names=list(F[0]); X=np.array([[f[n] for n in names] for f in F]); y=np.array([int(s['o'][i]) for s in A])
    best=sorted(((tried(X[:,list(c)],y),c) for n in (1,2,3) for c in itertools.combinations(range(len(names)),n)),reverse=True)[:4]; c=list(best[0][1]); m,s,b=fit(X[:,c],y,wt)
    print(f'{name:7}',' + '.join(f'{b[j]/s[j]:.2f}*{names[c[j]]}' for j in range(len(c))),f'{b[-1]-(b[:-1]*m/s).sum():+.2f}   right {best[0][0]:.3f}   next best:',', '.join(f"{a:.3f} {'/'.join(names[j] for j in q)}" for a,q in best[1:]))

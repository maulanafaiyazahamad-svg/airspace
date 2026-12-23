# The hand as a net: every corner knows which bones it follows, so that a design painted on the template lies on any real hand.
# writes assets/khel/haath.json: grid step, corners (x, y, how far inside), what they follow, triangles
import json
from pen import *
HAATH=HERE+'../../assets/khel/haath.json'
STEP=20; GX=np.arange(X0,X1+1,STEP); GY=np.arange(Y0,Y1+1,STEP)
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
FING=[(5,6,7,8),(9,10,11,12),(13,14,15,16),(17,18,19,20)]; THUMB=(2,3,4)
BONES=[(2,3),(3,4)]+[(f[k],f[k+1]) for f in FING for k in range(3)]+[(0,-1)]              # the last one is the forearm; 0..13 fingers, 14 forearm ; -1 in the weights = palm
CTRL=[0,1,2,5,9,13,17]; EXTRA=[(412,720),(568,720)]                                       # the palm follows these points of the hand, and two that lie on the forearm
C=np.array([P[i] for i in CTRL]+EXTRA,float)
def tps(C):
    """thin plate spline: every place of the palm is a fixed mixture of the points it follows"""
    n=len(C); U=lambda r2:np.where(r2>0,r2*np.log(np.maximum(r2,1e-9)),0); D=((C[:,None]-C[None])**2).sum(2)/1e4; A=np.zeros((n+3,n+3)); A[:n,:n]=U(D)+np.eye(n)*.02; Q=np.c_[np.ones(n),C/100]; A[:n,n:]=Q; A[n:,:n]=Q.T; I=np.linalg.inv(A)[:, :n]
    return lambda q:np.concatenate([U(((q[:,None]-C[None])**2).sum(2)/1e4),np.ones((len(q),1)),q/100],1)@I
W=tps(C)
def along(q,chain):
    """place on a finger: how far along its bones, how far beside them"""
    best=None; s=0.
    for k in range(len(chain)-1):
        a,b=P[chain[k]],P[chain[k+1]]; d=b-a; L=np.hypot(*d); u=((q-a)@d)/L; last=k==len(chain)-2; c=max(0,u) if last else min(L,max(0,u)); c=c if k else (u if u<0 else c); m=np.hypot(*(q-a-d/L*(c if k or u>=0 else u))); 
        if best is None or m<best[1]: best=(s+(c if not (k==0 and u<0) else u),m,k)
        s+=L
    return best
def root(chain,thumb):
    return (.18 if thumb else .42)*np.hypot(*(P[chain[1]]-P[chain[0]]))
def weights(q,part):
    """[(bone, share), ...]; bone -1 = palm"""
    if part<0:                                                                          # palm and forearm
        k=float(smooth(640,700,q[1])); return [(-1,1-k),(14,k)]
    thumb=part==4; ch=THUMB if thumb else FING[part]; t,m,_=along(q,ch); r=root(ch,thumb); b0=0 if thumb else 2+part*3; o=float(smooth(r-26,r+16,t)); w=[(-1,1-o)]; s=0.; left=o
    for k in range(len(ch)-1):
        L=np.hypot(*(P[ch[k+1]]-P[ch[k]])); s+=L; n=float(smooth(s-13,s+13,t)) if k<len(ch)-2 else 0.; w.append((b0+k,left*(1-n))); left*=n
    return w
def part_of(q):
    """which finger a cell belongs to: beyond the root of one, and nearest to it"""
    best=(-1,1e9)
    for f in range(5):
        ch=THUMB if f==4 else FING[f]; t,m,_=along(q,ch); r=root(ch,f==4)
        if t>r-34 and m<best[1] and m<46: best=(f,m)
    return best[0]
node={}; V=[]; T=[]; edge=nd.gaussian_filter(EDGE,2)
def vert(part,i,j):
    k=(part,i,j)
    if k not in node: node[k]=len(V); V.append((float(GX[i]),float(GY[j]),part))
    return node[k]
cells={}
for j in range(len(GY)-1):
    for i in range(len(GX)-1):
        x0,y0=GX[i],GY[j]; box=EDGE[max(0,y0-10):y0+STEP+10,max(0,x0-10):x0+STEP+10]
        if box.size==0 or box.max()<0: continue
        p=part_of(np.array([x0+STEP/2,y0+STEP/2]))
        if p<0 and y0<300: continue
        a,b,c,d=vert(p,i,j),vert(p,i+1,j),vert(p,i,j+1),vert(p,i+1,j+1); T+=[a,b,c,b,d,c]; cells[f'{i},{j}']=[a,b,c,d]
V=np.array(V); Q=V[:,:2]; M=W(Q); infl=[weights(np.array([x,y]),int(p)) for x,y,p in V]
# where the app looks for the edge of the hand (js/engine/outline.js): across a finger at a share of the way between two points, and beyond its tip; edges = distance from the line between the points
def edge_at(c,d,most=80):
    k=0.
    while k<most and inside(*(c+d*k))>0: k+=.25
    return round(k,1)
ROWS=10; SC=[]
for f in range(5):
    ch=[2,3,4] if f==4 else list(FING[f]); L=[float(np.hypot(*(P[y]-P[x]))) for x,y in zip(ch,ch[1:])]; total=sum(L); s0=L[0]*(.22 if f==4 else .60); rows=[]
    for j in range(ROWS):
        s=s0+(total-2-s0)*j/(ROWS-1); i=0
        while i<len(L)-1 and s>L[i]: s-=L[i]; i+=1
        x,y=ch[i],ch[i+1]; d=(P[y]-P[x])/L[i]; n=np.array([-d[1],d[0]]); c=P[x]+d*s; rows.append([x,y,round(s/L[i],3),edge_at(c,-n),edge_at(c,n)])
    SC.append(rows)
TIP=[]
for f in range(5):
    a,b=(3,4) if f==4 else FING[f][2:]; d=(P[b]-P[a])/np.hypot(*(P[b]-P[a])); TIP.append(edge_at(P[b],d))
ARMS=[]
for y in (0,55,115,190,280): c=np.array([490.,650.+y]); ARMS.append([y,edge_at(c,np.array([-1.,0]),150),edge_at(c,np.array([1.,0]),150)])
print('across',SC,'tips',TIP,'arm',ARMS)
out=dict(scans=SC,tips=TIP,arms=ARMS,step=STEP,x0=X0,y0=Y0,x1=X1,y1=Y1,cols=len(GX)-1,p=[[round(float(v),1) for v in q] for q in P],ctrl=CTRL,extra=EXTRA,bones=[list(b) for b in BONES],
    v=[int(v) for q in Q for v in q],edge=[int(np.clip(nd.map_coordinates(edge,[[q[1]],[q[0]]],order=1,mode='nearest')[0]*4+100,0,255)) for q in Q],tri=T,
    w=[[[b,round(s,3)] for b,s in w if s>.004] for w in infl],palm=[[round(float(v),4) for v in m] if any(b==-1 and s>.004 for b,s in w) else 0 for m,w in zip(M,infl)],cells=cells)
json.dump(out,open(HAATH,'w'),separators=(',',':')); import os; print(len(V),'corners',len(T)//3,'triangles',os.path.getsize(HAATH)//1024,'KB','sum of weights',{round(sum(s for _,s in w),2) for w in infl},'palm rows sum',round(float(M.sum(1).min()),3),round(float(M.sum(1).max()),3))
if __name__=='__main__':
    from PIL import ImageDraw
    im=Image.fromarray((np.clip(hand_picture('palm'),0,1)*255).astype(np.uint8)).resize((K*2,TALL*2)); dr=ImageDraw.Draw(im); col=[(255,90,90),(90,220,90),(90,140,255),(240,200,60),(230,90,240),(240,240,240)]
    for k in range(0,len(T),3): t=T[k:k+3]; p=int(V[t[0]][2]); dr.polygon([tuple(V[i][:2]*2) for i in t],outline=col[p])
    im.crop((X0*2-40,0,X1*2+40,Y1*2)).resize((640,1060)).save(OUT+'net.png'); print(OUT+'net.png')

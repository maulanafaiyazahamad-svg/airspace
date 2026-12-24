# Takes the right hand with its arm out of the MakeHuman body (CC0, npm package ara3d-data) and saves it as hand.npz, in the hand's own measure:
# the wrist at 0, y to the first joint of the middle finger (1 long), x to the side of the little finger, z out of the back of the hand.
#   npm pack ara3d-data@1.4.0 ; unpack it into a folder of its own ; python -I take.py <that folder>/package/assets
import sys, os, json, struct, gzip, numpy as np
KIND={'Uint32Array':np.uint32,'Uint16Array':np.uint16,'Uint8Array':np.uint8,'Int8Array':np.int8,'Int16Array':np.int16,'Int32Array':np.int32,'Float32Array':np.float32}
def load(f):                                             # a pack: 4 letters, how long the list is, the list (JSON), all numbers
    b=gzip.decompress(open(f,'rb').read()); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); d=b[8+n:]
    return h['meta'],{a['name']:np.frombuffer(d,KIND[a['type']],a['length'],a['offset']) for a in h['arrays']},h
D=sys.argv[1]
m,A,h=load(D+'/base.pack'); P=A['positions'].reshape(-1,3).astype(float).copy(); F=A['faceVerts'].reshape(-1,4); U=A['faceUVs'].reshape(-1,4); uv=A['uvs'].reshape(-1,2); names=[b['name'] for b in m['bones']]
# shapes that are added: how much of which
T,TA,_=load(D+'/targets.pack'); SHAPES={}
for a in sys.argv[2:]: k,v=a.split('='); SHAPES[k]=float(v)
def target(k):
    o,n,s=T['targets'][k]; i=TA['idx'][o:o+n]; q=[((TA[c+'lo'][o:o+n].astype(np.uint16)|(TA[c+'hi'][o:o+n].astype(np.uint16)<<8)).astype(np.uint16).view(np.int16))*s for c in 'xyz']; return i,np.stack(q,1)
for k,v in SHAPES.items(): i,d=target(k); print(k,len(i),np.abs(d).max()); np.add.at(P,i,d*v) if h['meta'].get('delta') else P.__setitem__(i,P[i]+d*v)
BONES=['palm']+[f'f{f}{j}' for f in range(1,6) for j in range(1,4)]+['arm']; ID={b:i for i,b in enumerate(BONES)}; to={}
for i,n in enumerate(names):
    if not n.endswith('.R'): continue
    n=n[:-2]
    if n.startswith('finger'): to[i]=ID['f'+n[6]+n[8]]
    elif n.startswith('metacarpal') or n=='wrist': to[i]=ID['palm']
    elif n in ('lowerarm01','lowerarm02'): to[i]=ID['arm']
off=A['wOff']; B=A['wBone']; V=A['wVal']; W=np.zeros((len(P),len(BONES)))
for v in range(len(P)):
    for k in range(off[v],off[v+1]):
        if B[k] in to: W[v,to[B[k]]]+=V[k]
J=lambda n,e:P[m['joints'][f'{n}.R____{e}']].mean(0)
wrist=J('wrist','head'); y=J('finger3-1','head')-wrist; K=np.linalg.norm(y); y/=K; x=J('finger5-1','head')-J('finger2-1','head'); x-=y*(x@y); x/=np.linalg.norm(x); z=np.cross(x,y); R=np.stack([x,y,z]); go=lambda p:(p-wrist)@R.T/K
keep=W.sum(1)>.55; f=[i for i in range(len(F)) if keep[F[i]].all()]; Q=go(P)
f=[i for i in f if (Q[F[i]][:,1]>-2.3).all()]; ids=np.unique(F[f]); new=-np.ones(len(P),int); new[ids]=range(len(ids)); w=W[ids]; w/=w.sum(1,keepdims=True)
joints={'palm':go(wrist),'arm':go(J('lowerarm01','head')),'elbow':go(J('lowerarm01','head'))}
for a in range(1,6):
    for b in range(1,4): joints[f'f{a}{b}']=go(J(f'finger{a}-{b}','head'))
    joints[f'f{a}4']=go(J(f'finger{a}-3','tail'))
print('verts',len(ids),'faces',len(f),'K',K); [print(k,v.round(3)) for k,v in joints.items()]
print('box',Q[ids].min(0).round(2),Q[ids].max(0).round(2))
np.savez_compressed(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hand.npz'),P=Q[ids],F=new[F[f]],UV=uv,U=U[f],W=w,bones=np.array(BONES),jn=np.array(list(joints)),jp=np.array(list(joints.values())))

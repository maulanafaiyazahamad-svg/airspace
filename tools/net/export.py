# export.py <net.pt> <learned.bin> [test.json]: the numbers as half floats, the batch norm worked into them
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
import json,struct,numpy as np
import torch; from net import *
def export(ck,out):
    s={k:v.double().numpy() for k,v in ck['net'].items()}; L={}; blob=[]; at=0
    def put(n,a):
        nonlocal at
        a=np.asarray(a); f=a.astype(np.float16); assert np.isfinite(f).all(),n; L[n]=[at,list(a.shape)]; blob.append(f.reshape(-1)); at+=f.size
    def bn(w,p,bias=None):
        g=s[p+'.weight']/np.sqrt(s[p+'.running_var']+1e-5); return w*g.reshape(-1,1,1,1),s[p+'.bias']-s[p+'.running_mean']*g
    def cb(name,p): w,b=bn(s[p+'.0.weight'],p+'.1'); put(name+'.w',w); put(name+'.b',b)
    def sep(name,p):
        w,b=bn(s[p+'.pw.weight'],p+'.bn'); d=s[p+'.dw.weight']; z=np.abs(d).reshape(len(d),-1).max(1)+1e-9; put(name+'.dw',(d/z[:,None,None,None])[:,0]); put(name+'.pw',w*z.reshape(1,-1,1,1)); put(name+'.b',b)
    cb('stem','stem')
    for i in range(ck['n'][0]): sep('e1.%d'%i,'e1.%d'%i)
    sep('d2','d2')
    for i in range(ck['n'][1]): sep('e2.%d'%i,'e2.%d'%i)
    sep('d3','d3')
    for i in range(ck['n'][2]): sep('e3.%d'%i,'e3.%d'%i)
    cb('u2','u2'); sep('f2','f2'); cb('u1','u1'); sep('f1','f1'); put('head.w',s['head.weight']); put('head.b',s['head.bias']); put('r1.w',s['r1.weight']); put('r1.b',s['r1.bias']); put('r2.w',s['r2.weight'][0]); put('r2.b',s['r2.bias'])
    h=json.dumps(dict(w=list(ck['w']),n=list(ck['n']),layers=L),separators=(',',':')).encode(); h+=b' '*((-(4+len(h)))%4); open(out,'wb').write(struct.pack('<I',len(h))+h+np.concatenate(blob).astype('<f2').tobytes()); return sum(b.size for b in blob)
if __name__=='__main__':
    ck=torch.load(sys.argv[1],weights_only=False); n=export(ck,sys.argv[2]); import os; print(n,'numbers',os.path.getsize(sys.argv[2]),'bytes')

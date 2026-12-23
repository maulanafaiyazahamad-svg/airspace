import sys, glob, os, time, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
H=os.path.expanduser('~/.cache/huggingface/hub/'); M=glob.glob(H+'**/onnx/model.onnx',recursive=True)[0]; V={os.path.basename(x)[:-4]:x for x in glob.glob(H+'**/voices/*.bin',recursive=True)}
# the package wants one file with every voice in it
if not os.path.exists('voices.npz'): np.savez('voices.npz',**{k:np.fromfile(p,dtype=np.float32).reshape(-1,1,256) for k,p in V.items()})
os.path.exists('voices.bin') or os.link('voices.npz','voices.bin')
k=Kokoro(M,'voices.bin')
def say(text,voice='hf_alpha',speed=.92): a,sr=k.create(text,voice=voice,speed=speed,lang='hi'); return a,sr
if __name__=='__main__':
    T=["ए फ़ॉर ऐपल","बी फ़ॉर बॉल","अ से अनार","आ से आम","शाबाश! बहुत बढ़िया!","एक, दो, तीन!"]; os.makedirs('t',exist_ok=True)
    for v in ('hf_alpha','hf_beta','hm_omega'):
        t=time.time()
        for i,x in enumerate(T): a,sr=say(x,v); sf.write(f't/{v}_{i}.wav',a,sr)
        print(v,round(time.time()-t,1),'s')

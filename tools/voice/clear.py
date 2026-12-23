# Single words come out blurred at the start. Said after "yah dekho" they are clear, so say that first and cut it off.
# Where to cut: every short pause near the end of the lead is tried, and a speech recogniser says which rest is the word.
# python clear.py <pack> : writes w/<pack>/clear/<id>.wav , which pack.py takes instead of speaking the line itself
import sys, os, warnings, difflib; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from say import k
from scipy.signal import resample_poly
from words import PACKS
VOICE='hf_beta'; LEAD='यह देखो।'; ph=lambda t:k.tokenizer.phonemize(t,'hi')
def speak(p,speed): a,sr=k.create(p,voice=VOICE,speed=speed,lang='hi',is_phonemes=True); return np.asarray(a,np.float32),sr
def cuts(a,sr,L):
    k0=L/(.9*sr)
    w=int(.010*sr); e=np.convolve(np.abs(a),np.ones(w)/w,'same'); low=e<max(.003,e.max()*.05); out=[]; s=None
    for i in range(int(L*.7),min(len(a)-int(.2*sr),int(L*1.5))):
        if low[i] and s is None: s=i
        if s is not None and not low[i]:
            if i-s>.008*sr: out.append(i)
            s=None
    near=[i for i in out if .8*sr*k0<i<1.0*sr*k0]
    if near: return near+[i for i in out if i not in near]
    return [int(j+np.argmin(e[j:j+int(.03*sr)])) for j in (int(f*sr*k0) for f in (.80,.84,.88,.92,.96))]           # no pause before s and n: try the usual places
if __name__=='__main__':
    from faster_whisper import WhisperModel
    m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2); name=sys.argv[1]; part=[int(x) for x in sys.argv[2].split('/')] if len(sys.argv)>2 else [0,1]; os.makedirs(f'w/{name}/clear',exist_ok=True)
    def hear(a,sr):
        b=np.concatenate([np.zeros(4000,np.float32),resample_poly(a,2,3).astype(np.float32),np.zeros(6000,np.float32)]); s,_=m.transcribe(b,language='hi',beam_size=2,without_timestamps=True); return ' '.join(x.text for x in s).strip()
    words=[(i,t) for i,t in PACKS[name].items() if ' ' not in t and (len(sys.argv)<4 or i in sys.argv[3].split(','))][part[0]::part[1]]
    for i,t in words:
        want=ph(t.rstrip('!')); best=(-1,)
        for speed in (.9,.82):
            x,sr=speak(ph(LEAD),speed); L=np.where(np.abs(x)>np.abs(x).max()*.03)[0][-1]; a,sr=speak(ph(LEAD)+' '+ph(t),speed)
            for c in cuts(a,sr,L)[:5]:
                z=a[max(0,c-int(.03*sr)):].copy(); n=int(.012*sr); z[:n]*=np.linspace(0,1,n); h=hear(z,sr); r=difflib.SequenceMatcher(None,want,ph(h) if h else '').ratio()
                if r>best[0]+.02: best=(r,h,z,speed,round(c/sr,2),round(len(z)/sr,2))
            if best[0]>.93: break
        sf.write(f'w/{name}/clear/{i}.wav',best[2],sr); print(i,t,'>',best[1],round(best[0],2),best[3:],flush=True)

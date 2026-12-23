# How easily is the name of a letter taken for another one? The recogniser may only choose between the names of the pack.
# python rank.py <pack> [folder with the wavs, default w/<pack>/clear] [id,id,...]
import sys, os, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, ctranslate2
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from words import PACKS
name=sys.argv[1]; folder=sys.argv[2] if len(sys.argv)>2 and sys.argv[2] else f'w/{name}/clear'; only=sys.argv[3].split(',') if len(sys.argv)>3 else None
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2); tok=Tokenizer(m.hf_tokenizer,True,task='transcribe',language='hi')
P={i:t for i,t in PACKS[name].items() if i!='?'}; ids=list(P); T=[tok.encode(' '+P[i]+' कहाँ है?') for i in ids]
loud=lambda z:z*(.12/np.sqrt(np.mean(z[np.abs(z)>.01]**2)))
def rank(z,tail=None):
    a=np.concatenate([np.zeros(6000,np.float32),loud(z),np.zeros(int(.13*24000),np.float32),loud(tail),np.zeros(9000,np.float32)]); b=resample_poly(a,2,3).astype(np.float32)
    f=m.feature_extractor(b); f=f[:,:3000]; f=np.pad(f,((0,0),(0,3000-f.shape[1]))); e=np.array(m.encode(f)); S=[]
    for k in range(0,len(T),13):
        t=T[k:k+13]; r=m.model.align(ctranslate2.StorageView.from_array(np.ascontiguousarray(np.repeat(e,len(t),0))),list(tok.sot_sequence)+[tok.no_timestamps],t,[len(b)//320]*len(t)); S+=[float(np.sum(np.log(np.array(x.text_token_probs)+1e-9))) for x in r]
    return np.array(S)
if __name__=='__main__':
    # some names are likelier than others for the recogniser, whatever it hears: that part is taken off (the mean over all sounds)
    tail,_=sf.read(f'{folder}/?.wav'); tail=tail.astype(np.float32); use=[(n,i) for n,i in enumerate(ids) if (not only or i[1:] in only) and os.path.exists(f'{folder}/{i}.wav')]; M=[]
    for n,i in use: z,_=sf.read(f'{folder}/{i}.wav'); M.append(rank(z.astype(np.float32),tail)); print('.',end='',flush=True)
    M=np.array(M); np.save(f'w/{name}_{os.path.basename(folder)}.npy',M); base=np.load(f'w/{name}_clear.npy').mean(0) if only or 'clear' not in folder else M.mean(0); bad=0; print()
    for (n,i),raw in zip(use,M):
        for what,s in (('raw',raw),('fair',raw-base)):
            o=np.argsort(-s); p=np.exp(s-s.max()); p/=p.sum(); r=int(np.where(o==n)[0][0]); bad+=what=='fair' and r>0
            print(i,P[i],what,'place',r+1,'sure',round(float(p[n]),2),'|',' '.join(f'{P[ids[j]]} {p[j]:.2f}' for j in o[:4]),flush=True)
    print('not first:',bad)

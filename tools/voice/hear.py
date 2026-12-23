import sys, glob, warnings; warnings.filterwarnings('ignore')
import soundfile as sf, numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from words import PACKS
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2)
for name in sys.argv[1:]:
    for f,(i,t) in zip(sorted(glob.glob(f'w/{name}/*.wav')),PACKS[name].items()):
        a,sr=sf.read(f,dtype='float32'); a=np.concatenate([np.zeros(4000,np.float32),resample_poly(a,2,3).astype(np.float32),np.zeros(6000,np.float32)])
        s,_=m.transcribe(a,language='hi',beam_size=2,without_timestamps=True); print(name,i,'|',t,'|',' '.join(x.text for x in s).strip(),flush=True)

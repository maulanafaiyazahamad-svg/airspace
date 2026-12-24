# hears a finished pack (assets/voice/<name>.mp3) with a speech recogniser and prints what it understood: python heard.py <pack> <part>/<parts>, for example rail 0/2 and rail 1/2 at the same time
import sys, json, subprocess, warnings; warnings.filterwarnings('ignore')
import numpy as np
from faster_whisper import WhisperModel
from words import PACKS
import os; A=os.path.dirname(os.path.abspath(__file__))+'/../../assets/voice/'; name=sys.argv[1]; a,b=[int(x) for x in sys.argv[2].split('/')]
w=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',A+name+'.mp3','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32); L=json.load(open(A+name+'.json')); m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1)
for i,t in list(PACKS[name].items())[a::b]:
    s,n=L[i]; z=np.concatenate([np.zeros(4000,np.float32),w[int(s*16000):int((s+n)*16000)],np.zeros(6000,np.float32)]); q,_=m.transcribe(z,language='hi',beam_size=2,without_timestamps=True,temperature=0,max_new_tokens=60,condition_on_previous_text=False); print(name,i,'|',t,'|',' '.join(x.text for x in q).strip(),'|',round(float(np.abs(w[int(s*16000):int((s+n)*16000)]).max()),2),flush=True)

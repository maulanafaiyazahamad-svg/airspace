# The first word of a line that is spoken alone is blurred, which is bad when it is a number. This speaks "dekho, do aur teen, hue paanch!" and cuts the first word off again.
# A recogniser hears the plain line and the one with the run-up, at two speeds, and the better one stays. python lead.py <pack> <beginning of the ids,...> [part/parts]
# writes w/<pack>/clear/<id>.wav, which pack.py takes instead of speaking the line itself
import sys, os, warnings, difflib; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from clear import row, pauses, cut, ph, SR
from words import PACKS
name,heads=sys.argv[1],tuple(sys.argv[2].split(',')); part=[int(x) for x in sys.argv[3].split('/')] if len(sys.argv)>3 else [0,1]; os.makedirs(f'w/{name}/clear',exist_ok=True); ids=[(i,t) for i,t in PACKS[name].items() if i.startswith(heads)][part[0]::part[1]]
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1); D=dict(zip('0123456789','शून्य एक दो तीन चार पाँच छह सात आठ नौ'.split())); D['10']='दस'
def words(t): return ph(' '.join(D.get(x.strip('.,!?।'),x.strip('.,!?।&')) for x in t.replace('&',' और ').split()) or '-').replace(' ','')
def hear(z): b=np.concatenate([np.zeros(4000,np.float32),resample_poly(z,2,3).astype(np.float32),np.zeros(6000,np.float32)]); s,_=m.transcribe(b,language='hi',beam_size=2,without_timestamps=True,temperature=0,max_new_tokens=30,condition_on_previous_text=False); return ' '.join(x.text for x in s).strip()
for i,t in ids:
    best=(-1,)
    for lead,speed in ((None,.9),('देखो',.9),('अरे देखो',.85)):
        a,at=row(([ph(lead)] if lead else [])+[ph(t)],', ',speed); P=pauses(a,at)
        if lead: z=cut(a,P[0],P[-1])
        else: on=np.where(np.abs(a)>.008)[0]; z=a[max(0,on[0]-600):on[-1]+1600]
        h=hear(z); v=difflib.SequenceMatcher(None,words(t),words(h)).ratio()
        if v>best[0]+.02: best=(v,h,z,lead or '-',speed)
        if v>.97: break
    sf.write(f'w/{name}/clear/{i}.wav',best[2],SR); print(i,t,'>',best[1],round(best[0],2),best[3],round(len(best[2])/SR,2),flush=True)

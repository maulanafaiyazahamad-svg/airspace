# tries many ways to say the three words of the count and keeps the clearest: python tune3.py <id>
import sys, os, warnings, unicodedata, difflib; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
sys.argv=[sys.argv[0]]+sys.argv[1:]; ID=sys.argv[1]
from clear import row, pauses, cut, ph, SR
nfd=lambda t:unicodedata.normalize('NFD',t)
WORD={'a1':'पत्थर','a2':'काग़ज़','a3':'कैंची'}[ID]; OK={'a1':['पत्थर'],'a2':['काग़ज़','कागज','काग़ज़','कागज़'],'a3':['कैंची','केंची','कैँची']}[ID]
WAYS={'a1':['pˈʌtʰːəɾ','pˈʌttʰəɾ','pˈʌt̪t̪ʰəɾ','pˈətːʰəɾ','pˈʌtːʰəɾ'],'a2':['kˈaːɣəz','kˈaːɡəz','kˈaːɡʌz','kˈaːɡəzz','kˈaːɡəʤ'],'a3':['kˈɛːɲʧiː','kˈɛːnʧiː']}[ID]
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1); best=[]
for w in WAYS:
    for lead,sep,speed in ((None,', ',.9),('यह देखो',', ',.85),('एक दो',', ',.9),('अब बोलो',': ',.85)):
        parts=([ph(lead)] if lead else [])+[w+'!',ph('ठीक है')]
        try: a,at=row(parts,sep,speed); P=pauses(a,at)
        except Exception as e: continue
        first=(0,int(np.where(np.abs(a)>.01)[0][0])) if not lead else P[0]; z=cut(a,first,P[len(parts)-2])
        if len(z)<.2*SR or len(z)>1.1*SR: continue
        q=np.concatenate([np.zeros(4000,np.float32),resample_poly(z,2,3).astype(np.float32),np.zeros(6000,np.float32)]); s,_=m.transcribe(q,language='hi',beam_size=3,without_timestamps=True,condition_on_previous_text=False); s=list(s); t=' '.join(x.text for x in s).strip(' ।.!'); p=float(np.exp(np.mean([x.avg_logprob for x in s]))) if s else 0
        near=max(difflib.SequenceMatcher(None,t,o).ratio() for o in OK); best.append((near+.3*p,t,w,lead,speed,round(len(z)/SR,2),z))
best.sort(key=lambda b:-b[0]); os.makedirs('w/patthar/clear',exist_ok=True)
for b in best[:5]: print(ID,WORD,*[round(b[0],2),*b[1:6]],flush=True)
sf.write(f'w/patthar/clear/{ID}.wav',best[0][6],SR)

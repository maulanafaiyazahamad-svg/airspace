# The names of letters and numbers for "A, kahan hai?". A name alone comes out blurred and too short, so it is spoken slowly inside the
# question and cut out of it. A few ways are tried, and the recogniser picks the one it understands best in front of "kahan hai?".
# python ask.py <pack> [id,id,...] : writes w/<pack>/clear/<id>.wav , which pack.py takes instead of speaking the line itself
import sys, os, warnings, difflib, unicodedata; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from clear import row, pauses, cut, ph, SR
from words import PACKS
name=sys.argv[1]; only=sys.argv[2].split(',') if len(sys.argv)>2 else None; os.makedirs(f'w/{name}/clear',exist_ok=True)
SAID={'अं':'ˈʌm','अः':'ˈʌhə','ङ':'ˈʌŋə','ण':'ˈʌɳə','ञ':'ˈɪjã','क्ष':'kʃˈə','य':'jˈə','के':'kˈeː','छह':'ʧʰˈɛː','बी':'bˈiː','सी':'sˈiː','डी':'ɖˈiː','जी':'ʤˈiː','पी':'pˈiː','टी':'ʈˈiː','वी':'ʋˈiː','ई':'ˈiː','ऊ':'ˈuː','क्यू':'kjˈuː','आर':'ˈaːɾ','ज़ेड':'zˈɛːɖ','एच':'ˈeːʧ'}
nfd=lambda t:unicodedata.normalize('NFD',t); SAID={i:nfd(t) for i,t in SAID.items()}      # the voice knows a nasal vowel only as a letter with a loose tilde
WHERE=nfd('kˈʌhã hɛː?'); m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1)
def hear(z): b=np.concatenate([np.zeros(4000,np.float32),resample_poly(z,2,3).astype(np.float32),np.zeros(6000,np.float32)]); s,_=m.transcribe(b,language='hi',beam_size=2,without_timestamps=True,temperature=0,max_new_tokens=16,condition_on_previous_text=False); return ' '.join(x.text for x in s).strip()
def ask(p,sep,speed,lead):
    """the name and the question after it, cut apart"""
    parts=([ph(lead)] if lead else [])+[p,WHERE]; a,at=row(parts,sep,speed); P=pauses(a,at); n=len(parts)
    first=(0,int(np.where(np.abs(a)>.01)[0][0])) if n==2 else P[0]; return cut(a,first,P[n-2]),cut(a,P[n-2],P[n-1])
_,tail=ask(ph('कमल'),', ',1.,None); sf.write(f'w/{name}/clear/?.wav',tail,SR); rest=np.zeros(int(.13*SR),np.float32)
loud=lambda z:z*(.12/np.sqrt(np.mean(z[np.abs(z)>.01]**2)))
for i,t in PACKS[name].items():
    if i=='?' or (only and i[1:] not in only): continue
    p=SAID.get(t) or ph(t); best=(-1,); longer=p+'ː' if p[-1] in 'əʌɪʊi' and len(p)<6 else p
    for q,sep,speed,lead in ((longer,', ',.8,None),(p,', ',.72,None),(longer,'. ',.8,None),(longer,', ',.78,'यह देखो'),(p,'! ',.75,'यह देखो')):
        z,_=ask(q,sep,speed,lead); h=hear(np.concatenate([loud(z),rest,loud(tail)])); w=h.split('कह')[0].strip(' ,।?!') if 'कह' in h else h; v=difflib.SequenceMatcher(None,ph(t).replace('ː',''),(ph(w) if w else '').replace('ː','')).ratio()
        if v>best[0]+.01: best=(v,h,z,(sep.strip(),speed,lead or ''))
        if v>.95: break
    v,h,z,how=best; sf.write(f'w/{name}/clear/{i}.wav',z,SR); print(i,t,'>',h,round(v,2),how,round(len(z)/SR,2),flush=True)

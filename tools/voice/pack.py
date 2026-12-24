# speaks every line of a pack and joins them into one small mp3 with an index: python pack.py <pack> [voice] [speed]
import sys, json, os, re, subprocess, unicodedata, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from say import k
from words import PACKS
name=sys.argv[1]; voice=sys.argv[2] if len(sys.argv)>2 else 'hf_beta'; speed=float(sys.argv[3]) if len(sys.argv)>3 else .9
OUT=os.environ.get('OUT','out'); os.makedirs(OUT,exist_ok=True); os.makedirs('w/'+name,exist_ok=True)
FIX={'keː ':'kˈeː ','jə ':'jˈə ','r.h':'ɽʰ','r.':'ɽ'}                    # small corrections of the phonemes
# (a nasal vowel must be a letter with a loose tilde, else the voice leaves it out)
OWN={'अः':'ˈʌhə','ङ':'ˈʌŋə','ण':'ˈʌɳə','ञ':'ˈɪjã','क्ष':'kʃˈə','c6':'ɔːɾ jeː lˈʌɡaː ʧʰˈʌkːaː!'}
OWN={i:unicodedata.normalize('NFD',t) for i,t in OWN.items()}
HOLD={'c6':(.9,.07)}                                                   # a double k keeps the mouth shut longer: at this second, for so long
QUICK={'b1':('a1',1.34),'b2':('a2',1.34),'b3':('a3',1.3)}                 # the same word again, so many times faster
def trim(a,sr):
    e=np.convolve(np.abs(a),np.ones(240)/240,'same'); on=np.where(e>max(.0022,e.max()*.010))[0]; i=max(0,on[0]-int(.045*sr)); j=min(len(a),on[-1]+int(.09*sr)); a=a[i:j].copy()
    f=int(.03*sr); a[:f]*=np.linspace(0,1,f); g=int(.05*sr); a[-g:]*=np.linspace(1,0,g); return a
idx={}; parts=[]; t=0.
for n,(i,text) in enumerate(PACKS[name].items()):
    if i in QUICK: q,x=QUICK[i]; m=list(PACKS[name]).index(q); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'w/{name}/{m:02d}.wav','-af',f'atempo={x}',f'w/{name}/quick.wav'],check=True)
    ph=OWN.get(i) or k.tokenizer.phonemize(text,'hi'); own=f'w/{name}/quick.wav' if i in QUICK else f'w/{name}/clear/{i}.wav'                    # made by clear.py
    if i not in OWN:
        for a,b in FIX.items(): ph=ph.replace(a,b)
    a,sr=sf.read(own) if os.path.exists(own) else k.create(ph,voice=voice,speed=speed,lang='hi',is_phonemes=True); a=np.asarray(a,dtype=np.float32)
    if i in HOLD: p=int(HOLD[i][0]*sr); a=np.concatenate([a[:p],np.zeros(int(HOLD[i][1]*sr),np.float32),a[p:]])
    a=trim(a,sr)
    loud=np.sqrt(np.mean(a[np.abs(a)>.01]**2)); a=np.tanh(a*(.17/loud)*1.05)/1.05; sf.write(f'w/{name}/{n:02d}.wav',a,sr)
    gap=np.zeros(int(.12*sr),np.float32); idx[i]=[round(t+.12,3),round(len(a)/sr,3)]; parts+= [gap,a]; t+=(len(gap)+len(a))/sr
sf.write(f'w/{name}.wav',np.concatenate(parts+[np.zeros(int(.2*sr),np.float32)]),sr)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'w/{name}.wav','-ac','1','-ar','24000','-codec:a','libmp3lame','-b:a','40k',f'{OUT}/{name}.mp3'],check=True)
json.dump(idx,open(f'{OUT}/{name}.json','w'),ensure_ascii=False,separators=(',',':')); print(name,len(idx),'lines',round(t,1),'s',os.path.getsize(f'{OUT}/{name}.mp3')//1024,'KB')

# Single words come out blurred when spoken alone. In a row ("gino, ek, do, teen") they are clear. This speaks rows and cuts them apart:
# this version of the voice model also tells how long every sound is. A few ways are tried and a speech recogniser picks the best of each word.
# python clear.py <pack> [part/parts] [id,id,...] : writes w/<pack>/clear/<id>.wav , which pack.py takes instead of speaking the line itself
import sys, os, warnings, difflib; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, onnxruntime as ort
from huggingface_hub import hf_hub_download
from scipy.signal import resample_poly
from say import k
from words import PACKS
VOICE='hf_beta'; SR=24000; ph=lambda t:k.tokenizer.phonemize(t,'hi').strip()
o=ort.SessionOptions(); o.intra_op_num_threads=int(os.environ.get('OMP_NUM_THREADS','2')); net=ort.InferenceSession(hf_hub_download("onnx-community/Kokoro-82M-v1.0-ONNX-timestamped","onnx/model.onnx"),o); style=k.get_voice_style(VOICE)
def row(parts,sep,speed):
    """speaks parts one after the other ; returns the sound and where each part begins and ends (with the pause after it), in samples"""
    text=''; at=[]
    for p in parts: a=len(k.tokenizer.tokenize(text)) if text else 0; text+=p; b=len(k.tokenizer.tokenize(text)); at.append((a,b)); text+=sep
    t=k.tokenizer.tokenize(text.strip()); a,d=net.run(None,{'input_ids':np.array([[0,*t,0]],np.int64),'style':np.asarray(style[len(t)],np.float32).reshape(1,256),'speed':np.array([speed],np.float32)})
    a=a[0]; e=np.maximum(0,np.concatenate([[0],np.cumsum(d[0])])-3)*600; return a,[(int(e[i+1]),int(e[j+1])) for i,j in at]
def pauses(a,at):
    """the quiet place before every part but the first, and after the last: (where the sound before has died, where the next begins)"""
    w=int(.006*SR); m=np.convolve(np.abs(a),np.ones(w)/w,'same'); out=[]
    for (_,e),(b,_) in zip(at,at[1:]+[(len(a),0)]):
        i,j=max(0,min(e,b)-int(.04*SR)),min(len(a),max(b,e)+int(.035*SR)); z=m[i:j]; low=np.where(z<max(.002,z.min()*1.6,z.max()*.05))[0]; out.append((i+int(low[0]),i+int(low[-1])))
    return out                                                          # b, d, g and j hum softly before they are heard: a little of the quiet stays
def cut(a,p,q): z=a[max(0,min(p[1],max(p[0]+int(.012*SR),p[1]-int(.055*SR)))):min(q[0]+int(.06*SR),max(q[0]+1,q[1]-int(.004*SR)))].copy(); n=int(.005*SR); z[:n]*=np.linspace(0,1,n); f=min(len(z)//3,int(.04*SR)); z[-f:]*=np.linspace(1,0,f); return z
if __name__=='__main__':
    from faster_whisper import WhisperModel
    m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2); name=sys.argv[1]; part=[int(x) for x in sys.argv[2].split('/')] if len(sys.argv)>2 else [0,1]; only=sys.argv[3].split(',') if len(sys.argv)>3 else None; os.makedirs(f'w/{name}/clear',exist_ok=True)
    ids=[(i,t) for i,t in PACKS[name].items() if ' ' not in t and (not only or i in only)]; n=-(-len(ids)//part[1]); ids=ids[part[0]*n:part[0]*n+n]; best={}; norm=lambda t:t.rstrip('!।.')
    hint=' '.join(norm(t) for _,t in ids)
    def hear(z,hint=None):
        b=np.concatenate([np.zeros(4000,np.float32),resample_poly(z,2,3).astype(np.float32),np.zeros(6000,np.float32)]); s,_=m.transcribe(b,language='hi',beam_size=2,without_timestamps=True,temperature=0,max_new_tokens=14,initial_prompt=hint,condition_on_previous_text=False); return ' '.join(x.text for x in s).strip()
    for speed,sep,size,lead in ((.9,', ',4,'गिनो'),(.8,'. ',3,'यह देखो'),(.9,'! ',2,'यह देखो'),(1.,', ',5,'गिनो')):
        todo=[q for q in ids if best.get(q[0],(0,))[0]<.9]
        for g in [todo[i:i+size] for i in range(0,len(todo),size)]:
            a,at=row([ph(lead)]+[ph(norm(t)) for _,t in g],sep,speed); P=pauses(a,at)
            for j,(i,t) in enumerate(g):
                z=cut(a,P[j],P[j+1]); h=hear(z); like=lambda h:difflib.SequenceMatcher(None,ph(norm(t)),ph(h) if h else '').ratio(); v=like(h)
                if v<.95: h2=hear(z,hint); v=(v+like(h2))/2; h+=' / '+h2                                  # and does it know the word among the others?
                if v>best.get(i,(-1,))[0]: best[i]=(v,h,z,speed)
        print('after',speed,sum(q[0]>.7 for q in best.values()),'of',len(ids),flush=True)
    for i,t in ids: v,h,z,sp=best[i]; sf.write(f'w/{name}/clear/{i}.wav',z,SR); print(i,t,'>',h,round(v,2),sp,round(len(z)/SR,2),flush=True)

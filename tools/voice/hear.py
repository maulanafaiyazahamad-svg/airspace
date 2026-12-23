# listens to what was made: does a speech recogniser hear the right words?
import sys, glob
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
for f in sorted(sys.argv[1:]):
    s,_=m.transcribe(f,language='hi',beam_size=3); print(f.split('/')[-1],'|',' '.join(x.text for x in s).strip())

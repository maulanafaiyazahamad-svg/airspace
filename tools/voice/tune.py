# Finds a clearer way to say names that rank.py takes for another one: python tune.py <pack> <id,id,...>
# many ways are spoken, the one that is most surely told from all other names of the pack is written to w/<pack>/clear/<id>.wav
import sys, os, warnings, unicodedata; warnings.filterwarnings('ignore')
sys.argv=[sys.argv[0],sys.argv[1],'',sys.argv[2]]
import numpy as np, soundfile as sf
import rank as R
from clear import row, pauses, cut, ph, SR
name=sys.argv[1]; ids=['='+i for i in sys.argv[3].split(',')]; base=np.load(f'w/{name}_clear.npy').mean(0); nfd=lambda t:unicodedata.normalize('NFD',t); WHERE=nfd('kˈʌhã hɛː?')
SAY={'ए':['ˈeː','eː','ˈeːː','hˈeː'],'ई':['ˈiː','iː','ˈiːː'],'अ':['ˈə','ˈʌ','ˈəː','ˈʌː'],'आ':['ˈaː','aː','ˈaːː'],'ऐ':['ˈɛː','ɛː','ˈɛːː','ˈæː'],'औ':['ˈɔː','ɔː','ˈɔːː'],'ओ':['ˈoː','oː'],'इ':['ˈɪ','ˈɪː','ˈi'],'उ':['ˈʊ','ˈʊː','ˈu'],'ऊ':['ˈuː','uː','ˈuːː'],'नौ':['nˈɔː','nˈoː','nˈɔːː','nˈaʊ'],'चौदह':['ʧˈɔːdəh','ʧˈɔːdaː','ʧˈɔːdeː','ʧˈaʊdəh'],'छह':['ʧʰˈɛː','ʧʰˈeː','ʧʰˈəh','ʧʰˈɛːh'],'पाँच':[nfd('pˈãːʧ'),'pˈaːnʧ',nfd('pˈaː̃ʧ')],'टी':['ʈˈiː','ʈʰˈiː','ʈˈiːː']}
tail,_=sf.read(f'w/{name}/clear/?.wav'); tail=tail.astype(np.float32)
for i in ids:
    n=R.ids.index(i); t=R.P[i]; best=(-1,)
    ways=[(p,s,v,l) for p in SAY.get(t,[ph(t),ph(t)+'ː']) for s,v,l in ((', ',.75,None),('. ',.85,None),(', ',.8,'यह देखो'),('! ',.8,'बोलो'))]
    for p,sep,speed,lead in ways:
        parts=([ph(lead)] if lead else [])+[p,WHERE]
        try: a,at=row(parts,sep,speed); P=pauses(a,at)
        except Exception as e: continue
        first=(0,int(np.where(np.abs(a)>.01)[0][0])) if not lead else P[0]; z0=cut(a,first,P[len(parts)-2])
        for soft in (0,.03):
            z=z0.copy()
            if soft:                                                              # a vowel starts softly: what is quiet before it goes, then it swells
                e=np.convolve(np.abs(z),np.ones(120)/120,'same'); b=int(np.where(e>e.max()*.12)[0][0]); z=z[max(0,b-60):]; f=int(soft*SR); z[:f]*=np.linspace(0,1,f)**1.5
            if len(z)<.1*SR: continue
            s=R.rank(z.astype(np.float32),tail)-base; q=np.exp(s-s.max()); q/=q.sum(); v=float(q[n])
            if v>best[0]: best=(v,z,(p,sep.strip(),speed,lead,soft),R.P[R.ids[int(np.argsort(-s)[1 if np.argmax(s)==n else 0])]])
        if best[0]>.93: break
    v,z,how,other=best; sf.write(f'w/{name}/clear/{i}.wav',z,SR); print(i,t,'sure',round(v,2),how,'next',other,round(len(z)/SR,2),flush=True)

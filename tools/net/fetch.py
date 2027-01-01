# Open Images (photographs CC BY 2.0, boxes CC BY 4.0): the pictures with a big hand in them. fetch.py: validation and test part, fetch.py train: a part of the train part (LIMIT=5400 pictures)
import csv,json,urllib.request,concurrent.futures as F
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from home import S
os.makedirs(S+'oi',exist_ok=True); os.makedirs(S+'img',exist_ok=True)
for part,url in (('val','v5/validation-annotations-bbox'),('test','v5/test-annotations-bbox'),('train','v6/oidv6-train-annotations-bbox')):       # only the boxes of "Human hand"
    f=S+'oi/hand_'+part+'.csv'
    if not os.path.exists(f) and (part=='train')==(sys.argv[1:]==['train']): os.system("curl -s https://storage.googleapis.com/openimages/%s.csv | grep ',/m/0k65p,' > %s"%(url,f))
J={}
T=sys.argv[1:]==['train']
for part,d in ((('train','train'),) if T else (('val','validation'),('test','test'))):
    for r in csv.reader(open(S+'oi/hand_'+part+'.csv')):
        x0,x1,y0,y1=map(float,r[4:8]); occ,tr,gr,dep,ins=r[8:13]
        if gr=='1' or dep=='1' or max(x1-x0,y1-y0)<.27: continue
        J.setdefault(r[0],dict(part=d,boxes=[]))['boxes'].append([x0,y0,x1,y1,int(occ),int(tr)])
json.dump(J,open(S+('oi/list_train.json' if T else 'oi/list.json'),'w')); print(len(J),'pictures',sum(len(v['boxes']) for v in J.values()),'hands')
os.chdir(S)
def get(k):
    f=S+'img/'+k+'.jpg'
    if os.path.exists(f) and os.path.getsize(f)>1000: return 1
    for t in range(3):
        try:
            with urllib.request.urlopen('https://open-images-dataset.s3.amazonaws.com/%s/%s.jpg'%(J[k]['part'],k),timeout=25) as r: b=r.read()
            open(f,'wb').write(b); return 1
        except Exception as e: err=e
    return 0
with F.ThreadPoolExecutor(24) as p: print(sum(p.map(get,J)),'there')

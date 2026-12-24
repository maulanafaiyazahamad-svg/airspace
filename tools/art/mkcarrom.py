# film for carrom with the real tracker: takes the striker on its line, slides it, pulls it back, waits a moment and lets go, three times. python mkcarrom.py palm|back
# carrom_<side>_mask.json says for every picture which points belong to the hand, for tools/rim.js, carrom_<side>_points.json where the 21 points of the hand are; the number of the picture is written into its top as twelve black or white squares.
# env TONE=dark or fair: another skin, DIM=0.3: a dark room with a noisy camera; both go into the name of the film
import sys, os
exec(open('mkplay.py').read().split("A=json.load")[0])
import mkvideo
TONE=os.environ.get('TONE',''); DIM=float(os.environ.get('DIM','1')); NAME=f'carrom_{side}'+(f'_{TONE}' if TONE else '')+('_dim' if DIM<1 else '')
if TONE:                                                  # the same hand with another skin: every colour becomes darker or lighter by its own amount
    gain,lift={'dark':((.42,.36,.36),(0,0,0)),'fair':((1.02,1.12,1.16),(14,14,14))}[TONE]; plain=mkvideo.load
    def load(p):
        a=np.asarray(plain(p)).astype(np.float32).copy(); a[...,:3]=a[...,:3]*gain+lift; return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    mkvideo.load=load
for k in list(mkvideo.pts):
    P=mkvideo.pts[k]; P.append([(P[4][0]+P[8][0])/2,(P[4][1]+P[8][1])/2])   # the pinch point: between thumb tip and finger tip
masks={}; places={}; whole=mkvideo.frame
def frame(pose,x,y,size,anchor):
    f=whole(pose,x,y,size,anchor); im=mkvideo.cache[(pose,int(size))]; px,py=mkvideo.pts[pose][anchor]; m=Image.new('L',(W,H)); m.paste(im.getchannel('A'),(int(x-px*size),int(y-py*size))); masks[id(f)]=np.asarray(m)>127; places[id(f)]=[[round(int(x-px*size)+q[0]*size,1),round(int(y-py*size)+q[1]*size,1)] for q in mkvideo.pts[pose][:21]]; return f
M=21; fr=[]; true=[]
def go(pose,a,b,n):
    global fr; fr+=[shot(pose,p,M) for p in along([a,b],n)]
def close(p,n=2,rev=False):
    global fr
    for i in (range(5,-1,-1) if rev else range(0,6)): fr+=[shot(f'pinch{i}',p,M)]*n
at=(300,800); line=413
for x,slide,pull in ((206,246,(222,590)),(206,150,(112,600)),(206,206,(214,540))):
    go('pinch0',at,(x,line+14),20); fr+=[shot('pinch0',(x,line+14),M)]*4; close((x,line+14)); go('pinch5',(x,line+14),(slide,line+16),16); fr+=[shot('pinch5',(slide,line+16),M)]*6
    go('pinch5',(slide,line+16),pull,24); fr+=[shot('pinch5',pull,M) for _ in range(16)]; true.append([round(len(fr)/30,2),round(math.degrees(math.atan2(pull[1]-line,slide-pull[0])),1)]); close(pull,1,True); at=(pull[0]+40,pull[1]+110); go('pinch0',pull,at,14); fr+=[shot('open',at,M) for _ in range(62)]
out=[]; edges=[]; rng2=np.random.default_rng(3)
for n,f in enumerate(fr):
    a=np.asarray(f).astype(np.float32)
    if DIM<1: a=a*DIM+rng2.normal(0,5,(H,W,1))+rng2.normal(0,2.5,(H,W,3))
    q=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(q)
    for b in range(12): d.rectangle((180+b*10,4,180+b*10+9,13),fill=(255,)*3 if n>>b&1 else (0,)*3)
    out.append(q); edges.append((np.flatnonzero(np.diff(masks[id(f)].reshape(-1).astype(np.int8)))+1).tolist())   # where hand and wall take turns, row after row
write(f'{NAME}.mjpeg',out); json.dump(true,open(f'{NAME}.json','w')); json.dump(edges,open(f'{NAME}_mask.json','w'),separators=(',',':')); json.dump([places[id(f)] for f in fr],open(f'{NAME}_points.json','w')); print(NAME,len(fr)/30,'s',true)

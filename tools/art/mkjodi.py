# film for Jodi Milao with the real tracker: a pointing finger goes from card to card and rests on each, after every second one it leaves the cards for a moment. node ../tools/jodi/places.mjs 4 > places.json; python mkjodi.py palm|back places.json
# env TONE=dark or fair, DIM=0.3 as in mkcarrom.py. The number of the picture is written into its top as twelve black or white squares, jodi_<side>_<level>.json says when which card is meant
import sys, os
exec(open('mkplay.py').read().split("A=json.load")[0].replace("S=float(sys.argv[2]) if len(sys.argv)>2 else 560","S=float(os.environ.get('SIZE','520'))"))
import mkvideo
P=json.load(open(sys.argv[2])); TONE=os.environ.get('TONE',''); DIM=float(os.environ.get('DIM','1')); NAME=f"jodi_{side}_{P['level']}"+(f'_{TONE}' if TONE else '')+('_dim' if DIM<1 else '')
if TONE:
    gain,lift={'dark':((.42,.36,.36),(0,0,0)),'fair':((1.02,1.12,1.16),(14,14,14))}[TONE]; plain=mkvideo.load
    def load(p):
        a=np.asarray(plain(p)).astype(np.float32).copy(); a[...,:3]=a[...,:3]*gain+lift; return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    mkvideo.load=load
r2=np.random.default_rng(8); w=[0,0,0,0]
def drift(p):                                            # nobody holds a finger still in the air: it wanders by a few pixels
    for i in (0,1): w[2+i]=w[2+i]*.9+r2.normal(0,.35); w[i]=w[i]*.97+w[2+i]
    return (p[0]+w[0],p[1]+w[1])
fr=[]; told=[]; at=(300,820)
def go(b,n):
    global fr,at; fr+=[shot('point',drift(p)) for p in along([at,b],n)]; at=b
def rest(n):
    global fr; fr+=[shot('point',drift(at)) for _ in range(n)]
rest(20)
for i,(x,y) in enumerate(P['at']):
    aim=(x+float(r2.normal(0,P['size']*.13)),y+float(r2.normal(0,P['size']*.13))); far=math.hypot(aim[0]-at[0],aim[1]-at[1]); go(aim,int(9+far/30)); told.append([len(fr),x,y]); rest(30)
    if i%2: go((330 if x<206 else 90,840),14); rest(52)
out=[]; rng2=np.random.default_rng(3)
for n,f in enumerate(fr):
    a=np.asarray(f).astype(np.float32)
    if DIM<1: a=a*DIM+rng2.normal(0,5,(H,W,1))+rng2.normal(0,2.5,(H,W,3))
    q=Image.fromarray(a.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(q)
    for b in range(12): d.rectangle((180+b*10,4,180+b*10+9,13),fill=(255,)*3 if n>>b&1 else (0,)*3)
    out.append(q)
write(f'{NAME}.mjpeg',out); json.dump({**P,'told':told,'frames':len(fr)},open(f'{NAME}.json','w')); print(NAME,round(len(fr)/30,1),'s',len(told),'cards')

# skins/ -> one sheet for js/engine/solid.js: python ballsheet.py <out without ending> <quality> <columns> <skin ...> [name=rrggbb ...] : plain colours for small parts
import sys, json, os
from PIL import Image
out,q,col=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); N=[n for n in sys.argv[4:] if '=' not in n]; C=[n.split('=') for n in sys.argv[4:] if '=' in n]; rows=-(-len(N)//col); at={}
S=Image.new('RGB',(512*col,256*rows+(48 if C else 0)),(90,90,90))
for i,n in enumerate(N): x,y=i%col*512,i//col*256; S.paste(Image.open(f'skins/{n}.png'),(x,y)); at[n]=[x+8,y+8,496,240]
for i,(n,h) in enumerate(C): S.paste(tuple(int(h[k:k+2],16) for k in (0,2,4)),(48*i,256*rows,48*i+48,256*rows+48)); at[n]=[48*i+16,256*rows+16,16,16]
S.save(out+'.webp','WEBP',quality=q,method=6); json.dump(at,open(out+'.json','w'),separators=(',',':')); print(S.size,os.path.getsize(out+'.webp')//1024,'KB')

# fetches CC0 models from Poly Haven at 1k: python3 -I get.py name...
import sys, json, os, urllib.request, concurrent.futures as cf
OUT='models/'
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'asset-browser/1.0'}); return urllib.request.urlopen(r,timeout=60).read()
def one(n):
    try:
        f=json.loads(get(f'https://api.polyhaven.com/files/{n}')); g=f['gltf']['1k']['gltf']; d=OUT+n; os.makedirs(d,exist_ok=True)
        jobs=[(g['url'],f'{d}/{n}.gltf')]+[(v['url'],f'{d}/{k}') for k,v in g.get('include',{}).items()]
        for u,p in jobs:
            p=os.path.normpath(p)
            if not p.startswith(d): continue
            if os.path.exists(p): continue
            os.makedirs(os.path.dirname(p),exist_ok=True); b=get(u); open(p,'wb').write(b)
        return n,sum(os.path.getsize(os.path.join(r,x)) for r,_,fs in os.walk(d) for x in fs)//1024
    except Exception as e: return n,repr(e)[:90]
with cf.ThreadPoolExecutor(8) as ex:
    for r in ex.map(one,sys.argv[1:]): print(*r)

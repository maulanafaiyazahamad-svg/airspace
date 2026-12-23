# fetches the three CC0 skies of the kite game from Poly Haven into sky/:  python3 -I get_sky.py
import json, os, urllib.request
SKIES = ('kloofendal_48d_partly_cloudy_puresky', 'kloppenheim_06_puresky', 'kloppenheim_02_puresky')     # day, sunset, night
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-script/1.0'}), timeout=90).read()
os.makedirs('sky', exist_ok=True)
for n in SKIES:
    p = f'sky/{n}.exr'
    if os.path.exists(p): print(n, 'is there'); continue
    b = get(json.loads(get(f'https://api.polyhaven.com/files/{n}'))['hdri']['2k']['exr']['url']); open(p, 'wb').write(b); print(n, len(b) // 1024, 'KB')

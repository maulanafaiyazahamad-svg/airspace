import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import khel
from khel import *
px=int(sys.argv[1]); sm=int(sys.argv[2]); out=sys.argv[3]; khel.PX,khel.SM,khel.OUT=px,sm,out; __import__('os').makedirs(out,exist_ok=True)
bpy.context.preferences.system  # noqa
for n in sys.argv[4:]:
    t=time.time()
    try:
        reset(); tilt=O[n]()
        if tilt is None: continue
        frame(tilt=tilt,px=px,samples=sm); bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=2; shoot(f'{out}/{n}.png'); print('OK',n,round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; print('BAD',n,repr(e),traceback.format_exc().splitlines()[-3],flush=True)

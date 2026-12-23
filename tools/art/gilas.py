# the juice glass: gilas (only what the glass adds: edges, shine), ras (the juice in it, white, to be coloured), nali (the straw)
from khel import *
import sys
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
def go(name,fn,sm=64):
    reset(); fn(); frame(tilt=.16,px=430,samples=sm); r=bpy.context.scene.render; bpy.context.scene.cycles.film_transparent_glass=True; bpy.context.scene.cycles.film_transparent_roughness=.0; r.threads_mode='FIXED'; r.threads=2; cam=bpy.context.scene.camera; shoot(f'{out}/{name}.png'); print('OK',name,r.resolution_x,r.resolution_y,flush=True)
R=lambda z:.335+.105*(z/1.2)
def glassmat():
    m=bpy.data.materials.new('glas'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.93,.98,1,1); b.inputs['Roughness'].default_value=.02; b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.42; return m
def box_for_size():                                   # the same frame for all pictures: two tiny specks, far apart
    for x,z in ((-.47,-.01),(.47,1.235)): ball(.002,(x,0,z),M(0xffffff,.5),seg=6)
def gilas():
    g=glassmat(); t=.022; pr=[(.001,0),(.30,0),(.325,.02)]+[(R(z),z) for z in [.05+.05*i for i in range(23)]]+[(R(1.2)-.004,1.212),(R(1.2)-t+.004,1.212)]+[(R(z)-t,z) for z in [1.2-.05*i for i in range(22)]]+[(R(.13)-t-.03,.115),(.001,.105)]
    lathe(pr,g,n=96); box_for_size()
def ras():
    m=M(0xffffff,.35,sss=.55,coat=.0); pr=[(.001,.11),(R(.13)-.055,.118),(R(.15)-.026,.15)]+[(R(z)-.026,z) for z in [.2+.05*i for i in range(20)]]+[(R(1.18)-.026,1.18),(.001,1.18)]
    lathe(pr,m,n=96); box_for_size()
def nali():
    a=M(0xf4f4f4,.35,coat=.3); b=M(0xe22c2c,.35,coat=.3); pts=[V((-.30,0,-.62)),V((.08,0,.42)),V((.34,0,.62))]
    n=46
    for i in range(n):
        f=lambda q:(pts[0].lerp(pts[1],min(1,q/.8)) if q<.8 else pts[1].lerp(pts[2],(q-.8)/.2)); p,q=f(i/n),f((i+1.04)/n); tube([tuple(p),tuple((p+q)/2),tuple(q)],.034,b if i%4<2 else a,res=1)
for n in sys.argv[2:]: go(n,dict(gilas=gilas,ras=ras,nali=nali)[n])

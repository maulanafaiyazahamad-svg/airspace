# brightens the rendered board and pieces, paints the ring and the soft shadow, and writes the files of the game.   python pack.py <folder of the app>      (in this folder, after print.py and board.py)
from PIL import Image, ImageEnhance
import numpy as np, os, subprocess, sys
APP=sys.argv[1]; os.makedirs('g',exist_ok=True)
def lift(im,sat,k,gamma=1.):
    a=im.getchannel('A'); c=ImageEnhance.Color(im.convert('RGB')).enhance(sat); q=np.asarray(c).astype(np.float32)/255; q=q**gamma*k; q=np.where(q>.86,.86+(1-np.exp(-(q-.86)/.14))*.14,q); o=Image.fromarray((np.clip(q,0,1)*255).astype(np.uint8)); o.putalpha(a); return o
if os.path.exists('out/board.png'): lift(Image.open('out/board.png').convert('RGBA'),1.14,1.10,.95).save(APP+'/assets/khel/carrom.webp','WEBP',quality=87,alpha_quality=90,method=6)
if os.path.exists('out/tile.png'): lift(Image.open('out/tile.png').convert('RGBA'),1.16,1.06,.96).save(APP+'/tools/art/carrom/tile.webp','WEBP',quality=90,alpha_quality=95,method=6)
if os.path.exists('out/safed.png'):
    for n,sat,k in (('safed',.92,1.13),('kaali',1.,.92),('rani',1.18,1.08),('striker',1.1,1.06)): lift(Image.open('out/'+n+'.png').convert('RGBA'),sat,k).save('g/'+n+'.png')
    # the shadow of a piece (a flat disc seen like the board, 10 cm of the board = 200 px) and the bright ring
    N=256; y,x=np.mgrid[0:N,0:N]; x=(x+.5-N/2)/50.; y=(y+.5-N/2)/(50.*.866); r=np.hypot(x,y); s=np.clip((2.15-r)/.9,0,1); s=s*s*(3-2*s); im=np.zeros((N,N,4),np.uint8); im[...,3]=(s*255).astype(np.uint8); Image.fromarray(im).save('g/chhaya.png')
    im=np.full((N,N,4),255,np.uint8); im[...,3]=(np.exp(-((r-1.9)/.16)**2)*255).astype(np.uint8); Image.fromarray(im).save('g/chakra.png')
    subprocess.run([sys.executable,APP+'/tools/art/sheet.py','g',APP+'/assets/khel/goti','512','92','safed:96','kaali:96','rani:96','striker:128','chhaya:96','chakra:128'],check=True)

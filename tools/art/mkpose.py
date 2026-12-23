# a short film of a hand that holds one pose and moves a little: python mkpose.py <picture, e.g. palm_check> [x y size]
import sys
name=sys.argv[1]; X,Y,Q=(int(v) for v in (sys.argv[2:5] or (240,330,620))); sys.argv=['x','palm']
from mkvideo import *
import mkvideo, glob, os
A=float(os.environ.get('SWAY','1'))
for f in glob.glob('hand/pts_*.json'): pts.update(json.load(open(f)))
mkvideo.bg=Image.open('../room/lythwood_lounge_0.png').convert('RGB').resize((W,H))
write(f'pose_{name}.mjpeg',[frame(name,X+A*4*np.sin(i/9),Y+A*3*np.cos(i/7),Q,9) for i in range(50)])

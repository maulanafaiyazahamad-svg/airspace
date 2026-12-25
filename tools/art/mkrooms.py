# Rooms for tools/handfilm.js that make it hard to tell the hand from what is behind it: python mkrooms.py <folder>
# cream: a wall in the colour of skin and a wooden door. blue: a plain wall and a window. body, body_dark: the front camera, behind the hand are the player's own face, neck and shirt.
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W,H=720,1280; r=np.random.default_rng(5); out=sys.argv[1]
def wall(c,to): y=np.linspace(0,1,H)[:,None,None]; x=np.linspace(0,1,W)[None,:,None]; return Image.fromarray((np.array(c,np.float32)*(1-y*.5-x*.2)+np.array(to,np.float32)*(y*.5+x*.2)).astype(np.uint8))
def save(q,name,soft):
    n=np.asarray(Image.fromarray(r.normal(128,6,(H//5,W//5)).clip(0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)-128
    Image.fromarray((np.asarray(q.filter(ImageFilter.GaussianBlur(soft))).astype(np.float32)+n[...,None]).clip(0,255).astype(np.uint8)).save(f'{out}/{name}.png')
q=wall((226,204,168),(196,170,132)); d=ImageDraw.Draw(q); d.rectangle((0,120,250,H),fill=(128,84,52)); d.rectangle((24,170,226,560),fill=(142,96,60)); d.rectangle((24,620,226,H),fill=(142,96,60)); d.rectangle((236,120,262,H),fill=(104,66,42)); d.rectangle((560,200,600,250),fill=(244,240,230)); save(q,'cream',3)
q=wall((120,168,196),(84,126,160)); d=ImageDraw.Draw(q); d.rectangle((430,90,680,430),fill=(238,240,238)); d.rectangle((446,106,664,414),fill=(176,204,220)); d.rectangle((0,1010,W,H),fill=(150,142,130)); save(q,'blue',3)
for name,s in (('body',(214,162,132)),('body_dark',(118,78,58))):
    q=wall((206,200,190),(160,152,146)); d=ImageDraw.Draw(q); mul=lambda k: tuple(int(v*k) for v in s); d.rectangle((290,560,450,780),fill=mul(.8)); d.ellipse((60,700,680,1500),fill=(54,72,104)); d.ellipse((190,120,550,420),fill=(38,30,28)); d.ellipse((210,200,530,650),fill=s); d.ellipse((230,330,330,560),fill=mul(.93)); d.ellipse((180,360,222,470),fill=mul(.85)); d.ellipse((518,360,560,470),fill=mul(.85)); d.chord((205,130,535,420),180,360,fill=(38,30,28))
    for x in (300,440): d.ellipse((x-26,392,x+26,412),fill=(44,32,28)); d.line((x-34,370,x+34,366),fill=(50,38,32),width=9)
    d.polygon([(370,420),(346,500),(398,500)],fill=mul(.86)); d.ellipse((322,545,420,572),fill=(int(s[0]*.82),int(s[1]*.55),int(s[2]*.6)))
    for i in range(8): d.line((60,830+i*62,680,800+i*62),fill=(214,214,208),width=12)
    save(q,name,5)

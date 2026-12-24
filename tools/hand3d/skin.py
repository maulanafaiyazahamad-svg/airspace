# The skin of the hand: one picture with the hand and the arm, from two skins of MakeHuman (CC0): the lines and folds of the dark one, the soft spots of the light one, in the colours below.
#   python skin.py <folder with skin_young_asian_male.jpg and skin_young_african_male.jpg>   (from the npm package ara3d-data, assets/textures)
import sys, os, numpy as np
A,H=512,384                                            # how big the picture is
# where hand and arm lie on the skin of the body (left, bottom, right, top; 0 to 1), where they go in the picture, how big. net.py uses it too
def _i(x0,y0,x1,y1,X,Y,s): return (x0,y0,x1,y1,X,Y,s)
ISLANDS=[(.357,.008,.558,.201),(.005,.763,.114,.876)]; PLACE=[(2,2,.96),(404,2,.46)]
_S=2048; ISLANDS=[(x0,y0,x1,y1,X,Y,_S*k) for (x0,y0,x1,y1),(X,Y,k) in zip(ISLANDS,PLACE)]; ISLANDS=[(a,b,c,e,X,Y,k) for a,b,c,e,X,Y,k in ISLANDS]
BACK,PALM=(178,120,88),(222,164,134)
if __name__=='__main__':
    from PIL import Image, ImageFilter
    lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); back=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
    def cut(name):
        im=Image.open(f'{sys.argv[1]}/skin_{name}.jpg').convert('RGB'); o=Image.new('RGB',(A,H),im.getpixel((int(.45*2048),int((1-.03)*2048))))
        for x0,y0,x1,y1,X,Y,k in ISLANDS: b=(x0*2048,(1-y1)*2048,x1*2048,(1-y0)*2048); w,h=round((x1-x0)*k),round((y1-y0)*k); o.paste(im.resize((w,h),Image.LANCZOS,box=b),(X,Y))
        return o
    soft=lambda im,r:np.asarray(im.filter(ImageFilter.GaussianBlur(r)).convert('RGB')).astype(float)/255
    fair,dark=cut('young_asian_male'),cut('young_african_male'); f,g=lin(soft(fair,0)),lin(soft(dark,0)); fl,gl=lin(soft(fair,9)),lin(soft(dark,9)); Y=lambda c:np.dot(c,[.3,.6,.1])
    # palm or back: the dark skin shows it, its palm is light
    t=np.clip((Y(lin(soft(dark,5)))-.045)/(.30-.045),0,1); t=t*t*(3-2*t)
    df=f/np.maximum(fl,.01); dg=g/np.maximum(gl,.01); detail=np.clip(df,.4,1.7)**.8*np.clip(Y(dg),.45,1.6)[...,None]**.55
    base=lin(np.array(BACK)/255)*(1-t[...,None])+lin(np.array(PALM)/255)*t[...,None]; tone=np.clip(Y(fl)/np.median(Y(fl)[:300,:380]),.7,1.3)[...,None]**.35; red=np.clip((1-detail)*np.array([0,.25,.35]),-.1,.3)
    o=np.clip(back(np.clip(base*detail*tone*(1-red),0,1)),0,1); im=Image.fromarray((o*255+.5).astype(np.uint8)); p=os.path.dirname(os.path.abspath(__file__))+'/../../assets/hand3d/skin'; im.save(p+'.webp',quality=90,method=6); im.save('/tmp/skin.png'); print(im.size,os.path.getsize(p+'.webp')//1024,'KB')

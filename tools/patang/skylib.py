# reads a sky photo (equirectangular, linear light) and shows it through the game's window: y down from 0 to 1 is the screen, HY the horizon, F the lens, x sideways in the same unit
import bpy, numpy as np, os, sys
from PIL import Image
HY,F=.80,.62
def load(n):
    c=f'sky/{n}.npy'
    if os.path.exists(c): return np.load(c)
    im=bpy.data.images.load(os.path.abspath(f'sky/{n}.exr')); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3].copy(); bpy.data.images.remove(im); np.save(c,a); return a
def look(E,yaw,x0,x1,y0,y1,k):
    W,H=round((x1-x0)*k),round((y1-y0)*k); x=x0+(np.arange(W)+.5)/k; y=y0+(np.arange(H)+.5)/k; X,Y=np.meshgrid(x,HY-y); d=np.sqrt(X*X+Y*Y+F*F); lon=np.arctan2(X,F)+yaw; lat=np.arcsin(Y/d)
    h,w=E.shape[:2]; u=((lon/(2*np.pi)+.5)%1)*w-.5; v=np.clip((.5-lat/np.pi)*h-.5,0,h-1.001); i=np.floor(u).astype(int); j=np.floor(v).astype(int); fu,fv=(u-i)[...,None],(v-j)[...,None]; g=lambda a,b:E[np.clip(a,0,h-1),b%w]
    return (g(j,i)*(1-fu)+g(j,i+1)*fu)*(1-fv)+(g(j+1,i)*(1-fu)+g(j+1,i+1)*fu)*fv
def tone(a,ex=1.,sat=1.):
    a=np.maximum(a*ex,0); l=(a @ np.array([.2126,.7152,.0722]))[...,None]; a=np.maximum(l+(a-l)*sat,0); a=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14); a=np.clip(a,0,1); return np.where(a<=.0031308,12.92*a,1.055*a**(1/2.4)-.055)
save=lambda a,p,**k:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(p,**k)

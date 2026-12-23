# English letters and digits as pen strokes, written by hand in a tiny path language
import math, json
from PIL import Image, ImageDraw
C="A 28 72 28 28"
T={
'A':"M40 0 L0 100|M40 0 L80 100|M14 66 L66 66",'B':"M0 0 L0 100|M0 0 L30 0 A30 24 24 24 -90 90 L0 48|M0 48 L34 48 A34 74 26 26 -90 90 L0 100",
'C':"A48 50 48 50 -42 -318",'D':"M0 0 L0 100|M0 0 L24 0 A24 50 52 50 -90 90 L0 100",'E':"M0 0 L0 100|M0 0 L58 0|M0 50 L50 50|M0 100 L58 100",'F':"M0 0 L0 100|M0 0 L56 0|M0 50 L48 50",
'G':"A49 50 49 50 -42 -360 L56 50",'H':"M0 0 L0 100|M70 0 L70 100|M0 50 L70 50",'I':"M22 0 L22 100|M0 0 L44 0|M0 100 L44 100",'J':"M46 0 L46 74 A23 74 23 26 0 165|M20 0 L70 0",
'K':"M0 0 L0 100|M62 0 L0 58|M21 38 L66 100",'L':"M0 0 L0 100 L54 100",'M':"M0 0 L0 100|M0 0 L44 72 L88 0|M88 0 L88 100",'N':"M0 0 L0 100|M0 0 L70 100 L70 0",'O':"A50 50 50 50 -90 -450",
'P':"M0 0 L0 100|M0 0 L32 0 A32 27 28 27 -90 90 L0 54",'Q':"A50 50 50 50 -90 -450|M60 64 L98 104",'R':"M0 0 L0 100|M0 0 L32 0 A32 27 28 27 -90 90 L0 54|M28 54 L62 100",
'S':"A31 25 28 25 -28 -270 A31 75 31 25 -90 158",'T':"M36 0 L36 100|M0 0 L72 0",'U':"M0 0 L0 64 A35 64 35 36 180 0 L70 0",'V':"M0 0 L38 100 L76 0",'W':"M0 0 L25 100 L50 14 L75 100 L100 0",
'X':"M0 0 L70 100|M70 0 L0 100",'Y':"M0 0 L36 50|M72 0 L36 50 L36 100",'Z':"M0 0 L66 0 L0 100 L66 100",
'a':f"{C} 0 -360|M56 44 L56 100",'b':f"M0 0 L0 100|{C} 180 540",'c':f"{C} -42 -318",'d':f"{C} 0 -360|M56 0 L56 100",'e':f"M0 72 L56 72 {C} 0 -318",
'f':"M46 9 Q40 0 31 0 Q16 0 16 20 L16 100|M0 44 L38 44",'g':f"{C} 0 -360|M56 44 L56 112 A28 112 28 26 0 155",'h':"M0 0 L0 100|M0 70 A26 70 26 26 180 360 L52 100",'i':"M0 44 L0 100|M0 18",
'j':"M22 44 L22 116 A2 116 20 20 0 135|M22 18",'k':"M0 0 L0 100|M42 44 L0 78|M15 66 L46 100",'l':"M0 0 L0 100",'m':"M0 44 L0 100|M0 66 A20 66 20 22 180 360 L40 100|M40 66 A60 66 20 22 180 360 L80 100",
'n':"M0 44 L0 100|M0 70 A26 70 26 26 180 360 L52 100",'o':f"{C} -90 -450",'p':f"M0 44 L0 138|{C} 180 540",'q':f"{C} 0 -360|M56 44 L56 138",'r':"M0 44 L0 100|M0 70 Q2 45 30 46",
's':"A21 58 19 14 -28 -270 A21 86 21 14 -90 158",'t':"M16 14 L16 82 Q16 101 38 97|M0 44 L36 44",'u':"M0 44 L0 74 A26 74 26 26 180 0 L52 44|M52 44 L52 100",'v':"M0 44 L25 100 L50 44",'w':"M0 44 L18 100 L36 52 L54 100 L72 44",
'x':"M0 44 L48 100|M48 44 L0 100",'y':"M0 44 L25 98|M50 44 L12 138",'z':"M0 44 L46 44 L0 100 L46 100",
'0':"A33 50 33 50 -90 -450",'1':"M0 20 L22 0 L22 100",'2':"A31 29 30 29 188 398 L0 100 L62 100",'3':"A29 24 26 24 205 450 A29 74 30 26 -90 155",'4':"M46 0 L0 68 L68 68|M46 0 L46 100",
'5':"M10 0 L6 45 A29 68 31 32 223 512|M10 0 L56 0",'6':"M48 0 Q2 24 0 69 A31 69 31 31 180 -180",'7':"M0 0 L62 0 L20 100",'8':"A31 24 25 24 -50 -270 A31 74 31 26 -90 270 A31 24 25 24 90 -50",'9':"A31 31 31 31 0 -360 Q64 74 34 100"}
def path(t):
    out=[]
    for st in t.split('|'):
        tok=st.replace('M',' M ').replace('L',' L ').replace('A',' A ').replace('Q',' Q ').split(); p=[]; i=0
        while i<len(tok):
            c=tok[i]; n={'M':2,'L':2,'Q':4,'A':6}[c]; a=[float(x) for x in tok[i+1:i+1+n]]; i+=1+n
            if c in 'ML': p.append((a[0],a[1]))
            elif c=='Q':
                x,y=p[-1]
                for k in range(1,11): u=k/10; v=1-u; p.append((v*v*x+2*v*u*a[0]+u*u*a[2],v*v*y+2*v*u*a[1]+u*u*a[3]))
            else:
                cx,cy,rx,ry,s,e=a; n=max(6,int(abs(math.radians(e-s))*max(rx,ry)/5))
                for k in range(n+1):
                    w=math.radians(s+(e-s)*k/n); q=(cx+rx*math.cos(w),cy+ry*math.sin(w))
                    if not p or math.hypot(p[-1][0]-q[0],p[-1][1]-q[1])>.5: p.append(q)
        out.append([(round(x,1),round(y,1)) for x,y in p])
    return out
out=json.load(open('hindi.json'))
for k,t in T.items(): out[k]=[[c for q in s for c in q] for s in path(t)]
json.dump(out,open('letters.json','w'),ensure_ascii=False,separators=(',',':'))
order=list(T); cols=16; sz=112; rows=math.ceil(len(order)/cols); sheet=Image.new('RGB',(cols*sz,rows*sz),(14,18,24)); dr=ImageDraw.Draw(sheet); COL=[(255,90,90),(255,200,60),(90,230,120),(80,190,255)]
for i,n in enumerate(order):
    ox=(i%cols)*sz+16; oy=(i//cols)*sz+16
    for j,s in enumerate(out[n]):
        p=[(ox+s[k]*.62,oy+s[k+1]*.62) for k in range(0,len(s),2)]; 
        if len(p)>1: dr.line(p,fill=COL[j%4],width=4)
        x,y=p[0]; dr.ellipse((x-4,y-4,x+4,y+4),fill=COL[j%4]); dr.text((x+5,y-10),str(j+1),fill=(255,255,255))
sheet.save('latin.png'); import os; print(len(out),os.path.getsize('letters.json'))

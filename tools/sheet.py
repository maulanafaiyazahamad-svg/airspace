# puts pictures into one sheet: sheet.py out.png <columns> <width of one> pics...
import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); im=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; im=[a.resize((w,round(a.height*w/a.width)),Image.LANCZOS) for a in im]; h=max(a.height for a in im); o=Image.new('RGB',(cols*(w+6),-(-len(im)//cols)*(h+6)),(20,20,20))
for i,a in enumerate(im): o.paste(a,((i%cols)*(w+6),(i//cols)*(h+6)))
o.save(out); print(o.size)

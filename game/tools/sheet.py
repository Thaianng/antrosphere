"""Contact sheet: python game/tools/sheet.py out.jpg cols width a.jpg b.jpg …"""
import sys
from PIL import Image
o,c,w,*f=sys.argv[1:]; c=int(c); w=int(w); im=[Image.open(x) for x in f]; h=round(w*im[0].height/im[0].width); s=Image.new('RGB',(c*w,-(-len(im)//c)*h))
for i,x in enumerate(im): s.paste(x.convert('RGB').resize((w,h)),((i%c)*w,(i//c)*h))
s.save(o,quality=92)

"""Launch-site ground: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0) + Terrarium heights → game/public/tex.
   python game/tools/prep_site.py <work dir with o.png oh.npy i.png ih.npy from tiles.py> <out dir>"""
import sys,os
import numpy as np
from PIL import Image,ImageFilter
w,o=sys.argv[1:3]
for k,half,hp in (('o',48,1024),('i',5,768)):
    im=Image.open(os.path.join(w,k+'.png')).convert('RGB'); h=np.load(os.path.join(w,k+'h.npy'))
    s=np.asarray(im.resize((hp,hp),Image.LANCZOS)).astype('f4'); r,g,b=s[...,0],s[...,1],s[...,2]
    wat=((h<4)&(b>r*1.02)).astype('f4')                       # sea: low and blue; the DEM alone misplaces the beach
    m=Image.fromarray((wat*255).astype('u1'))
    for _ in range(2): m=m.filter(ImageFilter.ModeFilter(7))
    m=m.filter(ImageFilter.GaussianBlur(1.2)); wm=np.asarray(m).astype('f4')/255
    from numpy.lib.stride_tricks import sliding_window_view as sw
    r5=7 if k=='i' else 3; hp2=np.pad(h,r5//2,mode='edge'); h=np.median(sw(hp2,(r5,r5)),axis=(2,3))   # DEM spikes on the beach
    h=np.where(wm>.5,0,np.maximum(h,.5))*(1-wm); 
    q=np.clip(np.round(h*16),0,65535).astype('u2')
    Image.fromarray(np.dstack([q>>8,q&255,(wm*255).astype('u1')]).astype('u1'),'RGB').save(os.path.join(o,f'site_{k}_h.png'))
    im.save(os.path.join(o,f'site_{k}.jpg'),quality=84); print(k,'h max',h.max(),'sea',wm.mean())

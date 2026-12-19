import sys,math,os,io,time,urllib.request,concurrent.futures as cf
from PIL import Image
out=sys.argv[1]; kind=sys.argv[2]; lat,lon,half=map(float,sys.argv[3:6]); z=int(sys.argv[6]); px=int(sys.argv[7]); name=sys.argv[8]
import numpy as np
URL={'img':'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg','dem':'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'}[kind]
N=2**z*256
def mx(lo): return (lo+180)/360*N
def my(la): return (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*N
dla=half/111.195; dlo=half/(111.195*math.cos(math.radians(lat)))
x0,x1=mx(lon-dlo),mx(lon+dlo); y0,y1=my(lat+dla),my(lat-dla)
X=range(int(x0//256),int(x1//256)+1); Y=range(int(y0//256),int(y1//256)+1)
print(kind,'tiles',len(X)*len(Y),'src px',round(x1-x0))
def get(a):
    x,y=a
    for k in range(6):
        try:
            return a,urllib.request.urlopen(urllib.request.Request(URL.format(z=z,x=x,y=y),headers={'User-Agent':'Mozilla/5.0 tile-fetch'}),timeout=40).read()
        except Exception as e: err=e; time.sleep(2+3*k)
    raise err
big=Image.new('RGB',(len(X)*256,len(Y)*256))
with cf.ThreadPoolExecutor(6) as ex:
    for (x,y),b in ex.map(get,[(x,y) for x in X for y in Y]): big.paste(Image.open(io.BytesIO(b)).convert('RGB'),((x-X[0])*256,(y-Y[0])*256))
ox,oy=X[0]*256,Y[0]*256
# over < 80 km mercator is linear enough in y to resample with a box crop
if kind=='img':
    im=big.resize((px,px),Image.LANCZOS,box=(x0-ox,y0-oy,x1-ox,y1-oy)); im.save(os.path.join(out,name+'.png'))
else:
    a=np.asarray(big).astype('f8'); h=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    im=Image.fromarray(h.astype('f4'),'F').resize((px,px),Image.BILINEAR,box=(x0-ox,y0-oy,x1-ox,y1-oy)); np.save(os.path.join(out,name+'.npy'),np.asarray(im)); print('h',np.asarray(im).min(),np.asarray(im).max())

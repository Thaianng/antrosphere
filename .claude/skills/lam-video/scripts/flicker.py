"""Flicker scan: 6x6 blocks that change then change back. Usage: /usr/bin/python3 flicker.py video.mp4 /path/to/ffmpeg
Pass = 0 isolated strong hits (amp > 40, no hit on neighbour frames). Clustered hits are normal motion; hits stacked on a running clock/date/counter are digit changes — crop and confirm."""
import sys,subprocess,numpy as np
f=sys.argv[1];W,H=480,270
p=subprocess.Popen([sys.argv[2],'-v','error','-i',f,'-vf',f'scale={W}:{H},format=gray','-f','rawvideo','-'],stdout=subprocess.PIPE)
buf=[];i=0;hits=[]
def blk(d):return d.reshape(H//6,6,W//6,6).mean(axis=(1,3))
while True:
  b=p.stdout.read(W*H)
  if len(b)<W*H:break
  buf.append(np.frombuffer(b,np.uint8).reshape(H,W).astype(np.float32));buf=buf[-3:]
  if len(buf)==3:
    a,m,c=buf;d1=blk(abs(m-a));d2=blk(abs(c-m));d02=blk(abs(c-a))
    s=np.minimum(d1,d2)-d02  # changed and changed back
    k=s.max()
    if k>12:
      y,x=np.unravel_index(s.argmax(),s.shape);hits.append((i-1,round(float(k),1),x*6,y*6,int((s>12).sum())))
  i+=1
fs={h[0] for h in hits};iso=[h for h in hits if h[1]>40 and h[0]-1 not in fs and h[0]+1 not in fs]
print('frames',i,'hits',len(hits),'ISOLATED_STRONG',len(iso))
for h in iso:print(h)

"""Find motion jerks: frames where the frame-to-frame change jumps or drops against its neighbours.
usage: python jerk.py out/R-xxx.mp4 [segment=200]
Prints every jerk, the join check at each render-segment boundary, and the loop difference (last vs first frame).
A jerk at a segment join means a stale segment (code changed after it was rendered); elsewhere it is camera/HUD motion
that starts, stops or pops without easing."""
import subprocess,sys,numpy as np
f=sys.argv[1];seg=int(sys.argv[2]) if len(sys.argv)>2 else 200
W,H=135,240
probe=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',f],capture_output=True,text=True).stdout.split(',')
if int(probe[0])>int(probe[1]):W,H=240,135
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H},format=gray','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(np.float32)
d=np.abs(np.diff(F,axis=0)).mean(axis=(1,2));n=0
for i in range(3,len(d)-3):
    loc=np.median(np.r_[d[i-3:i],d[i+1:i+4]])
    if (d[i]>0.3 and d[i]>1.8*loc+0.08) or (loc>0.4 and d[i]<0.3*loc):
        print(f'jerk frame {i}->{i+1} (t={(i+1)/60:.2f}s) diff {d[i]:.2f} local {loc:.2f}{"  <- segment join" if (i+1)%seg==0 else ""}');n+=1
print(f'frames {len(F)} jerks {n} loop {np.abs(F[0]-F[-1]).mean():.2f}')

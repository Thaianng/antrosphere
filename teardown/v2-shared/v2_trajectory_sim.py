import math, sys
R=6371e3; mu=3.986e14; g0=9.80665
Ae=math.pi/4*0.735**2; Sref=math.pi/4*1.651**2
def atm(h):
    # US76 simple
    if h<11000: T=288.15-0.0065*h; p=101325*(T/288.15)**5.2559
    elif h<20000: T=216.65; p=22632*math.exp(-(h-11000)/6341.6)
    elif h<32000: T=216.65+0.001*(h-20000); p=5474.9*(T/216.65)**-34.163
    elif h<47000: T=228.65+0.0028*(h-32000); p=868.02*(T/228.65)**-12.201
    elif h<51000: T=270.65; p=110.91*math.exp(-(h-47000)/7922)
    elif h<71000: T=270.65-0.0028*(h-51000); p=66.939*(T/270.65)**12.201
    else: T=max(214.65-0.002*(h-71000),186.9); p=3.956*math.exp(-(h-71000)/5800)
    rho=p/(287.05*T); a=math.sqrt(1.4*287.05*T); return p,rho,a
def cd(M):
    # V-2 axial drag coefficient vs Mach (shape from Peenemuende wind-tunnel curves as reproduced in modern reconstructions; [E])
    pts=[(0,0.15),(0.8,0.16),(1.0,0.30),(1.2,0.37),(1.5,0.33),(2.0,0.27),(3.0,0.21),(4.0,0.18),(5.0,0.17),(8,0.16)]
    for (a,ca),(b,cb) in zip(pts,pts[1:]):
        if M<=b: return ca+(cb-ca)*(M-a)/(b-a)
    return pts[-1][1]
Fvac=float(sys.argv[5]); mdot=float(sys.argv[6])
m0=float(sys.argv[1]) if len(sys.argv)>1 else 12800
vcut=float(sys.argv[2]) if len(sys.argv)>2 else 1600
pitch_end=float(sys.argv[3]) if len(sys.argv)>3 else 47
tpe=float(sys.argv[4]) if len(sys.argv)>4 else 50
def thrust_level(t):
    # main stage ramp: 8 t at t=-2..0 -> 25 t; liftoff t=0 when F>W. treat t=0 liftoff with F ramping 13->25 t over 2 s
    return min(1.0, 0.52+0.48*t/2.0) if t<2 else 1.0
def pitch(t):
    if t<4: return 0.0
    if t>=tpe: return math.radians(pitch_end)
    x=(t-4)/(tpe-4); return math.radians(pitch_end)*(3*x*x-2*x**3)*0.0+math.radians(pitch_end)*x  # linear tilt
# state in local planar polar: r, phi (downrange angle), vr, vt
r=R; phi=0; vr=0; vt=0; m=m0; t=0; dt=0.01
burning=True; out=[]; cut=None; reduced=None
hist=[]
while True:
    h=r-R; p,rho,a=atm(max(h,0)); v=math.hypot(vr,vt)
    if burning:
        lvl=thrust_level(t)
        if reduced is not None: lvl=8/25.
        F=(Fvac-p*Ae)*lvl if lvl==1 or reduced is not None else (Fvac-101325*Ae)*lvl
        md=mdot*(lvl if reduced is None else 0.35)
        th=pitch(t)
        # thrust direction: angle th from local vertical (toward downrange)
        Fr=F*math.cos(th); Ft=F*math.sin(th)
    else: Fr=Ft=0; md=0
    D=0.5*rho*v*v*Sref*cd(v/a) if v>0 else 0
    Dr=-D*vr/v if v>0 else 0; Dt=-D*vt/v if v>0 else 0
    gr=-mu/r**2
    ar=(Fr+Dr)/m+gr+vt*vt/r; at=(Ft+Dt)/m-vr*vt/r
    acc=math.hypot((Fr+Dr)/m,(Ft+Dt)/m)/g0
    hist.append((t,h,v,acc,phi*R,m,0.5*rho*v*v,v/a,math.degrees(math.atan2(vr,vt)) if v>0 else 90))
    vr+=ar*dt; vt+=at*dt; r+=vr*dt; phi+=vt/r*dt; m-=md*dt; t+=dt
    if burning and reduced is None and v>=vcut-35: reduced=t
    if burning and v>=vcut: burning=False; cut=(t,h,v,phi*R,m,math.degrees(math.atan2(vt,vr)))
    if r<R and t>5: break
print("cutoff t=%.1f h=%.1f km v=%.0f x=%.1f km m=%.0f kg vel angle from vertical %.1f"%(cut[0],cut[1]/1e3,cut[2],cut[3]/1e3,cut[4],cut[5]))
ap=max(hist,key=lambda x:x[1]); print("apogee t=%.0f h=%.1f km x=%.1f km"%(ap[0],ap[1]/1e3,ap[4]/1e3))
last=hist[-1]; print("impact t=%.0f v=%.0f range=%.1f km"%(last[0],last[2],last[4]/1e3))
vl=[x[2] for x in hist]; 
# impact angle
mq=max([x for x in hist if x[0]<cut[0]],key=lambda x:x[6]); print("maxq t=%.1f h=%.1f v=%.0f q=%.0f Pa"%(mq[0],mq[1]/1e3,mq[2],mq[6]))
mach1=next(x for x in hist if x[7]>=1); print("Mach1 t=%.1f h=%.1f"%(mach1[0],mach1[1]/1e3))
step=int(round(5/dt))
for i in range(0,len(hist),step):
    x=hist[i]
    if x[0]<=cut[0]+0.01 or abs(x[0]%30)<0.01:
        print("%5.0f %7.2f %6.0f %5.2f %7.1f %6.0f"%(x[0],x[1]/1e3,x[2],x[3],x[4]/1e3,x[5]))
print("TABLE t h_km v M accel_g(thrust+drag)/g0 x_km mass gamma_deg_above_horizon")
for i in range(0,len(hist)):
    x=hist[i]; tt=round(x[0],2)
    if (tt<=70 and abs(tt-round(tt/5)*5)<0.005) or (tt>70 and abs(tt-round(tt/20)*20)<0.005) or i==len(hist)-1:
        print("%5.0f %6.1f %5.0f %4.1f %5.2f %6.1f %5.0f %5.0f"%(x[0],x[1]/1e3,x[2],x[7],x[3],x[4]/1e3,x[5],x[8]))

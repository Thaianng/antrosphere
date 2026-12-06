import math as m
R=6378.137; mu=398600.4418; J2=1.08263e-3
hp,ha=173.,498.; inc=m.radians(64.8)
rp,ra=R+hp,R+ha  # use equatorial R for altitude (simple)
a=(rp+ra)/2; e=(ra-rp)/(ra+rp); n=m.sqrt(mu/a**3); P=2*m.pi/n
p=a*(1-e*e)
dOm=-1.5*n*J2*(R/p)**2*m.cos(inc)
dw=0.75*n*J2*(R/p)**2*(5*m.cos(inc)**2-1)
we=7.292115e-5
lat0,lon0=m.radians(45.920),m.radians(63.342)  # pad 1/5
u0=m.asin(m.sin(lat0)/m.sin(inc)); dl=m.atan2(m.cos(inc)*m.sin(u0),m.cos(u0))
node0=lon0-dl   # Earth-fixed node longitude at T0 (orbit plane through pad at liftoff)
tins=526.
import sys
D=float(sys.argv[1]) if len(sys.argv)>1 else 1700.  # downrange at insertion km (E)
uins=u0+D/R   # arg of latitude at insertion (perigee assumed there)
def kepler(M):
    E=M
    for _ in range(20): E=E-(E-e*m.sin(E)-M)/(1-e*m.cos(E))
    return 2*m.atan2(m.sqrt(1+e)*m.sin(E/2),m.sqrt(1-e)*m.cos(E/2)),a*(1-e*m.cos(E))
# sun: simple low-precision algorithm (Astronomical Almanac)
def sun(jd):
    d=jd-2451545.0; L=m.radians((280.460+0.9856474*d)%360); g=m.radians((357.528+0.9856003*d)%360)
    lam=L+m.radians(1.915)*m.sin(g)+m.radians(0.020)*m.sin(2*g); eps=m.radians(23.439-4e-7*d)
    ra_=m.atan2(m.cos(eps)*m.sin(lam),m.cos(lam)); dec=m.asin(m.sin(eps)*m.sin(lam))
    gmst=m.radians((280.46061837+360.98564736629*d)%360)
    return dec,(ra_-gmst)  # subsolar lat, lon (east)
JD0=2438837.5+7/24  # 1965-03-18 07:00 UTC ; JD of 1965-03-18 0h = 2438837.5
def state(t):
    # t seconds after liftoff
    w_=dw*(t-tins); Om=dOm*(t-tins)
    M=n*(t-tins); nu,r=kepler(M)
    u=uins+nu+w_
    # inertial-equivalent: node longitude in Earth frame decreases by Earth rotation
    node=node0-we*t+Om
    lat=m.asin(m.sin(inc)*m.sin(u)); lon=node+m.atan2(m.cos(inc)*m.sin(u),m.cos(u))
    return lat,lon,r,u
def ecef(lat,lon,r): return (r*m.cos(lat)*m.cos(lon),r*m.cos(lat)*m.sin(lon),r*m.sin(lat))
def info(t,label):
    lat,lon,r,u=state(t); jd=JD0+t/86400
    sd,sl=sun(jd)
    S=ecef(sd,sl,1.0); X=ecef(lat,lon,r)
    up=[c/r for c in X]
    cosz=sum(a_*b for a_,b in zip(up,S)); el=m.degrees(m.asin(cosz))
    # velocity direction (numerical)
    lat2,lon2,r2,_=state(t+1); X2=ecef(lat2,lon2,r2)
    v=[b-a_ for a_,b in zip(X,X2)]
    # horizontal components
    vh=[vi-sum(vv*uu for vv,uu in zip(v,up))*ui for vi,ui in zip(v,up)]; nv=math_norm(vh); vh=[c/nv for c in vh]
    Sh=[si-cosz*ui for si,ui in zip(S,up)]; ns=math_norm(Sh)
    left=cross(up,vh)
    az=m.degrees(m.atan2(sum(a_*b for a_,b in zip(Sh,left)),sum(a_*b for a_,b in zip(Sh,vh))))
    # shadow (cylindrical): behind earth if X.S<0 and perp dist<R
    dot=sum(a_*b for a_,b in zip(X,S)); perp=m.sqrt(max(0,r*r-dot*dot))
    lit=not(dot<0 and perp<R)
    # heading
    north=(-m.sin(lat)*m.cos(lon),-m.sin(lat)*m.sin(lon),m.cos(lat)); east=(-m.sin(lon),m.cos(lon),0)
    hd=m.degrees(m.atan2(sum(a_*b for a_,b in zip(vh,east)),sum(a_*b for a_,b in zip(vh,north))))%360
    hh,mm=divmod(int(7*3600+t),3600); mm,ss=divmod(mm,60)
    print(f"{label:22s} {hh:02d}:{mm:02d}:{ss:02d}UTC lat {m.degrees(lat):6.2f} lon {((m.degrees(lon)+180)%360)-180:7.2f} alt {r-R:5.0f} hdg {hd:5.1f} sunEl {el:5.1f} sunAz_vs_vel(+left) {az:6.1f} lit {lit} subsolar {m.degrees(sd):.2f},{((m.degrees(sl)+180)%360)-180:.2f}")
def math_norm(v): return m.sqrt(sum(c*c for c in v))
def cross(a_,b): return (a_[1]*b[2]-a_[2]*b[1],a_[2]*b[0]-a_[0]*b[2],a_[0]*b[1]-a_[1]*b[0])
print(f"a={a:.1f} e={e:.4f} P={P/60:.2f} min D={D}")
for lab,hms in [("insertion",(7,8,46)),("depress done",(8,28,13)),("outer hatch opens",(8,32,54)),("hatch opens (alt)",(8,32,31)),("EGRESS",(8,34,51)),("EVA +5min",(8,39,51)),("back in airlock",(8,47,0)),("outer hatch closed",(8,48,34)),("repress start",(8,51,54))]:
    t=hms[0]*3600+hms[1]*60+hms[2]-7*3600; info(t,lab)
# shadow entry search after egress
prev=None
for t in range(int(1.5*3600),int(2.6*3600)):
    lat,lon,r,u=state(t); S=ecef(*sun(JD0+t/86400)[:1],0,1) if False else None
    jd=JD0+t/86400; sd,sl=sun(jd); Sv=ecef(sd,sl,1); X=ecef(lat,lon,r)
    dot=sum(a_*b for a_,b in zip(X,Sv)); perp=m.sqrt(max(0,r*r-dot*dot)); lit=not(dot<0 and perp<R)
    if prev is not None and lit!=prev:
        info(t,"SHADOW "+("exit" if lit else "entry"))
    prev=lit

// Shared GLSL: one spherical Earth + single-scattering air used by the sky pass and by the local terrain, so both always agree.
// Units: km. Frame: pad frame (x east, y up, z south), camera given by its height uH and the local up there uUp.
export const ATMO = /* glsl */`
const float R=6371.,HTOP=100.,HR=8.,HM=1.2,PI=3.14159265,SUNI=22.;
const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3);const float BM=2.2e-3,BME=2.5e-3;
uniform float uH;uniform vec3 uUp,uSun;uniform mat3 uEcef;uniform sampler2D tCloud;uniform float uTime,uCloudK;
float hash(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return s;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float chap(float h,float mu,float H){float X=(R+h)/H,c=sqrt(1.5708*X);
 if(mu>=0.)return H*exp(-h/H)*c/(c*mu+1.);
 float s=sqrt(max(1.-mu*mu,0.)),h0=(R+h)*s-R,c0=sqrt(1.5708*(R+h0)/H);
 return H*(2.*exp(clamp(-h0/H,-60.,60.))*c0-exp(-h/H)*c/(1.-c*mu));}
vec3 sunT(float h,float mu){return exp(-min(BR*chap(h,mu,HR)+BME*chap(h,mu,HM),vec3(60.)));}
vec2 shell(float H,float mu){float b=(R+uH)*mu,c=(uH-H)*(2.*R+uH+H),d=b*b-c;if(d<0.)return vec2(-1.);float s=sqrt(d),q=b>0.?-b-s:-b+s;if(abs(q)<1e-9)return vec2(0.);float t=c/q;return vec2(min(q,t),max(q,t));}
float hAt(float mu,float t){float d=uH*(2.*R+uH)+2.*(R+uH)*mu*t+t*t;return d/(R+sqrt(max(R*R+d,0.)));}
// in-scattered light L and transmittance Tr along rd between t0 and t1
void air(vec3 rd,float t0,float t1,float ground,int N,out vec3 L,out vec3 Tr){
 float mu=dot(uUp,rd),nu=dot(rd,uSun),phR=.0597*(1.+nu*nu),g=.78,phM=.0796*(1.-g*g)/pow(1.+g*g-2.*g*nu,1.5);
 vec2 od=vec2(0.);L=vec3(0.);bool inside=uH<HTOP;float a=0.;
 for(int i=0;i<N;i++){float s=float(i+1)/float(N),b=inside?s*s:ground>.5?1.-pow(max(1.-s,1e-6),1.6):s,t=t0+(t1-t0)*(a+b)*.5,ds=(t1-t0)*(b-a);a=b;
  float h=max(hAt(mu,t),0.),ms=dot(normalize(uUp*(R+uH)+rd*t),uSun);vec2 d=vec2(exp(-h/HR),exp(-h/HM))*ds;
  vec3 tv=BR*(od.x+.5*d.x)+BME*(od.y+.5*d.y),ts=BR*chap(h,ms,HR)+BME*chap(h,ms,HM),sc=BR*d.x*phR+BM*d.y*phM,iso=(BR*d.x*vec3(.85,.92,1.2)+BM*d.y*vec3(1.05,1.,1.1))*.0796;
  L+=SUNI*(exp(-min(tv+ts,vec3(60.)))*sc+exp(-min(tv+ts*.3,vec3(60.)))*iso*.35);od+=d;}
 Tr=exp(-(BR*od.x+BME*od.y));}
const float HC=4.5;
float cloudD(vec3 n){vec3 e=uEcef*n;float la=asin(clamp(e.z,-1.,1.)),lo=atan(e.y,e.x);vec2 p=n.xz*R;float far=n.y>0.?smoothstep(250.,900.,length(p)):1.;
 float w=0.;if(far>0.){float c=textureLod(tCloud,vec2(lo/(2.*PI)+.5,la/PI+.5),uH>6000.?1.:0.).r;vec2 q=vec2(lo,la);w=smoothstep(.2,1.05,c*(.62+.42*fbm(q*60.)+.62*fbm(q*330.+5.)));}
 float l=0.;if(far<1.){float cl=.12+.88*smoothstep(4.,17.,length(p-vec2(1.,-2.)));cl*=1.-.9*smoothstep(.72,.93,dot(normalize(p+1e-4),vec2(.373,-.928)))*(1.-smoothstep(70.,150.,length(p)));p+=vec2(uTime*.006,0.);float b=fbm(p*.045+3.1),f=fbm(p*.3+11.);l=smoothstep(.555,.7,b*.5+f*.5)*.95*cl;}
 return mix(l,w,far)*uCloudK;}
// cloud deck seen along the ray up to tmax: rgb premultiplied, a = cover
vec4 clouds(vec3 rd,float tmax){float mu=dot(uUp,rd);vec2 s=shell(HC,mu);float t=uH>HC?s.x:s.y;if(t<=0.||t>tmax)return vec4(0.);
 vec3 n=normalize(uUp*(R+uH)+rd*t);float d=cloudD(n);if(d<.004)return vec4(0.);
 float ndl=dot(n,uSun);vec3 tang=normalize(uSun-n*ndl);float d2=cloudD(normalize(n+tang*(.45/R)));
 float lit=clamp(.8+(d-d2)*1.1,.35,1.);vec3 E=SUNI*sunT(HC,ndl)*smoothstep(-.08,.12,ndl);
 vec3 c=(uH>HC?lit:lit*.8+.12)*.85/PI*E*(.35+.75*max(ndl,0.))+SUNI*vec3(.016,.024,.04)*smoothstep(-.1,.3,ndl);
 float a=d*smoothstep(0.,.5,abs(uH-HC))*(uH<HC?smoothstep(.02,.16,mu):1.);vec3 L,Tr;float t0=uH>HTOP?max(shell(HTOP,mu).x,0.):0.;air(rd,t0,t,1.,5,L,Tr);
 return vec4((c*Tr+L)*a,a);}
float cloudShade(vec3 n){float ndl=max(dot(n,uSun),.15);return 1.-.6*cloudD(normalize(n+(uSun-n*dot(n,uSun))*(HC/R)/ndl));}
vec3 sea(vec3 base,vec3 n,vec3 rd,vec3 E,float rough,vec3 skyc){vec3 h=normalize(uSun-rd);float nh=max(dot(n,h),0.),k=2./(rough*rough),F=.02+.98*pow(clamp(1.-dot(-rd,n),0.,1.),5.);
 return base/PI*(E*max(dot(n,uSun),0.)+skyc*PI*.6)+skyc*F*.8+E*(.02+.5*pow(clamp(1.-dot(uSun,h),0.,1.),5.))*pow(nh,k)*(k+2.)/(8.*PI);}
`
export const SKY_VERT = /* glsl */`varying vec2 vNdc;void main(){vNdc=position.xy;gl_Position=vec4(position.xy,1.,1.);}`
export const SKY_FRAG = /* glsl */`precision highp float;${ATMO}
uniform sampler2D tDay,tNight,tSpec,tIndo,tStars,tSky;uniform mat4 uPI;uniform vec3 uHdr;uniform mat3 uCamR;varying vec2 vNdc;uniform float uStars;
void main(){
 vec4 v=uPI*vec4(vNdc,0.,1.);vec3 rd=normalize(uCamR*normalize(v.xyz/v.w));
 float mu=dot(uUp,rd);vec2 g=shell(0.,mu),top=shell(HTOP,mu);float tg=g.x>0.?g.x:-1.;vec3 col=vec3(0.);
 vec3 O=uUp*(R+uH),n=normalize(O+rd*(tg>0.?tg:max(-dot(O,rd),0.)));
 vec3 e=uEcef*n;vec2 ll=vec2(atan(e.y,e.x),asin(clamp(e.z,-1.,1.))),uv=vec2(ll.x/(2.*PI)+.5,ll.y/PI+.5),dx=dFdx(uv),dy=dFdy(uv);dx.x=fract(dx.x+.5)-.5;dy.x=fract(dy.x+.5)-.5;
 vec2 iu=vec2((degrees(ll.x)-96.)/24.,(degrees(ll.y)-4.)/24.),ix=dx*15.*vec2(1.,.5),iy=dy*15.*vec2(1.,.5);
 float t0=uH>HTOP?max(top.x,0.):0.,t1=tg>0.?tg:top.y;bool airy=top.y>0.;
 if(tg>0.){
  float ndl=dot(n,uSun);vec3 alb=lin(textureGrad(tDay,uv,dx,dy).rgb);float oc=textureGrad(tSpec,uv,dx,dy).r;
  vec2 ed=min(iu,1.-iu);float w=smoothstep(0.,.06,min(ed.x,ed.y));if(w>0.){vec3 q=lin(textureGrad(tIndo,iu,ix,iy).rgb);alb=mix(alb,q,w);}
  float gl=dot(alb,vec3(.333));alb=max(mix(vec3(gl),alb,1.22)*1.25,0.);oc=smoothstep(.3,.7,oc);alb=mix(alb,max(alb,vec3(.006,.028,.062)),oc);
  vec3 Ts=sunT(0.,ndl),E=SUNI*Ts*cloudShade(n),sk=SUNI*vec3(.012,.024,.048)*smoothstep(-.12,.35,ndl);
  vec3 land=alb/PI*(E*max(ndl,0.)+sk*PI);col=mix(land,sea(alb,n,rd,E,.22,sk),oc);
  col+=lin(textureGrad(tNight,uv,dx,dy).rgb)*vec3(1.,.72,.42)*1.6*smoothstep(.06,-.12,ndl);
 }else{
  vec3 s=uEcef*rd;vec2 su=vec2(atan(s.y,s.x)/(2.*PI)+.5,asin(clamp(s.z,-1.,1.))/PI+.5);col=lin(textureLod(tStars,su,0.).rgb)*uStars;
  float sd=dot(rd,uSun);col+=vec3(1.,.95,.88)*(smoothstep(.999975,.999985,sd)*2400.+pow(max(sd,0.),9000.)*30.);
 }
 vec3 L=vec3(0.),Tr=vec3(1.);if(airy&&t1>t0)air(rd,t0,t1,tg>0.?1.:0.,18,L,Tr);
 col=col*Tr+L;
 vec4 c=clouds(rd,tg>0.?tg:1e9);col=col*(1.-c.a)+c.rgb;
 // the photographed sky, only from near the ground and above the haze of the horizon
 float hk=uHdr.x*smoothstep(.035,.15,rd.y);if(hk>0.){vec3 q=textureLod(tSky,vec2(atan(rd.z,rd.x)/(2.*PI)+.5-uHdr.y,asin(clamp(rd.y,0.,1.))*2./PI),0.).rgb;q=pow(q,vec3(2.4))*4.*uHdr.z;float gy=dot(q,vec3(.2,.7,.1));q=max(mix(vec3(gy),q,1.45),0.);float sd=dot(rd,uSun);q+=vec3(1.,.95,.88)*(smoothstep(.999975,.999985,sd)*2400.+pow(max(sd,0.),9000.)*30.+pow(max(sd,0.),600.)*1.6);col=mix(col,q,hk);}
 gl_FragColor=vec4(min(col,vec3(900.)),1.);}`

export const GROUND_VERT = /* glsl */`varying vec3 vP,vN;varying vec2 vU;attribute vec2 guv;void main(){vP=position;vN=normal;vU=guv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const GROUND_FRAG = /* glsl */`precision highp float;${ATMO}
uniform sampler2D tImg,tHt,tSand,tSandN,tGrav,tGravN;uniform vec3 uCam;uniform float uEdge;varying vec3 vP,vN;varying vec2 vU;
void main(){
 vec3 dv=vP-uCam;float dm=length(dv),dk=dm*1e-3;vec3 rd=dv/dm,n=normalize(vN),nG=normalize(vP*1e-3+vec3(0.,R,0.));
 vec3 alb=lin(texture(tImg,vU).rgb);float wb=texture(tHt,vU).b,w=smoothstep(.35,.65,wb);
 float gl=dot(alb,vec3(.333));alb=max(mix(vec3(gl),alb,.95)*vec3(1.06,.95,1.16),0.);alb*=.84/(1.+1.1*gl);{float gq=dot(alb,vec3(.333));alb=mix(alb,gq*vec3(1.3,1.02,.72),.55*exp(-dm/2600.)*smoothstep(.1,.2,gl));}
 vec2 p=vP.xz;float d1=fbm(p*.02),d2=fbm(p*.11+7.),d3=fbm(p*.9),f1=exp(-dm/9000.),f2=exp(-dm/2200.),f3=exp(-dm/350.);
 alb*=1.+f1*(d1-.5)*.35+f2*(d2-.5)*.5+f3*(d3-.5)*.5;
 float shr=smoothstep(.60,.68,d2)*f2*(1.-smoothstep(.0,.5,gl-.18));alb=mix(alb,vec3(.045,.07,.025),shr*.75);
 n=normalize(n+vec3(d2-.5,0.,d1-.5)*.5*f2+vec3(d3-.5,0.,vn(p*1.3)-.5)*.5*f3);
 // scanned sand and gravel under the feet: colour relative to its own mean, so the satellite colour still leads
 if(dm<1600.){vec2 a1=p/3.4,a2=mat2(.8,.6,-.6,.8)*p/11.7;float gm=smoothstep(.46,.6,d2+.18*(d3-.5)),fa=exp(-dm/520.),fb=exp(-dm/150.);
  vec3 s1=lin(texture(tSand,a1).rgb)/lin(textureLod(tSand,a1,10.).rgb),s2=lin(texture(tSand,a2).rgb)/lin(textureLod(tSand,a2,10.).rgb),g1=lin(texture(tGrav,a1*.8).rgb)/lin(textureLod(tGrav,a1,10.).rgb);
  vec3 k=mix(s1*mix(vec3(1.),s2,.6),g1*mix(vec3(1.),s2,.4),gm);alb*=mix(vec3(1.),min(k,vec3(2.2))*.9,fa);
  vec2 nn=mix(texture(tSandN,a1).xy,texture(tGravN,a1*.8).xy,gm)*2.-1.;n=normalize(n+vec3(nn.x,0.,-nn.y)*1.1*fb);}
 float sh=cloudShade(nG);vec3 E=SUNI*sunT(.02,dot(nG,uSun))*sh,sk=SUNI*vec3(.016,.027,.045);
 vec3 col=alb/PI*(E*max(dot(n,uSun),0.)+sk*PI);
 if(w>.01){float r=mix(.09,.26,smoothstep(300.,9000.,dm)),a=(1.-smoothstep(200.,6000.,dm));vec2 q=p*.05+uTime*vec2(.35,.1),q2=p*.21-uTime*vec2(.2,.45);
  vec3 wn=normalize(vec3((vn(q)-.5)*.16+(vn(q2)-.5)*.2*a,1.,(vn(q+31.)-.5)*.16+(vn(q2+9.)-.5)*.2*a));wn=normalize(mix(nG,wn,.25+.75*a));
  float shore=1.-smoothstep(.5,1.,wb);vec3 wa=mix(vec3(.008,.05,.085),vec3(.03,.19,.2),shore);
  col=mix(col,sea(wa,wn,rd,E,r,sk*3.),w);
  float foam=smoothstep(.3,.5,w)*(1.-smoothstep(.55,.92,w))*smoothstep(.35,.7,vn(p*.06+vec2(uTime*.25,0.))+.25);col=mix(col,vec3(.75)/PI*E*.8,foam*.7);}
 vec3 L,Tr;float mu=dot(uUp,rd),t0=uH>HTOP?max(shell(HTOP,mu).x,0.):0.;air(rd,t0,dk,1.,7,L,Tr);col=col*Tr+L;
 vec4 c=clouds(rd,dk);col=col*(1.-c.a)+c.rgb;
 float ed=uEdge>0.?1.-smoothstep(uEdge*.72,uEdge*.98,max(abs(vP.x),abs(vP.z))):1.;
 gl_FragColor=vec4(min(col,vec3(400.)),ed);}`

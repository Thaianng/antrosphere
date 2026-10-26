/** Local-space procedural materials remain detailed while the user orbits either side. */
const NOISE = /* glsl */ `
uniform highp sampler3D noiseMap;
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(noiseMap,(i+f+.5)/64.).r;}
float fbm(vec3 p){return noise3(p)*.5333+noise3(p*2.03+7.1)*.2667+noise3(p*4.07+3.7)*.1333+noise3(p*8.17+1.3)*.0667;}
`
const VERTEX_NOISE = /* glsl */ `
float hash3(vec3 p){p=fract(p*.3183099+.17);p*=19.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise3(p)*.57+noise3(p*2.03+7.1)*.28+noise3(p*4.07+3.7)*.15;}
`

// Local aftermath is enlarged for inspection; it is independent of whole-planet binding energy.
const SCAR = /* glsl */ `
uniform float scarKind; uniform float scarGrowth; uniform float scarRadius;
uniform float scarAge; uniform float scarHeat; uniform float scarStretch;
uniform vec3 scarTangent;
float scarDistance(vec3 p){
 vec3 d=p-hitDirection;
 d-=scarTangent*dot(d,scarTangent)*(1.-1./max(1.,scarStretch));
 return length(d)/max(.0001,scarRadius*max(.08,sqrt(scarGrowth)));
}
float scarRelief(vec3 p){
 if(scarKind<.5||scarGrowth<=0.)return 0.;
 float r=scarDistance(p);
 if(scarKind<1.5){
   float bowl=pow(1.-smoothstep(0.,.88,r),1.4);
   float rim=exp(-pow((r-.96)*11.,2.));
   return scarGrowth*scarRadius*(-.16*bowl+.045*rim);
 }
 if(scarKind>2.5){
   float cavity=-.025*exp(-r*r*4.)*exp(-scarAge/8.);
   float waves=.004*sin(r*18.-scarAge*3.)*exp(-r*.8-scarAge/24.);
   return scarGrowth*scarRadius*(cavity+waves);
 }
 return 0.;
}`

export const PLANET_VERTEX = /* glsl */ `
uniform vec4 craters[28]; uniform float seed; uniform vec3 hitDirection; uniform float fracture; uniform float reliefAmount;
uniform float fragmentSpread; attribute vec3 fragmentCenter;
varying vec3 vLocal; varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv;
${VERTEX_NOISE}
${SCAR}
void main(){
 vec3 p=length(position)>0.00001?normalize(position):normalize(fragmentCenter); vUv=uv;
 float height=(fbm(p*9.+seed)-.5)*.028+(noise3(p*94.+seed)-.5)*.003;
 for(int i=0;i<28;i++){
   float r=sqrt(max(0.,2.-2.*dot(p,craters[i].xyz)))/craters[i].w;
   height+=craters[i].w*(-.075*(1.-smoothstep(.18,.9,r))+.025*exp(-pow((r-.95)*9.,2.)));
 }
 float dent=exp((dot(p,hitDirection)-1.)*17.)*fracture;
 height-=dent*.115;
 height+=dent*(noise3(p*24.+seed)-.35)*.09;
 vLocal=p; vec3 sculpted=position*(1.+height*reliefAmount)+p*scarRelief(p)+fragmentCenter*fragmentSpread;
 vec3 geoNormal=normal;
 if(fragmentSpread>.001){
   vec3 axis=normalize(fragmentCenter+vec3(.17,.36,.73)); float a=fragmentSpread*.6;
   vec3 q=sculpted-fragmentCenter*(1.+fragmentSpread);
   sculpted=fragmentCenter*(1.+fragmentSpread)+q*cos(a)+cross(axis,q)*sin(a)+axis*dot(axis,q)*(1.-cos(a));
   geoNormal=normal*cos(a)+cross(axis,normal)*sin(a)+axis*dot(axis,normal)*(1.-cos(a));
 }
 vec4 world=modelMatrix*vec4(sculpted,1.); vWorld=world.xyz;
 vNormal=normalize(mat3(modelMatrix)*geoNormal);
 gl_Position=projectionMatrix*viewMatrix*world;
}`

export const PLANET_FRAGMENT = /* glsl */ `
uniform float seed; uniform float heat; uniform float fracture; uniform int palette; uniform float bodyIndex;
uniform vec3 hitDirection; uniform vec3 impactPosition; uniform float impactLight;
uniform sampler2D surfaceMap; uniform sampler2D oceanMap;
uniform sampler2D referenceMap; uniform float useReference; uniform float reliefAmount;
uniform float projectileMaterial;
varying vec3 vLocal; varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv;
${NOISE}
${SCAR}
void main(){
 vec3 p=normalize(vLocal),N=normalize(vNormal),V=normalize(cameraPosition-vWorld);
 vec3 dx=dFdx(vWorld),dy=dFdy(vWorld);
 vec3 crustMap=texture2D(surfaceMap,vUv).rgb;
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float medium=1.-smoothstep(.25,.75,footprint*135.);
 float micro=1.-smoothstep(.25,.75,footprint*610.);
 float detail=(fbm(p*135.+seed)*.012*medium+noise3(p*610.+seed)*.0015*micro+crustMap.r*.035)*reliefAmount+scarRelief(p)*2.8;
 vec3 surfaceGradient=cross(dy,N)*dFdx(detail)+cross(N,dx)*dFdy(detail);
 float determinant=dot(dx,cross(dy,N));
 N=normalize(abs(determinant)*N-sign(determinant)*surfaceGradient);
 vec3 warp=vec3(fbm(p*4.+seed),fbm(p*4.+seed+13.),fbm(p*4.+seed+27.));
 float mineral=fbm(p*20.+warp*3.+seed),grain=noise3(p*290.+seed);
 float ridges=pow(1.-abs(fbm(p*12.+warp*2.+seed)*2.-1.),65.);
 float fine=pow(1.-abs(noise3(p*84.+warp*3.)*2.-1.),95.);
 float cap=exp((dot(p,hitDirection)-1.)*3.8);
 float melt=heat*(.012+cap*.988);
 float channels=clamp(ridges*.8+fine*.25,0.,1.);
 float iron=smoothstep(.38,.65,fbm(p*3.6+seed));
 vec3 basalt=(.045+crustMap*.95)*mix(vec3(.88,.76,.66),vec3(.8,.23,.105),iron);
 vec3 albedo=basalt;
 if(palette==1){
   float land=smoothstep(.47,.535,fbm(p*2.6+seed+warp*.25));
   vec3 ocean=mix(vec3(.006,.045,.09),vec3(.015,.18,.23),mineral);
   vec3 earth=mix(vec3(.07,.15,.065),vec3(.44,.31,.15),mineral);
   earth=mix(earth,vec3(.55,.58,.51),smoothstep(.72,.91,abs(p.y)));
   albedo=mix(mix(ocean,earth,land),texture2D(oceanMap,vUv).rgb,.85);
   float clouds=smoothstep(.56,.72,fbm(p*8.+warp*2.+vec3(0.,seed,0.)));
   albedo=mix(albedo,vec3(.72,.79,.81),clouds*.78);
 }else if(palette==2){
   albedo=mix(vec3(.035,.17,.22),vec3(.6,.78,.82),smoothstep(.28,.7,mineral));
   albedo=mix(albedo,vec3(.014,.11,.17),channels*.55);
 }
 if(projectileMaterial>.5){
   albedo=projectileMaterial<1.5?mix(vec3(.055,.045,.038),vec3(.15,.13,.11),mineral):
     projectileMaterial<2.5?mix(vec3(.13,.11,.085),vec3(.35,.31,.25),mineral):mix(vec3(.12,.13,.14),vec3(.4,.36,.3),mineral);
 }
 if(useReference>.5)albedo=texture2D(referenceMap,vUv).rgb;
 albedo*=mix(1.,.78+grain*.43,reliefAmount);
 albedo=mix(albedo,basalt,min(1.,cap*fracture*.9));
 float localScar=scarDistance(p), scarMask=0.;
 if(bodyIndex<.5&&scarKind>.5){
   float uneven=.9+noise3(p*145.+seed)*.2;
   scarMask=(1.-smoothstep(.65,1.55,localScar*uneven))*scarGrowth;
   if(scarKind<1.5){
     float rays=pow(noise3(p*225.+seed),3.);
     vec3 exposed=mix(vec3(.025,.028,.031),vec3(.14,.14,.135),fbm(p*160.+seed));
     albedo=mix(albedo,exposed,scarMask*.94);
     albedo=mix(albedo,vec3(.36,.36,.34),exp(-pow((localScar-.97)*12.,2.))*scarGrowth*.65);
     albedo*=1.-rays*(1.-smoothstep(1.,2.7,localScar))*scarGrowth*.3;
   }else if(scarKind<2.5){
     albedo=mix(albedo,vec3(.025,.018,.014),scarMask*(.75+.2*noise3(p*80.)));
   }else{
     float fade=exp(-scarAge/22.);
     albedo=mix(albedo,vec3(.008,.028,.06),scarMask*fade*.7);
     float wave=pow(.5+.5*sin(localScar*11.-scarAge*3.),7.);
     albedo+=vec3(.025,.07,.085)*wave*exp(-localScar*1.3)*scarGrowth*fade*(1.-smoothstep(2.,3.,localScar));
   }
 }
 vec3 L=normalize(vec3(-.65,.6,.8)); float diffuse=max(dot(N,L),0.);
 float rim=pow(1.-max(dot(N,V),0.),3.);
 vec3 color=albedo*(vec3(.018,.024,.036)+vec3(1.3,1.12,.92)*diffuse);
 if(scarKind>.5&&scarKind<1.5)color*=1.-scarMask*.32*(1.-smoothstep(.15,.8,localScar));
 float oceanSpec=palette==1?pow(max(dot(N,normalize(L+V)),0.),150.)*.42:0.;
 if(scarKind>.5&&scarKind<1.5)oceanSpec*=1.-scarMask;
 color+=vec3(.85,.94,1.)*oceanSpec;
 vec3 toImpact=impactPosition-vWorld; float distance2=dot(toImpact,toImpact);
 color+=albedo*vec3(8.,2.4,.45)*impactLight*max(dot(N,normalize(toImpact)),0.)/(.5+distance2*.35);
 color+=vec3(.1,.23,.32)*rim*diffuse*(palette==0?.12:.55);
 float lava=channels*melt*.65+pow(cap,8.)*heat*.23;
 vec3 ember=mix(vec3(2.7,.18,.012),vec3(5.,1.5,.18),smoothstep(.2,.85,channels));
 color+=ember*lava;
 color+=vec3(1.8,.32,.035)*heat*cap*.055;
 float hotRim=pow(1.-max(dot(N,V),0.),3.)*smoothstep(-.3,.65,dot(p,hitDirection))*heat;
 color+=vec3(3.5,.65,.055)*hotRim*.75;
 if(bodyIndex<.5&&scarKind>.5){
   vec3 hot=scarKind>2.5?vec3(.1,.25,.35):vec3(4.,.75,.075);
   color+=hot*scarHeat*scarMask*(.25+.75*noise3(p*180.+seed));
 }
 gl_FragColor=vec4(color,1.);
}`

export const CORE_FRAGMENT = /* glsl */ `
uniform float heat;varying vec3 vWorld;varying vec3 vNormal;
${NOISE}
void main(){
 float flow=fbm(normalize(vNormal)*18.+vec3(1.,2.,3.));
 vec3 lava=mix(vec3(.45,.025,.003),vec3(4.5,1.2,.09),smoothstep(.3,.75,flow));
 float crust=smoothstep(.62,.72,noise3(normalize(vNormal)*38.));
 gl_FragColor=vec4(mix(lava,vec3(.035,.012,.006),crust)*heat,1.);}`

export const ATMOSPHERE_VERTEX = /* glsl */ `
varying vec3 vWorld; varying vec3 vNormal;
void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`
export const ATMOSPHERE_FRAGMENT = /* glsl */ `
uniform int palette; uniform float heat; varying vec3 vWorld; varying vec3 vNormal;
void main(){vec3 V=normalize(cameraPosition-vWorld),N=normalize(vNormal);float rim=pow(1.-abs(dot(N,V)),3.5);
 float lit=max(.06,dot(N,normalize(vec3(-.65,.6,.8))));
 vec3 tint=palette==0?vec3(.85,.16,.025):palette==1?vec3(.1,.4,1.):vec3(.15,.7,.9);
 gl_FragColor=vec4(tint*rim*lit*(.45+heat*.45),rim*lit*.28);}`

export const DEBRIS_VERTEX = /* glsl */ `
varying vec3 vNormal; varying vec3 vWorld; varying vec3 vLocal;
void main(){vLocal=position; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWorld=w.xyz;
 vNormal=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`
export const DEBRIS_FRAGMENT = /* glsl */ `
uniform vec3 impactPosition; uniform float heat; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vLocal;
${NOISE}
void main(){vec3 N=normalize(vNormal);float grain=fbm(vLocal*14.);vec3 rock=mix(vec3(.025,.018,.016),vec3(.22,.13,.075),grain);
 float lit=max(dot(N,normalize(impactPosition-vWorld)),0.);float seam=pow(1.-abs(noise3(vLocal*6.)*2.-1.),22.);
 vec3 col=rock*(.12+max(dot(N,normalize(vec3(-.6,.6,1.))),0.)*.7);
 col+=rock*vec3(12.,3.,.4)*lit*heat/(.8+length(impactPosition-vWorld)*.35);
 col+=vec3(3.4,.55,.035)*seam*heat*.22;gl_FragColor=vec4(col,1.);}`

export const PARTICLE_VERTEX = /* glsl */ `
attribute float size; attribute float warmth; uniform float pixelScale;
varying float vWarmth;
void main(){vWarmth=warmth;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(110.,size*pixelScale/max(.00001,-p.z));}`
export const PARTICLE_FRAGMENT = /* glsl */ `
uniform float opacity; uniform float heat; uniform float vapor; uniform bool smoke; varying float vWarmth;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;
 float a=pow(1.-r*r,smoke?2.:3.);vec3 color;
 if(smoke){float lobes=.7+.3*sin(p.x*18.+vWarmth*8.)*cos(p.y*21.);a*=lobes;color=mix(vec3(.035,.04,.05),vec3(.3,.1,.025),vWarmth*heat);}
 else{color=mix(vec3(1.2,.18,.012),vec3(5.,2.3,.65),vWarmth)*(.4+heat);}
 color=mix(color,smoke?vec3(.4,.49,.54):vec3(.6,.8,1.1),vapor);
 gl_FragColor=vec4(color,a*opacity);}`

export const GLOW_FRAGMENT = /* glsl */ `
uniform float heat; varying vec2 vUv;
void main(){float r=length(vUv-.5)*2.;float center=exp(-r*r*18.);float halo=exp(-r*r*4.);
 gl_FragColor=vec4(vec3(6.,1.9,.24)*center+vec3(.7,.12,.012)*halo,(center+halo*.2)*heat);}`
export const CONTACT_VERTEX = /* glsl */ `
uniform float age;
varying vec3 vWorld; varying vec3 vNormal;
${VERTEX_NOISE}
void main(){vec3 p=position*(.82+.35*fbm(normal*5.+vec3(age*.07,0.,0.)));
 vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`
export const CONTACT_FRAGMENT = /* glsl */ `
uniform float strength; uniform float age; uniform float vapor;
varying vec3 vWorld; varying vec3 vNormal;
${NOISE}
void main(){
 vec3 N=normalize(vNormal),V=normalize(cameraPosition-vWorld);
 float rim=pow(1.-abs(dot(N,V)),.65);
 float billow=fbm(N*7.+vec3(age*.3,age*.5,0.));
 vec3 hot=mix(vec3(3.8,.62,.045),vec3(7.,3.5,1.1),billow);
 hot=mix(hot,vec3(3.8,4.5,5.2),vapor*.6);
 gl_FragColor=vec4(hot,strength*(.08+.2*rim)*smoothstep(.4,.67,billow));
}`
export const QUAD_VERTEX = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
export const TARGET_FRAGMENT = 'varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p);float ring=1.-smoothstep(.01,.024,abs(r-.28));float crosshair=(1.-smoothstep(.009,.02,min(abs(p.x),abs(p.y))))*step(.34,r);float a=max(ring,crosshair);if(a<.01)discard;gl_FragColor=vec4(.12,1.5,1.8,a*.85);}'

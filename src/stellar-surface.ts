import * as THREE from 'three'

/** Close-up star for cinematic views and films: a unit sphere (scale the root to the radius) whose colour comes from
 *  Planck's law at the local temperature, so the Sun reads white, a red supergiant orange and Rigel blue-white.
 *  Convection cells are sized by star type: a Sun-like surface carries millions of small granules, a red supergiant
 *  only a handful of cells, each wider than the Earth's orbit (Betelgeuse: VLT/SPHERE, ALMA; 3D RHD models of Chiavassa
 *  and Freytag). Hot stars (A/B, radiative envelopes) show no granulation, only limb darkening.
 *  Outside the photosphere a screen pass adds the extended atmosphere (a fuzzy, uneven limb and a faint molecular
 *  layer, MOLsphere) and, optionally, a dusty envelope lit by the star (VY CMa: HST, VLT/SPHERE). */
export interface StarLook {
  T: number // effective temperature, K
  cells: number // convection-cell frequency on the unit sphere; 0 = none (hot star)
  contrast: number // temperature swing of the cells as a fraction of T
  limb: number // limb darkening, 0 none … 1 strong
  rough: number // limb unevenness (radius fraction)
  atmo: number // brightness of the extended atmosphere just outside the limb
  mol: number // faint molecular layer out to ~1.5 R
  dust: number // dusty envelope density; 0 = none
  flat?: number // equatorial / polar radius
  gain?: number
  sat?: number // colour saturation over pure Planck (art direction: astrophotos read deeper than the eye sees)
  seed?: number
}

// Temperatures: Sun 5772 K (IAU 2015); Sirius A 9940 K (Adelman 2004); Arcturus 4286 K (Ramírez & Allende Prieto 2011);
// Rigel 12,100 K (Przybilla et al. 2006); Betelgeuse 3600 K (Levesque & Massey 2020); VY CMa 3490 K (Wittkowski et al. 2012).
export const STAR_LOOKS: Record<string, StarLook> = {
  sun: { T: 5772, cells: 90, contrast: 0.06, limb: 0.6, rough: 0, atmo: 0.15, mol: 0, dust: 0 },
  sirius: { T: 9940, cells: 0, contrast: 0, limb: 0.65, sat: 1.6, gain: 1.4, rough: 0, atmo: 0.12, mol: 0, dust: 0 },
  // Cell size scales with the pressure scale height, ∝ R²/M: Arcturus (25 R☉, ~1.1 M☉) has ~150–200 cells around its
  // circumference, so it looks almost smooth from afar; Betelgeuse (~1000 R☉, ~18 M☉) only a handful.
  arcturus: { T: 4286, cells: 32, contrast: 0.025, sat: 3.1, limb: 0.7, rough: 0, atmo: 0.2, mol: 0, dust: 0 },
  rigel: { T: 12100, cells: 0, contrast: 0, limb: 0.7, sat: 1.9, gain: 1.5, rough: 0, atmo: 0.25, mol: 0, dust: 0 },
  betelgeuse: { T: 3600, cells: 2.4, contrast: 0.14, sat: 3.2, limb: 0.95, rough: 0.035, atmo: 1.2, mol: 0.6, dust: 0 },
  vycma: { T: 3490, cells: 2.2, contrast: 0.12, limb: 0.95, rough: 0.03, atmo: 1.2, mol: 0.6, dust: 1 },
}

const NOISE = /* glsl */ `
float h1(vec3 p){p=mod(p,289.);p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+17.31),h1(p+41.97));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
// Worley F1, F2 and cell id; feature points drift slowly with t.
vec3 worley(vec3 p,float t){vec3 g=floor(p),f=fract(p);float F1=8.,F2=8.,id=0.;
 for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=vec3(x,y,z),r=h3(g+c);
  vec3 o=.5+.4*sin(t*(.5+r.zxy)+6.2831*r);vec3 d=c+o-f;float dd=dot(d,d);
  if(dd<F1){F2=F1;F1=dd;id=h1(g+c+3.1);}else if(dd<F2)F2=dd;}
 return vec3(sqrt(F1),sqrt(F2),id);}
// Blackbody at 610/550/465 nm, divided by a 5800 K body so the Sun is neutral; ×(T/T0)^4-ish brightness comes for free.
// Saturation as an exponent on chromaticity (keeps luminance): pushes 3500 K to deep orange, 12,000 K to blue.
uniform float sat;
vec3 sat3(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));if(l<1e-6)return vec3(0.);vec3 n=pow(max(c/l,vec3(1e-4)),vec3(sat));return n*l/dot(n,vec3(.2126,.7152,.0722));}
vec3 planck(float T){vec3 l=vec3(610.,550.,465.);vec3 b=1./(pow(l,vec3(5.))*(exp(1.4388e7/(l*max(T,500.)))-1.));
 vec3 s=1./(pow(l,vec3(5.))*(exp(1.4388e7/(l*5800.))-1.));return b/s;}`

const surfVert = /* glsl */ `
uniform float rough;uniform float time;uniform float seed;varying vec3 vObj;varying vec3 vN;varying vec3 vPosV;
#include <common>
#include <logdepthbuf_pars_vertex>
${NOISE}
void main(){vObj=position;vec3 n=normalize(position);
 // A supergiant's limb is not a sharp edge: the cells bulge and sink by a few per cent of the radius.
 vec3 p=position*(1.+rough*(fbm(n*2.2+seed+vec3(time*.004))-.5)*2.);
 vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(p,1.);vPosV=mv.xyz;gl_Position=projectionMatrix*mv;
 #include <logdepthbuf_vertex>
}`
const surfFrag = /* glsl */ `
uniform float T;uniform float cells;uniform float contrast;uniform float limb;uniform float time;uniform float seed;uniform float gain;uniform float T0;
varying vec3 vObj;varying vec3 vN;varying vec3 vPosV;
#include <common>
#include <logdepthbuf_pars_fragment>
${NOISE}
void main(){
 #include <logdepthbuf_fragment>
 vec3 n=normalize(vObj),p=n+seed;float mu=clamp(dot(normalize(vN),normalize(-vPosV)),0.,1.);float fw=length(fwidth(n));
 float dT=0.;
 if(cells>0.){
  vec3 warp=vec3(fbm(p*1.7+time*.003),fbm(p*1.7+7.7-time*.004),fbm(p*1.7+3.3))-.5;vec3 q=p+warp*(2.2/cells+.04);
  // Giant cells: hot plumes rising in the centres, fading toward cooler sinking lanes; edges warped so they never read as polygons.
  vec3 w1=worley(q*cells,time*.02);float lane1=1.-smoothstep(0.,.55,w1.y-w1.x);float c1=(1.-smoothstep(.0,1.,w1.x))*(.6+.4*w1.z)-.4*lane1;
  // Smaller cells inside each giant one, then soft turbulence only where the pixel can resolve it.
  float d2=1.-smoothstep(.25,.8,fw*cells*5.),d3=1.-smoothstep(.25,.8,fw*cells*22.);
  vec3 w2=worley(q*cells*4.+warp*3.,time*.07);float c2=((1.-smoothstep(.0,.9,w2.x))-.5-.25*(1.-smoothstep(0.,.3,w2.y-w2.x)))*d2;
  float c3=d3>.001?(fbm(q*cells*22.+vec3(time*.05))-.5)*d3:0.;
  float big=fbm(q*cells*.6+11.)-.5; // slow brightness patches spanning several cells (Betelgeuse's dim hemisphere in 2019–20)
  dT=contrast*(1.2*c1+.3*c2+.3*c3+.7*big);
 }else{
  // Radiative envelope: no granulation, only faint large-scale brightness variation.
  dT=.02*(fbm(p*3.+vec3(time*.002))-.5)+.012*(fbm(p*14.)-.5);
 }
 // Limb darkening as cooler, higher layers seen at grazing angles: dimmer and redder toward the edge.
 float Tl=T*(1.+dT)*mix(1.,.62+.38*pow(mu,.55),limb);
 vec3 col=planck(Tl)/max(1e-6,dot(planck(T0),vec3(.2126,.7152,.0722)))*gain;
 col=sat3(col)*(1.-.5*limb*(1.-mu)); // intensity limb darkening on top of the cooler, redder limb
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

// Full-screen quad: each pixel gets its own view ray through the star's atmosphere and dust shell (analytic sphere,
// marched in star units). Output is premultiplied: rgb added, alpha = transmittance applied to what is behind (the disk).
const shellVert = /* glsl */ `
uniform mat4 projInv;uniform mat4 camWorld;varying vec3 vD;
void main(){vec4 v=projInv*vec4(position.xy,1.,1.);vD=(camWorld*vec4(v.xyz/v.w,0.)).xyz;gl_Position=vec4(position.xy,.99999,1.);}`
const shellFrag = /* glsl */ `
uniform vec3 camRel;uniform mat3 toBody;uniform float time;uniform float seed;uniform float T;uniform float T0;uniform float gain;
uniform float atmo;uniform float mol;uniform float dust;uniform float rough;varying vec3 vD;
${NOISE}
float hg(float c,float g){float g2=g*g;return (1.-g2)/(12.566*pow(1.+g2-2.*g*c,1.5));}
void main(){
 // camRel: camera in star radii, from the CPU in double precision (world positions can be light years from the origin).
 vec3 d=normalize(vD),o=camRel;float tc=-dot(o,d),b2=dot(o,o)-tc*tc,b=sqrt(max(b2,0.));
 if(b>(dust>0.?14.:3.)||(tc<0.&&dot(o,o)>(dust>0.?196.:9.)))discard; // nothing out here: keep the full-screen pass cheap
 vec3 L=planck(T)/max(1e-6,dot(planck(T0),vec3(.2126,.7152,.0722)))*gain;
 // Ray segment ahead of the camera that is outside the star (stops at the photosphere).
 float tHit=b<1.?tc-sqrt(1.-b2):1e9;bool hits=b<1.&&tHit>0.;
 vec3 col=vec3(0.);float trans=1.;
 // Extended atmosphere: emission falling off with height above the limb, broken up by the giant cells' plumes.
 if(tc>0.){vec3 cp=normalize(toBody*(o+d*tc));float h=max(b-1.,0.),over=hits?smoothstep(.9,1.,b):1.;
  float lumpy=fbm(cp*3.+seed+vec3(0.,0.,time*.003))*.8+fbm(cp*11.+seed)*.4;float hs=.012+rough*(.6+1.4*lumpy);
  float k=(atmo*exp(-h/hs)*.5+mol*.025*exp(-h/.18)*(.6+.8*fbm(cp*5.+vec3(time*.002))))*over;
  col+=planck(T*.72)/max(1e-6,dot(planck(T0),vec3(.2126,.7152,.0722)))*gain*k;}
 if(dust>0.){
  // Dust envelope out to 14 R: clumps and arcs thrown off in episodes, density ∝ r^-2, lit radially by the star.
  float Rd=14.,tb=tc*tc-dot(o,o)+Rd*Rd;
  if(tb>0.){float s=sqrt(tb),t0=max(tc-s,0.),t1=min(tc+s,hits?tHit:1e9);
   if(t1>t0){const int N=56;float dt=(t1-t0)/float(N),j=h1(vec3(gl_FragCoord.xy,seed));
    for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dt;vec3 x=o+d*t;float r=length(x);vec3 xb=toBody*x;
     float arcs=pow(max(0.,sin(r*1.35+fbm(xb*.35+seed)*5.)),4.);
     float wisp=pow(1.-abs(2.*fbm(xb*.42+seed+vec3(time*.0008))-1.),9.); // ridged noise: filaments, not smoke
     float clump=wisp*(.4+.8*smoothstep(.35,.7,fbm(xb*.2+7.)))+.4*arcs*smoothstep(.45,.7,fbm(xb*.25+3.));
     float rho=dust*clump*smoothstep(2.,5.,r)*(1.-smoothstep(9.,Rd,r))/pow(r,1.5)*.5;
     if(rho<1e-4)continue;
     // Light reaching this grain: the star, dimmed by ~the dust column inside it.
     float c=dot(normalize(x),-d);vec3 Li=planck(T)/max(1e-6,dot(planck(T0),vec3(.2126,.7152,.0722)))*gain*exp(-dust*.35*(1.-1./r))/(r*r)*hg(c,.3)*30.;
     float a=rho*dt;col+=trans*Li*mix(vec3(.75,.85,1.25),vec3(1.25,.7,.5),smoothstep(.3,.8,fbm(xb*.3+5.)))*a*5.;trans*=exp(-a*.9);if(trans<.01)break;}}}}
 gl_FragColor=vec4(sat3(col)*.8+col*.2,trans);}`

export function createStellarBody(look: StarLook) {
  const root = new THREE.Group()
  const seed = look.seed ?? 3.7
  const surfMat = new THREE.ShaderMaterial({
    vertexShader: surfVert, fragmentShader: surfFrag,
    uniforms: { T: { value: look.T }, T0: { value: look.T }, cells: { value: look.cells }, contrast: { value: look.contrast }, limb: { value: look.limb }, rough: { value: look.rough }, time: { value: 0 }, seed: { value: seed }, gain: { value: look.gain ?? 0.8 }, sat: { value: look.sat ?? 2.4 } },
  })
  const surface = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 160), surfMat)
  if (look.flat) surface.scale.set(1, 1 / look.flat, 1)
  const shellMat = new THREE.ShaderMaterial({
    vertexShader: shellVert, fragmentShader: shellFrag, transparent: true, depthWrite: false, depthTest: false,
    // premultiplied: dst = src.rgb + dst * src.a (dust in front dims the disk behind it)
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { projInv: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, camRel: { value: new THREE.Vector3() }, toBody: { value: new THREE.Matrix3() }, time: { value: 0 }, seed: { value: seed },
      T: { value: look.T }, T0: { value: look.T }, sat: { value: look.sat ?? 2.4 }, gain: { value: look.gain ?? 0.8 }, atmo: { value: look.atmo }, mol: { value: look.mol }, dust: { value: look.dust }, rough: { value: look.rough } },
  })
  const shell = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shellMat)
  shell.frustumCulled = false
  shell.renderOrder = 4
  root.add(surface)
  const c = new THREE.Vector3(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4()
  const body = {
    root, surface, shell, surfMat, shellMat,
    /** Per frame, after the camera is placed. The shell is a screen pass, so add `shell` to the scene, not to root. */
    set(t: number, camera: THREE.Camera) {
      surfMat.uniforms.time.value = t; shellMat.uniforms.time.value = t
      root.updateWorldMatrix(true, true); root.getWorldPosition(c)
      const s = shellMat.uniforms
      s.projInv.value.copy(camera.projectionMatrixInverse); s.camWorld.value.copy(camera.matrixWorld)
      s.camRel.value.setFromMatrixPosition(camera.matrixWorld).sub(c).divideScalar(root.getWorldScale(sc).x)
      s.toBody.value.setFromMatrix4(m4.makeRotationFromQuaternion(root.getWorldQuaternion(q).invert()))
      shell.visible = look.atmo + look.mol + look.dust > 0
    },
    /** For apps: keep the shell in step by itself (child of root, updated just before it draws). */
    autoUpdate(time: { value: number }) {
      root.add(shell)
      shell.onBeforeRender = (_r, _s, camera) => body.set(time.value, camera)
    },
  }
  return body
}

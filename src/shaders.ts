import { SOLAR_GRAIN_SCALE } from './solar-detail'

// GLSL. All lit shaders work in view space (camera-relative, float64 matrices on CPU)
// or in the body's object space (unit sphere) to stay precise at any scale.

const LOGV = /* glsl */ `#include <common>
#include <logdepthbuf_pars_vertex>`
const LOGF = /* glsl */ `#include <common>
#include <logdepthbuf_pars_fragment>`

export const NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }`

export const planetVert = /* glsl */ `${LOGV}
varying vec2 vUv; varying vec3 vN; varying vec3 vObj; varying vec3 vPosV; varying vec3 vT; varying vec3 vB;
void main(){
  vUv = uv; vObj = position; vN = normalize(normalMatrix * normal);
  // Analytic sphere tangent frame (east, north) for normal mapping.
  vec3 on = normalize(position), t = cross(vec3(0.0, 1.0, 0.0), on);
  t = dot(t, t) < 1e-8 ? vec3(0.0, 0.0, -1.0) : normalize(t);
  vT = normalize(normalMatrix * t); vB = normalize(normalMatrix * cross(on, t));
  vec4 mv = modelViewMatrix * vec4(position, 1.0); vPosV = mv.xyz;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`

export const planetFrag = /* glsl */ `${LOGF}
uniform sampler2D map; uniform vec3 tint; uniform vec3 sunV; uniform float sunAng; uniform float airless;
uniform vec4 occ[4]; uniform int nOcc; uniform float wrap; uniform float occRed;
uniform vec3 sunObj; // unit vector to the Sun in body-fixed space (+Y = north pole)
uniform vec3 seasonSunObj; // physical sunlight stays separate from optional inspection lighting
uniform float wT; uniform float rt; // weather clock (days, capped rate) and real time (s)
uniform float eventCloud; uniform float eventDust; uniform float eventVortex; uniform float eventWind; uniform float eventFlash;
#ifdef EARTH
uniform sampler2D nightMap; uniform sampler2D specMap; uniform sampler2D normalMap; uniform sampler2D cloudMap; uniform sampler2D map2; uniform float mapMix;
#endif
#if defined(EARTH) || defined(CLOUDS)
uniform vec2 cloudCurve; // map value → cloud cover (live infrared maps need a higher threshold)
uniform float cloudFade; // clouds thin out as the camera drops towards the ground (map-style close-ups)
#endif
#ifdef NORMALMAP
uniform sampler2D normalMap;
#endif
#ifdef RINGS
uniform sampler2D ringMap; uniform vec2 ringR;
#endif
#ifdef TILE
uniform sampler2D tileMap; uniform vec4 tileRect; uniform float tileFade; // tile's lat/lon box in global uv
#endif
#ifdef FLOW
uniform float bLat[24]; uniform float bVel[24]; uniform int nB; uniform float bW; // bands: south edge (°), drift (texture-u/day)
uniform float loopZ;        // 1 = zonal drift is transient (Earth clouds), 0 = bands slide forever (giant planets)
uniform vec4 vort[2];       // long-lived vortices: centre uv, radius uv
uniform float vortSpin[2];  // rad/day, + = counter-clockwise on the map
uniform int nVort; uniform float turb; uniform float period;
#endif
varying vec2 vUv; varying vec3 vN; varying vec3 vObj; varying vec3 vPosV; varying vec3 vT; varying vec3 vB;
${NOISE}
float fbm3(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.07; a*=0.5; } return v; }

#if defined(BODY_URANUS) || defined(BODY_NEPTUNE)
// Illustrative visible-light palette for the enhanced source maps, guided by
// Oxford's 2024 reconstruction: similar pale greenish blue, Neptune slightly bluer.
// https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0
// Inputs and palette constants are linear RGB, not HSV or calibrated true color.
// A monotonic 0.5..1.5 scale retains mapped cloud/storm ordering without clipping;
// mapMean is the approximate linear luminance of each existing enhanced base map.
float iceGiantDetail(vec3 enhanced, float mapMean){
  float mapY = dot(enhanced, vec3(0.2126, 0.7152, 0.0722));
  return 0.5 + mapY / (mapY + mapMean);
}
#endif

#ifdef CINEMATIC
// Band-limit illustrative sub-map grain before taking its surface gradient.
// Derivatives are evaluated outside divergent branches (GLSL ES 3.00, §8.13).
float materialNoise(vec3 p){
  float resolved = 1.0 - smoothstep(0.25, 0.85, length(fwidth(p)));
  return 0.5 + (noise(p) - 0.5) * resolved;
}
#if defined(FLOW) && (defined(BODY_VENUS) || defined(BODY_JUPITER) || defined(BODY_SATURN) || defined(BODY_URANUS) || defined(BODY_NEPTUNE))
#define CLOUD_DECK
// A seamless spherical domain follows the same two flow phases and rotational
// storm backtrace as the map. It does not introduce a second animation clock.
float cloudMaterialNoise(vec2 uv){
  float longitude = uv.x * 6.2831853, latitude = (uv.y - 0.5) * 3.14159265;
  vec3 p = vec3(cos(longitude) * cos(latitude), sin(latitude), sin(longitude) * cos(latitude));
  #if defined(BODY_VENUS)
    return materialNoise(p * vec3(115.0, 280.0, 115.0));
  #elif defined(BODY_URANUS)
    return materialNoise(p * vec3(90.0, 260.0, 90.0));
  #else
    return materialNoise(p * vec3(160.0, 480.0, 160.0));
  #endif
}
#endif
#endif

#ifdef FLOW
float windAt(float v);
#endif
// A representative event follows the mapped vortex when one is present.
float weatherRegion(vec2 uv) {
  vec2 centre = vec2(0.366, 0.609);
  #if defined(FLOW) && (defined(BODY_JUPITER) || defined(BODY_NEPTUNE))
    centre = vort[0].xy + vec2(windAt(vort[0].y) * wT, 0.0);
  #endif
  vec2 d = uv - centre; d.x = fract(d.x + 0.5) - 0.5;
  return exp(-dot(d / vec2(0.085, 0.13), d / vec2(0.085, 0.13)) * 2.0);
}

#ifdef FLOW
float windAt(float v){
  float lat = v * 180.0 - 90.0, w = bVel[0];
  for (int i = 1; i < 24; i++){ if (i >= nB) break; w = mix(w, bVel[i], smoothstep(bLat[i] - bW, bLat[i] + bW, lat)); }
  return w;
}
// Zonal jets translate each latitude at its own speed (persistent), vortices travel as a block and spin,
// small eddies come from a looping flow map (two phases cross-faded).
vec2 flowBase(vec2 uv, out vec2 F){
  vec3 p = normalize(vObj);
  F = (vec2(fbm3(p * 9.0 + vec3(0.0, 0.0, wT * 0.05)), fbm3(p * 9.0 + vec3(5.2, 1.3, wT * 0.05))) - 0.47) * turb;
  F *= 1.0 + eventWind * weatherRegion(uv) * 1.5;
  float du = windAt(uv.y) * wT;
  if (loopZ > 0.5) { F.x += windAt(uv.y); du = 0.0; }
  for (int k = 0; k < 2; k++){
    if (k >= nVort) break;
    float vd = windAt(vort[k].y) * wT * (1.0 - loopZ);
    vec2 d = uv - vort[k].xy - vec2(vd, 0.0); d.x = fract(d.x + 0.5) - 0.5;
    vec2 dn = d / vort[k].zw; float r = length(dn);
    float w = 1.0 - smoothstep(0.9, 1.7, r);
    du = mix(du, vd, w);
    float spin = vortSpin[k] * smoothstep(0.0, 0.6, r) * (1.0 - smoothstep(1.0, 1.6, r));
    F = mix(F, vec2(-dn.y, dn.x) * vort[k].zw * spin, w);
  }
  return uv - vec2(du, 0.0);
}
#ifdef CLOUD_DECK
vec4 flowTex(sampler2D t, vec2 uv, out float materialGrain){
#else
vec4 flowTex(sampler2D t, vec2 uv){
#endif
  vec2 F; vec2 b = flowBase(uv, F);
  float ph = wT / period + noise(normalize(vObj) * 4.0) * 0.6;
  float p1 = fract(ph), p2 = fract(ph + 0.5);
  vec2 gx = dFdx(uv), gy = dFdy(uv); // filter as the undistorted map: rows only slide
  vec4 a = textureGrad(t, b - F * p1 * period, gx, gy), c = textureGrad(t, b - F * p2 * period, gx, gy);
  vec4 result = mix(a, c, abs(1.0 - 2.0 * p1));
  #ifdef CLOUD_DECK
    materialGrain = mix(cloudMaterialNoise(b - F * p1 * period), cloudMaterialNoise(b - F * p2 * period), abs(1.0 - 2.0 * p1));
  #endif
  // A coherent vortex uses rotational backtracing, avoiding two cross-faded copies of the storm.
  for (int k = 0; k < 2; k++) {
    if (k >= nVort) break;
    vec2 centre = vort[k].xy + vec2(windAt(vort[k].y) * wT * (1.0 - loopZ), 0.0);
    vec2 d = uv - centre; d.x = fract(d.x + 0.5) - 0.5;
    vec2 dn = d / vort[k].zw; float r = length(dn);
    float weight = 1.0 - smoothstep(0.9, 1.7, r);
    float angle = -vortSpin[k] * wT * (1.0 - smoothstep(0.8, 1.6, r));
    float cs = cos(angle), sn = sin(angle);
    vec2 source = vort[k].xy + (mat2(cs, sn, -sn, cs) * dn) * vort[k].zw;
    vec2 sx = dFdx(source), sy = dFdy(source);
    #ifdef CLOUD_DECK
      materialGrain = mix(materialGrain, cloudMaterialNoise(source), weight);
    #endif
    if (weight > 0.0) result = mix(result, textureGrad(t, source, sx, sy), weight);
  }
  return result;
}
#endif

// Fraction of the solar disk hidden by spherical occluders (eclipses, moon shadows).
float eclipse(vec3 p, vec3 L){
  float lit = 1.0;
  for (int k = 0; k < 4; k++){
    if (k >= nOcc) break;
    vec3 d = occ[k].xyz - p; float dist = length(d);
    if (dot(d, L) <= 0.0) continue;
    float ro = asin(clamp(occ[k].w / dist, 0.0, 1.0));
    float sep = asin(clamp(length(cross(d / dist, L)), 0.0, 1.0));
    float rs = sunAng;
    float c = clamp((rs + ro - sep) / (2.0 * min(rs, ro)), 0.0, 1.0);
    lit *= 1.0 - smoothstep(0.0, 1.0, c) * min(1.0, (ro * ro) / (rs * rs));
  }
  return lit;
}

void main(){
  #include <logdepthbuf_fragment>
  vec3 V = normalize(-vPosV);
  vec3 L = normalize(sunV - vPosV);
  vec3 N = normalize(vN);
  vec3 on = normalize(vObj);
  float lat = asin(clamp(on.y, -1.0, 1.0)) * 57.29578, lon = atan(-on.z, on.x);
#if defined(FLOW) && !defined(EARTH)
  #ifdef CLOUD_DECK
  float advectedGrain;
  vec4 tex = flowTex(map, vUv, advectedGrain);
  #else
  vec4 tex = flowTex(map, vUv);
  #endif
#else
  vec4 tex = texture2D(map, vUv);
#endif
#ifdef EARTH
  tex = mix(tex, texture2D(map2, vUv), mapMix); // next month's surface (snow line, vegetation)
#endif
#ifdef TILE
  { vec2 tuv = (vUv - tileRect.xy) / tileRect.zw; tuv.y = 1.0 - tuv.y;
    vec4 t = texture2D(tileMap, tuv);
  #ifdef EARTH // the Sentinel-2 mosaic is snow-free: keep this month's snow and sea ice from Blue Marble
    float lum = dot(tex.rgb, vec3(0.333)), sat = max(tex.r, max(tex.g, tex.b)) - min(tex.r, min(tex.g, tex.b));
    float lvl = -log2(tileRect.w); // tile level: the 7 km Blue Marble snow mask only makes sense on coarse tiles
    t.rgb = mix(t.rgb, tex.rgb, smoothstep(0.55, 0.72, lum) * (1.0 - smoothstep(0.1, 0.22, sat)) * (1.0 - smoothstep(6.0, 8.0, lvl)));
  #endif
    tex.rgb = mix(tex.rgb, t.rgb, tileFade); }
#endif
  vec3 albedo = tex.rgb * tint;
#ifdef CINEMATIC
  float materialGrain = 0.5, materialBump = 0.0, materialIce = 0.0, materialContrast = 0.0, materialSlope = 0.14;
  #ifdef CLOUDS
    materialGrain = tex.r; materialBump = 0.0007; materialSlope = 0.1;
  #elif defined(CLOUD_DECK)
    materialGrain = advectedGrain; materialBump = 0.00012; materialContrast = 0.13; materialSlope = 0.09;
    #if defined(BODY_VENUS)
      // Enhanced cloud-top markings, not a view of the ground (ESA Venus Express).
      float cloudLum = dot(albedo, vec3(0.299, 0.587, 0.114));
      albedo = mix(vec3(cloudLum) * vec3(1.035, 1.01, 0.965), albedo, 0.45);
      materialBump = 0.00009; materialContrast = 0.08;
    #elif defined(BODY_SATURN)
      materialBump = 0.00009; materialContrast = 0.075;
    #elif defined(BODY_URANUS)
      materialBump = 0.000035; materialContrast = 0.035; materialSlope = 0.04;
    #elif defined(BODY_NEPTUNE)
      materialBump = 0.000075; materialContrast = 0.085; materialSlope = 0.065;
    #endif
  #elif !defined(CLOUD_DECK) && !defined(EARTH) && !defined(BODY_TITAN)
    // Map-scale markings and DEM normals remain authoritative. These bounded,
    // body-fixed grains illustrate material texture, never measured topography.
    float grainScale = 180.0, fineScale = 620.0;
    materialBump = airless * 0.00022; materialContrast = airless * 0.16;
    #if defined(BODY_EUROPA) || defined(BODY_ENCELADUS) || defined(BODY_TETHYS)
      grainScale = 360.0; fineScale = 1100.0;
      materialIce = smoothstep(0.22, 0.72, dot(tex.rgb, vec3(0.333)));
      materialBump = 0.00006; materialContrast = 0.075; materialSlope = 0.075;
    #elif defined(BODY_TRITON) || defined(BODY_PLUTO)
      grainScale = 280.0; fineScale = 940.0;
      materialIce = 0.7 * smoothstep(0.18, 0.7, dot(tex.rgb, vec3(0.333)));
      materialBump = 0.000045; materialContrast = 0.065; materialSlope = 0.06;
    #elif defined(BODY_GANYMEDE) || defined(BODY_CALLISTO) || defined(BODY_MIMAS) || defined(BODY_DIONE) || defined(BODY_RHEA) || defined(BODY_IAPETUS) || defined(BODY_CHARON) || defined(BODY_MIRANDA) || defined(BODY_ARIEL) || defined(BODY_UMBRIEL) || defined(BODY_TITANIA) || defined(BODY_OBERON)
      grainScale = 240.0; fineScale = 820.0;
      materialIce = smoothstep(0.25, 0.78, dot(tex.rgb, vec3(0.333)));
      materialBump = mix(0.00018, 0.000085, materialIce); materialContrast = 0.12; materialSlope = 0.11;
    #elif defined(BODY_IO)
      grainScale = 220.0; fineScale = 900.0;
      materialBump = 0.000085; materialContrast = 0.11; materialSlope = 0.095;
    #elif defined(BODY_MARS)
      materialBump = 0.00013; materialContrast = 0.11; materialSlope = 0.1;
    #endif
    materialGrain = 0.75 * materialNoise(on * grainScale) + 0.25 * materialNoise(on * fineScale + vec3(17.3, 9.1, 4.7));
  #endif
  albedo *= 1.0 + (materialGrain - 0.5) * materialContrast;
#endif
  float eventRegion = weatherRegion(vUv);
  #ifdef BODY_MARS
    albedo = mix(albedo, vec3(0.68, 0.43, 0.25), eventDust * eventRegion * 0.85);
  #endif
  #ifdef BODY_JUPITER
    vec2 storm = vUv - vort[0].xy - vec2(windAt(vort[0].y) * wT, 0.0); storm.x = fract(storm.x + 0.5) - 0.5;
    float arms = 0.5 + 0.5 * sin(atan(storm.y, storm.x) * 4.0 + length(storm) * 250.0 - wT * 3.0);
    albedo = mix(albedo, vec3(0.89, 0.79, 0.65), eventCloud * eventRegion * 0.55);
    albedo *= 1.0 - eventVortex * eventRegion * (0.1 + arms * 0.18);
  #endif

#ifdef BODY_SATURN
  { // North polar hexagon (jet at ~78°N) and the polar vortices, fixed in System III.
    float colat = 90.0 - abs(lat), a = mod(lon * 57.29578 + 30.0, 60.0) - 30.0;
    float edge = 12.8 * 0.866 / cos(radians(a)) + (fbm3(on * 30.0) - 0.5) * 0.8;
    if (lat > 0.0) {
      float inside = smoothstep(edge + 1.2, edge - 1.2, colat);
      albedo = mix(albedo, albedo * vec3(0.84, 0.9, 0.94) * (0.92 + 0.16 * fbm3(on * 22.0 + wT * 0.02)), inside * 0.7);
      albedo *= 1.0 - 0.14 * exp(-pow(abs((colat - edge + 0.9) / 0.6), 2.0)); // dark lane just inside the jet
      albedo *= 1.0 + 0.1 * exp(-pow(abs((colat - edge - 0.6) / 0.6), 2.0)); // bright jet ribbon
    }
    float eye = smoothstep(2.2, 0.4, colat);
    float arms = 0.5 + 0.5 * sin(colat * 5.0 - lon * 2.0 + wT * 3.0);
    albedo *= 1.0 - eye * (0.45 + 0.2 * arms);
  }
#endif
#ifdef BODY_URANUS
  { // Faint bands, bright polar hood on the sunlit pole, occasional bright storms.
    albedo *= 1.0 + 0.035 * sin(radians(lat) * 9.0);
    float summer = sign(seasonSunObj.y) * lat;
    albedo = mix(albedo, vec3(0.86, 0.95, 0.96), smoothstep(40.0, 70.0, summer) * abs(seasonSunObj.y) * 0.75);
    float storm = smoothstep(0.72, 0.8, fbm3(vec3(cos(lon) * 3.0, sin(lon) * 3.0, radians(lat) * 14.0) + wT * 0.01));
    albedo += storm * smoothstep(20.0, 30.0, abs(lat)) * smoothstep(55.0, 40.0, abs(lat)) * 0.25;
    albedo = vec3(0.46, 0.64, 0.65) * iceGiantDetail(albedo, 0.55);
  }
#endif
#ifdef BODY_NEPTUNE
  { // Bright methane cirrus streaks riding the jets.
    vec2 F; vec2 b = flowBase(vUv, F);
    float bl = b.x * 6.2831853;
    float n = fbm3(vec3(cos(bl) * 4.0, sin(bl) * 4.0, radians(lat) * 40.0) + vec3(0.0, 0.0, wT * 0.02));
    float band = smoothstep(18.0, 24.0, abs(lat)) * smoothstep(50.0, 38.0, abs(lat)) + exp(-pow(abs((lat + 70.0) / 3.0), 2.0));
    albedo += vec3(0.8, 0.9, 1.0) * smoothstep(0.62, 0.78, n) * band * 0.7;
    albedo = vec3(0.43, 0.61, 0.66) * iceGiantDetail(albedo, 0.10);
  }
#endif
#ifdef BODY_MARS
  { // Seasonal CO2 caps follow the subsolar latitude; regional dust storms peak in southern summer.
    float ss = asin(clamp(seasonSunObj.y, -1.0, 1.0)) * 57.29578; // −25..+25
    float edgeN = mix(55.0, 82.0, clamp(ss / 50.0 + 0.5, 0.0, 1.0)), edgeS = mix(55.0, 82.0, clamp(-ss / 50.0 + 0.5, 0.0, 1.0));
    float wob = (fbm3(on * 6.0) - 0.5) * 6.0;
    float cap = max(smoothstep(edgeN - 4.0, edgeN + 3.0, lat + wob), smoothstep(edgeS - 4.0, edgeS + 3.0, -lat + wob));
    albedo = mix(albedo, max(albedo, vec3(0.9, 0.9, 0.92) * (0.8 + 0.25 * fbm3(on * 18.0))), cap * 0.6);
    float season = 0.35 + 0.65 * smoothstep(0.0, -0.35, seasonSunObj.y);
    float dust = smoothstep(0.66 - 0.08 * season, 0.8, fbm(on * 2.6 + vec3(wT * 0.03, 0.0, wT * 0.01)));
    albedo = mix(albedo, vec3(0.78, 0.55, 0.36) * 1.05, dust * 0.7);
  }
#endif

#if (defined(EARTH) || defined(NORMALMAP)) && !defined(TILE) // tiles carry real terrain normals instead
  vec3 nm = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
#ifdef EARTH
  nm.xy *= 0.6;
#endif
  vec3 Nb = normalize(normalize(vT) * nm.x + normalize(vB) * nm.y + N * nm.z);
#else
  vec3 Nb = N;
#endif
#ifdef CINEMATIC
  // Compose small slopes with the existing DEM normal; cap the perturbation at
  // grazing angles and the poles instead of letting a near-zero Jacobian spike.
  vec3 qx = dFdx(on), qy = dFdy(on);
  float determinant = dot(qx, cross(qy, on));
  vec3 gradient = (cross(qy, on) * dFdx(materialGrain) + cross(on, qx) * dFdy(materialGrain)) * sign(determinant) / max(abs(determinant), 1e-10);
  vec3 tangent = cross(vec3(0.0, 1.0, 0.0), on);
  tangent = dot(tangent, tangent) < 1e-8 ? vec3(0.0, 0.0, -1.0) : normalize(tangent);
  vec3 bitangent = cross(on, tangent);
  vec2 slope = vec2(dot(gradient, tangent), dot(gradient, bitangent)) * materialBump;
  slope *= materialSlope / max(materialSlope, length(slope));
  float detailFade = 1.0 - smoothstep(0.003, 0.018, max(length(qx), length(qy)));
  Nb = normalize(Nb - (normalize(vT) * slope.x + normalize(vB) * slope.y) * detailFade);
#endif
  float mu0 = dot(N, L), mu = max(dot(N, V), 0.0);
  float lambert = max(dot(Nb, L) + wrap, 0.0) / (1.0 + wrap);
  float mu0b = dot(Nb, L), mub = max(dot(Nb, V), 0.0); // relief-aware angles
  float ls = mu0b > 0.0 ? 2.0 * mu0b / (mu0b + mub + 1e-4) : 0.0; // Lommel–Seeliger for dusty, airless bodies
#ifdef CINEMATIC
  // Granular ice has a softer diffuse response; no mirror-like ice clearcoat.
  ls = mix(ls, 0.65 * ls + 0.35 * lambert, materialIce);
#endif
  // Terminator follows the relief (peaks and crater rims catch light past it), cut off a little beyond the sphere's.
  float diff = mix(lambert, ls * 0.95, airless) * smoothstep(-0.02, 0.05, mu0b + wrap) * smoothstep(-0.1, 0.0, mu0 + wrap);
  float shadow = eclipse(vPosV, L);
#ifdef RINGS
  { float dn = sunObj.y;
    if (abs(dn) > 1e-4) { float t = -on.y / dn; if (t > 0.0) { vec3 q = on + sunObj * t; float u = (length(q.xz) - ringR.x) / (ringR.y - ringR.x);
      if (u > 0.0 && u < 1.0) shadow *= 1.0 - 0.92 * texture2D(ringMap, vec2(u, 0.5)).a; } } }
#endif
  vec3 col = albedo * diff * shadow + albedo * diff * (1.0 - shadow) * occRed * vec3(0.32, 0.09, 0.025);
  #ifdef BODY_JUPITER
    col += vec3(0.6, 0.7, 1.0) * eventFlash * eventRegion;
  #endif
#ifdef EARTH
  float clouds = cloudFade > 0.001 ? smoothstep(cloudCurve.x, cloudCurve.y, flowTex(cloudMap, vUv).r) * cloudFade : 0.0; // skip the flow noise near the ground
  clouds = max(clouds, eventCloud * eventRegion * cloudFade * 0.95);
  col *= 1.0 - 0.55 * clouds * smoothstep(0.0, 0.2, mu0);
  float ocean = texture2D(specMap, vUv).r;
  #ifdef CINEMATIC
    col *= mix(vec3(1.0), vec3(.78, .98, 1.16), ocean * .65);
  #endif
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 300.0) * 0.9 + pow(max(dot(N, H), 0.0), 30.0) * 0.03;
  col += vec3(1.0, 0.86, 0.66) * spec * ocean * max(mu0, 0.0) * shadow * (1.0 - clouds);
  float nightSide = smoothstep(0.08, -0.18, mu0);
  vec3 night = texture2D(nightMap, vUv).rgb;
  col += night * night * vec3(1.0, 0.8, 0.55) * 3.5 * nightSide * (1.0 - 0.8 * clouds);
  col += vec3(0.6, 0.72, 1.0) * eventFlash * eventRegion * (0.3 + nightSide);
  { // Aurora ovals around the geomagnetic poles (80.8°N 72.6°W, dipole), wider on the night side.
    vec3 mag = vec3(0.0487, 0.9871, 0.1520);
    float colat = degrees(acos(clamp(abs(dot(on, mag)), 0.0, 1.0)));
    vec3 e1 = normalize(cross(mag, vec3(0.0, 0.0, 1.0))), e2 = cross(mag, e1);
    float mlon = atan(dot(on, e2), dot(on, e1));
    float centre = 19.0 + 4.0 * nightSide + (fbm3(vec3(cos(mlon), sin(mlon), 0.0) * 3.0 + rt * 0.03) - 0.5) * 4.0;
    float oval = exp(-pow(abs((colat - centre) / (0.9 + 0.8 * nightSide)), 2.0));
    float rays = pow(0.5 + 0.5 * sin(mlon * 160.0 + fbm3(on * 20.0 + rt * 0.05) * 12.0), 3.0);
    float surge = 0.3 + 0.9 * smoothstep(0.35, 0.7, fbm3(vec3(cos(mlon) * 2.0, sin(mlon) * 2.0, rt * 0.04)));
    col += (vec3(0.2, 1.0, 0.5) * oval + vec3(0.55, 0.1, 0.25) * exp(-pow(abs((colat - centre + 1.6) / 1.4), 2.0)) * 0.25) * (0.4 + 0.6 * rays) * surge * nightSide * 0.35;
  }
  { // Lightning inside night-side storm clouds, mostly in the tropics.
    vec2 cell = floor(vUv * vec2(720.0, 360.0));
    float flash = step(0.9993 - 0.0012 * smoothstep(35.0, 5.0, abs(lat)), hash(vec3(cell, floor(rt * 7.0))));
    vec2 f = fract(vUv * vec2(720.0, 360.0)) - 0.5;
    col += vec3(0.75, 0.82, 1.0) * flash * exp(-dot(f, f) * 8.0) * smoothstep(0.45, 0.8, clouds) * nightSide * 1.8;
  }
#endif
  col += albedo * 0.0015; // faint fill so the night side isn't pure black on screens
#ifdef CINEMATIC
  col *= 1.06;
  #ifdef CLOUD_DECK
    // Restrained cloud-deck scattering is illuminated and eclipsed with the map.
    // The separate atmosphere still provides the extended halo beyond the limb.
    float grazing = pow(1.0 - mu, 3.0) * max(mu0, 0.0) * shadow;
    col += albedo * grazing * 0.065;
  #endif
#endif
#ifdef CLOUDS
  float a = smoothstep(cloudCurve.x, cloudCurve.y, tex.r) * cloudFade;
  a = max(a, eventCloud * eventRegion * cloudFade * 0.95);
  vec3 cloudLight = vec3(0.96, 0.97, 1.0) * diff * shadow + 0.0005;
#ifdef CINEMATIC
  float thickness = smoothstep(cloudCurve.x, cloudCurve.y, tex.r);
  cloudLight *= mix(0.84, 1.05, thickness);
  cloudLight += vec3(1.0, 0.82, 0.65) * pow(1.0 - abs(mu0), 6.0) * max(mu0 + 0.08, 0.0) * shadow * 0.14;
#endif
  gl_FragColor = vec4(cloudLight, a);
#else
  gl_FragColor = vec4(col, 1.0);
#endif
}`

// Single-scattering atmosphere, ray-marched in the planet's object space (planet = unit sphere).
export const atmoVert = /* glsl */ `${LOGV}
varying vec3 vObj;
void main(){
  vObj = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`

export const atmoFrag = /* glsl */ `${LOGF}
uniform vec3 camObj; uniform vec3 sunObj; uniform float Ra; uniform float Rm; uniform float inside;
uniform float baseAltitude; // visible cloud-top maps already hide the atmosphere below them (metres)
uniform vec3 kR; uniform float kM; uniform float hR; uniform float hM; uniform float g; uniform float iSun;
varying vec3 vObj;
vec2 rsi(vec3 r0, vec3 rd, float sr){ float b = dot(rd, r0); float c = dot(r0, r0) - sr * sr; float d = b * b - c;
  if (d < 0.0) return vec2(1e9, -1e9); d = sqrt(d); return vec2(-b - d, -b + d); }
void main(){
  #include <logdepthbuf_fragment>
  vec3 r0 = inside > 0.5 ? camObj : vObj; // inside: march from the camera (shell drawn back-faced)
  vec3 rd = normalize(vObj - camObj);
  vec2 pa = rsi(r0, rd, Ra);
  float t0 = max(pa.x, 0.0), t1 = pa.y;
  vec2 pp = rsi(r0, rd, 1.0);
  bool ground = pp.x > 0.0 && pp.x < t1;
  if (ground) t1 = pp.x;
  if (t1 <= t0) discard;
  #ifdef CINEMATIC
    const int PS = 32; const int SS = 8;
  #else
    const int PS = 16; const int SS = 6;
  #endif
  float ds = (t1 - t0) / float(PS);
  float mu = dot(rd, sunObj), mu2 = mu * mu, g2 = g * g;
  float pR = 3.0 / (16.0 * PI) * (1.0 + mu2);
  float pM = 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + mu2)) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * mu * g, 1.5));
  vec3 sumR = vec3(0.0), sumM = vec3(0.0); float odR = 0.0, odM = 0.0;
  for (int i = 0; i < PS; i++){
    vec3 p = r0 + rd * (t0 + ds * (float(i) + 0.5));
    float h = (length(p) - 1.0) * Rm + baseAltitude;
    float dR = exp(-h / hR) * ds * Rm, dM = exp(-h / hM) * ds * Rm;
    odR += dR; odM += dM;
    float tl = rsi(p, sunObj, Ra).y, dsl = tl / float(SS);
    float lR = 0.0, lM = 0.0; bool lit = true;
    for (int j = 0; j < SS; j++){
      vec3 q = p + sunObj * (dsl * (float(j) + 0.5));
      float hl = (length(q) - 1.0) * Rm + baseAltitude;
      if (hl < baseAltitude) { lit = false; break; }
      lR += exp(-hl / hR) * dsl * Rm; lM += exp(-hl / hM) * dsl * Rm;
    }
    if (lit) { vec3 att = exp(-(kR * (odR + lR) + kM * 1.1 * (odM + lM))); sumR += dR * att; sumM += dM * att; }
  }
  vec3 col = iSun * (pR * kR * sumR + pM * kM * sumM);
  #ifdef CINEMATIC
    col *= 1.14;
  #endif
  vec3 tr = exp(-(kR * odR + kM * 1.1 * odM));
  float alpha = ground ? 1.0 - dot(tr, vec3(0.333)) : 0.0;
  gl_FragColor = vec4(col, alpha);
}`

// Saturn's rings in ring object space (unit = planet equatorial radius).
export const ringFrag = /* glsl */ `${LOGF}
uniform sampler2D ringMap; uniform vec3 sunObj; uniform vec3 camObj; uniform vec2 ringR;
varying vec3 vObj;
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vObj.xz);
  float u = (r - ringR.x) / (ringR.y - ringR.x);
  if (u < 0.0 || u > 1.0) discard;
  vec4 tx = texture2D(ringMap, vec2(u, 0.5));
  // Planet shadow on the rings: ray toward the Sun vs. the unit sphere.
  float b = dot(vObj, sunObj); float d = sqrt(max(dot(vObj, vObj) - b * b, 0.0));
  float lit = b < 0.0 ? smoothstep(0.985, 1.01, d) : 1.0;
  vec3 V = normalize(camObj - vObj);
  bool sameSide = sunObj.y * V.y > 0.0;
  float bright = sameSide ? 0.25 + 0.85 * abs(sunObj.y) / (abs(sunObj.y) + 0.05) : 0.35 * (1.0 - tx.a) * (1.0 - tx.a) + 0.02;
  gl_FragColor = vec4(tx.rgb * bright * lit * 1.05, tx.a * 0.97);
}`

export const sunVert = planetVert
export const sunFrag = /* glsl */ `${LOGF}
uniform sampler2D map; uniform float time; uniform float wT; uniform vec3 tint; // tint: colour of a hotter/cooler future Sun
uniform float solarActivity; uniform int nActive; uniform vec4 activeRegions[16]; uniform float activeStrength[16];
uniform sampler2D liveMap; uniform float liveOn; uniform vec3 lx; uniform vec3 ly; uniform vec3 lz; uniform float liveR; // SDO/HMI disk, body-fixed frame
varying vec2 vUv; varying vec3 vN; varying vec3 vObj; varying vec3 vPosV; varying vec3 vT; varying vec3 vB;
${NOISE}
#ifdef CINEMATIC
// Weighted cells expand, dim and recede independently; narrow lanes surround broad, uneven interiors.
// An accelerated life is continuous at its wrap: both the weight and seed drift return to rest.
float solarGranule(vec3 p, float footprint) {
  vec3 g = floor(p), f = fract(p), firstPoint = vec3(0.0), secondPoint = vec3(0.0);
  float first = 8.0, second = 8.0, firstHeat = .5, secondHeat = .5;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 cell = vec3(float(x), float(y), float(z));
    float h = hash(g + cell), phase = fract(h * 31.73);
    float age = fract(time / (18.0 + 18.0 * fract(h * 17.17)) + phase);
    float life = smoothstep(.02, .3, age) * (1.0 - smoothstep(.65, .98, age));
    vec3 jitter = fract(h * vec3(1.0, 7.13, 43.31));
    vec3 d = cell + .16 + .68 * jitter - f + (jitter.zxy - .5) * .2 * life * (age - .5);
    float distance = dot(d, d) + .52 * (1.0 - life) - .12 * life;
    float heat = .4 * fract(h * 13.71) + .6 * life;
    if (distance < first) {
      second = first; secondPoint = firstPoint; secondHeat = firstHeat;
      first = distance; firstPoint = d; firstHeat = heat;
    } else if (distance < second) { second = distance; secondPoint = d; secondHeat = heat; }
  }
  float edge = (second - first) / max(2.0 * length(secondPoint - firstPoint), .001);
  float aa = max(footprint * .5, .008);
  float lane = 1.0 - smoothstep(.025 - aa, .085 + aa, edge);
  float heat = mix((firstHeat + secondHeat) * .5, firstHeat, smoothstep(0.0, .12, edge));
  float interior = smoothstep(.015, .3, edge);
  float fine = 1.0 - smoothstep(.25, .9, footprint * 2.7);
  float mottled = mix(.5, noise(p * 2.7 + time * .015), fine);
  float core = exp(-2.2 * dot(firstPoint, firstPoint));
  return .78 + .26 * interior + .28 * (heat - .5) + .18 * core + .22 * (mottled - .5)
    - .3 * lane * (.5 + .8 * mottled);
}
#endif
void main(){
  #include <logdepthbuf_fragment>
  float mu = clamp(dot(normalize(vN), normalize(-vPosV)), 0.0, 1.0);
  vec3 p = normalize(vObj);
  float pixelSize = length(fwidth(p));
  float gran = fbm(p * 60.0 + vec3(0.0, time * 0.02, time * 0.015));
  float big = fbm(p * 7.0 - vec3(time * 0.004));
  float lum = dot(texture2D(map, vUv).rgb, vec3(0.3, 0.59, 0.11));
  float s = 0.84 + 0.1 * lum + 0.06 * (gran - 0.5) + 0.025 * (big - 0.5);
  float s0 = s;
  // Sunspot groups in the activity belts (5–35°), evolving over weeks; bright faculae around them near the limb.
  float lat = abs(asin(clamp(p.y, -1.0, 1.0))) * 57.29578;
  float belt = smoothstep(3.0, 8.0, lat) * (1.0 - smoothstep(25.0, 38.0, lat));
  float act = smoothstep(0.5, 0.6, fbm(p * 4.0 + vec3(wT * 0.015))) * belt; // a few active regions
  float spot = fbm(p * 16.0 + vec3(wT * 0.03, 0.0, 0.0));
  float pen = smoothstep(0.55, 0.6, spot) * act;
  float umb = smoothstep(0.63, 0.66, spot) * act;
  // Regions match the two anchored feet of each illustrative 3D magnetic arcade.
  float magnetic = 0.0, filaments = 0.0;
  for (int i = 0; i < 16; i++) {
    if (i >= nActive) break;
    vec3 centre = activeRegions[i].xyz, d = (p - centre) / activeRegions[i].w;
    magnetic = max(magnetic, exp(-dot(d, d) * .14) * activeStrength[i]);
    if (dot(d, d) < 9.0 && activeStrength[i] > .001) {
      vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), centre)), north = cross(centre, east);
      float seed = hash(centre * 17.31), angle = seed * 6.2831853;
      vec2 q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * vec2(dot(d, east), dot(d, north));
      q *= vec2(.85, 1.12);
      float r = length(q);
      vec2 direction = q / max(r, .001);
      float shape = .86 + .24 * noise(vec3(direction * 2.8, seed * 19.0)) + .06 * noise(vec3(direction * 8.0, seed));
      float radius = r / shape, aa = max(pixelSize / activeRegions[i].w, .005);
      float localPen = 1.0 - smoothstep(.84 - aa, 1.08 + aa, radius);
      float localUmb = 1.0 - smoothstep(.32 - aa, .48 + aa, radius);
      pen = max(pen, localPen * activeStrength[i]);
      umb = max(umb, localUmb * activeStrength[i]);
      #ifdef CINEMATIC
        float twist = (noise(vec3(q * 2.0, seed * 7.0)) - .5) * .22;
        direction += vec2(-direction.y, direction.x) * twist;
        float resolvedFibres = 1.0 - smoothstep(.4, 1.2, aa * 24.0 / max(r, .25));
        float fineResolved = 1.0 - smoothstep(.4, 1.2, aa * 71.0 / max(r, .25));
        float fibre = noise(vec3(direction * 24.0, r * 1.7 + seed * 31.0)) - .5;
        fibre += (noise(vec3(direction * 71.0, r * 3.0 + seed * 13.0)) - .5) * .65 * fineResolved;
        filaments += fibre * .4 * localPen * (1.0 - localUmb) * resolvedFibres * activeStrength[i];
      #endif
    }
  }
  pen *= solarActivity; umb *= solarActivity;
  s *= 1.0 - 0.42 * pen - 0.56 * umb;
  s += filaments * solarActivity;
  s += act * (1.0 - mu) * 0.3 * (1.0 - pen) * solarActivity;
  // Real sunspots: today's SDO/HMI white-light image, projected onto the hemisphere that faced Earth.
  float m0 = dot(p, lz);
  if (liveOn > 0.0 && m0 > 0.0) {
    vec2 q = 0.5 + 0.5 * vec2(dot(p, lx), dot(p, ly)) * liveR;
    float ld = 1.0 - 0.6 * (1.0 - m0); // remove the limb darkening baked into the image
    float ic = textureLod(liveMap, vec2(0.5), 6.0).r; // quiet-Sun level near disk centre
    float rel = clamp(texture2D(liveMap, q).r / max(ic * ld, 1e-3), 0.05, 1.15);
    rel = rel < 1.0 ? pow(max(rel, 0.0), 2.2) : rel; // HMI's umbrae read ~0.4 in the 8-bit image; real contrast is ~0.2 and must survive bloom
    float liveBlend = smoothstep(0.1, 0.3, m0) * liveOn;
    s = mix(s, s0 * rel, liveBlend);
    pen = mix(pen, 1.0 - smoothstep(.2, .85, rel), liveBlend);
    magnetic *= 1.0 - liveBlend;
  }
  // Limb darkening (wavelength dependent: the limb is redder).
  vec3 limb = vec3(1.0) - vec3(0.45, 0.6, 0.75) * (1.0 - mu) - vec3(0.2, 0.2, 0.15) * (1.0 - mu) * (1.0 - mu);
  vec3 col = vec3(1.0, 0.94, 0.86) * s * limb * 1.12 * tint; // just above the bloom threshold: glare comes from the corona sprite, spots stay crisp
  #ifdef CINEMATIC
    float footprint = pixelSize * ${SOLAR_GRAIN_SCALE.toFixed(1)};
    float resolved = 1.0 - smoothstep(.25, .9, footprint);
    float convection = 1.0;
    if (resolved * solarActivity > .001) {
      vec3 warp = vec3(noise(p * 780.0), noise(p * 780.0 + 17.3), noise(p * 780.0 + 41.7));
      float grain = solarGranule(p * ${SOLAR_GRAIN_SCALE.toFixed(1)} + (warp - .5) * .8, footprint * 1.4);
      grain += .035 * (noise(p * 1800.0) - .5);
      convection = mix(1.0, grain, resolved * solarActivity * (1.0 - .94 * pen));
    }
    // Quiet granules are subtle and unresolved at whole-disk scale; sunspots retain their own contrast.
    col *= mix(vec3(1.0), vec3(1.2, .72, .28), solarActivity) * convection;
    float plage = magnetic * (.5 + .5 * noise(p * 220.0 + time * .01)) * (1.0 - pen) * solarActivity;
    col += vec3(.42, .19, .025) * plage;
  #endif
  gl_FragColor = vec4(col, 1.0);
}`

// Camera-facing glow + corona around the Sun. Plane uv in [-1,1]; uSize = plane half-size / sun radius.
export const glowVert = /* glsl */ `${LOGV}
varying vec2 vP;
void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`
export const glowFrag = /* glsl */ `${LOGF}
uniform float uSize; uniform float time; uniform float boost; uniform vec3 tint; uniform vec2 pole; uniform float activity;
varying vec2 vP;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float d = length(vP);
  if (d > 1.0) discard;
  float r = max(d * uSize, 1.0); // in solar radii
  float a = atan(vP.y, vP.x);
  vec2 north = length(pole) > .01 ? normalize(pole) : vec2(0.0, 1.0);
  a = atan(dot(vP, north), dot(vP, vec2(north.y, -north.x)));
  float bend = .07 * sin(a * 5.0 + log(r) * 2.0 + time * .012);
  float field = fbm(vec3(cos(a + bend) * 5.0, sin(a + bend) * 5.0, log(r) * .8 + time * .008));
  float rays = smoothstep(.42, .85, noise(vec3(cos(a + bend) * 44.0, sin(a + bend) * 44.0, log(r) * .45 + field * 2.0)));
  float fans = pow(smoothstep(.35, .73, field), 2.0);
  float streak = .45 + rays * .12 + fans * .3;
  float corona = pow(1.0 / r, 3.6) * exp(-(r - 1.0) * 2.8) * (.13 + streak * .28 * activity);
  float halo = pow(1.0 / r, 2.0) * .006;
  #ifdef CINEMATIC
    corona *= 1.2;
  #endif
  float fade = smoothstep(1.0, 0.65, d);
  float farGlare = smoothstep(24.0, 160.0, uSize) * (exp(-d * d * 1800.0) * 3.0 + exp(-d * d * 100.0) * .01);
  vec3 col = (mix(vec3(1.0), vec3(1.0, .76, .43), activity) * corona + mix(vec3(1.0), vec3(1.0, .81, .58), activity) * (halo + farGlare)) * fade * boost * tint;
  gl_FragColor = vec4(col, 1.0);
}`

// A star flaring up (nova / supernova replay): hot core, soft halo and diffraction spikes; a = 0 quiet … 1 peak.
// Gravitational waves on a sheet in the orbital plane: the quadrupole pattern (two spiral arms), strength falling as 1/r,
// read at the retarded time from 64 samples of the wave's phase and amplitude along the radius.
export const gwVert = /* glsl */ `${LOGV}
uniform float ph[64]; uniform float amp[64]; uniform float lift;
varying vec2 vP; varying float vH; varying float vC;
void main(){
  vec2 p = position.xy; float r = length(p);
  float k = min(r * 63.0, 62.999); int i = int(k); float f = k - float(i);
  float h = mix(amp[i], amp[i + 1], f) * cos(mix(ph[i], ph[i + 1], f) - 2.0 * atan(p.y, p.x)) / (1.0 + 12.0 * r);
  vP = p; vC = h; vH = h * smoothstep(0.0, 0.08, r); // colour right to the centre, so the holes stand out against it; no bending inside the orbit
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, vH * lift, 1.0);
  #include <logdepthbuf_vertex>
}`
export const gwFrag = /* glsl */ `${LOGF}
uniform float fade;
varying vec2 vP; varying float vC;
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vP);
  if (r > 1.0) discard;
  float s = clamp(vC * 2.0, -1.0, 1.0);
  vec3 col = mix(vec3(0.35, 0.6, 1.0), vec3(1.0, 0.7, 0.35), s * 0.5 + 0.5);
  float a = 0.07 + 0.33 * abs(s); // a faint floor: the holes' shadows stay visible after the waves have gone
  gl_FragColor = vec4(col * a * fade * (1.0 - smoothstep(0.75, 1.0, r)), 1.0);
}`
export const flashFrag = /* glsl */ `${LOGF}
uniform vec3 tint; uniform float a;
varying vec2 vP;
void main(){
  #include <logdepthbuf_fragment>
  float d = length(vP);
  if (d > 1.0) discard;
  float core = exp(-d * d * 90.0) * 3.0, halo = exp(-d * d * 7.0) * 0.4;
  float spikes = (exp(-abs(vP.x) * 90.0) + exp(-abs(vP.y) * 90.0)) * (1.0 - d) * 0.8;
  gl_FragColor = vec4(tint * (core + halo + spikes) * a * smoothstep(1.0, 0.6, d), 1.0);
}`

// Background: direction-only shaders (camera translation ignored), drawn first without depth.
export const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; vec3 d = (viewMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999999; }`
export const skyFrag = /* glsl */ `#include <common>
uniform sampler2D map; uniform mat3 toGal; uniform float gain;
varying vec3 vDir;
void main(){
  vec3 g = normalize(toGal * normalize(vDir));
  float l = atan(g.y, g.x), b = asin(clamp(g.z, -1.0, 1.0));
  vec2 uv = vec2(0.5 - l / (2.0 * PI), 0.5 - b / PI);
  vec2 uv2 = vec2(fract(uv.x + 0.5), uv.y); // seam-free derivatives
  vec2 dx = dFdx(uv), dy = dFdy(uv), dx2 = dFdx(uv2), dy2 = dFdy(uv2);
  if (abs(dx2.x) < abs(dx.x)) dx = dx2; if (abs(dy2.x) < abs(dy.x)) dy = dy2;
  vec3 c = textureGrad(map, uv, dx, dy).rgb;
  gl_FragColor = vec4(c * gain, 1.0);
}`

export const starVert = /* glsl */ `
attribute float mag; attribute vec3 color; uniform float scale; uniform float limit;
varying vec3 vCol; varying float vA;
void main(){
  vec3 d = (viewMatrix * vec4(position, 0.0)).xyz;
  gl_Position = projectionMatrix * vec4(d, 1.0); gl_Position.z = gl_Position.w * 0.999998;
  float f = pow(10.0, -0.4 * (mag - limit)); // flux relative to the faintest drawn star
  gl_PointSize = clamp(1.6 * sqrt(f) * scale, 1.2 * scale, 7.0 * scale);
  vA = clamp(f * 0.35, 0.12, 1.0); vCol = color * clamp(f * 0.1, 1.0, 3.0);
}`
export const starFrag = /* glsl */ `
uniform float fade; varying vec3 vCol; varying float vA;
void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;
  float core = exp(-r2 * 6.0); gl_FragColor = vec4(vCol * core * vA * fade, 1.0); }`

// Kepler orbits drawn from physical positions; the scale mapping runs on the GPU.
const VIS = /* glsl */ `uniform vec2 uDist;
vec3 vis(vec3 p){ float r = length(p); return r > 0.0 ? p / r * uDist.x * pow(r, uDist.y) : p; }`

export const orbitVert = /* glsl */ `${LOGV}
${VIS}
attribute float phase; uniform float uPhase; uniform float mapped;
varying float vA;
void main(){
  vec3 p = mapped > 0.5 ? vis(position) : position;
  vA = pow(1.0 - fract(uPhase - phase + 1.0), 2.2);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  #include <logdepthbuf_vertex>
}`
export const orbitFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float opacity; varying float vA;
void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(color * opacity * (0.12 + 0.88 * vA), 1.0); }`

// Asteroid / Kuiper belt: Kepler equation solved per vertex.
export const beltVert = /* glsl */ `${LOGV}
${VIS}
attribute vec3 el1; attribute vec3 el2; attribute float bright; // (a, e, i) (Ω, ω, M0)
uniform float days; uniform float px;
varying float vB;
void main(){
  float a = el1.x, e = el1.y, inc = el1.z, node = el2.x, w = el2.y;
  float M = mod(el2.z + 0.01720209895 / pow(a / 149.5978707, 1.5) * days, 6.2831853);
  float E = M; for (int k = 0; k < 6; k++) E = E - (E - e * sin(E) - M) / (1.0 - e * cos(E));
  float xv = a * (cos(E) - e), yv = a * sqrt(1.0 - e * e) * sin(E);
  float cw = cos(w), sw = sin(w), cn = cos(node), sn = sin(node), ci = cos(inc), si = sin(inc);
  float xp = xv * cw - yv * sw, yp = xv * sw + yv * cw;
  vec3 ecl = vec3(xp * cn - yp * sn * ci, xp * sn + yp * cn * ci, yp * si);
  vec4 mv = modelViewMatrix * vec4(vis(vec3(ecl.x, ecl.z, -ecl.y)), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = px * clamp(40.0 / -mv.z, 1.0, 2.5);
  vB = bright;
  #include <logdepthbuf_vertex>
}`
export const beltFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float opacity; varying float vB;
void main(){
  #include <logdepthbuf_fragment>
  vec2 c = gl_PointCoord * 2.0 - 1.0; if (dot(c, c) > 1.0) discard;
  gl_FragColor = vec4(color * vB * opacity, 1.0); }`

export const pointsVert = /* glsl */ `${LOGV}
attribute vec3 color; uniform float px; varying vec3 vCol;
void main(){ vCol = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = px;
  #include <logdepthbuf_vertex>
}`
export const pointsFrag = /* glsl */ `${LOGF}
uniform float opacity; varying vec3 vCol;
void main(){
  #include <logdepthbuf_fragment>
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;
  gl_FragColor = vec4(vCol * opacity * (1.0 - r2 * 0.6), 1.0); }`

// Comet coma + tails on a camera-facing quad: uv.x along the tail (0 = nucleus), uv.y across.
export const tailFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float strength; uniform float time; uniform float ion;
varying vec2 vUv;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float x = vUv.x, y = (vUv.y - 0.5) * 2.0;
  float width = ion > 0.5 ? 0.08 + 0.25 * x : 0.18 + 0.8 * x;
  float q = y / width; // pow() of a negative base is NaN on D3D/ANGLE, and bloom smears NaN into black blocks
  float across = exp(-q * q * 2.0);
  float along = pow(max(1.0 - x, 0.0), ion > 0.5 ? 1.6 : 2.4) * smoothstep(0.0, 0.02, x);
  float streaks = ion > 0.5 ? 0.6 + 0.8 * noise(vec3(y * 14.0, x * 3.0 - time * 0.3, 1.0)) : 0.85 + 0.3 * noise(vec3(y * 6.0, x * 2.0, 2.0));
  gl_FragColor = vec4(color * across * along * streaks * strength, 1.0);
}`
// Ion tail: thin blue plasma, filaments streaming outward on the solar wind.
export const ionFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float strength; uniform float time;
varying vec2 vUv;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float x = vUv.x, q = vUv.y * 2.0 - 1.0;
  float edge = smoothstep(1.0, 0.5, abs(q));
  float core = exp(-q * q * 18.0);
  float f = noise(vec3(q * 7.0, x * 2.5 - time * 0.35, 3.0));
  float fil = f * f * f * 2.2; // bright rays between darker gaps
  float kink = 0.75 + 0.5 * noise(vec3(x * 5.0 - time * 0.6, q * 2.0, 9.0));
  float along = smoothstep(0.0, 0.06, x) * pow(max(1.0 - x, 0.0), 1.2);
  vec3 col = mix(vec3(0.8, 0.92, 1.0), color, smoothstep(0.0, 0.3, x));
  gl_FragColor = vec4(col * (core * 0.8 + fil * 0.6) * edge * along * kink * strength * 0.75, 1.0);
}`
// Dust tail: broad, curved, sunlight-coloured, brighter along its leading edge, with faint striae.
export const dustFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float strength; uniform float time;
varying vec2 vUv;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float x = vUv.x, q = vUv.y * 2.0 - 1.0;
  float profile = exp(-q * q * 2.5) * smoothstep(1.0, 0.55, abs(q));
  float lead = 1.0 + 0.6 * exp(-(q + 0.4) * (q + 0.4) * 8.0);
  float striae = 1.0 + 0.07 * sin(x * 38.0 + q * 3.0) * smoothstep(0.2, 0.6, x);
  float grain = 0.85 + 0.3 * noise(vec3(q * 4.0, x * 7.0, 1.0));
  float along = smoothstep(0.0, 0.05, x) * pow(max(1.0 - x, 0.0), 2.2);
  vec3 col = mix(vec3(1.0, 0.97, 0.92), color, smoothstep(0.05, 0.6, x));
  gl_FragColor = vec4(col * profile * lead * striae * grain * along * strength * 0.32, 1.0);
}`
export const tailVert = /* glsl */ `${LOGV}
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`
export const comaFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float strength; varying vec2 vUv;
void main(){
  #include <logdepthbuf_fragment>
  float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard;
  gl_FragColor = vec4(color * strength * (exp(-d * d * 18.0) * 3.0 + exp(-d * 5.0) * 0.25) * smoothstep(1.0, 0.7, d), 1.0); }`

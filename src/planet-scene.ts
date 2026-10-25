import * as THREE from 'three'
import { dustParticles, rainParticles } from './planet-weather'
import { kelvinToRgb } from './star-color'
import type { SceneParameters } from './planet-environments'
import type { WeatherState } from './planet-weather-events'

/** Illustrative local terrain and aerosol fields; WORLD specializes the shader before compilation. */
const VERTEX = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const FRAGMENT = /* glsl */ `
precision highp sampler3D;
uniform sampler3D noiseMap;
uniform sampler2D previousFrame;
uniform float historyWeight;
uniform float sampleIndex;
uniform float planetRadius;
uniform float elapsed;
uniform float level;
uniform float heat;
uniform float sunRadius;
uniform vec3 starLight;
uniform vec2 resolution;
uniform vec2 look;
uniform float weatherEnabled;
uniform float weatherCloud;
uniform float rainAmount;
uniform float dustAmount;
uniform float vortexAmount;
uniform float windStrength;
uniform float lightningFlash;
varying vec2 vUv;
const vec3 SUN = normalize(vec3(-0.55, 0.44, -0.7));

float noise3(vec3 p) {
  vec3 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(noiseMap, (cell + f + 0.5) / 64.0).r;
}
float fbm(vec3 p) {
  return noise3(p) * 0.5333 + noise3(p * 2.03 + 13.2) * 0.2667
    + noise3(p * 4.07 + 29.7) * 0.1333 + noise3(p * 8.19 + 4.3) * 0.0667;
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 linearColor(vec3 c) { return pow(c, vec3(2.2)); }

vec3 sky(vec3 ray) {
  float up = pow(clamp(ray.y, 0.0, 1.0), 0.45);
  vec3 horizon, zenith;
  #if WORLD == 0
    // Unscattered solar disc at Mercury's mean distance, ~1.4 degrees across; no atmospheric halo.
    float solarEdge = cos(0.00465 / 0.387);
    return vec3(0.00015) + vec3(8.0, 7.6, 7.0) * smoothstep(solarEdge - 0.000015, solarEdge, dot(ray, SUN));
  #elif WORLD >= 8
    vec3 vacuum = vec3(0.00008);
    #if WORLD == 13
      vacuum += linearColor(vec3(0.17, 0.25, 0.34)) * exp(-abs(ray.y) * 28.0) * 0.5;
    #endif
    if (sunRadius > 0.0) {
      float cosine = dot(ray, SUN), edge = cos(sunRadius);
      float pixel = max(fwidth(cosine), 0.00000001);
      vacuum += starLight * 8.0 * smoothstep(edge - pixel, edge + pixel, cosine);
    }
    return vacuum;
  #elif WORLD == 1
    horizon = vec3(0.74, 0.57, 0.32); zenith = vec3(0.48, 0.34, 0.17);
    if (level > 0.5) { horizon = vec3(0.88, 0.83, 0.65); zenith = vec3(0.66, 0.62, 0.44); }
  #elif WORLD == 2
    horizon = vec3(0.79, 0.86, 0.91); zenith = vec3(0.19, 0.42, 0.72);
  #elif WORLD == 3
    horizon = vec3(0.74, 0.57, 0.42); zenith = vec3(0.48, 0.35, 0.26);
  #elif WORLD == 4
    horizon = vec3(0.71, 0.64, 0.54); zenith = vec3(0.23, 0.29, 0.34);
  #elif WORLD == 5
    horizon = vec3(0.77, 0.71, 0.55); zenith = vec3(0.38, 0.39, 0.33);
  #elif WORLD == 6
    horizon = vec3(0.65, 0.79, 0.77); zenith = vec3(0.35, 0.55, 0.57);
  #else
    horizon = vec3(0.57, 0.72, 0.76); zenith = vec3(0.24, 0.43, 0.52);
  #endif
  vec3 color = linearColor(mix(horizon, zenith, up));
  #if WORLD == 2
    color = mix(color, linearColor(vec3(0.23, 0.28, 0.34)), weatherCloud * 0.82);
  #elif WORLD == 3
    color *= 1.0 - dustAmount * 0.45;
  #endif
  #if WORLD == 2 || WORLD == 3
    float angle = max(0.0, dot(ray, SUN));
    color += vec3(1.0, 0.83, 0.60) * pow(angle, 80.0) * 0.22;
    color += vec3(1.0, 0.93, 0.78) * smoothstep(0.99997, 0.99999, angle) * 4.0;
  #endif
  return color;
}

float crater(vec2 p, float radius, float depth) {
  float r = length(p) / radius;
  return -depth * (1.0 - smoothstep(0.35, 1.0, r)) + depth * 0.3 * exp(-pow((r - 1.0) * 8.0, 2.0));
}
float relief(vec2 p) {
  #if WORLD == 0 || WORLD == 10 || WORLD == 12
    return fbm(vec3(p * 0.3, 1.7)) * 0.45 + fbm(vec3(p * 1.8, 8.4)) * 0.045
      + crater(p - vec2(-3.0, -10.0), 6.0, 1.8)
      + crater(p - vec2(18.0, -32.0), 13.0, 3.0)
      + crater(p - vec2(-23.0, -60.0), 23.0, 4.0);
  #elif WORLD == 8
    float ridges = abs(fbm(vec3(p * 0.22, 5.0)) * 2.0 - 1.0);
    return ridges * 1.7 + fbm(vec3(p * 1.4, 3.0)) * 0.12;
  #elif WORLD == 9 || WORLD == 13
    float mountains = pow(fbm(vec3(p * 0.1, 4.0)), 2.8) * 6.0;
    return mountains + fbm(vec3(p * 0.75, 2.0)) * 0.12;
  #elif WORLD == 1
    float ridges = 1.0 - abs(fbm(vec3(p * 0.12, 5.0)) * 2.0 - 1.0);
    return ridges * ridges * 1.8 + fbm(vec3(p * 0.8, 1.0)) * 0.3
      + pow(noise3(vec3(p * 3.0, 8.0)), 5.0) * 0.18;
  #else
    float dunes = sin(p.x * 0.1 + p.y * 0.05 + fbm(vec3(p * 0.03, 7.0)) * 5.0);
    return dunes * 0.65 + fbm(vec3(p * 0.22, 3.0)) * 1.2
      + sin(p.x * 3.0 + p.y + noise3(vec3(p * 0.7, 8.0)) * 2.0) * 0.025;
  #endif
}
float terrain(vec2 p) {
  // Resolve nearby relief, then join continuously to the distant planetary sphere.
  return relief(p) * (1.0 - smoothstep(80.0, 160.0, length(p))) - dot(p, p) / (2.0 * planetRadius);
}

float groundHit(vec3 origin, vec3 ray) {
  float distance = 0.1, previous = 0.0;
  for (int i = 0; i < GROUND_STEPS; i++) {
    vec3 p = origin + ray * distance;
    float height = p.y - terrain(p.xz);
    if (height < max(0.001, distance * 0.00002)) return distance;
    previous = distance;
    distance += max(0.015, height * 0.48);
    if (distance > 180.0) break;
  }
  // Grazing rays converge slowly. Finish their unresolved interval with a bracketed surface crossing.
  float low = previous;
  for (int i = 1; i <= 16; i++) {
    float high = mix(previous, 180.0, float(i) / 16.0);
    vec3 p = origin + ray * high;
    if (p.y < terrain(p.xz)) {
      for (int j = 0; j < 10; j++) {
        float middle = (low + high) * 0.5;
        vec3 q = origin + ray * middle;
        if (q.y > terrain(q.xz)) low = middle;
        else high = middle;
      }
      return (low + high) * 0.5;
    }
    low = high;
  }
  return 180.0;
}
float planetGroundHit(vec3 origin, vec3 ray) {
  // The distant planetary sphere joins the local height field, so clipping cannot leave floating terrain islands.
  vec3 center = origin + vec3(0.0, planetRadius, 0.0);
  float b = dot(center, ray);
  float c = dot(origin.xz, origin.xz) + origin.y * (2.0 * planetRadius + origin.y);
  float discriminant = b * b - c;
  if (discriminant < 0.0 || b >= 0.0) return 10000.0;
  return -b - sqrt(discriminant);
}
float groundShadow(vec3 p) {
  float shadow = 1.0, distance = 0.08;
  for (int i = 0; i < 12; i++) {
    vec3 q = p + SUN * distance;
    shadow = min(shadow, 6.0 * (q.y - terrain(q.xz)) / distance);
    distance += 0.15 + distance * 0.5;
  }
  return clamp(shadow, 0.0, 1.0);
}
vec3 groundColor(vec3 origin, vec3 ray, float distance) {
  vec3 p = origin + ray * distance;
  float e = max(0.008, distance * 0.0005);
  vec3 normal = normalize(vec3(terrain(p.xz - vec2(e, 0.0)) - terrain(p.xz + vec2(e, 0.0)),
    2.0 * e, terrain(p.xz - vec2(0.0, e)) - terrain(p.xz + vec2(0.0, e))));
  float grain = fbm(p * 5.0), diffuse = max(0.0, dot(normal, SUN));
  vec3 albedo;
  float ambient, haze;
  #if WORLD == 0 || WORLD == 10 || WORLD == 12
    albedo = linearColor(mix(vec3(0.30, 0.29, 0.27), vec3(0.54, 0.52, 0.49), grain));
    ambient = 0.012; haze = 0.0;
    #if WORLD == 12
      float salt = smoothstep(0.56, 0.65, fbm(vec3(p.xz * 0.4, 8.0))) * (1.0 - smoothstep(3.5, 5.5, length(p.xz - vec2(-3.0, -10.0))));
      albedo = mix(albedo * 0.7, linearColor(vec3(0.86, 0.84, 0.79)), salt);
    #endif
  #elif WORLD == 8
    albedo = linearColor(mix(vec3(0.065, 0.05, 0.04), vec3(0.24, 0.2, 0.17), grain));
    ambient = 0.15; haze = 0.0;
  #elif WORLD == 9 || WORLD == 13
    float bands = fbm(vec3(p.xz * 0.16, 4.0));
    albedo = linearColor(mix(vec3(0.46, 0.38, 0.32), vec3(0.87, 0.88, 0.89), smoothstep(0.32, 0.56, bands)));
    ambient = 0.055; haze = 0.0;
    #if WORLD == 13
      haze = 0.0007;
    #endif
  #elif WORLD == 1
    albedo = linearColor(mix(vec3(0.26, 0.23, 0.18), vec3(0.53, 0.43, 0.29), grain));
    ambient = 0.48; haze = 0.019;
  #else
    albedo = linearColor(mix(vec3(0.37, 0.24, 0.16), vec3(0.67, 0.48, 0.32), grain));
    ambient = 0.24; haze = 0.014;
  #endif
  float shadow = groundShadow(p + normal * 0.02);
  #if WORLD == 1
    shadow = mix(0.75, 1.0, shadow);
  #endif
  vec3 color = albedo * (ambient + diffuse * shadow * 1.3) * starLight;
  #if WORLD == 8
    vec3 flow = vec3(p.xz * 0.3, elapsed * 0.055);
    float fissure = 1.0 - smoothstep(0.006, 0.028, abs(fbm(flow) - 0.48));
    float molten = 1.0 - smoothstep(0.29, 0.36, fbm(flow * 0.47 + 5.0));
    float lava = max(fissure, molten * 0.92);
    color += mix(vec3(2.4, 0.08, 0.003), vec3(5.5, 0.7, 0.025), fbm(flow * 2.0)) * lava;
  #endif
  return mix(color, sky(vec3(ray.x, 0.015, ray.z)), 1.0 - exp(-distance * haze));
}

// Height, two derivatives and crest curvature: a directional, choppy gravity-wave spectrum.
vec4 seaWaves(vec2 p) {
  float height = 0.0, crest = 0.0;
  vec2 gradient = vec2(0.0);
  float frequency = 0.48, amplitude = 0.42 * (1.0 + windStrength * 1.2);
  for (int i = 0; i < 7; i++) {
    float angle = float(i) * 2.39 + 0.35;
    vec2 direction = vec2(cos(angle), sin(angle));
    float phase = dot(p, direction) * frequency - elapsed * sqrt(9.81 * frequency) + float(i) * 1.7;
    float wave = 0.5 + 0.5 * sin(phase);
    float resolved = 1.0 - smoothstep(0.6, 2.5, frequency * length(p - vec2(0.0, 6.0)) * 2.0 / resolution.y);
    height += amplitude * resolved * (pow(wave, 1.8) - 0.42);
    gradient += direction * amplitude * resolved * 0.9 * frequency * pow(wave, 0.8) * cos(phase);
    crest += amplitude * resolved * pow(wave, 8.0);
    frequency *= 1.83; amplitude *= 0.53;
  }
  return vec4(height, gradient, crest);
}
float seaHit(vec3 origin, vec3 ray) {
  // Locate the nearest crossing before refining; a grazing ray can intersect several crests.
  float bound = 0.7 * (1.0 + windStrength * 1.2);
  float low = max(0.0, (bound - origin.y) / ray.y);
  float end = (-bound - origin.y) / ray.y, start = low;
  for (int i = 1; i <= 48; i++) {
    float high = mix(start, end, float(i) / 48.0);
    vec3 p = origin + ray * high;
    if (p.y < seaWaves(p.xz).x) {
      for (int j = 0; j < 10; j++) {
        float middle = (low + high) * 0.5;
        vec3 q = origin + ray * middle;
        if (q.y > seaWaves(q.xz).x) low = middle;
        else high = middle;
      }
      return (low + high) * 0.5;
    }
    low = high;
  }
  return end;
}
float cloudDensity(vec3 original);
vec3 water(vec3 origin, vec3 ray, float distance) {
  vec3 p = origin + ray * distance;
  vec4 waves = seaWaves(p.xz);
  vec3 normal = normalize(vec3(-waves.y, 1.0, -waves.z));
  normal.xz += sin(p.xz * 18.0 + elapsed * vec2(11.0, -9.0)) * rainAmount * 0.035;
  normal = normalize(normal);
  vec3 reflected = reflect(ray, normal);
  float fresnel = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(normal, -ray)), 5.0);
  vec3 reflection = sky(reflected);
  // Water is in metres; the cloud field is in nominal 100-metre cells.
  vec3 cloudPoint = p * 0.01;
  float reflectedCloud = cloudDensity(cloudPoint + reflected * 12.0) * 3.0
    + cloudDensity(cloudPoint + reflected * 22.0) * 3.0;
  reflection = mix(reflection, vec3(0.55, 0.62, 0.69), 1.0 - exp(-reflectedCloud));
  float sunshine = exp(-cloudDensity(cloudPoint + SUN * 18.0) * 4.0) * (1.0 - weatherCloud * 0.7);
  vec3 halfVector = normalize(SUN - ray);
  float specular = pow(max(dot(normal, halfVector), 0.0), 260.0) * sunshine;
  vec3 color = mix(vec3(0.006, 0.055, 0.068) * (0.55 + sunshine * 0.45), reflection, fresnel);
  color += vec3(1.0, 0.88, 0.68) * specular * 2.3;
  float foamNoise = fbm(vec3(p.xz * 2.2, elapsed * 0.35));
  float foam = smoothstep(0.34, 0.52, waves.w) * smoothstep(0.38, 0.62, foamNoise);
  foam += pow(clamp(length(waves.yz) * 2.8, 0.0, 1.0), 4.0) * 0.3 * foamNoise;
  color = mix(color, vec3(0.74, 0.83, 0.85) * (0.6 + sunshine * 0.4), clamp(foam, 0.0, 0.85));
  return mix(color, sky(vec3(ray.x, 0.0, ray.z)), 1.0 - exp(-distance * 0.0008));
}

vec3 advect(vec3 p) {
  float motion = elapsed * (1.0 + windStrength * 1.8);
  #if WORLD == 4
    vec2 center = p.xz - vec2(-7.0, -22.0);
    float radius = length(center);
    center = turn(exp(-radius * 0.035) * (3.5 + motion * 0.18) * mix(1.0, vortexAmount, weatherEnabled)) * center;
    p.xz = center + vec2(-7.0, -22.0);
    p.x += motion * (0.28 + 0.5 * sin(p.z * 0.15));
  #elif WORLD == 5
    p.x += elapsed * (0.42 + 0.65 * sin(p.z * 0.19));
    p.z += sin(p.x * 0.04 + elapsed * 0.03) * 0.8;
  #elif WORLD == 6
    p.x += elapsed * 0.08;
    p.x *= 0.65; p.z *= 1.8;
  #elif WORLD == 7
    vec2 center = p.xz - vec2(-8.0, -24.0);
    float radius = length(center);
    p.xz = turn(exp(-radius * 0.045) * (2.2 - elapsed * 0.22)) * center + vec2(-8.0, -24.0);
    p.x += elapsed * (0.68 + 0.8 * sin(p.z * 0.13));
    p.x *= 0.55; p.z *= 1.4;
  #else
    p.x += motion * 0.14;
  #endif
  return p;
}
float cloudDensity(vec3 original) {
  vec3 p = advect(original);
  float shape = fbm(p * vec3(0.14, 0.22, 0.14));
  float profile = smoothstep(2.0, 5.0, p.y) * (1.0 - smoothstep(10.0, 17.0, p.y));
  float cover = noise3(vec3(p.xz * 0.04, 8.0));
  float density = max(0.0, shape * profile - mix(0.43, 0.62, cover) + weatherCloud * profile * 0.28) * 5.0;
  density = max(0.0, density - noise3(p * 0.85 + elapsed * 0.01) * 0.06);
  #if WORLD == 4 || WORLD == 5 || WORLD == 7
    vec2 vortex = original.xz - vec2(-7.0, -22.0);
    #if WORLD == 4
      vortex.x *= 0.72;
    #endif
    float radius = length(vortex);
    float angle = atan(vortex.y, vortex.x);
    float twist = angle * 3.0 + log(radius + 1.0) * 10.0 - elapsed * 0.35;
    float arms = pow(0.5 + 0.5 * sin(twist + fbm(p * 0.3) * 2.2), 2.0);
    float storm = 1.0 - smoothstep(18.0, 28.0, radius);
    float top = 7.0 + arms * 6.0 + fbm(p * 0.45) * 3.5;
    float stormProfile = smoothstep(2.0, 4.0, p.y) * (1.0 - smoothstep(top - 2.5, top, p.y));
    float billows = smoothstep(0.28, 0.68, fbm(p * 0.55));
    float strength = mix(1.0, vortexAmount, weatherEnabled);
    density = mix(density, stormProfile * billows * (0.2 + arms * 0.65), storm * strength);
    density *= mix(1.0, smoothstep(1.4, 3.6, radius), strength);
  #endif
  #if WORLD == 1
    density += 0.025 * profile;
  #elif WORLD == 5
    density += 0.004 * profile;
  #elif WORLD == 6
    density = density * 0.65 + profile * 0.005;
  #endif
  return density;
}
float dustDensity(vec3 p) {
  vec2 center = p.xz - vec2(-5.0 + sin(elapsed * 0.1) * 0.5, -19.0);
  center.x -= sin(p.y * 0.4 + elapsed * 0.3) * p.y * 0.055;
  float radius = 0.45 + p.y * 0.14;
  float funnel = exp(-dot(center, center) / (radius * radius));
  float swirl = 0.55 + 0.45 * sin(atan(center.y, center.x) * 3.0 + p.y * 2.7 - elapsed * 3.5);
  float turbulence = 0.5 + fbm(vec3(center * 2.5, p.y * 1.3 - elapsed));
  float lifted = exp(-dot(center, center) * 0.055) * exp(-max(p.y, 0.0) * 0.7) * 0.2;
  return (funnel * swirl * turbulence * 1.4 + lifted) * (1.0 - smoothstep(8.0, 14.0, p.y)) * vortexAmount;
}

vec4 atmosphere(vec3 origin, vec3 ray, float limit) {
  #if WORLD == 0 || WORLD >= 8
    return vec4(0.0, 0.0, 0.0, 1.0);
  #endif
  #if WORLD == 1
    if (level < 0.5) return vec4(0.0, 0.0, 0.0, 1.0);
  #endif
  float nearT = 0.0, farT = min(limit, 140.0);
  #if WORLD == 3
    // Spend samples inside the dust column, rather than stepping over it across the full landscape.
    vec3 entry = (vec3(-9.0, 0.0, -23.0) - origin) / ray;
    vec3 exit = (vec3(-1.0, 14.0, -15.0) - origin) / ray;
    vec3 low = min(entry, exit), high = max(entry, exit);
    nearT = max(0.0, max(low.x, max(low.y, low.z)));
    farT = min(farT, min(high.x, min(high.y, high.z)));
    if (farT <= nearT) return vec4(0.0, 0.0, 0.0, 1.0);
  #else
    float a = (2.0 - origin.y) / ray.y, b = (17.0 - origin.y) / ray.y;
    nearT = max(0.0, min(a, b)); farT = min(farT, max(a, b));
    if (farT <= nearT) return vec4(0.0, 0.0, 0.0, 1.0);
  #endif
  float stride = (farT - nearT) / float(CLOUD_STEPS);
  float jitter = fract(fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) + sampleIndex * 0.61803398875);
  float transmittance = 1.0;
  vec3 radiance = vec3(0.0);
  float cosine = dot(ray, SUN);
  float phase = 0.12 + 0.15 / pow(max(0.12, 1.0 + 0.42 - 1.3 * cosine), 1.5);
  for (int i = 0; i < CLOUD_STEPS; i++) {
    float distance = nearT + (float(i) + jitter) * stride;
    vec3 p = origin + ray * distance;
    #if WORLD == 3
      float density = dustDensity(p);
      float shadow = dustDensity(p + SUN * 0.6) * 0.8 + dustDensity(p + SUN * 1.8);
      vec3 lit = linearColor(vec3(0.73, 0.52, 0.33)) * (0.23 + exp(-shadow) * (0.65 + phase));
      float extinction = density * stride;
    #else
      float density = cloudDensity(p);
      #if WORLD == 2
        density *= 1.0 - smoothstep(100.0, 140.0, distance);
      #endif
      if (density < 0.002) continue;
      float shadow = cloudDensity(p + SUN * 1.5) * 1.2
        + cloudDensity(p + SUN * 4.0) * 2.0 + cloudDensity(p + SUN * 9.0) * 3.0;
      vec3 tint;
      #if WORLD == 1
        tint = linearColor(vec3(0.92, 0.89, 0.73));
      #elif WORLD == 4
        float band = 0.5 + 0.5 * sin(p.z * 0.14 + fbm(p * 0.04) * 2.0);
        tint = linearColor(mix(vec3(0.65, 0.49, 0.36), vec3(0.96, 0.90, 0.76), band));
      #elif WORLD == 5
        tint = linearColor(vec3(0.92, 0.84, 0.65));
      #elif WORLD == 6
        tint = linearColor(vec3(0.76, 0.87, 0.84));
      #elif WORLD == 7
        tint = linearColor(vec3(0.71, 0.83, 0.87));
      #else
        tint = vec3(0.94, 0.97, 1.0);
      #endif
      tint *= starLight;
      #if WORLD == 4
        tint = mix(tint, tint * vec3(1.18, 0.73, 0.48), heat * 0.5);
      #endif
      float ambient = mix(0.24, 0.47, clamp((p.y - 2.0) / 15.0, 0.0, 1.0));
      vec3 lit = tint * (ambient + exp(-shadow * 1.4) * (0.65 + phase));
      lit *= 1.0 - weatherCloud * 0.45;
      lit += vec3(0.75, 0.84, 1.0) * lightningFlash * 4.0 * exp(-length(p - vec3(-4.0, 7.0, -18.0)) * 0.055);
      #if WORLD == 2
        lit = mix(lit, sky(ray), 1.0 - exp(-distance * 0.015));
      #endif
      float extinction = density * stride * 1.4;
    #endif
    float alpha = 1.0 - exp(-extinction);
    radiance += transmittance * alpha * lit;
    transmittance *= 1.0 - alpha;
    if (transmittance < 0.015) break;
  }
  return vec4(radiance, transmittance);
}

void main() {
  vec2 subpixel = fract(vec2(0.754877666, 0.569840296) * sampleIndex) - 0.5;
  vec2 screen = (vUv + subpixel / resolution) * 2.0 - 1.0;
  screen.x *= resolution.x / resolution.y;
  vec3 ray = normalize(vec3(screen.x, screen.y, -1.65));
  ray.yz = turn(look.y) * ray.yz;
  ray.xz = turn(look.x) * ray.xz;
  vec3 origin = vec3(0.0, 3.2, 6.0);
  #if WORLD >= 4 && WORLD <= 7
    origin.y = mix(32.0, 8.0, level);
  #elif WORLD == 1
    if (level > 0.5) origin.y = 8.0;
  #elif WORLD == 2
    origin.y = 1.5;
  #endif
  vec3 color = sky(ray);
  float limit = 180.0;
  #if WORLD == 0 || WORLD == 1 || WORLD == 3 || (WORLD >= 8 && WORLD != 11)
    bool ground = true;
    #if WORLD == 1
      ground = level < 0.5;
    #endif
    if (ground) {
      float local = groundHit(origin, ray);
      limit = local < 179.0 ? local : planetGroundHit(origin, ray);
      if (limit < 9999.0) color = groundColor(origin, ray, limit);
    }
  #elif WORLD == 2
    limit = 14000.0;
    if (ray.y < 0.0) { limit = seaHit(origin, ray); color = water(origin, ray, limit); }
  #elif WORLD == 11
    // An untextured globe deliberately makes no claim about an unknown surface or atmosphere.
    vec3 relative = vec3(0.0, 0.0, 10.0);
    float b = dot(relative, ray), discriminant = b * b - 91.0;
    if (discriminant > 0.0 && b < 0.0) {
      vec3 normal = normalize(relative + ray * (-b - sqrt(discriminant)));
      color = vec3(0.24, 0.26, 0.28) * (0.025 + max(0.0, dot(normal, SUN)) * 0.7) * starLight;
    }
  #endif
  #if WORLD == 2
    vec4 volume = atmosphere(origin * 0.01, ray, limit * 0.01);
  #else
    vec4 volume = atmosphere(origin, ray, limit);
  #endif
  color = volume.rgb + color * volume.a;
  #if WORLD == 3
    // Broad aerosol extinction is analytic, so the event fades smoothly without changing the sampling bounds.
    float visibility = exp(-min(limit, 140.0) * dustAmount * 0.028);
    color = mix(linearColor(vec3(0.64, 0.43, 0.27)) * (0.65 + max(ray.y, 0.0) * 0.2), color, visibility);
  #endif
  #if WORLD == 2
    if (lightningFlash > 0.0 && ray.z < -0.1) {
      vec3 point = origin * 0.01 + ray * ((-18.0 - origin.z * 0.01) / ray.z);
      float path = -4.0 + sin(point.y * 12.0) * 0.09 + sin(point.y * 29.0) * 0.035;
      float bolt = exp(-abs(point.x - path) * 120.0) * step(0.0, point.y) * step(point.y, 7.0);
      color += vec3(0.65, 0.8, 1.0) * bolt * lightningFlash * 9.0;
    }
  #endif
  // Exposure is illustrative; the scene is not a calibrated radiometer or local NASA image.
  color *= 1.18;
  if (historyWeight > 0.0) color = mix(color, texture2D(previousFrame, vUv).rgb, historyWeight);
  gl_FragColor = vec4(color, 1.0);
}
`

function noiseBytes(size: number, seed: number): Uint8Array {
  const data = new Uint8Array(size ** 3)
  for (let i = 0; i < data.length; i++) {
    let hash = Math.imul(i ^ seed, 0x45d9f3b)
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
    data[i] = (hash ^ (hash >>> 16)) & 255
  }
  return data
}

export type PlanetScene = {
  render(dt: number): void
  setLevel(index: number): void
  setLook(yaw: number, pitch: number): void
  setPaused(paused: boolean): void
  setWeather(state: WeatherState | null): void
  frames(): number
  dispose(): void
}

/** Owns every GPU allocation. The shared Atlas renderer and its drawing-buffer settings remain unchanged. */
export function createPlanetScene(renderer: THREE.WebGLRenderer, parameters: SceneParameters, steps: number, radiusKm: number, pixelBudget: number): PlanetScene {
  const { world, seed, kelvin, starKelvin, sunAngularRadius } = parameters
  const illumination = starKelvin === null ? new THREE.Color(1, 1, 1) : new THREE.Color().setRGB(...kelvinToRgb(starKelvin), THREE.SRGBColorSpace)
  const noise = new THREE.Data3DTexture(noiseBytes(64, seed), 64, 64, 64)
  noise.format = THREE.RedFormat
  noise.minFilter = noise.magFilter = THREE.LinearFilter
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping
  noise.unpackAlignment = 1; noise.needsUpdate = true
  const targetA = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
  const targetB = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
  const uniforms = {
    noiseMap: { value: noise }, elapsed: { value: 0 }, level: { value: 0 },
    heat: { value: kelvin === null ? 0 : THREE.MathUtils.clamp((kelvin - 300) / 1700, 0, 1) }, starLight: { value: illumination }, sunRadius: { value: sunAngularRadius === null ? 0 : sunAngularRadius },
    previousFrame: { value: targetB.texture }, historyWeight: { value: 0 }, sampleIndex: { value: 0 }, planetRadius: { value: radiusKm * 10 },
    resolution: { value: new THREE.Vector2() }, look: { value: new THREE.Vector2(0, -0.12) },
    weatherEnabled: { value: 0 }, weatherCloud: { value: 0 }, rainAmount: { value: 0 },
    dustAmount: { value: world === 3 ? 1 : 0 }, vortexAmount: { value: 1 }, windStrength: { value: 0 }, lightningFlash: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    defines: { WORLD: world, CLOUD_STEPS: steps, GROUND_STEPS: steps + 32 },
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false, toneMapped: false,
  })
  const geometry = new THREE.PlaneGeometry(2, 2)
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  scene.add(new THREE.Mesh(geometry, material))
  const dust = world === 3 ? dustParticles(uniforms) : null
  const rain = world === 2 ? rainParticles(uniforms, steps > 40 ? 1800 : 800) : null
  const screenMaterial = new THREE.MeshBasicMaterial({ map: targetA.texture, depthTest: false, depthWrite: false })
  const screen = new THREE.Scene()
  screen.add(new THREE.Mesh(geometry, screenMaterial))
  // Composite grains after temporal integration so their alpha cannot accumulate into opaque trails.
  if (dust) screen.add(dust)
  if (rain) screen.add(rain)
  let width = 0, height = 0, paused = false, frameCount = 0, disposed = false
  let displayedWidth = 0, displayedHeight = 0
  let target = targetA, history = targetB, samples = 0
  let previousWeather: WeatherState | null = null
  const present = (): void => {
    renderer.render(screen, camera)
    displayedWidth = renderer.domElement.width; displayedHeight = renderer.domElement.height
  }
  const dispose = (): void => {
    if (disposed) return
    disposed = true
    geometry.dispose(); material.dispose(); screenMaterial.dispose(); noise.dispose(); targetA.dispose(); targetB.dispose()
    if (dust) { dust.geometry.dispose(); dust.material.dispose() }
    if (rain) { rain.geometry.dispose(); rain.material.dispose() }
    scene.clear(); screen.clear()
  }
  const previousShaderError = renderer.debug.onShaderError, previousTarget = renderer.getRenderTarget()
  const failures: Error[] = []
  renderer.debug.onShaderError = (gl, program, vertex, fragment): void => {
    failures.push(new Error(`Planet environment shader failed (world ${world}): ${gl.getProgramInfoLog(program)}; vertex: ${gl.getShaderInfoLog(vertex)}; fragment: ${gl.getShaderInfoLog(fragment)}`))
  }
  // Three validates linking on first use, so exercise both actual render paths before returning the scene.
  try {
    targetA.setSize(8, 8); targetB.setSize(8, 8); uniforms.resolution.value.set(8, 8)
    renderer.setRenderTarget(targetB); renderer.clear()
    renderer.setRenderTarget(target); renderer.render(scene, camera)
    renderer.setRenderTarget(previousTarget); renderer.render(screen, camera)
    if (failures.length) throw failures[0]
  }
  catch (error) { dispose(); throw error }
  finally { renderer.setRenderTarget(previousTarget); renderer.debug.onShaderError = previousShaderError }
  return {
    render(dt: number): void {
      if (disposed) throw new Error('Cannot render a disposed planet environment.')
      if (document.hidden) return
      const previousTarget = renderer.getRenderTarget()
      const nativePixels = innerWidth * innerHeight * renderer.getPixelRatio() ** 2
      const scale = Math.min(1, Math.sqrt(pixelBudget / nativePixels))
      const w = Math.max(1, Math.round(innerWidth * renderer.getPixelRatio() * scale))
      const h = Math.round(w * innerHeight / innerWidth)
      if (w !== width || h !== height) {
        width = w; height = h; targetA.setSize(w, h); targetB.setSize(w, h); uniforms.resolution.value.set(w, h); samples = 0
        try { renderer.setRenderTarget(history); renderer.clear() }
        finally { renderer.setRenderTarget(previousTarget) }
      }
      if (paused && samples >= 24) {
        if (renderer.domElement.width !== displayedWidth || renderer.domElement.height !== displayedHeight) present()
        frameCount++; return
      }
      if (!paused) uniforms.elapsed.value += dt
      uniforms.previousFrame.value = history.texture
      uniforms.historyWeight.value = Math.min(samples / (samples + 1), 0.9)
      uniforms.sampleIndex.value = frameCount
      try { renderer.setRenderTarget(target); renderer.render(scene, camera) }
      finally { renderer.setRenderTarget(previousTarget) }
      screenMaterial.map = target.texture
      present()
      const previous = target; target = history; history = previous
      samples++
      frameCount++
    },
    setLevel(index: number): void { uniforms.level.value = index; samples = 0 },
    setLook(yaw: number, pitch: number): void { uniforms.look.value.set(yaw, pitch); samples = 0 },
    setPaused(value: boolean): void { paused = value; samples = 0 },
    setWeather(state: WeatherState | null): void {
      if (state === null) return
      if (previousWeather && (previousWeather.event !== state.event || (paused && previousWeather.seconds !== state.seconds)
        || Math.abs(previousWeather.seconds - state.seconds) > 1 || (previousWeather.flash > 0) !== (state.flash > 0))) samples = 0
      uniforms.weatherEnabled.value = 1; uniforms.weatherCloud.value = state.clouds; uniforms.rainAmount.value = state.rain
      uniforms.dustAmount.value = state.dust; uniforms.vortexAmount.value = state.vortex
      uniforms.windStrength.value = state.wind; uniforms.lightningFlash.value = state.flash
      previousWeather = state
    },
    frames: (): number => frameCount,
    dispose,
  }
}

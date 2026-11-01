import * as THREE from 'three'

/** Sun's tide-raising strength relative to the Moon's (NASA/NOAA: the Sun's is a bit under half). */
export const SUN_TO_MOON_TIDE = 0.46

export type TideGlobeOptions = { base?: string; month?: number }
export type TideGlobe = {
  /** Earth radius is 1 scene unit; Earth sits at the origin. */
  root: THREE.Group
  earth: THREE.Mesh
  shell: THREE.Mesh
  arrows: THREE.LineSegments
  /** Unit directions from Earth toward the Moon and the Sun; the Sun also lights the globe. */
  setBodies(moon: THREE.Vector3, sun: THREE.Vector3): void
  /** 0..1 share of each body's tide that is switched on. */
  setWeights(moon: number, sun: number): void
  /** Earth's rotation (radians) under the bulges, and the wind-ripple clock (seconds). */
  setSpin(radians: number, seconds?: number): void
  setShellOpacity(opacity: number): void
  setArrowOpacity(opacity: number): void
  /** Illustrative water height (−0.5…1.46 before exaggeration) in a world direction, for labels and checks. */
  tideAt(direction: THREE.Vector3): number
  dispose(): void
}

const P2 = (x: number): number => (3 * x * x - 1) / 2
const ARROWS = 24

/** Equilibrium tide around a realistic Earth: a translucent water shell raised toward and away from each body,
 * with arrows for the differential pull (the tide-raising force), both exaggerated for the eye. Not a forecast:
 * real coasts change the amplitude through their shape and depth. */
export async function createTideGlobe({ base = '/', month = 11 }: TideGlobeOptions = {}): Promise<TideGlobe> {
  const loader = new THREE.TextureLoader()
  const load = async (file: string, srgb = false): Promise<THREE.Texture> => {
    const t = await loader.loadAsync(base + file); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t
  }
  const [day, night, clouds, spec] = await Promise.all([load(`textures/earth/${String(month).padStart(2, '0')}.webp`, true), load('textures/8k_earth_nightmap.webp', true), load('textures/8k_earth_clouds.webp'), load('textures/earth_specular.webp')])
  const moonDir = new THREE.Vector3(1, 0, 0), sunDir = new THREE.Vector3(0, 0, -1), weights = new THREE.Vector2(1, 1)
  const earthUniforms = { day: { value: day }, night: { value: night }, clouds: { value: clouds }, spec: { value: spec }, sun: { value: sunDir }, time: { value: 0 } }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.ShaderMaterial({ uniforms: earthUniforms,
    vertexShader: 'varying vec3 vN;varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D day;uniform sampler2D night;uniform sampler2D clouds;uniform sampler2D spec;uniform vec3 sun;uniform float time;varying vec3 vN;varying vec2 vUv;varying vec3 vW;
      float h(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),l=normalize(sun);float mu=dot(n,l),cl=texture2D(clouds,vUv).r,sea=texture2D(spec,vUv).r;
        // Wind ripples: drifting noise tilts the sea normal, so the sun glint breaks up like a real ocean seen from orbit.
        vec2 q=vUv*vec2(1600.,800.);float fade=1.-smoothstep(.3,1.2,length(fwidth(q)));vec2 r=vec2(0.);float amp=.5;vec2 qq=q;
        for(int i=0;i<3;i++){r+=amp*(vec2(n2(qq+vec2(time*.8,time*.3)),n2(qq.yx-vec2(time*.5,time*.6)))-.5);qq*=2.13;amp*=.5;}
        vec3 t=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-4)),b=cross(n,t),ns=normalize(n+(t*r.x+b*r.y)*.07*sea*fade);
        // Broad sheen (the glint seen from far away) plus sharp sparkle that only resolves up close.
        float rd=max(dot(reflect(-l,ns),v),0.),glint=(pow(rd,10.)*.12+pow(rd,60.)*.9+pow(rd,300.)*2.*fade)*sea*(1.-cl)*step(0.,mu);
        vec3 c=mix(texture2D(day,vUv).rgb,vec3(1.),cl*.85)*max(mu,0.)*2.4+vec3(.9,.95,1.)*glint+texture2D(night,vUv).rgb*vec3(1.,.75,.45)*(1.-smoothstep(-.05,.12,mu))*(1.-cl)*.3;
        float rim=pow(1.-max(dot(n,v),0.),3.);c+=vec3(.25,.5,1.)*rim*smoothstep(-.25,.4,mu)*1.3;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))
  const shellUniforms = { moon: { value: moonDir }, sun: { value: sunDir }, weights: { value: weights }, ratio: { value: SUN_TO_MOON_TIDE }, lift: { value: 0.16 }, opacity: { value: 1 } }
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.ShaderMaterial({ uniforms: shellUniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform vec3 moon;uniform vec3 sun;uniform vec2 weights;uniform float ratio;uniform float lift;varying vec3 vN;varying vec3 vW;varying float vH;
      float P2(float x){return 1.5*x*x-.5;}
      void main(){vec3 d=normalize(mat3(modelMatrix)*position);float hh=weights.x*P2(dot(d,normalize(moon)))+weights.y*ratio*P2(dot(d,normalize(sun)));
        // Shell floor sits just above the ground wherever the water is lowest, so the low belt never sinks into the continents.
        float lo=.5*(weights.x+weights.y*ratio);vH=hh;vec4 w=modelMatrix*vec4(position*(1.012+lift*(hh+lo)),1.);vW=w.xyz;vN=d;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float opacity;varying vec3 vN;varying vec3 vW;varying float vH;
      void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),2.2);vec3 c=mix(vec3(.12,.55,.95),vec3(.55,.95,1.),f);
        gl_FragColor=vec4(c*(.7+1.6*f),opacity*(.05+.6*f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))
  shell.renderOrder = 2
  // Differential pull at points round the ring through both bodies: a = 3(p·d)d − p for unit p, one set per body.
  const arrowGeometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(ARROWS * 2 * 6 * 3), 3)).setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(ARROWS * 2 * 6 * 3), 3))
  const arrows = new THREE.LineSegments(arrowGeometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }))
  arrows.frustumCulled = false; arrows.renderOrder = 3
  const root = new THREE.Group(); root.add(earth, shell, arrows)
  const refreshArrows = (): void => {
    const pos = arrowGeometry.attributes.position as THREE.BufferAttribute, col = arrowGeometry.attributes.color as THREE.BufferAttribute
    const axis = new THREE.Vector3().crossVectors(moonDir, sunDir); if (axis.lengthSq() < 1e-6) axis.set(0, 1, 0); axis.normalize()
    const e1 = moonDir.clone().sub(axis.clone().multiplyScalar(axis.dot(moonDir))).normalize(), e2 = new THREE.Vector3().crossVectors(axis, e1)
    let k = 0
    const put = (p: THREE.Vector3, c: THREE.Color): void => { pos.setXYZ(k, p.x, p.y, p.z); col.setXYZ(k, c.r, c.g, c.b); k++ }
    for (const [dir, w, colour] of [[moonDir, weights.x, new THREE.Color(0.75, 0.95, 1.4)], [sunDir, weights.y * SUN_TO_MOON_TIDE, new THREE.Color(1.5, 1.05, 0.45)]] as const) {
      for (let i = 0; i < ARROWS; i++) {
        const a = (i / ARROWS) * Math.PI * 2, p = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)), d = dir.clone().sub(axis.clone().multiplyScalar(axis.dot(dir))).normalize()
        const f = d.clone().multiplyScalar(3 * p.dot(d)).sub(p).multiplyScalar(0.3 * w), from = p.clone().multiplyScalar(1.34), to = from.clone().add(f)
        const len = f.length(), back = f.clone().normalize().multiplyScalar(-Math.min(0.07, len * 0.45)), side = new THREE.Vector3().crossVectors(axis, f).normalize().multiplyScalar(Math.min(0.04, len * 0.3))
        const c = len > 1e-4 ? colour : new THREE.Color(0, 0, 0)
        put(from, c); put(to, c); put(to, c); put(to.clone().add(back).add(side), c); put(to, c); put(to.clone().add(back).sub(side), c)
      }
    }
    pos.needsUpdate = true; col.needsUpdate = true
  }
  refreshArrows()
  return {
    root, earth, shell, arrows,
    setBodies(moon, sun) { moonDir.copy(moon).normalize(); sunDir.copy(sun).normalize(); refreshArrows() },
    setWeights(moon, sun) { weights.set(moon, sun); refreshArrows() },
    setSpin(radians, seconds = 0) { earth.rotation.y = radians; earthUniforms.time.value = seconds },
    setShellOpacity(opacity) { shellUniforms.opacity.value = opacity; shell.visible = opacity > 0.002 },
    setArrowOpacity(opacity) { (arrows.material as THREE.LineBasicMaterial).opacity = opacity; arrows.visible = opacity > 0.002 },
    tideAt: (d) => { const n = d.clone().normalize(); return weights.x * P2(n.dot(moonDir)) + weights.y * SUN_TO_MOON_TIDE * P2(n.dot(sunDir)) },
    dispose() {
      for (const o of [earth, shell]) { o.geometry.dispose(); (o.material as THREE.Material).dispose() }
      arrowGeometry.dispose(); (arrows.material as THREE.Material).dispose()
      for (const t of [day, night, clouds, spec]) t.dispose()
    },
  }
}

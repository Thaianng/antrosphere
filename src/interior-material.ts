import * as THREE from 'three'

/** Artistic density fields on the cut faces, with real PBR light response and relief. */
export function createInteriorMaterial({ color, mode, noise, time, map, glow }: {
  color: number; mode: 'plasma' | 'fluid' | 'rock' | 'atmosphere'; noise: THREE.Data3DTexture
  time: THREE.IUniform<number>; map?: THREE.Texture | null; glow: number
}): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({ color, map: map ?? null, roughness: mode === 'fluid' ? .24 : .57,
    metalness: mode === 'rock' ? .18 : 0, clearcoat: mode === 'fluid' ? .75 : .18, clearcoatRoughness: .3,
    emissive: color, emissiveIntensity: glow, side: THREE.DoubleSide })
  const modeNumber = { plasma: 0, fluid: 1, rock: 2, atmosphere: 3 }[mode]
  material.onBeforeCompile = shader => {
    shader.uniforms.interiorNoise = { value: noise }
    shader.uniforms.interiorTime = time
    shader.uniforms.interiorMode = { value: modeNumber }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vInteriorPosition;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvInteriorPosition=(modelMatrix*vec4(transformed,1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vInteriorPosition;
      uniform highp sampler3D interiorNoise;
      uniform float interiorTime; uniform float interiorMode;
      float iNoise(vec3 p){vec3 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(interiorNoise,(cell+f+.5)/64.).r;}
      float iFbm(vec3 p){return .57*iNoise(p)+.28*iNoise(p*2.03+7.1)+.15*iNoise(p*4.07+3.3);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ip=vInteriorPosition;
        vec3 drift=vec3(0.,interiorTime*.045,interiorTime*.018);
        vec3 warp=vec3(iFbm(ip*2.7+drift),iFbm(ip*2.7+8.7-drift),iFbm(ip*2.7+16.1));
        float field=iFbm(ip*9.+warp*3.+drift);
        float fine=iNoise(ip*83.+warp*4.);
        float filament=pow(1.-abs(iNoise(ip*14.+warp*5.+drift)*2.-1.),7.);
        float internalRelief=0.;
        if(interiorMode<.5){
          diffuseColor.rgb*=mix(.22,1.2,field)*(.88+fine*.22);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.25,.035),filament*.06);
          internalRelief=field*.012+fine*.001;
        }else if(interiorMode<1.5){
          float current=iFbm(ip*2.8+warp*2.);
          float pressure=.5+.5*sin(length(ip)*17.+warp.y*3.+current*2.);
          diffuseColor.rgb*=mix(.4,1.3,current)*(.88+pressure*.12);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.34,.35),filament*.035);
          internalRelief=current*.002+fine*.0001;
        }else if(interiorMode<2.5){
          diffuseColor.rgb*=mix(.34,1.2,field)*(.7+fine*.4);
          internalRelief=field*.045+fine*.005;
        }else{diffuseColor.rgb*=.84+field*.2;internalRelief=field*.003;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 ix=dFdx(-vViewPosition),iy=dFdy(-vViewPosition);
        float idet=dot(ix,cross(iy,normal));
        vec3 igrad=cross(iy,normal)*dFdx(internalRelief)+cross(normal,ix)*dFdy(internalRelief);
        normal=normalize(abs(idet)*normal-sign(idet)*igrad);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(interiorMode<.5){totalEmissiveRadiance*=.3+field*.65;totalEmissiveRadiance+=vec3(1.8,.25,.015)*filament*.035;}
        else{totalEmissiveRadiance*=.25+field*.6;}`)
  }
  material.customProgramCacheKey = () => 'antrosphere-interior-density-v1'
  return material
}

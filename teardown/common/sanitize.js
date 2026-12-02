// A post pass that guards bloom: one NaN or Inf pixel in the HDR buffer (a degenerate normal in GTAO, an additive
// plume overflowing half float) is blurred by UnrealBloomPass over the whole frame, which then flashes white or goes
// transparent for a frame. Put this pass right before the bloom: NaN/Inf become 0, everything is capped at MAX.
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

export function sanitizePass(max = 32) {
  return new ShaderPass({
    name: 'SanitizeShader',
    uniforms: {tDiffuse: {value: null}, uMax: {value: max}},
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform float uMax; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
        gl_FragColor = clamp(c, vec4(0.0), vec4(uMax));
      }`,
  });
}

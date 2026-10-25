import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

/** Gentle photographic contrast after HDR bloom; keep blacks neutral and emissive colors intact. */
export function createCinematicGrade(vibrance = .08): ShaderPass {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vibrance: { value: vibrance } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vibrance; varying vec2 vUv;
      void main(){
        vec4 source=texture2D(tDiffuse,vUv); vec3 color=source.rgb;
        float luma=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(luma),color,1.0+vibrance);
        color*=mix(vec3(.96,.985,1.025),vec3(1.035,1.01,.975),smoothstep(.08,1.2,luma));
        float edge=dot(vUv-.5,vUv-.5);
        gl_FragColor=vec4(max(color,0.0)*(1.0-edge*.12),source.a);
      }`,
  })
}

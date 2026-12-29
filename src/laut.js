// Laut Bab 3: satu bidang air. Riak dari tekstur noise, busa mengikuti kedalaman tanah (uData.r = tinggi tanah), pantulan dari langit yang sama.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { KARAM, HOME_YAW } from './terrain.js';
export function buatLaut(scene, shared) {
  const g = new THREE.PlaneGeometry(3400, 2600).rotateX(-Math.PI / 2).translate(0, 0, 1309), m = new THREE.MeshStandardMaterial({ color: 0x0c2a2c, roughness: .16, metalness: 0, transparent: true, envMapIntensity: 1.5 }), U = { uData: shared.data, uNoise: shared.noise, uTime: time, uLagu: { value: 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler2D uData,uNoise; uniform float uTime,uLagu; float bu;
      float hw(vec2 p){ float t=uTime; return texture2D(uNoise,p*.0105+vec2(t*.006,t*.0035)).r*1.5+texture2D(uNoise,p*.031+vec2(-t*.010,t*.013)).r*.62+texture2D(uNoise,p*.082+vec2(t*.021,-t*.017)).g*.20; }`)
      .replace('#include <map_fragment>', `vec2 q=vW.xz; float inM=step(abs(q.x),318.)*step(abs(q.y),318.); float dp=mix(9.,-texture2D(uData,q/640.+.5).r,inM); float fn=texture2D(uNoise,q*.055+uTime*.012).g*.6+texture2D(uNoise,q*.21-uTime*.02).g*.4;
        float gel=.5+.5*sin(uTime*.9+dp*2.6+fn*4.); bu=smoothstep(1.5,.05,dp-gel*.45)*smoothstep(.40,.62,fn+.34*smoothstep(.8,.0,dp)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(2.2,1.,smoothstep(0.,4.,dp)),vec3(.52,.60,.58),bu*.75); diffuseColor.a=max(smoothstep(-.02,.55,dp)*.96,bu*.7);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness+.10*smoothstep(20.,220.,length(vW-cameraPosition)),.9,bu);')
      .replace('#include <normal_fragment_maps>', `{ float d=length(vW-cameraPosition),e=.35+d*.012,A=(1.35+.9*uLagu)/(1.+d*.010); float h0=hw(q); vec3 n=normalize(vec3(-(hw(q+vec2(e,0.))-h0)/e*A,1.,-(hw(q+vec2(0.,e))-h0)/e*A)); normal=normalize(mat3(viewMatrix)*n); }`)
      .replace('#include <opaque_fragment>', 'float lw=dot(outgoingLight,vec3(.33)); outgoingLight=mix(vec3(lw)*vec3(.62,1.,1.06),outgoingLight,smoothstep(.1,.9,fogColor.r)); outgoingLight+=vec3(.05,.30,.22)*uLagu*pow(clamp(hw(q)*.8-.55,0.,1.),2.);\n#include <opaque_fragment>'); };
  const w = new THREE.Mesh(g, m); w.position.set(KARAM.x, 0, KARAM.z); w.rotation.y = HOME_YAW; w.receiveShadow = true; w.renderOrder = 3; w.frustumCulled = false; scene.add(w); return { mesh: w, U };
}

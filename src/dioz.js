// Bahan dan rakitan Zero. Mata: cokelat biasa, berubah hitam berpupil putih saat bertarung (uFight 0..1).
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { skin, hairMat, Face } from './human.js';

export function dressDioz(gltf, tex) {
  const U = { uFight: { value: 0 }, uApi: { value: 0 }, uBlink: { value: 0 }, uLook: { value: new THREE.Vector2() }, uTime: time, uSway: { value: new THREE.Vector3() }, uBaju: { value: 0 } }, root = gltf.scene;
  const mats = {
    d_body: skin(new THREE.MeshStandardMaterial({ map: tex.body, normalMap: tex.bodyN, roughness: .82, envMapIntensity: .9 }), 'smoothstep(.10,.22,diffuseColor.r-diffuseColor.b)'),
    d_head: skin(new THREE.MeshPhysicalMaterial({ map: tex.head, normalMap: tex.headN, normalScale: new THREE.Vector2(.55, .55), roughness: .56, specularIntensity: .55, envMapIntensity: .95 }), 'smoothstep(.05,.2,diffuseColor.r)'),
    d_eye: new THREE.MeshPhysicalMaterial({ map: tex.head, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 }),
    d_hair: hairMat(tex.hair, { root: 0x0a0a0f, tip: 0x0f0f17, shine: .12, rough: .46 }, U),
  };
  mats.d_hair.envMapIntensity = .42; mats.d_hair.specularIntensity = .32;
  mats.d_eye.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBlink;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z-=uBlink*.006;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFight,uTime,uApi; uniform vec2 uLook;').replace('#include <map_fragment>', `vec2 ec=vec2(.26375,.93125), eu=ec+(vMapUv-uLook*.0055-ec)*.86; diffuseColor*=texture2D(map,eu); /* iris sedikit lebih besar */
      vec2 ep=(eu-ec)*2048./34.; float er=length(ep); diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.60,.58),step(1.15,er))*1.05;
      float glint=smoothstep(.30,.22,length(ep-vec2(-.34,-.36))); diffuseColor.rgb+=glint*.8*(1.-uFight);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.004),smoothstep(.0,1.,uFight*2.4-er*.45));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float pup=smoothstep(.52,.40,length(ep*vec2(1.,.92))); totalEmissiveRadiance+=vec3(.86,.90,1.25)*(pup*3.4+.16*exp(-er*1.6))*uFight*(1.-uApi)*(.92+.08*sin(uTime*7.));
      { float ia=smoothstep(1.12,.9,er)*smoothstep(.30,.42,er), gr=.6+.6*sin(atan(ep.y,ep.x)*11.+er*9.-uTime*5.); totalEmissiveRadiance+=(vec3(.10,.95,4.6)*ia*(.8+.5*gr)+vec3(1.6,3.4,5.)*exp(-pow((er-.44)*7.,2.))+vec3(.02,.18,.85)*exp(-er*.7))*uApi; }`); };
  const banditC = mats.d_body; queueMicrotask(() => { const c0 = banditC.onBeforeCompile; banditC.onBeforeCompile = (s, r) => { c0.call(banditC, s, r); s.uniforms.uBaju = U.uBaju; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBaju;').replace('#include <color_fragment>', `#include <color_fragment>
      if(uBaju>.5&&abs(vB.x)<.30&&vB.y<1.0555){ float bl=dot(diffuseColor.rgb,vec3(.33)); if(uBaju>1.5) diffuseColor.rgb=vB.y<.13?vec3(.010)*(.7+bl*.6):mix(vec3(.007,.007,.009),vec3(.040,.040,.047),smoothstep(.02,.45,bl)); else diffuseColor.rgb=vB.y<.13?vec3(.050,.034,.022)*(.7+bl*.5):mix(vec3(.030,.024,.019),vec3(.185,.140,.100),smoothstep(.02,.40,bl)); }`); }; }); // celana dan sepatu bandit (Bab 2)
  // kaos dimasukkan ke celana seperti di gambar: bagian kaos di bawah WAIST dilukis jadi jeans, lengkap dengan ban pinggang, kancing, dan jahitan
  const skinC = mats.d_body.onBeforeCompile; mats.d_body.onBeforeCompile = (s, r) => { skinC?.call(mats.d_body, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vB=position; if(abs(position.x)<.26&&position.y>.84&&position.y<1.20){ vec2 o=normalize(position.xz*vec2(.8,1.)+vec2(0.,1e-4)); float y=position.y; float g=-.0015*smoothstep(1.03,1.00,y)*smoothstep(.885,.90,y)+.004*smoothstep(1.005,1.02,y)*smoothstep(1.062,1.050,y)+.010*smoothstep(1.055,1.085,y)*smoothstep(1.17,1.10,y); transformed.xz+=o*g; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; float jeansK;').replace('#include <map_fragment>', `#include <map_fragment>
      float dark=smoothstep(.10,.05,max(diffuseColor.r,diffuseColor.b)); jeansK=step(abs(vB.x),.26)*step(.86,vB.y)*smoothstep(1.0555,1.0545,vB.y)*max(dark,step(.893,vB.y));
      if(jeansK>.01){ float side=vB.z>0.?1.:-1.; float ang=atan(vB.x,vB.z*1.18); float al=atan(vB.x*side,vB.z*side*1.18)*.15*.42; al=abs(mod(al+.036,.144)-.072)-.036; vec3 jn=texture2D(map,vec2(.212+al,.185+(1.055-vB.y)*.42)).rgb; float jl=dot(jn,vec3(.33)); jn=mix(jn,vec3(jl)*vec3(.66,1.02,1.50),.34)*mix(.98,1.10,smoothstep(1.0,.90,vB.y)); jn*=1.-.10*smoothstep(.25,1.,sin(vB.y*95.+vB.x*side*30.+sin(vB.x*42.)*1.6))*smoothstep(1.01,.96,vB.y); float px=fwidth(vB.y)*1.2;
        float band=smoothstep(1.016-px,1.016+px,vB.y); jn*=mix(1.,.80,band); jn*=1.-.55*smoothstep(.0030+px,.0,abs(vB.y-1.0155));
        float st=max(smoothstep(.0009+px*.7,.0,abs(vB.y-1.0505)),smoothstep(.0009+px*.7,.0,abs(vB.y-1.0205)))*step(.35,fract(ang*46.));
        float fly=side>0.?step(vB.y,1.0155)*smoothstep(.0012+px*.7,.0,abs(length(vec2(max(vB.x-.0,0.)-.0,max(.925-vB.y,0.)))-.030))*step(-.002,vB.x)*step(.35,fract(vB.y*170.)):0.; float seam=side>0.?step(vB.y,1.0155)*smoothstep(.0022+px,.0,abs(vB.x)):step(vB.y,1.016)*smoothstep(.0022+px,.0,abs(vB.x));
        jn=mix(jn,vec3(.42,.24,.10),clamp(st+fly,0.,1.)*.65); jn*=1.-.5*seam;
        float lp=0.; for(int i=0;i<3;i++){ float c=i==0?.42:i==1?1.55:2.62; float q=abs(abs(ang)-c); lp=max(lp,smoothstep(.040,.034,q)); if(q<.075) jn*=1.-.35*smoothstep(.050,.040,q)*smoothstep(.030,.038,q)*step(1.010,vB.y); } jn*=1.+.16*lp*band;
        float bt=side>0.?length((vB.xy-vec2(.004,1.0355))):1.; jn=mix(jn,vec3(.34,.31,.27)*(1.15-.6*smoothstep(.004,.0075,bt)),smoothstep(.0085+px*.5,.0075,bt)); jn*=1.-.4*smoothstep(.013,.008,bt)*smoothstep(.0075,.009,bt);
        diffuseColor.rgb=mix(diffuseColor.rgb,jn,jeansK); }
      float tuck=step(abs(vB.x),.26)*smoothstep(1.0545,1.0555,vB.y); diffuseColor.rgb*=1.-.55*tuck*smoothstep(1.075,1.055,vB.y);`).replace('#include <normal_fragment_maps>', `vec3 nb=normal;\n#include <normal_fragment_maps>\n normal=normalize(mix(normal,nb,jeansK*.75));`); };
  const parts = {}; root.traverse((m) => { if (!m.isMesh) return; const n = m.material.name; m.material = mats[n] || m.material; m.castShadow = n !== 'd_eye'; m.receiveShadow = true; m.frustumCulled = false; parts[n] = m; });
  const bones = {}; root.traverse((b) => { if (b.isBone) bones[b.name] = b; });
  const rest = {}; for (const n in bones) rest[n] = bones[n].quaternion.clone();
  return { root, mats, U, parts, bones, rest, face: new Face(parts.d_head, U) };
}

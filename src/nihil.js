// Void Sword: menancap di padang, bangun saat disentuh.
import * as THREE from 'three';
import { time, rift } from './atmosphere.js';
import { height } from './terrain.js';
import { colliders } from './props.js';
import { intip, pelan } from './tempo.js';

export const NIHIL_POS = new THREE.Vector3(20.5, 0, -8.5);
const TALK = [[1.2, 'Void Sword: Akhirnya. Cahaya ungu itu buatan ibumu. Ia menaruhku di sini untukmu.'], [4.8, 'Zero: Pedangnya bisa bicara. Dan kau kenal ibuku?'], [8.4, 'Void Sword: Aku menjaga darahnya. Namaku Void Sword, dan makananku dewa. Dewa yang mengejarmu sejak umur lima tahun.'], [12.4, 'Zero: Aku cuma mau pulang. Ke duniaku yang dulu.'], [15.6, 'Void Sword: Jalan pulang cuma ada satu, di takhta mereka. Lima belas dewa menjaganya.'], [19.6, 'Void Sword: Cabut aku. Aku dapat makan, kau dapat jalan pulang. Kau bisa berhenti lari.']];
export const TALK_END = 22.4, GRIP = .62, SCALE = .85, GY = .055; // GRIP = jarak pusat genggaman ke pangkal bilah

// Rahang: punggung pedang (w=1) dan bilah bawah (w=-1) berputar pada engsel di pangkal; gusi (w=2) melar di antaranya
const JAW = `uniform float uJaw,uBig; varying float vJw; vec3 jawP(vec3 p, float w0, inout vec3 n){ float s=clamp(p.x/2.05,0.,1.1), mid=.005-.43*s+.37*s*s; float w=w0>1.5?clamp((p.y-mid)/(.02+.24*s),-1.,1.):w0; vJw=w; float h=smoothstep(-.06,.16,p.x), k=uJaw*h*w*(w>0.?.50:.42); k*=1.-.22*s; float c=cos(k), q=sin(k); vec2 d=p.xy-vec2(-.02,.03); d=vec2(d.x*c-d.y*q,d.x*q+d.y*c); d*=mix(1.,uBig,h); n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c); return vec3(d+vec2(-.02,.03),p.z*mix(1.,.6+.4*uBig,h)); }`;
export function buildNihil(scene, gltf, noiseTex) {
  const awake = { value: 0 }, jaw = { value: 0 }, big = { value: 1 }, U = { uJaw: jaw, uBig: big, uAwake: awake, uTime: time, uNoise: { value: noiseTex } };
  const bump = (m, k, extra = '', jw = 1) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;\n' + JAW).replace('#include <beginnormal_vertex>', `vec3 objectNormal=normal; vec3 jp=jawP(position,${jw.toFixed(1)},objectNormal);`).replace('#include <begin_vertex>', 'vec3 transformed=jp;\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vJw; uniform float uAwake,uTime,uJaw; uniform sampler2D uNoise; float hb(vec3 p){ return texture2D(uNoise,p.xz*vec2(1.1,1.9)+p.y).g*.6+texture2D(uNoise,p.xz*3.7+p.y*2.).g*.4; }`)
      .replace('#include <normal_fragment_maps>', `{ float h=hb(vO)*${k.toFixed(3)}; vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); vec3 a=cross(dy,normal), b=cross(normal,dx); float det=dot(dx,a); normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*a+dFdy(h)*b)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra}`); }; return m; };
  const shell = () => new THREE.MeshPhysicalMaterial({ color: 0x07070d, roughness: .30, metalness: .25, clearcoat: 1, clearcoatRoughness: .10, envMapIntensity: 1.7 });
  // tepi biru seperti pantulan pada gambar asli, dan nyala tipis di lembah urat saat bangun
  const RIM = 'float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6); totalEmissiveRadiance+=mix(vec3(.05,.04,.20),vec3(.02,.16,.62),smoothstep(0.,.9,vO.x))*fr*(.35+.85*uAwake);';
  const M = {
    n_shell: bump(shell(), .007, RIM), n_low: bump(shell(), .007, RIM, -1),
    n_spike: bump(new THREE.MeshPhysicalMaterial({ color: 0x3a2433, roughness: .30, clearcoat: 1, clearcoatRoughness: .2, envMapIntensity: 1.3 }), .003, 'diffuseColor.rgb=mix(vec3(.10,.045,.05),vec3(.09,.05,.20),smoothstep(.05,.30,vO.y)); totalEmissiveRadiance+=vec3(.10,.03,.30)*uAwake*smoothstep(.10,.36,vO.y);'),
    n_gum: bump(new THREE.MeshPhysicalMaterial({ color: 0x2a1114, roughness: .38, clearcoat: .8, clearcoatRoughness: .3 }), .012, 'if(uJaw>.02 && abs(vJw)<.86 && vO.x>.10+.75*(1.-uJaw*.75)+.16*hb(vO*3.)) discard; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.02,.035),uJaw*(1.-abs(vJw)*.6)); totalEmissiveRadiance+=vec3(.55,.02,.10)*uJaw*pow(1.-abs(vJw),1.5)*(.7+.3*sin(uTime*9.+vO.x*6.));', 2),
    n_tooth: bump(new THREE.MeshPhysicalMaterial({ color: 0x6b4a42, roughness: .26, clearcoat: .9, clearcoatRoughness: .15 }), .003, 'diffuseColor.rgb*=.55+.9*smoothstep(.0,.30,hb(vO*vec3(3.,.6,1.)));'),
    n_tooth2: bump(new THREE.MeshPhysicalMaterial({ color: 0x7a5a50, roughness: .20, clearcoat: 1, clearcoatRoughness: .1 }), .002, 'float run=smoothstep(0.,.25,uAwake*2.4-vO.x); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.34,.62),run); float fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.6); totalEmissiveRadiance += run*mix(vec3(.0,.13,.55),vec3(.06,.80,1.35),fz)*(.80+.20*sin(uTime*3.-vO.x*5.));', -1),
    n_edge: bump(new THREE.MeshStandardMaterial({ color: 0x56648c, roughness: .24, metalness: .95, envMapIntensity: 1.5 }), .002, '', -1),
    n_wrap: new THREE.MeshStandardMaterial({ color: 0x4a0d14, roughness: .55, envMapIntensity: .8 }), n_shell2: new THREE.MeshPhysicalMaterial({ color: 0x140c1e, roughness: .28, metalness: .5, clearcoat: 1 }), n_crystal: new THREE.MeshPhysicalMaterial({ color: 0x3c1266, roughness: .08, clearcoat: 1, emissive: 0x4a12a0, emissiveIntensity: .55, flatShading: true, envMapIntensity: 1.8 }),
    n_flame: new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform float uAwake,uTime; uniform sampler2D uNoise; void main(){ float v=1.-vU.y; float a=texture2D(uNoise,vec2(vU.x*1.5+v*.25,v*.55-uTime*.34)).g, b=texture2D(uNoise,vec2(vU.x*3.6-v*.4,v*1.1-uTime*.62)).g; float n=a*.62+b*.38; float e=smoothstep(0.,.16,vU.x)*smoothstep(1.,.80,vU.x); float h=n*1.35*e*uAwake-v*.72-.16; float k=smoothstep(.0,.05,h); if(k<.02) discard; vec3 c=mix(vec3(.16,.09,.42),vec3(.006,.004,.012),smoothstep(.0,.13,h)); gl_FragColor=vec4(c,k*.92); }` }),
    n_eye: new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vV; void main(){ vO=position-vec3(-.165,.035,sign(position.z)*.068); vO.z*=sign(position.z); vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec3 vO; varying vec3 vN; varying vec3 vV; uniform float uAwake,uTime; void main(){ vec2 p=vO.xy/.058; p.x+=.12*sin(uTime*.7)*uAwake; float r=length(p); float open=.04+.96*uAwake; float lid=step(abs(vO.y/.058), open*sqrt(max(1.-pow(vO.x/.062,2.),0.)));
        float a=atan(p.y,p.x); float fib=.65+.35*sin(a*34.+sin(a*9.)*3.); vec3 c=mix(vec3(1.9,.35,3.6),vec3(.45,.05,1.3),smoothstep(.15,.75,r))*fib; c=mix(c,vec3(.10,.01,.14),smoothstep(.70,.80,r)); float slit=smoothstep(.11,.07,abs(p.x)/max(sqrt(max(1.-p.y*p.y*2.,0.)),.01)); c=mix(c,vec3(0.),slit); c*=.35+.9*uAwake+.1*sin(uTime*3.);
        float s=pow(max(dot(reflect(-normalize(vV),normalize(vN)),normalize(vec3(.3,.7,.5))),0.),60.); c+=s*1.5; gl_FragColor=vec4(mix(vec3(.012,.010,.018),c,lid),1.); }` }),
  };
  M.n_gum.side = THREE.DoubleSide; for (const k in M) if (M[k].isMeshStandardMaterial) M[k].customProgramCacheKey = () => 'nih2' + k;
  const g = new THREE.Group(), sw = gltf.scene; sw.traverse((m) => { if (m.isMesh) { m.material = M[m.material.name] || m.material; m.castShadow = m.receiveShadow = m.material !== M.n_flame; if (m.material === M.n_flame) m.renderOrder = 3; } }); g.add(sw);
  NIHIL_POS.y = height(NIHIL_POS.x, NIHIL_POS.z); g.position.copy(NIHIL_POS); // ujung bilah masuk tanah
  sw.scale.setScalar(SCALE); { const r = -Math.PI / 2 - .025, x = -GRIP * SCALE, y = GY * SCALE; sw.rotation.set(0, 0, r); sw.position.set(-(x * Math.cos(r) - y * Math.sin(r)), 1.22 - (x * Math.sin(r) + y * Math.cos(r)), 0); } // pusat genggaman tepat di atas titik nol, setinggi 1,22 m
  g.rotation.y = -.75; scene.add(g); const rest = { p: sw.position.clone(), q: sw.quaternion.clone() }, col = colliders.length; colliders.push({ x: NIHIL_POS.x, z: NIHIL_POS.z, r: .45 });
  const light = new THREE.PointLight(0x8a4dff, 0, 11, 1.8); light.position.set(0, 1.5, .8); g.add(light);
  // Jumlah lampu harus tetap: kalau berubah di tengah permainan, semua shader disusun ulang dan layar membeku. Lampu asli disembunyikan, kembarannya di adegan selalu terhitung.
  const kembar = new THREE.PointLight(0x8a4dff, 0, 11, 1.8); light.layers.disableAll(); scene.add(kembar);
  const st = { on: false, t: 0, done: false, held: false };
  return {
    st, group: g, ikut() { let v = true; for (let o = light; o; o = o.parent) v = v && o.visible; kembar.intensity = v ? light.intensity : 0; light.getWorldPosition(kembar.position); }, near: (p) => Math.hypot(p.x - NIHIL_POS.x, p.z - NIHIL_POS.z),
    wake() { if (st.on) return false; st.on = true; st.t = 0; return true; },
    hold(bone, rev = false) { st.held = true; bone.add(sw); sw.rotation.order = 'YXZ'; const o = GY * SCALE; if (rev) { sw.position.set(0, -GRIP * SCALE, o); sw.rotation.set(0, Math.PI / 2, -Math.PI / 2); } else { sw.position.set(0, GRIP * SCALE, o); sw.rotation.set(0, -Math.PI / 2, Math.PI / 2); } // rev: bilah masih ke bawah saat dicabut; mata tajam searah buku jari
      const c = colliders[col]; if (c) c.r = 0; bone.add(light); light.position.set(0, 1.1, .3); light.distance = 6; },
    skip() { st.on = true; st.t = TALK_END + 1; st.done = true; },
    glow(dt, on) { const t = on ? 1 : .55; awake.value += (t - awake.value) * (1 - Math.exp(-dt * 3)); light.intensity = 2.2 * awake.value; },
    jaw(o, b) { jaw.value = o; big.value = b; }, sword: sw,
    set(k) { awake.value = k; light.intensity = 1.2 + 3.2 * k; rift.value = 1 + k * 1.5; },
    update(dt) { // teks dialog saat ini, atau null
      if (!st.on) { awake.value = 0; light.intensity = 1.6 + Math.sin(time.value * 1.6) * .9; return null; }
      st.t += dt * intip(); const k = Math.min(1, st.t / 1.6), e = k * k * (3 - 2 * k); this.set(e * (.94 + .06 * Math.sin(time.value * 9)));
      if (st.t > TALK_END) st.done = true; const l = TALK.find(([a], i) => st.t > a && st.t < (TALK[i + 1]?.[0] ?? a + 4.4) - .25); { const i = TALK.indexOf(l); pelan(l, l?.[0], (TALK[i + 1]?.[0] ?? TALK_END) - .25, l?.[1]); } return l ? l[1] : '';
    },
  };
}

// Mobil Zero, pohon, batu, menara perak, benang langit, debu cahaya.
import * as THREE from 'three';
import { daftarAlam } from './alam.js';
import { SUN, SUN_XZ, time, kasar } from './atmosphere.js';
import { dressCayman, flicker } from './cayman.js';
import { height, slope, noise, fbm, skidMask, CAR_YAW, atHome } from './terrain.js';

export const colliders = []; // {x, z, r}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

function instanced(scene, geo, mat, list, opt = {}) {
  if (!list.length) return null;
  if (mat.roughness >= .7 && !mat.metalnessMap) kasar(mat); const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = opt.cast !== false; m.receiveShadow = true; if (opt.depth) m.customDepthMaterial = opt.depth;
  m.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m); return daftarAlam(m, scene);
}
const place = (x, y, z, ry, s, rx = 0, rz = 0) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s));
const nodes = (g) => { const o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse((m) => { if (m.isMesh) { o[m.name] = m; m.geometry.applyMatrix4(m.matrixWorld); } }); return o; };

export function buildCar(scene, gltf) { // bangkai coupe putih; peredup kotoran di cayman.js
  const { car, U, door } = dressCayman(gltf, .62);
  car.position.set(0, height(0, 0) - .10, 0); car.rotation.set(.045, CAR_YAW, -.05, 'YXZ'); car.name = 'bangkai'; scene.add(car);
  const c = Math.cos(CAR_YAW), s = Math.sin(CAR_YAW);
  for (const t of [-1.5, -.5, .5, 1.5]) colliders.push({ x: c * t, z: -s * t, r: 1.02 });
  const lamp = new THREE.PointLight(new THREE.Color(1, .80, .56), 0, 9, 2); lamp.position.set(2.75, .62, 0); car.add(lamp);
  const tick = (t) => { const on = flicker(t); U.uHead.value = on; U.uTail.value = .25 + .5 * on; lamp.intensity = 7 * on; };
  tick.door = (a) => { U.uDoor.value = a; door.visible = a > .002; }; tick.at = (x, z) => { car.updateMatrixWorld(true); return car.localToWorld(new THREE.Vector3(x, 0, z)); }; tick.out = CAR_YAW; return tick; // out = arah hadap orang yang keluar dari pintu kanan
}

function windSway(mat, amp, leaf) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.);
      #endif
      float ph = ip.x*.21+ip.z*.17; float hk = max(position.y,0.)*max(position.y,0.)*.004;
      transformed.xz += vec2(-.8,.45)*(sin(uTime*.9+ph)*.5+.5)*hk*${amp.toFixed(2)};
      ${leaf ? 'transformed += vec3(sin(uTime*2.7+position.y*3.+ph), sin(uTime*3.3+position.x*4.), sin(uTime*2.3+position.z*3.))*.028;' : ''}`);
    if (leaf && s.fragmentShader.includes('#include <lights_fragment_end>')) {
      // cahaya tembus daun; hilangkan pembalikan normal sisi belakang
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 L = normalize((viewMatrix*vec4(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)},0.)).xyz); float b = pow(max(dot(-normalize(vViewPosition), L)*1. , 0.), 3.);
          reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.2,.72,.60)*vec3(1.,.62,.34)*(b*1.7 + .16); }`);
    }
  };
}

export function buildNature(scene, g, tex, q) {
  // --- pohon ---
  const T = nodes(g.trees), bark = new THREE.MeshStandardMaterial({ map: tex.barkD, normalMap: tex.barkN, roughness: .95, color: 0xb9a8a4 });
  const leaf = new THREE.MeshStandardMaterial({ map: tex.leaf, alphaTest: .42, side: THREE.DoubleSide, roughness: .75, alphaToCoverage: q.msaa > 0, envMapIntensity: .8 });
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.leaf, alphaTest: .42 });
  windSway(bark, 1, false); windSway(leaf, 1, true); windSway(dep, 1, true);
  const lists = [[], [], []]; const tree = (x, z, k, s) => { const m = place(x, height(x, z), z, rnd() * .7 - .35, s); if (atHome(x, z)) return; lists[k].push(m); colliders.push({ x, z, r: .55 * s }); };
  tree(-7.5, 9.5, 2, 1.12); tree(24, -13, 0, 1.15); tree(31, -17, 1, 1.05); tree(17, 38, 1, 1.2);
  for (let i = 0, n = 0; i < 4000 && n < q.trees; i++) {
    const x = (rnd() - .5) * 560, z = (rnd() - .5) * 560, r = Math.hypot(x, z), al = (x * SUN_XZ.x + z * SUN_XZ.y) / r;
    if (r < 36 || (al > .93 && r < 260) || slope(x, z) > .55 || skidMask(x, z) > 0) continue;
    if (fbm(x * .018 + 9, z * .018 + 4) < .50) continue;
    tree(x, z, i % 3, .8 + rnd() * .65); n++;
  }
  lists.forEach((l, k) => { instanced(scene, T[`tree${k}_bark`].geometry, bark, l); instanced(scene, T[`tree${k}_leaf`].geometry, leaf, l, { depth: dep }); });

  // --- batu ---
  const tint = (m, c, r) => { const o = m.material.clone(); o.color.set(c); if (r) o.roughness = r; o.envMapIntensity = .8; return o; };
  const R = nodes(g.rocks), rk = Object.values(R), rockMat = tint(rk[0], 0xb7a9a6), L = rk.map(() => []);
  const rock = (x, z, s, sink = .2) => { const k = Math.floor(rnd() * rk.length); const m = place(x, height(x, z) - sink * s, z, rnd() * 6.3, s, rnd() * .3, rnd() * .3); if (atHome(x, z)) return; L[k].push(m); if (s > .45) colliders.push({ x, z, r: s * 1.15 }); };
  [[4.6, 3.9, .55], [5.9, 3.1, .3], [-3.3, -4.6, .42], [11, -6.5, 1.25], [12.8, -5.2, .6], [-12, -3, .9]].forEach((a) => rock(...a));
  for (let i = 0; i < q.rocks; i++) { const x = (rnd() - .5) * 420, z = (rnd() - .5) * 420; if (Math.hypot(x, z) < 15 || skidMask(x, z) > 0) continue; rock(x, z, .25 + Math.pow(rnd(), 4) * 2.4); }
  L.forEach((l, i) => instanced(scene, rk[i].geometry, rockMat, l));
  const B = Object.values(nodes(g.boulder))[0], bl = [], F = Object.values(nodes(g.face))[0], fl = [];
  const big = (l, x, z, s, ry, sink, cr) => { if (atHome(x, z)) return; l.push(place(x, height(x, z) - sink, z, ry, s)); if (cr) colliders.push({ x, z, r: cr }); };
  big(bl, 27, -19, 4.6, 1.2, .5, 3.6); big(bl, -22, -14, 3.2, 3.9, .3, 2.6); big(bl, 58, 26, 6.5, .4, 1, 5); big(bl, -34, 30, 5, 2.2, .8, 4);
  for (let i = 0, n = 0; i < 3000 && n < 12; i++) { const x = (rnd() - .5) * 460, z = (rnd() - .5) * 460; if (Math.hypot(x, z) < 70 || slope(x, z) < .32) continue; big(fl, x, z, 3.5 + rnd() * 4, Math.atan2(-(height(x + 2, z) - height(x - 2, z)), -(height(x, z + 2) - height(x, z - 2))), 2.5, 0); n++; }
  instanced(scene, B.geometry, tint(B, 0xa89c9c), bl); const fm = tint(F, 0xb0a4a2); fm.side = THREE.DoubleSide; instanced(scene, F.geometry, fm, fl);
  const K = Object.values(nodes(g.trunk))[0]; instanced(scene, K.geometry, tint(K, 0xb0a49c), [place(-4.6, height(-4.6, 3.4) + .1, 3.4, 2.1, 1.15), place(19, height(19, 9), 9, .4, 1.7)]);
  colliders.push({ x: -4.6, z: 3.4, r: .7 });
}

export function buildLandmarks(scene) {
  const sa = Math.atan2(SUN_XZ.y, SUN_XZ.x);
  // Menara Perak (Bab 5): ramping, terbelah, cincin patah
  const a = sa + .36, R = 1250, tw = new THREE.Group(); tw.position.set(Math.cos(a) * R, -30, Math.sin(a) * R);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8f93a6, metalness: .85, roughness: .38 });
  const spire = (r, h, x, z) => { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(r * (1 - t) ** .75 * (1 + .16 * Math.sin(t * 34)) + (t < .06 ? r * .9 * (1 - t / .06) : 0), t * h)); } const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 9), mat); m.position.set(x, 0, z); tw.add(m); };
  spire(25, 430, 0, 0); spire(13, 285, 34, 9); spire(10, 215, -29, 16); spire(8, 150, 12, -38);
  [[62, 265, 4.6], [44, 330, 3.7]].forEach(([r, y, arc], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 2.1, 6, 60, arc), mat); m.position.y = y; m.rotation.set(Math.PI / 2 + .16, i * .12, i * 2 + .6); tw.add(m); });
  scene.add(tw);

  // Benang para dewa: garis tipis dari langit ke dunia
  const n = 26, pos = [], uv = [], ctr = [], ix = [];
  for (let i = 0; i < n; i++) {
    const an = sa - 1.75 + rnd() * 3.1, r = 260 + rnd() * 900, x = Math.cos(an) * r, z = Math.sin(an) * r, lean = (rnd() - .5) * 60;
    for (const [s, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(x + lean * t, -20 + t * 1100, z); uv.push(s, t); ctr.push(rnd() * 0 + i, r); }
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(ctr, 2)); g.setIndex(ix);
  const th = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { time },
    vertexShader: `attribute vec2 aI; varying vec2 vU; varying float vI; varying float vK; void main(){ vU=uv; vI=aI.x; vec4 m=viewMatrix*vec4(position,1.); vec3 s=normalize(cross(m.xyz, mat3(viewMatrix)*vec3(0.,1.,0.))); m.xyz+=s*uv.x*max(-m.z,1.)*.00085; vK=exp(-aI.y*.0011); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 vU; varying float vI; varying float vK; uniform float time; void main(){ float l=1.-abs(vU.x); float pulse=pow(fract(vU.y*1.5 - time*.035 + vI*.37),24.); float f=smoothstep(0.,.10,vU.y)*smoothstep(1.,.35,vU.y); gl_FragColor=vec4(vec3(1.,.80,.55)*l*f*vK*(.55+2.6*pulse),0.); }`,
  })); th.frustumCulled = false; th.renderOrder = 110; scene.add(th);
}

export function buildDust(scene, count) { // serbuk bunga menangkap cahaya matahari
  const p = new Float32Array(count * 3), B = 26; for (let i = 0; i < count * 3; i++) p[i] = rnd() * B;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { time, uH: { value: 800 } },
    vertexShader: `uniform float time,uH; varying float vA; varying float vV; void main(){ vec3 q=position; q.xz+=vec2(-.78,.42)*time*(.5+fract(q.y*7.)*.5); q.y+=sin(time*.6+position.x*3.)*.35;
      vec3 c=cameraPosition-${(B / 2).toFixed(1)}; q=mod(q-c,${B.toFixed(1)})+c; vec4 mv=viewMatrix*vec4(q,1.); float d=-mv.z;
      vV=step(.86,fract(position.x*13.7)); vA=smoothstep(.8,3.,d)*smoothstep(13.,7.,d)*(.5+.5*sin(time*1.3+position.z*9.));
      gl_PointSize=min(uH*(.010+.008*vV)/max(d,.1),7.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; varying float vV; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,r)*vA; gl_FragColor=vec4(mix(vec3(1.3,.75,.36),vec3(.8,.35,1.8),vV)*a,0.); }`,
  })); m.frustumCulled = false; m.renderOrder = 120; scene.add(m); return m.material.uniforms.uH;
}

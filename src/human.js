// Bahan dan perilaku bersama semua tokoh manusia: kulit, rambut kartu, wajah (kedip, ekspresi, bicara), rantai rambut/ekor.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { arah, letak } from './motion.js';

export const skin = (m, amt) => { m.onBeforeCompile = (s) => { // cahaya merembes merah di tepi bayangan
  s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float isSkin=${amt}; float w=dot(normal,directLight.direction); vec3 sss=vec3(.50,.19,.12)*smoothstep(-.35,.10,w)*smoothstep(.50,.0,w)*isSkin; reflectedLight.directDiffuse+=diffuseColor.rgb*sss*directLight.color*.09; }`); }; m.customProgramCacheKey = () => 'skin' + amt; return m; };

// Rambut: tekstur 4 kolom, ujung menipis, kilap memanjang searah helai. dark/tip = warna akar/ujung.
export function hairMat(tex, { root = 0x08070b, tip = 0x16141c, shine = .16, rough = .5, sway = 1, glow = null, solid = false, bulu = false } = {}, U = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: rough, specularIntensity: .6, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: .8, alphaTest: .01 }); m.shadowSide = THREE.DoubleSide;
  const V = { uRoot: { value: new THREE.Color(root) }, uTip: { value: new THREE.Color(tip) }, uGlow: { value: glow ? new THREE.Vector3(...glow) : new THREE.Vector3() }, uTime: time, uSway: U.uSway || { value: new THREE.Vector3() } }; m.userData.U = V;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, V, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSway; uniform float uTime; varying vec2 vH; varying vec3 vT; attribute vec2 uv1;').replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
 vec3 tg=vec3(uv1.x*2.-1.,0.,uv1.y*2.-1.); tg.y=-sqrt(max(0.,1.-dot(tg.xz,tg.xz)));
#ifdef USE_SKINNING
 tg=(bindMatrixInverse*skinMatrix*vec4(bindMatrix*vec4(tg,0.))).xyz;
#endif
 vT=normalMatrix*tg;`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vH=uv; float sw=color.g*color.g; transformed+=(clamp(uSway,-.9,.9)*.032+vec3(sin(uTime*2.1+color.r*9.),0.,cos(uTime*1.7+color.r*7.))*.0026*${sway.toFixed(2)})*sw;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; varying vec3 vT; uniform vec3 uRoot,uTip,uGlow;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <map_fragment>', `vec4 hx=texture2D(map,vMapUv); float lod=max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*1024.)); float ha=hx.a*(1.+lod*.30)*smoothstep(-.02,.11,vH.y+(hx.r-.6)*.12); ${solid ? '' : 'if(ha<.40) discard;'} ${bulu ? '{ float ux=vH.x*30.+floor' : 'if(vH.x<.235){ float ux=vH.x*78.+floor'}(vColor.r*97.)*.37, wx=fwidth(ux), sf=abs(fract(ux)-.5)*2., sl=${bulu ? '.58+.44' : '.72+.32'}*fract(sin(floor(ux)*12.99+floor(vColor.r*97.)*3.7)*43758.5); if(wx<.9&&sf*(1.-wx)>(sl-vH.y)/${bulu ? '.42' : '.16'}) discard; } float st=hx.r;`)
      .replace('#include <color_fragment>', 'float hv=vH.y; diffuseColor.rgb=mix(uRoot,uTip,smoothstep(.1,1.,hv))*(.45+1.1*st)*(.40+.60*smoothstep(0.,.35,hv))*(.85+.3*vColor.r);')
      .replace('#include <alphatest_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness+.14,roughness-.10,st);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=uGlow*smoothstep(.35,1.,hv)*(.4+st);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n { vec3 hw=diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.001); float kp=.18+.82*smoothstep(.05,.45,hv); material.specularColor*=mix(hw,vec3(1.),.35)*kp; material.specularF90*=kp*.7; }') // pangkal helai teduh dan pantulannya sewarna rambut, tidak abu-abu
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 T=normalize(vT);
          vec3 Vv=normalize(vViewPosition), Hv=normalize(Vv+directLight.direction); float th=dot(T,Hv)+(st-.5)*.34; float a=pow(sqrt(max(1.-th*th,0.)),60.), a2=pow(sqrt(max(1.-(th+.12)*(th+.12),0.)),18.); float nl=smoothstep(-.35,.5,dot(normal,directLight.direction));
          reflectedLight.directSpecular+=directLight.color*(vec3(.30,.31,.38)*mix(diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.001),vec3(1.),.45)*a+diffuseColor.rgb*2.2*a2)*nl*smoothstep(.0,.40,hv)*${shine.toFixed(3)}; }`); };
  m.customProgramCacheKey = () => 'hair6' + shine + sway + solid + bulu; return m;
}
export const hairDepth = (tex) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .4, side: THREE.DoubleSide }); return m; };

// Wajah: sasaran ekspresi dihaluskan, kedip acak, bicara mengikuti waktu.
export class Face {
  constructor(mesh, U) { this.m = mesh; this.U = U; this.d = mesh?.morphTargetDictionary || {}; this.v = {}; this.goal = {}; for (const k in this.d) this.v[k] = 0; this.nb = 1 + Math.random() * 3; this.bt = 9; this.talk = 0; this.ph = Math.random() * 9; }
  set(g) { this.goal = g; }
  update(dt) {
    if (!this.m) return; this.nb -= dt; this.bt += dt; if (this.nb < 0) { this.nb = 1.8 + Math.random() * 3.8; this.bt = 0; if (Math.random() < .16) this.nb = .28; } this.ph += dt;
    const t = this.bt, bl = t < .07 ? t / .07 : t < .11 ? 1 : t < .24 ? 1 - (t - .11) / .13 : 0, p = this.ph, sp = this.talk > 0 ? 1 : 0; this.talk -= dt; const syl = sp * Math.max(0, Math.sin(p * 13) * .55 + Math.sin(p * 21.3 + 1) * .45), o = sp * Math.max(0, Math.sin(p * 7.7 + 2)) * .6;
    for (const k in this.d) { const g = (this.goal[k] || 0) + (k === 'aa' ? syl * .75 : k === 'oo' ? o : 0) + .035 * Math.sin(p * 1.3 + this.d[k]) * (k === 'angry' || k === 'smirk' ? 1 : 0); this.v[k] += (g - this.v[k]) * (1 - Math.exp(-dt * (k === 'aa' || k === 'oo' ? 22 : 9))); this.m.morphTargetInfluences[this.d[k]] = Math.max(0, k === 'blink' ? Math.max(bl, this.v[k]) : this.v[k]); }
    if (this.U?.uBlink) this.U.uBlink.value = Math.max(bl, this.v.blink || 0);
  }
}

// Rantai tulang bergoyang (rambut panjang, ekor). Pose dasar tetap dipakai; pegas menambah lengkung.
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3();
export class Chain {
  constructor(bones, { stiff = 60, damp = 6, grav = 3, len = .12, wind = .6, ball = null, punggung = null, lentur = 0 } = {}) { this.b = bones; this.o = { stiff, damp, grav, len, wind, ball, punggung, lentur }; this.rest = bones.map((b) => b.quaternion.clone()); this.x = bones.map(() => new THREE.Vector3()); this.px = bones.map(() => new THREE.Vector3()); this.ax = bones.map((b, i) => (bones[i + 1] ? bones[i + 1].position.clone() : b.userData.tip || new THREE.Vector3(0, len, 0))); this.on = false; }
  update(dt) { // panggil setelah pose tubuh ditulis dan matriks dunia mutakhir
    if (dt <= 0) return; dt = Math.min(dt, .034); const { stiff, damp, grav, wind, ball } = this.o, T = time.value; if (ball) ball.bone.getWorldPosition(_w).add(ball.off); this.b[0].parent.updateWorldMatrix(true, false);
    for (let i = 0; i < this.b.length; i++) { const b = this.b[i], E = b.matrixWorld.elements; b.quaternion.copy(this.rest[i]); b.updateWorldMatrix(false, false); const L = this.ax[i].length() * Math.hypot(E[0], E[1], E[2]), want = _a.copy(this.ax[i]).applyMatrix4(b.matrixWorld), o = letak(b, _p), x = this.x[i], pv = this.px[i];
      if (!this.on) { x.copy(want); pv.copy(want); } _b.copy(x).sub(pv).multiplyScalar(Math.exp(-damp * dt)); pv.copy(x); x.add(_b); const k = 1 - Math.exp(-stiff * dt * dt * 6); if (this.o.punggung && i) { _c.copy(want); const h = Math.min(.72, .30 + i * .12); _c.x += (o.x - want.x) * h; _c.z += (o.z - want.z) * h; _c.y += (o.y - L - want.y) * h; x.lerp(_c, k); } else x.lerp(want, k); /* rambut panjang selalu ingin menggantung ke bawah walau kepala menunduk */ x.y -= grav * dt * dt; x.x += Math.sin(T * 1.9 + o.x + i * .7) * wind * dt * dt; x.z += Math.cos(T * 1.5 + o.z + i * .9) * wind * dt * dt;
      const G = this.o.gaya; if (G) { const m = dt * dt * (.35 + .28 * i), g = this.o.getar, f = this.sudut || 0; x.x += (G.x + Math.sin(T * 8.5 + f * 1.1 - i * 1.1) * g) * m; x.y += (G.y + Math.sin(T * 10 + f * 1.3 - i * 1.2) * g) * m; x.z += (G.z + Math.cos(T * 7.6 + f * 1.1 - i * 1.0) * g) * m; if (x.y < this.o.lantai) x.y = this.o.lantai; }
      const P = this.o.punggung; if (P) { if (!i) { P.a.getWorldPosition(P.pa); P.b.getWorldPosition(P.pb); P.h = P.d.copy(P.pa).sub(P.pb).length(); P.d.normalize(); P.v.copy(P.arah).applyQuaternion(P.a.getWorldQuaternion(_q)).normalize(); } const u = _b.copy(x).sub(P.pb).dot(P.d); const f = 1 - THREE.MathUtils.smoothstep(u, P.h + .04, P.h + .24); if (u > -P.r && f > 0) { _b.addScaledVector(P.d, -u); const s = _b.dot(P.v); if (s < P.r) x.addScaledVector(P.v, (P.r - s) * f); } } // rambut jatuh di luar punggung/bahu, tidak menembus badan
      const J = this.o.jubah; if (J) { if (!i) { J.a.getWorldPosition(J.pa); J.b.getWorldPosition(J.pb); J.h = J.d.copy(J.pa).sub(J.pb).length(); J.d.normalize(); J.v.copy(J.arah).applyQuaternion(J.a.getWorldQuaternion(_q)).normalize(); } const u = _b.copy(x).sub(J.pb).dot(J.d), f = (1 - THREE.MathUtils.smoothstep(u, J.h + .04, J.h + .24)) * THREE.MathUtils.smoothstep(u, -.5 * J.h, -.1 * J.h); if (f > 0) { const s = _b.addScaledVector(J.d, -u).dot(J.v), r = J.r[i]; if (s < r) x.addScaledVector(J.v, (r - s) * f); } } // jubah tidak pernah lebih dekat ke punggung daripada saat dijahit
      if (ball) { const d = x.distanceTo(_w); if (d < ball.r) x.sub(_w).multiplyScalar(ball.r / Math.max(d, 1e-4)).add(_w); } x.sub(o).setLength(L).add(o); if (x.distanceToSquared(want) > L * L * 3.2) x.lerp(want, .3);
      _a.copy(want).sub(o).normalize(); _b.copy(x).sub(o).normalize(); if (this.o.lentur) { const g = _a.angleTo(_b), m = this.o.lentur * (.7 + .3 * i); if (g > m) { _b.lerpVectors(_a, _b, m / g).normalize(); _c.copy(x); x.copy(_b).multiplyScalar(L).add(o); pv.add(_c.subVectors(x, _c).multiplyScalar(.8)); } } /* sayap: melentur, tidak patah */ _q.setFromUnitVectors(_a, _b); arah(b, _q2); _q.multiply(_q2); arah(b.parent, _q2).invert(); b.quaternion.copy(_q2.multiply(_q)); b.updateWorldMatrix(false, i === this.b.length - 1); }
    this.on = true;
  }
}

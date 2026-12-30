// Penunjuk arah dan temuan: dipakai semua bagian yang meminta Zero berjalan ke suatu tempat. Satu tujuan dalam satu waktu.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { height } from './terrain.js';

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ADD = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export class Petualang {
  constructor(scene, player, { tinggi = height } = {}) { // tinggi(x, z) = permukaan tempat berpijak
    this.p = player; this.h = tinggi; this.t = null; this.L = []; this.el = document.querySelector('#tuju'); this.k = { value: 0 }; this.scene = scene;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({ ...ADD, uniforms: { k: this.k, time, c: { value: new THREE.Vector3(.62, .30, 1.5) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; vec4 o=modelMatrix*vec4(0.,0.,0.,1.); vec3 d=normalize(vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z)); vec3 s=vec3(d.z,0.,-d.x); gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+s*position.x*2.4+vec3(0.,position.y*46.,0.),1.); }', fragmentShader: 'varying vec2 v; uniform float k,time; uniform vec3 c; void main(){ float x=abs(v.x-.5)*2.; float a=exp(-x*x*22.)*.55+exp(-x*x*5.)*.18; a*=pow(1.-v.y,1.6)*smoothstep(0.,.02,v.y)*(.86+.14*sin(time*1.7-v.y*22.)); gl_FragColor=vec4(c*a*k,0.); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 113; this.m.visible = false; scene.add(this.m);
    this.gm = new THREE.ShaderMaterial({ ...ADD, uniforms: { time }, vertexShader: 'varying vec2 v; void main(){ v=uv; vec4 o=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); o.xy+=position.xy*.62; gl_Position=projectionMatrix*o; }', fragmentShader: 'varying vec2 v; uniform float time; void main(){ vec2 p=(v-.5)*2.; float r=length(p), s=exp(-abs(p.x)*16.)*exp(-abs(p.y)*3.2)+exp(-abs(p.y)*16.)*exp(-abs(p.x)*3.2); gl_FragColor=vec4(vec3(1.5,1.15,.65)*(s*.8+exp(-r*r*14.)*.35)*(.55+.45*sin(time*2.6))*smoothstep(1.,.5,r),0.); }' });
  }
  ke(x, z, nama, r = 4) { this.t = { x, z, nama, r }; this.m.position.set(x, this.h(x, z), z); }
  berhenti() { this.t = null; }
  get jarak() { return this.t ? Math.hypot(this.t.x - this.p.pos.x, this.t.z - this.p.pos.z) : 1e9; }
  temuan(L) { for (const q of L) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.gm); m.position.set(q.x, this.h(q.x, q.z) + (q.y ?? .55), q.z); m.renderOrder = 113; this.scene.add(m); this.L.push({ ...q, m, sudah: false }); } } // { x, z, y, nama, baca: [kalimat], saat() }
  get dekat() { return this.L.find((q) => !q.sudah && Math.hypot(q.x - this.p.pos.x, q.z - this.p.pos.z) < 2.3); }
  periksa() { const q = this.dekat; if (!q) return null; q.sudah = true; q.m.visible = false; q.saat?.(); return q; }
  update(dt, cam, tampil = true) {
    const T = tampil && this.t, d = this.jarak, g = T ? sm(this.t.r, this.t.r + 9, d) * .8 : 0; this.k.value += (g - this.k.value) * (1 - Math.exp(-dt * 2.4)); this.m.visible = this.k.value > .01; if (!this.el) return;
    if (!!T !== this.on) { this.on = !!T; this.el.classList.toggle('on', this.on); } if (!T) return; const a = Math.atan2(this.t.x - this.p.pos.x, this.t.z - this.p.pos.z) - this.p.yaw - Math.PI, s = Math.round(d) + ' m';
    this.el.firstElementChild.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; if (this.teks !== s + this.t.nama) { this.teks = s + this.t.nama; this.el.children[1].textContent = this.t.nama; this.el.children[2].textContent = s; }
  }
}
export function kartu(judul, isi, lama = 4.2) { const c = document.querySelector('#card'); c.querySelector('b').textContent = judul; c.querySelector('i').textContent = isi; c.classList.add('on'); clearTimeout(kartu.t); kartu.t = setTimeout(() => c.classList.remove('on'), lama * 1000); } // kartu kekuatan baru

// potongan padang.glb (puing, kolam, sarang, kubur) ditaruh di mana saja; dasarnya mengikuti lekuk tanah
const WARNA = { kayu: [.20, .165, .14], batu: [.62, .60, .58], dinding: [.62, .56, .50], besi: [.20, .19, .19], kain: [.20, .055, .05] };
export function hiasan(scene, gltf, L, batu, tinggi = height) { // L: [nama, x, z, putar]
  gltf.scene.updateMatrixWorld(true); const src = []; gltf.scene.traverse((m) => m.isMesh && src.push(m)); const sudah = new Set(), v = new THREE.Vector3(), hasil = [];
  for (const [nama, x, z, r = 0] of L) for (const o of src) { if (o.name.split('_')[0] !== nama) continue; const m = new THREE.Mesh(o.geometry.clone(), o.material), t = m.material, n = t.name; m.name = o.name; m.castShadow = n !== 'daun' && n !== 'bunga'; m.receiveShadow = true; m.position.set(x, tinggi(x, z), z); m.rotation.set(0, r, 0); scene.add(m); m.updateMatrixWorld(true); hasil.push(m);
    { const p = m.geometry.attributes.position, y0 = m.position.y; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); p.setY(i, p.getY(i) + tinggi(v.x, v.z) - y0); } p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
    if (sudah.has(t)) continue; sudah.add(t); t.vertexColors = true; t.envMapIntensity = .85; if (WARNA[n]) t.color.setRGB(...WARNA[n]); if (['kain', 'bunga', 'dinding', 'kayu', 'daun'].includes(n)) t.side = THREE.DoubleSide; if (n === 'besi') { t.metalness = .85; t.roughness = .5; } if (n === 'karang') { t.map = batu[0]; t.normalMap = batu[1]; t.color.setRGB(.78, .72, .70); t.roughness = .92; } if (n === 'tulang') t.roughness = .7; if (n === 'bunga') t.emissive = new THREE.Color(.22, .18, .30); }
  for (const [nama, x, z] of L) if (nama === 'kolam') { const air = new THREE.Mesh(new THREE.CircleGeometry(4.7, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x0b1a16, roughness: .07, envMapIntensity: 1.5, transparent: true, opacity: .93 })); air.position.set(x, tinggi(x, z) + .10, z); air.receiveShadow = true; scene.add(air); hasil.push(air);
    air.material.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform float uT;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+.035*vec3(sin(vP.x*5.+uT*1.3)+sin(vP.y*7.-uT),0.,cos(vP.y*6.+uT*1.1)+cos(vP.x*4.-uT*.8)));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.01,.10,.16)*smoothstep(4.6,1.,length(vP))*(.7+.3*sin(uT*.9));'); }; }
  return hasil;
}
const hf = THREE.DataUtils.toHalfFloat, back = THREE.DataUtils.fromHalfFloat;
export function pangkas(T, Q, lagi) { // rumput: Q = [pusat, jari penuh, jari habis, sisa]; lagi(X, Z, g) untuk bentuk khusus
  const d = T.image.data, N = T.image.width, cell = 640 / (N - 1); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = i * cell - 320, Z = j * cell - 320, k = (j * N + i) * 4 + 3, g0 = back(d[k]); let g = g0; for (const [o, a, b, v] of Q) { const r = Math.hypot(X - o.x, Z - o.z); if (r < b) g = Math.min(g, v + (1 - v) * sm(a, b, r + Math.sin(X * 1.7) * Math.cos(Z * 1.3) * .8)); } if (lagi) g = lagi(X, Z, g); if (g < g0) d[k] = hf(g); } T.needsUpdate = true;
}

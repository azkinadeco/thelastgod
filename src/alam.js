// Pohon dan batu (InstancedMesh): tiap bingkai hanya yang masuk pandangan kamera yang digambar.
// Bayangannya memakai kembaran sendiri yang berisi benda di sekitar kamera saja, karena yang di belakang kamera pun bisa membayangi ke depan.
import * as THREE from 'three';
export const alam = { on: true, L: [] };
const F = new THREE.Frustum(), M = new THREE.Matrix4(), s = new THREE.Sphere(), p = new THREE.Vector3(), d = new THREE.Vector3();

export function daftarAlam(m, scene) {
  const n = m.count, A = m.instanceMatrix.array.slice(), B = new Float32Array(n * 4); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  for (let i = 0; i < n; i++) { s.copy(m.geometry.boundingSphere).applyMatrix4(M.fromArray(A, i * 16)); B.set([s.center.x, s.center.y, s.center.z, s.radius * 1.08], i * 4); } // sedikit longgar untuk goyangan angin
  const o = { m, A, B, n, a: Array.from({ length: n }, (_, i) => i), b: null, t: null }; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
  if (m.castShadow) { const t = o.t = new THREE.InstancedMesh(m.geometry, m.material, n); t.instanceMatrix.array.set(A); t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.castShadow = true; t.frustumCulled = false; t.matrixAutoUpdate = false; t.visible = false; t.customDepthMaterial = m.customDepthMaterial; t.name = 'bayang_alam'; m.castShadow = false; scene.add(t); o.b = o.a.slice(); }
  alam.L.push(o); return m;
}
function isi(m, A, lama, baru) { // unggah hanya kalau daftarnya berubah
  if (lama.length === baru.length && lama.every((x, i) => x === baru[i])) return lama;
  const C = m.instanceMatrix.array; for (let i = 0; i < baru.length; i++) { const j = baru[i] * 16; for (let k = 0; k < 16; k++) C[i * 16 + k] = A[j + k]; }
  m.count = baru.length; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, baru.length * 16); m.instanceMatrix.needsUpdate = true; return baru;
}
export function saringAlam(camera, sun) {
  F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); d.copy(sun.position).sub(sun.target.position).normalize(); const R = sun.shadow.camera.right * 1.42;
  for (const o of alam.L) {
    const V = [], W = [], B = o.B; for (let i = 0; i < o.n; i++) { const j = i * 4; s.center.set(B[j], B[j + 1], B[j + 2]); s.radius = B[j + 3]; if (!alam.on || F.intersectsSphere(s)) V.push(i); if (o.t) { p.copy(s.center).sub(sun.target.position); const k = p.dot(d); if (!alam.on || Math.sqrt(Math.max(0, p.lengthSq() - k * k)) < R + s.radius) W.push(i); } }
    o.a = isi(o.m, o.A, o.a, V); if (o.t) o.b = isi(o.t, o.A, o.b, W);
  }
}
export function pasangBayangAlam(renderer, sun) { // kembaran bayangan hanya ada selama peta bayangan matahari digambar
  const M_ = renderer.shadowMap, asli = M_.render;
  M_.render = function (L, scene, cam) { if (!L.includes(sun)) return asli.call(M_, L, scene, cam); for (const o of alam.L) if (o.t) o.t.visible = o.m.visible && o.t.count > 0; try { asli.call(M_, L, scene, cam); } finally { for (const o of alam.L) if (o.t) o.t.visible = false; } };
}

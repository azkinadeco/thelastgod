// Bayangan hemat untuk Low: benda yang bayangannya tidak mungkin terlihat dilewati saat peta bayangan digambar.
// Hanya berlaku selama peta bayangan digambar; castShadow tiap benda dikembalikan sesudahnya, jadi kode lain bebas mengubahnya.
import * as THREE from 'three';
const DALAM = /^(gum|teeth2?|edge|hook2?|eye|crystal|spike)$|_(eye|core|mata|lidah|gigi|rongga|permata|orb|halo|perban|hilt|logam)\b|CC_Base_[ET]|under_short/; // bagian dalam atau kecil, bayangannya tertelan bagian besar
const p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Sphere();
export const bayang = { on: true };
export function bayangHemat(renderer, sun) {
  const M = renderer.shadowMap, asli = M.render, buang = [], jauh = new WeakMap(); let n = 0;
  const luar = (c, r) => { p.copy(c).sub(sun.target.position); const k = p.dot(d); return Math.sqrt(Math.max(0, p.lengthSq() - k * k)) > sun.shadow.camera.right * 1.42 + r; }; // jarak tegak lurus terhadap arah cahaya
  function sisih(o) {
    if (!o.visible) return;
    if (o.isMesh && o.castShadow && !o.userData.pasti) { // pasti: sudah disaring Dunia.kumpul()
      let q = DALAM.test(o.name);
      if (!q) {
        let c = jauh.get(o); if (!c || c.t <= n) { // cukup diperiksa beberapa kali per detik
          const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); let v = false, e = o.matrixWorld, m = e.getMaxScaleOnAxis();
          if (o.isInstancedMesh) { v = true; const A = o.instanceMatrix.array, b = g.boundingSphere, R = b.radius + b.center.length(); for (let i = 0; i < o.count && v; i++) { const j = i * 16; s.center.set(A[j + 12], A[j + 13], A[j + 14]).applyMatrix4(e); v = luar(s.center, R * m * Math.max(Math.hypot(A[j], A[j + 1], A[j + 2]), Math.hypot(A[j + 4], A[j + 5], A[j + 6]), Math.hypot(A[j + 8], A[j + 9], A[j + 10]))); } }
          else if (!o.isSkinnedMesh && o.frustumCulled) { s.copy(g.boundingSphere).applyMatrix4(e); v = luar(s.center, s.radius); }
          jauh.set(o, c = { t: n + 6 + (o.id % 5), v });
        } q = c.v;
      }
      if (q) { o.castShadow = false; buang.push(o); }
    }
    for (const c of o.children) sisih(c);
  }
  M.render = function (L, scene, cam) {
    if (!bayang.on || !M.enabled || (!M.autoUpdate && !M.needsUpdate) || !L.includes(sun)) return asli.call(M, L, scene, cam);
    n++; d.copy(sun.position).sub(sun.target.position).normalize(); sisih(scene); try { asli.call(M, L, scene, cam); } finally { for (const o of buang) o.castShadow = true; buang.length = 0; }
  };
}

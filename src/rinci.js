// Tingkat kerapatan model (LOD) untuk Low dan Medium: tiap geometri punya beberapa daftar segitiga di satu index, dari penuh sampai kasar.
// Yang dipakai dipilih saat digambar: paling kasar yang selisih bentuknya masih di bawah TOL piksel di layar. Titik, tulang, dan ekspresi tidak berubah.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptSimplifier as MS } from 'meshoptimizer/meshopt_simplifier.module.js';

MS.useExperimentalFeatures = true; let TOL = 0; const E = [.0012, .003, .007, .016, .035, .07], c = new THREE.Vector3(), sph = new THREE.Vector3();
export const rinci = { get tol() { return TOL; }, set tol(x) { TOL = x; }, paksa: -1 };
function olah(g, batas = 1) {
  if (g.userData.lod || !g.index || g.isInstancedBufferGeometry || g.groups.length > 1 || g.index.count < 900) return; const P = g.attributes.position, N = g.attributes.normal, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ix = Uint32Array.from(g.index.array);
  for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); if (N) { nor[i * 3] = N.getX(i); nor[i * 3 + 1] = N.getY(i); nor[i * 3 + 2] = N.getZ(i); } }
  const S = MS.getScale(pos, 3), L = [ix], lod = [{ s: 0, n: ix.length, e: 0 }]; let last = ix, at = ix.length;
  for (const e of E) { if (e > batas) break; const [r, er] = MS.simplifyWithAttributes(last, pos, 3, nor, 3, [.35, .35, .35], null, 0, e, []); if (r.length < 60) break; if (r.length > last.length * .86) continue; const m = Math.max(er, lod[lod.length - 1].e / S) * S; L.push(r); lod.push({ s: at, n: r.length, e: m }); at += r.length; last = r; }
  g.userData.lod = lod; if (lod.length < 2) return; const A = new (n > 65535 ? Uint32Array : Uint16Array)(at); let o = 0; for (const x of L) { A.set(x, o); o += x.length; } g.setIndex(new THREE.BufferAttribute(A, 1)); g.setDrawRange(0, ix.length); if (!g.boundingSphere) g.computeBoundingSphere();
}
export async function ringankan(root) { if (!TOL) return; await MS.ready; root.traverse((m) => { if (m.isMesh && m.geometry) { olah(m.geometry, m.geometry.morphAttributes.position ? .008 : 1); } }); }
const pakai = (g, tol) => { const L = g.userData.lod; let i = L.length - 1; if (rinci.paksa >= 0) i = Math.min(i, rinci.paksa); else while (i > 0 && L[i].e > tol) i--; g.setDrawRange(L[i].s, L[i].n); };
export function pasang(tol) {
  TOL = tol; if (!tol) return;
  THREE.Object3D.prototype.onBeforeRender = function (r, s, cam, g) { if (!g?.userData?.lod) return; const e = this.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]) || 1, b = g.boundingSphere; let d = 7; if (this.isInstancedMesh) { const A = this.instanceMatrix.array, x = cam.matrixWorld.elements; let best = 1e9, z = 1; for (let i = 0; i < this.count; i++) { const j = i * 16, q = Math.hypot(A[j], A[j + 1], A[j + 2]) || 1, t = Math.max(3, Math.hypot(A[j + 12] + e[12] - x[12], A[j + 13] + e[13] - x[13], A[j + 14] + e[14] - x[14]) - b.radius * q) / q; if (t < best) best = t; } d = best * (this.userData.teliti ? .8 : 1.8) * k; } else { c.setFromMatrixPosition(cam.matrixWorld); d = Math.max(this.isSkinnedMesh ? .6 : 3, sph.copy(b.center).applyMatrix4(this.matrixWorld).distanceTo(c) - b.radius * k * (this.isSkinnedMesh ? .6 : 1)); } const h = r.getRenderTarget()?.viewport.w || r.domElement.height; pakai(g, TOL * (this.isSkinnedMesh ? /^o_/.test(this.name) ? .15 : .4 : 1) * d * 2 / (h * cam.projectionMatrix.elements[5]) / k); }; // karakter lebih ketat: baju berlapis tipis jangan saling tembus
  THREE.Object3D.prototype.onBeforeShadow = function (r, o, cam, sc, g) { if (!g?.userData?.lod) return; const e = this.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]) || 1; pakai(g, .035 / k); };
}
export async function tanah(m, e = .03) { // tanah: satu tingkat saja, selisih tinggi paling besar e meter
  if (!TOL) return; await MS.ready; const g = m.geometry, P = g.attributes.position.array; const [r] = MS.simplifyWithAttributes(Uint32Array.from(g.index.array), P, 3, g.attributes.normal.array, 3, [.02, .02, .02], null, 0, e, ['ErrorAbsolute']); if (r.length > 3000) g.setIndex(new THREE.BufferAttribute(r, 1));
}
// Pemuat dan SkeletonUtils memberi tiap potongan mesh salinan kerangka sendiri, dan tiap salinan dikirim ke GPU setiap bingkai (60 kiriman untuk 6 karakter = 10 ms).
// Potongan dengan tulang dan pose ikat yang sama kini memakai satu kerangka.
export function satukan(root) {
  const L = []; root.traverse((m) => { if (!m.isSkinnedMesh) return; const a = m.skeleton, s = L.find((b) => b === a || (b.bones.length === a.bones.length && b.bones.every((x, i) => x === a.bones[i]) && b.boneInverses.every((x, i) => x.elements.every((v, j) => Math.abs(v - a.boneInverses[i].elements[j]) < 1e-5)))); if (s) m.skeleton = s; else L.push(a); }); return root;
}
export const salin = (o) => satukan(clone(o));

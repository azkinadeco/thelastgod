// Hemat memori tanpa mengubah gambar: sesudah tekstur sampai di kartu grafis, salinannya di memori biasa dilepas.
// Jangan dipakai untuk tekstur yang gambarnya masih dibaca lagi (kanvas, lukis ulang).
import * as THREE from 'three';
const PETA = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
export function lepasGambar(root) {
  if (typeof ImageBitmap === 'undefined') return; const S = new Map(), T = new Set();
  root.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of PETA) if (m[k]) T.add(m[k]); });
  for (const t of T) { const s = t.source; if (s.data instanceof ImageBitmap) S.set(s, [...(S.get(s) || []), t]); }
  for (const [s, L] of S) { let n = L.length; for (const t of L) { const lama = t.onUpdate; t.onUpdate = (x) => { lama?.(x); if (--n <= 0) s.data.close?.(); }; } }
}

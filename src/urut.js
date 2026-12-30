// Urutan gambar benda padat: yang dekat dan menutupi dulu, latar yang mahal belakangan, supaya kartu grafis tidak mewarnai bagian yang akhirnya tertutup.
// Bawaan Three mengurutkan menurut nomor bahan, jadi tanah dan gunung selalu digambar pertama. Hasil gambarnya sama, hanya lebih ringan.
export const urut = { on: true };
const kelas = (o, m) => o.userData.latar ?? (o.isSkinnedMesh ? (m.alphaTest ? 1 : 0) : o.isInstancedMesh ? 4 : 2);
export function banding(a, b) {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (urut.on) { const x = kelas(a.object, a.material), y = kelas(b.object, b.material); if (x !== y) return x - y; if (x < 2 && a.z !== b.z) return a.z - b.z; }
  return a.material.id - b.material.id || a.z - b.z || a.id - b.id;
}

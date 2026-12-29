// Saat build, semua model di dist dimampatkan (EXT_meshopt_compression). Berkas asli di public tidak disentuh.
import fs from 'fs'; import path from 'path'; import { MeshoptEncoder as E } from 'meshoptimizer/meshopt_encoder.module.js';

const LEBAR = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }, ISI = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const SARING = { POSITION: [16, 'SharedComponent'], NORMAL: [11, 'SharedComponent'], TANGENT: [11, 'SharedComponent'], TEXCOORD: [15, 'SharedComponent'], WEIGHTS: [13, 'SharedComponent'], COLOR: [11, 'SharedComponent'], morph: [13, 'SharedComponent'], VEC4: [15, 'SharedVector'], VEC3: [15, 'Separate'] };
const PERSIS = ['azazela.glb']; // aset pemilik: dimampatkan tanpa mengubah satu angka pun

export function mampat(B, persis) {
  const n = B.readUInt32LE(12), J = JSON.parse(B.subarray(20, 20 + n)), bin = B.subarray(28 + n); if (J.extensionsUsed?.includes('EXT_meshopt_compression')) return B;
  const A = J.accessors || [], V = J.bufferViews || [], guna = new Map();
  const pakai = (i, k) => { if (i !== undefined && !guna.has(i)) guna.set(i, k); };
  for (const m of J.meshes || []) for (const p of m.primitives) { if (p.mode === undefined || p.mode === 4) pakai(p.indices, 'indeks'); for (const k in p.attributes) pakai(p.attributes[k], k.replace(/_\d+$/, '')); for (const t of p.targets || []) for (const k in t) pakai(t[k], 'morph'); }
  const G = new Map(); for (const a of J.animations || []) for (const s of a.samplers) { pakai(s.input, 'gerak'); pakai(s.output, 'gerak'); } // semua gerakan sejenis digabung ke satu wadah
  const out = [], W = []; let off = 0, semu = 0;
  const taruh = (b) => { const o = off; out.push(b); off += b.length; const p = (4 - off % 4) % 4; if (p) { out.push(Buffer.alloc(p)); off += p; } return o; };
  const wadah = (data, count, size, mode, bit) => { let src = data, f; if (bit && !persis) { const x = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)); src = E.encodeFilterExp(x, count, size, bit[0], bit[1]); f = 'EXPONENTIAL'; } const z = E.encodeGltfBuffer(src, count, size, mode), len = count * size, v = { buffer: 1, byteOffset: semu, byteLength: len, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: taruh(Buffer.from(z)), byteLength: z.length, byteStride: size, count, mode, ...(f ? { filter: f } : {}) } } }; semu += len; W.push(v); return W.length - 1; };
  const mentah = new Map(), salin = (i) => { if (!mentah.has(i)) { const { byteOffset = 0, byteLength, name, ...r } = V[i]; W.push({ ...r, buffer: 0, byteOffset: taruh(bin.subarray(byteOffset, byteOffset + byteLength)), byteLength }); mentah.set(i, W.length - 1); } return mentah.get(i); };
  const bagi = new Map(); for (const a of A) bagi.set(a.bufferView, (bagi.get(a.bufferView) || 0) + 1);
  A.forEach((a, i) => {
    const k = guna.get(i), size = ISI[a.type] * LEBAR[a.componentType], v = V[a.bufferView]; delete a.name; if (k !== 'POSITION' && k !== 'morph') { delete a.min; delete a.max; }
    if (!k || !v || a.sparse || a.byteOffset || bagi.get(a.bufferView) > 1 || (v.byteStride && v.byteStride !== size) || a.count === 0) { if (v) a.bufferView = salin(a.bufferView); return; }
    const d = Buffer.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + a.count * size));
    if (k === 'gerak') { if (a.componentType !== 5126) { a.bufferView = salin(a.bufferView); return; } const g = G.get(a.type) || { d: [], n: 0, L: [] }; a.byteOffset = g.n * size; g.d.push(d); g.n += a.count; g.L.push(a); G.set(a.type, g); return; }
    if (k === 'indeks') { a.bufferView = a.count % 3 || size === 1 ? salin(a.bufferView) : wadah(d, a.count, size, 'TRIANGLES'); return; }
    a.bufferView = size % 4 ? salin(a.bufferView) : wadah(d, a.count, size, 'ATTRIBUTES', a.componentType === 5126 && SARING[k]);
  });
  for (const [t, g] of G) { const w = wadah(Buffer.concat(g.d), g.n, ISI[t] * 4, 'ATTRIBUTES', SARING[t]); for (const a of g.L) a.bufferView = w; }
  for (const m of J.images || []) if (m.bufferView !== undefined) m.bufferView = salin(m.bufferView);
  J.bufferViews = W; J.buffers = [{ byteLength: off }, { byteLength: semu, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = [...(J[k] || []), 'EXT_meshopt_compression'];
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const h = Buffer.alloc(20), c = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + off, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); c.writeUInt32LE(off, 0); c.write('BIN\0', 4); return Buffer.concat([h, js, c, ...out]);
}

export default { plugins: [{ name: 'mampat-model', apply: 'build', async closeBundle() {
  await E.ready; const D = path.resolve('dist/assets/models'); if (!fs.existsSync(D)) return; let a = 0, b = 0;
  for (const f of fs.readdirSync(D).filter((f) => f.endsWith('.glb'))) { const x = fs.readFileSync(path.join(D, f)), y = mampat(x, PERSIS.includes(f)); a += x.length; b += Math.min(x.length, y.length); if (y.length < x.length) fs.writeFileSync(path.join(D, f), y); }
  console.log(`model: ${(a / 1e6).toFixed(0)} MB -> ${(b / 1e6).toFixed(0)} MB`);
} }] };

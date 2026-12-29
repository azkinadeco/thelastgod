// Pakaian Dioz: 'bandit' (Bab 2 sampai ia menggenggam Nihil) dan 'jubah' (mantel hitam panjang sesudahnya). Bentuknya dari blender/build_baju.py (baju.glb).
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { bahan } from './foes.js';
import { Chain } from './human.js';
import { satukan } from './rinci.js';

const RANTAI = ['JA', 'JB', 'JC', 'JD'];
export function jahit(d, gltf) { // pasang semua mesh ke tulang Dioz; d.pakai(nama) memilih yang tampak
  if (d.busana) return d; const U = { uHit: { value: 0 }, uGone: { value: 0 }, uBurn: { value: new THREE.Vector3(1, 1, 1) }, uTime: time, uSway: { value: new THREE.Vector3() } }, L = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((m) => m.isSkinnedMesh && L.push(m));
  const src = {}; for (const m of L) for (const b of m.skeleton.bones) src[b.name] = b; const ekor = {}; for (const r of RANTAI) { const b = src[r + '0']; if (!b) continue; d.bones.Hips.add(b); ekor[r] = []; b.traverse((x) => { if (x.isBone) { ekor[r].push(x); d.bones[x.name] = x; } }); }
  const body = d.parts.d_body, induk = body.parent; d.busana = { bandit: [], jubah: [] };
  for (const m of L) { const n = m.material.name.replace(/^e_/, ''), s = new THREE.SkinnedMesh(m.geometry, bahan('dioz', n, U)); s.name = n; s.bind(new THREE.Skeleton(m.skeleton.bones.map((b) => d.bones[b.name] || b), m.skeleton.boneInverses), m.bindMatrix); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.visible = false; induk.add(s); d.busana[n.startsWith('jubah') ? 'jubah' : 'bandit'].push(s); }
  satukan(induk); d.ekor = RANTAI.filter((r) => ekor[r]).map((r) => new Chain(ekor[r].slice(0, 4), { stiff: 22, damp: 4.2, grav: 7, wind: 3.5 }));
  d.pakai = (n) => { d.baju = n; for (const k in d.busana) for (const m of d.busana[k]) m.visible = k === n; d.U.uBaju.value = n === 'bandit' ? 1 : n === 'jubah' ? 2 : 0; for (const c of d.ekor) c.on = false; };
  d.pakai(null); return d;
}

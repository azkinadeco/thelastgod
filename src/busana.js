// Pakaian Dioz: 'bandit' (Bab 2 sampai ia menggenggam Void Sword) dan 'jubah' (mantel hitam panjang sesudahnya). Bentuknya dari blender/build_baju.py (baju.glb).
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { bahan } from './foes.js';
import { Chain } from './human.js';
import { satukan } from './rinci.js';

const RANTAI = ['JA', 'JB', 'JC', 'JD', 'JE', 'JF'], SUDUT = [.62, 1.55, 2.62, -2.62, -1.55, -.62];
export function jahit(d, gltf) { // pasang semua mesh ke tulang Dioz; d.pakai(nama) memilih yang tampak
  if (d.busana) return d; const U = { uHit: { value: 0 }, uGone: { value: 0 }, uBurn: { value: new THREE.Vector3(1, 1, 1) }, uTime: time, uSway: { value: new THREE.Vector3() } }, L = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((m) => m.isSkinnedMesh && L.push(m));
  const src = {}; for (const m of L) for (const b of m.skeleton.bones) src[b.name] = b; const ekor = {}; for (const r of RANTAI) { const b = src[r + '0']; if (!b) continue; d.bones.Hips.add(b); ekor[r] = []; b.traverse((x) => { if (x.isBone) { ekor[r].push(x); d.bones[x.name] = x; } }); }
  const body = d.parts.d_body, induk = body.parent; d.busana = { bandit: [], jubah: [] };
  for (const m of L) { const n = m.material.name.replace(/^e_/, ''), s = new THREE.SkinnedMesh(m.geometry, bahan('dioz', n, U)); s.name = n; s.bind(new THREE.Skeleton(m.skeleton.bones.map((b) => d.bones[b.name] || b), m.skeleton.boneInverses), m.bindMatrix); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.visible = false; induk.add(s); d.busana[n.startsWith('jubah') ? 'jubah' : 'bandit'].push(s); }
  satukan(induk); d.ekor = RANTAI.filter((r) => ekor[r]).map((r) => { const c = new Chain(ekor[r].slice(0, 5), { stiff: 20, damp: 3.4, grav: 6.5, wind: 2.2 }); c.sudut = SUDUT[RANTAI.indexOf(r)]; Object.assign(c.o, { gaya: new THREE.Vector3(), getar: 0, lantai: -99 }); return c; });
  // kibar(): dipanggil tiap bingkai. vx, vz = laju dunia; ekor tertinggal di belakang, terangkat, dan mekar ke luar mengikuti kecepatan
  const Q = { v: 0, vx: 0, vz: 0 }; d.kibar = (dt, vx, vz, face, dorong, lantai) => {
    const sp = Math.hypot(vx, vz), k = 1 - Math.exp(-dt * 7); Q.v += (Math.min(9, sp + dorong * 5) - Q.v) * k; Q.vx += (vx - Q.vx) * k; Q.vz += (vz - Q.vz) * k; const n = Q.v / 6;
    for (const c of d.ekor) { const a = face + c.sudut, blk = .5 - .5 * Math.cos(c.sudut), o = c.o; o.gaya.set(Math.sin(a) * n * 4.2 - Q.vx * 1.15, n * (1.2 + 4.2 * blk), Math.cos(a) * n * 4.2 - Q.vz * 1.15); o.getar = .8 + n * 5; o.stiff = 20 - 5 * Math.min(1, n); o.lantai = lantai + .05; c.update(dt); }
  };
  d.pakai = (n, paksa) => { if (n === 'jubah' && d.lama && !paksa) n = null; /* d.lama = pemain memilih kaos dan jeans */ d.baju = n; for (const k in d.busana) for (const m of d.busana[k]) m.visible = k === n; d.U.uBaju.value = n === 'bandit' ? 1 : n === 'jubah' ? 2 : 0; for (const c of d.ekor) c.on = false; };
  d.pakai(null); return d;
}

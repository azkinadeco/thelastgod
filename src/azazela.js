// Azazela: aset 3D buatan pemilik (azazela.glb, kerangka Character Creator) digerakkan oleh kerangka gerak lama (aza_anim.glb).
// Tiap bingkai pose kerangka gerak disalin ke tulang aset lewat selisih pose diam, jadi bentuk aset tidak diubah.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { height } from './terrain.js';
import { Motion, Feet, Gaze, Twist, restOf, arah } from './motion.js';
import { Luwes, ayun } from './luwes.js';
import { fx } from './foes.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), q = Q(), q2 = Q(), v = V(), w = V(), CC = 'CC_Base_', SX = new THREE.Vector3(1, 0, 0), SZ = new THREE.Vector3(0, 0, 1);
const MAP = { Hips: 'Hip', Spine: 'Waist', Spine1: 'Spine01', Spine2: 'Spine02', Neck: 'NeckTwist01', Head: 'Head' }, FN = ['Thumb', 'Index', 'Mid', 'Ring', 'Pinky'], NEXT = { Clav: 'Arm', Arm: 'Fore', Fore: 'Hand', Thigh: 'Calf', Calf: 'Foot' };
for (const h of ['L', 'R']) { for (const [a, b] of Object.entries({ Clav: 'Clavicle', Arm: 'Upperarm', Fore: 'Forearm', Hand: 'Hand', Thigh: 'Thigh', Calf: 'Calf', Foot: 'Foot', Toe: 'ToeBase' })) MAP[a + h] = h + '_' + b; for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) MAP[`F${f}${k}${h}`] = `${h}_${FN[f]}${k + 1}`; }
const TWIST = ['L', 'R'].flatMap((h) => [['Forearm', 'Hand', 'ForearmTwist01', .40, 1], ['Forearm', 'Hand', 'ForearmTwist02', .40, 1], ['Upperarm', 'Forearm', 'UpperarmTwist01', -.78, 0], ['Upperarm', 'Forearm', 'UpperarmTwist02', .45, 0], ['Thigh', 'Calf', 'ThighTwist01', -.62, 0], ['Thigh', 'Calf', 'ThighTwist02', .35, 0]].map(([a, b, n, k, s]) => [`${CC}${h}_${a}`, `${CC}${h}_${b}`, `${CC}${h}_${n}`, k, s]));
// ekspresi game -> ekspresi bawaan aset
const MOOD = { angry: { brow_down_l: .8, brow_down_r: .8, squint_l: .35, squint_r: .35, frown: .25 }, smirk: { smile_l: .75, cheek_l: .4, squint_l: .15 }, shock: { wide_l: .7, wide_r: .7, brow_inner_l: .6, brow_inner_r: .6 }, shout: { v_aa: .8, sneer: .4, brow_down_l: .5, brow_down_r: .5 }, blink: { blink_l: 1, blink_r: 1 } };
class Mood {
  constructor(ms) { this.ms = ms; this.d = ms[0]?.morphTargetDictionary || {}; /* aset tanpa ekspresi (Sirenna) tetap jalan */ this.v = Object.fromEntries(Object.keys(this.d).map((k) => [k, 0])); this.g = {}; this.talk = 0; this.nb = 2; this.bt = 9; this.p = 0; }
  set(g) { this.g = g || {}; }
  update(dt) {
    this.nb -= dt; this.bt += dt; this.p += dt; this.talk -= dt; if (this.nb < 0) { this.nb = 1.8 + Math.random() * 3.6; this.bt = 0; } const t = this.bt, bl = t < .07 ? t / .07 : t < .11 ? 1 : t < .25 ? 1 - (t - .11) / .14 : 0, p = this.p, on = this.talk > 0 ? 1 : 0, G = {};
    for (const k in this.g) for (const n in MOOD[k] || {}) G[n] = (G[n] || 0) + MOOD[k][n] * this.g[k]; G.v_aa = (G.v_aa || 0) + on * .55 * Math.max(0, Math.sin(p * 13) * .55 + Math.sin(p * 21.3 + 1) * .45); G.v_oh = on * .45 * Math.max(0, Math.sin(p * 7.7 + 2)); G.v_ee = on * .30 * Math.max(0, Math.sin(p * 9.1 + 4));
    for (const k in this.v) { this.v[k] += ((G[k] || 0) - this.v[k]) * (1 - Math.exp(-dt * (k[1] === '_' ? 20 : 8))); const x = Math.min(1, /^blink/.test(k) ? Math.max(bl, this.v[k]) : this.v[k]); for (const m of this.ms) m.morphTargetInfluences[this.d[k]] = x; }
  }
}
export class Azazela {
  constructor(scene, { g, an }, { low = false, scale = 1.22, key = 'aza', hair: HR = /hair_freya/, sets = { std: ['Idle', 'Walk', 'Run'] }, bayang = /Body_[2-4]|hair_freya_1|Top|heels|short/, bahan = null, layang = false, rupa = null } = {}) {
    this.scene = scene; this.scale = 1; this.parts = {}; this.footOn = true; const U = this.U = { uHit: { value: 0 }, uGone: { value: 0 }, uBurn: { value: new THREE.Vector3(3.4, .25, .3) }, uTime: time, uSway: { value: V() } }, D = this.drv = an.scene, N = this.skin = g.scene, B = this.db = {}, C = this.nb = {};
    D.traverse((b) => { if (b.name && !/^Rig|^aza_|^ortu_|Scene/.test(b.name)) { b.isBone = true; B[b.name] = b; } }); N.traverse((b) => { if (b.isBone) C[b.name] = b; });
    // bahan aset dipakai apa adanya; hanya ditambah lapisan larut/kilat pukulan dan ayunan rambut
    let sk = null; const face = []; N.traverse((m) => { if (!m.isMesh) return; const n = m.material.name, hair = !!HR?.test(n), own = bahan?.(n, U); m.material = own ? own[0] : m.material.clone(); if (!own) m.material.envMapIntensity = .7; if (/Eye/.test(n)) m.material.envMapIntensity = 1.3;
      if (!own) rupa?.(m.material, n);
      if (hair) { m.material.onBeforeCompile = (s) => { s.uniforms.uSway = U.uSway; s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSway; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k=smoothstep(1.20,.80,position.y); k*=k; transformed+=uSway*k; transformed.x+=k*.010*sin(uTime*1.7+position.y*9.); transformed.z-=k*.012*(.5+.5*sin(uTime*1.3+position.x*14.+position.y*7.)); }'); }; m.material.customProgramCacheKey = () => 'azhair'; }
      fx(m.material, U, own?.[1] || { key: hair ? 'azh' : 'az2' }); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = bayang.test(n); if (/Teeth|Tongue/.test(n)) this.mouth = [...(this.mouth || []), m]; if (m.morphTargetDictionary && 'blink_l' in m.morphTargetDictionary) face.push(m); if (sk) m.bind(sk, m.bindMatrix); else sk = m.skeleton; // 17 potongan memakai satu kerangka yang sama
      if (low) for (const k of ['map', 'normalMap']) { const t = m.material[k], im = t?.image; if (!im || t.userData.half) continue; const c = document.createElement('canvas'); c.width = im.width / 2; c.height = im.height / 2; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const s = m.material[k] = new THREE.CanvasTexture(c); s.flipY = t.flipY; s.colorSpace = t.colorSpace; s.wrapS = t.wrapS; s.wrapT = t.wrapT; s.channel = t.channel; s.userData.half = true; im.close?.(); }
      for (const k of ['map', 'normalMap']) if (m.material[k]) m.material[k].anisotropy = low ? 2 : 8; });
    this.face = new Mood(face); const root = this.root = new THREE.Group(); root.add(N); N.scale.setScalar(scale); this.S = scale;
    // selisih pose diam
    D.updateMatrixWorld(true); root.updateMatrixWorld(true); const P = (b) => b.getWorldPosition(V()), R = (b) => b.getWorldQuaternion(Q()), basis = (x, y) => { x = x.clone().normalize(); y = y.clone().addScaledVector(x, -y.dot(x)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); }, A = {}, c = (n) => C[CC + MAP[n]];
    for (const n in MAP) { const h = n.slice(-1), k = n.slice(0, -1); if (NEXT[k]) A[n] = Q().setFromUnitVectors(P(c(NEXT[k] + h)).sub(P(c(n))).normalize(), P(B[NEXT[k] + h]).sub(P(B[n])).normalize()); else if (k === 'Foot' || k === 'Toe') { const f = P(c('Toe' + h)).sub(P(c('Foot' + h))), o = P(B['Toe' + h]).sub(P(B['Foot' + h])); A[n] = Q().setFromAxisAngle(V().set(0, 1, 0), Math.atan2(o.x, o.z) - Math.atan2(f.x, f.z)); } else A[n] = Q(); }
    for (const h of ['L', 'R']) { const X = (g2) => basis(P(g2('F20' + h)).sub(P(g2('Hand' + h))), P(g2('F10' + h)).sub(P(g2('F40' + h)))), H = A['Hand' + h] = X((n) => B[n]).multiply(X(c).invert()); for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) { const a = k < 2 ? k : 1, d = (g2) => P(g2(`F${f}${a + 1}${h}`)).sub(P(g2(`F${f}${a}${h}`))).normalize(); A[`F${f}${k}${h}`] = Q().setFromUnitVectors(d(c).applyQuaternion(H), d((n) => B[n])).multiply(H); } }
    this.link = {}; for (const n in MAP) this.link[CC + MAP[n]] = { d: B[n], c: R(B[n]).invert().multiply(A[n]).multiply(R(c(n))) };
    const leg = (g2) => P(g2('ThighL')).distanceTo(P(g2('CalfL'))) + P(g2('CalfL')).distanceTo(P(g2('FootL'))); this.k = leg(c) / leg((n) => B[n]); this.h0 = P(B.Hips); this.n0 = P(c('Hips'));
    const sw = new THREE.Object3D(), Hn = c('HandR'), cH = this.link[Hn.name].c, kh = P(c('F20R')).distanceTo(P(c('HandR'))) / P(B.F20R).distanceTo(P(B.HandR)); sw.quaternion.copy(cH).invert().multiply(R(B.HandR).invert()).multiply(R(B.Sword)); sw.position.copy(P(B.Sword).sub(P(B.HandR))).applyQuaternion(A.HandR.clone().invert()).applyQuaternion(R(Hn).invert()).multiplyScalar(kh / scale); Hn.add(sw); this.bones = { Sword: sw, Head: c('Head') };
    this.list = []; const walk = (b) => { this.list.push([b, this.link[b.name]]); b.children.forEach((x) => x.isBone && walk(x)); }; walk(C[CC + 'BoneRoot']); this.hip = c('Hips');
    this.tw = new Twist(C, restOf(C), TWIST); this.m = new Motion(D, an.animations, key, sets); this.lw = new Luwes({ bones: B, scale: 1, root: D, ch: [], m: this.m }, { tw: false, kaki: this.k, miring: .8 }); this.ay = [{ x: 0, v: 0 }, { x: 0, v: 0 }]; this.mt = { n: 1, x: 0, y: 0, tx: 0, ty: 0 };
    this.bagi = ['L', 'R'].flatMap((h) => [['Forearm', 'ElbowShareBone'], ['Calf', 'KneeShareBone']].map(([a, b]) => [C[`${CC}${h}_${a}`], C[`${CC}${h}_${b}`]])).filter(([a, b]) => a && b && b.parent === a).map(([a, b]) => ({ a, b, ri: a.quaternion.clone().invert(), r: b.quaternion.clone() })); // siku dan lutut: tulang bagi menekuk separuh, jadi sendi tidak mengempis
    this.mata = ['L', 'R'].map((h) => C[`${CC}${h}_Eye`]).filter(Boolean).map((b) => ({ b, r: b.quaternion.clone() })); this.feet = new Feet(B, height); this.gaze = new Gaze(B); this.lay = layang ? { r: Object.fromEntries(['Hips', 'Spine', 'Spine1', 'Spine2', 'ThighL', 'ThighR', 'CalfL', 'CalfR', 'FootL', 'FootR'].map((n) => [n, B[n].quaternion.clone()])), h: B.Hips.position.clone(), v: 0 } : null; this.show(false);
  }
  // putar tulang di ruang badan (kerangka gerak harus sedang di titik nol)
  putar(b, ax, a) { b.parent.getWorldQuaternion(q2); q.setFromAxisAngle(ax, a).multiply(q2); b.quaternion.premultiply(q.premultiply(q2.invert())); b.updateMatrixWorld(true); }
  // arahkan tulang b supaya ujungnya (anak c) menuju arah d; k = seberapa kuat
  tuju(b, c, d, k) { b.getWorldPosition(v); c.getWorldPosition(w).sub(v).normalize(); q.setFromUnitVectors(w, v.copy(d).normalize()); q2.identity().slerp(q, k); const g = q2.clone(); b.parent.getWorldQuaternion(q2); g.multiply(q2); b.quaternion.premultiply(g.premultiply(q2.invert())); b.updateMatrixWorld(true); }
  nol() { const D = this.drv; D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.updateMatrixWorld(true); }
  melayang(dt) { // tubuh menggantung di udara: kaki rapat, satu lutut lebih menekuk, ujung kaki turun, tertinggal saat bergerak
    const B = this.db, L = this.lay, t = time.value, sp = Math.hypot(this.lw.vx, this.lw.vz); L.v += (Math.min(1, sp / 4) - L.v) * (1 - Math.exp(-dt * 3)); for (const n in L.r) B[n].quaternion.slerp(L.r[n], /Spine|Hips/.test(n) ? .7 : 1); B.Hips.position.lerp(L.h, .85); this.nol();
    this.putar(B.Hips, SX, .05 + .16 * L.v + .02 * Math.sin(t * 1.1)); this.putar(B.Spine1, SX, -.05 - .05 * L.v + .025 * Math.sin(t * 1.1 + .9)); this.putar(B.Hips, SZ, .025 * Math.sin(t * .7));
    this.putar(B.ThighL, SX, -.10 + .30 * L.v + .05 * Math.sin(t * 1.1 + .6)); this.putar(B.ThighR, SX, -.34 + .40 * L.v + .06 * Math.sin(t * 1.1 + 1.5)); this.putar(B.CalfL, SX, .22 + .20 * L.v + .07 * Math.sin(t * 1.1 - .5)); this.putar(B.CalfR, SX, .78 - .10 * L.v + .09 * Math.sin(t * 1.1 + .5)); this.putar(B.FootL, SX, .55); this.putar(B.FootR, SX, .50 + .08 * Math.sin(t * 1.1 - .2));
  }
  set(n, x) { this.U[n].value = x; }
  show(x) { this.root.visible = x; if (x) this.scene.add(this.root); else this.scene.remove(this.root); this.lw?.mati(); }
  vis(x) { this.show(x); }
  pose(dt, pos, face, spd, look, y0 = pos.y) {
    const D = this.drv, N = this.root, sp = spd / this.k; this.m.step(dt, sp); this.lw.sebelum(dt); if (this.lay) this.melayang(dt); this.ubah?.(dt); D.position.set(pos.x, y0, pos.z); D.rotation.set(0, face, 0); D.updateMatrixWorld(true); this.lw.sesudah(dt, pos, face, !this.footOn); this.gaze.apply(dt, face, look, 1); if (this.footOn) this.feet.apply(dt, y0, 1); this.lw.kakiTapak(dt, pos, y0, face, this.footOn); D.updateMatrixWorld(true);
    N.position.copy(D.position); N.quaternion.copy(D.quaternion); N.updateMatrixWorld(true); const W = this.W ||= new Map();
    for (const [b, l] of this.list) { const pw = W.get(b.parent) || arah(b.parent, q2); let o = W.get(b); if (!o) W.set(b, o = Q()); if (l) { arah(l.d, o).multiply(l.c); b.quaternion.copy(q.copy(pw).invert().multiply(o)); } else o.copy(pw).multiply(b.quaternion); }
    // pinggul: tinggi diam aset + gerak pinggul kerangka gerak, dikali perbandingan panjang kaki
    this.db.Hips.getWorldPosition(v); D.worldToLocal(v).sub(this.h0).multiplyScalar(this.k).add(this.n0); N.localToWorld(v); this.hip.parent.updateWorldMatrix(true, false); this.hip.position.copy(this.hip.parent.worldToLocal(v)); this.tw.apply(); for (const o of this.bagi) { q.copy(o.ri).multiply(o.a.quaternion).invert(); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); o.b.quaternion.identity().slerp(q, .5).multiply(o.r); }
    if (this.mata.length && dt > 0) { const E = this.mt; E.n -= dt; if (E.n < 0) { E.n = .4 + Math.random() * 2.2; E.tx = (Math.random() - .5) * .22; E.ty = (Math.random() - .5) * .10; } const k = 1 - Math.exp(-dt * 30); E.x += (E.tx - E.x) * k; E.y += (E.ty - E.y) * k; for (const o of this.mata) { arah(o.b.parent, q2); const p2 = W.get(o.b.parent); if (p2) q2.copy(p2); w.set(0, 1, 0).applyQuaternion(q.copy(q2).invert()); o.b.quaternion.setFromAxisAngle(w, E.x); w.set(Math.cos(face), 0, -Math.sin(face)).applyQuaternion(q); o.b.quaternion.premultiply(q.setFromAxisAngle(w, E.y)).multiply(o.r); } } // mata berpindah pandang kecil-kecil
    const f = this.f0 ?? face; this.f0 = face; const turn = Math.atan2(Math.sin(face - f), Math.cos(face - f)) / Math.max(dt, .001), L = this.lw, kd = L.vx * Math.sin(face) + L.vz * Math.cos(face), kl = L.vx * Math.cos(face) - L.vz * Math.sin(face), j = (x) => Math.max(-.14, Math.min(.14, x)), s = this.sway ||= V(); // rambut dan kain berpegas: tertinggal, lewat, lalu tenang
    if (dt > 0) s.set(ayun(this.ay[0], j(-turn * .018 - kl * .020), 7.5, .32, dt), 0, ayun(this.ay[1], j(-kd * .024 + L.kejut.x * .2), 7, .34, dt)); this.U.uSway.value.copy(s); this.face.update(dt); N.updateMatrixWorld(true);
  }
}

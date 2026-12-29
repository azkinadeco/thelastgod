// Azazela: aset 3D buatan pemilik (azazela.glb, kerangka Character Creator) digerakkan oleh kerangka gerak lama (aza_anim.glb).
// Tiap bingkai pose kerangka gerak disalin ke tulang aset lewat selisih pose diam, jadi bentuk aset tidak diubah.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { height } from './terrain.js';
import { Motion, Feet, Gaze, Twist, Flow, restOf } from './motion.js';
import { fx } from './foes.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), q = Q(), q2 = Q(), v = V(), w = V(), CC = 'CC_Base_';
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
  constructor(scene, { g, an }, { low = false, scale = 1.22, key = 'aza', hair: HR = /hair_freya/, sets = { std: ['Idle', 'Walk', 'Run'] }, bayang = /Body_[2-4]|hair_freya_1|Top|heels|short/, bahan = null } = {}) {
    this.scene = scene; this.scale = 1; this.parts = {}; this.footOn = true; const U = this.U = { uHit: { value: 0 }, uGone: { value: 0 }, uBurn: { value: new THREE.Vector3(3.4, .25, .3) }, uTime: time, uSway: { value: V() } }, D = this.drv = an.scene, N = this.skin = g.scene, B = this.db = {}, C = this.nb = {};
    D.traverse((b) => { if (b.name && !/^Rig|^aza_|^ortu_|Scene/.test(b.name)) { b.isBone = true; B[b.name] = b; } }); N.traverse((b) => { if (b.isBone) C[b.name] = b; });
    // bahan aset dipakai apa adanya; hanya ditambah lapisan larut/kilat pukulan dan ayunan rambut
    let sk = null; const face = []; N.traverse((m) => { if (!m.isMesh) return; const n = m.material.name, hair = !!HR?.test(n), own = bahan?.(n, U); m.material = own ? own[0] : m.material.clone(); if (!own) m.material.envMapIntensity = .7; if (/Eye/.test(n)) m.material.envMapIntensity = 1.3;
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
    this.tw = new Twist(C, restOf(C), TWIST); this.m = new Motion(D, an.animations, key, sets); this.flow = new Flow(B); this.feet = new Feet(B, height); this.gaze = new Gaze(B); this.show(false);
  }
  set(n, x) { this.U[n].value = x; }
  show(x) { this.root.visible = x; if (x) this.scene.add(this.root); else this.scene.remove(this.root); this.flow && (this.flow.on = false); }
  vis(x) { this.show(x); }
  pose(dt, pos, face, spd, look, y0 = pos.y) {
    const D = this.drv, N = this.root, sp = spd / this.k; this.m.step(dt, sp); this.flow.apply(dt, this.m.cur ? .8 : 0); this.ubah?.(); D.position.set(pos.x, y0, pos.z); D.rotation.set(0, face, 0); D.updateMatrixWorld(true); this.gaze.apply(dt, face, look, 1); if (this.footOn) this.feet.apply(dt, y0, 1); D.updateMatrixWorld(true);
    N.position.copy(D.position); N.quaternion.copy(D.quaternion); N.updateMatrixWorld(true); const W = this.W ||= new Map();
    for (const [b, l] of this.list) { const pw = W.get(b.parent) || b.parent.getWorldQuaternion(q2); let o = W.get(b); if (!o) W.set(b, o = Q()); if (l) { l.d.getWorldQuaternion(o).multiply(l.c); b.quaternion.copy(q.copy(pw).invert().multiply(o)); } else o.copy(pw).multiply(b.quaternion); }
    // pinggul: tinggi diam aset + gerak pinggul kerangka gerak, dikali perbandingan panjang kaki
    this.db.Hips.getWorldPosition(v); D.worldToLocal(v).sub(this.h0).multiplyScalar(this.k).add(this.n0); N.localToWorld(v); this.hip.parent.updateWorldMatrix(true, false); this.hip.position.copy(this.hip.parent.worldToLocal(v)); this.tw.apply();
    const s = this.sway ||= V(), f = this.f0 ?? face; this.f0 = face; const turn = Math.atan2(Math.sin(face - f), Math.cos(face - f)) / Math.max(dt, .001); w.set(Math.max(-.12, Math.min(.12, -turn * .018)), 0, -Math.min(.12, spd * .022)); s.lerp(w, 1 - Math.exp(-dt * 5)); this.U.uSway.value.copy(s); this.face.update(dt); N.updateMatrixWorld(true);
  }
}

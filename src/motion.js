// Mesin gerak tokoh: langkah tersinkron fase, peralihan halus, gerak maju dari klip, IK kaki, tolehan kepala.
import * as THREE from 'three';
import MOVES from './moves.json';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
export const damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));

// baca posisi/arah dunia dari matriks yang SUDAH mutakhir (getWorld* bawaan Three menghitung ulang semua induk tiap dipanggil)
const _dp = V(), _ds = V();
export const arah = (b, o) => { b.matrixWorld.decompose(_dp, o, _ds); return o; }, letak = (b, o) => o.setFromMatrixPosition(b.matrixWorld);

const irama = (o, t) => (o.h && t < o.h ? t + o.h * .52 * Math.sin(6.28318 * t / o.h) / 6.28318 : t); // cepat, tertahan, menyentak; tiba tepat waktu
export class Motion {
  // sets: { nama: [[klip, ...] dari diam ke lari kencang] }
  constructor(root, clips, key, sets) {
    this.root = root; this.M = MOVES[key]; this.mix = new THREE.AnimationMixer(root); this.act = {}; this.w = {}; this.one = []; this.sets = sets; this.set = Object.keys(sets)[0]; this.sw = {}; for (const s in sets) this.sw[s] = s === this.set ? 1 : 0; this.phase = 0; this.v = 0; this.loco = 1; this.cur = null; this.bn = []; root.traverse((b) => b.isBone && this.bn.push(b)); this.bq = this.bn.map((b) => b.quaternion.clone()); this.bp = this.bn.map((b) => b.position.clone());
    for (const k of clips) { const x = this.act[k.name] = this.mix.clipAction(k); x.play(); x.setEffectiveWeight(0); x.paused = true; }
  }
  play(n, fade = .14, speed = 1, from = 0) { // gerakan sekali; tetap menahan pose akhir sampai dilepas
    let o = this.one.find((x) => x.n === n); if (o) { if (o.w > .5) this.one.splice(this.one.indexOf(o), 1); o = null; this.one = this.one.filter((x) => x.n !== n); } const ac = this.act[n]; if (!ac) { console.error('klip tidak ada', n); return null; }
    for (const x of this.one) { x.to = 0; x.f = fade; } this.lf = fade; this.lto = 0; o = { n, ac, w: fade ? 0 : 1, to: 1, f: fade, s: speed, t: from, m: this.M[n], dur: ac.getClip().duration }; this.one.push(o); if (!fade) { this.loco = 0; this.one = [o]; } this.cur = o; return o;
  }
  ancang(h) { if (this.cur && h > .2) this.cur.h = h; } // saat pukulan mendarat di klip: ancang-ancang ditahan, lalu dilepas cepat
  release(fade = .22) { for (const x of this.one) { x.to = 0; x.f = fade; } this.lf = fade; this.lto = 1; this.cur = null; }
  done(m = .06) { return !this.cur || this.cur.t >= this.cur.dur - m; }
  step(dt, v, set = this.set, out) { // v = laju mendatar (m/dtk); out menerima gerak maju lokal (kiri, depan)
    if (out) out.set(0, 0); this.set = set; for (const o of this.one) { const t0 = o.t; o.t = Math.min(o.dur, o.t + dt * o.s); o.w += Math.sign(o.to - o.w) * Math.min(Math.abs(o.to - o.w), dt / Math.max(.001, o.f)); const R = o.m?.root; if (out && R && o === this.cur) { const g = (t, i) => { const x = Math.min(R.length - 1.001, t / o.dur * (R.length - 1)), k = Math.floor(x); return R[k][i] + (R[k + 1][i] - R[k][i]) * (x - k); }; const t1 = irama(o, o.t), t2 = irama(o, t0); out.x += g(t1, 0) - g(t2, 0); out.y += g(t1, 1) - g(t2, 1); } }
    this.one = this.one.filter((o) => o.w > .001 || o.to > 0); const L = this.lto ?? 1; this.loco += Math.sign(L - this.loco) * Math.min(Math.abs(L - this.loco), dt / Math.max(.001, this.lf || .2)); this.v += (v - this.v) * damp(12, dt);
    const W = this.w; for (const k in W) W[k] = 0; let len = 0, sum = 0; const ease = (x) => x * x * (3 - 2 * x);
    for (const s in this.sets) { const g = s === set ? 1 : 0; this.sw[s] += (g - this.sw[s]) * damp(this.laju || 9, dt); if (this.sw[s] < .004) { this.sw[s] = 0; continue; } const C = this.sets[s], sp = C.map((n) => this.M[n].spd); let i = 0; while (i < C.length - 2 && this.v > sp[i + 1]) i++; const k = C.length < 2 ? 0 : Math.max(0, Math.min(1, (this.v - sp[i]) / Math.max(.01, sp[i + 1] - sp[i]))), e2 = i === 0 ? ease(Math.min(1, k * 1.6)) : k; for (const [n, x] of C.length < 2 ? [[C[0], 1]] : [[C[i], 1 - e2], [C[i + 1], e2]]) { W[n] = (W[n] || 0) + x * this.sw[s]; const m = this.M[n]; if (m.spd > .2) { len += m.spd * m.dur * x * this.sw[s]; sum += x * this.sw[s]; } } }
    const st = sum > .01 ? len / sum : 1.3; this.phase = (this.phase + this.v * dt / st * (this.balik || 1) + 1) % 1; let tot = 0; const lw = ease(this.loco); for (const n in W) tot += W[n] * lw; for (const o of this.one) tot += ease(o.w); tot = tot || 1;
    for (const n in this.act) { const x = this.act[n], o = this.one.find((y) => y.n === n), w = o ? ease(o.w) / tot : (W[n] || 0) * lw / tot; if (w < .0005) { if (x.enabled) x.enabled = false; continue; } x.enabled = true; x.setEffectiveWeight(w); const m = this.M[n], D = x.getClip().duration; if (o) x.time = Math.min(D - .0005, irama(o, o.t)); else if (m.spd > .2) x.time = ((this.phase + m.ph) % 1) * D; else x.time = (x.time + dt) % D; }
    // three.js tidak menulis ulang tulang bila nilai klip sama: kembalikan pose murni dulu supaya toleh/IK tidak menumpuk
    const { bn, bq, bp } = this; for (let i = 0; i < bn.length; i++) { bn[i].quaternion.copy(bq[i]); bn[i].position.copy(bp[i]); } this.mix.update(0); for (let i = 0; i < bn.length; i++) { bq[i].copy(bn[i].quaternion); bp[i].copy(bn[i].position); }
  }
}

// dua tulang: letakkan ujung (kaki) di titik T dunia, lutut tetap searah semula
export const setWorld = (bone, qw) => { arah(bone.parent, q3).invert(); bone.quaternion.copy(q3.multiply(qw)); bone.updateWorldMatrix(false, true); };
export function limb(A, B, C, T) {
  C.updateWorldMatrix(true, false); letak(A, a); letak(B, b); letak(C, c); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), L = Math.min(a.distanceTo(T), (l1 + l2) * .9985); d.subVectors(T, a).normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); e.subVectors(b, a); e.addScaledVector(d, -e.dot(d)); if (e.lengthSq() < 1e-6) return; e.normalize().multiplyScalar(h).addScaledVector(d, x).add(a); // lutut baru
  arah(C, q2); const keep = q2.clone(); q.setFromUnitVectors(b.clone().sub(a).normalize(), e.clone().sub(a).normalize()); arah(A, q2); setWorld(A, q.multiply(q2)); letak(B, b); letak(C, c); q.setFromUnitVectors(c.sub(b).normalize(), d.copy(T).sub(b).normalize()); arah(B, q2); setWorld(B, q.multiply(q2)); setWorld(C, keep);
}
export class Feet { // telapak mengikuti tanah miring, pinggul turun menyesuaikan
  constructor(bones, ground) { this.b = bones; this.g = ground; this.o = { L: 0, R: 0 }; this.hip = 0; this.up = V(); }
  apply(dt, y0, k = 1, scale = 1) {
    const B = this.b; if (!B.FootL) return; const w = {}; for (const h of ['L', 'R']) { const p = B['Foot' + h].getWorldPosition(V()); w[h] = p; const off = (this.g(p.x, p.z) - y0) * k; this.o[h] += (Math.max(-.35, Math.min(.35, off)) - this.o[h]) * damp(20, dt); } const lo = Math.min(this.o.L, this.o.R, 0); this.hip += (lo - this.hip) * damp(12, dt);
    if (Math.abs(this.hip) + Math.abs(this.o.L) + Math.abs(this.o.R) < .006) return; B.Hips.position.addScaledVector(this.up.set(0, 1, 0).applyQuaternion(B.Hips.parent.getWorldQuaternion(q).invert()), this.hip / scale); B.Hips.updateWorldMatrix(false, true);
    for (const h of ['L', 'R']) { w[h].y += this.o[h]; const f = B['Foot' + h]; limb(B['Thigh' + h], B['Calf' + h], f, w[h]); const G = this.g, s = .14, nx = (G(w[h].x - s, w[h].z) - G(w[h].x + s, w[h].z)) / (2 * s), nz = (G(w[h].x, w[h].z - s) - G(w[h].x, w[h].z + s)) / (2 * s), hi = Math.max(0, 1 - Math.max(0, w[h].y - y0 - .12 * scale - this.o[h]) * 7); a.set(nx * .8 * hi, 1, nz * .8 * hi).normalize(); q.setFromUnitVectors(b.set(0, 1, 0), a); arah(f, q2); setWorld(f, q.multiply(q2)); }
  }
}
const TOLEH = [['Spine2', .22], ['Neck', .33], ['Head', .45]];
export class Gaze { // kepala dan dada menoleh ke sasaran, dibatasi dan dihaluskan
  constructor(bones, max = 1.15) { this.b = bones; let r = bones.Head; while (r.parent) r = r.parent; r.updateMatrixWorld(true); this.fw = V().set(0, 0, 1).applyQuaternion(bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert()); this.y = 0; this.p = 0; this.vy = 0; this.vp = 0; this.max = max; }
  apply(dt, face, tgt, amt = 1, rate = 7) {
    const H = this.b.Head; H.getWorldPosition(a); let y = 0, p = 0; if (tgt) { b.subVectors(tgt, a); y = wrap(Math.atan2(b.x, b.z) - face); p = Math.atan2(b.y, Math.hypot(b.x, b.z)); if (Math.abs(y) > 2.2) y = p = 0; y = Math.max(-this.max, Math.min(this.max, y)); p = Math.max(-.5, Math.min(.45, p)); c.copy(this.fw).applyQuaternion(arah(H, q)); const hy = wrap(Math.atan2(c.x, c.z) - face), hp = Math.atan2(c.y, Math.hypot(c.x, c.z)); y = Math.max(-1.1, Math.min(1.1, wrap(y - hy))); p = Math.max(-.7, Math.min(.7, p - hp)) * .8; } // koreksi dari arah kepala yang sebenarnya di klip
    // leher bermassa: pegas tanpa pantulan dengan batas kecepatan, jadi tidak menyentak saat klip memutar kepala
    const w = rate * 1.5, n = Math.min(4, Math.ceil(dt / .017)), h = n ? Math.min(dt, .068) / n : 0; for (let i = 0; i < n; i++) { this.vy += ((y * amt - this.y) * w * w - this.vy * 2 * w) * h; this.vy = Math.max(-3.4, Math.min(3.4, this.vy)); this.y += this.vy * h; this.vp += ((p * amt - this.p) * w * w - this.vp * 2 * w) * h; this.vp = Math.max(-2.4, Math.min(2.4, this.vp)); this.p += this.vp * h; }
    if (Math.abs(this.y) + Math.abs(this.p) < .01) return;
    // putaran dunia D menumpuk dari dada ke kepala; anak tulang ikut kaku, jadi matriks turunannya cukup dihitung sekali di akhir
    const D = this.D ||= new THREE.Quaternion(); D.identity(); let atas = null; for (const [n, k] of TOLEH) { const B = this.b[n]; if (!B) continue; atas ||= B; q.setFromAxisAngle(b.set(0, 1, 0), this.y * k); q2.setFromAxisAngle(b.set(Math.cos(face + this.y * .5), 0, -Math.sin(face + this.y * .5)), -this.p * k); q.premultiply(q2); arah(B.parent, q3).premultiply(D).invert(); arah(B, q2).premultiply(D).premultiply(q); D.premultiply(q); B.quaternion.copy(q3.multiply(q2)); } atas?.updateWorldMatrix(false, true);
  }
}
export function tilt(bone, axis, ang) { if (Math.abs(ang) < .002) return; q.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(q2); setWorld(bone, q.multiply(q2)); } // miringkan satu tulang di ruang dunia
export function condong(bone, axis, ang) { if (Math.abs(ang) < .002) return; q3.identity(); for (let o = bone.parent; o; o = o.parent) q3.premultiply(o.quaternion); q.setFromAxisAngle(axis, ang).multiply(q3); bone.quaternion.premultiply(q3.conjugate().multiply(q)).normalize(); } /* putaran dunia induk cukup dari perkalian putaran (semua skala seragam), tanpa menghitung ulang matriks */ // sama dengan tilt, tetapi anak tulang belum dihitung: panggil updateWorldMatrix(false, true) sekali di akhir
// tulang puntir: bagian tengah lengan dan paha mengikuti putaran tangan sedikit demi sedikit, jadi kulit tidak terpelintir di sendi
const TW = [['Fore', 'Hand', 'ForeA', .42, 1], ['Fore', 'Hand', 'ForeB', .86, 1], ['Arm', 'Fore', 'ArmA', -.78, 0], ['Thigh', 'Calf', 'ThighA', -.62, 0]];
export class Twist {
  constructor(bones, rest, table = ['L', 'R'].flatMap((h) => TW.map(([a, b, n, k, s]) => [a + h, b + h, n + h, k, s]))) { // rest: Map tulang -> quaternion pose diam
    this.l = []; for (const [a, b, n, k, hand] of table) { const A = bones[a], B = bones[b], N = bones[n]; if (!N) continue; const ax = B.position.clone().normalize(), src = hand ? B : A, r0 = rest.get(src).clone(), axS = hand ? ax.clone() : ax.clone().applyQuaternion(r0); this.l.push({ N, src, inv: r0.invert(), ax, axS, k, nr: rest.get(N).clone(), was: 0 }); }
  }
  apply() { for (const o of this.l) { q.copy(o.src.quaternion).multiply(o.inv); let t = 2 * Math.atan2(q.x * o.axS.x + q.y * o.axS.y + q.z * o.axS.z, q.w); t = wrap(t); if (t - o.was > Math.PI) t -= Math.PI * 2; else if (o.was - t > Math.PI) t += Math.PI * 2; t = Math.max(-3.6, Math.min(3.6, t)); o.was = t; o.N.quaternion.setFromAxisAngle(o.ax, t * o.k).multiply(o.nr); } }
}
export const restOf = (bones) => new Map(Object.values(bones).map((x) => [x, x.quaternion.clone()]));
// gerak susulan: tulang jauh dari pinggul datang sedikit terlambat, pergantian klip tidak menyentak
const FL = { Spine: 26, Spine1: 23, Spine2: 20, Neck: 17, Head: 15, ClavL: 24, ClavR: 24, ArmL: 17, ArmR: 20, ForeL: 14, ForeR: 19, HandL: 13, HandR: 24 };
export class Flow {
  constructor(bones) { this.l = Object.entries(FL).filter(([n]) => bones[n]).map(([n, k]) => ({ b: bones[n], k, q: bones[n].quaternion.clone() })); this.on = false; }
  apply(dt, tight = 0) { for (const o of this.l) { if (!this.on || dt <= 0) { o.q.copy(o.b.quaternion); continue; } o.q.slerp(o.b.quaternion, damp(o.k * (1 + tight * 3), dt)); o.b.quaternion.copy(o.q); } this.on = true; }
}
export { MOVES };

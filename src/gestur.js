// Gestur: lapisan gerak hidup di atas klip (tangan IK, jongkok, condong, tawa, jari). Semua saluran memakai pegas, jadi perpindahan antar pose selalu luwes.
// Titik memakai ruang tokoh: x = kiri tokoh, y = tinggi dari tanah, z = depan (meter). Titik dunia: { w: Vector3 }.
import * as THREE from 'three';
import { arah, letak, tilt, limb, setWorld } from './motion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const a = V(), b = V(), c = V(), d = V(), e = V(), T = V(), ax = V(), f_ = V(), l_ = V(), n_ = V(), q = Q(), q2 = Q(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), O = V();
const sm = (x, y, v) => { const t = Math.max(0, Math.min(1, (v - x) / (y - x))); return t * t * (3 - 2 * t); };
const TUBUH = ['jongkok', 'condong', 'miring', 'putar', 'angguk', 'teleng', 'tawa', 'gL', 'gR', 'kL', 'kR', 'tL', 'tR'];

export function lengan(A, B, C, t, siku) { // dua ruas dengan arah siku ditentukan
  letak(A, a); letak(B, b); letak(C, c); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), L = Math.max(Math.abs(l1 - l2) + .01, Math.min(a.distanceTo(t), (l1 + l2) * .985)); d.subVectors(t, a).normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  e.copy(siku).addScaledVector(d, -siku.dot(d)); if (e.lengthSq() < 1e-5) e.set(0, -1, 0); e.normalize().multiplyScalar(h).addScaledVector(d, x).add(a); q.setFromUnitVectors(b.sub(a).normalize(), n_.subVectors(e, a).normalize()); arah(A, q2); setWorld(A, q.multiply(q2));
  letak(B, b); letak(C, c); T.copy(a).addScaledVector(d, L); q.setFromUnitVectors(c.sub(b).normalize(), n_.subVectors(T, b).normalize()); arah(B, q2); setWorld(B, q.multiply(q2));
}
export class Gestur {
  constructor(bones, root, seed = 0) { this.b = bones; this.root = root; this.t = seed * 7.3; this.x = {}; this.v = {}; for (const n of TUBUH) this.x[n] = this.v[n] = 0; this.p = { L: V(.22, .9, .1), R: V(-.22, .9, .1) }; this.pv = { L: V(), R: V() }; this.tel = { L: null, R: null }; this.siku = { L: V(.55, -1, -.45), R: V(-.55, -1, -.45) }; this.g = {}; this.napas = 1; this.m = V(); }
  ke(g) { this.g = g || {}; return this; }
  langsung() { this.snap = true; } // potong adegan: tanpa peralihan
  apply(dt, face) {
    const { b: B, x: X, v: W, g, root } = this, s = root.scale.x, cs = Math.cos(face), sn = Math.sin(face), n = Math.max(1, Math.ceil(dt / .017)), h = dt / n, k0 = this.snap; this.t += dt; const t = this.t; this.snap = false;
    const G = { jongkok: g.jongkok || 0, condong: g.condong || 0, miring: g.miring || 0, putar: g.putar || 0, angguk: g.angguk || 0, teleng: g.teleng || 0, tawa: g.tawa || 0, gL: g.gL ?? .12, gR: g.gR ?? .12, kL: g.L ? 1 : 0, kR: g.R ? 1 : 0, tL: g.L && g.tL ? 1 : 0, tR: g.R && g.tR ? 1 : 0 };
    for (const m of TUBUH) { if (k0) { X[m] = G[m]; W[m] = 0; continue; } const w = m[0] === 'k' && m.length === 2 || m[0] === 't' && m.length === 2 ? 6.5 : m === 'jongkok' ? 4.6 : 5.4; for (let i = 0; i < n; i++) { W[m] += (w * w * (G[m] - X[m]) - 1.75 * w * W[m]) * h; X[m] += W[m] * h; } }
    for (const S of ['L', 'R']) { const o = g[S]; if (!o) continue; const p = this.p[S], v = this.pv[S]; if (o.w) { a.subVectors(o.w, root.position).divideScalar(s); a.set(a.x * cs - a.z * sn, a.y, a.x * sn + a.z * cs); } else a.set(...o).multiplyScalar(this.satuan || 1); if (k0 || X['k' + S] < .02) { p.copy(a); v.set(0, 0, 0); } else { const w = g.cepat || 8; for (let i = 0; i < n; i++) { v.addScaledVector(b.subVectors(a, p).multiplyScalar(w * w).addScaledVector(v, -1.6 * w), h); p.addScaledVector(v, h); } } if (g['t' + S]) this.tel[S] = g['t' + S]; if (g['s' + S]) this.siku[S].set(...g['s' + S]); else this.siku[S].set(S === 'L' ? .55 : -.55, -1, -.45); }
    const mx = ax.set(cs, 0, -sn).clone(), mz = V(sn, 0, cs), my = O.set(0, 1, 0), j = Math.max(0, X.jongkok), k = this.napas, dun = (o, x, y, z) => o.set(root.position.x + (x * cs + z * sn) * s, root.position.y + y * s, root.position.z + (-x * sn + z * cs) * s);
    // jongkok satu lutut: pinggul turun, kaki kiri menapak di depan, kaki kanan di belakang
    if (j > .01 && B.FootL) { const F = { L: letak(B.FootL, V()), R: letak(B.FootR, V()) }, ay = F.L.y - root.position.y, u = Math.min(1.04, j); this.m.set(0, 1, 0).applyQuaternion(arah(B.Hips.parent, q).invert()); letak(B.Hips, a); const naik = root.position.y + .43 * s; B.Hips.position.addScaledVector(this.m, (naik - a.y) * u / s); B.Hips.position.addScaledVector(this.m.set(-sn, 0, -cs).applyQuaternion(q), .10 * u); B.Hips.updateWorldMatrix(false, true);
      dun(T, .11, 0, .33); T.y = F.L.y; F.L.lerp(T, u); dun(T, -.10, .095, -.36); T.y = Math.max(T.y, root.position.y + .09 * s); F.R.lerp(T, u); limb(B.ThighL, B.CalfL, B.FootL, V().copy(F.L)); limb(B.ThighR, B.CalfR, B.FootR, V().copy(F.R)); tilt(B.FootR, mx, .95 * u); if (B.ToeR) tilt(B.ToeR, mx, -.75 * u); void ay; }
    // badan: napas, berat badan berpindah pelan, tawa mengguncang bahu
    const tw = Math.max(0, X.tawa), ir = Math.sin(t * 17.5) * (.55 + .45 * Math.sin(t * 2.3)), con = X.condong + .010 * k * Math.sin(t * 1.55) + tw * (.030 * ir - .05), mir = X.miring + .016 * k * Math.sin(t * .61);
    tilt(B.Spine, mx, con * .42); tilt(B.Spine1, mx, con * .33); tilt(B.Spine2, mx, con * .25); tilt(B.Spine, mz, -mir * .5); tilt(B.Spine2, mz, -mir * .5); if (X.putar) { tilt(B.Spine1, my, X.putar * .5); tilt(B.Spine2, my, X.putar * .5); }
    for (const [S, sg] of [['L', 1], ['R', -1]]) { const up = sm(1.35, 1.75, this.p[S].y + .40 * j) * X['k' + S]; tilt(B['Clav' + S], mz, sg * (.30 * up + .012 * k * Math.sin(t * 1.55 + .5) + tw * .045 * (1 + ir))); }
    for (const S of ['L', 'R']) { const kk = Math.max(0, Math.min(1, X['k' + S])); if (kk > .004) { const C = B['Hand' + S], p = this.p[S]; letak(C, c); dun(T, p.x, p.y, p.z); const t1 = V().copy(c).lerp(T, kk), sk = this.siku[S], P = V(sk.x * cs + sk.z * sn, sk.y, -sk.x * sn + sk.z * cs).normalize(); letak(B['Arm' + S], a); letak(B['Fore' + S], b); letak(C, c); const ada = b.clone().sub(a.clone().add(c).multiplyScalar(.5)); if (ada.lengthSq() > 1e-5) P.lerp(ada.normalize(), 1 - kk).normalize(); lengan(B['Arm' + S], B['Fore' + S], C, t1, P);
        const tt = X['t' + S] * kk, H = this.tel[S]; if (tt > .01 && H) { this.dasar(S); M.makeBasis(f_, l_, n_.crossVectors(f_, l_)); f_.set(H[0] * cs + H[2] * sn, H[1], -H[0] * sn + H[2] * cs).normalize(); const pn = V(H[3] * cs + H[5] * sn, H[4], -H[3] * sn + H[5] * cs); pn.addScaledVector(f_, -pn.dot(f_)).normalize(); l_.crossVectors(f_, pn).multiplyScalar(S === 'L' ? -1 : 1); M2.makeBasis(f_, l_, n_.crossVectors(f_, l_)); q.setFromRotationMatrix(M2).multiply(q2.setFromRotationMatrix(M).invert()); q.slerp(Q(), 1 - Math.min(1, tt)); arah(C, q2); setWorld(C, q.multiply(q2)); } }
      const gg = X['g' + S]; if (gg > .02 && B['F10' + S]) { this.dasar(S); const pal = V().crossVectors(l_, f_).multiplyScalar(S === 'L' ? -1 : 1), sb = V().crossVectors(f_, pal).normalize(); for (let i = 1; i < 5; i++) for (let m = 0; m < 3; m++) tilt(B[`F${i}${m}${S}`], sb, gg * (.72 + .05 * i)); tilt(B['F01' + S], sb, gg * .3); } }
    const ag = X.angguk + .012 * k * Math.sin(t * .9 + 1) - tw * (.10 - .03 * ir); tilt(B.Neck, mx, ag * .4); tilt(B.Head, mx, ag * .6); tilt(B.Neck, mz, -X.teleng * .4); tilt(B.Head, mz, -(X.teleng + .02 * k * Math.sin(t * .43)) * .6);
  }
  dasar(S) { const B = this.b; letak(B['Hand' + S], a); f_.subVectors(letak(B['F20' + S], b), a).normalize(); l_.subVectors(letak(B['F10' + S], b), letak(B['F40' + S], c)); l_.addScaledVector(f_, -l_.dot(f_)).normalize(); } // f = arah jari, l = dari kelingking ke telunjuk
}
// ---- pustaka pose; telapak = [arah jari xyz, arah muka telapak xyz]
const S = Math.sin;
export const POSE = {
  santaiIbu: (t) => ({ L: [.055, .98 + .006 * S(t), .235], R: [-.045, .965 + .006 * S(t), .255], tL: [-1, -.15, .1, 0, -.2, -1], tR: [1, -.15, .1, 0, -.2, -1], gL: .30, gR: .35, teleng: .07, miring: .02 }),
  santaiAyah: () => ({ R: [-.235, 1.03, .055], sR: [-1, -.15, -.55], tR: [.5, -.5, .4, .6, .1, -.4], gR: .5, miring: .035, teleng: -.05 }),
  sapa: (t) => ({ R: [-.36 + .075 * S(t * 7.5), 1.63, .25], sR: [-1, -.55, -.1], tR: [.18 * S(t * 7.5 - .7), 1, 0, 0, .05, 1], gR: .03, miring: -.05, teleng: .13, condong: -.03 }),
  rentang: (t) => ({ jongkok: 1, L: [.31 + .02 * S(t * 2.2), .68, .47], R: [-.31 - .02 * S(t * 2.2), .68, .47], tL: [.12, .15, 1, -.7, .55, 0], tR: [-.12, .15, 1, .7, .55, 0], gL: .10, gR: .10, condong: .16, teleng: .06 }),
  peluk: () => ({ jongkok: 1, L: [.07, .74, .40], R: [-.10, .66, .42], tL: [-.9, .1, .3, -.2, 0, -1], tR: [.9, .1, .3, .2, 0, -1], gL: .22, gR: .22, condong: .24, teleng: .20, angguk: .12 }),
  tepuk: (t) => { const o = .045 + .075 * (.5 + .5 * S(t * 11)); return { L: [o, 1.24, .30], R: [-o, 1.22, .30], tL: [-.15, .8, .7, -1, 0, 0], tR: [.15, .8, .7, 1, 0, 0], gL: .05, gR: .05, tawa: .5, condong: .06 }; },
  tawaPerut: () => ({ L: [.05, 1.10, .20], tL: [-1, 0, .1, 0, 0, -1], gL: .25, R: [-.24, 1.02, .05], sR: [-1, -.15, -.55], gR: .5, tawa: 1, condong: -.05, angguk: -.12 })
};
export const gabung = (...o) => Object.assign({}, ...o);

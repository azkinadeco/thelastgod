// Dioz umur 5 tahun: badan anak sungguhan dari blender/build_kecil.py, memakai Body yang sama dengan Arden dan Liora (ekspresi, tatapan, gestur). Hanya untuk adegan cerita.
import * as THREE from 'three';
import { Body } from './foes.js';
import { tilt } from './motion.js';
import { Gestur } from './gestur.js';

const F = 1.255, KEPALA = 1.17, KAKI = .88; // F: satuan gestur memakai tinggi orang dewasa (1,80 / 1,434 m); kepala lebih besar dan kaki lebih pendek = umur 5
export class Kecil {
  constructor(scene, A, hairT) {
    const b = this.badan = new Body(scene, A, { scale: 1, hairT }), B = this.b = b.bones; this.root = b.root; b.footOn = false; this.gest = new Gestur(B, b.root, 3); this.gest.satuan = 1 / F; this.senyum = 0; this.tawa = 0; this.nod = 0; this.X = new THREE.Vector3(); this.P = new THREE.Vector3(); this.dt = this.face = 0;
    this.kaki = ['CalfL', 'CalfR', 'FootL', 'FootR'].map((n) => [B[n], B[n].position.clone().multiplyScalar(KAKI)]); this.turun = 0; b.show(true); b.root.visible = false; this.ukur();
    b.arms = () => { B.Head.scale.setScalar(KEPALA); for (const [o, p] of this.kaki) o.position.copy(p); b.root.updateMatrixWorld(true); if (this.nod) tilt(B.Head, this.X.set(Math.cos(this.face), 0, -Math.sin(this.face)), this.nod); if (this.gest.g.aktif) this.gest.apply(this.dt, this.face); };
    for (let i = 0; i < 4; i++) this.update(1 / 30, 0, new THREE.Vector3(), 0); this.turun = Math.min(...['FootL', 'FootR'].map((n) => this.X.setFromMatrixPosition(B[n].matrixWorld).y)) / this.s - .08; // telapak tepat di tanah
  }
  ukur(k = 1) { const s = this.s = .595 * F * k; this.root.scale.setScalar(s); this.badan.scale = s; } // k = 1: umur 5; lebih kecil = lebih muda
  update(dt, v, p, face, nod = 0, look = null) { this.dt = dt; this.face = face; this.nod = nod; this.badan.face.set({ senyum: this.senyum, tawa: this.tawa }); this.P.copy(p).y -= this.turun * this.s; this.badan.pose(dt, this.P, face, v, look, this.P.y); }
}

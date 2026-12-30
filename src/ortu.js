// Arden dan Liora: badan, baju desa, dan pakaian dewa dari blender/build_keluarga.py; tampilannya di foes.js (LOOK.arden, LOOK.liora).
import * as THREE from 'three';
import { Body } from './foes.js';
import { height } from './terrain.js';
import { Gestur } from './gestur.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), T = Q();
function pedangDewa() { // pusat genggaman di titik nol, bilah ke +y, mata ke +z
  const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0xdfe6f2, metalness: 1, roughness: .18, emissive: 0xffc870, emissiveIntensity: .07, flatShading: true }), au = new THREE.MeshStandardMaterial({ color: 0xd39a3a, metalness: 1, roughness: .28 }), kl = new THREE.MeshStandardMaterial({ color: 0x1c2748, roughness: .8 }), add = (geo, m, y, r = 0) => { const x = new THREE.Mesh(geo, m); x.position.y = y; x.rotation.x = r; g.add(x); return x; };
  add(new THREE.CylinderGeometry(.020, .027, .92, 4).scale(.30, 1, 1.05), st, .60).castShadow = true; add(new THREE.ConeGeometry(.020, .16, 4).scale(.30, 1, 1.05), st, 1.14); add(new THREE.CylinderGeometry(.016, .018, .24, 8), kl, 0); add(new THREE.SphereGeometry(.028, 12, 8), au, -.14); add(new THREE.SphereGeometry(.032, 12, 8).scale(.8, 1, 1), au, .135);
  for (const s of [1, -1]) add(new THREE.ConeGeometry(.024, .17, 6).translate(0, .085, 0), au, .13, s * 1.25); return g;
}
export class Ortu {
  constructor(scene, A, arden, low, hairT) {
    const b = this.b = new Body(scene, A, { scale: arden ? 1.02 : 1, hairT }); this.A = A; this.arden = arden; this.pos = V(); this.goal = V(); this.face = this.gf = 0; this.v = 0; this.max = 1.4; this.up = 0; this.buka = this.mau = 0; this.ph = arden ? 0 : 1.7; this.on = false; this.w = []; this.dewa = null;
    if (low) for (const k in b.parts) if (/logam|emas|bulu|permata|halo|korset/.test(k)) b.parts[k].castShadow = false; b.root.updateMatrixWorld(true); this.bulu = b.parts.dewa_bulu;
    for (const h of ['L', 'R']) for (const i of [0, 1]) { const o = b.bones[`S${h}${i}`], p = o.parent.getWorldQuaternion(Q()).invert(); this.w.push({ b: o, r: o.quaternion.clone(), ax: V(0, 0, 1).applyQuaternion(p), ay: V(0, 1, 0).applyQuaternion(p), s: h === 'L' ? 1 : -1, i }); }
    const B = b.bones; this.gest = new Gestur(B, b.root, arden ? 1 : 2); this.dt = 0; b.arms = () => this.gest.apply(this.dt, this.face); // gestur menumpang di atas klip
    if (arden) { this.sw = pedangDewa(); this.sw.visible = false; B.Sword.add(this.sw); this.sw.scale.setScalar(1 / B.Sword.getWorldScale(V()).x); }
    { const m = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: .7 }), s = this.sendok = new THREE.Group(), g = new THREE.CylinderGeometry(.005, .006, .17, 6); s.add(new THREE.Mesh(g, m)); const k = new THREE.Mesh(new THREE.SphereGeometry(.017, 10, 8).scale(1, 1.35, .45), m); k.position.y = .095; s.add(k); s.position.y = .03; s.visible = false; B.Sword.add(s); s.scale.setScalar(1 / B.Sword.getWorldScale(V()).x); }
    this.wujud(false);
  }
  wujud(dewa) { // false = baju desa, true = pakaian dewa bersayap
    if (dewa === this.dewa) return; this.dewa = dewa; const P = this.b.parts, m = this.b.mats.body, t = this.A.t; for (const k in P) if (/^(desa|dewa)_/.test(k)) P[k].visible = k.startsWith(dewa ? 'dewa_' : 'desa_'); m.map = dewa ? t.dewa : t.body; m.normalMap = dewa ? t.dewaN : t.bodyN; m.roughnessMap = m.metalnessMap = dewa ? t.dewaM : t.bodyM;
    const h = this.b.mats.halo; h.emissiveIntensity = dewa ? 3.2 : .75; h.color.setHex(0xffcf7a); // di rumah ringnya berpendar emas lembut
  }
  show(x) { if (x !== this.on) { this.on = x; this.b.show(x); } }
  taruh(p, f, { set = 'std', up = 0, buka = 0, pedang = false, dewa = false } = {}) { this.pos.copy(p); this.goal.copy(p); this.face = this.gf = f; this.v = 0; this.up = up; this.buka = this.mau = buka; this.wujud(dewa); this.b.set('uHit', 0); const m = this.b.m; m.release(0); m.one = []; m.loco = 1; m.set = set; for (const s in m.sets) m.sw[s] = s === set ? 1 : 0; if (this.sw) this.sw.visible = pedang; this.gest.ke({}).langsung(); this.rasa(dewa ? {} : { senyum: .55 }); this.show(true); }
  rasa(g) { if (this.arden && g.senyum) g = { ...g, senyum: g.senyum * 1.35 }; this.b.face.set(g); }
  gerak(g, r) { this.gest.ke(g); if (r) this.rasa(r); return this; }
  sendi(n, o = V()) { return o.setFromMatrixPosition(this.b.bones[n].matrixWorld); }
  hadap(p) { this.gf = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  ke(p, f, max = 1.4) { this.goal.copy(p); this.gf = f; this.max = max; }
  sampai(r = .3) { return Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z) < r; }
  serang(n) { this.b.m.play(n, .16); }
  bicara(d) { this.b.face.talk = d; }
  update(dt, look) {
    if (!this.on) return; const p = this.pos, dx = this.goal.x - p.x, dz = this.goal.z - p.z, d = Math.hypot(dx, dz), m = this.b.m, go = d > .05 ? Math.min(this.max, .35 + d * 1.6) : 0; this.v += (go - this.v) * (1 - Math.exp(-dt * 6)); if (!go && this.v < .03) this.v = 0;
    if (d > .02) { const s = Math.min(d, this.v * dt); p.x += dx / d * s; p.z += dz / d * s; } const f = d > .25 ? Math.atan2(dx, dz) : this.gf; this.face += wrap(f - this.face) * (1 - Math.exp(-dt * 5)); if (m.cur && m.done(.12)) m.release(.3);
    this.buka += (this.mau - this.buka) * (1 - Math.exp(-dt * 3.2)); const k = this.buka, e = k * k * (3 - 2 * k), fly = this.up > .5 ? 1 : 0; this.ph += dt * (fly ? 5.2 : 1.5 + e * .8); if (this.bulu) this.bulu.morphTargetInfluences[0] = e;
    for (const w of this.w) { const a = Math.sin(this.ph - w.i * .9) * (.018 + e * (fly ? .30 : .07)) + e * (w.i ? 0 : .10), y = e * (w.i ? .10 : .16) * (fly ? .4 : 1); w.b.quaternion.setFromAxisAngle(w.ax, a * w.s).multiply(T.setFromAxisAngle(w.ay, y * w.s)).multiply(w.r); }
    p.y = height(p.x, p.z) + this.up + (fly ? Math.sin(this.ph) * .12 : 0); this.dt = dt; this.b.footOn = !this.up && m.set !== 'duduk' && this.gest.x.jongkok < .02; this.b.pose(dt, p, this.face, this.v, look, p.y);
  }
}

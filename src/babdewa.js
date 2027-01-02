// Bab para dewa (?bab=11 sampai ?bab=21): satu susunan cerita di src/dewa/<nama>.js dijalankan di sini. Dunianya dibuat dunia.js.
// Susunan C = { n, kunci, tema, NAMA, urut: [babak], misi(B): { babak: J }, adegan: { babak: { T, K, lama, zero: [x, z, f], bos: [x, z, f], ke, saat(B, t, at, dt) } }, bos: { kind, x, z, r, julukan }, pasukan: { kind: jumlah }, tamat: [judul, isi, tombol, url] }
import { ISI } from './foes.js';
import * as THREE from 'three';
import { laju } from './tempo.js';
import { nightTint, god, time, SUN } from './atmosphere.js';
import { height, HOME_YAW, setLantai } from './terrain.js';
import { colliders } from './props.js';
import { buatPilar } from './bab1.js';
import { Babak, petak, V, sm, rnd, cari } from './babak.js';
import { Dunia } from './dunia.js';
import { damp, letak } from './motion.js';
import { kartu } from './petualang.js';
import { pilihanAza } from './bab5.js';
import { berikut } from './dewa/daftar.js';

const O = { x: 0, y: 60, z: 0 }, { toW, toL } = petak(O), Y = O.y, a = V(), b = V(); export { toW, toL as lokal };
export class BabDewa extends Babak {
  constructor(G) { // scene, camera, C (susunan), gltf, model { kind: aset }, batu, sun, petals, post, wind, fx, ui, setPrompt, touch, player, combat, hud, level, hairT, pedang, pedangCahaya
    super(); Object.assign(this, G, { toW, toL, Y0: Y }); const C = this.C, T = C.tema, P = this.player, K = this.combat, g = this.root = new THREE.Group(), low = this.level === 'low', H = T.cahaya; this.mode = C.n;
    { const S = this.scene.children; for (let i = 3; i < S.length; i++) { if (S[i] === P.root || S[i] === P.d?.root) break; S[i].visible = false; } S[0].visible = false; if (this.petals) this.petals.m.visible = false; }
    g.position.set(O.x, Y, O.z); g.rotation.y = HOME_YAW; this.scene.add(g); this.D = new Dunia({ akar: g, gltf: this.gltf, batu: this.batu, low, tema: T }); colliders.length = 0; for (const [x, z, r] of this.D.tabrak) { const p = toW(x, z); colliders.push({ x: p.x, z: p.z, r }); }
    const S = Math.sin(HOME_YAW), Q = Math.cos(HOME_YAW); setLantai((x, z) => { const X = x - O.x, Z = z - O.z, u = Q * X - S * Z, v = S * X + Q * Z; return Y + (T.lantai?.(u, v, this.D) ?? this.D.tinggi(u, v)); });
    this.sun.color.setRGB(...H.sun); this.sun.intensity = H.kuat; { const d = H.arah, X = Q * d[0] + S * d[2], Z = -S * d[0] + Q * d[2]; SUN.set(X, d[1], Z).normalize(); } this.pantulan(); this.scene.environmentIntensity = H.env ?? .7; ISI.value.set(...(H.isiTokoh || [0, 0, 0])); this.hemi = new THREE.HemisphereLight(H.langit, H.bumi, H.isi); this.scene.add(this.hemi); this.isi0 = H.isi; this.D.guntur = () => this.wind.drop?.(70 + 30 * Math.random(), 30, 2.4, .22, 'sine');
    for (const n in C.pasukan) for (let i = 0; i < C.pasukan[n]; i++) { const f = K.add(n, this.model[n]); for (const k in f.b.parts) if (!['body', 'hair', 'bulu', 'tulang'].includes(k)) f.b.parts[k].castShadow = false; } this.bos = K.add(C.bos.kind, this.model[C.bos.kind]); this.bos.b.rantai && (this.bos.b.rantai.castShadow = false); if (C.bos.skala) this.bos.b.scale = C.bos.skala;
    this.musuh = P.foes; this.pil = buatPilar(this.scene, 3); this.babak = ''; this.t = 0; this.msgT = 0; this.did = {}; if (T.tuju) this.warnaTuju = T.tuju; this.ui.win = () => {}; this.cine = Object.keys(C.adegan).concat('akhir'); const lama = K.tahan?.bind(K);
    K.tahan = (f) => { if (f !== this.bos || this.babak !== 'bos') return lama?.(f) || false; if (f.hp > 1) return false; f.hp = 1; if (!this.usai) { this.usai = 2.2; K.free(f); f.state = 'stun'; f.t = -99; f.play('Stun', .15, 1); K.zones.length = 0; K.slow = 1.2; P.latch = null; this.ui.boss(0); this.wind.clang(); this.wind.shatter(); } return true; }; { const kena = P.hurt.bind(P); P.hurt = (d, f, h) => kena(d * (C.ringan ?? .72), f, h); } C.siap?.(this); // pukulan diringankan: gelombang bab dewa lebih ramai
  }
  pantulan() { // pantulan benda diambil dari langit dunia ini sendiri, bukan dari langit padang
    const s = new THREE.Scene(), g = new THREE.Group(), m = this.D.kubah.clone(), H = this.C.tema.cahaya; g.rotation.y = HOME_YAW; g.add(m); s.add(g); const l = new THREE.Mesh(new THREE.CircleGeometry(60, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(H.bumi).multiplyScalar(H.pantulBumi ?? .8), side: THREE.DoubleSide })); l.position.y = -2; s.add(l);
    const P = new THREE.PMREMGenerator(this.renderer), r = P.fromScene(s, 0, .1, 200); this.envRT?.dispose(); this.envRT = r; this.scene.environment = r.texture; P.dispose(); l.geometry.dispose(); l.material.dispose();
  }
  get bebas() { return !this.cine.includes(this.babak); }
  get tempur() { return this.babak === 'bos'; }
  jaga(p) { const [x, z] = toL(p), D = this.D, d = D.tepi(x, z); if (d < -.6) return; const e = .4, gx = D.tepi(x + e, z) - D.tepi(x - e, z), gz = D.tepi(x, z + e) - D.tepi(x, z - e), l = Math.hypot(gx, gz) || 1, q = toW(x - gx / l * (d + .6), z - gz / l * (d + .6)); p.x = q.x; p.z = q.z; }
  begin() { document.body.className = 'play cine'; this.wind.start(false); this.post.mOut.uniforms.glitch.value = 0; const P = this.player; P.root.visible = true; P.reset(); this.pedang(); P.lv = this.C.lv ?? 7; P.jejak = 60; this.go(this.C.urut[0]); }
  taruh(x, z, f, st = 'free') { const p = toW(x, z), P = this.player; if (this.sambung && st === 'free' && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 26) { P.state = 'free'; P.mood = P.lookAt = P.latch = null; P.t = 1; P.m.release(.35); if (this.dariCine) { P.yaw = P.face + Math.PI; P.pitch = -.08; P.cam.init = false; } return; } super.taruh(x, z, f, st); }
  sampai() { super.sampai(); const q = this.J?.T[this.jn]; if (q?.W && this.babak === 'lintas') { const D = this.C.tema.jalur, i = D.findIndex((r) => Math.hypot(r[0] - q.x, r[1] - q.z) < 1); if (i >= 0) this.combat.R = Math.min(this.combat.R, D[i][2] - 1.5); q.saat?.(this); } }
  misi(b) { return (this._m ||= this.C.misi(this))[b]; }
  lanjut() { const U = this.C.urut; this.go(U[U.indexOf(this.kini9) + 1] || 'akhir'); }
  go(n) {
    const P = this.player, K = this.combat, C = this.C, cine = this.cine.includes(n), dari = this.babak; this.simpan(C.n, n, C.NAMA); this.kini9 = n; this.t = 0; this.msgT = 0; this.usai = 0; P.arena = null; P.hits.length = 0; this.ui.boss(null); document.body.classList.toggle('cine', cine); document.body.classList.toggle('fight', !cine); this.setPrompt(''); this.ui.until = 0; P.biteEnd?.(); K.zones.length = 0;
    const J = this.misi(n); this.dariCine = this.cine.includes(dari); if (J) { this.sambung = !!dari && dari !== 'akhir'; this.jalanSiap = false; if (this.pt) for (const q of this.pt.L) q.m.visible = false; super.perjalanan({ jaga: true, teman: pilihanAza() === 'maaf', usai: () => this.lanjut(), ...J }); this.sambung = false; return; }
    if (this.pt) for (const q of this.pt.L) q.m.visible = false; /* sinar penunjuk tidak ikut ke adegan */ this.babak = n; K.aza.on = false; K.aza.vis(false); P.boss = n === 'bos'; P.foes = n === 'bos' ? this.musuh : () => [];
    if (n === 'bos') { const q = C.bos; K.clear(); const [x, z, f] = q.zero; super.taruh(x, z, f); K.W = [{ f: [[q.kind, .1, , this.titikW(q.x, q.z)]], say: q.kata || '', ally: pilihanAza() === 'maaf' }]; Object.assign(this.ui, { wave: () => {}, turun: null, intro: () => kartu(q.nama, q.julukan), win: () => {} }); K.begin(toW(q.x, q.z)); this.batas(...q.gelanggang); if (pilihanAza() === 'maaf') { K.aza.vis(true); K.aza.b.set('uGone', 0); K.aza.join(); } P.hp = 100; P.jejak = 100; return; }
    if (n === 'akhir') { document.querySelector('#card').classList.remove('on'); this.tamat(...C.tamat, ...berikut(C.n)); return; }
    const A = C.adegan[n]; this.A = A; K.on = false; K.pend = null; for (const f of K.list) if (f !== this.bos) { f.active = false; f.b.vis(false); } super.taruh(...A.zero, 'cine'); this.Y0 = Y + this.D.tinggi(A.zero[0], A.zero[1]); if (A.bos) this.poseBos(...A.bos); else if (!A.simpanBos) { this.bos.active = false; this.bos.b.vis(false); this.bosOn = false; } P.fight = A.siaga ?? 0; A.mulai?.(this);
  }
  poseBos(x, z, f, up = 0) { const B = this.bos; B.pos.copy(toW(x, z)); B.face = HOME_YAW + f; B.active = false; B.dead = false; this.bosUp = up; this.bosOn = true; B.b.vis(true); B.b.set('uGone', 0); B.b.set('uHit', 0); B.b.m.release(.01); B.b.serang = null; }
  gerakBos(dt) { const B = this.bos; if (!this.bosOn) return; if (B.b.m.cur && B.b.m.done(.12) && !this.tahanB) B.b.m.release(.3); B.pos.y = height(B.pos.x, B.pos.z) + this.bosUp; if (this.bosMood) B.b.face.set(this.bosMood); if ((this.ls || '').startsWith(this.C.bos.nama + ':')) B.b.face.talk = Math.max(B.b.face.talk || 0, .2); B.b.footOn = this.bosUp < .1; B.b.pose(dt, B.pos, B.face, 0, this.bosLihat || a.copy(this.player.pos).setY(this.player.pos.y + 1.6), B.pos.y, B.rm); }
  bingkai(K, t, dt) { // close-up dewa: naikkan bidikan bila kepala atau mahkotanya keluar dari layar
    { let q = K[0]; for (const k of K) if (t >= k[0]) q = k; const w = toW(q[3][0], q[3][2]), m = this.camera.position; if (q[4] <= 44 && Math.hypot(m.x - w.x, m.z - w.z) < 3.8) this.hemi.intensity *= this.isi0 > 2 ? 1.75 : 1.15; } // wajah di bab gelap diberi cahaya isi tambahan
    if (!this.bosOn || !this.bos.b.bones.Head) return; let c = K[0]; for (const q of K) if (t >= q[0]) c = q; const [x, y, z] = c[3], m = this.camera, w = toW(x, z), h = this.sendiBos('Head'), pz = this.player.pos; this.bos.b.root.visible = !(Math.hypot(w.x - pz.x, w.z - pz.z) < .8 && Math.hypot(m.position.x - pz.x, m.position.z - pz.z) < 3 && c[4] < 45); /* bidikan dekat Zero: dewa ada di belakang kamera, senjatanya jangan menutupi lensa */ if (c[4] > 44 || y < 1.3 || Math.hypot(w.x - this.bos.pos.x, w.z - this.bos.pos.z) > .8) return;
    const by = this.Y0 + y, d = Math.hypot(m.position.x - w.x, m.position.y - by, m.position.z - w.z), layar = d * Math.tan(m.fov * Math.PI / 360) * .82; if (d > 4.6) return; const n = Math.max(0, Math.min(1.2, h.y + .32 * this.bos.b.scale - layar * .86 - by)); this.bgk = this.bgkC === c ? this.bgk + (n - this.bgk) * Math.min(1, dt * 4) : n; this.bgkC = c;
    if (this.bgk > .01) { m.position.y += this.bgk * .6; m.lookAt(w.x, by + this.bgk, w.z); } }
  sendiBos(n, o = V()) { return letak(this.bos.b.bones[n], o); }
  ulang() { this.usai = 0; this.combat.retry(); const q = this.C.bos; super.taruh(...q.zero); this.batas(...q.gelanggang); this.player.jejak = Math.max(60, this.player.jejak); }
  act(k) { if (k === 'Enter' && this.t > .5 && this.cine.includes(this.babak) && this.babak !== 'akhir') this.lanjut(); }
  jalanLatar(dt) { this.umum(dt); }
  umum(dt) { this.D.update(dt, this.camera); if (this.hemi) this.hemi.intensity = this.isi0; this.C.umum?.(this, dt); }
  mood() { const H = this.C.tema.cahaya, k = this.C.redup?.(this) ?? 1; nightTint.setRGB(H.kabut[0] * k, H.kabut[1] * k, H.kabut[2] * k); god.value = 0; this.scene.fog.density = H.tebal; this.post.mOut.uniforms.expo.value = H.expo; }
  update(dt0, keys) {
    if (this.babak === 'lintas') { this.jalan(dt0, keys); return; }
    const P = this.player, K = this.combat, U = this.post.mOut.uniforms, n = this.babak, dt = n === 'bos' ? K.scale(dt0) : dt0, t0 = this.t; time.value += dt - dt0; this.t += dt * laju(); const t = this.t, at = (x) => t0 < x && t >= x; let s = ''; if (this.msgT > 0) { this.msgT -= dt0; s = this.msg; } if (n === 'bos' && this.ui.until > 0) { this.ui.until -= dt0; if (!s) s = this.ui.last || ''; } this.umum(dt); this.pedangCahaya?.(dt);
    if (n === 'bos') { U.fade.value = 1; if (this.usai > 0) { this.usai -= dt0; if (this.usai <= 0) return this.lanjut(); } K.update(dt); this.main(dt, keys); this.hud(dt); }
    else if (n === 'akhir') { P.pose(dt); K.fx.update(dt); }
    else { const A = this.A; s = cari(A.T, t); U.fade.value = sm(0, A.buka ?? 1, t) * (1 - sm(A.lama - 1, A.lama, t) * (A.tutup ?? 1)); P.mood = null; this.bosMood = null; A.saat?.(this, t, at, dt); P.pose(dt); A.sesudah?.(this, t, dt); this.gerakBos(dt); this.adegan(A.K, t); this.bingkai(A.K, t, dt); this.camera.position.y = Math.max(this.camera.position.y, height(this.camera.position.x, this.camera.position.z) + .35); this.adegan2?.(t); K.update0(dt); if (t > A.lama) return this.lanjut(); }
    if (s !== this.ls) { this.ls = s; if (s.startsWith('Zero')) P.d.face.talk = Math.min(3.4, s.length * .055); } this.wind.update(P.vel.length(), P.bob * 1.4); this.mood(dt); if (this.ui.last !== s) this.ui.sub(this.ui.last = s);
  }
}
export { V, sm, rnd, damp, height, letak, kartu, pilihanAza };

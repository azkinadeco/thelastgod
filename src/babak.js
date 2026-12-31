// Dasar bersama untuk bab yang memakai Zero dewasa (Bab 2 dan 3): menaruh pemain, kamera adegan, catatan teks, kilat cahaya. Turunannya memberi this.toW, this.toL, this.Y0.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { height, HOME_YAW } from './terrain.js';
import { damp, wrap } from './motion.js';
import { pelan, baca } from './tempo.js';
import { Petualang, kartu, hiasan, pangkas } from './petualang.js';
import { colliders } from './props.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a), cari = (L, t) => { const l = L.find((q) => t > q[0] && t < q[1]); pelan(l, l?.[0], l?.[1], l?.[2]); return l?.[2] || ''; };
const S = Math.sin(HOME_YAW), C = Math.cos(HOME_YAW);
export const petak = (O) => ({ toW: (x, z, y = 0) => { const X = O.x + C * x + S * z, Z = O.z - S * x + C * z; return V(X, height(X, Z) + y, Z); }, toL: (p) => { const X = p.x - O.x, Z = p.z - O.z; return [C * X - S * Z, S * X + C * Z]; } }); // koordinat lokal bab ke dunia
const KUNCI = 'tlg_bab'; export const simpanan = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
export class Babak {
  simpan(n, b, titik) { try { if (b === 'akhir') localStorage.removeItem(KUNCI); else if (titik[b]) localStorage.setItem(KUNCI, JSON.stringify({ n, b, nama: titik[b] })); } catch { /* mode privat: main tanpa simpan */ } } // titik lanjut di tengah bab
  get pos() { return this.player.pos; }
  taruh(x, z, f, st = 'free') { const P = this.player; P.pos.copy(this.toW(x, z)); P.face = HOME_YAW + f; P.yaw = P.face + Math.PI; P.pitch = -.08; P.vel.set(0, 0); P.state = st; P.t = 1; P.cam.init = false; P.mood = P.lookAt = P.latch = null; P.m.release(.01); }
  batas(x, z, r) { const p = this.toW(x, z), P = this.player; P.arena = { x: p.x, z: p.z, r }; this.combat.c = p; this.combat.R = r; }
  note(s, d) { this.msg = s; this.msgT = Math.max(d, baca(s)); }
  look() {}
  near(x, z, r) { const p = this.toW(x, z); return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < r; }
  sinar(x, z, w = 5, dunia = false) { const q = this.pil.find((p) => p.t < 0) || this.pil[0], P = this.player; q.t = 0; q.m.position.copy(dunia ? V(x, height(x, z), z) : this.toW(x, z)); q.m.material.uniforms.w.value = w; q.m.visible = true; q.far = false; this.wind.slam(); P.cam.shake = Math.max(P.cam.shake, .35); this.fx.ring(q.m.position, w * 1.1, [4, 2.4, .8], .8); this.fx.burst(q.m.position, 40, 7, [4, 2.2, .7], .10, 1.1); return q.m.position; }
  kilat(dt) { let fl = 0; for (const p of this.pil) if (p.t >= 0) { p.t += dt; p.k.value = sm(0, .08, p.t) * (1 - sm(.6, 1.5, p.t)) * 1.4; fl += p.k.value * .4; if (p.t > 1.5) { p.t = -1; p.m.visible = false; } } return Math.min(1.2, fl); }
  adegan(K, t) { let c = K[0], i = 0; K.forEach((q, j) => { if (t >= q[0]) { c = q; i = j; } }); const nx = K[i + 1]?.[0] ?? c[0] + 7, k = Math.min(1, (t - c[0]) / (nx - c[0])), l = (j) => c[1][j] + (c[2][j] - c[1][j]) * k, a = this.toW(l(0), l(2)), b = this.toW(c[3][0], c[3][2]), m = this.camera, P = this.player, s = P.cam.shake *= .93, T = time.value; m.position.set(a.x, Math.max(this.Y0 + l(1), a.y + .2), a.z); m.lookAt(b.x, this.Y0 + c[3][1] + Math.sin(T * 41) * s * .1, b.z); m.rotation.z += Math.sin(T * 37) * s * .03; if (m.fov !== c[4]) { m.fov = c[4]; m.updateProjectionMatrix(); } } // [detik, dari, ke, sasaran, fov]
  main(dt, keys) { // pemain memegang kendali
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), P = this.player; P.update(dt, keys, { f, s, run: keys.ShiftLeft || keys.ShiftRight || (P.armed && this.touch) }); if (this.babak !== 'lintas' || this.J.jaga) this.jaga?.(P.pos); P.camera(dt, this.camera, this.camera.aspect);
  }
  // Perjalanan: Zero berjalan ke beberapa titik di luar gelanggang bab. J = { mulai: [x, z, hadap], hias: [[nama, x, z, putar]], T: [{ x, z, r, nama, kata: [teks], W: gelombang musuh, hp: { jenis: hp } }], temuan, teman, usai() }. Koordinat lokal bab.
  siapJalan(J) { // hiasan, petunjuk arah, dan temuan ditaruh sejak layar judul supaya tidak macet setelah Mulai
    if (this.jalanSiap) return; this.jalanSiap = true; const P = this.player, al = this.alat; if (J.hias && al?.gltf) { hiasan(this.scene, al.gltf, J.hias.map(([n, x, z, r = 0]) => { const p = this.toW(x, z); return [n, p.x, p.z, r + HOME_YAW]; }), al.batu); const Q = []; for (const [n, x, z] of J.hias) { const p = this.toW(x, z); if (n === 'kolam') { Q.push([p, 4.6, 4.9, 0], [p, 5.3, 8, .1]); colliders.push({ x: p.x, z: p.z, r: 3.9 }); } else Q.push([p, 5, 13, .25]); } pangkas(al.dataTex, Q); } this.pt ||= new Petualang(this.scene, P); if (this.warnaTuju) this.pt.m.material.uniforms.c.value.set(...this.warnaTuju); if (J.temuan) this.pt.temuan(J.temuan.map((q) => ({ ...this.titikW(q.x, q.z), ...q, ...this.titikW(q.x, q.z) }))); this.pt.berhenti(); this.pt.update(0, this.camera, false);
  }
  perjalanan(J) {
    this.J = J; this.babak = 'lintas'; this.t = 0; const P = this.player, K = this.combat; document.body.classList.remove('cine'); document.body.classList.add('fight'); this.setPrompt(''); P.root.visible = true;
    this.siapJalan(J);
    this.taruh(...J.mulai); P.arena = null; P.boss = false; P.foes = () => K.list.filter((f) => f.active && !f.dead && f.state !== 'in'); this.lamaUI = { win: this.ui.win, wave: this.ui.wave, intro: this.ui.intro, turun: this.ui.turun, W: K.W }; Object.assign(this.ui, { wave: () => {}, turun: null, intro: (f) => kartu(...(J.kartu?.[f.kind] || [f.k.boss, ''])), win: () => this.maju() }); if (J.teman) { K.aza.on = false; K.aza.vis(true); K.aza.b.set('uGone', 0); K.aza.join(); } this.jn = -1; this.maju();
  }
  titikW(x, z) { const p = this.toW(x, z); return { x: p.x, z: p.z }; }
  maju() { // titik berikutnya, atau selesai
    const J = this.J, K = this.combat, P = this.player, lalu = J.T[this.jn]; K.on = false; K.pend = null; P.arena = null; P.boss = false; P.lock = null; if (lalu?.W) { P.hp = 100; P.jejak = Math.max(60, P.jejak); lalu.menang?.(); } const q = J.T[++this.jn]; if (!q) { this.pt.berhenti(); this.pt.update(0, this.camera, false); Object.assign(this.ui, { win: this.lamaUI.win, wave: this.lamaUI.wave, intro: this.lamaUI.intro, turun: this.lamaUI.turun }); K.W = this.lamaUI.W; K.wave = 0; this.wind.boss(false); this.ui.until = 0; this.setPrompt(''); K.aza.leave(); return J.usai(); }
    const p = this.toW(q.x, q.z); this.pt.ke(p.x, p.z, q.nama, q.r); this.baris = [...(q.kata || [])]; this.kini = ''; this.bt = .5;
  }
  sampai() { const q = this.J.T[this.jn], K = this.combat; if (!q.W) return this.maju(); const c = this.toW(q.x, q.z); K.W = q.W.map((w) => ({ ...w, ally: w.ally ?? !!this.J.teman, f: w.f.map(([k, t, x, z]) => [k, t, , this.titikW(x, z)]) })); for (const k in q.hp || {}) for (const f of K.list) if (f.kind === k) f.k.hp = q.hp[k]; this.kini = ''; this.baris = []; this.arR = q.r + 3; K.begin(c); K.R = this.arR; this.player.arena.r = this.arR; }
  lewati() { this.jn = this.J.T.length - 1; this.combat.clear(); this.maju(); } // alat uji: langsung ke babak pertama
  ulangJalan() { const K = this.combat; K.retry(); this.player.arena = { x: K.c.x, z: K.c.z, r: this.arR }; }
  actJalan(k) { if (k !== 'KeyE' || this.combat.on) return; const q = this.pt.periksa(); if (q) { this.player.hp = 100; this.player.jejak = Math.min(100, this.player.jejak + 30); this.baris = [...q.baca, ...this.baris]; this.kini = ''; this.bt = 0; } }
  jalan(dt0, keys) { // satu bingkai perjalanan; dipanggil di awal update() tiap bab
    const K = this.combat, P = this.player, dt = K.scale(dt0); time.value += dt - dt0; this.t += dt; const U = this.post.mOut.uniforms; U.fade.value = sm(0, 1.6, this.t) * (this.keluar1 ?? 1); this.pedangCahaya?.(dt); if (K.on) K.update(dt); else K.update0(dt); if (this.babak !== 'lintas') return; this.main(dt, keys); this.hud(dt); this.pt.update(dt, this.camera, !K.on); let s = '';
    if (K.on) { if (this.ui.until > 0) { this.ui.until -= dt0; s = this.ui.last; } } else { const e = this.pt.dekat; this.setPrompt(e ? (this.touch ? 'Periksa ' : 'Tekan E: periksa ') + e.nama : ''); if (this.kini) { this.bt -= dt; if (this.bt <= 0) { this.kini = ''; this.bt = .7; } } else if (this.baris.length && (this.bt -= dt) <= 0) { this.kini = this.baris.shift(); this.bt = Math.max(2.8, baca(this.kini) + .4); } s = this.kini || ''; if (this.pt.jarak < this.pt.t.r) { this.sampai(); if (this.babak !== 'lintas') return; } }
    if (s !== this.ls) { this.ls = s; if (s.startsWith('Zero')) P.d.face.talk = Math.min(3.4, s.length * .055); if (s.startsWith('Azazela') && K.aza.b.face) K.aza.b.face.talk = Math.min(3.4, s.length * .055); } this.jalanLatar?.(dt); this.wind.update(P.vel.length(), P.bob * 1.4); this.mood?.(dt); if (this.ui.last !== s) this.ui.sub(this.ui.last = s);
  }
  hadap(p, dt, k = 5) { const P = this.player; P.face += wrap(Math.atan2(p.x - P.pos.x, p.z - P.pos.z) - P.face) * damp(k, dt); }
  tamat(judul, isi, tombol, url) { this.post.mOut.uniforms.fade.value = 0; this.ui.sub(this.ui.last = ''); document.exitPointerLock?.(); const e = document.querySelector('#end'); e.querySelector('h1').textContent = judul; e.querySelector('p').textContent = isi; const m = document.querySelector('#more'); m.textContent = tombol; m.onclick = () => { location.href = url; }; document.body.classList.add('end'); const lagi = /bab=|ke=/.test(url); if (lagi) setTimeout(() => { if (document.body.classList.contains('end')) location.href = url + '&terus'; }, 9000); m.onclick = () => { location.href = lagi ? url + '&terus' : url; }; } // lanjut sendiri setelah sempat dibaca
}

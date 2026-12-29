// Petualangan di padang sesudah Dioz menggenggam Void Sword: kolam slime -> sarang Gumi -> rumah lama dan makam -> kuburan pedang (Svormentis) -> laut.
// Berkas ini memegang tujuan, tempat, dan teksnya. Fase permainan (jalan, fight, meet) tetap milik main.js.
import * as THREE from 'three';
import { height, HOME, HOME_YAW, SITUS } from './terrain.js';
import { colliders } from './props.js';
import { baca } from './tempo.js';
import { Petualang, kartu, hiasan, pangkas } from './petualang.js';

const S = Math.sin(HOME_YAW), C = Math.cos(HOME_YAW), rumah = (x, z) => ({ x: HOME.x + C * x + S * z, z: HOME.z - S * x + C * z }), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const { kolam: A, sarang: B, kubur: D } = SITUS, MAKAM = rumah(-7.4, 6.4), LAUT = { x: 27, z: 21 };
export const NAMA = ['Kolam di lembah', 'Sarang Gumi Wolf', 'Rumah yang terbakar', 'Kuburan pedang', 'Jalan ke laut'];
const di = (o, x, z) => ({ x: o.x + x, z: o.z + z });
const TAHAP = [
  { ke: A, r: 13, nama: 'Kolam di lembah', jalan: ['Void Sword: Jubah itu kubuat dari bayanganku. Selama kau memakainya, para dewa susah menemukanmu.', 'Dioz: Rumah orang tuaku ada di sekitar sini. Aku mau ke sana dulu.', 'Void Sword: Boleh. Tapi dua puluh tahun aku tidak makan, dan rahangku kaku. Ada kolam di lembah itu. Kita sarapan dulu.'],
    W: [{ f: [['slime', .2, , di(A, 2, 5.6)], ['slime', .7, , di(A, -3, 6.2)]], say: 'Void Sword: Itu slime. Lemah, cocok untuk latihan. Klik kiri untuk menebas.' }, { f: [['slime', .2, , di(A, 5.6, 2)], ['slime', .5, , di(A, -5.8, 1)], ['slime', 1.4, , di(A, 0, 7)], ['slime', 2.2, , di(A, 4, -6)]], say: 'Void Sword: Rahangku mulai lentur! Tahan R, lepaskan saat mulutku besar. Gigit mereka!', saat: 'gigit' }] },
  { ke: B, r: 14, nama: 'Jalan kaki bukit', jalan: ['Void Sword: Enak! Rasanya seperti agar-agar basi.', 'Dioz: Itu bukit di belakang rumahku. Dulu Ayah melarangku ke sana sendirian.', 'Void Sword: Ayahmu benar. Dengar lolongan itu? Kawanan Gumi Wolf tinggal di sana.'],
    W: [{ f: [['gumi', .3, , di(B, 0, -4)]], say: 'Void Sword: Gumi Wolf! Serangannya cepat, menghindarlah dengan Spasi.' }, { f: [['gumi', .3, , di(B, -6, 4)], ['gumi', 2.6, , di(B, 6, -4)]], say: 'Dioz: Pasangannya datang. Dan yang ini lebih marah.' }] },
  { ke: rumah(0, 9.5), r: 5, nama: 'Rumah lama', jalan: ['Dioz: Kakiku terasa ringan sekali.', 'Void Sword: Aku menelan kelincahan mereka, lalu kubagi denganmu. Begitulah caraku makan.', 'Dioz: Cerobong itu... itu rumahku.'] },
  { ke: D, r: 15, nama: 'Kuburan pedang', jalan: ['Void Sword: Dulu tentara manusia melawan para dewa di sana. Semuanya kalah, tinggal pedangnya.', 'Dioz: Jejak kaki itu masuk ke sana. Orangnya pasti belum jauh.', 'Void Sword: Hati-hati. Pedang di tempat itu makin tahun makin sedikit. Ada yang memakannya.'],
    W: [{ f: [['svor', .4, , di(D, 0, -4)]], say: 'Void Sword: Svormentis! Ia menelan pedang musuhnya. Jangan sampai aku ditelan juga.', saat: 'sirenna' }] },
  { ke: LAUT, r: 4, nama: 'Laut di balik bukit', jalan: ['Azazela: Laut ada di arah matahari. Rantai emas itu ada di Pelabuhan Karam.', 'Dioz: Kalau Void Sword bisa menggigit rantai di sana, rantai naga juga bisa.', 'Void Sword: Emas dewa. Belum pernah kucoba. Aku jadi lapar lagi.', 'Azazela: Mereka pasti senang kau pulang, Dioz. Ibumu selalu yakin kau selamat.'] },
];
const T_MAKAM = [[1.2, 4.4, 'Dioz: Dua makam. Namanya... Arden. Liora.'], [5.4, 9, 'Dioz: Malam itu tidak ada siapa-siapa lagi di sini. Jadi siapa yang mengubur mereka?'], [10, 13.4, 'Void Sword: Bunganya masih basah. Baru tadi pagi ada yang ke sini.'], [14.4, 17.6, 'Dioz: Ayah, Ibu. Aku pulang. Maaf, lama sekali.'], [19, 23.2, 'Dioz: Varkas bertanya sampai kapan aku mau lari. Sampai hari ini saja.'], [24.2, 28, 'Void Sword: Ada jejak kaki, ringan, seperti orang bersayap. Arahnya ke kuburan pedang.']];
const TEMU = [ // sesudah keluar dari celah: benda yang bisa diperiksa, tidak wajib
  { ...rumah(3.4, 6.9), y: .9, nama: 'meja makan', baca: ['Meja makan kami. Kursi kecilku masih ada di bawahnya.', 'Ibu selalu menaruh supku di sebelah sini supaya cepat dingin.'] },
  { ...rumah(-1.2, .4), y: .6, nama: 'mainan kayu yang hangus', baca: ['Pedang kayu buatan Ayah. Tinggal setengah.', 'Void Sword: Pedang pertamamu? Aku tidak cemburu. Sedikit saja.'] },
  { ...di(A, -4.4, 3.4), y: .7, nama: 'tas kulit di tepi kolam', baca: ['Tas pemburu dewa. Isinya gambar wajahku, dan harga yang sangat mahal.', 'Void Sword: Pemiliknya sudah jadi slime. Kita aman untuk sementara.'] },
  { ...di(B, 3.6, 4.4), y: .6, nama: 'tengkorak besar', baca: ['Tulang sebesar ini bukan rusa. Ada bekas rantai di lehernya.', 'Void Sword: Anak naga. Para dewa merantai semua naga, lalu membuang yang mati.'] },
  { ...di(D, -9.4, 4.4), y: 1.1, nama: 'pedang berukir', baca: ['Terukir di bilahnya: Untuk anakku, supaya ia tidak perlu berperang.', 'Dioz: Yang menulis ini pasti kalah juga. Kali ini tidak.'] },
  { x: -1.7, z: -2.6, y: .9, nama: 'bagasi mobil', hadiah: 'baju', baca: ['Kaos hitam dan jeans biruku. Baju yang kupakai waktu jatuh ke dunia ini.', 'Void Sword: Kulepas waktu jubahku menyelimutimu, lalu kulipat rapi. Pakai saja kalau kau rindu rumah.'] },
  { x: 1.9, z: 1.6, y: .95, nama: 'HP di kursi mobil', baca: ['Layarnya retak, tapi masih menyala. Satu panggilan tak terjawab: Ibu.', 'Dioz: Nanti aku telepon balik, Bu. Sekarang aku tahu jalannya.'], nanti: 4 },
];
export const K_MAKAM = [[0, [-3.0, 1.5, 11.4], [-3.9, 1.5, 10.8], [-7.4, .7, 4.4], 42], [5, [-9.9, 1.5, 4.9], [-9.7, 1.55, 5.0], [-7.2, 1.5, 6.4], 30], [10, [-6.0, .7, 5.9], [-6.2, .6, 5.6], [-7.0, .35, 4.6], 30], [14, [-9.6, 1.5, 6.9], [-9.2, 1.55, 6.8], [-7.2, 1.25, 6.2], 34], [18.6, [-6.75, 1.70, 5.2], [-6.95, 1.68, 5.35], [-7.4, 1.64, 6.4], 28], [23.8, [-4.4, 2.6, 10.6], [-3.4, 3.4, 12.4], [-9, .8, 1], 48]];

export class Padang {
  constructor(G) { // scene, camera, gltf, player, combat, grass, dataTex, ui, wind, post, setPrompt, touch, fase(nama), aza(mulai adegan bicara)
    Object.assign(this, G); this.i = -1; this.msg = []; this.mt = 0; this.sel = 0; this.pt = new Petualang(this.scene, this.player); hiasan(this.scene, this.gltf, [['puing', HOME.x, HOME.z, HOME_YAW], ['kolam', A.x, A.z, 0], ['sarang', B.x, B.z, 2.6], ['kubur', D.x, D.z, .4]], this.batu);
    const col = (x, z, r) => { const p = rumah(x, z); colliders.push({ x: p.x, z: p.z, r }); }; for (let x = -3.8; x < 3.9; x += .5) { if (Math.abs(x - .3) > .9) col(x, 2.7, .3); col(x, -2.7, .3); } for (let z = -2.4; z < 2.5; z += .5) { col(-3.8, z, .3); col(3.8, z, .3); } col(4.35, -.5, .75); col(3.4, 7, .95); col(-8.15, 4, .75); col(-6.65, 4, .75); colliders.push({ x: A.x, z: A.z, r: 3.9 }, { x: B.x - 1.4, z: B.z - 1.4, r: 1.9 }, { x: B.x + .6, z: B.z - 2.6, r: 1.8 }); this.bersih();
  }
  bersih() { // rumput pendek di tempat singgah, kosong di dalam puing dan kolam
    pangkas(this.dataTex, [[A, 4.6, 4.9, 0], [A, 5.3, 8, .10], [B, 4.4, 9, .28], [D, 9, 15, .22]], (X, Z, g) => { const hx = X - HOME.x, hz = Z - HOME.z; if (hx * hx + hz * hz > 330) return g; const x = C * hx - S * hz, z = S * hx + C * hz; g = Math.min(g, .34 + .66 * sm(12, 17, Math.hypot(x, z - 2))); if (Math.abs(x) < 4.4 && Math.abs(z) < 3.4) g = Math.min(g, .10); if (Math.hypot(x + 7.4, z - 4.6) < 2.6) g = Math.min(g, .08); return g; });
  }
  bilang(L) { this.msg = [...L]; this.mt = 0; this.kini = ''; }
  pergi(i, diam) { // mulai berjalan ke tahap i
    const q = TAHAP[i], P = this.player; if (this.i < 0) this.pt.temuan(TEMU.filter((x) => !x.nanti)); if (i === 4) this.pt.temuan(TEMU.filter((x) => x.nanti)); this.i = i; this.did = false; P.arena = null; P.boss = false; P.lock = null; this.combat.on = false; this.combat.pend = null; this.pt.ke(q.ke.x, q.ke.z, q.nama, q.r); if (!diam) this.bilang(q.jalan); this.simpan(i); this.kuat(); this.fase('jalan');
  }
  kuat() { const P = this.player, i = this.i; P.kunci = i < 1; P.gesit = i > 1; P.tebas = i > 3 ? 1 : .88; document.body.classList.toggle('polos', P.kunci); } // kekuatan sesuai kemajuan
  mulai() { this.pergi(0); }
  lompat(i) { const q = TAHAP[i], P = this.player, a = i ? TAHAP[i - 1].ke : { x: 20, z: -12 }, d = Math.hypot(q.ke.x - a.x, q.ke.z - a.z), k = Math.min(.7, 1 - 26 / d); P.pos.set(a.x + (q.ke.x - a.x) * k, 0, a.z + (q.ke.z - a.z) * k); P.pos.y = height(P.pos.x, P.pos.z); P.yaw = Math.atan2(P.pos.x - q.ke.x, P.pos.z - q.ke.z); P.face = P.yaw + Math.PI; P.cam.init = false; this.pergi(i); if (i === 4) { this.combat.aza.on = false; this.combat.aza.join(); } }
  tarung() { const q = TAHAP[this.i], K = this.combat; this.msg = []; this.kini = ''; K.c = new THREE.Vector3(q.ke.x, 0, q.ke.z); K.W = q.W; K.tolong = this.i === 3; this.fase('fight'); K.begin(K.c); this.player.arena.r = q.r + 3; }
  gelombang(w) { const s = TAHAP[this.i]?.W?.[w]?.saat; if (s === 'gigit') { this.player.kunci = false; this.player.jejak = 100; document.body.classList.remove('polos'); kartu('Rahang Void', 'Tahan R, lepaskan saat mulutnya besar'); } if (s === 'sirenna') { this.combat.sir.ready = true; this.combat.sir.cd = 0; } }
  menang() { // semua musuh di tempat ini habis
    const P = this.player; P.hp = 100; P.jejak = Math.max(P.jejak, 60); if (this.i === 0) { this.pergi(1); } else if (this.i === 1) { this.pergi(2); kartu('Kaki Serigala', 'Lari lebih kencang, menghindar lebih sering'); } else if (this.i === 3) { kartu('Perut Pedang', 'Tebasan Void Sword bertambah berat'); this.aza(); }
  }
  makam() { const P = this.player, p = rumah(-7.4, 6.35); this.t = 0; this.fase('makam'); document.body.classList.add('cine'); P.state = 'cine'; P.vel.set(0, 0); P.pos.set(p.x, height(p.x, p.z), p.z); P.face = HOME_YAW + Math.PI; P.m.release(.3); P.lookAt = null; this.setPrompt(''); this.pt.berhenti(); }
  usai() { const P = this.player; document.body.classList.remove('cine'); P.state = 'free'; P.mood = P.lookAt = null; P.yaw = P.face + Math.PI; P.cam.init = false; this.pergi(3); }
  kamera(K, t) { let c = K[0], i = 0; K.forEach((q, j) => { if (t >= q[0]) { c = q; i = j; } }); const n = K[i + 1]?.[0] ?? c[0] + 6, k = Math.min(1, (t - c[0]) / (n - c[0])), l = (j) => c[1][j] + (c[2][j] - c[1][j]) * k, y = height(HOME.x, HOME.z), a = rumah(l(0), l(2)), b = rumah(c[3][0], c[3][2]), m = this.camera; m.position.set(a.x, y + l(1), a.z); m.lookAt(b.x, y + c[3][1], b.z); if (m.fov !== c[4]) { m.fov = c[4]; m.updateProjectionMatrix(); } }
  act(c, fase) { if (fase === 'makam') { if (c === 'Enter' && this.t > .5) this.usai(); return true; } if (c !== 'KeyE' || fase !== 'jalan') return false; const q = this.pt.periksa(); if (q) { this.player.hp = 100; this.player.jejak = Math.min(100, this.player.jejak + 30); this.wind.string?.(); this.bilang(q.baca); if (q.hadiah === 'baju') this.baju?.(); return true; } if (this.i === 2 && this.dekatMakam) { this.makam(); return true; } return false; }
  get dekatMakam() { return Math.hypot(MAKAM.x - this.player.pos.x, MAKAM.z - this.player.pos.z) < 3; }
  bicara(dt) { if (this.kini) { this.mt -= dt; if (this.mt <= 0) { this.kini = ''; this.mt = .8; } return this.kini; } if (this.msg.length && (this.mt -= dt) <= 0) { this.kini = this.msg.shift(); this.mt = Math.max(2.8, baca(this.kini) + .4); } return this.kini || ''; }
  update(dt, fase, laju) { // teks yang tampil
    const P = this.player; this.pt.update(dt, this.camera, fase === 'jalan'); if (fase === 'makam') { this.t += dt * laju; const t = this.t; P.mood = t > 18.6 && t < 24 ? { angry: .7 } : t > 14 && t < 18 ? { shock: .2 } : { shock: .1 }; if (t > 29) this.usai(); return T_MAKAM.find((q) => t > q[0] && t < q[1]) || null; }
    if (fase !== 'jalan') return ''; const q = TAHAP[this.i], d = this.pt.jarak, e = this.pt.dekat, E = this.touch ? '' : 'Tekan E: ';
    if (this.i === 2 && !this.did && d < 9) { this.did = true; this.pt.ke(MAKAM.x, MAKAM.z, 'Dua gundukan batu', 2.5); this.bilang(['Dioz: Dinding ini dulu tingginya dua kali badanku.', 'Dioz: Gundukan batu itu apa? Dulu tidak ada.']); }
    this.setPrompt(e ? E + (this.touch ? 'Periksa ' : 'periksa ') + e.nama : this.i === 2 && this.dekatMakam ? E + (this.touch ? 'Lihat makam' : 'lihat makam') : ''); if (q.W && d < q.r - 3) { this.setPrompt(''); this.tarung(); return ''; }
    if (this.i === 4) { const near = sm(34, 6, d); this.post.mOut.uniforms.fade.value = 1 + 5 * sm(9, 3.5, d); if (near > .3 && !this.did) { this.did = true; this.bilang(['Dioz: Bau garam. Dan... kau dengar nyanyian itu?', 'Azazela: Pelabuhan Karam. Tutup telingamu kalau suaranya makin dekat.']); } if (d < 3.4 && !this.habis) { this.habis = true; this.fase('laut'); } }
    return this.bicara(dt);
  }
}

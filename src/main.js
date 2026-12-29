import { jahit } from './busana.js';
import { kartu } from './petualang.js';
import { Padang, NAMA, K_MAKAM } from './padang.js';
import { baca, intip, pelan, laju as jamLaju } from './tempo.js';
import * as THREE from 'three';
import { pasang, ringankan, satukan, rinci } from './rinci.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildSky, followSun, SUN_SKY, SUN_XZ, time, rift } from './atmosphere.js';
import { buildTerrain, dataTexture, noiseTexture, height } from './terrain.js';
import { buildGrass } from './grass.js';
import { buildCar, buildNature, buildLandmarks, buildDust, colliders } from './props.js';
import { buildNihil, NIHIL_POS } from './nihil.js';
import { Player } from './player.js';
import { Combat } from './combat.js';
import { Petals } from './fx.js';
import { loadFoe, loadExtra } from './foes.js';
import { Post } from './post.js';
import { initTouch, isTouch } from './touch.js';
import { Wind } from './audio.js';
import { Prologue } from './prologue.js';
import { Bab1 } from './bab1.js';
import { Musik } from './musik.js';
import { simpanan } from './babak.js';
import { Bab4 } from './bab4.js';
import { Bab5 } from './bab5.js';
import { Bab6 } from './bab6.js';
import { Cthollia } from './cthollia.js';
import { Bab7 } from './bab7.js';
import { Bab8 } from './bab8.js';
import { navigasi } from './pilihan.js';
import { Bab3 } from './bab3.js';
import { Bab2 } from './bab2.js';
import { Kecil } from './dioz_kecil.js';

const PRESET = {
  low: { dpr: .8, msaa: 0, shadow: 1024, shR: 30, grassRange: 66, grassDensity: .62, bloomLevels: 4, rayTaps: 14, trees: 24, rocks: 60, dust: 160, sharp: .25, aniso: 2 },
  medium: { dpr: 1, msaa: 2, shadow: 2048, shR: 38, grassRange: 95, grassDensity: .75, bloomLevels: 5, rayTaps: 24, trees: 48, rocks: 120, dust: 300, sharp: .35, aniso: 4 },
  ultra: { dpr: 2, msaa: 4, shadow: 4096, shR: 55, grassRange: 150, grassDensity: 1.5, bloomLevels: 6, rayTaps: 48, trees: 80, rocks: 200, dust: 600, sharp: .4, aniso: 16 },
};
const qs = new URLSearchParams(location.search), $ = (s) => document.querySelector(s);
const saved = (() => { try { return localStorage.getItem('tlg_q'); } catch { return null; } })();
const BAB = +qs.get('bab') || 0; let bab = null;
// Kartu bab: judul dan rangkuman pendek, supaya pemain selalu tahu kenapa ia ada di sini
const KARTU = [null, ['Bab 1', 'Lima Tahun Terindah', 'Dua puluh lima tahun yang lalu. Dioz membuka mata di dunia bernama Euphoria, bukan sebagai pria dewasa, tetapi sebagai bayi.'],
  ['Bab 2', 'Anak Bandit', 'Masih di ingatan Dioz. Para dewa membunuh Arden dan Liora, orang tuanya di Euphoria. Ia selamat, lalu dibesarkan Halvard, seorang kepala bandit. Dua puluh tahun berlalu.'],
  ['Bab 3', 'Pelabuhan Karam', 'Dioz ingin membalas para dewa dan pulang ke bumi. Untuk naik ke tempat mereka ia butuh naga, tetapi naga diikat rantai emas. Bersama Azazela ia mengikuti jalan pantai, mencari emas pertama untuk digigit Void Sword.'],
  ['Bab 4', 'Langit Bertali', 'Sirenna bebas, dan Void Sword kini sanggup memutus emas dewa. Dioz dan Azazela mendaki ke utara, ke gunung tempat naga terakhir diikat.'],
  ['Bab 5', 'Menara Perak', 'Dewi Matahari kalah. Dragness mengantar Dioz dan Azazela sampai ke halaman Menara Perak, gerbang menuju para dewa. Azazela makin pendiam.'],
  ['Bab 6', 'Dunia yang Dibuang', 'Chronos, dewa waktu dan yang terkuat, menjatuhkan Dioz dari puncak menara. Ia jatuh ke jurang di bawah semua dunia.'],
  ['Bab 7', 'Perang Langit', 'Dioz menolak pulang dan memilih menghentikan para dewa. Tiga bulan perang berlalu, sembilan dewa sudah kalah. Tetapi dunia mulai terasa aneh.'],
  ['Bab 8', 'Kakek', 'Sebelas dewa sudah tiada, dan Azgrath di dalam pedang sudah tunduk. Tinggal Chronos, dewa waktu, kakek Dioz sendiri, yang membunuh ibunya.']][BAB];
if (KARTU) { const h = document.querySelector('#title h1'); h.innerHTML = '<small></small><span></span>'; h.firstChild.textContent = KARTU[0]; h.lastChild.textContent = KARTU[1]; document.querySelector('#title p').textContent = KARTU[2]; }
const level = PRESET[qs.get('q')] ? qs.get('q') : PRESET[saved] ? saved : 'low', q = PRESET[level];
document.querySelectorAll('[data-q]').forEach((b) => { b.classList.toggle('on', b.dataset.q === level); b.onclick = () => { try { localStorage.setItem('tlg_q', b.dataset.q); } catch { /* mode privat */ } if (b.dataset.q !== level) { const u = new URL(location); u.searchParams.delete('q'); location.href = u; } }; });

const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // tonemap dikerjakan Post
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, .08, 4200), post = new Post(renderer, q);
let dustH, scale = 1;
function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, q.dpr) * scale;
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w * d), Math.round(h * d), false); post.size(Math.round(w * d), Math.round(h * d));
  camera.aspect = w / h; camera.updateProjectionMatrix(); if (dustH) dustH.value = h * d;
}
addEventListener('resize', resize);

// ---------- muat ----------
let done = 0; const total = 74, load = { tick: (x) => { done++; $('#bar i').style.width = Math.min(100, done / total * 100) + '%'; return x; } };
const TL = new THREE.TextureLoader(), GL = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
pasang(qs.has('utuh') ? 0 : { low: 1.1, medium: .7 }[level] || 0); { const muat = GL.loadAsync.bind(GL); GL.loadAsync = async (u) => { const g = await muat(u); satukan(g.scene); await ringankan(g.scene); return g; }; } // model otomatis lebih ringan bila jauh (rinci.js)
const tx = (n, srgb, rep = true) => TL.loadAsync(`assets/tex/${n}`).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.aniso; return load.tick(t); });
const gl = (n) => GL.loadAsync(`assets/models/${n}.glb`).then(load.tick);

const keys = {}; let player, combat, padang; const cine = { on: false, shot: null, k: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 50 }, SCENE = { talk: 1, draw: 1, rise: 1, meet: 1, makam: 1, laut: 1, ingat: 1, pulang: 1 };
const wind = new Wind();
let mode = 'intro', t0 = 0, grass, carTick, sun, pro, nihil, prompt = '';
const ui = { sub(s) { const e = $('#sub'); e.textContent = s; e.classList.toggle('on', !!s); }, phone(on) { $('#call').classList.toggle('on', on); },
  say(s, d) { this.sub(s); this.last = s; this.until = Math.max(d, baca(s)); }, boss(k, name) { const e = $('#boss'); if (name) e.querySelector('span').textContent = name; e.classList.toggle('on', k !== null); if (k !== null) e.querySelector('i').style.transform = `scaleX(${Math.max(0, k)})`; },
  hurt() { const e = $('#hurt'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }, dead() { setTimeout(() => { if (player.state === 'dead') { document.body.classList.add('dead'); document.exitPointerLock?.(); } }, 2300); }, win() { if (player.alt) player.swap(null, true); padang.menang(); }, meet(f) { meetStart(f); }, intro(f) { introStart(f); } };
const lock = () => renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
const sunYaw = Math.atan2(-SUN_XZ.x, -SUN_XZ.y); // yaw kamera yang menatap matahari

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = SUN_XZ, off = (al, ac, y) => V(S.x * al - S.y * ac, y, S.y * al + S.x * ac); // sepanjang/menyamping arah matahari
const SHOTS = { // [dari, ke, target, fov]
  car: [off(-8.5, 2.6, 1.5), off(-7.0, 1.2, 1.35), off(2, -.6, 1.1), 42],
  field: [off(-26, -7, 4.6), off(-22, -4, 3.6), off(30, 6, 1.5), 50],
  rift: [off(-9, 6, 1.0), off(-8, 5, 1.2), off(9, -7.5, 5.2), 58],
  grass: [off(-4, 9, .85), off(-2.5, 9, .75), off(12, 6, .9), 45],
  back: [off(9, 3, 1.9), off(8, 4.5, 1.8), off(0, 0, .8), 46],
};
SHOTS.nihil = [V(17.6, 1.35, -5.4), V(17.9, 1.3, -5.7), V(20.4, 1.35, -8.4), 40];
SHOTS.nihil2 = [V(19.1, 1.75, -7.2), V(19.1, 1.75, -7.2), V(20.4, 1.62, -8.4), 38];
const ORDER = ['car', 'field', 'rift', 'grass'];
function shotCam(name, k) {
  const [a, b, tg, fov] = SHOTS[name]; camera.position.lerpVectors(a, b, k); camera.position.y += height(camera.position.x, camera.position.z);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(tg.x, tg.y + height(...(name.startsWith('nihil') ? [tg.x, tg.z] : [0, 0])), tg.z);
}

function walk(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), free = !SCENE[phase] && !intro.f;
  if (free) player.update(dt, keys, { f, s, run: keys.ShiftLeft || keys.ShiftRight || (player.armed && isTouch) }); else player.pose(dt);
  if (cine.shot) { shoot(dt); cine.k = 1; cine.p.copy(camera.position); cine.q.copy(camera.quaternion); cine.f = camera.fov; } else { player.camera(dt, camera, camera.aspect); if (cine.k > 0) { // dari adegan ke kamera main: meluncur, tidak memotong
    cine.k = Math.max(0, cine.k - dt / 1.3); const u = cine.k * cine.k * (3 - 2 * cine.k); camera.position.lerp(cine.p, u); camera.quaternion.slerp(cine.q, u); camera.fov += (cine.f - camera.fov) * u; camera.updateProjectionMatrix(); } }
}
// adegan: [detik, [kanan, atas, depan] kamera awal, akhir, sasaran, fov] relatif terhadap Dioz
// angka ke-6 = 1: dihitung dari kepala Dioz, bukan dari kakinya
const TALKCAM = [[0, [.62, 1.80, -1.0], [.48, 1.78, -.86], [-.1, 1.15, .70], 44], [4.2, [-.52, .02, .80], [-.44, .02, .74], [0, .03, .04], 27, 1], [7.6, [1.10, .98, 1.10], [.90, .96, .98], [0, .94, .48], 40], [12.4, [-.40, -.03, .84], [-.34, -.02, .76], [0, .03, .04], 25, 1], [15.4, [-2.3, 1.1, .9], [-2.1, 1.15, 1.0], [0, 1.2, .3], 42], [19.2, [.80, .90, 1.20], [.62, .92, 1.02], [0, .94, .48], 38]];
const DRAWCAM = [[0, [1.5, 1.05, 2.3], [1.2, 1.0, 2.0], [0, 1.35, .3], 48], [1.55, [.10, -.02, .95], [.06, 0, .62], [0, .03, .03], 26, 1], [2.6, [1.5, .75, 3.3], [1.9, 1.0, 3.7], [0, 1.45, 0], 50]];
// satu gerakan kamera tanpa potongan: [detik, kamera, sasaran, fov]. Pergantian pose terjadi saat langit memenuhi layar
const RISECAM = { path: [[0, [1.02, .72, -.95], [.05, .14, -.52], 36], [3.2, [.84, .66, -1.32], [.04, .18, -.42], 38], [4.7, [.60, .92, -1.85], [.05, 1.9, 2.2], 46], [5.9, [.50, 1.25, -2.35], [.2, 6.4, 4.2], 52], [7.1, [.46, 1.50, -2.70], [-.5, 6.2, 5.0], 52], [9.4, [.48, 1.70, -2.95], [.30, 1.75, 6.0], 50], [11, [.48, 1.73, -3.0], [.48, 1.15, 7.0], 52]] }, RISE_SWAP = 6.2, RISE_END = 10.8;
const headV = new THREE.Vector3();
function pathCam(dt) {
  const P = cine.shot.path, y = Math.sin(player.face), c = Math.cos(player.face); cine.t += dt * intip(); const t = Math.min(cine.t, P[P.length - 1][0] - 1e-4); let i = 0; while (i < P.length - 2 && P[i + 1][0] <= t) i++; const A = P[i], B = P[i + 1], h = B[0] - A[0], u = (t - A[0]) / h;
  const her = (g) => { const a = g(A), b = g(B), ma = i > 0 ? (b - g(P[i - 1])) / (B[0] - P[i - 1][0]) : 0, mb = i < P.length - 2 ? (g(P[i + 2]) - a) / (P[i + 2][0] - A[0]) : 0, u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + b * (3 * u2 - 2 * u3) + ma * h * (u3 - 2 * u2 + u) + mb * h * (u3 - u2); };
  const at = (k, v) => { const x = her((q) => q[k][0]), z = her((q) => q[k][2]); return v.set(player.pos.x - c * x + y * z, player.pos.y + her((q) => q[k][1]), player.pos.z + y * x + c * z); };
  at(1, camera.position); camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + .34); camera.lookAt(at(2, cineV)); camera.fov = her((q) => q[3]); camera.updateProjectionMatrix();
}
function shoot(dt) {
  if (cine.shot.path) return pathCam(dt);
  let c = cine.shot[0]; for (const q of cine.shot) if (cine.t >= q[0]) c = q; const nx = cine.shot[cine.shot.indexOf(c) + 1]?.[0] ?? c[0] + 4, k0 = Math.min(1, (cine.t - c[0]) / (nx - c[0])), k = cine.shot === RISECAM ? k0 * k0 * (3 - 2 * k0) : k0, fa = c[5] === 2 ? intro.face : player.face, sy = Math.sin(fa), cy = Math.cos(fa), B = c[5] === 2 ? intro.p : c[5] ? player.d.bones.Head.getWorldPosition(headV).add({ x: 0, y: .09, z: 0 }) : player.pos, at = (o, v) => v.set(B.x - cy * o[0] + sy * o[2], B.y + o[1], B.z + sy * o[0] + cy * o[2]); cine.t += dt * intip();
  at(c[1], camera.position).lerp(at(c[2], cineV), k); camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + (cine.shot === RISECAM ? .42 : .7)); camera.lookAt(at(c[3], cineV)); if (camera.fov !== c[4]) { camera.fov = c[4]; camera.updateProjectionMatrix(); }
}
const cineV = new THREE.Vector3(); let phase = 'wake', phT = 0;
function start() { // tombol Mulai: prolog dulu
  if (mode !== 'intro') return; document.activeElement?.blur(); // tanpa blur, Spasi dan Enter menekan tombol ini lagi saat bermain
  if (bab) { mode = 'bab' + BAB; bab.begin(); lock(); return; }
  mode = 'drive'; wind.start(true); pro.begin(wind); document.body.className = 'drive'; lock();
}
let wakeT = 0, ended = false, babak1 = false; const ARENA = new THREE.Vector3(14, 0, -2);
function setPrompt(s) { if (s === prompt) return; prompt = s; const e = $('#act'); e.textContent = s; e.classList.toggle('on', !!s); }
function touch() { // pegang gagang: adegan dialog dimulai
  if (phase === 'jalan' || phase === 'makam') { padang.act('KeyE', phase); return; } if (phase !== 'wake' || nihil.near(player.pos) > 2.6 || !nihil.wake()) return; phase = 'talk'; phT = 0; setPrompt(''); padang.pt.berhenti(); padang.pt.update(0, camera, false); post.mOut.uniforms.glitch.value = 1; wind.awaken(); document.body.classList.add('cine'); grab(); cine.shot = TALKCAM; cine.t = 0; player.play('Draw', .35).t = .1; player.lookAt = eyeN.set(NIHIL_POS.x, player.pos.y + 1.55, NIHIL_POS.z);
}
function grab() { const y = nihil.group.rotation.y, d = player.face = Math.atan2(NIHIL_POS.x - player.pos.x, NIHIL_POS.z - player.pos.z); void y; player.pos.set(NIHIL_POS.x - Math.sin(d) * .46, 0, NIHIL_POS.z - Math.cos(d) * .46); player.pos.y = height(player.pos.x, player.pos.z); player.vel.set(0, 0); }
function drawSword() { phase = 'draw'; phT = 0; cine.shot = DRAWCAM; cine.t = 0; const a = player.cur || player.play('Draw', .1); a.s = 1; a.t = Math.max(a.t, 1.0); player.lookAt = eyeN.set(player.pos.x + Math.sin(player.face) * 8, player.pos.y + 1.6, player.pos.z + Math.cos(player.face) * 8); player.mood = { angry: .9, shout: .35 }; drawn = swung = false; }
let drawn = false, swung = false; const eyeN = new THREE.Vector3(), MINE = /^(Dioz:|Pedangnya|Aku cuma|Kepalaku|Ini bukan|Langitnya|Ada cahaya|Ada mata|Satu\.)/; let spoke = ''; function talking(s) { if (s !== spoke) { spoke = s; if (s && MINE.test(s)) player.d.face.talk = Math.min(2.6, s.length * .062); if (phase === 'talk') player.mood = !s ? null : MINE.test(s) ? { smirk: .25 } : { shock: .25, angry: .2 }; } }
function fight() { phase = 'fight'; phT = 0; cine.shot = null; document.body.classList.remove('cine'); document.body.classList.add('fight'); player.yaw = Math.atan2(player.pos.x - ARENA.x, player.pos.z - ARENA.z); player.pitch = -.12; player.cam.init = false; player.state = 'free'; player.mood = null; player.lookAt = null; combat.begin(ARENA); late(); }
// Musuh disiapkan penuh sebelum tampil: shader, tekstur, bentuk, dan bayangannya dikirim ke GPU dengan menggambarnya sekali dalam ukuran sangat kecil di depan kamera.
// Tanpa ini tiap jenis musuh membekukan layar sekitar 1 detik saat pertama muncul. pelan = saat bermain, satu tekstur per bingkai.
const jedaBingkai = () => new Promise((ok) => { let s = 0; const f = () => { if (!s) { s = 1; ok(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 160); }); // dua bingkai: satu pasti sudah tergambar
// Shader yang sudah dirakit baru diperiksa browser saat pertama dipakai (0,1-0,2 detik per shader). Periksa di sini supaya tidak menumpuk tepat setelah Mulai ditekan.
async function periksaShader(sela) { if (qs.has('dingin')) return; for (const q of [...renderer.info.programs]) { const t = performance.now(); q.getUniforms(); q.getAttributes(); if (sela && performance.now() - t > 8) await jedaBingkai(); } }
// Kartu grafis baru menyelesaikan sebuah bahan saat pertama digambar. Gambar tiap bahan di bab ini sekali ke layar mini yang tidak terlihat (lapisan 7), sedikit demi sedikit.
async function hangatkan(sela) {
  if (qs.has('dingin')) return; const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: post.contoh || 0 }), cam = camera.clone(), L = [], titik = new Uint16Array(4), ada = new Set(), nampak = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  cam.layers.set(7); scene.traverse((m) => { if (m.isLight && nampak(m)) m.layers.enable(7); if (!m.material || !m.geometry || (m.isInstancedMesh && !m.count)) return; const k = [m.material].flat().map((x) => x.uuid).join() + (m.isSkinnedMesh ? 's' : '') + (m.isInstancedMesh ? 'i' : '') + Object.keys(m.geometry.attributes).join() + m.castShadow; if (!ada.has(k)) { ada.add(k); L.push(m); } });
  for (let i = 0; i < L.length;) {
    const t = performance.now(); do {
      const m = L[i++], ubah = [], cull = m.frustumCulled; for (let o = m; o; o = o.parent) if (!o.visible) { o.visible = true; ubah.push(o); }
      m.frustumCulled = false; m.layers.enable(7); renderer.shadowMap.needsUpdate = m.castShadow; renderer.setRenderTarget(rt);
      try { renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, 1, 1, titik); /* menunggu kartu grafis sungguh selesai */ } finally { renderer.setRenderTarget(null); m.layers.disable(7); m.frustumCulled = cull; for (const o of ubah) o.visible = false; }
    } while (i < L.length && performance.now() - t < 45);
    renderer.shadowMap.needsUpdate = true; if (sela) await jedaBingkai();
  }
  rt.dispose(); window.__muat && (window.__muat.bahan = L.length);
}
async function siapkan(L, pelan, sela) { // sela = beri napas satu bingkai di antara tokoh
  if (qs.has('dingin')) return; const dir = new THREE.Vector3(), sudah = new Set();
  for (const f of L) {
    if (sela) await jedaBingkai(); const akar = new Set([f.b.root, f.b.gg, f.b.fish].filter(Boolean)), T = new Set();
    for (const r of akar) r.traverse((m) => { for (const mt of m.material ? [m.material].flat() : []) { for (const k in mt) if (mt[k]?.isTexture) T.add(mt[k]); for (const k in mt.uniforms || {}) if (mt.uniforms[k].value?.isTexture) T.add(mt.uniforms[k].value); } });
    for (const t of T) if (t.image && !sudah.has(t)) { sudah.add(t); renderer.initTexture(t); if (pelan) await jedaBingkai(); }
    if (f.active) continue; f.b.vis(true); if (pelan) { f.b.root.position.y = -90; await renderer.compileAsync(scene, camera); } if (f.active) continue;
    const S0 = [...akar].map((r) => [r, r.scale.clone(), r.position.clone()]), cull = []; camera.updateMatrixWorld(); camera.getWorldDirection(dir);
    for (const [r] of S0) { r.position.copy(camera.position).addScaledVector(dir, 6); r.scale.multiplyScalar(.004); r.traverse((m) => { if (m.isMesh && m.frustumCulled) { cull.push(m); m.frustumCulled = false; } }); }
    renderer.shadowMap.needsUpdate = true; if (pelan) await jedaBingkai(); else { draw(0); renderer.shadowMap.needsUpdate = true; draw(0); }
    if (pelan) { renderer.shadowMap.needsUpdate = true; await jedaBingkai(); }
    for (const [r, s, q] of S0) { r.scale.copy(s); if (!f.active) r.position.copy(q); } for (const m of cull) m.frustumCulled = true; if (!f.active) f.b.vis(false);
  }
}
// Di layar judul persiapan berjalan di latar; tombol yang memulai permainan menunggu sampai selesai
let sedia = false, tunda = null; $('#title').addEventListener('click', (e) => { const b = e.target.closest('button'); if (sedia || !b || b.id === 'pilih') return; e.preventDefault(); e.stopImmediatePropagation(); if (tunda) return; tunda = b; b.dataset.teks = b.innerHTML; b.textContent = 'Menyiapkan'; b.setAttribute('aria-busy', 'true'); }, true);
function selesaiSiap() { sedia = true; gov.acc = gov.n = gov.slow = gov.fast = 0; if (tunda) { const b = tunda; b.innerHTML = b.dataset.teks; b.removeAttribute('aria-busy'); tunda = null; b.click(); } }
let lateP; function late(L = ['gru', 'lamia']) { return lateP ||= (async () => { if (!BAB) await siapkan(['queen', 'ygg'].map((k) => combat.list.find((f) => f.kind === k)).filter(Boolean), true); for (const n of L) { const f = combat.add(n, await loadFoe(n, { gl, tx })); f.b.vis(false); await siapkan([f], true); } })().catch((e) => { lateP = null; console.warn('super bos gagal dimuat', e.message); }); } // super bos dimuat selagi gelombang awal
function lepas() { cine.shot = null; document.body.classList.remove('cine'); document.body.classList.add('fight'); const P = player; P.state = 'free'; P.mood = P.lookAt = null; P.yaw = P.face + Math.PI; P.pitch = -.1; P.cam.init = false; padang.mulai(); } // pedang sudah di tangan: petualangan dimulai
function takeSword(rev) { drawn = true; player.d.pakai('jubah'); nihil.hold(player.d.bones.Sword, rev === true); player.fight = 1; post.mOut.uniforms.glitch.value = 1; wind.slam(); wind.roar(); combat.fx.ring(player.pos, 6, [1.6, .5, 3.4], .9); combat.fx.burst(NIHIL_POS, 40, 6, [1.6, .5, 3], .08, .9); player.cam.shake = .4; }
function story(dt) { // satu pemilik teks di mode jalan
  wakeT += dt; phT += dt; const d = nihil.near(player.pos); let s = '';
  if (phase === 'talk') { const a = player.cur; if (a && a.t > 1.0) a.s = 0; s = nihil.update(dt) || ''; talking(s); if (nihil.st.done) { drawSword(); s = ''; } }
  else if (phase === 'draw') { nihil.glow(dt, true); if (!drawn && phT > .34) takeSword(true); if (phT > 1.4) player.mood = null; if (phT > 1.56 && player.cur?.n !== 'Raise') { nihil.hold(player.d.bones.Sword); const r = player.play('Raise', .01); r.s = 0; } if (phT > 2.95 && player.cur?.n === 'Raise' && !player.cur.s) { player.cur.s = 1; player.cur.t = .55; } if (phT > 3.45 && !swung) { swung = true; wind.swing(true); player.cam.shake = .25; } if (phT > 4.3) lepas(); }
  else if (phase === 'rise') s = rise(dt);
  else if (phase === 'kenang' || phase === 'ingat' || phase === 'pulang') { nihil.glow(dt, true); s = phase === 'kenang' ? kenang(dt) : phase === 'ingat' ? ingat(dt) : pulang(dt); }
  else if (phase === 'meet') { nihil.glow(dt, true); s = meet(dt); }
  else if (phase === 'jalan' || phase === 'makam' || phase === 'laut') { nihil.glow(dt, true); const l = padang.update(dt, phase, intip()); if (phase === 'makam' || Array.isArray(l)) { pelan(l, l?.[0], l?.[1], l?.[2]); s = l?.[2] || ''; padang.kamera(K_MAKAM, padang.t); } else s = l || ''; if (phase === 'laut' && phT > .6 && !ended) { ended = true; location.search = '?bab=3&terus'; } hud(); }
  else if (phase === 'fight') { introTick(dt); nihil.glow(dt, true); if (ui.until > 0) { ui.until -= dt; s = ui.last; } hud(); }
  else if (phase === 'tak ada') { nihil.glow(dt, true); s = phT > 1 && phT < 5 ? 'Dioz: Aku harus naik ke takhta para dewa. Kau tahu jalannya?' : phT > 5.4 && phT < 14.6 ? 'Azazela: Lewat Menara Perak. Tangganya sudah runtuh, jadi kita butuh naga. Naga diikat rantai emas dewa, dan pedangmu belum sanggup menggigit emas.' : ''; rift.value = Math.min(6, rift.value + dt * .25); if (phT > 3) player.fight = 0; hud(); if (phT > 15.2 && !ended && !document.body.classList.contains('end')) { document.body.classList.add('end'); document.exitPointerLock?.(); } }
  else { nihil.update(dt); padang.pt.update(dt, camera, true); const l = WAKE.find(([a]) => wakeT > a && wakeT < a + 5.8); s = l ? l[1] : d < 9 && d > 2.6 ? 'Sebuah pedang. Dan matanya bergerak mengikutiku.' : ''; setPrompt(d < 2.6 ? (isTouch ? 'Pegang pedang' : 'Tekan E: pegang pedang') : ''); }
  talking(s); if (ui.last !== s) ui.sub(ui.last = s);
}
const bar = {}; function hud() { const bm = combat.sir, bs = !bm.ready ? 0 : bm.cd > 0 ? Math.ceil(bm.cd) : -1; if (bar.bm !== bs) { bar.bm = bs; document.body.classList.toggle('has-boom', bm.ready); document.body.classList.toggle('boom-on', bs < 0); $('#rb').textContent = bs < 0 ? 'C: panggil Sirenna' : `Sirenna bersiap ${bs}`; } const who = player.alt ? 'z' : 'd', can = combat.aza.on || !!player.alt; if (bar.who !== who + can) { bar.who = who + can; document.body.classList.toggle('duo', can); document.body.classList.toggle('as-aza', !!player.alt); $('#who').firstChild.textContent = player.alt ? 'Azazela' : 'Dioz'; } if (can) { const k = Math.round(player.hpAlt ?? 100); if (bar.alt !== k) { bar.alt = k; $('#alt i').style.transform = `scaleX(${k / 100})`; } } for (const [k, v] of [['hp', player.hp], ['jk', player.jejak]]) if (bar[k] !== v) { bar[k] = v; $('#' + k + ' i').style.transform = `scaleX(${v / 100})`; } const r = player.jejak >= 20; if (bar.r !== r) { bar.r = r; document.body.classList.toggle('ready-skill', r); } }
// Terbangun: telentang di rumput, membuka mata, berdiri, menengadah, lalu kamera menjauh dan cerita mulai
const sunFace = Math.atan2(SUN_XZ.x, SUN_XZ.y); let riseT = 0; const ez = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function riseStart() { phase = 'rise'; riseT = 0; player.face = sunFace; player.state = 'cine'; player.play('Sleep', 0, .85); player.flow.on = false; player.mood = { blink: 1 }; document.body.classList.add('cine', 'lewat'); cine.shot = RISECAM; cine.t = 0; carTick.door(1.12); }
function rise(dt) {
  const t0 = riseT, at = (x) => t0 < x && riseT >= x; riseT += dt; const t = riseT, up = t >= RISE_SWAP; if (at(RISE_SWAP)) { player.m.release(.01); player.flow.on = false; }
  if (at(3.6) || at(7.6)) wind.update?.(2, riseT * 40); player.mood = up ? { shock: .18 } : t < 2.5 ? { blink: 1 } : { blink: .45 }; grass.uniforms.uLie.value = up ? 0 : 1; player.pos.y = height(player.pos.x, player.pos.z) + (up ? 0 : .095); /* punggung di atas tanah */
  if (t > RISE_END) riseEnd(); if (at(5.7) && babak1) kartu('Euphoria', 'The Last God', 3.4); return babak1 ? t > 1.6 && t < 4.4 ? 'Rumput. Angin. Aku masih hidup.' : '' : t > 5 && t < 8.6 ? 'Sudah pagi. Sepertinya mereka kehilangan jejakku.' : '';
}
function riseEnd() { phase = 'wake'; wakeT = 0; player.state = 'free'; player.mood = null; player.face = sunFace; if (player.cur) player.m.release(.3); grass.uniforms.uLie.value = 0; carTick.door(1.12); cine.shot = null; document.body.classList.remove('cine'); player.yaw = sunFace + Math.PI; player.pitch = -.06; player.cam.init = false; document.body.classList.remove('lewat'); if (babak1) kenangStart(); }
// Pertemuan dengan Azazela: Ygg-Naar memulihkan diri, sabit jatuh dari langit, lalu ia mendarat bersama ksatria penjaganya
const MEETCAM = [[0, [.75, 1.85, -1.5], [.62, 1.75, -1.2], [-.2, 1.7, 3.4], 46], [2.6, [-2.9, 1.15, .9], [-2.6, 1.05, 1.1], [0, 1.0, 3.3], 48], [4.9, [-1.0, .85, .9], [-.75, 1.0, .5], [-.1, 2.0, 4.0], 58], [9.4, [-1.25, 1.52, -.85], [-1.02, 1.52, -.62], [.42, 1.42, 3.2], 40], [13.2, [-.66, -.01, .66], [-.60, 0, .60], [-.02, .02, .03], 26, 1], [16.4, [-1.5, .9, 1.1], [-1.1, 1.0, .9], [.1, 2.1, 4.6], 52], [21.2, [-.72, 1.70, -1.2], [-.62, 1.68, -1.0], [.12, 1.48, 3.0], 34], [25.2, [-.74, -.03, .52], [-.68, -.02, .48], [-.03, .02, .04], 26, 1], [28.6, [-4.2, 1.35, 2.3], [-3.8, 1.36, 2.2], [0, 1.28, 1.85], 40], [32.6, [-2.2, 1.7, -1.5], [-2.0, 1.66, -1.2], [.2, 1.35, 2.4], 42], [35.2, [-.62, -.01, .70], [-.56, 0, .64], [-.02, .02, .03], 27, 1], [38.8, [-.80, 1.66, -1.2], [-.68, 1.64, -.95], [.15, 1.45, 3.0], 35]], MEET_END = 44.2;
const LINES = [[.3, 2.2, '', 'Void Sword: Dia menelan bilahku! Dioz, jangan lepaskan aku!'], [5.4, 8.6, 'a', 'Azazela: Perutnya lunak, punggungnya tidak! Kutahan dia dari depan, kau tebas!'], [10, 13, 'd', 'Dioz: Kau yang menaruh bunga di makam orang tuaku.'], [13.6, 16.4, 'a', 'Azazela: Setiap musim semi. Aku melihatmu di sana tadi pagi, lalu kuikuti kau ke sini.'], [16.9, 21, 'a', 'Azazela: Namaku Azazela. Ksatria iblis itu hukumanku dari para dewa. Ia mengikutiku ke mana pun.'], [21.6, 25, 'a', 'Azazela: Dulu aku malaikat di Menara Perak. Di bawah ibumu.'], [25.5, 28.4, 'd', 'Dioz: Kau kenal ibuku? Seperti apa dia di sana?'], [29.2, 32.4, 'a', 'Azazela: Lebih baik dari kami semua. Lain kali saja kuceritakan.'], [32.8, 34.8, '', 'Void Sword: Ada yang ia sembunyikan. Hati-hati dengannya.'], [35.4, 38.4, 'd', 'Dioz: Aku mau naik ke takhta para dewa. Kau tahu jalannya?'], [39, 43.4, 'a', 'Azazela: Harus naik naga, dan naga diikat rantai emas. Pedangmu perlu belajar menggigit emas dulu. Aku tahu tempatnya, di tepi laut.']];
let meetT = 0, meetF = null; const meetP = new THREE.Vector3();
function meetStart(f) { phase = 'meet'; meetT = 0; meetF = f; const P = player, A = combat.aza; document.body.classList.remove('fight'); document.body.classList.add('cine'); ui.until = 0; ui.boss(null); if (P.alt) P.swap(null, true); wind.boss(false); P.biteEnd?.(); P.state = 'cine'; P.latch = null; P.hp = 100; P.vel.set(0, 0); P.m.release(.3); meetP.copy(f.pos); P.face = sunFace + Math.PI + .55; P.pos.set(f.pos.x - Math.sin(P.face) * 3.3, 0, f.pos.z - Math.cos(P.face) * 3.3); /* Azazela menghadap matahari, Dioz diterangi dari belakang */ P.pos.y = height(P.pos.x, P.pos.z); f.face = P.face + Math.PI; cine.shot = MEETCAM; cine.t = 0; P.lookAt = eyeN.set(f.pos.x, f.pos.y + 1.7, f.pos.z); A.leave(); }
function bincang() { const P = player, A = combat.aza; if (P.alt) P.swap(null, true); for (const f of combat.list) f.b.vis(false); meetStart({ pos: P.pos.clone(), face: 0, state: '', dead: true }); meetT = 9.6; cine.t = 9.6; const s = Math.sin(P.face), c = Math.cos(P.face), M = meetP; A.on = false; A.vis(true); A.hold(); A.b.set('uGone', 0); A.air = 0; A.gone = 1; A.kg = 1; A.kgTo = 0; A.state = 'cine'; A.v.set(0, 0); A.pos.set(M.x + s * .35, 0, M.z + c * .35); A.face = P.face + Math.PI; A.kp.set(M.x + s * 2.6 + c * 1.2, 0, M.z + c * 2.6 - s * 1.2); A.kf = A.face; A.b.m.release(.1); }
function meet(dt) {
  const A = combat.aza, t0 = meetT, at = (x) => t0 < x && meetT >= x; meetT += dt * intip(); const t = meetT, M = meetP, gy = height(M.x, M.z), P = player, s = Math.sin(P.face), c = Math.cos(P.face); combat.scene(dt);
  if (t > 1.9 && t < 4.2) { const u = Math.min(1, (t - 1.9) / .42); A.drop(M.x - s * .1, gy + 1.0 + 22 * (1 - u * u), M.z - c * .1, .25 - (1 - u) * 1.2); A.sc.rotation.y = P.face + Math.PI / 2; combat.fx.burst(A.sc.position, 3, 1, [4, .5, .2], .09, .5); }
  if (at(2.32)) { combat.stop = .12; wind.slam(); wind.snap(1); P.cam.shake = .6; combat.fx.ring(combat.ground(M.x, M.z), 6, [4, .5, .25], .8); combat.fx.burst(cineV.set(M.x, gy + 1.4, M.z).clone(), 70, 9, [4, .5, .2], .1, 1); post.mOut.uniforms.glitch.value = .8; if (!meetF.dead) { meetF.flash = 1; } }
  if (t0 < 9 && !meetF.dead && meetT > 2.32) { const k = Math.min(1, (meetT - 2.32) / .5), e = 1 - (1 - k) * (1 - k); meetF.pos.x = M.x + s * 7 * e; meetF.pos.z = M.z + c * 7 * e; meetF.pos.y = height(meetF.pos.x, meetF.pos.z); }
  if (at(3.5)) { A.on = false; A.vis(true); A.pos.set(M.x + s * .35, 0, M.z + c * .35); A.face = P.face + Math.PI; A.gone = 1; A.kg = 1; A.kgTo = 1; A.state = 'cine'; A.v.set(0, 0); A.kp.set(M.x + s * 2.0, 0, M.z + c * 2.0); A.kf = A.face; A.play('Land', .01, 1); }
  if (t > 3.5) { A.air = 9 * Math.max(0, 1 - (t - 3.5) / .5) ** 1.2; A.b.set('uGone', 0); if (at(4.0)) { wind.slam(); P.cam.shake = .4; combat.fx.ring(combat.ground(A.pos.x, A.pos.z), 3.5, [3.6, .6, .3], .6); combat.fx.burst(A.pos, 30, 5, [3, .5, .3], .08, .7); } if (at(4.2)) A.hold(); if (at(5.1)) { A.kgTo = 0; wind.roar(); } if (at(5.0)) A.b.m.release(.4);
    A.pos.y = height(A.pos.x, A.pos.z); const l = LINES.find((q) => t > q[0] && t < q[1]); if (l?.[2] === 'a' && l !== meet.l) A.b.face.talk = l[1] - l[0] - .5; if (l?.[2] === 'd' && l !== meet.l) P.d.face.talk = l[1] - l[0] - .5; meet.l = l; const shy = t > 21.2 && t < 25 || t > 28.6 && t < 32.6; if (t > 43 && t < 43.1) A.kgTo = 1;
    A.look.set(P.pos.x + (t > 28.6 && t < 32 ? c * 1.6 : 0), P.pos.y + 1.62, P.pos.z - (t > 28.6 && t < 32 ? s * 1.6 : 0)); A.pose(dt, 0, A.look, shy ? { shock: .28 } : t > 9 && t < 21 ? { smirk: .5 } : { angry: .25 }); P.lookAt = eyeN.copy(A.pos).setY(A.pos.y + 1.6 + (t > 14 && t < 20 ? 1.2 : 0)); }
  P.mood = t < 5 ? { angry: .4 } : t < 9 ? { shock: .35 } : t > 25 && t < 29 ? { angry: .3 } : null; if (t > (meetF.dead ? MEET_END : 9.2)) meetEnd(); { const l = LINES.find((q) => t > q[0] && t < q[1]); pelan(meetT <= (meetF.dead ? MEET_END : 9.2) && l, l?.[0], l?.[1], l?.[3]); return l?.[3] || ''; }
}
function meetEnd() { const A = combat.aza, P = player; const f = meetF, dead = f.dead; P.state = 'free'; P.mood = P.lookAt = null; A.air = 0; A.vis(true); A.on = true; A.b.set('uGone', 0); if (meetT < 3.6) { A.pos.copy(meetP); A.kg = 1; } A.kgTo = 1; cine.shot = null; document.body.classList.remove('cine'); document.body.classList.add('fight');  P.yaw = P.face + Math.PI; P.pitch = -.12; P.cam.init = false; P.jejak = Math.max(P.jejak, 60); if (dead) { A.join(); padang.pergi(4); return; } phase = 'fight'; combat.W[0].ally = true; A.join(); f.state = 'move'; f.cd = 1.4; f.b.m?.release(.3); P.boss = true; wind.boss(true); ui.boss(f.hp / f.max, 'Svormentis'); }
// Pembuka bos: kamera menyorot saat ia muncul dan mengaum, kartu nama, lalu kembali ke pemain. Sekali saja per bos.
const intro = { f: null, t: 0, face: 0, p: new THREE.Vector3(), seen: new Set() }, INTRO = { queen: ['Ratu Slime', 'Ibu dari yang lapar', 1.5, 4.6], svor: ['Svormentis', 'Penelan pedang', 1.7, 7.2], ygg: ['Ygg-Naar', 'Sembilan mata, satu dendam', 1.7, 6.4], gru: ['Gru', 'Ksatria yang lupa mati', 1.5, 5.4], lamia: ['Lamia', 'Kulit naga terakhir', 1.6, 6.0] };
function introStart(f) { const I = INTRO[f.kind]; if (!I || intro.seen.has(f.kind) || phase !== 'fight') return; intro.seen.add(f.kind); const P = player, h = I[2], d = I[3]; intro.f = f; intro.t = 0; intro.p.copy(f.pos); intro.face = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); P.biteEnd(); P.vel.set(0, 0); P.face = intro.face + Math.PI; document.body.classList.add('cine'); const c = $('#card'); c.querySelector('b').textContent = I[0]; c.querySelector('i').textContent = I[1];
  cine.shot = [[0, [d * .62, .55, d * .80], [d * .46, .60, d * .86], [0, h * .85, 0], 44, 2], [1.35, [-d * .30, h * .75, d * .74], [-d * .22, h * .80, d * .60], [0, h * 1.05, 0], 40, 2], [2.75, [0, 1.9, d * 1.2], [0, 2.0, d * 1.25], [0, 1.2, 0], 50, 2]]; cine.t = 0; }
function introTick(dt) { if (!intro.f) return; const t0 = intro.t; intro.t += dt; player.inv = .6; if (t0 < 1.3 && intro.t >= 1.3) $('#card').classList.add('on'); if (intro.t > 3.0 || phase !== 'fight') introEnd(); }
function introEnd() { if (!intro.f) return; intro.f = null; $('#card').classList.remove('on'); if (phase === 'fight') { cine.shot = null; document.body.classList.remove('cine'); player.yaw = intro.face; player.pitch = -.12; player.cam.init = false; } }
function retry() { document.activeElement?.blur(); document.body.classList.remove('dead'); player.cam.init = false; if (mode[0] === 'b') bab.babak === 'lintas' ? bab.ulangJalan() : bab.ulang(); else combat.retry(); lock(); }
function lahir() { if (mode === 'drive') wake('awal'); } // prolog selesai: langsung ke padang, tanpa pindah halaman
// Alur maju mundur. AWAL: Dioz dewasa bangun di padang, bercerita, melihat mobilnya, lalu ingatannya = Bab 1 dan 2. PULANG: cerita masa kecil selesai, ia menghela napas di tempat yang sama, dan cerita lanjut.
const T_KENANG = ['Langit di sini retak. Dulu aku takut melihatnya. Sekarang sudah biasa.', 'Kalau kau kira aku baru saja jatuh ke dunia ini, kau salah.', 'Tunggu. Benda putih di tengah rumput itu...'];
const T_INGAT = [[.7, 3.6, 'Tidak mungkin. Ini mobilku.'], [4.4, 8.2, 'Malam itu aku cuma mau pulang. Lembur, hujan, lalu jalannya hilang begitu saja.'], [9.2, 12.4, 'HP-ku masih di kursi. Ibu belum sempat kutelepon balik.'], [13.4, 17, 'Buatmu itu baru saja terjadi. Buatku sudah dua puluh lima tahun.'], [18, 21.4, 'Aku tidak langsung bangun di padang ini. Aku lahir lagi, sebagai bayi.'], [22.2, 25.6, 'Dan wajah pertama yang kulihat di dunia ini... namanya Liora.']], INGAT_END = 27.4;
const T_PULANG = [[1, 4.8, 'Begitulah ceritanya. Aku lari menembus cahaya ungu, lalu ambruk di padang ini.'], [9.2, 12.6, 'Ayah. Ibu. Halvard. Semua yang menjagaku sudah tidak ada.'], [13.6, 16.8, 'Masa kecilku selesai sampai di situ.'], [17.8, 21, 'Yang berikutnya belum pernah kuceritakan ke siapa pun.']], NAPAS = 5.4, PULANG_END = 21.8;
// kamera: x = kanan Dioz, y = atas, z = arah mobil
const INGATCAM = [[0, [1.5, 1.75, -3.0], [1.15, 1.7, -2.3], [.1, .95, 2.2], 44], [4.0, [-.95, .05, 1.15], [-.80, .04, 1.0], [0, .0, .02], 30, 1], [8.8, [.75, 1.55, .15], [.55, 1.42, .45], [.15, .62, 2.0], 40], [13.0, [2.7, 1.25, .9], [2.3, 1.35, .6], [0, 1.30, .35], 36], [17.6, [-.72, .02, .98], [-.40, .02, .66], [0, .02, .02], 28, 1]];
const PULANGCAM = [[0, [-.40, .02, .66], [-.74, .03, 1.02], [0, .01, .02], 28, 1], [8.8, [2.4, 1.3, -.6], [2.8, 1.35, -.9], [0, 1.25, .4], 38], [13.2, [-1.3, 1.6, -2.5], [-1.6, 1.8, -3.3], [.1, 1.05, 1.8], 44], [17.4, [.62, .02, .92], [.52, .02, .80], [0, .02, .02], 28, 1]];
let kt = 0, kb = [], kini = '', kbt = 0; const diMobil = () => carTick.at(.25, -2.15); // sisi yang ia datangi: wajahnya kena matahari
function samping() { const P = player, o = diMobil(), m = carTick.at(.25, 0); P.state = 'cine'; P.vel.set(0, 0); P.pos.set(o.x, height(o.x, o.z), o.z); P.face = Math.atan2(m.x - o.x, m.z - o.z); P.lookAt = eyeN.set(m.x, height(m.x, m.z) + .85, m.z); if (P.cur) P.m.release(.01); P.flow.on = false; document.body.classList.add('cine', 'lewat'); setPrompt(''); padang.pt.berhenti(); padang.pt.update(0, camera, false); grass.uniforms.uLie.value = 0; }
function kenangStart() { phase = 'kenang'; phT = 0; kb = [...T_KENANG]; kini = ''; kbt = 1.2; padang.pt.ke(0, 0, 'Benda putih di rumput', 3.4); }
function kenang(dt) { padang.pt.update(dt, camera, phT > 9 || !kb.length); if ((kbt -= dt) <= 0) { if (kini) { kini = ''; kbt = .8; } else if (kb.length) { kini = kb.shift(); kbt = baca(kini) + .5; } } if (padang.pt.jarak < 3.4) ingatStart(); return kini; }
function ingatStart() { phase = 'ingat'; kt = 0; samping(); cine.shot = INGATCAM; cine.t = 0; }
const baris = (T) => { const l = T.find(([a, b]) => kt >= a && kt < b); pelan(l, l?.[0], l?.[1], l?.[2]); return l ? l[2] : ''; };
function ingat(dt) { const t0 = kt; kt += dt * jamLaju(); player.mood = kt < 4 ? { shock: .5 } : kt > 25.8 ? { blink: .95 } : { shock: .14, blink: .16 }; if (kt > 13) player.lookAt.y += (player.pos.y + 1.55 - player.lookAt.y) * Math.min(1, dt * 1.6); if (t0 < 25.9 && kt >= 25.9) wind.glitch(); post.mOut.uniforms.fade.value = 1 + 16 * ez(25.9, INGAT_END, kt); if (kt > INGAT_END) { keMasaLalu(); return ''; } return baris(T_INGAT); }
function keMasaLalu() { if (mode !== 'play') return; mode = 'pindah'; location.search = '?bab=1&terus'; }
function pulangStart() { phase = 'pulang'; kt = 0; samping(); cine.shot = PULANGCAM; cine.t = 0; carTick.door(1.12); player.lookAt.y = player.pos.y + 1.55; }
const kn = new THREE.Vector3(), dn = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), miring = (b, ax, a) => { b.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(ax, a); b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa)); b.updateMatrixWorld(true); };
function napas(u) { // u = detik sejak mulai menarik napas: dada naik, lalu bahu turun panjang
  if (u < 0 || u > 4.2) return; const B = player.d.bones, a = ez(0, 1.2, u) * (1 - ez(1.35, 2.5, u)), k = ez(1.35, 2.5, u) * (1 - ez(3.1, 4.2, u)), f = player.face; kn.set(Math.cos(f), 0, -Math.sin(f)); dn.set(Math.sin(f), 0, Math.cos(f));
  miring(B.Spine1, kn, -.035 * a + .05 * k); miring(B.Spine2, kn, -.05 * a + .06 * k); miring(B.Head, kn, -.05 * a + .16 * k); for (const [n, s] of [['ClavL', 1], ['ClavR', -1]]) miring(B[n], dn, s * (.10 * a - .05 * k));
}
function pulang(dt) {
  const t0 = kt, at = (x) => t0 < x && kt >= x; kt += dt * jamLaju(); const u = kt - NAPAS; if (at(NAPAS)) wind.napas?.(); napas(u); post.mOut.uniforms.fade.value = 1 + 16 * Math.exp(-kt * 2.4);
  const kemana = kt > 13 ? 1.5 : kt > 8.8 ? .75 : 1.5; player.lookAt.y += (player.pos.y + kemana - player.lookAt.y) * Math.min(1, dt * 1.8); player.mood = u > 0 && u < 1.3 ? { shock: .2, shout: .06 } : u >= 1.3 && u < 3 ? { blink: .85, shout: .16 } : kt < 17 ? { shock: .12, blink: .2 } : { smirk: .2, angry: .25 };
  if (kt > PULANG_END) pulangEnd(); return baris(T_PULANG);
}
function pulangEnd() { const P = player; phase = 'wake'; wakeT = 0; post.mOut.uniforms.fade.value = 1; P.state = 'free'; P.mood = P.lookAt = null; P.flow.on = false; cine.shot = null; document.body.classList.remove('cine', 'lewat'); P.yaw = Math.atan2(P.pos.x - NIHIL_POS.x, P.pos.z - NIHIL_POS.z); P.pitch = -.06; P.cam.init = false; padang.pt.ke(NIHIL_POS.x, NIHIL_POS.z, 'Cahaya ungu', 3); }
function lewati() { // Enter atau tombol Lewati
  if (mode === 'drive') return lahir(); if (mode !== 'play') return; if (phase === 'rise' && riseT > .4) { cine.shot = null; riseEnd(); cine.k = 0; } else if (phase === 'ingat' && kt > .3) keMasaLalu(); else if (phase === 'pulang' && kt > .3) { pulangEnd(); cine.k = 0; }
}
function wake(quick) { // terbangun di padang; quick = tanpa adegan (alat uji)
  if (mode === 'play') return; wind.ring(false); wind.start(false); ui.phone(false); ui.sub(''); const u = post.mOut.uniforms; u.rain.value = 0; u.expo.value = 1.2; u.fade.value = 1; wakeT = 0; phase = 'wake'; mode = 'play'; player.root.visible = true; player.reset(); player.mood = player.lookAt = null; player.cam.init = false; const a = off(-9, 3, 0); player.pos.set(a.x, height(a.x, a.z), a.z); player.yaw = sunYaw + .12; player.face = player.yaw + Math.PI; player.pitch = -.02; player.vel.set(0, 0);
  document.body.className = 'play'; u.glitch.value = 1; babak1 = quick === 'awal'; player.d.pakai(null); if (quick === 'pulang') pulangStart(); else if (quick !== true) riseStart(); else carTick.door(1.12);
}
$('#go').onclick = start;
// menu bab dan simpan kemajuan: yang disimpan hanya gelombang terjauh dan gelombang terakhir
const SIMPAN = 'tlg_nihil', ambil = () => { try { return JSON.parse(localStorage.getItem(SIMPAN)) || {}; } catch { return {}; } };
ui.wave = (w) => padang?.gelombang(w); const simpanPadang = (w) => { const o = ambil(); try { localStorage.setItem(SIMPAN, JSON.stringify({ ...o, last: w, max: Math.max(o.max || 0, w) })); } catch { /* mode privat: main tanpa simpan */ } };
function lompat(w) { if (mode !== 'intro') return; document.activeElement?.blur(); wake(true); nihil.skip(); takeSword(); nihil.hold(player.d.bones.Sword); lepas(); padang.lompat(w); lock(); }
(() => { const o = ambil(), box = $('#bab'), P = $('#pilih'), L = $('#lanjut'), row = (a, b, c, f) => { const e = document.createElement('button'), x = document.createElement('span'), y = document.createElement('span'), z = document.createElement('small'); x.textContent = a; y.textContent = b; z.textContent = c; y.append(z); e.append(x, y); if (f) e.onclick = f; else e.disabled = true; box.append(e); };
  if (o.last > 0 && !BAB) { document.body.dataset.ada = 1; L.hidden = false; L.textContent = 'Lanjutkan: ' + NAMA[o.last]; L.onclick = () => lompat(o.last); $('#go').textContent = 'Dari awal'; } if (BAB) { P.hidden = true; const s = simpanan(); if (s.n === BAB) { document.body.dataset.ada = 1; L.hidden = false; L.textContent = 'Lanjutkan: ' + s.nama; L.onclick = () => { start(); if (bab && mode !== 'intro') bab.go(s.b); }; $('#go').textContent = 'Dari awal'; } return; } if (qs.get('ke') === 'nihil') { document.body.dataset.ada = 1; L.hidden = false; L.textContent = 'Lanjut: Kembali ke padang'; L.onclick = () => { document.activeElement?.blur(); wake('pulang'); lock(); }; $('#go').textContent = 'Dari awal'; }
  const sb = simpanan(); if (sb.n) row('Lanjut', sb.nama, 'Bab ' + sb.n + ', dari titik terakhir', () => { location.search = '?bab=' + sb.n; });
  row('Prolog', 'Lembur', 'Jalan tol, hujan, satu telepon', start); row('Padang', 'Bangkai mobil', 'Bangun di dunia lain, dan sebuah ingatan', () => { document.activeElement?.blur(); wake('awal'); lock(); }); row('Bab 1', 'Lima Tahun Terindah', 'Lahir lagi di Euphoria, bersama Arden dan Liora', () => { location.search = '?bab=1'; }); row('Bab 2', 'Anak Bandit', 'Dibesarkan bandit, dikhianati saudara sendiri', () => { location.search = '?bab=2'; }); row('Padang', 'Void Sword', 'Kembali ke hari ini: pedang, makam, dan yang menjaganya', () => { document.activeElement?.blur(); wake('pulang'); lock(); }); row('Bab 3', 'Pelabuhan Karam', 'Lagu yang menenggelamkan kapal', () => { location.search = '?bab=3'; }); row('Bab 4', 'Langit Bertali', 'Naga terakhir, benang emas, dan dewa pertama', () => { location.search = '?bab=4'; }); row('Bab 5', 'Menara Perak', 'Tiga cermin, satu pengakuan, tiga pilihan', () => { location.search = '?bab=5'; }); row('Bab 6', 'Dunia yang Dibuang', 'Jurang, lagu, dan pintu pulang', () => { location.search = '?bab=6'; }); row('Bab 7', 'Perang Langit', 'Senja yang tidak mau selesai', () => { location.search = '?bab=7'; }); row('Bab 8 dan 9', 'Kakek', 'Takhta kosong dan akhir cerita', () => { location.search = '?bab=8'; });
  for (let w = 1; w <= Math.min(o.max || 0, NAMA.length - 1); w++) row('Ulangi', NAMA[w], 'Padang, dari titik ini', () => lompat(w)); P.onclick = () => { box.hidden = !box.hidden; P.setAttribute('aria-expanded', !box.hidden); $('#title').classList.toggle('buka', !box.hidden); }; })();
navigasi(); renderer.domElement.onclick = () => { if (document.body.classList.contains('memilih')) return; if (mode !== 'intro' && !document.pointerLockElement) lock(); };
$('#skip').onclick = lewati; $('#act').onclick = () => mode[0] === 'b' ? (bab.babak === 'lintas' ? bab.actJalan('KeyE') : bab.act('KeyE')) : touch(); $('#terus').hidden = !!BAB; $('#terus').onclick = () => { location.search = '?bab=3'; }; $('#more').onclick = () => { document.body.classList.remove('end'); ended = true; lock(); }; $('#call').onclick = () => pro.decline();
addEventListener('keydown', (e) => { if (jeda) return; keys[e.code] = true; if (mode === 'drive') { if (e.code === 'KeyQ') pro.decline(); if (e.code === 'Enter') { e.preventDefault(); lahir(); } } if (mode[0] === 'b' && !e.repeat) { if (bab.babak === 'lintas') { bab.actJalan(e.code); act(e.code); } else { bab.act(e.code); if (bab.tempur) act(e.code); } if (e.code === 'Enter' && document.body.classList.contains('dead')) retry(); } if (mode !== 'intro' && /Arrow|Space/.test(e.code)) e.preventDefault(); if (mode === 'play') { if (e.code === 'KeyE') touch(); if (phase === 'makam' && !e.repeat) padang.act(e.code, phase); if (phase === 'talk' && e.code === 'Enter') { nihil.skip(); } if (e.code === 'Enter' && !e.repeat) lewati(); if (phase === 'meet' && e.code === 'Enter' && meetT > .5) { meetEnd(); cine.k = 0; } if (intro.f && e.code === 'Enter' && intro.t > .4) introEnd(); if (!e.repeat && (phase === 'fight' || phase === 'jalan')) act(e.code); if (e.code === 'Enter' && document.body.classList.contains('dead')) retry(); } if (e.code === 'KeyH') document.body.classList.toggle('nohud'); if (e.code === 'KeyF') $('#fps').hidden = !$('#fps').hidden; });
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyR') player?.biteEnd(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function act(c) { if (intro.f || bab?.tangkap?.(c)) return; if (c === 'KeyJ' || c === 'Atk') player.attack(); else if (c === 'Space' || c === 'Dodge') player.dodge(player.wish?.x || 0, player.wish?.y || 0); else if (c === 'KeyK' || c === 'Parry') player.parry(); else if (c === 'KeyR' || c === 'Skill') player.biteStart(); else if (c === 'KeyC' || c === 'Boom') combat.sir.call(); else if (c === 'KeyQ' || c === 'Swap') player.swap(combat.aza); }
addEventListener('mousedown', (e) => { if (!document.pointerLockElement || !(mode === 'play' && (phase === 'fight' || phase === 'jalan') || mode[0] === 'b' && (bab.tempur || bab.babak === 'lintas'))) return; act(e.button === 2 ? 'Parry' : e.button === 0 ? 'Atk' : ''); }); addEventListener('contextmenu', (e) => e.preventDefault());
document.querySelectorAll('#pad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); act(b.dataset.a); })); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('#pad [data-a=Skill]').addEventListener(n, () => player?.biteEnd()); $('#retry').onclick = () => retry();
function look(dx, dy) { if (jeda) return; dx *= atur.peka / 100; dy *= atur.peka / 100; if (mode === 'bab1') return bab.look(dx, dy); const e = { movementX: dx, movementY: dy }; if (mode === 'drive') { const l = pro.look; l.x = Math.max(-.9, Math.min(.6, l.x - e.movementX * .0012)); l.y = Math.max(-.35, Math.min(.2, l.y - e.movementY * .0012)); return; } player.yaw -= e.movementX * .0021; player.pitch = Math.max(-1.1, Math.min(.55, player.pitch - e.movementY * .0021)); }
addEventListener('mousemove', (e) => { if (document.pointerLockElement) look(e.movementX, e.movementY); });
initTouch(renderer.domElement, keys, look);

// Penyesuai resolusi otomatis: satu-satunya yang boleh mengubah ukuran kanvas
const gov = { hz: 60, acc: 0, n: 0, slow: 0, fast: 0, berat: 0, tahan: 0, atas: 2, min: { low: .7, medium: .6, ultra: .5 }[level] || .7 }; let ganjil = 0;
const laju = () => new Promise((ok) => { const a = []; let l = 0; const f = (t) => { if (l) a.push(t - l); l = t; if (a.length < 16) requestAnimationFrame(f); else { a.sort((x, y) => x - y); const hz = 1000 / a[7]; ok(hz > 104 ? 120 : hz > 80 ? 90 : hz > 68 ? 75 : 60); } }; requestAnimationFrame(f); setTimeout(() => ok(60), 900); }); // laju segar layar, dibatasi 120
let siapSusul = null;
function govern(dt) {
  if (!sedia) return;
  gov.acc += dt; gov.n++; if (gov.acc < 1) return; const fps = gov.n / gov.acc; gov.acc = gov.n = 0;
  $('#fps').textContent = `${fps.toFixed(0)} fps (target ${gov.hz}) · ${level} · ${post.w}×${post.h} · ${(renderer.info.render.triangles / 1e3).toFixed(0)}k tri · ${renderer.info.render.calls} call`;
  if (qs.has('fixed') || document.hidden) return; if (gov.hz > 60 && scale <= gov.min + .01 && fps < gov.hz * .72 && ++gov.berat > 4) gov.hz = 60; /* perangkat tidak kuat: cukup 60 */ gov.slow = fps < gov.hz * .92 ? gov.slow + 1 : 0; gov.fast = fps > gov.hz * .965 ? gov.fast + 1 : 0; gov.tahan = Math.max(0, gov.tahan - 1); // mengejar laju layar: 60, 90, atau 120 fps
  if (gov.slow >= 2 && scale > gov.min) { gov.atas = scale; gov.tahan = 45; scale = Math.max(gov.min, scale - (fps < 42 ? .14 : .07)); gov.slow = 0; resize(); } else if (gov.fast >= 10 && !combat.on && scale < 1 && (!gov.tahan || scale + .05 < gov.atas - .01)) { scale = Math.min(1, scale + .05); gov.fast = 0; resize(); }
}
function draw(dt) {
  if (mode === 'drive') { if (pro.update(dt, keys, post.w / post.h, post)) { lahir(); return; } renderer.info.reset(); post.render(pro.scene, pro.cam, NOSUN, time.value); return; }
  carTick(time.value); const u = grass.uniforms.uPlayer.value; if (mode === 'play') u.copy(player.pos); else if (mode[0] === 'b') u.copy(bab.pos); else u.y = -99;
  if (level === 'low') { renderer.shadowMap.autoUpdate = false; if (++ganjil & 1) renderer.shadowMap.needsUpdate = true; } camera.updateMatrixWorld(); nihil.ikut(); followSun(sun, camera); grass.update(camera, 2 * Math.tan(camera.fov * Math.PI / 360) / post.h);
  const g = post.mOut.uniforms.glitch; g.value = Math.max(0, g.value - dt * 1.4);
  renderer.info.reset(); post.render(scene, camera, SUN_SKY, time.value);
}
const NOSUN = new THREE.Vector3(0, 0, 1), WAKE = [[1.2, 'Cahaya ungu itu muncul lagi. Di dekat pohon sana.'], [8.4, 'Golokku jatuh di dalam celah. Kalau mereka datang sekarang, aku tidak punya apa-apa.']];
let last = 0;
function loop(now) {
  requestAnimationFrame(loop); if (jeda) { last = now; return; } const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (document.hidden || mode === 'hold') return; time.value += dt;
  if (mode === 'intro') { const D = 9, e = Math.max(0, now - t0) / 1000, i = Math.floor(e / D), k = (e % D) / D; shotCam(ORDER[i % ORDER.length], k); post.mOut.uniforms.fade.value = Math.min(1, k * 7, (1 - k) * 9); } else if (mode === 'play') { const gd = phase === 'fight' || phase === 'meet' ? combat.scale(dt) : dt; time.value += gd - dt; if (phase === 'fight') { combat.update(gd); if (phase === 'fight' || phase === 'win') walk(gd); } else { if (player.armed && phase !== 'meet') combat.update0(gd); walk(gd); } story(dt); if (phase === 'rise') post.mOut.uniforms.fade.value = 1 + 14 * Math.exp(-riseT * 2.6); wind.update(player.vel.length(), player.bob * 1.4); } else if (mode === 'bab1') { bab.update(dt, keys); combat.fx.update(dt); } else if (mode[0] === 'b') bab.update(dt, keys);
  draw(dt); govern(dt); if ((mt -= dt) < 0) { mt = .4; musik.ganti(suasana()); }
}
// musik mengikuti suasana; satu tempat yang memutuskan
const musik = wind.musik = new Musik(); let mt = 0, jeda = false;
const M1 = { lahir: 'rumah', sore: 'rumah', makan: 'rumah', wujud: 'tegang', serang: 'bos', segel: 'duka', akhir: 'duka' }, M2 = { api: 'kemah', latih: 'duel', kalah: 'kemah', sore: 'padang', serbu: 'tarung', khianat: 'tegang', varkas: 'bos', sesal: 'duka', lari: 'tarung', akhir: 'duka' }, M3 = { tiba: 'laut', tepi: 'laut', karam: 'tarung', rantai: 'laut', segel: 'duka', akhir: 'duka' };
function suasana() { if (bab?.babak === 'lintas' && mode[0] === 'b') return combat.on ? (player.boss ? 'bos' : 'tarung') : BAB === 3 ? 'laut' : 'padang'; if (mode === 'bab8') return { tiba: 'tegang', lawan: 'bos', jatuh: 'duka', sepi: 'laut', duduk: 'duka', pilih: 'duka', lingkaran: 'tegang', pulang: 'rumah', bagi: 'rumah' }[bab.babak] || ''; if (mode === 'bab7') return { tiba: 'tegang', tanda: 'duka', maelis: 'duka', rebut: 'tegang', azgrath: 'bos', sadar: 'duka' }[bab.babak] || (bab.babak === 'perang' ? player.boss ? 'bos' : 'tarung' : ''); if (mode === 'bab6') return { tiba: 'laut', jalan: 'laut', arena: 'tarung', jalan2: 'laut', tutup: 'duka' }[bab.babak] || ''; if (mode === 'bab5') return { tiba: 'padang', cermin: 'tegang', penjaga: 'tarung', saksi: 'duka', pilih: 'duka', ksatria: 'bos', akhiran: 'duka' }[bab.babak] || (bab.babak === 'putus' && bab.t > 9 ? 'tegang' : ''); if (mode === 'bab1') return bab.babak === 'makan' && bab.t > 16 ? 'tegang' : M1[bab.babak]; if (mode === 'bab2') return bab.babak === 'khianat' && bab.t > 17.6 ? 'duka' : bab.babak === 'sore' && bab.tidur ? 'tegang' : M2[bab.babak]; if (mode === 'bab4') return { tiba: 'padang', tulang: 'duka', naga: 'bos', bebas: 'rumah', terbang: 'tarung', jatuh: 'tegang', dewa: 'bos' }[bab.babak] || (bab.babak === 'hening' && bab.t < 10 ? 'duka' : ''); if (mode === 'bab3') return bab.babak === 'karam' && player.boss ? 'bos' : M3[bab.babak]; if (mode !== 'play') return ''; if (phase === 'ingat' || phase === 'pulang') return 'duka'; if (phase === 'fight') return player.boss ? 'bos' : 'tarung'; if (phase === 'talk' || phase === 'draw') return 'tegang'; if (phase === 'meet') return meetT < 12 ? 'tegang' : 'duka'; return 'padang'; }
// menu jeda: Esc (melepas mouse) atau tombol II di layar sentuh
const SET = 'tlg_set', atur = { suara: 80, musik: 70, peka: 100, ...(() => { try { return JSON.parse(localStorage.getItem(SET)); } catch { return {}; } })() };
function pakaiAtur() { wind.keras(atur.suara / 80); musik.keras(atur.musik / 70 * .8); try { localStorage.setItem(SET, JSON.stringify(atur)); } catch { /* mode privat */ } }
for (const [id, k] of [['sv', 'suara'], ['sm', 'musik'], ['sk', 'peka']]) { const e = $('#' + id); e.value = atur[k]; e.oninput = () => { atur[k] = +e.value; pakaiAtur(); }; } pakaiAtur();
function setJeda(on) { if (on === jeda || on && (mode === 'intro' || mode === 'hold' || document.body.classList.contains('dead') || document.body.classList.contains('end'))) return; jeda = on; $('#jeda').hidden = !on; if (on) tulisBaju(); document.body.classList.toggle('jeda', on); for (const k in keys) keys[k] = false; if (on) { $('#j1').hidden = !(mode === 'play' && phase === 'fight' || mode[0] === 'b' && (bab.tempur || bab.babak === 'lintas' && combat.on)); document.exitPointerLock?.(); wind.ctx?.suspend(); $('#j0').focus(); } else { wind.ctx?.resume(); document.activeElement?.blur(); lock(); } }
$('#j0').onclick = () => setJeda(false); $('#j1').onclick = () => { setJeda(false); player.reset(); retry(); }; $('#j2').onclick = () => { location.href = './'; };
// Baju lama (kaos hitam dan jeans dari mobil): setelah diambil di bagasi, bisa dipakai lagi kapan saja lewat menu jeda atau tombol B
const punyaBaju = () => !!ambil().baju, bisaGanti = () => punyaBaju() && drawnBaju(), drawnBaju = () => !!player?.d.busana && (player.d.baju === 'jubah' || player.d.lama && player.d.baju === null && (drawn || BAB > 2));
function tulisBaju() { $('#jb').hidden = !bisaGanti(); $('#jb').textContent = player?.d.lama ? 'Pakai jubah hitam' : 'Pakai baju lama'; }
function gantiBaju() { if (!bisaGanti()) return; const o = ambil(), l = !player.d.lama; player.d.lama = l; try { localStorage.setItem(SIMPAN, JSON.stringify({ ...o, pakaiLama: l })); } catch { /* mode privat */ } player.d.pakai('jubah'); combat.fx.ring(player.pos, 2.4, [1.1, .5, 2.4], .6); combat.fx.burst(player.pos.clone().setY(player.pos.y + 1), 26, 3, [1.2, .5, 2.4], .06, .7); wind.string?.(); tulisBaju(); }
function dapatBaju() { try { localStorage.setItem(SIMPAN, JSON.stringify({ ...ambil(), baju: true })); } catch { /* mode privat */ } kartu('Baju lama', isTouch ? 'Ganti lewat menu jeda' : 'Tekan B untuk ganti baju'); }
$('#jb').onclick = () => { gantiBaju(); setJeda(false); }; addEventListener('keydown', (e) => { if (e.code === 'KeyB' && !e.repeat && !jeda && mode !== 'intro' && mode !== 'drive' && !document.body.classList.contains('cine')) gantiBaju(); }); $('#tj').onclick = () => setJeda(true);
let pl = false; document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (pl && !on && mode !== 'drive') setJeda(true); pl = on; });
addEventListener('keydown', (e) => { if (e.code !== 'Escape' && e.code !== 'KeyP' || e.repeat) return; setJeda(!jeda); });

(async () => {
  const [grassD, grassN, mudD, mudN, rockD, rockN, barkD, barkN, dzB, dzBN, dzH, dzHN, cayman, cabin, dioz, leaf, car, trees, rocks, boulder, face, trunk, nih, sn, hairT, gumi, queen, svor, ygg, aza, knight, extra] = await Promise.all([
    tx('leafy_grass_diff.jpg', 1), tx('leafy_grass_nor.jpg'), tx('brown_mud_leaves_01_diff.jpg', 1), tx('brown_mud_leaves_01_nor.jpg'), tx('rock_face_03_diff.jpg', 1), tx('rock_face_03_nor.jpg'), tx('bark_brown_02_diff.jpg', 1), tx('bark_brown_02_nor.jpg'),
    tx('dioz_body.jpg', 1), tx('dioz_body_n.jpg'), tx('dioz_head.jpg', 1), tx('dioz_head_n.jpg'), gl('cayman'), gl('cabin'), gl('dioz'), tx('leaf.png', 1, false), gl('car'), gl('trees'), gl('rock_moss_set_01'), gl('boulder_01'), gl('rock_face_01'), gl('dead_tree_trunk_02'), gl('nihil'), buildSky(scene, renderer, load), tx('hair.png', 1, false), ...['gumi', 'queen', 'svor', 'ygg'].map((n) => loadFoe(n, { gl, tx })), Promise.all([gl('azazela'), gl('aza_anim')]).then(([g, an]) => ({ g, an })), loadFoe('knight', { gl, tx }), loadExtra({ gl, tx })]);
  sun = sn; const c = sun.shadow.camera; c.left = c.bottom = -q.shR; c.right = c.top = q.shR; c.near = 1; c.far = 320; c.updateProjectionMatrix(); sun.shadow.mapSize.set(q.shadow, q.shadow);
  leaf.flipY = false; for (const t of [hairT, dzB, dzBN, dzH, dzHN]) t.flipY = false; // UV dari glTF
  const shared = { data: { value: dataTexture() }, noise: { value: noiseTexture() } };
  buildTerrain(scene, { grassD, grassN, mudD, mudN, rockD, rockN }, shared); grass = buildGrass(scene, shared, q);
  carTick = buildCar(scene, cayman); buildNature(scene, { trees, rocks, boulder, face, trunk }, { barkD, barkN, leaf }, q); buildLandmarks(scene); nihil = buildNihil(scene, nih, shared.noise.value); dustH = buildDust(scene, q.dust);
  const petals = new Petals(scene, { low: 90, medium: 170, ultra: 320 }[level] || 120, time);
  player = new Player(scene, dioz, { body: dzB, bodyN: dzBN, head: dzH, headN: dzHN, hair: hairT }, nihil); player.d.clips = dioz.animations; player.ally = null; if (BAB !== 1) { const bj = await GL.loadAsync('assets/models/baju.glb'); jahit(player.d, bj); player.d.lama = !!(ambil().baju && ambil().pakaiLama); player.d.pakai(BAB > 2 ? 'jubah' : BAB === 2 ? 'bandit' : null); } combat = new Combat(scene, { gumi, queen, svor, ygg, aza, knight, extra, hairT, low: level === 'low' }, player, wind, dustH, ui); player.ally = combat.aza; pro = new Prologue(car, ui, { renderer, cabin, dioz: player.d, cayman }); player.root.visible = false;
  if (!BAB || BAB > 2) { const [g, an] = await Promise.all([gl('sirenna'), GL.loadAsync('assets/models/aza_anim.glb')]); combat.sir.lahirkan(g, an, level === 'low'); }
  const cthP = BAB === 6 ? Promise.all([gl('cthollia'), GL.loadAsync('assets/models/aza_anim.glb')]) : null;
  const hiasP = [2, 3, 4, 5, 7].includes(BAB) ? GL.loadAsync('assets/models/padang.glb') : null; // hiasan perjalanan
  if (!BAB) padang = new Padang({ scene, camera, gltf: await GL.loadAsync('assets/models/padang.glb'), player, combat, grass, batu: [rockD, rockN], dataTex: shared.data.value, ui, wind, post, setPrompt, touch: isTouch, simpan: simpanPadang, fase(n) { phase = n; phT = 0; }, aza: bincang, baju: dapatBaju });
  if (BAB === 1) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [rmh, ard, lio] = await Promise.all([GL.loadAsync('assets/models/rumah.glb'), loadFoe('arden', { gl, tx }), loadFoe('liora', { gl, tx })]); bab = new Bab1({ scene, camera, gltf: rmh, ortu: { arden: ard, liora: lio, hairT, low: level === 'low' }, sun, grass, dataTex: shared.data.value, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, kecil: new Kecil(scene, player.d, dioz.animations) }); }
  if (BAB === 2) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [k, h, v, p] = await Promise.all([GL.loadAsync('assets/models/kemah.glb'), ...['halvard', 'varkas', 'pemburu'].map((n) => loadFoe(n, { gl, tx }))]); bab = new Bab2({ scene, camera, gltf: k, halvard: h, varkas: v, pemburu: p, sun, grass, dataTex: shared.data.value, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud }); }
  if (BAB === 3) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [k, a, b] = await Promise.all([GL.loadAsync('assets/models/karam.glb'), ...['pelaut', 'kapten'].map((n) => loadFoe(n, { gl, tx }))]); bab = new Bab3({ scene, camera, gltf: k, pelaut: a, kapten: b, sun, grass, shared, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); }
  if (BAB === 4) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [k, n, a] = await Promise.all([GL.loadAsync('assets/models/puncak.glb'), GL.loadAsync('assets/models/naga.glb'), loadFoe('dewa', { gl, tx })]); bab = new Bab4({ scene, camera, gltf: k, naga: n, dewa: a, sun, grass, shared, petals, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); }
  if (BAB === 5) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [k, m, kg] = await Promise.all([GL.loadAsync('assets/models/menara.glb'), loadFoe('malaikat', { gl, tx }), loadFoe('ksatria', { gl, tx })]), r = { ...knight, name: 'iblis' }; bab = new Bab5({ scene, camera, gltf: k, malaikat: m, iblis: r, ksatria: kg, sun, grass, shared, petals, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); }
  if (BAB === 6) { rift.value = 0; bab = new Bab6({ scene, camera, gltf: await GL.loadAsync('assets/models/jurang.glb'), sun, grass, petals, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); { const [g, an] = await cthP; bab.cth = new Cthollia(scene, g, an, level === 'low'); } }
  if (BAB === 7) { rift.value = 0; for (const o of scene.children) if (o.name === 'bangkai' || o === nihil.group) o.visible = false; const [k, n, a, b, c] = await Promise.all([GL.loadAsync('assets/models/medan.glb'), GL.loadAsync('assets/models/naga.glb'), ...['malaikat', 'perang', 'azgrath'].map((n) => loadFoe(n, { gl, tx }))]); bab = new Bab7({ scene, camera, gltf: k, naga: n, malaikat: a, perang: b, azgrath: c, sun, grass, shared, petals, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); }
  if (BAB === 8) { const [k, a, m] = await Promise.all([GL.loadAsync('assets/models/takhta.glb'), ...['solgrim', 'malaikat'].map((n) => loadFoe(n, { gl, tx }))]); bab = new Bab8({ scene, camera, gltf: k, solgrim: a, malaikat: m, sun, petals, post, wind, fx: combat.fx, ui, setPrompt, touch: isTouch, player, combat, hud, pedang: () => { nihil.skip(); nihil.hold(player.d.bones.Sword); }, pedangCahaya: (dt) => nihil.glow(dt, true) }); }
  if (bab && hiasP) bab.alat = { gltf: await hiasP, batu: [rockD, rockN], dataTex: shared.data.value }; if (BAB === 4) await late(['lamia']); if (BAB === 5) await late(['gru']); /* bersama layar muat, supaya tidak tersendat di jalan */
  if (bab?.siapJalan && bab.rute) bab.siapJalan(bab.rute()); resize(); combat.warm(renderer, scene, camera); shotCam('car', 0); draw(0); { const satu = {}; const biasa = ['gumi', 'queen', 'svor', 'ygg'], perlu = { 3: ['queen'], 6: ['gumi', 'ygg'], 0: ['gumi', 'svor'] }[BAB || 0] || []; /* hanya musuh yang muncul di bab ini */ for (const f of combat.list) if (!biasa.includes(f.kind) || perlu.includes(f.kind)) { satu[f.kind + (f.b.mat?.uuid || '')] ||= f; f.b.vis(true); } const w0 = performance.now(); if (!qs.has('dingin')) await renderer.compileAsync(scene, camera); window.__muat = { mulai: w0, susun: performance.now() - w0 }; for (const f of combat.list) f.b.vis(false); const LS = [...Object.values(satu), ...(player.d.busana ? [BAB === 2 ? 'bandit' : 'jubah'].map((n) => { const kini = player.d.baju, ada = player.root.visible; return { b: { root: player.root, vis(v) { if (v) player.d.pakai(n, true); else player.d.pakai(kini, true); player.root.visible = v || ada; } } }; }) : []), ...(bab?.arden ? [bab.arden, bab.liora].flatMap((o) => [false, true].map((dewa) => ({ b: { root: o.b.root, vis(v) { if (v) { this.kini = [o.on, o.dewa]; o.wujud(dewa); o.b.show(true); } else if (this.kini) { o.wujud(this.kini[1]); o.b.show(this.kini[0]); } } } }))) : []), { b: { root: combat.aza.root, vis: (v) => combat.aza.vis(v) } }, ...(bab?.cth ? [{ b: { root: bab.cth.root, vis(v) { bab.cth.vis(v); bab.cth.set('uGone', 0); } } }] : []), ...(combat.sir.badan ? [{ b: { root: combat.sir.badan.root, vis(v) { combat.sir.badan.vis(v); combat.sir.badan.set('uGone', 0); } } }] : [])], catat = () => { window.__muat.semua = performance.now() - window.__muat.mulai; selesaiSiap(); }; if (qs.has('terus') || qs.has('fixed')) { await siapkan(LS); await periksaShader(); await hangatkan(); catat(); } else siapSusul = () => siapkan(LS, false, true).then(() => periksaShader(true)).then(() => hangatkan(true)).catch((e) => console.warn('persiapan musuh', e.message)).then(catat); draw(0); } $('#bar i').style.width = '100%'; gov.hz = await laju(); document.body.className = 'ready'; t0 = last = performance.now(); requestAnimationFrame(loop); siapSusul?.(); if (qs.has('terus')) { if (BAB) start(); else if (qs.get('ke') === 'nihil') $('#lanjut').click(); if (KARTU && BAB) kartu(KARTU[0] + ': ' + KARTU[1], KARTU[2].split('. ')[0] + '.', 5); const bunyi = () => { wind.ctx?.resume(); lock(); }; addEventListener('keydown', bunyi, { once: true }); addEventListener('pointerdown', bunyi, { once: true }); }
  window.__game = { rinci, bab, padang, keys, late, musik, wind, stepBab(dt) { time.value += dt; bab.update(dt, keys); if (BAB === 1) combat.fx.update(dt); }, scene, tx, gl, hairT, post, camera, drawPro() { renderer.info.reset(); post.render(pro.scene, pro.cam, NOSUN, time.value); }, get phase() { return phase; }, combat, cine, act, fight, takeSword, grab, drawSword, riseStart, riseEnd, carTick, step(dt) { const g = combat.scale(dt); time.value += g; if (phase === 'fight') combat.update(g); else if (player.armed && phase !== 'meet') combat.update0(g); walk(g); story(g); }, draw, setMode(m) { mode = m; }, pro, nihil, touch, NIHIL_POS, wake: () => wake(true), driveAt(t, s = 0) { pro.begin(null); mode = 'hold'; for (let i = 0; i < t * 20; i++) pro.update(.05, {}, post.w / post.h, post); pro.x = s; pro.update(.001, {}, post.w / post.h, post); renderer.info.reset(); post.render(pro.scene, pro.cam, NOSUN, t); return { calls: renderer.info.render.calls, tri: renderer.info.render.triangles }; }, player, camera, renderer, colliders, height, keys, start, get mode() { return mode; }, hold(shot, k = .5, t = 20) { mode = 'hold'; time.value = t; post.mOut.uniforms.fade.value = 1; if (shot) shotCam(shot, k); draw(0); return { tri: renderer.info.render.triangles, calls: renderer.info.render.calls, grass: grass.stats() }; }, bench(n = 20) { mode = 'hold'; const g = renderer.getContext(), px = new Uint8Array(4), a = performance.now(); for (let i = 0; i < n; i++) { time.value += .016; draw(0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } return (performance.now() - a) / n; } };
})().catch((e) => { console.error(e); $('#err').textContent = 'Gagal memuat: ' + e.message; $('#err').hidden = false; });
